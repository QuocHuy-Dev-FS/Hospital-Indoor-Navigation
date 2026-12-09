# Build và cài app iOS (bản thử đọc beacon)

Tài liệu cho người dùng MacBook. App bọc bản web của dự án bằng **Capacitor 8** và thêm plugin Swift `HinBeacon` để đọc iBeacon qua CoreLocation **khi app đang mở**.

> **Trạng thái:** đây là bản thử (spike). Mã Swift được viết trên Windows nên **chưa biên dịch** (kể cả phần CoreBluetooth mới thêm để phát hiện Bluetooth tắt); chưa chạy trên iPhone nào. Chỉ coi là đạt khi bảng kiểm tra ở mục 6 đạt trên máy thật. Bản đồ và vị trí phòng vẫn là dữ liệu giả định.

## 1. Cần có

| Thứ | Yêu cầu |
|---|---|
| MacBook | macOS đủ mới để cài Xcode 26 (số phiên bản macOS: Cần xác nhận) |
| Xcode | 26 trở lên. Nếu iPhone chạy iOS 27 thì cần Xcode 27 (Cần xác nhận trên máy thật). Project đã dùng vòng đời UIScene |
| Node.js | 22 trở lên (kiểm tra bằng `node -v`) |
| iPhone | iOS 15 trở lên, có cáp nối với Mac |
| Tài khoản Apple | Apple Developer. Tài khoản miễn phí: app cài lên máy hết hạn sau 7 ngày. Tài khoản trả phí: 1 năm với bản development |
| Mạng | Cần Internet ở lần đầu để `npm ci` và để Xcode tải gói Swift `capacitor-swift-pm` |
| Beacon | Beacon đang bật, đúng UUID trong file bản đồ beacon (mục 3). Không cần và không được Burn/Program để thử |

## 2. Lấy mã nguồn

Mã nằm ở nhánh `feat/spike-capacitor-ios` (chưa gộp vào `main`, nên phải chuyển nhánh sau khi clone):

```bash
git clone <địa chỉ repo>
cd <thư mục repo>
git switch feat/spike-capacitor-ios
```

## 3. Đặt file bản đồ beacon (bắt buộc)

File `data/beacon-map.local.json` chứa UUID thật nên **không có trên GitHub**. Xin chủ dự án gửi riêng (không qua GitHub, không đính vào issue hay pull request), rồi đặt đúng đường dẫn:

```
<thư mục repo>/data/beacon-map.local.json
```

Định dạng (giá trị dưới đây chỉ là ví dụ giả):

```json
[
  { "beaconKey": "00000000-0000-0000-0000-000000000000-1-1", "roomId": "F1_R001", "roomName": "Tên phòng" }
]
```

- `beaconKey` = `<uuid chữ thường>-<major>-<minor>`.
- Danh sách UUID app sẽ dò được suy ra từ file này. Beacon có UUID không nằm trong file thì app không thấy (iOS bắt buộc biết trước UUID).
- Đổi file thì phải chạy lại `npm run build:ios` và Run lại trong Xcode.

**Điều kiện về UUID (iOS bắt buộc):**
- iOS chỉ dò beacon theo **UUID khai báo trước**. Beacon có UUID không có trong file thì app **không thấy** (và nếu có lọt qua cũng bị bỏ qua im lặng, không đếm, không báo lỗi).
- Beacon phải **đang phát đúng UUID đó**. Beacon ở chế độ **Run in RAM** thì cấu hình **mất khi mất điện hoặc reset** (xem `docs/HARDWARE.md` mục 5), khi đó UUID đang phát không còn là UUID trong file và app sẽ không thấy. Trước khi thử: bật nguồn beacon, nạp cấu hình Run in RAM xong **không** rút nguồn, rồi mới mở app. Không tự Burn/Program để thử (chỉ chủ dự án làm, theo văn bản chốt cấu hình).
- File thiếu, rỗng hoặc không có khóa đúng dạng `<uuid>-<major>-<minor>`: app báo bằng tiếng Việt ("không có bản đồ beacon" hoặc "không có khóa hợp lệ"), không bị treo hay đóng đột ngột.

