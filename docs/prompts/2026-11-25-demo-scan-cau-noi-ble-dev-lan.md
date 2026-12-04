# Prompt chuẩn – Demo quét beacon `/scan/` → cầu nối BLE → điện thoại (dev:lan)

> Ngày lập: 2026-11-25 · Lập bởi: prompt-architect (đội `/doi`) · Trạng thái: **CHỜ CỔNG DUYỆT** – chưa thực thi.
> Chỉ thực thi khi chủ dự án gõ đúng: **HÃY THỰC THI PROMPT NÀY**.
> File này không chứa UUID đầy đủ; UUID chỉ ghi dạng che (`<tiền-tố-UUID>`).

## 1. MỤC TIÊU

Sau khi chủ dự án rút/cắm lại beacon và Run in RAM, đưa môi trường tới trạng thái **demo được liền mạch**: (a) trang `http://localhost:5173/scan/` không còn kẹt ở "Quét thất bại" vì sai bản đồ beacon; (b) mục "Cầu nối máy tính → Điện thoại" sinh được mã 6 số và đẩy được phòng hiện tại lên relay; (c) điện thoại (cùng Wi-Fi) mở link `npm run dev:lan`, nhập mã ở "Cầu nối máy quét BLE (demo)" và hiện "Vị trí từ máy quét (demo): <tên phòng>" không lỗi.

## 2. VAI TRÒ

`hin-executor`: thực thi đúng phạm vi bên dưới, không mở rộng. Không viết thêm tính năng ngoài danh sách.

## 3. BỐI CẢNH (đã kiểm chứng read-only ngày 2026-11-25)

| # | Dữ kiện | Bằng chứng |
|---|---|---|
| 1 | Beacon F1_B01 đang **KHỚP** (major 1, minor 1, UUID `<tiền-tố-UUID>`), RSSI_avg −44,5 dBm, ~0,2 gói/s. Bridge Python (PID 11192, `127.0.0.1:8765`, venv Python 3.13) đang chạy và thấy beacon. **Không cần** nạp lại Run in RAM, không thao tác GUI NanoBeaconConfigTool. | `diagnose_beacons.py --duration 12` |
| 2 | **Hai Vite cùng giữ cổng 5173**: (a) `npm run dev` ở `[::1]:5173` (node PID 77024, npm PID 11396, cửa sổ PowerShell PID 20932 – do đội mở ở phiên trước); (b) `dev:lan` cũ ở `0.0.0.0:5173` (node PID 68680, npm PID 35276, `dev-lan.mjs` PID 15404 – của chủ dự án). Chrome mở `localhost` → `::1` → instance (a); điện thoại vào `172.16.29.100:5173` → instance (b). Kho ghép cặp `_relaySessions` (`vite.config.js:7`) nằm trong RAM từng tiến trình: mã tạo ở `::1` → poll `127.0.0.1`/LAN cho `code-not-found`. Điện thoại sẽ kẹt "Đang kết nối với máy quét…" mà không báo lỗi. | Thử HTTP trực tiếp |
| 3 | `scan/index.html` tải **cứng** `/data/beacon-map.json` (file tracked, placeholder, UUID mẫu) ở dòng ~126 (nút "Bắt đầu quét") và ~252 (nút "Kết nối cầu nối BLE"). Khóa thật `<uuid>-1-1` không khớp → laptop không bao giờ xác định phòng, không push lên relay. Helper `loadBeaconMap(fetchFn)` ở `src/positioning/load_beacon_map.js` đã ưu tiên `/data/beacon-map.local.json` rồi mới fallback placeholder (đã có test ở `tests/ble_adapter.test.mjs`). | Đọc mã |
| 4 | `data/beacon-map.local.json` (gitignored) có 1 phần tử `{beaconKey:"<uuid>-1-1", roomId:"F1_R101"}`; **`F1_R101` không có trong `data/rooms.json`** (378 phòng; `F1_R001` "Phòng chưa đặt tên F1-1" có). Điện thoại (`src/main.js` ~1594–1595) gọi `searcher?.getById(roomId)` → không thấy phòng thì `return` im lặng (không marker, không lỗi). | Đọc mã + dữ liệu |
| 5 | LAN IP laptop `172.16.29.100` (Wi-Fi, profile Public); có rule Inbound Allow cho `node.exe` trên profile Public. Từ LAN IP: `/scan/` 200, `/api/beacons/public` 200, `/data/beacons.local.json` **403**, `/data/beacon-map.local.json` **403** (UUID không lộ qua LAN). Chưa thử từ điện thoại thật. | `curl` |
| 6 | "Bắt đầu quét" (Web Bluetooth) trên Chrome/Edge máy tính cần cờ `chrome://flags/#enable-experimental-web-platform-features` (`bench/beacon-source.js` ~76; có `navigator.bluetooth.requestLEScan`). Thiếu cờ → rơi sang `requestDevice` + `watchAdvertisements` (iBeacon không kết nối thường không hiện) → "Quét thất bại". **Đội không bật được cờ và không kiểm được trên Chrome của chủ dự án** → việc tay. | `bench/beacon-source.js` |
| 7 | Phase dự án: "Chuẩn bị → chờ Phase 0" (không đổi). Windows BLE thu thấp (~0,2 gói/s) nên cầu nối cần ≥ 3 mẫu liên tiếp (`HYSTERESIS_COUNT = 3`, mẫu thưa) → laptop có thể mất **15–30 giây** mới hiện phòng. | `scan/index.html` |

