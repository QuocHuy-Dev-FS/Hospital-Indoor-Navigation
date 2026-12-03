# Prompt chuẩn – Demo di chuyển mượt (chấm "Bạn ở đây" đi từ từ từ điểm xuất phát tới đích)

> Ngày lập: 2026-11-25 · Lập bởi: prompt-architect (đội `/doi`) · Trạng thái: **CHỜ CỔNG DUYỆT** – chưa thực thi.
> Chỉ thực thi khi chủ dự án gõ đúng: **HÃY THỰC THI PROMPT NÀY**.
> File này không chứa UUID, khóa hay secret.

## Bối cảnh (đã đọc mã ngày 2026-11-25, chưa chạy thử trên thiết bị)

| # | Dữ kiện | Vị trí |
|---|---|---|
| 1 | Luồng điện thoại "Khám phá bản đồ 3D" (S0→S3, `body.mobile-flow`, ≤700 px, không `?kiosk`/`?force2d`/`?model=glb`) ẩn tuyến/marker 3D, vẽ tuyến SVG + chấm `#mf-here` bằng `_mfOverlayUpdate()` sau mỗi lần render. | `src/main.js` ~2339–2392 |
| 2 | Ở S3, với vị trí do người dùng chọn (`cur.isUserChosen`) chấm đặt **đúng tại node** `currentRoute.nodes[_mfPathIdx]`; `_mfPathIdx` chỉ nhảy khi bấm **"Đã tới mốc này"** (`#mf-next` → `_mfNextLandmark`) hoặc khi nhà cung cấp vị trí báo phòng mới. → chấm nhảy từ mốc này sang mốc khác. | `src/main.js` ~2367–2374, 2412, 2446–2455, 1843; `index.html` ~302–318 |
| 3 | `?mock=1` phát lại tuyến bằng `setInterval` 3000 ms, mỗi lần báo một phòng (nguồn `mock`) → chấm dịch chuyển từng phòng. | `_startMockPlayback` `src/main.js` ~1635–1655; gọi ở `_mfEnterNav` ~2434 |
| 4 | Vị trí thật (BLE/cầu nối) tới theo từng phòng rời rạc – **là dữ liệu thật, không thuộc phạm vi mặc định**. | `src/positioning/position_provider.js` |
| 5 | Render theo nhu cầu: `quality.shouldRender()`/`requestRender()` trong `animate()` (~437–465). Sự kiện `end` của `controls` gọi `quality.setAnimating(false)` (~184) nên **không dùng `setAnimating` để giữ hoạt ảnh** – phải gọi `requestRender()` mỗi khung khi chấm đang đi. | `src/main.js`, `src/quality/QualityManager.js` |
| 6 | Đã có sẵn: `_mfSetPathIdx` (chỉ tiến, cập nhật `currentStepIdx` + đọc bước), `_mfRenderNav` (khoảng cách còn lại, "Bạn đã đến nơi"), `_mfFlyTo` (tự `setActiveFloor`, tức thời khi `prefers-reduced-motion`), `remainingDistance`/`summarizeRoute` (`src/nav/route_summary.js`). Baseline test: `npm test` 174/174. | — |
| 7 | Phase hiện tại: "Chuẩn bị → chờ Phase 0". Việc này là hoàn thiện demo/UX (cùng loại các checkpoint `CP-DEMO-*`), không chuyển phase. | `ROADMAP.md`, `PROJECT_STATUS.md` |

## 1. MỤC TIÊU

Ở S3 của luồng điện thoại, khi vị trí là vị trí demo (người dùng chọn điểm xuất phát, hoặc `?mock=1`), chấm "Bạn ở đây" **tự đi mượt, liên tục** dọc tuyến từ điểm xuất phát tới điểm đến theo tốc độ cố định (kể cả chuyển tầng), thay cho kiểu bấm "Đã tới mốc này" hoặc dịch chuyển từng phòng. Bước chỉ dẫn, phần tuyến đã đi/còn lại và "Còn khoảng N m" phải chạy theo chấm.

## 2. PHẠM VI

