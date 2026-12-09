# HƯỚNG DẪN SỬ DỤNG – Hospital Indoor Navigation (Bệnh viện Quân y 7A)

Tài liệu dành cho người nhận bộ mã nguồn để **cài đặt, cấu hình, chạy thử và triển khai**. Viết theo trạng thái dự án ngày **2026-12-09**, nhánh `feat/spike-capacitor-ios`. Mọi điều chưa kiểm chứng được ghi **"Cần xác nhận"**.

> **Trạng thái thật của dự án (đọc trước khi triển khai):**
> - Đây là **bản thử nghiệm (prototype)**. Bản đồ, phòng, beacon trong `data/` là **dữ liệu mẫu/giả định** (`manifest.json` ghi `0.1.0-prototype`; 45 beacon ở trạng thái `SIMULATED`/`planned`). Lệnh `npm run validate` cố ý hiện cảnh báo về điều này.
> - Chưa có sơ đồ mặt bằng thật và chưa lắp beacon thật được chốt, nên **chưa dùng làm công cụ dẫn đường thật cho bệnh nhân**.
> - Trên web, vị trí đến từ: chọn thủ công, mã QR (`?at=`), hoặc cầu nối máy tính. **Trình duyệt không đọc được iBeacon** (Chrome/Safari không đưa UUID/Major/Minor cho trang web). Đọc beacon trên iPhone cần **app iOS (Capacitor)**; app này **chưa được thử trên iPhone thật** (xem mục 7).

---

## 1. Yêu cầu

| Việc | Cần có |
|---|---|
| Chạy web, kiểm thử, build | Node.js **18 trở lên** (`node -v`), npm. Máy Windows đã kiểm; macOS/Linux: Cần xác nhận |
| Dev server HTTPS (la bàn/PDR trên điện thoại) | Có `openssl` (đi kèm Git for Windows). Trên macOS/Linux: Cần xác nhận |
| Trang quản trị beacon + cầu nối BLE | Python 3.9+ và Bluetooth adapter trên laptop **Windows** |
| App iOS đọc beacon | MacBook + Xcode 26+, Node.js **22+**, iPhone iOS 15+, tài khoản Apple (chi tiết `docs/IOS_BUILD.md`) |
| Điện thoại thử trên mạng nội bộ | Cùng Wi-Fi với máy chạy dev server |

## 2. Cài đặt và chạy trên máy tính

Chạy trong thư mục gốc của dự án:

```powershell
npm install
npm run dev
```

Trình duyệt tự mở `http://localhost:5173`. **Phải mở qua `http://localhost`, không mở file `index.html` trực tiếp (`file://`)**, vì khi đó dữ liệu `/data/*.json` không tải được.

Dữ liệu mẫu đã có sẵn trong `data/`. Lệnh `node tools/generate_data.mjs` **sinh lại toàn bộ** `data/*.json` từ mẫu tầng; chỉ chạy khi thật sự cần đổi dữ liệu mẫu, và sao lưu `data/` trước (Cần xác nhận có nên chạy trên bản đã bàn giao).

