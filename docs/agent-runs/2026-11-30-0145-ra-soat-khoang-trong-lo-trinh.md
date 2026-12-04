# Rà soát khoảng trống và lộ trình hoàn thành
2026-11-30 01:45 · Nhánh `main` (nhiều thay đổi chưa commit, giữ nguyên) · CHỈ-ĐỌC + TÀI-LIỆU, rủi ro Thấp

---

## Kết luận nhanh

- Yêu cầu gốc (README §1) khả thi trên cả iOS và Android, nhưng **không đạt được bằng web thuần**: iPhone không có Web Bluetooth; Chrome Android chỉ quét quảng bá beacon khi bật cờ thử nghiệm (`bench/beacon-source.js:76-77`); cả hai nền tảng đều cần vỏ app native cho BLE.
- Khuyến nghị (chờ [CHAT] và [USER] chốt ở Phase 1): **Capacitor bọc web app hiện có, cộng plugin beacon native tự viết** — iOS dùng Core Location iBeacon ranging, Android dùng BluetoothLeScanner đọc khung iBeacon; dữ liệu đẩy vào nguồn `native` có sẵn của PositionProvider (`src/positioning/position_provider.js:7`); giữ lại Three.js, A\*, chỉ dẫn, tìm kiếm và 197 test.
- AR làm theo 2 bậc: (1) **AR-lite** — camera cộng mũi tên theo hướng điện thoại, đáp ứng yêu cầu "mũi tên chồng lên camera"; (2) AR có SLAM (ARKit/ARCore) — chỉ làm khi thử thực địa cho thấy cần.
- Đường găng nằm ở việc của chủ dự án: sơ đồ thật và quyền sử dụng (Q1, Q25); quy định quân y (Q5); máy Mac có Xcode và tài khoản Apple Developer để build iOS.
- DoD Phase 0 mới đạt 0/7, có 1 mục đạt một phần. **Không chuyển phase.**

---

## 1. Yêu cầu gốc

Người dùng viết: "đọc lại dự án những gì chưa làm được, đưa ra hướng hoàn thành tốt nhất, phải thực hiện được yêu cầu lúc đầu tôi đưa ra".

"Yêu cầu lúc đầu" là `README.md` §1:
- Bản đồ 3D.
- Tìm phòng hoặc khoa (khám, xét nghiệm, X-quang, thu ngân, nhà thuốc, WC, thang máy).
- Vị trí lấy từ BLE beacon (mỗi phòng một beacon, proximity/zone).
- Chỉ đường từng bước.
- AR mũi tên trên camera.
- Người dùng: bệnh nhân, người già, người ngồi xe lăn.
- Chạy trên iOS và Android; kiosk chưa chốt.

Chủ dự án xác nhận ngày 2026-11-27 (`docs/prompts/2026-11-27-ghi-nhan-yeu-cau-dinh-vi.md`): hỗ trợ cả Android và iPhone; chỉ cần chạy khi app ở foreground; có 4 beacon để thử; ngưỡng sai số sẽ chọn sau khảo sát.

---

## 2. Prompt chuẩn

prompt-architect phân loại việc này là CHỈ-ĐỌC + TÀI-LIỆU, rủi ro Thấp. Không qua cổng duyệt và không lưu file vào `docs/prompts/` (cổng và việc lưu file chỉ bắt buộc với SỬA-\*).

DoD gồm 4 phần:
1. Bảng khoảng trống.
2. Chẩn đoán nút thắt iOS.
3. Lộ trình: phương án nền tảng, tiêu chí chuyển phase, phân tách [USER]/[CHAT]/[AG].
4. Danh sách Q còn chặn.

Ràng buộc: không chuyển phase, không cài dependency, không bịa số liệu, không UUID, không Burn, không commit, không tự chọn framework.

---

## 3. Phân tích

### 3.1 Bảng khoảng trống

