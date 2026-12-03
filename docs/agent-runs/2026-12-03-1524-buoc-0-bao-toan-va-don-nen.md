# Bước 0 – Bảo toàn công việc và dọn nền

2026-12-03 15:24 · Nhánh `chore/buoc-0-bao-toan` (từ `main` tại `5ffc09c`) · Phân loại: SỬA-CẤU-HÌNH/TÀI-LIỆU, rủi ro vừa (có commit), đã qua cổng duyệt

## 1. Yêu cầu gốc
Từ phiên `/doi` ngày 2026-11-30 ("đọc lại dự án những gì chưa làm được, đưa ra hướng hoàn thành tốt nhất…"), người dùng chọn bước tiếp theo "Lập prompt Bước 0" (mục 8.2 của `docs/agent-runs/2026-11-30-0145-ra-soat-khoang-trong-lo-trinh.md`): dọn nền, không đổi hành vi ứng dụng, không chuyển phase.

## 2. Prompt chuẩn
`docs/prompts/2026-12-03-buoc-0-bao-toan-va-don-nen.md`. Người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY" kèm các lựa chọn:
- Q1 = Không: không che 4 ký tự đầu UUID ở `HANDOVER.md`, `PROJECT_STATUS.md`, `docs/prompts/2026-11-02-beacon-map-plan.md` (không có commit 3).
- Q2 = Không: `.agents/` và `AGENTS.md` không đưa vào commit.
- Q3 = Xóa `tests/streetview.test.mjs`.

## 3. Phân tích (tóm tắt)
- `src/main.js` import 3 file JS chưa được git theo dõi (`route_walk.js`, `pdr.js`, `pdr_motion.js`); commit thiếu chúng sẽ làm hỏng build và test.
- `npm test` chưa gồm `pdr.test.mjs` và `scan_beacon_map.test.mjs` (hai file này pass khi chạy riêng, 19/19).
- `tests/streetview.test.mjs` hỏng vì thiếu `data/layout-schematic.json` (có từ trước).
- Thứ tự an toàn: commit trước, sửa nhỏ sau, để không ghi đè thay đổi chưa commit.

## 4. Nguồn nghiên cứu (URL)
Không có (việc nội bộ, không tra cứu bên ngoài).

## 5. File đã đổi
Nhánh `chore/buoc-0-bao-toan`, 2 commit trên `5ffc09c`, không push; `main` vẫn ở `5ffc09c`.

**d550297** `chore: bảo toàn PDR, route_walk, demo scan và tài liệu phiên 2026-11` (33 file, +2876/−107):
- 11 file đã sửa: `HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/HARDWARE.md`, `index.html`, `package.json`, `scan/index.html`, `src/main.js`, `vite.config.js`.
- Mới: `src/nav/route_walk.js`, `src/positioning/pdr.js`, `src/positioning/pdr_motion.js`; `tests/pdr.test.mjs`, `tests/route_walk.test.mjs`, `tests/scan_beacon_map.test.mjs`.
- Mới: 7 file `docs/agent-runs/` (gồm báo cáo 2026-11-30) và 9 file `docs/prompts/` (gồm prompt Bước 0).
- Trong `docs/prompts/2026-11-25-demo-scan-cau-noi-ble-dev-lan.md`, 3 chỗ chứa 4 ký tự đầu của UUID đã được thay bằng placeholder trước khi add.

**73288ae** `test, docs: thêm pdr và scan_beacon_map vào npm test; sửa tài liệu lệch` (5 file, +5/−182):
- `package.json`: thêm `tests/pdr.test.mjs`, `tests/scan_beacon_map.test.mjs` vào script `test`.
- `README.md` dòng 3: trạng thái "web prototype (Vite + Three.js) với dữ liệu mẫu; vị trí hiện giả lập hoặc qua cầu nối, BLE trên điện thoại chưa hoàn thành".
- `ROADMAP.md` câu hỏi mở 14: thêm ghi chú cập nhật 2026-11-27 (yêu cầu hỗ trợ cả iPhone và Android; có máy thử vẫn Cần xác nhận).
- `docs/HARDWARE.md`: chuyển 2 dòng bảng đặt lạc về cuối bảng mục 8.
- Xóa `tests/streetview.test.mjs` (khôi phục được từ `5ffc09c`).

