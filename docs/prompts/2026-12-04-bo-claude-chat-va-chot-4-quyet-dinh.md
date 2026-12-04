# Prompt thực thi – Bỏ Claude Chat, ghi 4 quyết định, đổi tên tầng, dùng logo làm biểu tượng

- Ngày: 2026-12-04 · Nhánh: `chore/buoc-0-bao-toan` (HEAD `96c9733`; ngoài `.agents/` và `AGENTS.md` chưa theo dõi thì cây làm việc sạch)
- Phân loại: **SỬA-MÃ + DỮ-LIỆU + TÀI-LIỆU** · Rủi ro: **Vừa**. Đụng `CLAUDE.md`, `data/floors.json` và bộ sinh dữ liệu, `.gitignore`, logo vào bản build.
- Cổng duyệt: chỉ thực thi khi người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY".

## 1. Quyết định của chủ dự án (2026-12-04, nguyên văn ý)

1. Từ nay không làm việc với Claude Chat. Bàn phương án, lập kế hoạch và thực thi đều làm trong Claude Code.
2. Công khai bản web.
3. Tầng F1 gọi là "Tầng trệt".
4. Nhánh 2 (Capacitor + beacon): chạy thử nghiệm (spike) trước Phase 0.
5. Thay biểu tượng trung tính bằng logo bệnh viện.

## 2. Mục tiêu

- A. Tài liệu quy trình phản ánh quyết định 1.
- B. Ghi quyết định 2–5 vào `ROADMAP.md` để không phải hỏi lại.
- C. Dữ liệu tầng thống nhất với UI theo quyết định 3.
- D. Biểu tượng "Thêm vào Màn hình chính" dùng logo; bản build công khai có logo (sửa luôn lỗi build hiện tại thiếu `/brand/quan-y-7a-logo.jpg`).

**Không làm:**
- deploy, push, merge;
- cài Capacitor hay bất kỳ dependency nào; spike Nhánh 2 cần prompt riêng (xem mục 6);
- ảnh `quan-y-7a-care.jpg` (ảnh đội ngũ phẫu thuật) vẫn giữ ngoài repo và build (xem Q3);
- không đổi ID tầng, tọa độ, phòng, đồ thị.

## 3. Việc cụ thể

**A – Bỏ vai Claude Chat** (chỉ sửa câu chữ, giữ cấu trúc)
- `CLAUDE.md` §1:
  - bỏ vai "Claude Chat";
  - thay câu "DỪNG … báo người dùng mang về Chat" bằng "DỪNG, ghi vào 'Câu hỏi mở' và hỏi thẳng người dùng trong phiên";
  - giữ nguyên cổng duyệt "HÃY THỰC THI PROMPT NÀY" của `/hin` và `/doi`.
- `CLAUDE.md` §2/§5: bỏ ý "đủ chi tiết để chép sang Chat"; mẫu báo cáo: "Tiếp theo: <bước kế; câu hỏi cho chủ dự án>".
- `docs/WORKFLOW.md`, `README.md` §5, `.claude/commands/hin.md`, `.claude/skills/hospital-nav-workflow.md`, `.claude/skills/ble-calibration.md`, `.claude/skills/floorplan-to-glb.md`, `ROADMAP.md`, `HUONG_DAN.md`, `docs/PIPELINE_RERUN.md`:
  - sửa các chỗ giao việc cho Claude Chat hoặc bảo "mang về Chat" (theo grep hiện có 37 chỗ trên 10 file);
  - chỗ mang tính lịch sử thì giữ nguyên.
- **Không** sửa lịch sử trong `HANDOVER.md`, `PROJECT_STATUS.md`, `docs/agent-runs/`, `docs/prompts/`.