| Yêu cầu con | Trạng thái | Bằng chứng | Phase | Q |
|---|---|---|---|---|
| Bản đồ 3D | MÔ PHỎNG: renderer thật, dữ liệu mẫu | `src/main.js:12-14`, `PRODUCT.md:16` | 2 | Q1, Q25, Q34 |
| Tìm kiếm | THẬT trên dữ liệu mẫu; chưa có trường khoa | `src/search/search.js` | 4 | Q11, Q29 |
| Định vị BLE | DEMO-CẦU-NỐI (laptop) hoặc chỉ Chrome bật cờ | `src/main.js:542-545`, `bench/beacon-source.js:76-77`, `scan/index.html:268` | 5 | Q12–Q19, Q29–Q33 |
| Chỉ đường từng bước | THẬT trên đồ thị mẫu, có TTS; ngưỡng lệch tuyến 8 m chưa kiểm chứng | `src/nav/instructions.js:84-99`, `src/main.js:1471` | 6 | Q7 |
| AR | CHƯA CÓ, chỉ có toast giữ chỗ | `src/main.js:983-986` | 7 | Q8 |
| Trợ năng | THẬT một phần: A\* cho xe lăn, cỡ chữ, tương phản, đọc to. 6/84 phòng không có đường xe lăn; nhãn 11 px | `src/main.js:898-921`, `PROJECT_STATUS.md:117-118` | Cần xác nhận | – |
| iOS/Android | CHƯA CÓ app; web chỉ thử bằng giả lập | `PRODUCT.md:4`, `docs/ARCHITECTURE.md:72-75` | 1 | Q3, Q8, Q14, Q26, Q28 |
| Kiosk | MÔ PHỎNG, chỉ có giao diện `?kiosk=1` | `src/main.js:36,40` | Cần xác nhận | Q2 |
| Quản trị dữ liệu | DEMO chỉ chạy ở dev, không xác thực | `src/beacon-admin/main.js:47,53` | 8 | Cần xác nhận |
| Bảo mật/riêng tư | Vị trí chỉ giữ trong RAM; repo đang public | `src/positioning/position_provider.js:2-4`, `docs/PRIVACY_SECURITY.md:23` | 10 | Q4, Q5, Q27 |

Dòng `README.md:3` vẫn ghi "chưa có code tính năng", đã lỗi thời.

### 3.2 Nút thắt trên iPhone, và vì sao Android cũng cần app native

- `?beacon=real`: code ném lỗi `NO_BT_API` khi không có `navigator.bluetooth` (`bench/beacon-source.js:61-63`). `requestLEScan` cần cờ Chrome (`:76-77`).
- Nút quét chỉ hiện khi có `'bluetooth' in navigator` (`src/main.js:1052-1056`). Trên iPhone nút này biến mất mà không báo lý do.
- Cầu nối laptop: `ws://127.0.0.1:8765` (`scan/index.html:268`) và relay `/api/loc/*` chỉ có trong Vite dev (`vite.config.js`). Bản build trên Vercel không có relay.
- Trên HTTP qua LAN, trình duyệt không coi là secure context nên camera, DeviceMotion/Orientation và Web Bluetooth đều hỏng (`README.md:124-131`). HTTPS cho dev chưa cài (Q26).
- PDR: code đã gọi `requestPermission` đúng mẫu iOS (`src/positioning/pdr_motion.js:124`) nhưng chưa thử trên máy thật.
- iOS không cho thấy MAC, nên beacon-map phải khóa theo UUID/major/minor (Q30).

### 3.3 DoD Phase 0 (`ROADMAP.md:33`): 0/7 đạt, 1 đạt một phần

| Mục | Trạng thái | Việc cần làm |
|---|---|---|
| (a) Sơ đồ | Chưa: chỉ có ảnh mẫu, 9 tầng chép F1 | [USER] Q1/Q25, [AG] số hóa |
| (b) Danh sách phòng | Chưa: 270/378 phòng `unlabeled` | [USER] cung cấp, [AG] nhập |
| (c) Văn bản cho phép lắp beacon | Không có bằng chứng | [USER] |
| (d) Sai số | Chưa | [CHAT] soạn cách đo, [USER] chốt (Q7) |
| (e) Câu hỏi chặn | Chưa; Q14 đã trả lời 2026-11-27 nhưng `ROADMAP.md:253` chưa cập nhật | [CHAT] dọn danh sách |
| (f) Bench RSSI | Một phần: một lần đo −50,7 dBm, 0,2 gói/s (`PROJECT_STATUS.md:30`); bảng trong `docs/HARDWARE.md:130-147` còn trống | [USER] đo trên cả 2 hệ điều hành |
| (g) Chính sách Burn | Chưa | [CHAT] soạn, [USER] duyệt (Q19) |

### 3.4 Dữ liệu

