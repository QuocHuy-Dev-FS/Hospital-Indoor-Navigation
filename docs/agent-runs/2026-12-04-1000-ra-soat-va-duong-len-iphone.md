# Rà soát việc còn thiếu và hướng dùng trên iPhone
2026-12-04 · Nhánh `chore/buoc-0-bao-toan` (chưa merge/push; chỉ `.agents/`, `AGENTS.md` chưa theo dõi) · CHỈ-ĐỌC + TÀI-LIỆU, rủi ro Thấp

Bổ sung cho `docs/agent-runs/2026-11-30-0145-ra-soat-khoang-trong-lo-trinh.md` (bảng khoảng trống, lộ trình phase). File này không nhắc lại phần đó, chỉ ghi phần đã đổi sau Bước 0 và trả lời câu hỏi "làm sao dùng trên iPhone".

---

## Kết luận nhanh

1. **Ngay bây giờ, iPhone dùng được bản web qua Safari** nếu deploy tĩnh lên HTTPS (ví dụ Vercel): bản đồ 3D/2D, tìm phòng, chỉ đường, đọc to, mốc QR (`?at=`/`?from=`), PDR theo bước chân (`?pdr=1`), demo `?mock=1`. **Không** có định vị beacon tự động: Safari không có Web Bluetooth, và cầu nối laptop/relay chỉ có ở dev server.
2. **Muốn iPhone tự nhận beacon thì bắt buộc phải có app** (vỏ native). Hướng tốt nhất vẫn là **Capacitor bọc web hiện có + iBeacon qua Core Location**, cắm vào nguồn `native` đã có sẵn trong `PositionProvider`. Nghiên cứu mới: có plugin `@capgo/capacitor-ibeacon` còn bảo trì, có thể khỏi phải tự viết plugin (Cần xác nhận bằng spike).
3. **Không cần mua Mac**: build iOS trên cloud (Codemagic hoặc Capawesome Cloud, mỗi bên có free tier khoảng 500 phút/tháng) + Apple Developer Program 99 USD/năm → cài qua TestFlight.
4. Lộ trình đề xuất 2 nhánh song song: **Nhánh 1 – web Safari "mốc QR + PDR"** (dùng thử được ngay, ít việc) và **Nhánh 2 – spike app Capacitor + iBeacon** (chạy được beacon thật). Cả hai đều là việc Phase 1 trở đi; theo quy tắc, cần chủ dự án cho phép rõ ràng vì DoD Phase 0 chưa đạt.

---

## 1. Kiểm chứng thực tế (analyst chạy ngày 2026-12-04)

| Lệnh | Kết quả |
|---|---|
| `npm test` | 216/216 đạt |
| `npm run build` | Đạt; bundle chính 838,66 kB (gzip 226 kB), cảnh báo >500 kB có từ trước |
| `npm run validate` | 0 lỗi, 1 cảnh báo cũ (27 node không tới từ F1_N019) |

Không sửa mã, dữ liệu hay cấu hình.

## 2. Việc còn thiếu (sau Bước 0)

### 2.1 Đã xử lý ở Bước 0
- Công việc PDR/route_walk đã commit (nhánh `chore/buoc-0-bao-toan`, chưa merge).
- `pdr.test.mjs`, `scan_beacon_map.test.mjs` đã vào `npm test`; `streetview.test.mjs` đã xóa.
- `README.md:3` đã cập nhật ("web prototype… BLE trên điện thoại chưa hoàn thành").

### 2.2 Còn tồn
| Việc | Bằng chứng | Ai |
|---|---|---|
| Merge nhánh Bước 0 vào `main`, quyết push | HANDOVER mục CP-BUOC0 | [USER] |
| Repo GitHub public chứa bố cục phòng; tiền tố UUID ở HANDOVER | HANDOVER CP-GITHUB-PUBLISH | [USER] |
| Tên tầng chưa thống nhất: F1 = "Tầng trệt" (`src/ui/floorScope.js:2`) nhưng "Tầng 1" (`data/floors.json:6`) | đội trưởng đọc lại file (analyst ghi "khớp" là sai) | [CHAT] chốt → [AG] |
| BLE luôn báo `confidence: 1` | `src/main.js:1451` | [AG] Phase 5 |
| `HUONG_DAN.md:197` UUID ví dụ chưa thành placeholder; tài liệu cũ còn nhắc `streetview.test.mjs` | HANDOVER CP-BUOC0 | [AG] việc nhỏ |
| Relay `/api/loc` và route gán beacon chỉ có ở dev server → 404 khi deploy tĩnh | `vite.config.js:19-80` | quyết định thiết kế |
| Dữ liệu vẫn là mẫu: 9 tầng chép F1, 270/378 phòng chưa đặt tên, 0 beacon có tọa độ thật | báo cáo 11-30 mục 3.4 | [USER] Phase 0 |
| DoD Phase 0: 0/7 đạt, (f) một phần | `ROADMAP.md:33` | [USER]/[CHAT] |
| Chưa thử bất kỳ tính năng nào trên iPhone thật | mọi checkpoint | [USER] |