## 4. PHẠM VI

### Được phép đụng
| Việc | File / thành phần | Ghi chú |
|---|---|---|
| Sao lưu | `scan/index.html` → `scan/index.html.bak-2026-11-25-N`; `data/beacon-map.local.json` → `data/beacon-map.local.json.bak-2026-11-25-N`; `HUONG_DAN.md`, `PROJECT_STATUS.md`, `HANDOVER.md` → `.bak-2026-11-25-N` (N = số tiếp theo chưa dùng) | `*.bak-*` đã gitignore. Không ghi đè bản sao lưu có sẵn. |
| Sửa mã | `scan/index.html` | Chỉ phần nạp bản đồ beacon (xem §6.B). |
| Test mới | `tests/scan_beacon_map.test.mjs` (file MỚI) | Test tĩnh, theo mẫu test hiện có; không đổi test cũ. |
| Sửa dữ liệu (gitignored) | `data/beacon-map.local.json` | Chỉ đổi `roomId` của phần tử F1_B01 sang phòng hợp lệ (§12 câu 1). Không in UUID đầy đủ. |
| Vận hành | Dừng 2 Vite (+ wrapper `npm`/`dev-lan.mjs`) đang giữ cổng 5173; mở **một** cửa sổ PowerShell riêng chạy `npm run dev:lan` | Chỉ dừng đúng PID đã nêu ở §3 (kiểm lại bằng `netstat`/`Get-NetTCPConnection` trước khi dừng). |
| Tài liệu | `HUONG_DAN.md` mục 12.C (ngắn); `PROJECT_STATUS.md`, `HANDOVER.md` (thêm checkpoint mới **ở đầu**, chỉ sau khi verifier ĐẠT và reviewer không còn "Chặn") | Cộng thêm, không xóa nội dung cũ. |

### KHÔNG được đụng
- `data/beacon-map.json` (tracked, placeholder – **tuyệt đối không ghi UUID thật vào**), `data/beacons.local.json`, `data/rooms.json`, `data/*.json` khác.
- `vite.config.js`, `package.json`, lockfile, `tools/dev-lan.mjs`, `tools/beacon_bridge/**` (kể cả `bridge.py`, `.venv`), `bench/**` (đặc biệt `bench/beacon-source.js` `RealSource`), `src/**` (kể cả `src/main.js`, `src/positioning/**`), `tests/` hiện có.
- Cấu hình beacon: **không Burn/Program**, không mở/bấm trong NanoBeaconConfigTool. Không đổi tường lửa Windows. Không kill tiến trình khác ngoài danh sách (đặc biệt **giữ nguyên bridge PID 11192 và cửa sổ PowerShell PID 30140**, và NanoBeaconConfigTool).
- Không commit/push/deploy; không cài dependency; không đổi phase; không đổi cổng 5173.

## 5. RÀNG BUỘC (trích CLAUDE.md)

1. Chỉ làm phase hiện tại; không tự chuyển phase (CLAUDE.md §3.1).
2. Không tự cài dependency (§3.2).
3. Không đưa secret/UUID thật vào code, log, commit, báo cáo – chỉ dạng che `<tiền-tố-UUID>` (§3.3).
4. Không commit/push/deploy (§3.4).
5. Không ghi đè file có sẵn mà chưa sao lưu; không dùng lệnh phá hủy (`reset --hard`, `clean -fd`, `rm -rf` ngoài phạm vi) (§3.5).
6. Không bịa số liệu/kết quả; chưa biết → "Cần xác nhận" (§3.6).
7. Không vô hiệu hóa test/kiểm tra để "xanh" (§3.7).
8. Thay đổi nhỏ nhất đủ giải quyết vấn đề (§3.8).
9. Không lưu dữ liệu vị trí định danh người dùng (§3.9) – relay chỉ giữ trong RAM, không ghi đĩa/log.
10. Không bấm/gọi Burn/Program (§3.10).
11. Kiểm tra `git status` trước khi sửa; không ghi đè thay đổi chưa commit (hiện có ` M HANDOVER.md`, ` M PROJECT_STATUS.md`, `?? docs/prompts/…` – chỉ được **thêm** vào hai file này ở bước ghi nhận cuối).