- Nguồn là `assets/floorplans/sodobenhvienmau.jpg`. `data/manifest.json` ghi "giả định, chưa xác minh".
- `data/coordinate_system.json` ghi "Cần xác nhận" cho mọi giá trị.
- `data/floors.json` có 9 tầng, hình học đều trùng F1. Giao diện chỉ hiển thị 3 tầng (Q34).
- Phòng: 378, trong đó 270 phòng `unlabeled`. Không có trường khoa, không có `beaconId`.
- Đồ thị: 747 node, 770 cạnh.
- Beacon: 45 vị trí dự kiến (`planned`); số beacon có tọa độ thật là **0**.
- Validate: 0 lỗi, 1 cảnh báo (27 node không tới được từ F1_N019). Các luật validate dự kiến chưa được cài (`docs/DATA_MODEL.md:102-105`).
- Tên tầng mâu thuẫn: `src/ui/floorScope.js:2` ghi F1 = "Tầng trệt", còn `data/floors.json` ghi F1 = "Tầng 1".

### 3.5 Tái sử dụng code

**Dùng lại nguyên trong Capacitor:** `nav/astar.js`, `nav/route_walk.js`, `positioning/pdr.js`, `bench/room-resolver.js`, `positioning/position_provider.js`, `search/search.js`, `ui/mapFlow.js`, `positioning/geofence.js`, `visit/visit_plan.js`, `nav/instructions.js`; renderer Three.js (`src/scene/*`), `map2d`, các validator trong `tools/`, định dạng `data/*.json`, và toàn bộ test.

**Cần viết adapter:** `ble_adapter.js` (nối plugin native vào nguồn `native`), `load_beacon_map.js`, phần TTS.

**Viết lại:** `bench/beacon-source.js` (Web Bluetooth; chỉ giữ để bench trên Android Chrome).

**Không đưa vào sản phẩm:** cầu nối laptop, `scan/`, relay Vite.

React Native chỉ dùng lại được module JS thuần; UI và 3D phải viết lại. Flutter và Native phải viết lại toàn bộ. `src/main.js` dài 2879 dòng, nên tách dần.

### 3.6 Rủi ro hiện hữu

1. Repo public chứa bố cục phòng (`PROJECT_STATUS.md:62`). Bản đồ quân y có thể là tài liệu mật (`docs/PRIVACY_SECURITY.md:23`).
2. Tiền tố UUID nằm trong `HANDOVER.md` đã commit. Gỡ khỏi lịch sử phải viết lại history — thao tác phá hủy, cần [USER] đồng ý rõ ràng.
3. 11 file thay đổi chưa commit (+681/−107). `src/main.js:27-29` import `route_walk.js`, `pdr.js`, `pdr_motion.js`, cả ba chưa được git theo dõi. Commit thiếu các file này sẽ hỏng build; mất máy thì mất luôn phần PDR.
4. `scan_beacon_map.test.mjs`, `pdr.test.mjs`, `streetview.test.mjs` nằm ngoài `npm test` (`package.json:14`).
5. BLE luôn đặt `confidence: 1` (`src/main.js:1451`), nên ngưỡng `CONFIDENCE_MIN` bị bỏ qua.
6. Chạy dev với `--host` thì máy cùng LAN có thể tải `/data/beacons.local.json`. Cần xác nhận.
7. Mã sản phẩm phụ thuộc thư mục `bench/` (`ble_adapter.js:24-25`). Bundle lớn hơn 500 kB.

---

## 4. Nguồn nghiên cứu

Bổ sung cho `docs/agent-runs/2026-11-27-1029-dinh-vi-toa-do-beacon.md`; không lặp lại các nguồn đã có ở đó.

### 4.1 Ma trận khả năng nền tảng

| Tính năng | Safari iOS | Chrome Android | Capacitor | Flutter | React Native | Native |
|---|---|---|---|---|---|---|
| Quét iBeacon foreground | Không | Chỉ khi bật cờ thử nghiệm | Không có sẵn; phải tự viết plugin Core Location | Plugin còn bảo trì không ranging iBeacon | Plugin beacon bỏ hoang từ 2019 | Có (Core Location / BluetoothLeScanner) |
| Camera overlay | Có (HTTPS) | Có | Có, iOS 14.3+ (Cần xác nhận trên máy) | Có | Có | Có |
| WebXR immersive-ar | Không | Có, giới hạn | Không (WKWebView không có WebXR) | – | – | ARKit/ARCore |
| AR có SLAM | Không | Giới hạn | Không | `ar_flutter_plugin` không cập nhật 4 năm | `@reactvision/react-viro` v3.3.0 phát hành 2026-11-26 | Có |
| Dùng lại Three.js | Có | Có | Có | Không | Qua WebView | Không |

### 4.2 Nguồn tra cứu