## 3. Chẩn đoán iPhone theo tính năng

| Tính năng | Safari iOS (web) | Trong app Capacitor | Bằng chứng mã |
|---|---|---|---|
| Bản đồ 3D (WebGL) + fallback 2D | Chạy | Chạy | `index.html:366`, `src/map2d/Map2D.js` |
| Tìm phòng, A\*, chỉ dẫn | Chạy | Chạy | `src/search`, `src/nav` |
| Mốc QR `?at=`/`?from=` | Chạy (Camera iOS quét QR mở Safari) | Cần quét QR trong app hoặc deep link | `src/main.js:525` |
| PDR (DeviceMotion/Orientation) | Có điều kiện: HTTPS + chạm để cấp quyền; mã đã gọi `requestPermission` đúng mẫu | Có điều kiện: thêm `NSMotionUsageDescription`; cách cấp quyền trong WKWebView **Cần xác nhận** trên máy | `src/positioning/pdr_motion.js:65,124` |
| Đọc to (TTS tiếng Việt) | Có điều kiện: phụ thuộc giọng vi-VN cài trên máy; có fallback toast | Như Safari | `src/main.js:900` |
| Beacon tự động | **Không** (không Web Bluetooth). `?beacon=real` trên iOS vẫn gọi `_startBLEAdapter()`, nên lỗi thay vì báo rõ | Có, qua Core Location ranging → nguồn `native` | `src/main.js:542-544`, `src/positioning/position_provider.js:7` |
| Cầu nối laptop `/scan/` | Chỉ ở dev LAN; không có trên bản deploy | Không dùng | `vite.config.js` |
| Thêm vào Màn hình chính (PWA) | Thiếu `<link rel="manifest">`, `apple-touch-icon`; không có service worker (không offline) | Không cần | `index.html` |
| AR | Chưa có (chỉ toast giữ chỗ) | AR-lite làm được (camera + hướng) | `src/main.js:983-986` |

Ước lượng tái sử dụng khi bọc Capacitor: khoảng 80% (nav, ui, pdr, position_provider, dữ liệu JSON, test). Viết mới: adapter native beacon; phần quét QR trong app (nếu cần).

## 4. Nghiên cứu (researcher, 2026-12-04)

Chỉ ghi điểm mới so với báo cáo 11-30. Các điểm đội trưởng chưa đối chiếu được nguồn gốc ghi "Cần xác nhận".