## 4. Build

Chạy trong thư mục repo:

```bash
npm ci
npm run build:ios
npx cap open ios
```

`npm run build:ios` kiểm tra file bản đồ beacon, build bản web, đưa file vào app (`ios/App/App/public/`, Git bỏ qua) rồi chạy `cap sync ios`. Thiếu file hoặc file sai thì lệnh dừng và báo lỗi.

**Không** thay bằng `npm run build` + `npx cap sync ios`, và không chạy riêng `npx cap sync` hay `npx cap copy` sau đó: bản web thường cố ý không chứa bản đồ beacon, nên app sẽ mất danh sách beacon. Lỡ chạy thì chạy lại `npm run build:ios`.

> **Không nén cả thư mục dự án trên máy đã build để gửi đi.** Sau `npm run build:ios`, `ios/App/App/public/` chứa bản đồ beacon có UUID thật (và `data/beacon-map.local.json` cũng vậy). Git bỏ qua các file này nhưng nén thư mục hay chép tay thì vẫn mang theo. Muốn gửi mã thì gửi qua Git.

`npm audit` có thể báo lỗ hổng trong công cụ build; không chạy `npm audit fix --force` (có thể đổi phiên bản đã ghim).

Tùy chọn: tắt gửi số liệu sử dụng của Capacitor CLI bằng `npx cap telemetry off`.

## 5. Trong Xcode và trên iPhone

1. Mở Xcode lần đầu: chấp nhận giấy phép và cài các thành phần iOS mà Xcode đề nghị. Đợi cài xong rồi mới làm tiếp.
2. Đăng nhập Apple ID tại **Xcode → Settings → Accounts** (làm trước khi chọn Team).
3. Mở project (`npx cap open ios`) và đợi Xcode tải xong gói Swift (thanh trạng thái phía trên).
4. Chọn project **App** → target **App** → **Signing & Capabilities**: chọn **Team** của bạn. Bundle Identifier là `vn.quany7a.hin`. Nếu Apple báo ID đã có người dùng hoặc không đăng ký được cho Team này, báo chủ dự án để chốt ID khác.
5. Cắm iPhone bằng cáp. Trên iPhone bấm **Tin cậy** (Trust) máy tính này và nhập mật mã nếu được hỏi. Trong Xcode chọn iPhone làm thiết bị chạy (không dùng Simulator: Simulator không dò được beacon).
6. Trên iPhone bật **Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển** (Developer Mode), máy sẽ khởi động lại.
7. Bấm **Run**. Nếu iPhone báo nhà phát triển chưa được tin cậy: **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị** → tin cậy tài khoản của bạn.
8. Trong app, khi được hỏi quyền vị trí chọn **Khi dùng ứng dụng** và giữ **Vị trí chính xác** bật. Bật Bluetooth. Lần đầu iPhone có thể hỏi thêm quyền **Bluetooth**: app chỉ dùng để biết Bluetooth đang bật hay tắt (không quét, không kết nối thiết bị Bluetooth nào), nên chọn **Cho phép**. Từ chối quyền Bluetooth thì app không báo được "Bluetooth tắt" nhưng vẫn dò beacon bình thường nếu Bluetooth đang bật.

Đã lỡ từ chối hoặc tắt Vị trí chính xác: **Cài đặt → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Quân y 7A – Dẫn đường**. Tắt Vị trí chính xác thì iOS không cho dò beacon.

Màn chẩn đoán: ở màn bản đồ, bấm nút nổi **Chẩn đoán beacon** (hoặc liên kết quét beacon ở bảng bên trên màn rộng). Màn này tự quét khi mở và hiện:
- số beacon đã thấy (chỉ beacon thuộc UUID đã khai báo) và số đang nhận;
- mỗi beacon: khóa **đã che** dạng `XXXXXXXX…` + 4 ký tự cuối UUID kèm major-minor, mã phòng trong bản đồ, RSSI, số giây từ mẫu cuối;
- trạng thái **Mất tín hiệu** cho beacon quá 15 giây không có mẫu (cùng ngưỡng `STALE_MS` của vị trí trong app chính; lưu ý bộ xác định phòng `bench/room-resolver.js` dùng riêng 10 giây, Cần xác nhận có thống nhất hai ngưỡng không);
- khi chưa thấy beacon: gợi ý kiểm tra Bluetooth, nguồn beacon, quyền Vị trí chính xác, UUID.

