# Hướng dẫn: quét beacon Bluetooth và xoay bản đồ theo điện thoại

- Ngày: 2026-12-04. Loại: CHỈ-ĐỌC / TÀI-LIỆU. Không sửa mã.
- Căn cứ: đã đọc `src/main.js` (`_startBLEAdapter`, `_connectBridgeSource`, PDR), `bench/beacon-source.js`, `src/positioning/pdr_motion.js`, `HUONG_DAN.md` §10 và §C, `README.md` mục iPhone. Đã kiểm trên trình duyệt trong app tại `http://localhost:5173/`: có mục "Nhận vị trí từ máy quét (demo)" và nút "Định lại hướng".

## 1. Vì sao bản đồ trên điện thoại chưa quét được Bluetooth

Bạn đang mở bản đồ qua `npm run dev:lan`, tức link `http://172.16.29.100:5173`. Có hai lý do điện thoại không quét được:

1. **Web Bluetooth chỉ chạy qua HTTPS hoặc localhost.** Link `http://<IP>` bị trình duyệt coi là không an toàn, nên tắt Bluetooth, cảm biến hướng và GPS.
2. **iPhone (Safari và mọi trình duyệt trên iOS) không có Web Bluetooth.** Khi mở `?beacon=real` trên iPhone, app chỉ báo "Trình duyệt này không đọc được beacon…". Muốn đọc beacon trực tiếp trên iPhone phải có app riêng, tức spike Nhánh 2 (Capacitor).

## 2. Cách dùng được ngay hôm nay: cầu nối laptop → điện thoại (demo)

Laptop quét beacon, điện thoại nhận vị trí qua Wi-Fi. Cách này chạy được trên cả iPhone và qua `http://<IP>`.

**Trên laptop:**
1. Chỉ chạy **một** server: `npm run dev:lan` (bạn đang chạy rồi). Không chạy thêm `npm run dev`.
2. Mở terminal khác và chạy cầu nối:
   `python tools/beacon_bridge/bridge.py --beacons data/beacons.local.json`
   Lần đầu phải cài gói Python, xem `HUONG_DAN.md` mục 3.
3. Mở `http://localhost:5173/scan/`, cuộn tới "Cầu nối máy tính → Điện thoại", bấm **Kết nối cầu nối BLE** rồi ghi lại mã 6 số.

**Trên điện thoại (cùng Wi-Fi):**
1. Mở `http://172.16.29.100:5173`.
2. Mở mục **Nhận vị trí từ máy quét (demo)**, nhập mã 6 số rồi bấm **Kết nối**.
3. Khi laptop thấy beacon gần phòng nào, chấm "Vị trí từ máy quét (demo)" sẽ nhảy tới phòng đó.
   - Laptop Windows thu gói BLE chậm, có thể mất 15–30 giây.
   - Quá 15 giây không có dữ liệu thì app báo "Mất tín hiệu".

Điều kiện: beacon đang phát (Run in RAM) và `data/beacon-map.local.json` có `roomId` đúng. **Không Burn/Program beacon.**

## 3. Quét trực tiếp trên điện thoại (`?beacon=real`): chỉ Android, cần HTTPS

- Cần đủ 3 điều kiện:
  - Chrome trên Android;
  - link HTTPS (bản deploy Vercel, hoặc dev có HTTPS; dev HTTPS chưa cài, xem ROADMAP câu 26);
  - bật cờ `chrome://flags/#enable-experimental-web-platform-features`.
- Khi đủ điều kiện: mở `https://<domain>/?beacon=real` và cấp quyền Bluetooth.
- Lưu ý: hàm `requestLEScan` là tính năng thử nghiệm. Chưa ai thử trên Android thật trong dự án này (**Cần xác nhận**).
- Trên laptop có thể thử ngay bằng Chrome/Edge: mở `http://localhost:5173/?beacon=real` (localhost được tính là an toàn) sau khi bật cờ trên.

## 4. Xoay bản đồ khi xoay điện thoại: **chưa có tính năng này**

Đã kiểm trong mã. Bản đồ hiện **không** xoay theo la bàn của điện thoại:
- Kéo bằng hai ngón tay để xoay hoặc nghiêng bản đồ bằng tay. Nút mũi tên **Định lại hướng** (góc bản đồ) đưa góc nhìn về mặc định.
- La bàn chỉ được dùng trong chế độ đếm bước chân `?pdr=1`, để tính hướng đi của chấm "Vị trí ước lượng". Ngay cả trong chế độ này, bản đồ cũng không xoay. Đổi màn hình dọc/ngang sẽ dừng PDR.
- Cảm biến hướng cũng cần HTTPS. Trên iPhone, người dùng còn phải chạm để cấp quyền "Chuyển động & hướng".

Muốn có kiểu "bản đồ quay theo hướng mặt" như Google Maps thì phải **thêm tính năng mới** (sửa mã, cần cổng duyệt). Phác thảo:
- nút la bàn bật/tắt "Xoay theo hướng";
- đọc `deviceorientation`; iPhone dùng `webkitCompassHeading`;
- làm mượt góc rồi xoay camera quanh điểm đang nhìn;
- chạm kéo tay thì tự tắt;
- chỉ chạy qua HTTPS.

## 5. Tóm tắt

| Việc | iPhone qua `http://IP` | Android Chrome qua HTTPS | Laptop localhost |
|---|---|---|---|
| Vị trí từ beacon | Chỉ qua cầu nối laptop | `?beacon=real` (cần cờ, Cần xác nhận) hoặc cầu nối | `?beacon=real` (cần cờ) |
| Bản đồ xoay theo la bàn | Chưa có | Chưa có | Không áp dụng |
| Đếm bước `?pdr=1` | Không (cần HTTPS) | Có | Không áp dụng |
