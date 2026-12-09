# Hospital Indoor Navigation – Bệnh viện Quân y 7A

> Tên tạm. Trạng thái: **web prototype (Vite + Three.js) với dữ liệu mẫu; vị trí hiện giả lập hoặc qua cầu nối, BLE trên điện thoại chưa hoàn thành.**

## 1. Giới thiệu và mục tiêu

Hệ thống dẫn đường trong bệnh viện dùng **BLE beacon**. Bệnh nhân mở ứng dụng, xem **bản đồ 3D** của bệnh viện, tìm phòng/khoa cần đến (phòng khám, xét nghiệm, X-quang, thu ngân, nhà thuốc, WC, thang máy...). Hệ thống xác định vị trí hiện tại qua beacon và **dẫn đường từng bước** tới đúng phòng, có chế độ **AR** chồng mũi tên chỉ đường lên camera.

Mô hình triển khai (giả thuyết, chốt Phase 1): **mỗi phòng/điểm đến có một beacon**; app nhận biết beacon gần nhất để xác định vùng (proximity/zone), không cần tính tọa độ chính xác. Xem [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) mục 9.

Đối tượng dùng: bệnh nhân, người nhà, người cao tuổi, người đi xe lăn (Cần xác nhận ở Phase 0). Thiết bị: iOS/Android, kiosk (Cần xác nhận).

## 2. Kiến trúc tổng quan (dự kiến, chốt ở Phase 1)

```
Sơ đồ mặt bằng ──► [Quy trình FLOORPLAN_TO_3D] ──► GLB + JSON hình học
                                                          │
Dữ liệu phòng/khoa/nút/cạnh/beacon (data/) ───────────────┤
                                                          ▼
Beacon BLE ──► App (quét RSSI → proximity/zone → phòng hiện tại) ──► Đồ thị + A* ──► Chỉ đường chữ/giọng nói/AR
                                                          ▲
Công cụ admin (Phase 8) ──── cập nhật dữ liệu/bản đồ ─────┘
```
*(Định vị chính: proximity/zone — Phase 5. Trilateration/fingerprinting là tùy chọn nâng cao.)*

Chi tiết: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 3. Cấu trúc thư mục