**B – Ghi quyết định** (`ROADMAP.md`)
- Thêm mục "Quyết định 2026-12-04" với 5 dòng ở mục 1. Đóng các câu hỏi mở tương ứng: có công khai bản web không, tên tầng, Nhánh 2/spike, logo. Ghi chú: "Spike Nhánh 2 là ngoại lệ được chủ dự án cho phép trước Phase 0, không phải chuyển phase; Phase hiện tại vẫn là Chuẩn bị".
- `.gitignore`: sửa chú thích dòng "Dữ liệu/hình ảnh bệnh viện chưa được phép công bố" cho đúng. Bỏ `public/brand/*.jpg`, thay bằng `public/brand/quan-y-7a-care.jpg`, để logo vào repo còn ảnh đội ngũ vẫn bị loại (theo Q3).

**C – Tên tầng** (phương án A của prompt Nhánh 1: dữ liệu theo UI)
- `tools/generate_data.mjs` ~dòng 276–279: `name` thành F1 "Tầng trệt", F<n> "Tầng <n-1>"; `note` F1 để rỗng hoặc giữ "Tầng trệt".
- `data/floors.json`: sửa trực tiếp trường `name` (và `note` cho khớp) của 9 tầng. **Không chạy lại `generate_data.mjs`** vì có thể ghi đè dữ liệu đã chỉnh tay. Chỉ sửa đúng 2 trường này.
- `src/ui/floorScope.js` và `tests/ui.test.mjs:16` giữ nguyên, vì đã là "Tầng trệt / Tầng 1 / Tầng 2".
- Tìm các nơi khác hiển thị `floor.name` (scan/, bench/, tools/beacon_placement_server.mjs, các test ghi `floors.json`) và xác nhận không có test nào gắn chuỗi "Tầng 1" cho F1. Nếu có thì báo lại, không tự sửa test.

**D – Logo làm biểu tượng**
- Logo `public/brand/quan-y-7a-logo.jpg` (6 KB) có dạng ngang: biểu tượng "7a" kèm chữ thập ở trái, chữ "Military Hospital" ở phải. Node thuần không giải mã được JPEG và không được cài thư viện. Dùng **System.Drawing có sẵn trong Windows PowerShell 5.1** (không cài gì):
  - MỚI `tools/gen_app_icons.ps1`: đọc logo, vẽ lên nền trắng vuông theo Q1 (mặc định chỉ cắt phần biểu tượng "7a + chữ thập" bên trái, căn giữa, lề khoảng 12%), xuất 3 PNG ghi đè `public/icons/{apple-touch-icon 180, icon-192, icon-512}.png`. Vị trí cắt ghi thành hằng số có chú thích; executor xem ảnh kết quả để chỉnh.
  - `tools/gen_app_icons.mjs` (chữ thập teal) giữ làm phương án dự phòng; thêm một dòng chú thích ở đầu file trỏ tới `.ps1`.
  - `public/app.webmanifest`: đặt `background_color` "#ffffff" để màn khởi động khớp nền icon; `theme_color` giữ "#f1f5f7".
- `vite.config.js`: trong `generateBundle` emit thêm `brand/quan-y-7a-logo.jpg`. Lý do: `index.html:18,34,63` đang trỏ tới file này nhưng hiện bản build không chứa nó nên trả 404. **Không** emit `quan-y-7a-care.jpg`. Không bật `copyPublicDir`.
- `tests/ios_safari.test.mjs`:
  - cập nhật kiểm `background_color` theo giá trị mới;
  - thêm kiểm tra `vite.config.js` emit `brand/quan-y-7a-logo.jpg` và không nhắc `quan-y-7a-care.jpg`;
  - đây là test của Nhánh 1, được phép sửa trong phạm vi này.
- README mục "Dùng trên iPhone (Safari)": sửa dòng biểu tượng và cách sinh lại (`powershell -File tools/gen_app_icons.ps1`).

## 4. Ràng buộc

- Sao lưu `*.bak-2026-12-04` trước khi sửa file đã có. File nào đã có bản `.bak-2026-12-04` thì dùng hậu tố `-2`.
- Không commit/push/deploy. Không cài dependency, không đổi `package-lock.json`. Không đưa UUID/secret vào file hay log.
- Không đổi ID, tọa độ, phòng, cạnh. Phase giữ "Chuẩn bị → chờ Phase 0".