Các lệnh trong `package.json`:

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` (hoặc `npm start`) | Dev server Vite, cổng 5173 |
| `npm run dev:lan` | Dev server cho điện thoại cùng Wi-Fi (HTTP, in link IP LAN) |
| `npm run dev:https` | Như trên nhưng HTTPS, cổng **5443** (cho la bàn, PDR) |
| `npm run build` | Build bản web tĩnh vào `dist/` |
| `npm run preview` | Xem thử bản build |
| `npm run validate` | Kiểm tra dữ liệu bản đồ (kỳ vọng 0 lỗi; hiện 3 cảnh báo, xem mục 8) |
| `npm test` | Chạy toàn bộ kiểm thử tự động (297 test đạt ngày 2026-12-09) |
| `npm run build:ios` | Build bản web cho app iOS (cần file bản đồ beacon thật, mục 5 và 7) |

### Tham số trên địa chỉ (URL)

| Tham số | Tác dụng |
|---|---|
| `?debug=1` | Lớp debug: FPS, thời gian tải |
| `?force2d=1` | Bỏ qua WebGL, dùng bản đồ 2D |
| `?dev=1` | Hiện nút Xuất GLB và mô phỏng mất tín hiệu |
| `?kiosk=1` | Chế độ kiosk (chữ lớn, nút to) |
| `?at=<mã phòng>` | Đặt điểm đứng theo mốc (dùng cho mã QR), ví dụ `?at=F1_R101` |
| `?from=<mã phòng>` | Đặt điểm xuất phát |
| `?pdr=1` | Ước lượng bước đi bằng cảm biến (cần HTTPS và chạm để cấp quyền chuyển động) |
| `?mock=1` | Chấm vị trí tự đi để thử. **Chỉ chạy khi `npm run dev`**; bản `build`/`preview`/app iOS không kích hoạt được |

Mã phòng có dạng `F<tầng>_R<số>` (ví dụ `F1_R101`).

## 3. Thử trên điện thoại

1. Chạy `npm run dev:lan` và mở link `Network: http://<IP>:5173` trên điện thoại cùng Wi-Fi.
2. Windows Defender Firewall có thể hỏi quyền: chọn **Cho phép** (mạng Private). Wi-Fi công cộng/mạng bệnh viện có thể chặn giữa các thiết bị ("client isolation"); khi đó điện thoại không vào được.
3. Qua `http://<IP>` thì **camera, cảm biến hướng, GPS, Web Bluetooth không hoạt động**. Muốn thử la bàn/PDR: chạy `npm run dev:https` và mở `https://<IP>:5443`.
   - Chứng chỉ tự ký tạo bằng `openssl`, lưu ở `%USERPROFILE%\.hin-dev-https` (ngoài dự án). **Không chia sẻ file `key.pem`.**
   - iPhone/Safari lần đầu cảnh báo chứng chỉ: **Show Details → visit this website**, chỉ chấp nhận cho đúng địa chỉ máy của bạn.
   - Server dev chỉ dùng trong mạng tin cậy; tắt bằng Ctrl+C khi xong.
4. Luồng bản đồ di động (khám phá → tìm kiếm → thiết lập tuyến → dẫn đường) chỉ bật khi màn hình rộng tối đa 700 px, và không bật khi `?kiosk`, `?force2d`, `?model=glb`.
5. Nhãn "Thử nghiệm" trong giao diện (Giấy khám, vị trí) nhắc rằng đang dùng dữ liệu mẫu.

Đã xoay được bản đồ theo hướng trên iPhone thật (iOS 18.7, Safari, 2026-12-07); độ đúng của hướng chưa đo.

## 4. Mốc QR cho điện thoại

```powershell
node tools/gen_qr_links.mjs https://<tên-miền-của-bản-triển-khai>
```

Lệnh tạo danh sách link `/?at=<mã phòng>` tại `tools/out/qr_links.html`. Dùng danh sách này để làm mã QR dán tại đúng mốc ngoài thực địa. Chỉ làm QR cho mốc được phép công khai. Mã QR chỉ chứa mã mốc tĩnh, không chứa dữ liệu cá nhân.

## 5. Cấu hình beacon

Có **ba file cấu hình chứa UUID thật**, đều bị Git bỏ qua và **không bao giờ được đưa lên GitHub hay gửi chung với mã nguồn**:

| File | Dùng cho | Tạo từ |
|---|---|---|
| `data/beacons.local.json` | Danh sách beacon thật (UUID, Major, Minor, tọa độ) dùng ở dev và trang quản trị | Sao chép `data/beacons.local.example.json` rồi điền; hoặc chạy `tools/beacon_setup/new_project_uuid.ps1` để sinh UUID dự án |
| `tools/beacon_bridge/allowlist.json` | Danh sách beacon mà cầu nối BLE được phép chuyển tiếp | `tools/beacon_bridge/allowlist.json.example` |
| `data/beacon-map.local.json` | Bản đồ beacon → phòng cho **app iOS** | Chủ dự án gửi riêng (định dạng ở dưới) |

