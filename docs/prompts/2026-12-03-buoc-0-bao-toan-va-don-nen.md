# VAI TRÒ
Bạn là hin-executor của Hospital Indoor Navigation (Quân y 7A). Thực hiện đúng prompt này, không mở rộng phạm vi. Đọc `CLAUDE.md` trước. Nguồn: `docs/agent-runs/2026-11-30-0145-ra-soat-khoang-trong-lo-trinh.md` (mục 8.2, "Bước 0").

# PHASE VÀ BỐI CẢNH ĐÃ KIỂM CHỨNG (2026-12-03)
- Phase hiện tại: Chuẩn bị, chờ Phase 0. Bước 0 là việc dọn nền, không đổi hành vi ứng dụng, không chuyển phase.
- Nhánh `main`, chỉ có 1 commit (`5ffc09c`). Working tree có 11 file đã sửa chưa commit (`HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/HARDWARE.md`, `index.html`, `package.json`, `scan/index.html`, `src/main.js`, `vite.config.js`) và nhiều file chưa được git theo dõi.
- `src/main.js:27-29` import `src/nav/route_walk.js`, `src/positioning/pdr.js`, `src/positioning/pdr_motion.js`. Cả ba file chưa được git theo dõi. `package.json` (đã sửa, chưa commit) gọi `tests/route_walk.test.mjs`. Commit thiếu các file này sẽ làm hỏng build và test.
- Chưa được git theo dõi, cần bảo toàn: `src/nav/route_walk.js`, `src/positioning/pdr.js`, `src/positioning/pdr_motion.js`, `tests/pdr.test.mjs`, `tests/route_walk.test.mjs`, `tests/scan_beacon_map.test.mjs`, `docs/agent-runs/2026-11-2*.md`, `docs/agent-runs/2026-11-30-*.md`, `docs/prompts/2026-11-2*.md`, `docs/prompts/2026-12-03-*.md`, `.agents/`, `AGENTS.md`.
- `npm test` hiện chạy 13 file test, không gồm `tests/pdr.test.mjs` và `tests/scan_beacon_map.test.mjs`. Đã chạy riêng ngày 2026-12-03: hai file này pass 19/19 tests. `tests/streetview.test.mjs` (đã được theo dõi) FAIL vì thiếu `data/layout-schematic.json`: test cũ, không đưa vào `npm test`.
- Tiền tố UUID beacon (đoạn hex 8 ký tự đầu) có trong: `HANDOVER.md` (2 chỗ), `PROJECT_STATUS.md` (1), `docs/prompts/2026-11-02-beacon-map-plan.md` (1), và file chưa theo dõi `docs/prompts/2026-11-25-demo-scan-cau-noi-ble-dev-lan.md` (3). Muốn tìm: dùng `git grep -n -i uuid` để nhận ra đoạn hex theo ngữ cảnh, giữ trong biến shell, KHÔNG in ra, KHÔNG ghi vào báo cáo hay commit message.

# MỤC TIÊU
(1) Bảo toàn toàn bộ công việc chưa commit vào lịch sử git cục bộ, trên nhánh riêng, mà không đổi nội dung. (2) Đưa 2 test hợp lệ vào `npm test`. (3) Sửa vài chỗ tài liệu đã lệch. (4) Che tiền tố UUID trong cây làm việc (tùy câu trả lời Q1).

# VIỆC CẦN LÀM (theo thứ tự)
0. `git status`, `git branch --show-current`. Chạy baseline TRƯỚC khi đổi gì: `npm test`, `npm run build`, `npm run validate`, `node --check` cho `src/main.js` và 3 file JS mới. Ghi số thật. Baseline hỏng thì DỪNG và báo, không sửa mã để "xanh".
1. `git switch -c chore/buoc-0-bao-toan` từ `main` (mang theo cây làm việc, không stash, không reset).
2. Quét bí mật trước khi add: trong các file sắp commit, không có token/khóa/mật khẩu; UUID đầy đủ hay MAC thật; nội dung `data/*.local.json`. Riêng `docs/prompts/2026-11-25-demo-scan-cau-noi-ble-dev-lan.md` có tiền tố UUID: thay đoạn hex bằng `<tiền-tố-UUID>` TRƯỚC khi add (file mới, chưa từng commit, chỉ đổi đoạn hex). Nếu quét thấy thứ nhạy cảm khác: DỪNG và báo.
3. Commit 1 `chore: bảo toàn PDR, route_walk, demo scan và tài liệu phiên 2026-11`: add từng đường dẫn tường minh (KHÔNG dùng `git add -A` hay `git add .`). Gồm 11 file đã sửa, các file chưa theo dõi liệt kê ở trên, và `.agents/`, `AGENTS.md` nếu Q2 = có. Không đổi nội dung các file ngoài bước 2. Không chuẩn hóa xuống dòng (cảnh báo LF/CRLF giữ nguyên, không `--renormalize`, không đổi `core.autocrlf`).
4. Commit 2 `test, docs: thêm pdr và scan_beacon_map vào npm test; sửa tài liệu lệch`:
   - `package.json`: thêm `tests/pdr.test.mjs` và `tests/scan_beacon_map.test.mjs` vào cuối danh sách của script `test`. Không thêm `streetview.test.mjs`. Không đổi gì khác.
   - `README.md` dòng 3: sửa câu "chưa có code tính năng" cho đúng hiện trạng, một câu ngắn theo `PRODUCT.md` (web prototype, vị trí giả lập hoặc cầu nối, BLE trên điện thoại chưa xong, dữ liệu mẫu).
   - `ROADMAP.md` câu hỏi mở số 14 (có iPhone để thử nghiệm không): thêm ghi chú trong ngoặc "cập nhật 2026-11-27: yêu cầu hỗ trợ cả iPhone và Android; có máy thử hay không vẫn Cần xác nhận". Không đổi phase, bảng tiến độ hay câu hỏi khác.
   - `docs/HARDWARE.md` quanh dòng 160-161: nếu có dòng bảng đặt sai chỗ thì chuyển về đúng bảng; không rõ thì giữ nguyên và báo trong "Còn lại".