Khóa đã che nhưng vẫn là dữ liệu thiết bị: **không chia sẻ ảnh chụp màn hình** ra ngoài nhóm dự án khi chưa xem lại.

## 6. Bảng kiểm tra trên máy thật

| # | Việc kiểm tra | Mong đợi | Kết quả |
|---|---|---|---|
| 1 | Xcode build và Run | Build không lỗi, app mở được, hiện bản đồ | |
| 2 | Mở app lần đầu | Hiện hộp xin quyền vị trí bằng lời giải thích tiếng Việt | |
| 3 | Beacon đang bật đúng UUID, mở màn Chẩn đoán | Thấy khóa và RSSI | |
| 4 | Lại gần rồi ra xa beacon | RSSI thay đổi (gần thì lớn hơn, ví dụ -55 lớn hơn -75) | |
| 5 | Đứng yên cạnh beacon trên 1 phút, ở màn bản đồ | Vẫn giữ vị trí, không báo mất tín hiệu | |
| 6 | Tắt nguồn beacon, **sau khi app đã xác nhận được một phòng** (đã hiện tên hoặc mã phòng) | Màn Chẩn đoán: "mẫu cuối" tăng dần; sau khoảng 10–15 giây báo mất tín hiệu. Chưa xác nhận phòng nào thì app không báo "mất tín hiệu" | |
| 7 | Từ chối quyền vị trí | Hiện thông báo tiếng Việt hướng dẫn bật lại | |
| 8 | Tắt Vị trí chính xác | Hiện thông báo yêu cầu bật Vị trí chính xác | |
| 9 | Đưa app ra nền rồi mở lại | Tiếp tục thấy beacon | |
| 10 | Chuyển qua lại giữa màn bản đồ và màn Chẩn đoán vài lần | Cả hai màn vẫn nhận beacon | |
| 11 | Nút xoay theo hướng và PDR (nếu thử) | Chưa kiểm tra trong app (Cần xác nhận) | |
| 12 | Tắt rồi bật lại Bluetooth khi app đang mở | Tắt: hiện thông báo "Bluetooth đang tắt…" kèm cách bật. Bật lại: thông báo biến mất và dò lại được. Nếu không: ghi lại thông báo hiện ra và có phải mở lại app mới dò được không | |
| 13 | Mở app khi Bluetooth đang tắt sẵn | Hiện thông báo "Bluetooth đang tắt…", app không đóng đột ngột; bật Bluetooth thì tự dò | |
| 14 | Beacon UUID khác UUID trong file bật gần máy | App không báo lỗi và không đếm beacon đó | |
| 15 | Bấm bật quét, dừng, bật lại nhiều lần; đưa app ra nền rồi mở lại | Không quét trùng, không treo, vẫn nhận beacon | |
| 16 | Quét liên tục ít nhất 10 phút | Không đóng đột ngột, không treo, vẫn nhận beacon | |

### Tiêu chí hoàn thành (DoD) trên máy thật

Mọi mục dưới đây là **Cần xác nhận** cho tới khi chủ dự án gửi bằng chứng (log build đã che UUID, mô tả màn hình).

| Mã | Nội dung | Trạng thái |
|---|---|---|
| M1 | Swift (kể cả CoreBluetooth) biên dịch và chạy trên iPhone thật | Cần xác nhận |
| M2 | Beacon đúng UUID: app thấy beacon, RSSI đổi theo khoảng cách; tắt nguồn beacon thì "Mất tín hiệu" sau timeout | Cần xác nhận |
| M3 | Các tình huống quyền (chưa hỏi, từ chối, tắt Vị trí chính xác, Bluetooth tắt) và UUID/bản đồ lỗi: không crash, mỗi tình huống có thông báo tiếng Việt rõ | Cần xác nhận |
| M4 | Quét liên tục ít nhất 10 phút không crash, không treo (10 phút do chủ dự án chốt 2026-12-09; Cần xác nhận khi chạy thật) | Cần xác nhận |

