# Báo cáo thực thi – Nhánh 1: dùng thử trên iPhone qua Safari

- Ngày: 2026-12-04 · Nhánh: `chore/buoc-0-bao-toan` · **Chưa commit**
- Prompt: `docs/prompts/2026-12-04-nhanh-1-safari-iphone.md` (duyệt bằng "HÃY THỰC THI PROMPT NÀY"; Q1/Q2/Q3 theo mặc định)
- Căn cứ: `docs/agent-runs/2026-12-04-1000-ra-soat-va-duong-len-iphone.md`
- Quy trình: hin-executor → hin-verifier (vòng 1 ĐẠT) → đội trưởng kiểm preview (DoD 5) → rà soát diff (không Chặn)

## 1. Kết quả

**Hoàn thành B1, B2, B4, B5. B3 (tên tầng) bỏ qua theo Q1 mặc định.** Phase giữ nguyên: Chuẩn bị, chờ Phase 0.

## 2. Thay đổi

| File | Loại | Nội dung |
|---|---|---|
| `src/main.js` | Sửa (+5) | Thêm vào đầu `_startBLEAdapter`: khi trình duyệt không có `navigator.bluetooth` thì hiện toast "Trình duyệt này không đọc được beacon (iPhone cần ứng dụng riêng)…" rồi `return`. Phép kiểm đứng trước `load_beacon_map.js` và `ble_adapter.js`. |
| `index.html` | Sửa (+5) | Thêm `manifest`, `apple-touch-icon`, `apple-mobile-web-app-title` "Bản đồ 7A", `apple-mobile-web-app-capable` và `mobile-web-app-capable`. |
| `vite.config.js` | Sửa (+6) | Thêm mảng `appIcons`. `generateBundle` emit thêm `app.webmanifest` và `icons/*.png`. Vẫn `copyPublicDir: false`. |
| `package.json` | Sửa (1 dòng) | Thêm `tests/ios_safari.test.mjs` vào cuối `scripts.test`. |
| `README.md` | Sửa (+8) | Thêm mục "Dùng trên iPhone (Safari)". |
| `tools/gen_app_icons.mjs` | Mới | Sinh PNG bằng Node thuần (`node:zlib`, CRC32), nền teal `#0d7a6e`, chữ thập trắng, khử răng cưa 4×4. |
| `public/app.webmanifest` | Mới | Ngôn ngữ vi, standalone, màu `#f1f5f7`, có icon 192 và 512. |
| `public/icons/*.png` | Mới | `apple-touch-icon.png` 180, `icon-192.png`, `icon-512.png`. |
| `tests/ios_safari.test.mjs` | Mới | 5 test tĩnh, chịu được CRLF. |

Các file sửa đều có bản sao lưu `*.bak-2026-12-04` (đã gitignore).

## 3. Kiểm chứng (lệnh thật)

| DoD | Kết quả | Bằng chứng |
|---|---|---|
| 1 | ĐẠT | `npm test`: 221/221, gồm 216 cũ và 5 mới. `git diff tests/` rỗng, tức không sửa test cũ. |
| 2 | ĐẠT | `npm run build` đạt, chỉ còn cảnh báo cũ chunk >500 kB. `dist/` có `app.webmanifest` và 3 icon; `dist/index.html` có link manifest và apple-touch-icon. Trong dist không có `*.local.json` hay `*.jpg`. |
| 3 | ĐẠT | `npm run validate`: 0 lỗi, 1 cảnh báo cũ (27 nút không tới từ F1_N019). |
| 4 | ĐẠT | `node --check` đạt cho `src/main.js`, `vite.config.js`, `tools/gen_app_icons.mjs`. |
| 5 | ĐẠT (trên dev server) | Ở viewport 390×844, xóa `Navigator.prototype.bluetooth` trong iframe trước khi `main.js` chạy, rồi mở `/?beacon=real`. Kết quả: toast mới hiện đúng văn bản, không có lỗi hay unhandled rejection, không tải `ble_adapter`/`load_beacon_map`. `/?at=F1_R001` hiện "Mốc đã xác nhận", không lỗi. `/app.webmanifest` trả 200 `application/manifest+json`, 3 icon trả 200 `image/png`. |
| 6 | ĐẠT | `git diff --stat`: 5 file (+25/−1). File mới đúng phạm vi mục 3. Quét UUID/MAC/token: không có. `package-lock.json` không đổi. |
| 7 | Ghi nhận | Chưa thử trên iPhone thật (xem mục 4). |

Kiểm thêm: 3 PNG có chữ ký PNG đúng và IHDR đúng 180/192/512. Bản trong `dist` giống hệt bản trong `public`.

## 4. Còn lại / giới hạn

- DoD 5 chạy trên dev server (`vite-dev`), không chạy trên `npm run preview`. Bản build đã được kiểm riêng bằng cách liệt kê file trong `dist`.
- **Chưa kiểm trên iPhone thật:** Thêm vào Màn hình chính (tên, biểu tượng, chế độ standalone), PDR qua HTTPS, đọc to, thẻ NFC (Cần xác nhận).
- Khi mở từ Màn hình chính, app luôn vào `start_url` "/", nên tham số `?at=` không được giữ. Đây là hành vi bình thường của web app.
- `apple-mobile-web-app-capable` là thẻ cũ; iOS mới dựa vào `display` trong manifest. Giữ cả hai không gây hại.
- Biểu tượng chữ thập trắng trên nền teal là trung tính, khác quy cách chữ thập đỏ trên nền trắng. Nếu muốn dùng logo bệnh viện, cần chủ dự án quyết (Q2).
- Rà soát (đội trưởng tự rà diff, không gọi agent riêng): **không có mục Chặn**.
- Chưa commit. Các file chưa theo dõi có sẵn trước phiên (`.agents/`, `AGENTS.md`, 2 file docs 2026-12-04) không bị đụng.

## 5. Tiếp theo

- Chủ dự án: commit Nhánh 1 (gồm `public/icons/*.png`) khi đồng ý. Deploy HTTPS (Vercel) chỉ làm sau khi chốt việc có công khai bố cục bệnh viện hay không. Sau đó thử trên iPhone thật theo mục 4.
- Mang về Claude Chat:
  - tên tầng F1 (B3);
  - có công khai bản web không;
  - Nhánh 2 (Capacitor + beacon): có chạy spike trước Phase 0 không;
  - ai đăng ký Apple Developer.
