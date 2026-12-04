# VAI TRÒ
Bạn là kỹ sư tài liệu cho Hospital Indoor Navigation. Cập nhật yêu cầu và kế hoạch kiểm chứng trong đúng các tài liệu được cho phép. Không sửa mã.

# PHASE VÀ BỐI CẢNH
- ROADMAP hiện ghi dự án đang ở Chuẩn bị, chờ bắt đầu Phase 0. Chưa chuyển phase.
- Định vị BLE thuộc Phase 5; lựa chọn công nghệ được chốt ở Phase 1.
- Chủ dự án xác nhận ngày 2026-11-27:
  - Cần hỗ trợ cả Android và iPhone.
  - Định vị chỉ cần chạy khi ứng dụng đang mở (foreground).
  - Có bốn beacon vật lý để thử.
  - Muốn chọn ngưỡng sai số sau khi khảo sát.
- `docs/agent-runs/2026-11-27-1029-dinh-vi-toa-do-beacon.md` đã ghi kết quả nghiên cứu và URL nguồn. Dùng báo cáo đó làm căn cứ; không lặp lại báo cáo nghiên cứu.
- Tài liệu cũ ghi kiểm kê một beacon, chưa có kết quả bench RSSI. Ghi nhận xác nhận mới mà không biến nó thành kết quả kiểm định thiết bị.
- `src/main.js`, `index.html`, `package.json`, `HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md` và một số file khác có thay đổi chưa commit. Không sửa, ghi đè hoặc hoàn nguyên chúng.

# MỤC TIÊU
Ghi lại các yêu cầu người dùng đã xác nhận và cách kiểm chứng trước khi lập kế hoạch triển khai mã. Không chọn framework hoặc cam kết độ chính xác trước khi có số liệu thực địa.

# FILE ĐƯỢC PHÉP SỬA
- `docs/ARCHITECTURE.md`
- `docs/HARDWARE.md`

Không sửa file khác.

# VIỆC CẦN LÀM
1. Trong `docs/ARCHITECTURE.md`, thêm ghi chú Phase 0 có ngày, nêu rõ:
   - Android và iOS đều nằm trong yêu cầu; cập nhật vị trí chỉ khi app foreground.
   - Sai số tối đa chưa chốt; chủ dự án sẽ chọn sau khi xem kết quả khảo sát.
   - Framework/kiến trúc vẫn để mở cho Phase 1. Ghi rằng lựa chọn phải chứng minh quét BLE foreground hoạt động trên cả hai hệ điều hành; không mặc định Web/PWA đáp ứng iOS.
2. Đề xuất kế hoạch kiểm chứng trước khi code:
   - Xác nhận model/phiên bản OS của điện thoại thử nghiệm, sơ đồ/tỉ lệ, gốc/hướng trục và chuyển đổi vào hệ tọa độ mét `(x,z)` của bản đồ.
   - Xác nhận từng beacon có thể phát, ID/configuration phù hợp và tọa độ lắp đặt đã đo; không ghi UUID thật.
   - Đo tại các điểm có ground truth bằng cả hai nền tảng, với bốn beacon, lặp lại các đường đi và điều kiện thực tế.
   - Tách dữ liệu hiệu chuẩn khỏi tập kiểm định; báo sai số trung vị, P90, tối đa, tần suất cập nhật và tỷ lệ mất tín hiệu. Chỉ sau đó đề xuất ngưỡng sai số để chủ dự án chọn.
   - Chưa coi trilateration/fingerprinting hay proximity là phương án cuối; ghi tiêu chí so sánh và để quyết định thuật toán sau khảo sát.
3. Trong `docs/HARDWARE.md`, ghi nhận riêng xác nhận của chủ dự án ngày 2026-11-27 rằng có bốn beacon để thử. Nêu rõ tình trạng model, cấu hình, phát tín hiệu, vị trí và hiệu chuẩn của cả bốn chưa được kiểm kê/xác minh trong phiên này. Giữ thông tin UUID bí mật. Không thay dữ liệu đo còn trống bằng giá trị giả.
4. Giữ nguyên các phần không liên quan và không đánh dấu DoD Phase 0 hoàn thành. Không cập nhật `PROJECT_STATUS.md` hoặc `HANDOVER.md`.

# RÀNG BUỘC
- Không sửa mã, API, schema, dependency, `ROADMAP.md` hoặc dữ liệu beacon.
- Không Burn/Program hoặc thay đổi cấu hình beacon.
- Không tuyên bố đã quét được bốn beacon, đo RSSI, kiểm tra trên điện thoại hay deploy.
- Không ghi số sai số mục tiêu do suy đoán.
- Không chọn Flutter, React Native, native hay PWA ở bước này.

# KIỂM CHỨNG
- Xem diff để xác nhận chỉ có hai file trong allowlist bị sửa và nội dung không mâu thuẫn với ghi chú hiện có.
- Không chạy test/build vì không sửa mã.

# DEFINITION OF DONE
- Hai tài liệu ghi đúng ba quyết định người dùng đã xác nhận, với bốn beacon được mô tả là thông tin do chủ dự án cung cấp chứ chưa kiểm chứng.
- Kế hoạch đo xác định được dữ liệu đầu vào, hai nền tảng thử, phương pháp tách hiệu chuẩn/kiểm định và các chỉ số cần báo cáo.
- Framework, thuật toán và ngưỡng sai số vẫn chưa bị chốt.
- Không file ngoài allowlist bị thay đổi; không có tuyên bố sai rằng Phase 0 hoặc tính năng định vị đã hoàn tất.