1. **Plugin iBeacon cho Capacitor:** `@capgo/capacitor-ibeacon` (https://github.com/Cap-go/capacitor-ibeacon) còn bảo trì; báo cáo nói nhắm Capacitor 9, v7/v8 hỗ trợ theo yêu cầu — **Cần xác nhận phiên bản** trước khi chọn. `cordova-plugin-ibeacon` bỏ hoang. Báo cáo 11-30 kết luận "phải tự viết plugin" → nay có lựa chọn dùng sẵn, tự viết là dự phòng.
2. **Core Location:** foreground dùng `startRangingBeacons(satisfying: CLBeaconIdentityConstraint)`, quyền `NSLocationWhenInUseUsageDescription`; callback khoảng 1 Hz (Cần xác nhận). `CLMonitor` (iOS 17+) bị báo nhiều lỗi trên diễn đàn Apple (https://developer.apple.com/forums/thread/748706) → chưa nên dùng. Ranging dừng khi tắt màn hình là hành vi mong đợi (https://developer.apple.com/forums/thread/773758) — hợp với yêu cầu chỉ foreground. Thông tin "deprecated từ iOS 18.5": Cần xác nhận.
3. **Phí và build không cần Mac:** Apple Developer Program 99 USD/năm (https://developer.apple.com/support/enrollment/). TestFlight internal tối đa 100 người, không cần review. Codemagic và Capawesome Cloud có free tier khoảng 500 phút macOS/tháng (https://capawesome.io/native-builds/, https://capawesome.io/blog/comparing-ci-cd-platforms-for-ios-apps/). Apple ID miễn phí + Xcode: hồ sơ hết hạn sau 7 ngày, bắt buộc có Mac. Expo EAS chỉ cho React Native.
4. **PWA trên iOS:** service worker/Cache API dùng được; theo https://firt.dev/notes/pwa-ios/, iOS 26 mở trang thêm vào Màn hình chính ở dạng web app kể cả khi thiếu manifest (Cần xác nhận trên máy).
5. **App đo RSSI trên iPhone cho Phase 0 (f):** Beacon Scan (https://apps.apple.com/us/app/id1011834079), Particle Detector (https://apps.apple.com/app/id724226138) — miễn phí; chỉ là công cụ đo, không phải dependency. Lưu ý: iOS chỉ thấy iBeacon khi app biết trước UUID — phải nhập UUID dự án vào app đo (không ghi UUID vào repo).
6. **NFC làm mốc không cần app:** iPhone XS trở lên tự đọc thẻ NFC NDEF chứa URL và mở Safari (https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading). Dán thẻ NFC chứa đúng link `?at=<phòng>` cạnh mã QR → chạm điện thoại là xác nhận mốc. Không cần sửa mã vì luồng `?at=` đã có.
7. Giọng đọc vi-VN trên iOS: researcher ghi "có từ iOS 18.4"; điều này mâu thuẫn với hiểu biết chung là iOS đã có giọng tiếng Việt từ lâu → **Cần xác nhận trên máy thật** (Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói).

## 5. Hướng khắc phục tốt nhất

### Nhánh 1 – Dùng ngay trên Safari (không cần app, không tốn tiền)
Mục tiêu: chủ dự án và người thử mở được trên iPhone trong tuần này; vị trí xác nhận bằng mốc QR/NFC + PDR.

| # | Việc | Ai | Ghi chú |
|---|---|---|---|
| 1.1 | Quyết repo/bản deploy được public hay không | [USER] | Deploy Vercel công khai = công bố bố cục bệnh viện quân y. Nếu không được: Vercel có bảo vệ bằng mật khẩu (gói trả phí, Cần xác nhận) hoặc chỉ chạy `dev:lan` + HTTPS nội bộ (Q26) |
| 1.2 | Merge nhánh Bước 0, deploy tĩnh lên HTTPS | [USER] | Theo `README.md:157`; không cần `vercel.json` |
| 1.3 | Sửa nhỏ cho iOS: chặn `?beacon=real` khi không có `navigator.bluetooth` và báo rõ "iPhone cần app"; thêm web manifest + `apple-touch-icon`; thống nhất tên tầng | [AG] qua `/hin` | Thay đổi nhỏ, có test; cần cổng duyệt |
| 1.4 | In QR (và tùy chọn thẻ NFC) cho vài phòng thử | [USER] | Link sinh theo README |
| 1.5 | Thử trên iPhone thật: QR → mốc, PDR hành lang 10–20 m, đọc to, hiệu năng 3D | [USER] | Ghi model + phiên bản iOS; mang kết quả về [CHAT] |

### Nhánh 2 – App iPhone tự nhận beacon (đáp ứng yêu cầu gốc)
Là spike S1 của Phase 1 trong báo cáo 11-30, cập nhật theo nghiên cứu mới.

| # | Việc | Ai | Ghi chú |
|---|---|---|---|
| 2.1 | Cho phép chạy spike song song Phase 0 và cho phép cài dependency (`@capacitor/core`, `@capacitor/ios`, plugin iBeacon) | [USER]/[CHAT] | Quy tắc bất biến 1 và 2 |
| 2.2 | Đăng ký Apple Developer (99 USD/năm), tài khoản Codemagic hoặc Capawesome Cloud; 1 iPhone thử | [USER] | Tự làm; không đưa khóa ký vào repo |
| 2.3 | Chốt định dạng iBeacon và UUID dự án (bí mật), major = tầng, minor = phòng (đề xuất) | [CHAT] → [USER] | Gắn với chính sách Burn (DoD g) |
| 2.4 | Dựng vỏ Capacitor, adapter `native` gọi plugin → `positionProvider.report({source:'native', ...})`, hysteresis + confidence thật | [AG] | Không đổi phần web còn lại |
| 2.5 | Build cloud → TestFlight → đo với 4 beacon: tần suất, mất gói, đúng phòng | [USER]+[AG] | Trả lời C1, C3, C7, C8 của báo cáo 11-30 |
| 2.6 | ADR chọn Capacitor (A) hay RN/native dựa trên số đo | [CHAT] | Chủ dự án duyệt |

Không đề xuất: web thuần cho beacon trên iPhone; cầu nối laptop làm sản phẩm; `CLMonitor` ở thời điểm này.

### Việc song song không phụ thuộc công nghệ (Phase 0)
Sơ đồ thật + văn bản cho phép (Q1, Q25, Q5); danh sách phòng; bench RSSI trên iPhone bằng app đo ở mục 4.5; chính sách Burn.

## 6. Câu hỏi mở cần mang về Claude Chat

1. Bản web có được đưa lên Internet công khai không (bố cục bệnh viện quân y)? Nếu không, chọn kênh nội bộ nào?
2. Có cho phép chạy Nhánh 2 (spike Capacitor, cài dependency) trước khi Phase 0 đạt DoD không?
3. Ai đăng ký Apple Developer (cá nhân hay bệnh viện) và kênh phát hành cuối (TestFlight, App Store, Apple Business Manager)?
4. Tên tầng F1: "Tầng trệt" hay "Tầng 1"?

## 7. File đã đổi / giới hạn

- Chỉ tạo file này. Không sửa mã, dữ liệu, `PROJECT_STATUS.md`, `HANDOVER.md`, `ROADMAP.md` (việc chỉ đọc).
- Không có executor/verifier/reviewer vì không có diff mã.
- Thông tin web lấy qua researcher; đội trưởng không tự mở lại từng URL. Các mục ghi "Cần xác nhận" phải kiểm trước khi dùng làm căn cứ quyết định.
- Chưa thử trên iPhone thật.
