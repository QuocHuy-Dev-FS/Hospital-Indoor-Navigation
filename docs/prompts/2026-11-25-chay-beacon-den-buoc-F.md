# VAI TRÒ
Bạn là kỹ sư thực thi phần cứng – phần mềm của dự án "Hospital Indoor Navigation – Bệnh viện Quân y 7A". Nhiệm vụ: đưa hệ thống từ trạng thái "beacon vừa nối vào laptop" đến trạng thái "sẵn sàng để chủ dự án gán beacon trên bản đồ 3D" (HUONG_DAN.md mục 13).

# BỐI CẢNH
- Thư mục: D:\Workplace\Hospital Indoor Navigation (repo Git, nhánh main, đã push origin/main ở CP-GITHUB-PUBLISH).
- Đọc trước khi làm: CLAUDE.md, ROADMAP.md, PROJECT_STATUS.md (mục đầu), HANDOVER.md, HUONG_DAN.md mục 2, 8, 9, 10, 13, 14; docs/HARDWARE.md; tools/beacon_bridge/README.md; tools/beacon_placement_server.mjs.
- Hiện trạng do chủ dự án làm: beacon DFRobot TEL0149 đã nối với laptop qua cáp CP2102 USB-TTL; NanoBeaconConfigTool.exe đang mở. Lần trước CP2102 nhận COM7 (có thể đã đổi). Có 1 bo beacon.
- Ủy quyền của chủ dự án (2026-11-25, chỉ cho phiên này): tự làm toàn bộ các bước dưới đây, tự kiểm tra và tự khắc phục lỗi, KHÔNG hỏi lại giữa chừng. Chỉ gửi MỘT thông báo cuối khi đã sẵn sàng cho bước gán beacon. Các bước demo (LAN, điện thoại, ?beacon=real) chủ dự án tự làm.

# PHẠM VI
- Trong phạm vi: A. môi trường → B. dữ liệu beacon → C. Run in RAM → D. chạy dev server + bridge + chẩn đoán → E. kiểm trang quản trị nhận dữ liệu → F. CHỈ chuẩn bị (không thao tác gán).
- Ngoài phạm vi: thao tác gán beacon/phòng trên bản đồ; đo hiệu chỉnh theo khoảng cách (cần người cầm thước); thử tắt beacon; mọi demo LAN/điện thoại; Burn; sửa mã sản phẩm. Phase dự án KHÔNG đổi.

# QUYỀN ĐƯỢC CẤP RÕ (ngoại lệ so với CLAUDE.md, chỉ phiên này)
1. Được cài ĐÚNG các gói trong tools/beacon_bridge/requirements.txt (bleak==0.22.3, websockets==13.1) vào tools/beacon_bridge/.venv. Không cài gói khác, không đổi phiên bản.
2. Nếu node_modules thiếu vite hoặc three: được chạy `npm ci` (không sửa package.json/package-lock.json).
3. Được bật Bluetooth của Windows nếu đang tắt.
4. Được dùng công cụ điều khiển máy tính/trình duyệt (computer use) nếu phiên có, để thao tác NanoBeaconConfigTool và trình duyệt.
5. Được mở cửa sổ PowerShell riêng để giữ dev server và bridge chạy sau khi phiên kết thúc.

