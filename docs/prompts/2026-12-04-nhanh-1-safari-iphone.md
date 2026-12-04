# Prompt thực thi – Nhánh 1: sửa nhỏ để dùng thử trên iPhone qua Safari

- Ngày: 2026-12-04 · Nhánh làm việc: `chore/buoc-0-bao-toan` (hoặc nhánh mới tách từ đó, xem Q3)
- Phân loại: **SỬA-MÃ** (thêm file mới, sửa nhỏ `index.html`, `src/main.js`, `vite.config.js`, `package.json` mục `scripts.test`, `README.md`) · Rủi ro: **Thấp–Vừa** (đụng `vite.config.js` và đường khởi động BLE)
- Căn cứ: `docs/agent-runs/2026-12-04-1000-ra-soat-va-duong-len-iphone.md` mục 5, Nhánh 1, việc 1.3
- Cổng duyệt: chỉ thực thi khi người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY".

## 1. Mục tiêu

Để bản web build tĩnh (deploy HTTPS) dùng thử trên iPhone Safari gọn gàng hơn:
1. Trên trình duyệt không có Web Bluetooth (iPhone), `?beacon=real` báo rõ lý do và cách thay thế thay cho lỗi kỹ thuật.
2. "Thêm vào Màn hình chính" có tên, biểu tượng và chế độ web app đúng.
3. (Tùy Q1) Thống nhất tên tầng.
4. README có mục ngắn "Dùng trên iPhone (Safari)".

Không làm: service worker/offline, deploy, đổi dữ liệu bản đồ, đổi PDR/QR/route, bất kỳ thứ gì liên quan beacon thật, UUID, Burn.

## 2. Ràng buộc

- Không cài dependency, không đổi `package-lock.json`. Ảnh PNG phải sinh bằng Node thuần (`node:zlib`), không dùng thư viện ảnh.
- Không dùng logo `public/brand/*.jpg` (đang bị gitignore, không vào bản build) — dùng biểu tượng trung tính tự sinh.
- Sao lưu `*.bak-2026-12-04` trước khi sửa mỗi file đã có (đã gitignore).
- Không commit/push/deploy. Không chuyển phase. Không đưa UUID/secret vào file hay log.
- Thay đổi nhỏ nhất; giữ nguyên hành vi trên desktop, `?kiosk`, Chrome Android có Web Bluetooth.

## 3. Việc cụ thể

**B1 – Chặn BLE khi trình duyệt không hỗ trợ** (`src/main.js`, quanh dòng 542–545 và hàm `_startBLEAdapter` dòng ~1442)
- Trước khi import `ble_adapter.js`, nếu `!('bluetooth' in navigator)`: không import adapter, hiện toast tiếng Việt, ví dụ: "Trình duyệt này không đọc được beacon (iPhone cần ứng dụng riêng). Hãy quét mã QR tại phòng hoặc chọn vị trí thủ công." và `return`. Không đổi nhánh có Web Bluetooth.
- Không sửa `bench/`, `ble_adapter.js`.

**B2 – Biểu tượng và web manifest**
- MỚI `tools/gen_app_icons.mjs`: sinh PNG bằng `node:zlib` (tự ghi IHDR/IDAT/IEND + CRC), biểu tượng trung tính (nền màu thương hiệu teal `#0d7a6e`, hình chữ thập hoặc ghim bản đồ màu trắng, không chữ). Kích thước: 180×180 (`apple-touch-icon.png`), 192×192, 512×512. Ghi vào `public/icons/`. Chạy một lần, commit ảnh kết quả là việc của người dùng sau.
- MỚI `public/app.webmanifest`: `name` "Bản đồ Bệnh viện Quân y 7A", `short_name` (≤12 ký tự, ví dụ "Bản đồ 7A"), `lang` "vi", `start_url` "/", `scope` "/", `display` "standalone", `background_color`/`theme_color` khớp `index.html:6`, `icons` 192 và 512.
- `index.html` `<head>`: thêm `<link rel="manifest" href="/app.webmanifest">`, `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`, `<meta name="apple-mobile-web-app-title" content="Bản đồ 7A">`, `<meta name="apple-mobile-web-app-capable" content="yes">` (giữ `mobile-web-app-capable` tương ứng nếu cần). Không xóa thẻ đã có.
- `vite.config.js`: vì `copyPublicDir: false`, mở rộng plugin `generateBundle` hiện có (cùng cách đang emit `publicData` và font) để emit thêm `app.webmanifest` và 3 file `icons/*.png` vào `dist`. Không bật lại `copyPublicDir`, không đổi relay/route dev.

