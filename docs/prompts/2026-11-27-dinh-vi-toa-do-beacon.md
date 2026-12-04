# VAI TRÒ
Bạn là nhóm phân tích và nghiên cứu kỹ thuật cho Hospital Indoor Navigation. Chỉ đọc repo và nguồn kỹ thuật chính thức, lập yêu cầu khả thi cho tính năng định vị trong nhà; không sửa mã, dữ liệu, cấu hình, `PROJECT_STATUS.md`, `HANDOVER.md` hoặc `ROADMAP.md`.

# PHASE VÀ BỐI CẢNH ĐÃ KIỂM CHỨNG
- `ROADMAP.md` ghi dự án đang ở “Chuẩn bị … chờ bắt đầu Phase 0”. Phase 0 cần khảo sát thiết bị, sơ đồ/tỉ lệ, môi trường BLE, đo RSSI, chốt nền tảng và yêu cầu sai số; định vị BLE thuộc Phase 5.
- `docs/ARCHITECTURE.md` mô tả proximity/zone là phương án nền; trilateration và fingerprinting là nâng cao, nhạy với nhiễu. Một beacon mỗi phòng hiện là giả thuyết thiết kế.
- `docs/DATA_MODEL.md` và `docs/FLOORPLAN_TO_3D.md` yêu cầu hệ tọa độ bản đồ/beacon/node thống nhất, mét, mặt sàn `(x,z)`; gốc tọa độ, hướng Bắc và chiều cao tầng còn cần chốt.
- `docs/HARDWARE.md` kiểm kê 1 beacon thử nghiệm; bảng bench RSSI chưa có số liệu. Chưa xác nhận có 4 beacon vật lý sẵn sàng.
- README/HANDOVER mô tả vị trí thủ công/demo, cầu nối BLE và yêu cầu secure context cho một số API; các ghi nhận này không chứng minh định vị tọa độ trên điện thoại thật hoặc khi deploy.
- Nền tảng mục tiêu (Android/iOS), yêu cầu chạy nền, sai số chấp nhận được, sơ đồ thật và quyền hiển thị bản đồ chưa được chốt.
- `git status` đang có thay đổi chưa commit: `HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `index.html`, `package.json`, `scan/index.html`, `src/main.js`, cùng file mới trong `.agents/`, `docs/agent-runs/`, `docs/prompts/`, `src/nav/`, `tests/`. Không ghi đè hay sửa các thay đổi này.

# MỤC TIÊU
Đánh giá yêu cầu: khi phát hành, điện thoại nhận biết vị trí đang thay đổi và marker đi theo người dùng trên bản đồ; hiển thị các beacon đang phát (mục tiêu thử nghiệm là 4 beacon); hiển thị tọa độ `(x,z)` và tầng theo đúng hệ tọa độ của bản đồ. Xác định các điều kiện để việc này khả thi và đáng tin cậy, không cam kết “tọa độ chính xác” trước khi có phép đo.

# VIỆC CẦN LÀM
1. Đối chiếu trạng thái code/tài liệu để phân biệt tính năng thật, mô phỏng, cầu nối demo và phần chưa kiểm trên điện thoại.
2. Tra cứu nguồn chính thức/cấp một, ghi URL trực tiếp và ngày tra cứu: BLE scanning/ranging và quyền trên Android; Core Location/iBeacon trên iOS; hỗ trợ API trình duyệt và secure context nếu xem xét PWA. Nêu rõ nền tảng/trình duyệt nào hỗ trợ use case nào.
3. Giải thích điều kiện và giới hạn của proximity, trilateration với RSSI và fingerprinting. Đánh giá rằng “có 4 beacon” tự nó không bảo đảm tọa độ chính xác; cần tọa độ beacon đã khảo sát trong cùng hệ trục, hiệu chuẩn phần cứng/môi trường, xử lý NLOS/nhiễu, và đo sai số trên các vị trí kiểm tra độc lập.
4. Đề xuất bước kế tiếp chỉ trong Phase 0: đầu vào, phép đo hiện trường, cách chốt ngưỡng sai số và lựa chọn nền tảng; xác định tiêu chí để sau đó mới lập prompt thực thi Phase 5.
5. Trả báo cáo nghiên cứu ngắn bằng tiếng Việt, phân biệt dữ kiện, suy luận, khuyến nghị; nêu tối đa 3 quyết định còn cần chủ dự án. Không đưa UUID/MAC beacon thật hoặc dữ liệu vị trí cá nhân vào báo cáo.

# NGOÀI PHẠM VI VÀ RÀNG BUỘC
- Không sửa/triển khai tính năng, không chuyển phase, không tạo schema/API mới, không cài dependency.
- Không dùng vị trí GPS làm tọa độ trong nhà; không giả định web app được phép quét BLE trên mọi điện thoại.
- Không ghi, log hay gửi vị trí định danh người dùng; không thực hiện thao tác cấu hình/Burn beacon.
- Không tuyên bố đã deploy, thử trên điện thoại thật hoặc đo sai số nếu chưa làm.
- Nếu phát hiện cần đổi kiến trúc/nền tảng hoặc đầu vào chưa đủ, trình bày phương án và dừng ở khuyến nghị.

# DEFINITION OF DONE
- Nêu rõ vì sao chưa thể triển khai định vị tọa độ trong phase hiện tại.
- Có so sánh ngắn nền tảng và phương pháp định vị cùng giới hạn.
- Có danh sách đầu vào/đo đạc cần trước khi đặt yêu cầu sai số.
- Có bước kế tiếp phù hợp Phase 0 và nguồn chính thức hỗ trợ khẳng định kỹ thuật.