## 6. VIỆC CẦN LÀM (theo thứ tự)

### A. Chuẩn bị
1. `git status`, ghi nhánh (`main`). Xác nhận `scan/index.html`, `data/beacon-map.local.json`, `tests/` không có thay đổi chưa commit ngoài dự kiến.
2. Sao lưu 2 file ở §4 (số N tiếp theo chưa dùng).
3. Chưa dừng server ở bước này.

### B. Sửa `scan/index.html` (tối thiểu)
- Thêm `import { loadBeaconMap } from '../src/positioning/load_beacon_map.js';` (cùng khối `<script type="module">` đang import `RealSource`, `detectBluetooth`, `RoomResolver`).
- Hàm cục bộ `loadBeaconMap()` (dòng ~126) và đoạn `fetch('/data/beacon-map.json')` (dòng ~252) → dùng helper chung (ưu tiên local, fallback placeholder). Nếu tên hàm cục bộ trùng tên import thì đổi tên hàm cục bộ (ví dụ `loadBeaconMapForScan`) – không đổi hành vi nào khác.
- Giữ nguyên: ngưỡng RSSI, `HYSTERESIS_COUNT`, `PUSH_INTERVAL_MS`, `WINDOW_SIZE`, địa chỉ WebSocket, luồng RealSource, giao diện, câu chữ lỗi. Khi helper trả `source:'placeholder'` thì giữ nguyên thông báo "placeholder" hiện có.
- Không thêm thư viện, không đổi `vite.config.js`.

### C. Thêm test tĩnh `tests/scan_beacon_map.test.mjs`
- Đọc `scan/index.html` dạng text; khẳng định: (1) chứa import `load_beacon_map.js`; (2) **không** còn `fetch('/data/beacon-map.json')` cứng.
- Theo đúng phong cách/runner của test hiện có (executor xác nhận cách `npm test` gom file test). Không đổi test cũ.

### D. Dữ liệu cục bộ
- Trong `data/beacon-map.local.json`, đổi `roomId` của phần tử F1_B01 từ `F1_R101` sang phòng hợp lệ theo §12 câu 1 (mặc định `F1_R001`); xác nhận roomId tồn tại trong `data/rooms.json` (đọc/đếm, không in UUID). Giữ nguyên `beaconKey` (UUID thật) và cấu trúc mảng.

### E. Gom về MỘT server
1. Liệt kê chủ sở hữu cổng 5173 (`Get-NetTCPConnection -LocalPort 5173`) và đối chiếu PID ở §3.
2. Dừng 2 Vite + wrapper (`dev-lan.mjs`, `npm`) giữ 5173. Giữ nguyên bridge (127.0.0.1:8765).
3. Mở cửa sổ PowerShell **riêng, không đóng khi executor xong** chạy `npm run dev:lan` tại thư mục dự án (ví dụ `Start-Process powershell -ArgumentList '-NoExit','-Command','Set-Location ...; npm run dev:lan'`). Chép lại "Network: http://<ip>:5173" in ra (IP LAN, không phải bí mật).
4. Lưu ý `server.open: true` sẽ mở thêm tab trình duyệt mặc định của chủ dự án – chấp nhận.
5. Xác nhận **chỉ một** tiến trình nghe 5173 (`0.0.0.0`), và `localhost`, `127.0.0.1`, LAN IP cùng trả về cùng một instance (thử mã tạo ở `localhost` → poll ở LAN IP phải `no-data-yet`, không phải `code-not-found`).

