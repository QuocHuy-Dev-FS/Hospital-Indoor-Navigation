# Build và cài app iOS (bản thử đọc beacon)

Tài liệu cho người dùng MacBook. App bọc bản web của dự án bằng **Capacitor 8** và thêm plugin Swift `HinBeacon` để đọc iBeacon qua CoreLocation **khi app đang mở**.

> **Trạng thái:** đây là bản thử (spike). Mã Swift được viết trên Windows nên **chưa biên dịch**; chưa chạy trên iPhone nào. Chỉ coi là đạt khi bảng kiểm tra ở mục 6 đạt trên máy thật. Bản đồ và vị trí phòng vẫn là dữ liệu giả định.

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
8. Trong app, khi được hỏi quyền vị trí chọn **Khi dùng ứng dụng** và giữ **Vị trí chính xác** bật. Bật Bluetooth.

Đã lỡ từ chối hoặc tắt Vị trí chính xác: **Cài đặt → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Quân y 7A – Dẫn đường**. Tắt Vị trí chính xác thì iOS không cho dò beacon.

Màn chẩn đoán: ở màn bản đồ, bấm nút nổi **Chẩn đoán beacon** (hoặc liên kết quét beacon ở bảng bên trên màn rộng). Màn này tự quét khi mở và hiện số beacon thấy, khóa, RSSI, thời điểm mẫu cuối. Khóa có chứa UUID thật: **không chia sẻ ảnh chụp màn hình** ra ngoài nhóm dự án.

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
| 12 | Tắt rồi bật lại Bluetooth khi app đang mở | Dò lại được. Nếu không: ghi lại thông báo hiện ra và có phải mở lại app mới dò được không | |

Gửi lại kết quả kèm: kiểu iPhone, phiên bản iOS, phiên bản Xcode, và nội dung lỗi nếu có (che UUID).

## 7. Gỡ lỗi

- Lỗi biên dịch Swift: gửi nguyên văn lỗi trong Xcode cho chủ dự án.
- `capacitor.config.json` đặt `loggingBehavior: "none"` để dữ liệu beacon không bị in ra console. Khi cần gỡ lỗi có thể đổi tạm thành `"debug"` rồi chạy lại `npm run build:ios`; lúc đó console của Xcode có thể hiện UUID, không chép log ra ngoài và nhớ đổi lại.
- Màn Chẩn đoán báo bản cài đặt không có bản đồ beacon: chạy lại `npm run build:ios` rồi Run lại.
- Không thấy beacon nào: kiểm tra Bluetooth, quyền vị trí, Vị trí chính xác, nguồn beacon, UUID trong file có đúng beacon đang dùng không.

## 8. Chưa làm

- TestFlight, App Store, xuất `.ipa`.
- Chạy nền, theo dõi vùng beacon (region monitoring).
- Android.
- Phần "Cầu nối máy tính" và các chức năng cần server `/api/*` không có trong app.
- Biểu tượng và màn hình khởi động vẫn là mặc định của Capacitor.
