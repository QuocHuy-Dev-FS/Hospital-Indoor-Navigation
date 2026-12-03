# Định vị điện thoại theo bước chân từ mốc đã chọn

Yêu cầu là cho chấm “Bạn ở đây” trên điện thoại di chuyển khi người dùng đi bộ sau khi tự chọn vị trí ban đầu. Phạm vi là khảo sát và đề xuất trong giai đoạn Chuẩn bị, chờ Phase 0. Nền tảng chính thức và ngưỡng sai số sẽ được chốt sau khảo sát. [ROADMAP.md](../../ROADMAP.md#L6)

## Luồng hiện có

- QR `?at=<roomId>` và chọn tay dùng mốc phòng. Màn hình dẫn đường cho phép đặt lại mốc. `PositionProvider` giữ `roomId` và `floorId`, còn phần vẽ chấm đọc được điểm tọa độ liên tục khi dùng chế độ demo. [Luồng QR](../../src/main.js#L523) · [Đặt lại mốc](../../src/main.js#L2620) · [PositionProvider](../../src/positioning/position_provider.js) · [Vẽ chấm](../../src/main.js#L2344)
- Chế độ demo đẩy chấm dọc tuyến theo thời gian và tốc độ đặt trước. Tiến độ chỉ tăng, nên cần dùng phần vẽ chấm chung với một nguồn vị trí có thể quay đầu hoặc rẽ sang nhánh khác. [Cập nhật demo](../../src/main.js#L2519) · [Tiến độ dẫn đường](../../src/main.js#L2437)

## Đề xuất thử trên web đang mở

1. **Căn điểm và hướng.** Người dùng chọn mốc phòng, quét QR hoặc dùng chức năng đặt lại mốc. Sau đó chọn hướng hành lang đang nhìn tới trên bản đồ và cầm điện thoại hướng theo người. Khi gán mốc ảo, chấm thể hiện độ dời tương đối từ mốc đó. Để chấm khớp chỗ đứng thật, cần mốc đúng ngoài thực địa, đúng hướng và tỉ lệ mét đã đo. Bám hành lang có ý nghĩa khi đường đi thật có hình học tương ứng trên bản đồ. [Quy ước tọa độ](../../data/coordinate_system.json)
2. **Cập nhật theo bước chân.** Trên trang HTTPS, nút “Bắt đầu theo dõi” xin quyền cảm biến khi trình duyệt yêu cầu. Dùng gia tốc để phát hiện bước, dùng dữ liệu chuyển động và hướng để ước lượng góc quay so với hướng đã căn. Mỗi bước hợp lệ cập nhật `(x,z)` theo độ dài bước đã hiệu chỉnh và hướng đi. Đứng yên thì giữ chấm. Cần kiểm tra trình duyệt thực sự trả mẫu cảm biến sau khi xin quyền. [Apple Safari](https://developer.apple.com/documentation/safari-release-notes/safari-13-release-notes) · [W3C Device Orientation and Motion](https://www.w3.org/TR/orientation-event/#api)
3. **Dùng bản đồ và mốc để giảm sai số.** Ghép vị trí ước lượng với cạnh hành lang đang đi hoặc cạnh liền kề phù hợp với hướng. Cho phép quay đầu hoặc rẽ khác tuyến chỉ đường. Khi hai nhánh khó phân biệt, cảm biến mất dữ liệu, quyền bị từ chối hoặc trang bị ẩn, giữ điểm gần nhất và cho người dùng đặt lại mốc. QR hoặc mốc chọn tay giúp đặt lại sai số tích lũy. Có thể khảo sát BLE để xác nhận vùng ở giai đoạn sau. [Nghiên cứu PDR và map matching](https://www.mdpi.com/2224-2708/3/1/44) · [Apple iBeacon](https://developer.apple.com/documentation/corelocation/determining-the-proximity-to-an-ibeacon-device)

Nếu di chuyển ngoài trời trên bản đồ khuôn viên đã căn hướng và tỉ lệ, có thể thử lấy độ dời từ mẫu vị trí đầu bằng `watchPosition()` và lọc các mẫu theo `coords.accuracy`. Web hiện dùng geolocation để kiểm tra khuôn viên. [W3C Geolocation](https://www.w3.org/TR/2026/REC-geolocation-20260324/) · [Geofence hiện có](../../src/positioning/geofence.js#L65)

## Cách kiểm chứng trên điện thoại thật

- Thử Safari và chế độ mở từ Home Screen trên iPhone, Chrome trên Android. Dùng một tầng, đoạn hành lang đã đo 10–20 m và một góc rẽ 90°. Căn độ dài bước trên đoạn mẫu rồi kiểm lại bằng đường đi riêng.
- Kiểm tra đứng yên, xoay điện thoại khi đứng, đi ngược, rẽ khác tuyến, xác nhận lại mốc, từ chối quyền, đổi tab và mở lại. Ghi sai số tại mốc đo, số bước phát hiện sai, độ trễ cập nhật và tỷ lệ chọn nhầm nhánh. Chọn ngưỡng sai số sau khi có số đo.

## Bàn giao

**Kết quả** Hoàn thành đề xuất và kế hoạch đo. **Kiểm chứng** Đã đối chiếu mã, tài liệu, nguồn kỹ thuật và `git status` trên nhánh `main`. Worktree đã có thay đổi trước khảo sát. **Còn lại** Chưa đo trên điện thoại thật, chưa xác nhận mặt bằng và hệ tọa độ. Không có thay đổi mã nên phiên khảo sát bỏ qua executor, verifier, reviewer, test và build. **Tiếp theo** Chọn hành lang mẫu, đo hai đoạn và xác nhận mốc để chuẩn bị khảo sát Phase 0.

