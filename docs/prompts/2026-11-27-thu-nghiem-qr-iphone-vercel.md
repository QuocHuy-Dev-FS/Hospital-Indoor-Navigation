# Thử nghiệm xác nhận vị trí theo mốc trên iPhone

## Mục tiêu và phạm vi

Hoàn thiện prototype hiện có để chủ dự án tự deploy Vercel và thử trên iPhone. Quét QR ở một mốc có mã phòng hợp lệ để chọn đúng phòng, tầng và điểm xuất phát. Khi mở từ biểu tượng Home Screen, người dùng có thể tìm và chọn tên hoặc mã mốc ngay trong ứng dụng. Vị trí được cập nhật khi xác nhận mốc khác. Đây là thử nghiệm trên dữ liệu mẫu trong phase Chuẩn bị, chờ Phase 0.

## Việc thực hiện sau duyệt

1. Trong `vite.config.js`, đóng gói dữ liệu mẫu công khai cần cho luồng hiện tại vào `dist/data/` bằng danh sách cố định gồm `coordinate_system.json`, `floors.json`, `rooms.json`, `nodes.json`, `edges.json`, `connectors.json`, `beacons.json`, `manifest.json`, `geofence.json` và `visit_plans.sample.json`. Kiểm tra nội dung cho phép công khai trước khi đưa vào build. Kiểm kê `dist` để phát hiện dữ liệu local, bản sao và ảnh bị Git bỏ qua. Kiểm thử bản phát hành tương đương checkout Git sạch.
2. Trong `src/main.js`, tái sử dụng `?at=<roomId>`, `?from=<roomId>`, `PositionProvider` và bộ chọn mốc. Link hợp lệ đặt đúng mốc trên bản đồ 3D và điền điểm xuất phát. Mã sai hoặc không có dữ liệu dùng luồng chọn tay. Trong bản production thông thường, hiển thị “Mốc đã xác nhận”, giữ chấm đứng yên, cho chọn lại mốc và tính lại tuyến khi đang dẫn đường. Chỉ báo đến nơi khi xác nhận mốc đích. Giữ hoạt ảnh demo ở chế độ demo chủ động, với nhãn rõ ràng. Ở bản đồ 2D, kiểm tra luồng chọn điểm xuất phát thủ công.
3. Trong `README.md`, ghi cách dùng Vercel với `npm run build` và `dist`, cách tạo link mốc bằng `node tools/gen_qr_links.mjs https://<hostname>`, cách thử QR từ Camera/Code Scanner và cách chọn mốc ngay trong web app Home Screen. Kiểm tra hai cách mở riêng vì iOS quyết định nơi mở liên kết QR. Chọn mốc trong các tầng đang hiển thị và dùng dữ liệu được phép công khai khi thử bên ngoài.

## Ràng buộc

- Chỉ sửa `vite.config.js`, `src/main.js` và `README.md`. `src/main.js` đã có thay đổi chưa commit. Xác nhận prompt này đồng thời cho phép chỉnh sửa đúng các phần ở bước 2 trên diff hiện có; phải giữ các chỉnh sửa sẵn có. Đọc lại `git status` và diff trước khi sửa.
- Giữ nguyên phase và kiến trúc. Không cài dependency, thêm backend, thay cấu hình beacon, commit, push hoặc deploy. Không dùng GPS làm vị trí phòng/tầng. Không triển khai tự định vị BLE, lưu lịch sử vị trí hoặc gửi tọa độ người dùng. Cập nhật hồ sơ trạng thái chỉ sau verifier và reviewer, theo `doi`.

## Kiểm chứng và tiêu chí hoàn thành

- Chạy `node --check` cho JavaScript đã sửa, `npm test`, `npm run build` và `npm run validate`. Repo hiện chưa có script lint hoặc type-check. Kiểm tra HTTP bằng `npm run preview` và kiểm kê artifact.
- Dữ liệu mẫu cần thiết tải được. QR hợp lệ mở đúng mốc và dùng được để tính đường. Mã sai vẫn cho chọn điểm xuất phát. Từ biểu tượng Home Screen có thể chọn mốc và đổi mốc. Khi giữ nguyên mốc, chấm và trạng thái đến nơi không tự tiến theo thời gian trong bản production thông thường. Demo chủ động vẫn chạy đúng phạm vi.
- Ghi rõ các ca đã kiểm trên bản build và phần cần kiểm trên iPhone thật sau deploy. Ngưỡng sai số của định vị tự động dành cho khảo sát với bốn beacon trên thiết bị thật.

## Căn cứ kỹ thuật

- Safari/Home Screen dùng WebKit. WebKit không triển khai Web Bluetooth cho luồng này. [WebKit Standards Positions](https://github.com/WebKit/standards-positions/issues/570), [WebKit Bugzilla](https://bugs.webkit.org/show_bug.cgi?id=101034), [WebKit về Home Screen](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/).
- Geolocation cần quyền và vị trí địa lý trả về không xác nhận được phòng/tầng của bản đồ này. Repo hiện dùng geofence chưa cấu hình. [W3C Geolocation](https://www.w3.org/TR/geolocation/).
- Camera/Code Scanner mở liên kết của mã QR. Khi yêu cầu chuyển sang tự nhận vùng lúc đang đi, khảo sát ứng dụng iOS có Core Location/iBeacon ranging trước khi chọn thuật toán hoặc cam kết sai số. [Apple về QR](https://support.apple.com/en-us/102680), [Apple về iBeacon](https://developer.apple.com/documentation/corelocation/determining-the-proximity-to-an-ibeacon-device).
- Vite 5 chép `public/` vào output theo mặc định; `data/` của repo nằm ngoài `public/`. Bridge hiện chỉ quét tại laptop và relay dùng middleware dev của Vite. [Vite 5 `publicDir`](https://v5.vite.dev/config/shared-options#publicdir), [Vercel với Vite](https://vercel.com/docs/frameworks/frontend/vite).