### Được phép đụng
| Việc | File | Ghi chú |
|---|---|---|
| Sao lưu | `src/main.js`, `index.html`, `src/ui/mobile-flow.css`, `package.json`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `HANDOVER.md` → `<file>.bak-2026-11-25-N` | N = số tiếp theo chưa dùng; không ghi đè bản sao lưu cũ (`*.bak-*` đã gitignore). |
| Mô-đun thuần MỚI | `src/nav/route_walk.js` | Không import three/DOM. Đề xuất: `buildWalkTrack(nodes)` (độ dài tích lũy, điểm đổi tầng), `pointAt(track, dist)` → `{x,y,z,floorId,pathIdx,nodeId}`, `stepWalker(state, dtMs, {speedMps, pauseMs})` (dt kẹp ≤100 ms; dừng `pauseMs` tại điểm đổi tầng; cờ `done`), `walkSpeed(total)`. Dùng **cùng thước đo khoảng cách** với `remainingDistance` để số "m" không lệch. |
| Tích hợp | `src/main.js` – **chỉ phần S3 mobile-flow** | Xem §2.B. |
| Giao diện | `index.html` (`#mf-nav-bottom`), `src/ui/mobile-flow.css` | Nút Tạm dừng/Tiếp tục; gỡ/ẩn "Đã tới mốc này" theo câu trả lời §8. |
| Test MỚI | `tests/route_walk.test.mjs` | Theo mẫu `node:test` + `assert/strict` của dự án; không sửa test cũ. |
| Cấu hình | `package.json` – **chỉ** thêm tên file test mới vào chuỗi `scripts.test` | Cổng duyệt này đồng thời là phê duyệt cho đúng thay đổi đó. Không đổi dependency, không đổi lockfile. |
| Tài liệu | `HUONG_DAN.md` (≤ 8 dòng mô tả demo đi tự động), `PROJECT_STATUS.md`, `HANDOVER.md` (checkpoint mới **ở đầu**) | Chỉ **thêm**; ba file này đang có thay đổi chưa commit của chủ dự án → tuyệt đối không xóa/sửa nội dung có sẵn. Chỉ ghi checkpoint sau khi verifier ĐẠT và reviewer không còn "Chặn". |

### 2.B Việc cần làm trong `src/main.js` (theo thứ tự)
1. Trạng thái walker (trong RAM, không ghi đĩa/log, không đẩy vào `positionProvider`): quãng đường đã đi, đang chạy/tạm dừng, thời điểm khung trước. Khởi tạo/reset ở `_mfEnterNav` và `_mfResetStand` (tuyến mới → đi lại từ 0); dừng khi rời S3 (`exitNavMode` / `_mfLeave`).
2. Gọi một hàm `tick(nowMs)` của walker trong `animate()` trước `_mfPreRender()`; khi chấm đang đi gọi `quality.requestRender()` mỗi khung.
3. Mỗi khung: tiến `dist`; khi chấm qua node thứ k gọi `_mfSetPathIdx(k)` (giữ đúng bước chỉ dẫn + đọc bước). Cập nhật `#mf-remaining`/`#mf-nav-sub` tối đa ~4 lần/giây từ quãng đường thực (không gọi `_mfRenderNav()` đầy đủ mỗi khung).
4. `_mfOverlayUpdate`: khi walker đang áp dụng, đặt chấm tại điểm nội suy `pointAt(dist)` thay vì `nodes[_mfPathIdx]`; đoạn "đã đi" gồm cả đoạn dở dang tới vị trí chấm, đoạn "còn lại" bắt đầu từ chấm. Giữ nhãn "Bạn ở đây · Vị trí demo".
5. Camera: khi `_mfFollow` bật, dịch `camera.position` và `controls.target` theo độ dời của chấm (không tạo tween mới mỗi khung); `_mfFlyTo` chỉ dùng lúc bắt đầu, khi đổi tầng và khi bấm "về vị trí". Người dùng kéo bản đồ vẫn tắt follow như hiện nay; walker vẫn đi.
6. Đổi tầng (thang máy/cầu thang): chấm dừng `pauseMs`, `_mfFlyTo(node mới)` (tự `setActiveFloor`), hiện/đọc `_mfTransitionText`, rồi đi tiếp.
7. Tới đích: `_mfSetPathIdx(cuối)` → `_mfRenderNav()` hiện "Bạn đã đến nơi"; nút chuyển thành "Đi lại" (đặt `_mfPathIdx = 0`, `currentStepIdx = 0` như `_mfResetStand`).
8. Điều kiện áp dụng walker = cùng điều kiện hiện có của chấm demo (`!cur || cur.isUserChosen`) **cộng** `?mock=1` ở S3 mobile-flow (khi đó **không** gọi `_startMockPlayback`; walker thay thế). Có vị trí thật (không `isUserChosen`, không `mock`) → walker dừng, nút ẩn, chấm theo vị trí thật như cũ.
9. Gỡ `_mfNextLandmark` và listener `#mf-next` theo §8; xóa mã chết, không để lại hàm không dùng.
10. `prefers-reduced-motion: reduce`: không tự chạy khi vào S3 (chờ bấm Tiếp tục), camera không trượt liên tục (dùng `_mfFlyTo` tức thời); chấm vẫn đi khi đã bấm.

