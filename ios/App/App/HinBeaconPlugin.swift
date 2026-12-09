import Capacitor
import CoreBluetooth
import CoreLocation
import UIKit

/// Plugin cục bộ đọc iBeacon bằng CoreLocation khi app đang mở.
/// Không chạy nền, không theo dõi vùng (region monitoring), không lưu và không gửi vị trí.
/// CBCentralManager chỉ dùng để ĐỌC trạng thái Bluetooth (bật/tắt): không quét, không kết nối BLE.
///
/// CHƯA BIÊN DỊCH (viết trên Windows): phần CoreBluetooth cần xác nhận trên Mac (mục M1 docs/IOS_BUILD.md).
///
/// Sự kiện:
///  - "beacons": { beacons: [{ uuid, major, minor, rssi, proximity, accuracy, timestamp }] }
///  - "status":  { state, ranging, code? }
///    state: "ready" | "prompt" | "denied" | "restricted" | "reducedAccuracy" | "unavailable" | "bluetoothOff" | "error"
@objc(HinBeaconPlugin)
public class HinBeaconPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate, CBCentralManagerDelegate {
    public let identifier = "HinBeaconPlugin"
    public let jsName = "HinBeacon"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "startRanging", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopRanging", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkPermission", returnType: CAPPluginReturnPromise)
    ]

    // Các biến dưới đây chỉ được truy cập trên main thread.
    private var locationManager: CLLocationManager?
    private var bluetoothManager: CBCentralManager?
    private var bluetoothState: CBManagerState = .unknown
    private var requested: [CLBeaconIdentityConstraint] = []
    private var active: [CLBeaconIdentityConstraint] = []
    private var isInBackground = false

    override public func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(appDidEnterBackground),
                           name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(appWillEnterForeground),
                           name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Phương thức gọi từ JavaScript

    @objc func startRanging(_ call: CAPPluginCall) {
        let values = call.getArray("uuids", String.self) ?? []
        let uuids = values.compactMap { UUID(uuidString: $0) }
        guard !values.isEmpty, uuids.count == values.count else {
            call.reject("Thiếu danh sách UUID hợp lệ")
            return
        }
        DispatchQueue.main.async {
            self.stopActive()
            self.requested = uuids.map { CLBeaconIdentityConstraint(uuid: $0) }
            self.ensureBluetooth()
            let manager = self.ensureManager()
            if manager.authorizationStatus == .notDetermined {
                // Ranging bắt đầu sau, trong locationManagerDidChangeAuthorization.
                manager.requestWhenInUseAuthorization()
            }
            self.startIfAllowed()
            call.resolve(self.statusData())
        }
    }

    @objc func stopRanging(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stopActive()
            self.requested = []
            call.resolve()
        }
    }

    @objc func checkPermission(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(self.statusData())
        }
    }

    // MARK: - Trạng thái và điều khiển ranging

    private func ensureManager() -> CLLocationManager {
        if let manager = locationManager { return manager }
        let manager = CLLocationManager()
        manager.delegate = self
        locationManager = manager
        return manager
    }

    /// Tạo CBCentralManager (trên main thread) chỉ để theo dõi Bluetooth bật/tắt.
    /// ShowPowerAlertKey = false: không để iOS hiện hộp thoại hệ thống khi Bluetooth tắt,
    /// vì app tự hiện thông báo tiếng Việt (nativeStatusMessage "bluetoothOff").
    /// Lần đầu iOS có thể hỏi quyền Bluetooth (NSBluetoothAlwaysUsageDescription trong Info.plist).
    private func ensureBluetooth() {
        guard bluetoothManager == nil else { return }
        bluetoothManager = CBCentralManager(
            delegate: self,
            queue: DispatchQueue.main,
            options: [CBCentralManagerOptionShowPowerAlertKey: false]
        )
    }

    private func permissionState() -> String {
        guard CLLocationManager.isRangingAvailable() else { return "unavailable" }
        let manager = ensureManager()
        switch manager.authorizationStatus {
        case .notDetermined:
            return "prompt"
        case .restricted:
            return "restricted"
        case .denied:
            return "denied"
        case .authorizedAlways, .authorizedWhenInUse:
            // Tắt "Vị trí chính xác" thì iOS không cho dò beacon.
            if manager.accuracyAuthorization == .reducedAccuracy { return "reducedAccuracy" }
            // Chỉ .poweredOff mới coi là tắt; .unauthorized/.unknown/.resetting không chặn dò beacon.
            return bluetoothState == .poweredOff ? "bluetoothOff" : "ready"
        @unknown default:
            return "denied"
        }
    }

    private func statusData() -> [String: Any] {
        return ["state": permissionState(), "ranging": !active.isEmpty]
    }

    private func startIfAllowed() {
        guard !isInBackground, !requested.isEmpty, active.isEmpty, permissionState() == "ready" else { return }
        let manager = ensureManager()
        requested.forEach { manager.startRangingBeacons(satisfying: $0) }
        active = requested
    }

    private func stopActive() {
        guard let manager = locationManager else { return }
        active.forEach { manager.stopRangingBeacons(satisfying: $0) }
        active = []
    }

    @objc private func appDidEnterBackground() {
        isInBackground = true
        stopActive()
    }

    @objc private func appWillEnterForeground() {
        isInBackground = false
        guard !requested.isEmpty else { return }
        startIfAllowed()
        notifyListeners("status", data: statusData())
    }

    // MARK: - CLLocationManagerDelegate

    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        if permissionState() == "ready" {
            startIfAllowed()
        } else {
            stopActive()
        }
        notifyListeners("status", data: statusData())
    }

    // MARK: - CBCentralManagerDelegate (chỉ đọc trạng thái Bluetooth)

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        let wasOff = bluetoothState == .poweredOff
        bluetoothState = central.state
        if bluetoothState == .poweredOff {
            stopActive()
        } else if wasOff {
            // Bluetooth vừa bật lại: dò lại từ đầu (Cần xác nhận trên máy thật: iOS có tự nối lại ranging không).
            stopActive()
            startIfAllowed()
        }
        notifyListeners("status", data: statusData())
    }

    public func locationManager(_ manager: CLLocationManager,
                                didRange beacons: [CLBeacon],
                                satisfying beaconConstraint: CLBeaconIdentityConstraint) {
        // rssi == 0 nghĩa là không đo được: bỏ mẫu.
        let samples = beacons.filter { $0.rssi != 0 }.map { (beacon: CLBeacon) -> [String: Any] in
            return [
                "uuid": beacon.uuid.uuidString.lowercased(),
                "major": beacon.major.intValue,
                "minor": beacon.minor.intValue,
                "rssi": beacon.rssi,
                "proximity": self.proximityName(beacon.proximity),
                "accuracy": beacon.accuracy,
                "timestamp": (beacon.timestamp.timeIntervalSince1970 * 1000).rounded()
            ]
        }
        guard !samples.isEmpty else { return }
        notifyListeners("beacons", data: ["beacons": samples])
    }

    public func locationManager(_ manager: CLLocationManager,
                                didFailRangingFor beaconConstraint: CLBeaconIdentityConstraint,
                                error: Error) {
        // Chỉ gửi mã lỗi, không gửi UUID.
        notifyListeners("status", data: [
            "state": "error",
            "ranging": !active.isEmpty,
            "code": (error as NSError).code
        ])
    }

    private func proximityName(_ proximity: CLProximity) -> String {
        switch proximity {
        case .immediate: return "immediate"
        case .near: return "near"
        case .far: return "far"
        default: return "unknown"
        }
    }
}