| Đường dẫn | Nội dung | Trạng thái |
|---|---|---|
| `README.md`, `HUONG_DAN.md`, `ROADMAP.md`, `CLAUDE.md` | Tài liệu gốc | Có |
| `PROJECT_STATUS.md`, `HANDOVER.md` | Trạng thái và bàn giao giữa các phiên | Có |
| `docs/` | WORKFLOW, ARCHITECTURE, FLOORPLAN_TO_3D, DATA_MODEL, PRIVACY_SECURITY, **HARDWARE** | Có |
| `assets/hardware/` | Tài liệu phần cứng beacon: ghi chú datasheet, nguồn tài liệu, PDF hãng | Có (CP-HARDWARE-DOCS) |
| `data/` | Dữ liệu phòng/khoa, đồ thị, beacon (sinh bởi generate_data.mjs) | Có (P0.5) |
| `assets/floorplans/` | Sơ đồ mặt bằng gốc (ảnh/PDF/DWG) | Chờ sơ đồ thực |
| `assets/models/` | Mô hình 3D (GLB) | Chưa có – dựng runtime từ JSON |
| `tools/generate_data.mjs` | Sinh toàn bộ data/*.json từ floor template | Có (P0.5) |
| `tools/validate_data.mjs` | Kiểm tra tính hợp lệ dữ liệu | Có (P0.5) |
| `tools/floorplan/` | Pipeline Python: ảnh → GLB (chờ ảnh sơ đồ) | Có (skeleton) |
| `src/` | Mã nguồn web prototype (Three.js, A*, search, BLE sim) | Có (P0.5) |
| `tests/nav.test.mjs` | Unit tests: A*, tìm kiếm, sinh chỉ dẫn | Có (P0.5) |

## 4. Cách chạy

### Prototype P0.5 – Giao diện 3D chạy ngay

```bash
# 1. Cài dependency
npm install

# 2. Sinh dữ liệu (lần đầu hoặc khi cần cập nhật)
node tools/generate_data.mjs

# 3. Khởi động dev server
npm run dev
# → Mở http://localhost:5173
```

**Quan trọng: phải mở qua `http://localhost`, không phải `file://`.**
Khi mở file trực tiếp (file://), fetch `/data/*.json` thất bại và bản đồ không tải được.

**Phím tắt trong ứng dụng:**
- Số `1`–`9`: chuyển tầng
- `Shift + Click` lên phòng: đặt vị trí mô phỏng
- `←/→`: bước trước/tiếp trong chỉ dẫn

**URL params hữu ích:**
| Param | Tác dụng |
|---|---|
| `?debug=1` | Debug overlay: FPS, draw calls, tier, DPR, thời gian tải |
| `?force2d=1` | Bỏ qua WebGL, hiện bản đồ 2D SVG + tìm phòng + tìm đường |
| `?dev=1` | Bật nút Xuất GLB và mô phỏng mất tín hiệu |
| `?kiosk=1` | Chế độ kiosk (chữ lớn, nút to) |

**Khi thấy lỗi "Bản đồ 3D không hiển thị được":**
1. Nhấn F12 → tab Console → xem thông báo `[WebGL]` để biết lý do thật
2. Nút **📋 Sao chép lỗi** trong màn hình lỗi sao chép chi tiết lỗi ra clipboard
3. Kiểm tra `coccoc://gpu` hoặc `chrome://gpu` — WebGL phải là "Hardware accelerated"
4. Dùng `?force2d=1` để xem bản đồ 2D trong khi chờ sửa lỗi 3D

### Trang quản trị Beacon (kỹ thuật viên)

Trang riêng để xem beacon đang phát, gán vị trí beacon mới, ghi CalibrationRecord.
Yêu cầu cầu nối Python chạy trên laptop cùng Bluetooth adapter.

```bash
# Terminal 1 — cầu nối Python (lần đầu: tạo venv và cài gói)
cd tools/beacon_bridge
python -m venv .venv
.venv/Scripts/activate
pip install -r requirements.txt
cp allowlist.json.example allowlist.json   # rồi điền UUID thật
python bridge.py

# Terminal 2 — Vite dev server (như bình thường)
npm run dev
# Mở http://localhost:5173/beacon-admin.html
```

Xem chi tiết: [tools/beacon_bridge/README.md](tools/beacon_bridge/README.md)

### Truy cập từ điện thoại khi dev

Dùng lệnh sau để chạy dev server trên toàn bộ network interface, đồng thời in link IP LAN ra terminal:

```bash
npm run dev:lan
```

Terminal sẽ in:

```
  Local:   http://localhost:5173
  Network: http://192.168.x.x:5173   ← mở link này trên điện thoại cùng Wi-Fi
```

**Điều kiện:**
- Điện thoại và máy tính phải cùng mạng Wi-Fi.
- Lần đầu chạy, **Windows Defender Firewall** có thể hỏi quyền — chọn **"Cho phép truy cập" (mạng Private)**.
- Wi-Fi công cộng hoặc mạng bệnh viện có thể bật **"client isolation"** (cô lập thiết bị) — điện thoại sẽ không kết nối được dù cùng Wi-Fi.

**Giới hạn HTTP quan trọng:**
Truy cập qua `http://<IP>` **không phải secure context**, vì vậy các API sau **sẽ không hoạt động** trên điện thoại:
- Camera (AR)
- Cảm biến hướng / la bàn (DeviceOrientationEvent, DeviceMotionEvent)
- Web Bluetooth (quét beacon BLE)
- Các API yêu cầu HTTPS khác

Để thử la bàn hoặc PDR trên điện thoại, chạy server dev qua HTTPS (chủ dự án chốt 2026-12-07):

```bash
npm run dev:https
```

- Mở `https://<IP>:5443` (terminal in sẵn link). Cổng khác `dev:lan` nên hai server chạy song song được.
- Gõ thiếu `https://` (hoặc trình duyệt tự dùng `http`) thì cổng 5443 tự chuyển sang `https`.
- Chứng chỉ tự ký được tạo bằng `openssl` (đi kèm Git for Windows) tại `%USERPROFILE%\.hin-dev-https`, ngoài dự án. Không chia sẻ file `key.pem`. Đổi mạng Wi-Fi (đổi IP) thì chứng chỉ được tạo lại.
- iPhone (Safari) lần đầu sẽ cảnh báo chứng chỉ: **Show Details** (Hiển thị chi tiết) → **visit this website**. Chỉ chấp nhận cảnh báo cho đúng địa chỉ laptop của bạn.
- Đã xoay được theo hướng trên iPhone thật (iOS 18.7, Safari; 2026-12-07). Độ đúng của hướng chưa đo; giữ lâu nút la bàn để căn theo một mốc.
- Đây là server dev, chỉ dùng để thử trong mạng tin cậy; tắt (Ctrl+C) khi xong.

**Kiểm tra và build:**
```bash
node tools/validate_data.mjs   # kiểm tra dữ liệu (0 lỗi)
npm test                       # unit tests (nav + map2d + beacon_admin)
npm run build                  # bundle production (bao gồm beacon-admin.html)
npm run preview                # xem bản build
```

### Mở luồng bản đồ di động trên điện thoại (Bản thử nghiệm)

Luồng "Khám phá bản đồ 3D" kiểu Google Maps (S0 khám phá, S1 tìm kiếm, S2 thiết lập tuyến, S3 dẫn đường) chạy trên dữ liệu thử nghiệm.

1. Chạy `npm run dev:lan` (hoặc `npm run dev -- --host`).
2. Mở `http://<IP>:5173` trên điện thoại cùng Wi-Fi.
3. Luồng chỉ bật khi màn hình rộng tối đa 700 px, và không bật khi kiosk, `?force2d`, `?model=glb`.

Giới hạn:
- GPS và Web Bluetooth cần HTTPS nên không chạy qua `http://<IP>`. Dùng chọn vị trí thủ công, `?from=<roomId>` hoặc cầu nối máy quét BLE (thử nghiệm, trong bộ chọn điểm xuất phát).
- Geofence hiện ở trạng thái "chưa cấu hình" (`data/geofence.json`), nên ứng dụng không hỏi GPS.
- Cần HTTPS khi dev (la bàn, PDR): dùng `npm run dev:https`, xem mục "Truy cập từ điện thoại khi dev".
- Vị trí người dùng chỉ nằm trong bộ nhớ trang, không lưu, không gửi, không đưa vào URL.

### Bản thử nghiệm mốc QR trên iPhone

Chạy `npm run build` rồi `npm run preview` để thử bản production. Khi deploy lên Vercel, chọn preset **Vite**, đặt **Build Command** là `npm run build` và **Output Directory** là `dist`. Bản build đi kèm dữ liệu mẫu, font, logo và ảnh trang chào (`public/brand/*.jpg`, công khai từ 2026-12-04). Cấu hình beacon thật nằm ngoài bản build. Nếu phát hành qua Git, snapshot cần có `src/nav/route_walk.js` cùng các thay đổi đang dùng trong `src/main.js`, `index.html` và các file liên quan.

1. Chạy `node tools/gen_qr_links.mjs https://<hostname>` để tạo danh sách URL tại `tools/out/qr_links.html`. Tạo QR từ các link `/?at=<roomId>` của mốc được phép công khai ở ba tầng hiển thị (`F1`–`F3`). Đặt mỗi QR tại đúng mốc tương ứng khi thử thực địa.
2. Trên iPhone, dùng Camera hoặc Code Scanner để mở QR. Kiểm tra bản đồ 3D mở đúng tầng, chấm hiện **Mốc đã xác nhận** và phòng đó được điền làm điểm xuất phát khi chọn điểm đến. Khi link sai hoặc dùng bản đồ 2D, hãy chọn điểm xuất phát thủ công.
3. Thử riêng khi mở từ Home Screen. Trong Safari, chọn **Add to Home Screen** và bật **Open as Web App** nếu iOS hiển thị tùy chọn này. Khi mở qua biểu tượng, chọn **Khám phá bản đồ 3D** → **Vị trí của tôi**, rồi tìm tên hoặc mã mốc. Camera có thể mở link QR trong Safari ở phiên riêng. Trên iOS trước 26, biểu tượng có thể mở Safari.
4. Khi dẫn đường, chọn **Đặt lại điểm đứng** để xác nhận mốc mới và tính lại tuyến. Chấm giữ ở mốc đã xác nhận và chỉ báo đến nơi sau khi chọn mốc đích. `?mock=1` (chấm tự đi để thử) chỉ dùng được khi chạy `npm run dev`; bản build (`npm run build`, `build:ios`) không kích hoạt được.

QR chứa mã mốc tĩnh. Việc chọn mốc trong ứng dụng chỉ cập nhật phiên đang mở. Bản thử nghiệm dùng dữ liệu mẫu và chưa đo vị trí khi người dùng đi bộ.

#### Dùng trên iPhone (Safari)

- Dùng được: bản đồ, tìm phòng, chỉ đường, đọc to, mốc QR (`/?at=<roomId>`) và PDR (`?pdr=1`; cần chạm để cấp quyền chuyển động, chỉ chạy qua HTTPS).
- Không có beacon tự động: Safari không hỗ trợ Web Bluetooth, nên `?beacon=real` chỉ hiện thông báo hướng dẫn quét QR hoặc chọn vị trí thủ công. Đọc beacon trên iPhone cần ứng dụng riêng (xem `docs/agent-runs/2026-12-04-1000-ra-soat-va-duong-len-iphone.md`).
- Bản thử app iOS đọc beacon (Capacitor, chưa kiểm chứng trên máy thật): cách build và cài xem `docs/IOS_BUILD.md`.
- Nút "Xoay theo hướng" (biểu tượng la bàn, cạnh "Định lại hướng"): bản đồ xoay để hướng điện thoại đang chỉ nằm phía trên màn hình. Chỉ chạy qua HTTPS và cần chạm nút để cấp quyền hướng; tự tắt khi kéo bản đồ, bấm lại nút hoặc rời trang. Giữ lâu nút để căn hướng bằng một mốc phía trước (độ lệch chỉ giữ trong RAM).
- Nút "Sơ đồ X,Y" (máy tính và điện thoại): khung 2D trục X (đông), Y (nam), đơn vị mét, hiện beacon đã lắp của tầng đang xem và khoảng cách thẳng từ vị trí đang chọn (không đo từ RSSI). Cần dev server (`/api/beacons/public`); bản build tĩnh chỉ báo không có dữ liệu.
- Tùy chọn: dán thẻ NFC NDEF chứa cùng link `/?at=<roomId>` cạnh mã QR (iPhone XS trở lên đọc thẻ nền — Cần xác nhận trên máy thật).
- "Thêm vào Màn hình chính" dùng tên "Bản đồ 7A", biểu tượng là logo bệnh viện trên nền trắng trong `public/icons/` và `public/app.webmanifest`.
- Sinh lại biểu tượng: `powershell -NoProfile -ExecutionPolicy Bypass -File tools/gen_app_icons.ps1` (System.Drawing có sẵn trong Windows PowerShell 5.1). Dự phòng biểu tượng trung tính: `node tools/gen_app_icons.mjs`.

## 5. Cách làm việc

Từ 2026-12-04 dự án không dùng Claude Chat nữa: bàn phương án, lập kế hoạch, soạn prompt và thực thi đều làm trong **Claude Code** (Antigravity hoặc Claude Desktop với `/hin`, `/doi`). Xem [docs/WORKFLOW.md](docs/WORKFLOW.md) và [CLAUDE.md](CLAUDE.md). Lộ trình: [ROADMAP.md](ROADMAP.md).

## 6. Bước tiếp theo

Cung cấp sơ đồ mặt bằng bệnh viện vào `assets/floorplans/`, sau đó lập kế hoạch Phase 0–1 trong Claude Code.

---

## Cách chạy (cập nhật 2026-10-23, CP-SAMPLE3D-A)

### Yêu cầu

- Python 3.12+ (đã kiểm tra 3.15.0)
- Node.js 18+ (đã kiểm tra 24.21.0)

### Cài đặt

```bash
# Python packages (trong tools/.venv – đã tạo sẵn)
tools/.venv/Scripts/pip install opencv-python-headless numpy trimesh

# JavaScript packages
npm install
```

### Chạy pipeline sơ đồ → 3D (cần ảnh trước)

```bash
# Đặt ảnh vào: assets/floorplans/F1_sample_2026-10-23.jpg
tools/.venv/Scripts/python tools/floorplan/run_pipeline.py assets/floorplans/F1_sample_2026-10-23.jpg --floor F1
# Kết quả: data/sample/F1/*.json, assets/models/sample/F1.glb, assets/floorplans/_debug/
```

### Xem viewer (sau khi có dữ liệu – chưa triển khai)

```bash
npm start  # http://127.0.0.1:5173 (chưa có src/web/)
```

### Kiểm thử

```bash
npm test         # Node test runner (chưa có tests/)
npm run test:py  # Python unittest (chưa có tools/tests/)
npm run validate # Validate dữ liệu (chưa có tools/validate-data.mjs)
```

> **Trạng thái:** Viewer, validator, test chưa được viết (chờ D–H sau khi có ảnh sơ đồ).