**B3 – Tên tầng** (chỉ làm nếu Q1 chọn phương án A hoặc B; mặc định bỏ qua)

**B4 – README**: thêm 5–8 dòng dưới mục "Bản thử nghiệm mốc QR trên iPhone": trên iPhone dùng được bản đồ, tìm phòng, chỉ đường, đọc to, mốc QR, PDR (`?pdr=1`, cần chạm cấp quyền chuyển động, chỉ chạy qua HTTPS); không có beacon tự động (cần app, xem báo cáo 2026-12-04); tùy chọn dán thẻ NFC NDEF chứa cùng link `/?at=<roomId>` (iPhone XS trở lên — Cần xác nhận trên máy); cách sinh lại biểu tượng: `node tools/gen_app_icons.mjs`.

**B5 – Test**: MỚI `tests/ios_safari.test.mjs` (test tĩnh, chịu CRLF như các test khác):
- `index.html` có đủ 4 thẻ ở B2.
- `public/app.webmanifest` là JSON hợp lệ, đủ trường, icon trỏ tới file có thật.
- 3 PNG có chữ ký PNG và IHDR đúng kích thước.
- `src/main.js`: trong `_startBLEAdapter` có kiểm `'bluetooth' in navigator` trước `import('./positioning/ble_adapter.js')`.
- `vite.config.js` emit `app.webmanifest` và `icons/`.
- Thêm file test vào cuối `scripts.test` trong `package.json` (chỉ sửa dòng này).

## 4. DoD

1. `npm test` đạt toàn bộ (216 + test mới), không test cũ nào bị sửa để qua (trừ khi Q1 = A/B và test tên tầng phải cập nhật theo quyết định).
2. `npm run build` đạt; `dist/` có `app.webmanifest`, `icons/apple-touch-icon.png`, `icons/icon-192.png`, `icons/icon-512.png`; `dist/index.html` chứa link manifest/apple-touch-icon; `dist` không chứa `*.local.json`, `*.jpg` của `public/brand`.
3. `npm run validate` 0 lỗi (cảnh báo cũ 27 node được phép).
4. `node --check` đạt cho `src/main.js`, `vite.config.js`, `tools/gen_app_icons.mjs`.
5. Preview trình duyệt (`npm run preview`, viewport 390×844): mở `/?beacon=real` trong ngữ cảnh không có `navigator.bluetooth` (giả lập bằng xóa thuộc tính trước khi tải, hoặc trình duyệt không hỗ trợ) → thấy toast mới, console không có lỗi import adapter; `/?at=F1_R001` vẫn hoạt động như cũ; manifest tải 200.
6. `git diff --stat` chỉ gồm các file nêu ở mục 3; quét dòng thêm không có UUID/MAC/token.
7. Ghi rõ phần chưa kiểm: iPhone thật (thêm vào Màn hình chính, biểu tượng hiển thị, PDR).

## 5. Câu hỏi (tối đa 3)

- **Q1 – Tên tầng F1:** hiện UI (`src/ui/floorScope.js:2`, test `tests/ui.test.mjs:16`) gọi F1/F2/F3 là "Tầng trệt / Tầng 1 / Tầng 2", còn trường `name` trong `data/floors.json` là "Tầng 1 / 2 / 3" (nhưng `note` F1 ghi "Tầng trệt").
  - Mặc định (khuyến nghị): **bỏ B3 khỏi lần này**, chờ bệnh viện xác nhận cách gọi tầng thật ở Phase 0.
  - A: sửa `data/floors.json` `name` theo UI (đụng dữ liệu, cần `npm run validate`).
  - B: sửa UI theo `data/floors.json` (đổi `floorScope.js` và test).
- **Q2 – Biểu tượng:** mặc định dùng biểu tượng trung tính tự sinh (không logo quân y). Có muốn dùng logo bệnh viện thay không? (Nếu có, logo sẽ vào bản build công khai — cần xác nhận được phép.)
- **Q3 – Nhánh:** mặc định làm tiếp trên `chore/buoc-0-bao-toan` (chưa merge). Hay tách nhánh mới `feat/nhanh-1-safari-iphone` từ nhánh đó?