Gửi lại kết quả kèm: kiểu iPhone, phiên bản iOS, phiên bản Xcode, và nội dung lỗi nếu có (che UUID).

## 7. Gỡ lỗi

- Lỗi biên dịch Swift: gửi nguyên văn lỗi trong Xcode cho chủ dự án.
- `capacitor.config.json` đặt `loggingBehavior: "none"` để dữ liệu beacon không bị in ra console. Khi cần gỡ lỗi có thể đổi tạm thành `"debug"` rồi chạy lại `npm run build:ios`; lúc đó console của Xcode có thể hiện UUID, không chép log ra ngoài và nhớ đổi lại.
- Màn Chẩn đoán báo bản cài đặt không có bản đồ beacon: chạy lại `npm run build:ios` rồi Run lại.
- Không thấy beacon nào: kiểm tra Bluetooth, quyền vị trí, Vị trí chính xác, nguồn beacon, UUID trong file có đúng beacon đang dùng không (xem mục 3: Run in RAM mất cấu hình khi mất nguồn). Màn Chẩn đoán có gợi ý tương ứng.

### Lỗi thường gặp

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| "Bluetooth đang tắt nên app không dò được beacon" | Bluetooth tắt (phát hiện qua CoreBluetooth) | Bật Bluetooth trong Cài đặt hoặc Trung tâm điều khiển; app tự dò lại. Chưa xác nhận trên máy thật là có tự dò lại hay phải mở lại app |
| Không có thông báo Bluetooth tắt dù Bluetooth tắt | Đã từ chối quyền Bluetooth của app | Cài đặt > Quyền riêng tư & Bảo mật > Bluetooth > bật cho app. Hoặc vẫn bật Bluetooth thủ công |
| Hộp xin quyền **Bluetooth** hiện ra lần đầu | App có `NSBluetoothAlwaysUsageDescription` (chỉ để biết Bluetooth bật/tắt) | Chọn Cho phép. Nội dung giải thích bằng tiếng Việt, app không quét hay kết nối Bluetooth |
| "Hãy bật Vị trí chính xác" | Tắt Vị trí chính xác | Cài đặt > Quyền riêng tư & Bảo mật > Dịch vụ định vị > app > Vị trí chính xác |
| "Không có bản đồ beacon" / "không có khóa hợp lệ" | Thiếu `data/beacon-map.local.json` khi build, hoặc file sai dạng | Đặt file đúng chỗ (mục 3), `npm run build:ios`, Run lại |
| Thấy 0 beacon dù đã bật | UUID beacon khác file, hoặc beacon Run in RAM đã mất cấu hình | Mục 3; chạy `tools/beacon_setup/diagnose_beacons.py` trước |
| Beacon "Mất tín hiệu" | Quá 15 giây không có mẫu | Kiểm tra nguồn và khoảng cách beacon |

## 8. Bước cho người dùng Mac (tóm tắt)

1. Làm mục 2–5 (lấy mã, đặt file bản đồ, `npm ci`, `npm run build:ios`, `npx cap open ios`, chọn Team, Run).
2. Nếu Xcode báo lỗi biên dịch Swift (nhiều khả năng ở phần CoreBluetooth vì chưa từng biên dịch): gửi **nguyên văn** lỗi, che mọi UUID, về phiên Claude Code để sửa tối thiểu. Không tự thêm thư viện.
3. Làm `tools/beacon_setup/diagnose_beacons.py` trước để chắc beacon đang phát đúng UUID, rồi điền bảng mục 6 và DoD M1–M4.
4. Không Burn/Program beacon để thử.

## 9. Chưa làm

- TestFlight, App Store, xuất `.ipa`.
- Chạy nền, theo dõi vùng beacon (region monitoring).
- Android.
- Phần "Cầu nối máy tính" và các chức năng cần server `/api/*` không có trong app.
- Biểu tượng và màn hình khởi động vẫn là mặc định của Capacitor.