- WebKit đặt `position: oppose` với Web Bluetooth: https://github.com/WebKit/standards-positions/issues/570
- Mọi trình duyệt trên iOS phải dùng WebKit, chỉ trừ EU theo DMA (không áp dụng cho Việt Nam): https://developer.apple.com/support/alternative-browser-engines/
- Safari iOS không hỗ trợ WebXR: https://caniuse.com/webxr ; bug https://bugs.webkit.org/show_bug.cgi?id=208988
- `getUserMedia` cần secure context: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- `DeviceOrientationEvent.requestPermission` (iOS 13+, cần HTTPS và thao tác của người dùng): https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static
- `CLBeaconIdentityConstraint` / `startRangingBeacons(satisfying:)`: https://developer.apple.com/documentation/corelocation/clbeaconidentityconstraint (trang render bằng JS, chưa đọc được nội dung — Cần xác nhận)
- ARKit cần iOS 11+: https://docs.unity3d.com/Packages/com.unity.xr.arkit@6.0/manual/index.html
- `neverForLocation` có thể lọc mất beacon khỏi kết quả quét Android 12; không nên đặt khi dùng beacon để suy vị trí: https://developer.android.com/about/versions/12/features/bluetooth-permissions
- ARCore cần Android 7.0 (API 24)+; danh sách thiết bị: https://developers.google.com/ar/devices
- `@capacitor-community/bluetooth-le` v8.4.0 (2026-11-18) dùng Core Bluetooth, không ranging iBeacon: https://github.com/capacitor-community/bluetooth-le
- Danh sách plugin chính thức Capacitor không có iBeacon: https://capacitorjs.com/docs/apis
- `flutter_reactive_ble` chỉ làm GATT: https://pub.dev/packages/flutter_reactive_ble
- `flutter_beacon` và `beacons_plugin` đã ngừng cập nhật: https://pub.dev/packages/flutter_beacon , https://pub.dev/packages/beacons_plugin
- `react-native-beacons-manager` bỏ hoang: https://github.com/MacKentoch/react-native-beacons-manager
- ViroReact: https://github.com/ReactVision/viro
- Unity AR Foundation: https://docs.unity3d.com/Packages/com.unity.xr.arfoundation@6.0/manual/index.html
- TEL0149 hỗ trợ iBeacon, Eddystone và định dạng tùy chỉnh: https://www.dfrobot.com/product-2641.html , https://wiki.dfrobot.com/tel0149/

### 4.3 Cần xác nhận (C1–C8)

- C1: Core Bluetooth trên iOS có ẩn khung iBeacon không. Kiểm bằng spike.
- C2: con số throttle quét trên Android ("5 lần/30 giây") chưa có nguồn chính thức.
- C3: API Core Location ranging hiện hành. Đọc trực tiếp https://developer.apple.com/documentation/corelocation/ranging-for-beacons
- C4: phiên bản npm của ViroReact.
- C5: `getUserMedia` và quyền cảm biến trong WKWebView của Capacitor trên iPhone thật.
- C6: ngoại lệ DMA không áp dụng tại Việt Nam.
- C7: hành vi ranging khi khóa màn hình hoặc khi app vào background.
- C8: 4 beacon TEL0149 đã được cấu hình iBeacon chưa.

---

## 5. File đã đổi

Chỉ có file báo cáo này. Không sửa mã, dữ liệu hay cấu hình; không sửa `PROJECT_STATUS.md`, `HANDOVER.md`, `ROADMAP.md`.

---

## 6. Kết quả kiểm thử thực tế

- Không chạy `npm test`, `npm run build` hay `npm run validate`, vì đây là việc chỉ đọc.
- Các số 197/197 và 0 lỗi/1 cảnh báo lấy từ `PROJECT_STATUS.md`, không chạy lại.
- Không có executor, verifier hay reviewer, vì không có diff mã.
- Chưa thử trên điện thoại thật; chưa đo RSSI.

---

## 7. Vấn đề còn lại

- Toàn bộ C1–C8 (mục 4.3).
- Toàn bộ rủi ro ở mục 3.6.
- Tên app đo beacon có sẵn trên store cho iPhone: Cần xác nhận.
- Chi phí tài khoản Apple Developer: Cần xác nhận.
- Dịch vụ build iOS trên cloud thay cho máy Mac: Cần xác nhận.
- Kênh phát hành (App Store/Google Play hay nội bộ): Cần xác nhận.

---

## 8. Lộ trình hoàn thành