## 5. DoD

1. `npm test` đạt toàn bộ (≥221). Test cũ chỉ được sửa ở `tests/ios_safari.test.mjs` như mục D.
2. `npm run validate` 0 lỗi (cảnh báo cũ 27 node được phép).
3. `npm run build` đạt. `dist/` có `brand/quan-y-7a-logo.jpg`, `app.webmanifest`, 3 icon; **không** có `quan-y-7a-care.jpg`, `*.local.json`.
4. 3 PNG đúng kích thước 180/192/512, nhìn bằng mắt thấy logo rõ trên nền trắng (đính kèm 1 ảnh xem trước trong báo cáo).
5. `git diff data/floors.json` chỉ đổi `name`/`note`. `grep -rn "Claude Chat"` trong các file mục A chỉ còn chỗ ghi lịch sử hoặc câu "không dùng nữa".
6. Preview 390×844: thanh tầng hiện "Tầng trệt / Tầng 1 / Tầng 2"; favicon/logo trang chào hiện; `/icons/apple-touch-icon.png` trả 200.
7. `git status` có `public/brand/quan-y-7a-logo.jpg` mới được theo dõi; `quan-y-7a-care.jpg` vẫn bị ignore.
8. `node --check` đạt cho JS đã đổi.

## 6. Việc kế tiếp (không làm trong prompt này)

- Prompt riêng "Spike Nhánh 2" gồm:
  - S1: dựng Capacitor iOS shell (cần duyệt cài `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`);
  - S2: plugin beacon (`@capgo/capacitor-ibeacon` hoặc tự viết, Cần xác nhận);
  - S3: build trên cloud (Codemagic) và TestFlight. Cần tài khoản Apple Developer.
- Deploy Vercel do chủ dự án bấm, sau khi commit prompt này.

## 7. Câu hỏi (tối đa 3)

- **Q1 – Cách đặt logo trong biểu tượng vuông:** mặc định **chỉ phần biểu tượng "7a + chữ thập"** trên nền trắng, vì chữ "Military Hospital" quá nhỏ ở 180 px. Phương án khác: cả logo ngang thu nhỏ, căn giữa.
- **Q2 – Ai đăng ký Apple Developer (99 USD/năm)** cho spike Nhánh 2: cá nhân bạn hay bệnh viện (tài khoản tổ chức cần mã D-U-N-S)? Chỉ cần cho prompt spike sau; trả lời "chưa biết" thì vẫn làm được prompt này.
- **Q3 – Ảnh `quan-y-7a-care.jpg`** (đội ngũ trong phòng phẫu thuật, 1 MB) trên trang chào: mặc định **vẫn để ngoài** repo và bản công khai. Hệ quả: trang chào bản deploy thiếu ảnh này như hiện tại. Có muốn công khai luôn ảnh này không?

## 8. Lựa chọn đã chốt (2026-12-04, người dùng duyệt "HÃY THỰC THI PROMPT NÀY")

- **Q1 = cả logo ngang thu nhỏ**, căn giữa trên nền trắng vuông (không cắt riêng biểu tượng).
- **Q2 = chủ dự án tự đăng ký Apple Developer** (tài khoản cá nhân) cho spike Nhánh 2. Chỉ ghi vào ROADMAP, không làm gì thêm.
- **Q3 = công khai cả `quan-y-7a-care.jpg`.** Điều chỉnh phạm vi tương ứng:
  - bỏ hẳn dòng `public/brand/*.jpg` trong `.gitignore`, sửa lại chú thích;
  - `vite.config.js` emit cả `brand/quan-y-7a-logo.jpg` và `brand/quan-y-7a-care.jpg`;
  - test kiểm cả hai;
  - DoD 3 đổi thành `dist/` phải có cả hai jpg;
  - DoD 7 đổi thành cả hai jpg đều hiện trong `git status` là file mới.
