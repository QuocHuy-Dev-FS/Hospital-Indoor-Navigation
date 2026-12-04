# Prompt thực thi: bản đồ xoay theo hướng điện thoại (chế độ la bàn)

- Ngày: 2026-12-04. Nhánh: `chore/buoc-0-bao-toan` (HEAD `c658f8d`). Cây làm việc sạch, trừ `.agents/`, `AGENTS.md` và báo cáo hướng dẫn 1100 chưa được theo dõi.
- Phân loại: **SỬA-MÃ**. Rủi ro: **Vừa**. Đụng camera bản đồ chính trong `src/main.js` và thêm nút trên giao diện điện thoại.
- Cổng duyệt: chỉ thực thi khi người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY".
- Căn cứ: `docs/agent-runs/2026-12-04-1100-huong-dan-quet-ble-va-xoay-ban-do.md` §4.
- Phase: vẫn là Chuẩn bị. Đây là cải tiến giao diện trong phạm vi demo web, không chuyển phase.

## 1. Mục tiêu

Người dùng bật nút "Xoay theo hướng". Sau đó, khi họ cầm điện thoại xoay người, bản đồ 3D xoay theo: hướng điện thoại đang chỉ luôn nằm ở phía trên màn hình (kiểu heading-up của Google Maps). Bấm lại nút, hoặc tự kéo xoay bản đồ, thì chế độ này tắt.

## 2. Hiện trạng (đã đọc mã)

- Camera: `PerspectiveCamera` + `OrbitControls` (`src/main.js:165–186`). Sự kiện `controls 'start'` hiện đang tắt chế độ bám (`_mfFollow`) khi dẫn đường.
- Hàng nút nổi `#mf-fabs` (`index.html:242–245`) gồm Chọn tầng, **Định lại hướng** (`_mfReorient`, `src/main.js:2354`) và Vị trí của tôi.
- La bàn hiện chỉ có trong PDR (`src/positioning/pdr_motion.js`). Hàm `phoneBearing(alpha, beta, gamma)` dùng `alpha` **tương đối**, chỉ đủ cho PDR vì PDR căn hướng bằng mốc. Để biết hướng Bắc thật thì phải dùng:
  - iOS: `event.webkitCompassHeading`;
  - Android Chrome: sự kiện `deviceorientationabsolute`.
- Hệ tọa độ: trục x hướng Đông, trục z hướng Nam. `data/coordinate_system.json` có `northAngleDeg: 0`, ghi chú **"Cần xác nhận"** (chưa đo hướng tòa nhà so với Bắc thật).
- Cảm biến hướng chỉ hoạt động khi trang chạy qua HTTPS (`isSecureContext`). Dev qua `http://<IP>` sẽ không có cảm biến.

## 3. Việc cụ thể

**3.1. Mới: `src/ui/compass_view.js`** (hàm thuần, kiểm thử được trong Node)
- `headingFromEvent(event, screenAngleDeg)` trả về góc độ 0–360 tính từ Bắc thật, theo chiều kim đồng hồ, hoặc `null`.
  - Ưu tiên `webkitCompassHeading`. Nếu không có thì dùng `alpha` của sự kiện absolute (`absolute === true`): heading = `360 − alpha`.
  - Bù thêm góc xoay màn hình `screen.orientation.angle` (dọc/ngang).
  - Nếu máy nằm ngửa quá phẳng hoặc giá trị không hợp lệ thì trả `null`.
- `smoothAngle(prevDeg, nextDeg, factor)` làm mượt có xử lý điểm vòng 359°→0°.
- `mapAzimuthFromHeading(headingDeg, northAngleDeg)` trả về góc bản đồ cần hướng lên trên (radian), theo quy ước x là Đông, z là Nam.
- `cameraOffsetForAzimuth(offset, azimuthRad)` xoay vector offset camera quanh trục y, giữ nguyên khoảng cách và góc nghiêng.

**3.2. `index.html`**
- Thêm 1 nút vào `#mf-fabs`, đặt sau "Định lại hướng":
  - `id="mf-compass"`, `aria-pressed="false"`, `aria-label="Xoay bản đồ theo hướng điện thoại"`;
  - biểu tượng la bàn SVG nội tuyến, cùng kiểu các nút khác.
- CSS: trạng thái bật (`aria-pressed="true"`) dùng màu nhấn sẵn có. Không thêm font hay thư viện.

**3.3. `src/main.js`** (sửa nhỏ nhất có thể)
- Khi bấm nút:
  - Nếu không có `isSecureContext`: hiện toast "Xoay theo hướng cần mở bản đồ qua HTTPS." và không bật.
  - Ngược lại: gọi `DeviceOrientationEvent.requestPermission?.()` **ngay trong lần chạm** (bắt buộc trên iOS). Bị từ chối thì báo toast. Sau đó nghe `deviceorientationabsolute` nếu trình duyệt có, nếu không thì nghe `deviceorientation`.
