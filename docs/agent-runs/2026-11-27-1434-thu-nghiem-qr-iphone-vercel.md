# Thử nghiệm xác nhận vị trí theo mốc trên iPhone

- **Yêu cầu:** chuẩn bị prototype để chủ dự án tự triển khai trên Vercel, mở bằng Safari hoặc biểu tượng Home Screen và xác nhận điểm đứng theo mốc.
- **Prompt đã duyệt:** `docs/prompts/2026-11-27-thu-nghiem-qr-iphone-vercel.md`.
- **Phase:** Chuẩn bị, chờ Phase 0. Chức năng hiện tại dùng dữ liệu mẫu.

## Thay đổi

- `src/main.js` áp dụng `?at` hoặc `?from` vào đúng phòng, tầng và điểm xuất phát. Link sai cho phép chọn tay. Giao diện di động giữ chấm tại mốc đã xác nhận, tính lại tuyến khi đổi mốc và chỉ báo đến sau khi xác nhận đúng mốc đích. Khi mốc mới không có tuyến xe lăn, ứng dụng lưu mốc mới, dừng tuyến cũ và quay về màn hình chọn tuyến. Hoạt ảnh demo trong bản production bật bằng `?mock=1`. Bản đồ 2D tải được qua import tĩnh `Map2D`.
- `vite.config.js` đóng gói cố định 10 JSON mẫu và 4 font vào `dist`, tắt sao chép toàn bộ `public/` khi build. Kiểm kê bản build cuối có 36 tệp, không chứa cấu hình beacon cục bộ, bản sao hoặc ảnh JPG cục bộ.
- `README.md` hướng dẫn build Vercel, sinh liên kết QR và thử riêng luồng mở QR với luồng mở biểu tượng Home Screen.

## Kiểm chứng

- Verifier vòng đầu **KHÔNG ĐẠT** vì mốc hợp lệ không có tuyến xe lăn vẫn giữ chỉ dẫn cũ. Sau sửa, verifier vòng cuối **ĐẠT**. Reviewer rà diff cuối và kết luận **Không còn Chặn**.
- Verifier chạy `node --check src/main.js`, `node --check vite.config.js`, `npm test` đạt 197/197, `npm run build` thành công, `npm run validate` có 0 lỗi và 1 cảnh báo đồ thị có sẵn về 27 nút, `git diff --check` đạt. Vite cảnh báo bundle chính vượt 500 kB.
- Trên preview trong trình duyệt ở viewport 390×844, QR mẫu `F2_R001` mở đúng Tầng 1. Link sai dẫn tới chọn mốc thủ công. Tuyến mẫu còn khoảng 24 m, đổi mốc còn khoảng 19 m và chỉ hiện đến nơi sau khi xác nhận mốc đích. Tuyến ngắn khoảng 5 m chưa báo đến sớm. Ca xe lăn chọn mốc `F2_R012` khi đi `F2_R008` giữ đích, hiển thị không có tuyến và khóa nút bắt đầu. Bản đồ 2D chọn tay `F1_R001` đến `F1_R002` tính tuyến khoảng 5 m. Demo `?mock=1` chạy đến nơi, còn trang gốc cho chọn mốc từ nút vị trí.

## Giới hạn và bước tiếp theo

- Chưa kiểm trên iPhone thật với Camera, Safari và Home Screen sau deploy. Định vị hiện cần người dùng xác nhận mốc mới, chưa đo tự động khi đi bộ. Sai số của phương án beacon cần khảo sát thực địa.
- Chưa commit, push hoặc deploy. `src/nav/route_walk.js` và `tests/route_walk.test.mjs` là các file chưa được Git theo dõi từ trước và cần có trong snapshot phát hành qua Git để build/test tương ứng. Bản đối chiếu checkout Git sạch khớp byte ở build trước sửa fallback 2D; chưa chạy lại đối chiếu này cho build cuối.
- `PROJECT_STATUS.md` và `HANDOVER.md` đã có thay đổi chưa commit từ trước. Prompt chỉ cho sửa ba file mã và hướng dẫn nên chưa cập nhật hai tài liệu trạng thái.