### F. Kiểm chứng đầu-cuối (không cần điện thoại thật)
1. `curl` (hoặc tương đương): `/scan/` 200; `/data/beacon-map.local.json` và `/data/beacons.local.json` **403** từ LAN IP; 200 từ loopback.
2. Dùng trình duyệt trong app: mở `http://localhost:5173/scan/`, bấm "Kết nối cầu nối BLE" (kết nối WebSocket `ws://127.0.0.1:8765`) → đọc mã 6 số hiển thị; chờ tối đa ~60 s cho đến khi trang hiện phòng hiện tại (F1_R001 hoặc phòng đã chọn) và `POST /api/loc/push` thành công.
3. Poll từ **LAN IP** `GET /api/loc/poll?code=<mã>` → `found:true`, `roomId` hợp lệ trong `rooms.json`.
4. Giả lập điện thoại: viewport mobile, mở `http://172.16.29.100:5173/`, vào panel "Vị trí của bạn" → "Cầu nối máy quét BLE (demo)", nhập mã → "Kết nối"; xác nhận hiện "Vị trí từ máy quét (demo): <tên phòng>", không lỗi console. Khôi phục viewport desktop khi xong.
5. Không chụp màn hình/ghi log chứa UUID đầy đủ.
6. **Không tuyên bố** đã kiểm Web Bluetooth "Bắt đầu quét" hay điện thoại thật nếu không làm – ghi rõ "Cần chủ dự án xác nhận" (§8).

### G. Kiểm thử tự động
- `npm test` (≥ 174 PASS + test mới, 0 FAIL), `npm run validate` (0 lỗi; cảnh báo cũ giữ nguyên), `npm run build` (vì có sửa mã), `node --check` cho file JS đã đổi/mới (script inline trong `scan/index.html` được build kiểm). So sánh với baseline đã ghi ở `PROJECT_STATUS.md`.

### H. Ghi nhận (chỉ sau verifier ĐẠT + reviewer không còn "Chặn")
- `HUONG_DAN.md` mục 12.C: thêm vài dòng ngắn – chạy **một** server `npm run dev:lan`, mở laptop bằng `localhost:5173`, bật cờ Chrome cho "Bắt đầu quét", thời gian chờ 15–30 s do tốc độ gói thấp. Không sửa nội dung cũ ngoài phần cần.
- `PROJECT_STATUS.md` + `HANDOVER.md`: thêm checkpoint mới ở đầu (sao lưu `.bak-2026-11-25-N` trước), chỉ ghi phần đã kiểm chứng; mục chưa kiểm (Web Bluetooth, điện thoại thật) ghi "Cần xác nhận".

## 7. PHẢI GIỮ NGUYÊN

- Hành vi cầu nối: key `<uuid-lowercase>-<major>-<minor>`, ngưỡng RSSI −80, cửa sổ 5 mẫu, trễ 3 mẫu, push mỗi 2 s, WebSocket `127.0.0.1:8765`; `POST /api/loc/push` chỉ từ loopback; relay chỉ trong RAM.
- Điện thoại: `BridgeSource` poll 2 s, mất > 15 s coi như mất tín hiệu và quay về chỉ dẫn theo mốc (an toàn dẫn đường).
- Dữ liệu: `data/rooms.json`, `data/beacons.local.json`, `data/beacon-map.json` (placeholder) nguyên vẹn; `.local.json` vẫn bị chặn 403 với địa chỉ ngoài loopback.
- Kiến trúc/hệ tọa độ/quy ước ID `F<tầng>_R<số>`; cấu hình beacon trong RAM không bị chạm.
- Số test PASS không giảm; không tắt/làm yếu test hay `validate`.

## 8. DoD (đo được)

| # | Tiêu chí | Lệnh / cách kiểm | Kết quả mong đợi |
|---|---|---|---|
| 1 | Beacon vẫn KHỚP | `diagnose_beacons.py --duration 12` (`PYTHONUTF8=1 PYTHONIOENCODING=utf-8`) | F1_B01 KHỚP, không LỆCH/THIẾU |
| 2 | Chỉ một server giữ 5173 | `Get-NetTCPConnection -LocalPort 5173` | 1 tiến trình node, `0.0.0.0`; bridge 8765 vẫn chạy |
| 3 | Relay dùng chung giữa `localhost` và LAN | tạo mã ở `localhost`, poll ở LAN IP | `no-data-yet` (không phải `code-not-found`) |
| 4 | `scan/index.html` dùng bản đồ local | đọc file + test mới | import `load_beacon_map.js`, không fetch cứng placeholder; `grep` UUID đầy đủ = 0 kết quả trong file tracked |
| 5 | roomId hợp lệ | đối chiếu `data/rooms.json` | roomId trong `beacon-map.local.json` tồn tại trong `rooms.json` |
| 6 | Laptop hiện phòng và push | trình duyệt trong app, "Kết nối cầu nối BLE" | mã 6 số; trong ≤ ~60 s có phòng; poll LAN `found:true` |
| 7 | Điện thoại (giả lập viewport mobile) nhận vị trí | nhập mã ở "Cầu nối máy quét BLE (demo)" | "Vị trí từ máy quét (demo): <tên phòng>", console không lỗi |
| 8 | Không lộ UUID | `curl` từ LAN IP | `/data/beacon-map.local.json` và `/data/beacons.local.json` 403 |
| 9 | Kiểm thử tự động | `npm test`; `npm run validate`; `npm run build`; `node --check` | test ≥ 174 + mới, 0 FAIL; validate 0 lỗi; build thành công |
| 10 | Phạm vi sạch | `git status` / `git diff --stat` | chỉ: `scan/index.html`, `tests/scan_beacon_map.test.mjs` (mới), `HUONG_DAN.md`, `PROJECT_STATUS.md`, `HANDOVER.md`, file prompt/báo cáo mới; không có `package.json`, `vite.config.js`, `data/*.json` tracked bị đổi |