### 8.1 Phương án nền tảng (quyết định thuộc [CHAT], chủ dự án duyệt)

| PA | Mô tả | Ưu | Nhược | Chọn khi |
|---|---|---|---|---|
| **A (khuyến nghị)** | Capacitor + plugin beacon tự viết (Swift/Kotlin, vài trăm dòng — Cần xác nhận) + AR-lite | Giữ code web, renderer và 197 test; một codebase | Phải tự viết và bảo trì plugin; AR có SLAM khó; WebGL trong WKWebView cần đo; cần Mac | Spike S1–S3 đạt |
| B | React Native + ViroReact + bridge iBeacon tự viết | Có AR SLAM đang được bảo trì; dùng lại module JS thuần | Viết lại UI và 3D; plugin beacon bỏ hoang; cần Mac | AR SLAM là bắt buộc, hoặc WebView không đạt |
| C | Native Swift + Kotlin | Đầy đủ API nhất, hiệu năng tốt nhất | 2 codebase, viết lại toàn bộ, chi phí cao nhất | Có đội native và ngân sách |

Không chọn: Flutter (thiếu plugin iBeacon và AR còn bảo trì), web/PWA thuần cho iPhone, cầu nối laptop làm sản phẩm (chỉ giữ làm công cụ bench).

### 8.2 Lộ trình theo phase

**Bước 0 — Dọn nền** (không đổi hành vi app; làm ngay khi [USER] cho phép, [AG] thực hiện qua `/hin`)
- Tạo nhánh và commit đủ các file chưa được theo dõi (PDR, route_walk, tests) để bảo toàn công việc.
- [USER] quyết repo private hoặc tách dữ liệu bố cục ra; gỡ tiền tố UUID khỏi HEAD. Viết lại lịch sử git là quyết định riêng của chủ dự án.
- Đưa 3 test còn ngoài vào `npm test`; sửa tài liệu lệch (`README.md:3`, `ROADMAP.md:253`, `docs/HARDWARE.md:160-161`); thống nhất tên tầng giữa `src/ui/floorScope.js:2` và `data/floors.json`.

**Phase 0 — Khảo sát** (chủ yếu [USER]; [CHAT] soạn mẫu)
1. [USER] Q1/Q25: sơ đồ thật (PCCC/DWG) và văn bản cho phép dùng. Q5: văn bản cho phép lắp beacon và nơi lưu dữ liệu. Đáp ứng (a) và (c).
2. [USER] Q34: làm 3 hay 9 tầng. Q2: có kiosk không.
3. [USER] Danh sách phòng/khoa thật. Đáp ứng (b).
4. [CHAT] Soạn chính sách Burn và quy ước beacon, [USER] duyệt. Đáp ứng (g). Định dạng iBeacon, một UUID dự án giữ bí mật. Đề xuất major = tầng, minor = phòng — đây chỉ là đề xuất, cần chốt. Beacon-map khóa theo UUID/major/minor thay cho MAC.
5. [USER] Bench RSSI trên cả Android và iPhone. Đáp ứng (f). Dùng app quét có sẵn trên store: Android dùng nRF Connect; iPhone dùng app iBeacon scanner (Cần xác nhận tên app). Các app này chỉ là công cụ đo, không phải dependency của dự án.
6. [CHAT] Kế hoạch đo sai số theo khung đã ghi trong `docs/ARCHITECTURE.md` ngày 2026-11-27. [USER] chọn ngưỡng sau khảo sát. Đáp ứng (d).
7. [CHAT] Dọn danh sách Q. Đáp ứng (e).

Tiêu chí chuyển sang Phase 1: đạt 7/7 DoD, hoặc chủ dự án chấp thuận bằng văn bản các mục được hoãn.

**Đề xuất cần [USER]/[CHAT] quyết:** có cho chạy spike S1 của Phase 1 song song với Phase 0 không. Spike này không phụ thuộc sơ đồ, nên chạy sớm giúp giảm rủi ro công nghệ trong lúc chờ giấy tờ. Theo quy tắc hiện hành thì chưa được phép — chỉ chạy khi chủ dự án cho phép rõ ràng.