### KHÔNG được đụng
- `src/positioning/**` (đặc biệt `position_provider.js`), `src/scene/**`, `src/utils/tween.js`, `src/ui/mapFlow.js`, `src/quality/**`, `scan/**`, `bench/**`, `tools/**`, `vite.config.js`, `data/**`, lockfile, test hiện có, `docs/prompts/` hiện có.
- Điều hướng desktop (`startNavMode` đường desktop), chế độ `?kiosk`, `?force2d`, `?model=glb`, S0–S2 của luồng điện thoại.
- Không dừng tiến trình của chủ dự án (có thể đang có hai Vite ở cổng 5173); không Burn/Program beacon.
- Không commit/push/deploy; không cài dependency; không đổi phase.

## 3. RÀNG BUỘC (trích CLAUDE.md)

1. Chỉ làm phase hiện tại; không tự chuyển phase (§3.1).
2. Không tự cài dependency (§3.2).
3. Không đưa secret/UUID thật vào code, log, commit, báo cáo (§3.3).
4. Không commit/push/deploy (§3.4).
5. Không ghi đè file có sẵn khi chưa sao lưu; không lệnh phá hủy (§3.5).
6. Không bịa kết quả test/build/chạy thiết bị; chưa biết → "Cần xác nhận" (§3.6, §5).
7. Không vô hiệu hóa/sửa test để "xanh"; không tắt kiểm tra (§3.7).
8. Thay đổi nhỏ nhất đủ giải quyết; bảo toàn kiến trúc hiện có (§3.8).
9. Không lưu dữ liệu vị trí định danh: trạng thái walker chỉ nằm trong RAM (§3.9).
10. Chạy `git status` trước khi sửa; ghi lại `git diff --stat` ban đầu để chứng minh không đụng thay đổi chưa commit của chủ dự án (`HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `scan/index.html`, `docs/prompts/*`, `tests/scan_beacon_map.test.mjs`).

## 4. DoD (đo được)

1. `node --check src/main.js` và `node --check src/nav/route_walk.js` không lỗi.
2. `npm test`: 0 FAIL, số PASS ≥ 174 + số test mới (≥ 8 test mới cho `route_walk`: tổng chiều dài = tổng đoạn; `pointAt(0)` = node đầu, `pointAt(total)` = node cuối; nội suy giữa đoạn; `pathIdx` đơn điệu không giảm; dừng đúng `pauseMs` tại điểm đổi tầng; kẹp dt; tốc độ trong [min,max]; tuyến 1 node/rỗng không lỗi) **cộng** test tĩnh trên `src/main.js`/`index.html` (walker được gọi trong `animate`, có `requestRender`, không còn `_mfNextLandmark`/`mf-next` nếu bỏ nút, có nút Tạm dừng).
3. `npm run build` thành công; `npm run validate` 0 lỗi.
4. `git diff -- package.json` chỉ đổi chuỗi `scripts.test`; `package-lock.json` không đổi; không có dependency mới.
5. `git status`/`git diff --stat` cho thấy chỉ các file được phép thay đổi; bốn file có thay đổi chưa commit của chủ dự án chỉ được **cộng thêm** (HANDOVER/HUONG_DAN/PROJECT_STATUS) hoặc không đổi (`scan/index.html`).
6. Kiểm tra trình duyệt nếu khả thi (ví dụ cổng khác 5173, viewport 390×844, đi tới S3 với điểm xuất phát chọn tay): ghi **số liệu thật** – tọa độ `transform` của `#mf-here` thay đổi liên tục qua ≥ 3 mẫu cách nhau ~1 giây mà không bấm gì; `#mf-remaining` giảm dần; kết thúc hiện "Bạn đã đến nơi"; không lỗi console. Không chạy được → ghi "Cần xác nhận", không khẳng định đã thử.
7. Không khẳng định đã thử trên điện thoại thật; ghi mục "Cần xác nhận trên thiết bị" kèm 4 bước chủ dự án tự kiểm tra (đi một tuyến cùng tầng; một tuyến đổi tầng; Tạm dừng/Tiếp tục; `prefers-reduced-motion`).

## 5. PHẢI GIỮ NGUYÊN

- Hành vi vị trí **thật** (BLE/cầu nối/native): chấm theo phòng báo về như hiện nay; `position_provider` (thứ tự ưu tiên nguồn, `isUserChosen`, `STALE_MS`, `CONFIDENCE_MIN`) không đổi.
- Điều hướng desktop, `?kiosk`, `?force2d`, `?model=glb`, S0–S2; `_mfResetStand` ("Đặt lại vị trí") vẫn tính lại tuyến từ điểm mới tới cùng đích.
- Ngữ nghĩa `_mfPathIdx`/`currentStepIdx` (chỉ tiến), câu chỉ dẫn, đọc bước (`_mfAnnounce`), hàm `remainingDistance` cho nơi gọi khác.
- Thuật toán A*, dữ liệu `data/*.json`, quy ước `F<tầng>_R<số>`, hệ tọa độ mét.
- Toàn bộ 174 test hiện có; không đổi trình tự/độ dài `scripts.test` ngoài việc thêm file mới.

## 6. GIẢ ĐỊNH (chưa xác nhận → "Cần xác nhận")

- A1. Tốc độ demo = kẹp(tổng chiều dài ÷ 30 s, 2…8 m/s); dừng 1,5 s khi đổi tầng. **Cần xác nhận** (§8 câu 2).
- A2. Tự đi ngay khi vào S3 (trừ khi `prefers-reduced-motion`). **Cần xác nhận.**
- A3. Thước đo khoảng cách của `remainingDistance` (2D hay 3D, cách tính đoạn đổi tầng) chưa đọc kỹ – executor đọc `src/nav/route_summary.js` và dùng đúng thước đó. **Cần xác nhận.**
- A4. Cạnh đổi tầng giữa hai node khác `floorId` được coi là một điểm dừng (không nội suy xuyên tầng).
- A5. Vị trí thật từ máy quét BLE **không** được làm mượt trong phạm vi này (chỉ vị trí demo). **Cần xác nhận** (§8 câu 1).
- A6. Chưa chạy thử trên điện thoại thật; mọi kết luận về cảm giác mượt trên thiết bị là **Cần xác nhận**.
- A7. Không có test/tài liệu hiện tại nào tham chiếu `#mf-next`/"Đã tới mốc này" (đã grep `tests/`, `docs/`, `HUONG_DAN.md`, `README.md`: 0 kết quả); executor grep lại toàn repo (trừ `.venv`, `node_modules`) trước khi gỡ.

## 7. PHÂN LOẠI

`SỬA-MÃ` · Mức rủi ro: **Vừa** (đụng vòng `animate()` và luồng S3 trong `src/main.js` 2571 dòng; không đổi dữ liệu, bảo mật, schema) · Cần dependency: **Không** · Cần commit: **Không** · Cần migration/đổi schema/bảo mật: **Không** · Có sửa `package.json`: chỉ chuỗi `scripts.test`.

## 8. CẦN NGƯỜI DÙNG QUYẾT

1. Phạm vi: chỉ vị trí demo ở S3 điện thoại (chọn điểm xuất phát tay hoặc `?mock=1`) – **đề xuất**; hay cả vị trí thật từ máy quét BLE/cầu nối (chấm lướt tới phòng mới thay vì nhảy) và điều hướng desktop?
2. Điều khiển và tốc độ: tự đi ngay khi vào S3 + nút Tạm dừng/Tiếp tục, đi hết tuyến ≈ 30 s (kẹp 2–8 m/s), dừng 1,5 s khi đổi tầng – **đề xuất**; hay số khác / thêm nút tốc độ ×1/×2?
3. Nút "Đã tới mốc này": bỏ hẳn – **đề xuất** – hay giữ làm nút phụ khi chưa có tín hiệu beacon?