Chưa theo dõi (theo Q2): `.agents/`, `AGENTS.md`. File báo cáo này cũng chưa được commit. `PROJECT_STATUS.md` và `HANDOVER.md` chưa có checkpoint Bước 0 tại thời điểm viết (đội trưởng cập nhật sau).

## 6. Kết quả kiểm thử thực tế
Verifier tự chạy lại sau 2 commit:

| Hạng mục | Baseline (executor, trước khi đổi) | Sau 2 commit (verifier) |
|---|---|---|
| `npm test` | 197/197 pass | 216/216 pass, 45 suites, 0 fail (197 + 19) |
| `npm run build` | OK | OK (chỉ có cảnh báo chunk >500 kB có từ trước) |
| `npm run validate` | 0 lỗi, 1 cảnh báo | 0 lỗi, 1 cảnh báo cũ (27 nút không tới được từ F1_N019) |
| `node --check` (main.js, route_walk.js, pdr.js, pdr_motion.js) | OK | OK |

Khác:
- `git ls-files` có đủ 6 file bắt buộc; `git status` chỉ còn `.agents/` và `AGENTS.md` chưa theo dõi.
- Quét dòng thêm của `git diff 5ffc09c..HEAD`: không có UUID đầy đủ, MAC, file `.local.json`, token hay mật khẩu thật.
- **Verifier: ĐẠT** mọi mục DoD.
- **Reviewer: SẠCH**, không có mục Chặn. Không thấy lệnh ghi/Burn beacon, lưu trữ vị trí định danh hay gọi mạng trong phần thêm của `src/`; không thêm dependency.

## 7. Vấn đề còn lại
1. `HANDOVER.md` và `PROJECT_STATUS.md` vẫn có câu nhắc 4 ký tự đầu của UUID thật; lịch sử cũ (`5ffc09c`) giữ tiền tố đầy đủ ở `HANDOVER.md`. Do Q1 = Không, không xử lý. Không viết lại lịch sử.
2. `HUONG_DAN.md:197` có chuỗi UUID đầy đủ làm ví dụ; verifier xác nhận không khớp UUID thật của dự án. Nên đổi sang placeholder rõ ràng ở phiên sau.
3. `vite.config.js` nay chỉ đóng gói whitelist `data/*.json` và 4 font (`copyPublicDir: false`). Thay đổi có sẵn từ trước, chỉ được bảo toàn.
4. Logic chạy thực của PDR và `route_walk` (mất beacon quay về chỉ dẫn theo mốc, tuyến xe lăn, hệ tọa độ) mới được test đơn vị bao quanh; chưa kiểm trên thiết bị (thuộc Phase 0). Reviewer ghi "Không kiểm được".
5. Tài liệu cũ (`HANDOVER.md`, `PROJECT_STATUS.md`, `docs/`) vẫn nhắc `tests/streetview.test.mjs` đã xóa.
6. `.agents/` và `AGENTS.md` còn chưa theo dõi.
7. Nhánh `chore/buoc-0-bao-toan` chưa merge vào `main`, chưa push.
8. Chưa thống nhất tên tầng (F1 "Tầng trệt" ở `src/ui/floorScope.js` và "Tầng 1" ở `data/floors.json`); ngoài phạm vi Bước 0.

## 8. Bước tiếp theo
- Đội trưởng cập nhật `PROJECT_STATUS.md` và `HANDOVER.md` (checkpoint Bước 0, ghi việc xóa `streetview.test.mjs`).
- Người dùng quyết định merge nhánh vào `main` (chưa làm, chưa push).
- Mang về Claude Chat: (a) có che 4 ký tự đầu UUID ở `HANDOVER.md` và `PROJECT_STATUS.md` không; (b) có đưa `.agents/` và `AGENTS.md` vào repo không; (c) repo private hay public; (d) hướng nền tảng iOS (đề xuất Capacitor, quyết định sau spike S1–S3) cho Phase 0; (e) quy ước tên tầng.