**Phase 1 — Công nghệ**
- [USER] Chuẩn bị máy Mac có Xcode (hoặc dịch vụ build macOS trên cloud — Cần xác nhận), tài khoản Apple Developer, 1 iPhone và 1 Android thử nghiệm (ghi model và phiên bản OS).
- [AG] Spike S1: vỏ Capacitor + plugin iOS Core Location + plugin Android BLE scan, 4 beacon, foreground. Đo tần suất cập nhật, tỷ lệ mất gói, RSSI. Trả lời C1, C3, C7, C8.
- [AG] Spike S2: AR-lite trong WebView (camera + hướng; quyền cảm biến trong WKWebView). Trả lời C5.
- [AG] Spike S3: hiệu năng WebGL của bản đồ 3D trên máy yếu.
- [CHAT] Viết ADR chọn A/B/C dựa trên kết quả spike. [USER] duyệt việc cài dependency.
- DoD gợi ý: cả 2 hệ điều hành nhận đủ 4 beacon ở foreground, có số liệu đo; ADR được duyệt; có hướng cho backend/hosting (Q5) và pháp lý (Q4).

**Phase 2 — Sơ đồ → 3D:** số hóa sơ đồ thật theo `docs/FLOORPLAN_TO_3D.md`. Chốt gốc tọa độ, hướng Bắc và chiều cao tầng. Chạy lại `tools/build_floor.py` với ảnh thật.

**Phase 3 — Dữ liệu và đồ thị:** thay dữ liệu mẫu; thêm trường khoa và `beaconId`; cài các luật validate còn thiếu; xử lý 27 node không tới được và 6 phòng không có đường xe lăn.

**Phase 4 — Viewer:** chuyển sang dữ liệu thật; sửa tên tầng và cỡ nhãn 11 px; báo rõ khi máy không có BLE.

**Phase 5 — Định vị BLE:** plugin native → nguồn `native`; zone/proximity có hysteresis và confidence thật (bỏ giá trị cứng 1 tại `src/main.js:1451`); PDR và QR làm dự phòng; báo cáo median/P90/max.

**Phase 6 — Dẫn đường:** kiểm chứng ngưỡng lệch tuyến 8 m (`src/main.js:1471`); giọng đọc tiếng Việt trên iPhone; chuyển tầng.

**Phase 7 — AR:** bậc 1 là AR-lite; bậc 2 là ARKit/ARCore, chỉ làm khi cần.

**Phase 8 — Quản trị:** xác thực, phiên bản dữ liệu, nơi lưu theo Q5.

**Phase 9 — Thử thực địa:** với người già và người ngồi xe lăn, trên cả 2 hệ điều hành.

**Phase 10 — Pháp lý và bàn giao:** Luật BVDLCN 2025 và NĐ 356/2025 (pháp chế xác nhận); quy định quân đội; kênh phát hành app (Cần xác nhận).

### 8.3 MVP tối thiểu đáp ứng README §1

- Biết người dùng đang gần phòng nào (zone) trên iOS và Android khi app mở.
- Bản đồ 3D dùng dữ liệu thật.
- Tìm phòng/khoa.
- Chỉ đường từng bước, có đọc to.
- AR-lite (mũi tên trên camera).

Tọa độ liên tục và AR có SLAM là bản nâng cấp sau MVP.

### 8.4 Q còn chặn Phase 0/1

| Q | Lý do |
|---|---|
| Q1, Q25 | Không có sơ đồ thật → không số hóa được; không có văn bản cho phép → không triển khai được |
| Q5 | Không rõ nơi lưu dữ liệu và quy định quân y → không thiết kế backend |
| Q4 | Chưa rõ pháp lý riêng tư → chưa xác định tính năng nào được phép |
| Q3, Q28 | Chưa có máy test thật → không verify được spike |
| Q7 | Ngưỡng sai số và khung đo chưa chốt |
| Q12, Q13, Q6 | Chưa rõ cách beacon-map khóa và cách load → không viết được `load_beacon_map.js` |
| Q19 | Chính sách Burn chưa có → không cấu hình beacon |
| Q34 | Số tầng cần làm chưa chốt |
| Q2 | Kiosk có cần không → ảnh hưởng đến thiết kế màn hình |

### 8.5 Năm việc ngay tiếp theo

1. **[USER]** Cho phép làm Bước 0 (qua `/hin`).
2. **[USER]** Gửi yêu cầu sơ đồ PCCC và văn bản cho phép (Q1, Q25, Q5).
3. **[CHAT]** Chốt chính sách Burn và quy ước iBeacon; quyết có chạy spike S1 song song với Phase 0 không.
4. **[USER]** Chuẩn bị Mac, Apple Developer, 1 iPhone và 1 Android.
5. **[USER]** Bench RSSI trên cả 2 hệ điều hành bằng app đo có sẵn.