- Trong khi bật, mỗi khung hình:
  - làm mượt góc;
  - tính lại vị trí camera quanh `controls.target`, giữ khoảng cách và góc nghiêng;
  - gọi `quality.requestRender()`;
  - chỉ render khi góc đổi quá 0,5°.
- Tắt chế độ khi:
  - bấm lại nút;
  - `controls 'start'` (người dùng tự kéo hoặc xoay);
  - trang bị ẩn (`visibilitychange`/`pagehide`);
  - 3 giây không có mẫu la bàn tuyệt đối. Khi đó hiện toast "Thiết bị không cung cấp hướng la bàn."
  - Khi tắt: gỡ hết listener.
- Không đụng PDR. Hai chế độ chạy song song, độc lập.
- Khi dẫn đường (NAV) đang bám vị trí: camera vẫn bám vị trí như cũ, chỉ thêm phần xoay theo hướng.
- Áp `northAngleDeg` từ `data.coordSys` (mặc định 0), xem Q1.

**3.4. Kiểm thử**
- MỚI `tests/compass_view.test.mjs`: kiểm các hàm ở 3.1, gồm:
  - iOS `webkitCompassHeading`;
  - Android absolute alpha;
  - bù màn hình ngang 90°/270°;
  - vòng 359°→1°;
  - `northAngleDeg` khác 0;
  - offset giữ nguyên độ dài và độ cao.
- `package.json`: thêm file test mới vào cuối `scripts.test`. **Chỉ sửa dòng này.**
- Thêm 1 test tĩnh vào `tests/ui.test.mjs` hoặc file mới, kiểm `index.html` có `#mf-compass` với `aria-pressed` và `aria-label`. Không sửa test cũ.

**3.5. Tài liệu**
- `README.md` mục "Dùng trên iPhone (Safari)": thêm 1 dòng về nút "Xoay theo hướng" (cần HTTPS, cần chạm để cấp quyền).
- `docs/agent-runs/2026-12-04-1100-…` §4: không sửa. Đây là ghi chép lịch sử.

## 4. Không làm

- Không cài dependency, không đổi `package-lock.json`.
- Không bật HTTPS cho dev.
- Không đổi `data/coordinate_system.json` (giá trị `northAngleDeg` thật do chủ dự án đo).
- Không đổi PDR, BLE, dữ liệu, ID.
- Không commit, push, deploy.

## 5. DoD

1. `npm test` đạt toàn bộ (≥ 222 + số test mới). Không sửa hay tắt test cũ.
2. `npm run build` đạt. `npm run validate` 0 lỗi (cảnh báo cũ 27 node được phép).
3. `node --check` đạt cho `src/ui/compass_view.js`, `src/main.js`, các test mới.
4. Preview dev trên trình duyệt trong app, viewport 390×844. Giả lập cảm biến bằng cách phát `deviceorientationabsolute` hoặc gán `webkitCompassHeading` qua JS:
   - bấm nút thì `aria-pressed` thành true;
   - đổi heading 0°→90° thì góc camera quanh target đổi khoảng 90°, khoảng cách camera–target giữ nguyên (sai lệch dưới 1%);
   - kéo bản đồ thì chế độ tắt;
   - bấm lại nút thì gỡ listener;
   - không có lỗi console.
5. Giả lập trang không an toàn (`isSecureContext=false`) thì hiện toast cần HTTPS, chế độ không bật.
6. `git diff --stat` chỉ gồm các file ở mục 3. Không có UUID, MAC hay token.
7. Ghi nhận: **chưa thử trên điện thoại thật** cho tới khi có HTTPS (bản deploy Vercel).

## 6. Câu hỏi (tối đa 3)

- **Q1: Hướng Bắc của tòa nhà.** `northAngleDeg` hiện là 0, chưa đo. Nếu sai, bản đồ sẽ xoay lệch một góc cố định.
  - Mặc định: dùng giá trị trong file. Thêm thao tác **giữ lâu nút la bàn để "căn hướng"**: người dùng đứng nhìn dọc hành lang rồi chọn một mốc phía trước; độ lệch chỉ lưu trong RAM.
  - Phương án gọn hơn: chỉ dùng `northAngleDeg`; chủ dự án đo bằng la bàn tại tòa nhà rồi sửa file sau.
- **Q2: Khi đang dẫn đường (NAV)**, có cho xoay theo hướng không?
  - Mặc định: **có**, và vẫn bám vị trí.
  - Phương án khác: chỉ cho xoay khi xem bản đồ tự do.
- **Q3: Thử trên điện thoại thật.**
  - Mặc định: chờ bản deploy Vercel (HTTPS) do chủ dự án bấm, rồi thử.
  - Phương án khác: duyệt riêng cách bật HTTPS cho dev (ROADMAP câu 26). Cách này không thuộc prompt này.