## 9. GIẢ ĐỊNH và điểm "Cần xác nhận"

- Giả định `F1_R001` là roomId demo hợp lệ (theo quy ước placeholder major 1/minor 1 → `F1_R001`) – **chủ dự án quyết** (§12 câu 1).
- **Cần xác nhận (chủ dự án, việc tay):** (1) bật `chrome://flags/#enable-experimental-web-platform-features` và khởi động lại Chrome để "Bắt đầu quét" hoạt động; chọn thiết bị/cấp quyền Bluetooth ở hộp thoại trình duyệt; (2) điện thoại cùng Wi-Fi với laptop (SSID `WFHTABC`) và mở đúng link `Network:` do `dev:lan` in ra; (3) beacon vẫn cắm nguồn, ở gần laptop. Đội không tự kiểm được ba mục này.
- **Cần xác nhận:** nếu Chrome vẫn "Quét thất bại" sau khi bật cờ thì nguyên nhân nằm ở Web Bluetooth/driver (ngoài phạm vi sửa mã lần này) – ghi vào "Câu hỏi mở" trong `HANDOVER.md`, **không** sửa `RealSource`.
- **Cần xác nhận:** điện thoại thật có vào được `172.16.29.100:5173` (tường lửa profile Public đã có rule cho `node.exe`; chưa thử từ thiết bị thật; đổi tường lửa là ngoài phạm vi).
- **Cần xác nhận:** laptop có thể cần 15–30 s mới hiện phòng do tốc độ gói BLE thấp trên Windows (~0,2 gói/s).
- Mã ghép cặp nằm trong RAM: khởi động lại Vite làm mất mã – cần sinh mã mới.

## 10. PHÂN LOẠI

- **SỬA-MÃ** (`scan/index.html`, test mới) + **SỬA-DỮ-LIỆU** (`data/beacon-map.local.json`, gitignored) + **vận hành** (dừng 2 Vite, mở 1 `dev:lan`) + **TÀI-LIỆU**.
- Rủi ro: **Vừa** (có dừng tiến trình đang chạy của chủ dự án, gồm cửa sổ `dev:lan` cũ; có sửa mã, nhưng nhỏ, có sao lưu, có test).
- Dependency: **không**. Commit/push: **không**. Migration: **không**. Đổi schema/bảo mật: **không** (giữ nguyên chặn 403 và loopback-only push).

## 11. THÔNG BÁO CUỐI (executor trả về theo mẫu)

```
Kết quả: Hoàn thành / Một phần / Chưa
Thay đổi: <file/thành phần>
Kiểm chứng: <lệnh đã chạy + kết quả thật; UUID che>
Còn lại: <lỗi, giới hạn, việc tay của chủ dự án, câu hỏi mở>
Tiếp theo: <bước kế; việc mang về Claude Chat>
```

Kèm: link `Network:` do `dev:lan` in ra, mã ghép cặp mẫu đã dùng khi kiểm (mã chỉ sống trong RAM), và danh sách PID đã dừng / còn chạy.

## 12. CẦN NGƯỜI DÙNG QUYẾT (tối đa 3)

1. roomId dùng cho beacon F1_B01 trong demo: **`F1_R001`** (đề xuất, theo quy ước placeholder) hay phòng khác (ghi mã `F1_R…`)?
2. Đồng ý **dừng cả hai Vite** (kể cả cửa sổ `dev:lan` cũ của bạn) và để đội mở **một** `npm run dev:lan` duy nhất, không đổi cổng? (Nếu không, relay vẫn tách đôi và điện thoại sẽ báo "code-not-found".)
3. Bạn sẽ tự làm tay: bật cờ Chrome `#enable-experimental-web-platform-features` + khởi động lại Chrome, cấp quyền Bluetooth, và cho điện thoại vào cùng Wi-Fi?