# RÀNG BUỘC CỨNG (không ngoại lệ)
1. TUYỆT ĐỐI KHÔNG bấm Burn / Program / Write eFuse hay bất kỳ nút ghi vĩnh viễn nào. Chỉ Run in RAM. Không chắc nút nào là Run in RAM → không bấm, ghi vào "Còn lại".
2. Không dùng SendKeys/UIAutomation/script tự bấm GUI. Chỉ thao tác GUI bằng computer use có chụp màn hình kiểm tra từng bước.
3. Không commit, push, deploy; không sửa .gitignore.
4. Không in UUID đầy đủ ra log, báo cáo, tài liệu; chỉ ghi 4 ký tự đầu. Không lưu ảnh chụp màn hình vào repo.
5. Trước khi sửa file có sẵn: sao lưu `<file>.bak-2026-11-25` (đã tồn tại thì `-2`, `-3`…).
6. Không sửa src/, index.html, beacon-admin.html, scan/, bench/, vite.config.js, tests/, tools/*.py, tools/*.mjs. Lỗi nằm trong mã → ghi lại, không sửa.
7. Không đổi tường lửa, không mở dịch vụ ra mạng: dùng `npm run dev` (loopback), KHÔNG dùng `dev:lan`.
8. Không xóa file; không `git reset --hard`, `git clean`, không tắt tiến trình không thuộc dự án.
9. Không tự gán beacon vào phòng, không đoán roomId.
10. Không hỏi người dùng giữa chừng. Mỗi lỗi: đọc thông báo, tìm nguyên nhân, thử tối đa 3 cách khác nhau. Lỗi cần thao tác vật lý (rút/cắm nguồn, nối dây, đổi cáp) hoặc cần người duyệt (UAC) → không dừng toàn bộ: làm hết mọi phần còn làm được, rồi gom vào thông báo cuối.
11. Không bịa kết quả. Chưa kiểm được → ghi "Chưa kiểm" kèm lý do.

# VIỆC CẦN LÀM (theo thứ tự)

## Bước 0 – Hiện trạng
0.1 Lưu nguyên văn prompt này vào docs/prompts/2026-11-25-chay-beacon-den-buoc-F.md.
0.2 `git status`, `git branch --show-current`. Ghi lại thay đổi chưa commit, không đụng tới.
0.3 Đọc tài liệu ở mục BỐI CẢNH.

## Bước A – Môi trường
A1 `node -v` (≥18), `npm -v`, `python --version` (≥3.9).
A2 Kiểm node_modules có vite, three; thiếu → `npm ci`.
A3 Đặt VENVPY = tools\beacon_bridge\.venv\Scripts\python.exe. Không tồn tại → `python -m venv tools\beacon_bridge\.venv`. Thư mục có nhưng hỏng → đổi tên thành .venv.bak-2026-11-25 rồi tạo mới.
A4 `VENVPY -m pip show bleak websockets`. Thiếu/sai phiên bản → `VENVPY -m pip install -r tools\beacon_bridge\requirements.txt`.
A5 Bluetooth: `Get-PnpDevice -Class Bluetooth -PresentOnly`; kiểm radio bật (Windows.Devices.Radios); tắt → bật. Không có adapter BLE → ghi chặn, vẫn làm B và C.
A6 Baseline: `npm test`, `npm run validate`, `VENVPY -m unittest test_ibeacon -v` (chạy trong tools\beacon_bridge), `VENVPY -m unittest tools/beacon_setup/test_beacon_setup.py -v`. Ghi số pass thật. Không sửa test.

## Bước B – Dữ liệu beacon
B1 Không có data\beacons.local.json → chạy `powershell -ExecutionPolicy Bypass -File tools\beacon_setup\new_project_uuid.ps1`.
B2 Đọc file (không in UUID). Không phải mảng JSON → sao lưu, bọc thành mảng, giữ nguyên mọi trường.
B3 UUID là giá trị mẫu (toàn 0, bắt đầu 00000001-…) hoặc sai định dạng → sao lưu, sinh MỘT UUID v4 mới (`[guid]::NewGuid()`), dùng chung cho mọi beacon trong file; không in ra.
B4 Chọn beacon cần cấu hình = phần tử beacon hợp lệ đầu tiên (thường F1_B01). Ghi id, floorId, major, minor (UUID chỉ 4 ký tự).
B5 `VENVPY tools\beacon_setup\validate_beacons.py` phải exit 0. Sửa lỗi dữ liệu (không đổi x/z/floorId đã có nếu hợp lệ) rồi chạy lại.
B6 data\beacon-map.local.json: key phải đúng `<uuid-chữ-thường>-<major>-<minor>` của beacon B4. Sai → sao lưu và sửa key. roomId không có trong data\rooms.json → KHÔNG đoán; ghi vào thông báo cuối để chủ dự án chọn phòng ở bước gán.

## Bước C – Run in RAM (beacon B4)
C1 Tìm cổng COM của CP210x: `Get-PnpDevice -PresentOnly | Where-Object FriendlyName -match 'CP210'`; dự phòng `Get-CimInstance Win32_SerialPort`. Không thấy hoặc driver lỗi → ghi chặn (vật lý/driver), bỏ qua C2–C6, làm tiếp D.
C2 Phiên không có computer use → không làm C3–C6; ghi "Bước C cần thao tác tay" và đưa đủ các bước C3–C5 vào thông báo cuối.
C3 Trong NanoBeaconConfigTool đang mở: chụp màn hình → Probe → chọn đúng COM ở C1 → Connect. Không kết nối được → kiểm cổng có bị chương trình khác giữ không, thử lại tối đa 3 lần.
C4 Cấu hình 1 bộ phát iBeacon duy nhất: UUID/Major/Minor theo B4, chu kỳ 1000 ms, công suất 0 dBm. Measured power giữ mặc định của công cụ, ghi giá trị vào báo cáo (Cần xác nhận).
C5 Bấm Run in RAM (KHÔNG Burn). Chụp màn hình xác nhận thành công.
C6 Thất bại → đọc lỗi; Disconnect → Connect → Run in RAM lại. Lỗi cho thấy cần ngắt nguồn bo (HUONG_DAN mục 8) → thao tác vật lý, gom vào thông báo cuối.
C7 Không đóng NanoBeaconConfigTool, không vô hiệu hóa thiết bị USB.

## Bước D – Chạy hệ thống
D1 Kiểm cổng 5173 và 8765 (`Get-NetTCPConnection -LocalPort`). Bị chiếm bởi dev server/bridge cũ của dự án → dùng lại. Tiến trình lạ → không tắt, ghi lại; với Vite thì ghi cổng thật Vite in ra.
D2 Cửa sổ riêng 1: `Start-Process powershell -ArgumentList '-NoExit','-Command',"Set-Location 'D:\Workplace\Hospital Indoor Navigation'; npm run dev"`. Chờ HTTP 200 tại http://localhost:5173/ và /beacon-admin.html.
D3 Cửa sổ riêng 2: chạy `VENVPY tools\beacon_bridge\bridge.py --beacons data\beacons.local.json` từ thư mục dự án. Xác nhận lắng nghe 127.0.0.1:8765.
D4 `VENVPY tools\beacon_setup\diagnose_beacons.py --duration 10`. Kỳ vọng beacon B4 ở mục KHỚP.
   - LỆCH → so (4 ký tự UUID, major, minor) với cấu hình đã nạp → nạp lại C4–C5 → chạy lại D4.
   - THIẾU → kiểm radio Bluetooth, log bridge, khởi động lại bridge, thử `--duration 30`. Vẫn thiếu → ghi chặn (beacon có thể mất điện/mất cấu hình), gom vào thông báo cuối.
   - Beacon khác trong file (ví dụ F1_B02) THIẾU là bình thường vì chỉ có 1 bo; ghi rõ.

## Bước E – Trang quản trị
E1 Có computer use/trình duyệt → mở http://localhost:5173/beacon-admin.html, chọn nguồn "Bridge (ws://127.0.0.1:8765)", xác nhận beacon B4 có RSSI cập nhật. Không có → xác minh gián tiếp bằng D4 + HTTP 200, ghi "Chưa kiểm trực quan".
E2 Không đo hiệu chỉnh, không thử tắt beacon; ghi là việc tùy chọn của chủ dự án.

## Bước F – Chuẩn bị cho chủ dự án gán beacon
F1 Xác nhận dev server đang chạy bằng `npm run dev` (loopback).
F2 Kiểm assets\models\ có đủ các file .glb mà bản đồ 3D cần (PROJECT_STATUS ghi 6 file, gitignored). Thiếu → ghi lại.
F3 Mở trình duyệt mặc định tại http://localhost:5173 (`Start-Process`).
F4 Dừng. Để nguyên 2 cửa sổ PowerShell và NanoBeaconConfigTool.

# KIỂM THỬ CUỐI
- `npm test`, `npm run validate`: số pass không thấp hơn baseline A6. Không chạy `npm run build` (không sửa mã).
- `git status`: thay đổi được theo dõi chỉ ở docs/prompts/2026-11-25-chay-beacon-den-buoc-F.md, PROJECT_STATUS.md, HANDOVER.md; còn lại là file gitignored (*.local.json, *.bak-*, .venv).
- Tìm UUID thật (đọc từ file local) trong các file tracked vừa đổi → phải rỗng.

# DoD (đo được)
1. Node ≥18, Python ≥3.9; venv bridge có bleak 0.22.3 và websockets 13.1.
2. npm test / validate không giảm so với baseline; 2 bộ unittest Python pass.
3. data\beacons.local.json là mảng, validate_beacons.py exit 0, UUID không phải giá trị mẫu.
4. Beacon B4 Run in RAM thành công (có bằng chứng màn hình) – hoặc lý do chặn ghi rõ.
5. diagnose: B4 ở KHỚP, ghi RSSI trung bình và số gói/giây thật.
6. localhost:5173/ và /beacon-admin.html trả 200; bridge lắng nghe 127.0.0.1:8765; cả hai chạy trong cửa sổ riêng.
7. Trình duyệt đã mở http://localhost:5173.
8. Không commit/push; git status đúng như mục kiểm thử; không lộ UUID.
9. PROJECT_STATUS.md có checkpoint mới "CP-BEACON-RUN-RAM (2026-11-25)" ở đầu file; HANDOVER.md cập nhật (cả hai sao lưu trước khi sửa).

# THÔNG BÁO CUỐI (duy nhất, tiếng Việt, ngắn)
Phần 1 – nếu DoD 1–7 đạt, mở đầu bằng: "Đã sẵn sàng để bạn gán beacon." rồi ghi:
- Beacon cần gán: <id>, tầng <floorId>.
- Các bước: trên trang đã mở → "Khám phá bản đồ 3D" → thanh bên mục "Gán beacon (dev)" → "Bật chế độ gán beacon" → chọn <id> → chế độ một tầng, chọn tầng <floorId> → chạm đúng chỗ gắn thật trên sàn → chỉnh độ cao nếu cần (mặc định 2.5 m) → "Xác nhận" → bật "Chạm phòng để gắn" → chạm phòng đích.
- Lưu ý: không rút cáp/nguồn beacon (mất cấu hình Run in RAM, phải nạp lại); không đóng 2 cửa sổ PowerShell; luôn mở bằng localhost, không dùng IP LAN.
- Nếu B6 phát hiện roomId sai: nhắc chọn phòng đúng.
- Việc tay tùy chọn: đo hiệu chỉnh theo HUONG_DAN mục 2; thử tắt beacon xem báo mất tín hiệu sau 10 giây.
Phần 2 – nếu có chặn: liệt kê chính xác từng thao tác vật lý cần làm và câu lệnh để gõ lại cho Claude Code sau đó (ví dụ: "Tiếp tục từ bước C3").
Phần 3 – báo cáo theo mẫu:
Kết quả: Hoàn thành / Một phần / Chưa
Thay đổi: <file>
Kiểm chứng: <lệnh đã chạy + kết quả thật>
Còn lại: <lỗi, giới hạn, giả định, câu hỏi mở>
