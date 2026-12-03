# Triển khai thử nghiệm định vị theo bước chân

## Phạm vi

Tạo chế độ PDR trên bản đồ 3D di động hiện tại để khảo sát trong giai đoạn Chuẩn bị, chờ Phase 0. Chế độ chỉ bật với `?pdr=1` và chỉ theo dõi trên một tầng khi trang đang hiển thị. Người dùng có thể bắt đầu ở màn Khám phá mà chưa chọn đích. Rủi ro chính là nhận nhầm bước, lệch hướng và chọn sai nhánh. Kết quả hiển thị là vị trí ước lượng.

## Luồng triển khai

1. Tái sử dụng mốc cửa phòng chọn tay hoặc QR `?pdr=1&at=<roomId>`. Căn hướng bằng một điểm thứ hai cùng tầng theo hướng người dùng đang nhìn. Cho nhập độ dài bước theo quãng đường đã đo chia cho số bước. Mốc giả định cho biết độ dời tương đối từ mốc đã chọn.
2. Nút **Bắt đầu theo dõi** xin quyền cảm biến ngay trong thao tác nhấn trên HTTPS khi API yêu cầu. Kiểm tra có mẫu gia tốc và hướng hợp lệ. Hướng dẫn giữ điện thoại hướng theo người trong lúc thử.
3. Cập nhật `(x,z)` theo bước hợp lệ, độ dài bước và hướng đã căn. Dùng các cạnh đi bộ hợp lệ nối liền cùng tầng để bám hành lang. Hỗ trợ rẽ và quay đầu, kể cả hướng khác tuyến chỉ đường. Chấm đứng yên khi không có bước. Nếu hướng mơ hồ hoặc dữ liệu mất, giữ điểm gần nhất và hiện trạng thái.
4. Tái sử dụng phần vẽ chấm, gắn nhãn **Vị trí ước lượng** và giữ dữ liệu trong RAM. Thêm **Dừng** và **Đặt lại mốc**. Gỡ listener khi dừng, rời màn bản đồ hoặc ẩn trang. Tiếp tục bằng thao tác chủ động sau khi căn lại. Dùng tọa độ PDR riêng khỏi `PositionProvider` và tiến độ tuyến. Tọa độ ước lượng không kích hoạt đổi tầng hoặc báo đến. Với URL có cả `?mock=1` và `pdr=1`, giữ luồng mock. Các luồng mặc định, QR và BLE tiếp tục chạy như hiện tại ngoài chế độ thử.

## File được phép sửa

Bổ sung cục bộ vào `src/main.js` và `index.html`, bảo toàn diff chưa commit. Tạo `src/positioning/pdr.js`, `src/positioning/pdr_motion.js` và `tests/pdr.test.mjs`. Sau khi verifier đạt và reviewer gỡ hết mục chặn, tạo báo cáo mới theo skill và cập nhật checkpoint có sao lưu trong `PROJECT_STATUS.md` và `HANDOVER.md`, giữ nội dung đang sửa. Ngoài phạm vi gồm dependency, dữ liệu, cấu hình, beacon vật lý, commit, push và deploy.

## Tiêu chí hoàn thành

- Test dữ liệu cảm biến tổng hợp bao phủ chọn và đặt lại mốc, đứng yên hoặc xoay máy tại chỗ, đi thẳng, rẽ 90°, quay đầu, ngã rẽ mơ hồ, từ chối quyền, mất mẫu và ẩn trang. Kiểm tra trong bản preview rằng chấm di chuyển khi chưa chọn đích, dừng đúng lúc và luồng mặc định vẫn hoạt động.
- Chạy `node --check` cho JS sửa, `node --test tests/pdr.test.mjs`, `npm test`, `npm run validate`, `npm run build` và `git diff --check`.
- Ghi kế hoạch thử thực địa trên Safari và Home Screen của iPhone, Chrome trên Android, với một hành lang đã đo 10–20 m và góc rẽ. Chỉ báo sai số hoặc xác nhận tương thích khi đã thử thật. Ngưỡng sai số chốt sau khảo sát. Giữ phase hiện tại.

[Báo cáo đề xuất](../agent-runs/2026-11-27-1455-dinh-vi-theo-buoc-chan.md) · [Safari và quyền cảm biến](https://developer.apple.com/documentation/safari-release-notes/safari-13-release-notes) · [W3C Device Orientation and Motion](https://www.w3.org/TR/orientation-event/#api)