Định dạng khóa beacon: `<uuid viết thường>-<major>-<minor>`. Ví dụ (giá trị giả):

```json
[
  { "beaconKey": "00000000-0000-0000-0000-000000000000-1-1", "roomId": "F1_R001", "roomName": "Tên phòng" }
]
```

**Chạy trang quản trị beacon (kỹ thuật viên, trên laptop Windows có Bluetooth):**

```powershell
# Cửa sổ 1 – cầu nối Python (lần đầu tạo môi trường riêng)
cd tools/beacon_bridge
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy allowlist.json.example allowlist.json   # rồi mở file, điền khóa beacon thật
python bridge.py

# Cửa sổ 2 – dev server
npm run dev
# Mở http://localhost:5173/beacon-admin.html
```

Kiểm tra phần giải mã của cầu nối (không cần Bluetooth): `python -m unittest test_ibeacon -v` trong `tools/beacon_bridge`.

**Quy tắc bắt buộc về beacon:**
- **Không** bấm Burn/Program hay ghi cấu hình vĩnh viễn lên beacon. Chỉ chủ dự án thực hiện, sau khi có văn bản chốt cấu hình.
- Beacon đang ở chế độ **Run in RAM** sẽ **mất cấu hình khi mất điện hoặc reset** (xem `docs/HARDWARE.md` mục 5). Khi đó UUID đang phát không còn khớp file cấu hình, và app sẽ không thấy beacon.
- Quy trình lắp đặt, đo RSSI và hiệu chỉnh: xem `HUONG_DAN.md` (hướng dẫn vận hành phần cứng, tách biệt với tài liệu này). Khoảng cách lắp, độ cao: **Cần xác nhận** theo khảo sát hiện trường.

## 6. Build và triển khai bản web

```powershell
npm ci
npm run build
npm run preview
```

- Kết quả nằm ở `dist/` (trang chính, trang `scan/`, trang `beacon-admin`). Đây là **site tĩnh**: có thể đặt trên máy chủ web tĩnh bất kỳ.
- Bản build chỉ chứa dữ liệu mẫu được liệt kê tường minh trong `vite.config.js` (bản đồ, phòng, nút, cạnh, beacon mẫu, geofence, kế hoạch khám mẫu), font và ảnh thương hiệu. **Cấu hình beacon thật không nằm trong bản build.**
- Các đường dẫn `/api/*` (cầu nối vị trí giữa laptop và điện thoại, ghi vị trí beacon) **chỉ có ở dev server**, không có ở bản build/`preview`. Vì vậy trang quản trị beacon và "Sơ đồ X,Y" cần dev server.
- Điện thoại dùng cảm biến hướng/camera/GPS thì trang phải phục vụ qua **HTTPS**.
- README ghi cách dùng Vercel: preset **Vite**, Build Command `npm run build`, Output Directory `dist`. Việc triển khai Vercel đang **tạm hoãn**; nền tảng chính thức, tên miền, quyền truy cập, và việc bệnh viện cho phép công khai dữ liệu bản đồ: **Cần xác nhận**. Không đưa bản đồ bệnh viện lên mạng công khai khi chưa được cho phép (xem `docs/PRIVACY_SECURITY.md`).
- Không chạy `npm run build:ios` rồi triển khai thư mục `dist/` lên web: lệnh đó đã được viết để xóa file bản đồ beacon khỏi `dist/`, nhưng để chắc chắn hãy dùng `npm run build` cho bản web.

## 7. App iPhone đọc beacon (Capacitor)

Chi tiết từng bước, bảng kiểm tra trên máy thật và lỗi thường gặp: **`docs/IOS_BUILD.md`**. Tóm tắt:

1. Trên Mac: `git switch feat/spike-capacitor-ios`.
2. Đặt `data/beacon-map.local.json` (xin chủ dự án gửi riêng) đúng đường dẫn.
3. `npm ci`, `npm run build:ios`, `npx cap open ios`.
4. Trong Xcode: chọn Team, Bundle ID `vn.quany7a.hin` (đăng ký được hay không: Cần xác nhận), cắm iPhone, bật Developer Mode, **Run** (không dùng Simulator, vì Simulator không dò được beacon).
5. Trong app: cấp quyền vị trí **Khi dùng ứng dụng** với **Vị trí chính xác** bật, bật Bluetooth. Lần đầu iPhone có thể hỏi thêm quyền Bluetooth: app chỉ dùng để biết Bluetooth bật hay tắt, không quét hay kết nối thiết bị Bluetooth nào.
6. Mở màn **Chẩn đoán beacon** để thấy số beacon, RSSI, thời điểm mẫu cuối. Khóa beacon hiển thị đã được che (`XXXXXXXX…` + 4 ký tự cuối). Không chia sẻ ảnh chụp màn hình ra ngoài nhóm dự án khi chưa xem lại.

Giới hạn của app: chỉ quét **khi app đang mở** (không chạy nền); iOS chỉ dò UUID đã khai báo trước; Simulator không dùng được; chưa có TestFlight/App Store/Android.

**Chưa kiểm chứng:** mã Swift (kể cả phần phát hiện Bluetooth tắt) được viết trên Windows và **chưa từng biên dịch**; app **chưa chạy trên iPhone thật**. Các tiêu chí M1–M4 (biên dịch và chạy trên iPhone, thấy beacon đúng UUID và báo mất tín hiệu, các thông báo quyền/Bluetooth, quét liên tục 10 phút) đều là **Cần xác nhận** cho tới khi có bằng chứng. Nếu Xcode báo lỗi biên dịch, gửi nguyên văn lỗi (che mọi UUID) cho chủ dự án.

## 8. Kiểm tra sau khi cài

```powershell
npm test
npm run build
npm run validate
```

Kết quả đã ghi nhận ngày 2026-12-09 trên máy Windows của dự án: `npm test` 297/297 đạt; `npm run build` đạt; `npm run validate` 0 lỗi, 3 cảnh báo (2 cảnh báo "dữ liệu bản đồ/beacon chưa phải dữ liệu thật", 1 cảnh báo liên thông đồ thị đã có từ trước). Máy của bạn có thể khác; nếu lệnh nào lỗi, xem mục 10.

## 9. Quyền riêng tư và bảo mật

- Định vị và tính đường chạy **trên thiết bị**. Vị trí người dùng chỉ ở bộ nhớ trang/app, **không lưu, không gửi đi, không đưa vào URL**. Không cần tài khoản để dùng.
- Camera (AR) xử lý tại chỗ, không ghi, không lưu, không gửi hình.
- Không đưa UUID/Major/Minor thật, khóa, mật khẩu vào mã nguồn, log, ảnh chụp, tin nhắn hay commit. App iOS đặt `loggingBehavior: "none"` trong `capacitor.config.json` để không in dữ liệu beacon ra console; không đổi giá trị này trừ khi gỡ lỗi, và đổi lại ngay.
- Pháp luật áp dụng cho dữ liệu vị trí, dữ liệu bản đồ bệnh viện quân y: **Cần xác nhận** với pháp chế/bệnh viện (xem `docs/PRIVACY_SECURITY.md`).

### Đóng gói để gửi người khác – nên và không nên

**Cách an toàn nhất là gửi qua Git** (kho mã), vì `.gitignore` đã loại các file nhạy cảm. Nếu bắt buộc nén thư mục, **loại bỏ**:

- `data/beacon-map.local.json`, `data/beacons.local.json` và các bản `data/beacons.local.json.bak-*`
- `tools/beacon_bridge/allowlist.json`
- `ios/App/App/public/` (sau `build:ios` chứa bản đồ beacon có UUID thật)
- `bench/measurements/*.csv` (kết quả đo RSSI thực tế)
- `node_modules/`, `dist/`, `tools/.venv/`, `tools/beacon_bridge/.venv/`
- mọi file `*.bak-*`
- `.claude/`, `CLAUDE.md`, `AGENTS.md`, `docs/prompts/`, `docs/agent-runs/` (tài liệu nội bộ của agent, không đưa lên GitHub)
- `assets/floorplans/`, `assets/models/*.glb`, `data/survey/`, `data/sample/` (dữ liệu bệnh viện chưa được phép công bố; `.gitignore` đã loại các mục này)

Các file cấu hình beacon thật gửi **riêng**, qua kênh người nhận tin cậy, không đính vào email/issue/pull request công khai.

## 10. Khắc phục sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Bản đồ trắng hoặc không tải dữ liệu | Mở qua `http://localhost:5173`, không dùng `file://`. Nhấn F12 xem Console |
| "Bản đồ 3D không hiển thị được" | Xem thông báo `[WebGL]` trong Console, kiểm tra `chrome://gpu` (WebGL phải là Hardware accelerated), tạm dùng `?force2d=1` |
| Điện thoại không vào được link IP | Cùng Wi-Fi? Cho phép firewall (mạng Private)? Mạng có "client isolation"? |
| Điện thoại không xoay theo hướng, không có camera | Cần HTTPS: dùng `npm run dev:https` và chấp nhận cảnh báo chứng chỉ |
| Gõ thiếu `https://` | Cổng 5443 tự chuyển sang `https` |
| `npm run build:ios` báo thiếu file bản đồ beacon | Xin chủ dự án gửi `data/beacon-map.local.json` và đặt đúng đường dẫn |
| App iOS không thấy beacon | Bluetooth bật? Quyền Vị trí chính xác? Beacon có nguồn và còn cấu hình (Run in RAM mất khi mất điện)? UUID trong file bản đồ có đúng beacon đang phát? Màn Chẩn đoán có gợi ý tương ứng |
| Lỗi biên dịch Swift trong Xcode | Gửi nguyên văn lỗi (che UUID) cho chủ dự án |
| `npm audit` báo lỗ hổng trong công cụ build | Không chạy `npm audit fix --force` (có thể đổi phiên bản đã ghim) |

## 11. Việc cần xác nhận trước khi triển khai thật

1. Sơ đồ mặt bằng thật và danh sách beacon thật (hiện toàn bộ là dữ liệu mẫu/giả định).
2. Bệnh viện cho phép hiển thị/lưu trữ bản đồ ở đâu, ở mức chi tiết nào; văn bản pháp luật áp dụng cho dữ liệu vị trí.
3. Nền tảng và địa chỉ triển khai chính thức (Vercel hay máy chủ khác); tên miền; HTTPS.
4. Biên dịch và chạy app iOS trên iPhone thật (M1–M4 trong `docs/IOS_BUILD.md`); Bundle ID `vn.quany7a.hin` có đăng ký được không; số phiên bản macOS phù hợp với Xcode 26.
5. Chạy dev server HTTPS và các lệnh trên macOS/Linux (mới kiểm trên Windows).
6. Ngưỡng "mất tín hiệu": vị trí trong app dùng 15 giây, bộ xác định phòng ở màn quét dùng 10 giây; có thống nhất hai ngưỡng không.
7. Khoảng cách, độ cao lắp beacon và công suất phát theo khảo sát thực địa.

## 12. Tài liệu liên quan

`README.md` (tổng quan, cách chạy) · `docs/IOS_BUILD.md` (app iOS) · `HUONG_DAN.md` (lắp đặt, đo RSSI beacon) · `tools/beacon_bridge/README.md` (cầu nối BLE) · `docs/HARDWARE.md` (phần cứng beacon) · `docs/PRIVACY_SECURITY.md` · `docs/ARCHITECTURE.md` · `docs/DATA_MODEL.md`