5. Commit 3 (chỉ khi Q1 = có) `chore: che tiền tố UUID trong tài liệu`: thay đoạn hex bằng `<tiền-tố-UUID>` trong `HANDOVER.md`, `PROJECT_STATUS.md`, `docs/prompts/2026-11-02-beacon-map-plan.md`. Chỉ đổi đoạn hex. Nêu trong báo cáo rằng lịch sử cũ vẫn còn tiền tố này; không viết lại lịch sử.
6. Chạy lại bộ kiểm tra như bước 0 và so sánh. Cập nhật cuối phiên theo CLAUDE.md: thêm checkpoint ngắn vào `PROJECT_STATUS.md` và `HANDOVER.md` (sao lưu `.bak-2026-12-03` trước; `.bak-*` đã nằm trong `.gitignore`), chỉ ghi phần đã kiểm chứng. Hai file này sửa sau commit, nên để nguyên ở trạng thái chưa commit hoặc đưa vào commit 4 `docs: checkpoint Bước 0`, tùy Q1; không viết tiền tố UUID vào checkpoint.

# NGOÀI PHẠM VI (không làm)
- Push, tạo PR, đổi remote, `git reset`, `git clean`, `git stash drop`, `commit --amend`, `rebase`, viết lại lịch sử, đổi nhánh `main`.
- Cài dependency; sửa logic trong `src/`, `data/`, `tools/`, `vite.config.js`; đổi tên tầng (F1 "Tầng trệt" hay "Tầng 1" cần chủ dự án chọn); sửa `streetview.test.mjs`.
- Chuyển repo sang private, spike Capacitor, sửa `ROADMAP.md` ngoài ghi chú ở câu 14.
- Chạm `data/*.local.json`, `tools/beacon_bridge/allowlist.json`, `bench/measurements/`; Burn/Program beacon.

# RÀNG BUỘC
Theo `CLAUDE.md` §3 và quy tắc /doi. Việc commit ở prompt này chỉ có hiệu lực sau khi người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY"; commit trên nhánh `chore/buoc-0-bao-toan`, không push. Cuối mỗi commit message thêm dòng `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Không bịa kết quả; lệnh nào không chạy được thì ghi rõ.

# DEFINITION OF DONE (verifier kiểm độc lập)
1. Nhánh `chore/buoc-0-bao-toan` có 2 đến 4 commit trên `5ffc09c`; `main` vẫn ở `5ffc09c`; `git status` sạch (trừ file bị ignore, và hai file checkpoint nếu để chưa commit).
2. `git ls-files` có `src/nav/route_walk.js`, `src/positioning/pdr.js`, `src/positioning/pdr_motion.js`, `tests/pdr.test.mjs`, `tests/route_walk.test.mjs`, `tests/scan_beacon_map.test.mjs`.
3. `npm test` pass hết; số test không thấp hơn baseline (197) cộng 19; `npm run build` OK; `npm run validate` 0 lỗi (cảnh báo cũ về 27 node không tới được vẫn là cảnh báo duy nhất); `node --check` OK cho file JS đã đổi.
4. `git diff 5ffc09c..HEAD` không có dòng thêm vào chứa tiền tố UUID (verifier lấy chuỗi bằng cách như mục bối cảnh, không in ra), không chứa UUID/MAC đầy đủ, không có `.local.json`.
5. Hai file trong `package.json` đã được thêm; `streetview.test.mjs` không có trong script `test`.
6. Không có thay đổi nào ngoài danh sách ở "VIỆC CẦN LÀM" (so sánh `git diff` giữa commit 1 và các commit sau).

# CẦN NGƯỜI DÙNG QUYẾT (trả lời trước khi gõ cổng duyệt; mặc định in đậm)
- Q1. Che tiền tố UUID trong cây làm việc (commit 3)? **Có** / Không. Lưu ý: không xóa được khỏi lịch sử đã có.
- Q2. Đưa `.agents/` và `AGENTS.md` (cấu hình Codex) vào commit 1? **Có** / Không.
- Q3. `tests/streetview.test.mjs` đang hỏng (thiếu `data/layout-schematic.json`): **để nguyên và báo** / xóa file / sửa ở phiên khác.
