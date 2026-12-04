# Báo cáo thực thi: bỏ Claude Chat, ghi 4 quyết định, đổi tên tầng, dùng logo làm biểu tượng

- Ngày: 2026-12-04. Nhánh: `chore/buoc-0-bao-toan` (HEAD `96c9733`). **Chưa commit.**
- Prompt: `docs/prompts/2026-12-04-bo-claude-chat-va-chot-4-quyet-dinh.md`, duyệt bằng "HÃY THỰC THI PROMPT NÀY" với các lựa chọn:
  - Q1: dùng cả logo ngang thu nhỏ;
  - Q2: chủ dự án tự đăng ký Apple Developer;
  - Q3: công khai cả `quan-y-7a-care.jpg`.
- Quy trình:
  - hin-executor thực thi;
  - hin-verifier kiểm, ĐẠT ngay vòng 1 (DoD 1–5, 7, 8);
  - đội trưởng tự kiểm preview (DoD 6) và tự rà diff: không có mục Chặn.

## 1. Kết quả

**Hoàn thành cả 4 mục A–D.** Phase giữ nguyên: Chuẩn bị → chờ Phase 0. Spike Nhánh 2 là ngoại lệ được phép trước Phase 0, chưa bắt đầu.

## 2. Thay đổi (20 file sửa, +103/−70; 3 file mới)

| Mục | File | Nội dung |
|---|---|---|
| A | `CLAUDE.md` §1, §5 | Bỏ vai Claude Chat. Gặp câu hỏi mở thì DỪNG, ghi vào "Câu hỏi mở" và hỏi thẳng người dùng. Mẫu báo cáo đổi thành "Tiếp theo: …; câu hỏi cho chủ dự án". Cổng duyệt và §3 giữ nguyên. |
| A | `docs/WORKFLOW.md`, `README.md`, `.claude/commands/hin.md`, `.claude/skills/{hospital-nav-workflow,ble-calibration,floorplan-to-glb}.md`, `HUONG_DAN.md`, `docs/PIPELINE_RERUN.md` | Bỏ các chỗ giao việc cho Chat hoặc dặn "mang về Chat". Chỗ ghi lịch sử giữ nguyên. |
| B | `ROADMAP.md` | Thêm mục "Quyết định 2026-12-04" (5 dòng). Nhãn `[CHAT]` giữ tên, đổi định nghĩa. Đóng câu 28 và phần `CLAUDE.md` của câu 35. Thêm câu 36. |
| B | `.gitignore` | Bỏ `public/brand/*.jpg` và sửa chú thích. |
| C | `data/floors.json` | Chỉ sửa 9 trường `name`: F1 thành "Tầng trệt", F<n> thành "Tầng <n-1>". Không chạy lại generator. |
| C | `tools/generate_data.mjs` | Đổi quy tắc đặt `name` cho khớp. |
| D | `tools/gen_app_icons.ps1` (mới) | Dùng System.Drawing có sẵn trong PowerShell 5.1. Vẽ cả logo ngang lên nền trắng vuông, lề 8%. |
| D | `public/icons/*.png` | Sinh lại 3 file 180, 192 và 512 px. |
| D | `tools/gen_app_icons.mjs` | Thêm chú thích: file này giờ là phương án dự phòng. |
| D | `public/app.webmanifest` | `background_color` đổi thành `#ffffff`. |
| D | `vite.config.js` | Emit `brand/quan-y-7a-logo.jpg` và `brand/quan-y-7a-care.jpg`. `copyPublicDir` vẫn là `false`. |
| D | `tests/ios_safari.test.mjs` | Sửa kiểm `background_color`, thêm 1 test cho 2 jpg. |
| D | `README.md` | Sửa dòng biểu tượng và lệnh sinh lại. |
| D | `public/brand/quan-y-7a-logo.jpg`, `public/brand/quan-y-7a-care.jpg` | Lần đầu đưa vào repo (trước đây bị ignore). |

Đã sao lưu `*.bak-2026-12-04` hoặc `-2` cho các file đã có (đều nằm trong gitignore).

## 3. Kiểm chứng (lệnh thật)

| DoD | Kết quả | Bằng chứng |
|---|---|---|
| 1 | ĐẠT | `npm test`: 222/222. Chỉ `tests/ios_safari.test.mjs` bị sửa, đúng như mục D cho phép. |
| 2 | ĐẠT | `npm run validate`: 0 lỗi, 1 cảnh báo cũ (27 node không tới được từ F1_N019). |
| 3 | ĐẠT | `npm run build` đạt (còn cảnh báo cũ: chunk >500 kB). `dist/brand` có logo (6 237 B) và care (1 055 691 B), có 3 icon và manifest, không có `*.local.json` hay `*.bak*`. |
| 4 | ĐẠT | IHDR đúng 180, 192, 512. Xem bằng mắt: logo "7a Military Hospital" rõ, nằm giữa nền trắng. |
| 5 | ĐẠT | Diff `floors.json` chỉ đổi 9 dòng `name`. Grep "Claude Chat / về Chat / sang Chat" chỉ còn câu "không dùng nữa" và chỗ lịch sử ROADMAP:284. |
| 6 | ĐẠT (dev server) | Preview 390×844 với `/?at=F1_R001`: thanh tầng hiện "Tầng trệt / Tầng 1 / Tầng 2" và "Mốc đã xác nhận". Icon, manifest và 2 jpg đều trả 200. Ảnh logo và care tải xong (naturalWidth 316 và 2600). |
| 7 | ĐẠT | `git status` hiện 2 jpg là file mới. `git check-ignore` trả mã 1, tức không bị ignore. |
| 8 | ĐẠT | `node --check` đạt cho `generate_data.mjs`, `gen_app_icons.mjs`, `vite.config.js`, `ios_safari.test.mjs`. |

Kiểm thêm:
- `package.json` và `package-lock.json` không đổi.
- Không có UUID, MAC hay token trong các dòng thêm.

## 4. Còn lại / giới hạn

- Logo gốc chỉ 316×97 px nên icon 512 px hơi mềm. Nếu bệnh viện có logo độ phân giải cao hoặc vector, chạy lại `tools/gen_app_icons.ps1`.
- Bản build nặng thêm khoảng 1 MB vì có `quan-y-7a-care.jpg`.
- `tools/gen_app_icons.ps1` chỉ chạy trên Windows (System.Drawing).
- Trường `note` của F1 trong `floors.json` vẫn là "Tầng trệt", trùng với `name` nhưng không gây hại.
- Chưa thử trên iPhone thật, chưa deploy, chưa commit.

## 5. Tiếp theo

- Chủ dự án commit thay đổi này, gồm 2 jpg và `tools/gen_app_icons.ps1`.
- Deploy Vercel: chủ dự án tự làm. Sau đó thử trên iPhone thật theo HANDOVER.
- Lập prompt riêng "Spike Nhánh 2":
  - Capacitor iOS shell: cần duyệt cài `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`;
  - plugin beacon: Cần xác nhận;
  - build trên cloud và TestFlight: chủ dự án cần có tài khoản Apple Developer cá nhân.
