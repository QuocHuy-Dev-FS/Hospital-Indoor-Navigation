# Nghiên cứu định vị tọa độ và beacon

- **Ngày:** 2026-11-27
- **Prompt được duyệt:** [2026-11-27-dinh-vi-toa-do-beacon.md](../prompts/2026-11-27-dinh-vi-toa-do-beacon.md)
- **Phạm vi:** phân tích repo và nguồn kỹ thuật; không triển khai tính năng.

## Kết luận

Chưa đủ dữ liệu để triển khai định vị tọa độ trong phase hiện tại. `ROADMAP.md` ghi dự án đang ở trạng thái Chuẩn bị, chờ bắt đầu Phase 0; mô-đun định vị BLE thuộc Phase 5. Phase 0 còn phải chốt thiết bị đích, mặt bằng và tỉ lệ, môi trường sóng, phép đo RSSI, cùng yêu cầu sai số. Quy ước bản đồ dùng mét và mặt phẳng `(x,z)`, nhưng gốc/hướng tọa độ và dữ liệu khảo sát thực tế còn cần xác nhận.

## Trạng thái trong repo

- `PositionProvider` lưu vị trí theo `roomId`/`floorId`; viewer đặt marker tại node phòng. Đây là vị trí theo mốc phòng, chưa nội suy tọa độ liên tục dọc hành lang.
- BLE thật được bật qua `?beacon=real`; adapter và `RoomResolver` làm mượt RSSI rồi chọn beacon/phòng gần nhất. Không thấy thực hiện trilateration.
- Luồng `?mock=1`/walker di chuyển marker dọc tuyến để demo; đây không phải vị trí đo từ cảm biến.
- Cầu nối laptop → điện thoại gửi `roomId`, `floorId`, `confidence` và timestamp, với polling khoảng 2 giây; không gửi tọa độ liên tục.
- `BeaconLayer` vẽ các beacon đã có tọa độ gán tĩnh; việc này không tự phát hiện mọi beacon đang phát.
- GPS chỉ phục vụ geofence; `data/geofence.json` đang chưa cấu hình. `data/beacons.json` chứa dữ liệu mẫu/trạng thái planned, không chứng minh có bốn beacon vật lý đã lắp.
- `docs/HARDWARE.md` kiểm kê một beacon thử nghiệm và chưa có kết quả bench RSSI. Báo cáo trạng thái ghi nhận chưa xác minh định vị tọa độ trên điện thoại thật.

## Nền tảng và phương pháp

| Lựa chọn | Khả năng và giới hạn |
|---|---|
| Android native | Android 12+ dùng `BLUETOOTH_SCAN` để quét. Nếu dùng kết quả BLE suy ra vị trí vật lý, cần quyền vị trí phù hợp (`ACCESS_FINE_LOCATION`). Quét không filter bị dừng khi màn hình tắt; chế độ nền cần thiết kế riêng. |
| iOS native | Core Location hỗ trợ iBeacon ranging/region monitoring, nhưng proximity là tương đối (`far`/`near`/`immediate`); `accuracy` có thể dao động do nhiễu RF. Không nên coi ranging là tọa độ mét chính xác, nhất là khi app chạy nền. |
| Web/PWA | Web Bluetooth cần secure context và quyền/tương tác người dùng; hỗ trợ hạn chế. API Web Bluetooth phổ biến tập trung kết nối GATT, không đảm bảo quét quảng cáo beacon thụ động liên tục trên mọi trình duyệt/điện thoại. Cần kiểm tra riêng trên thiết bị mục tiêu. |
| Proximity/zone | Phù hợp nếu yêu cầu là nhận biết đang gần beacon/phòng nào; không cho tọa độ liên tục. |
| Trilateration từ RSSI | Có thể ước lượng 2D khi biết tọa độ các beacon và có phép đổi RSSI→khoảng cách đã hiệu chuẩn. RSSI chịu ảnh hưởng của tường, cơ thể, vật cản, multipath và NLOS. Bốn beacon tự nó không bảo đảm sai số thấp. |
| Fingerprinting | Cần xây radio map RSSI tại các điểm có ground truth và hiệu chuẩn trong mặt bằng thực. Đánh giá trên các điểm/đường đi độc lập, không dùng lại dữ liệu huấn luyện. |

**Suy luận:** Nếu chỉ cần nhận biết gần phòng/beacon, proximity/zone trên ứng dụng native là hướng ban đầu phù hợp để khảo sát. Nếu cần marker tọa độ liên tục, cần chốt nền tảng và đánh giá giải pháp sau khi có sơ đồ, vị trí beacon và số đo thực địa. Không đặt cam kết sai số trước kiểm chứng trên thiết bị mục tiêu.

## Bước tiếp theo trong Phase 0

1. Chốt Android, iPhone hay cả hai; xác định app cần định vị khi đang mở hay cả khi chạy nền.
2. Kiểm kê số beacon vật lý thực có; xác nhận sơ đồ được phép dùng, tỉ lệ, gốc/hướng trục và khảo sát tọa độ vị trí lắp beacon.
3. Chọn sai số tối đa mong muốn; đo RSSI trong các điều kiện thực tế và tại các điểm ground truth, trên điện thoại mục tiêu. Giữ riêng tập điểm/đường đi để kiểm định độc lập; báo median/phân vị sai số, độ nhảy vị trí và tỷ lệ mất tín hiệu.
4. Sau khi đủ dữ liệu, so sánh proximity, trilateration và fingerprinting, rồi lập prompt triển khai Phase 5.

## Cần chủ dự án chốt

1. Nền tảng mục tiêu: Android, iPhone hay cả hai?
2. Có đủ bốn beacon vật lý để thử không; sai số tối đa mong muốn là bao nhiêu mét?
3. Vị trí cần cập nhật khi ứng dụng đang mở hay cả khi chạy nền?

## Nguồn kỹ thuật

Tra cứu ngày **2026-11-27**; đây là tài liệu về API/giới hạn nền tảng, không xác nhận thiết bị hoặc sai số thực tế của dự án.

- Android, [Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions), [BluetoothLeScanner](https://developer.android.com/reference/android/bluetooth/le/BluetoothLeScanner), [Background BLE](https://developer.android.com/develop/connectivity/bluetooth/ble/background).
- Apple, [Determining proximity to an iBeacon](https://developer.apple.com/documentation/corelocation/determining-the-proximity-to-an-ibeacon-device), [CLBeacon accuracy](https://developer.apple.com/documentation/corelocation/clbeacon/accuracy), [iBeacon Getting Started](https://developer.apple.com/ibeacon/Getting-Started-with-iBeacon.pdf).
- Web, [MDN Web Bluetooth API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API), [Chrome Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth), [Web Bluetooth Community Group specification](https://bluetooth.spec.whatwg.org/).
- BLE/RSSI, [Dataset of Bluetooth low energy RSSI and ground-truth positions](https://www.nature.com/articles/s41597-022-01406-2).

## Kiểm chứng và giới hạn

Đây là báo cáo chỉ đọc. Không sửa mã hoặc tài liệu trạng thái; không chạy test/build; chưa thử trên điện thoại thật, chưa đo RSSI/sai số thực tế, chưa deploy. Tại thời điểm rà soát, repo đã có thay đổi chưa commit ở một số file ứng dụng và trạng thái; các thay đổi đó được giữ nguyên. Không cần executor, verifier hoặc reviewer cho công việc nghiên cứu chỉ đọc này.
