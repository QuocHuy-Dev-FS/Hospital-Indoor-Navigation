# Demo: chấm "Bạn ở đây" tự đi mượt dọc tuyến ở S3 (mobile-flow)

2026-11-25 15:25 · Nhánh `main` · Phân loại SỬA-MÃ, rủi ro Vừa (không dependency, không commit, không migration, không đổi schema/bảo mật). Phase dự án không đổi (Chuẩn bị → chờ Phase 0).

## 1. Yêu cầu gốc

> "tôi muốn kiểu di chuyển trên bản đồ lúc demo là dạng di chuyển từ từ từ điểm xuất phát đến điểm đến chứ không phải dạng chọn móc tới hoặc dịch chuyển giống hiện tại nữa"

Nguyên nhân gốc của kiểu "nhảy": nút "Đã tới mốc này" (`_mfNextLandmark`) đẩy `_mfPathIdx` từ node này sang node khác; mock playback báo một phòng mỗi 3 giây.

## 2. Prompt chuẩn

Đã duyệt: [docs/prompts/2026-11-25-demo-di-chuyen-muot.md](../prompts/2026-11-25-demo-di-chuyen-muot.md). Cổng duyệt đã qua (người dùng gõ đúng "HÃY THỰC THI PROMPT NÀY"). Người dùng không trả lời riêng ba câu hỏi nên áp dụng đề xuất mặc định. **Cần xác nhận chính thức** từ chủ dự án.

1. Phạm vi: chỉ vị trí demo ở mobile S3 (chọn tay hoặc `?mock=1`). Vị trí thật BLE/bridge, desktop, kiosk/force2d/glb và S0–S2 giữ nguyên.
2. Tự đi khi vào S3 (trừ `prefers-reduced-motion`), có nút Tạm dừng/Tiếp tục. Tốc độ = kẹp(tổng/30 s, 2–8 m/s). Dừng 1,5 s khi đổi tầng.
3. Bỏ nút "Đã tới mốc này".

Cũng được duyệt: sửa riêng `scripts.test` trong `package.json`.

## 3. Phân tích (tóm tắt)

- Mobile-flow ẩn tuyến/marker 3D; chấm `#mf-here` và đường SVG `#mf-route-svg` được `_mfOverlayUpdate()` vẽ lại sau mỗi lần render bằng phép chiếu tọa độ node.
- Render theo yêu cầu (`quality.shouldRender()`/`requestRender()`/`setAnimating()`), nên walker phải gọi `requestRender()` mỗi khung khi đang chạy. Lỗi thiết kế bắt được ở phân tích: prompt ban đầu đặt tick trước `_mfPreRender()`, nhưng hàm này nằm sau cổng render. Đã chuyển tick lên trước `quality.shouldRender()` trong `animate()`.
- Thước đo: Euclid 3D (gồm chênh y ở đoạn đổi tầng), tổng chiều dài khớp `summarizeRoute(nodes, []).distanceM`.
- Vị trí: beacon (native/ble/bridge/mock) thắng vị trí người dùng chọn (`isUserChosen`). Walker chỉ ĐỌC `positionProvider.current()`, áp dụng khi `!cur || cur.isUserChosen`; không ghi, lưu hay log vị trí. Trạng thái chỉ nằm trong RAM.
- Camera: `moveCamera` dùng tween 280 ms. Khi không có tween, walker dịch `camera.position` và `controls.target` cùng một vector.

## 4. Nguồn nghiên cứu (URL)

Không có. Không cần tra cứu bên ngoài.

## 5. File đã đổi

Tính năng này (`git diff --stat` ba file sửa: 153 thêm, 26 xóa):

| File | Thay đổi |
|---|---|
| `src/main.js` | Import `route_walk.js`. `animate()` gọi `_mfWalkTick` TRƯỚC `controls.update()` và TRƯỚC `quality.shouldRender()`. Thêm `_mfShift`, `_mfWalkInit`, `_mfWalkApplies`, `_mfWalkPoint`, `_mfDistTo`, `_mfWalkTick`, `_mfWalkToggle`, `_mfWalkRenderButton`, `_mfNavSub`, `_mfRemainingText`, `_mfWalkRefreshText`. `_mfOverlayUpdate` và `_mfFlyToCurrent` dùng điểm walker. `_mfEnterNav` bỏ `_startMockPlayback` (desktop `findRoute` vẫn dùng) và gọi `_mfWalkInit`. `_mfResetStand` gọi `_mfWalkInit`. `exitNavMode` đặt `_mfWalk = null`. Bỏ `_mfNextLandmark` và listener `mf-next`. |
| `index.html` | Bỏ `#mf-next`; thêm `#mf-walk` (nút "Tạm dừng") là nút đầu của `.mf-nav-actions`. |
| `package.json` | Chỉ `scripts.test` (thêm `tests/route_walk.test.mjs`). Lockfile không đổi. |
| `src/nav/route_walk.js` (MỚI) | Module thuần, không DOM/timer: `buildWalkTrack`, `walkSpeed`, `createWalkState`, `stepWalk`, `syncWalkState`, `pointAt`. |
| `tests/route_walk.test.mjs` (MỚI) | 23 test: 14 test hàm thuần (gồm tuyến thật F1→F3 khớp `summarizeRoute`) và 9 test tĩnh. |

Sao lưu (gitignore `*.bak-*`): `src/main.js.bak-2026-11-25-1`, `index.html.bak-2026-11-25-1`, `package.json.bak-2026-11-25-1`, `src/ui/mobile-flow.css.bak-2026-11-25-1`. Không đổi `src/ui/mobile-flow.css` (chỉ có bản sao lưu), `vite.config.js`, `data/`, `positionProvider`.

File có sẵn thay đổi của chủ dự án, không do tính năng này và không bị đụng: `HANDOVER.md`, `HUONG_DAN.md`, `PROJECT_STATUS.md`, `scan/index.html`, ba file `docs/prompts/*` (còn lại), `tests/scan_beacon_map.test.mjs`.

Cơ chế chính: `dt` kẹp 100 ms. Dừng 1,5 s tại node trước đoạn đổi tầng rồi nhảy sang tầng mới (không nội suy xuyên tầng). `_mfPathIdx` chỉ tiến. Khi `prefers-reduced-motion`, walker không tự chạy và camera bay theo mốc.

## 6. Kết quả kiểm thử thực tế

### 6a. Verifier chạy (hin-verifier, lượt đầu và vòng 2/3 sau sửa CRLF)

| Lệnh / kiểm tra | Kết quả thật |
|---|---|
| `npm test` | 197/197 pass, 0 fail, 0 skipped (baseline trước tính năng 174; thêm 23) |
| `node --check` (route_walk.test.mjs, route_walk.js, main.js) | OK, mã thoát 0 |
| `npm run build` | OK (2,54 s). Cảnh báo chunk `main-*.js` 825 kB > 500 kB là cảnh báo chung của Vite. `dist/` bị gitignore |
| `npm run validate` | 0 lỗi, 1 cảnh báo ("27 nút không thể đến từ F1_N019"). Cảnh báo nằm ở dữ liệu đồ thị; diff không đụng `data/` |
| Chứng minh chịu CRLF | Bản sao trong scratchpad, 3 file nguồn đổi sang CRLF: `node --test tests/route_walk.test.mjs` 23/23 pass. Bản test không có `.replace(/\r\n/g, '\n')`: 16/23 pass, 7 fail (7 test tĩnh). Bản sửa có tác dụng |
| Quét UUID/secret trong file đổi/mới | Không thấy UUID, khóa, mật khẩu, token. Walker không dùng `localStorage`, `console.`, `fetch(` (có test chặn) |
| `git status` | Chỉ các file tính năng thay đổi; file có sẵn của chủ dự án giữ nguyên |

Vòng sửa: lượt verifier đầu ĐẠT nhưng nêu "Nên sửa" `tests/route_walk.test.mjs:258-268` (`fnBody` tìm `'\n}\n'`, đỏ khi `src/main.js` là CRLF). Vòng 1/3: hin-executor thêm `.replace(/\r\n/g, '\n')` ở ba dòng đọc `SRC`, `HTML`, `WALK_SRC` kèm một chú thích; không bỏ hay làm yếu assertion nào. Vòng 2/3: verifier chạy lại độc lập, **ĐẠT**.

### 6b. Đội trưởng chạy trong trình duyệt tích hợp

Viewport 390×844, `?mock=1`, server dev `localhost:5173` có sẵn của chủ dự án (chỉ dùng đọc, không đổi cấu hình).

- Chấm đi mượt dọc tuyến; số mét còn lại giảm dần 74 → 73 → 46 → 44 → 40 → 37 → … → 2.
- Dừng khoảng 1,5 s ở cầu thang rồi sang tầng mới.
- Tới nơi hiện "Bạn đã đến nơi" và nút "Đi lại".
- Tạm dừng/Tiếp tục chạy đúng. Console không có lỗi. Bố cục nút `#mf-walk` (hàng nút phụ toàn chiều rộng) ổn.

**Lưu ý trung thực:** pane trình duyệt đang ẩn nên `requestAnimationFrame` cho 0 khung. Để lấy mẫu, đội trưởng tạm cài shim `requestAnimationFrame` dựa trên `setTimeout` bằng `javascript_tool`, rồi tải lại trang để gỡ shim. Đây là giới hạn môi trường, không phải lỗi mã. Kết quả 6b vì vậy không thay cho thử trên thiết bị thật.

### 6c. Reviewer (chỉ đọc)

**SẠCH về "Chặn"**: không có mục "Chặn". Không dependency mới, không secret/UUID, không lưu hay log vị trí, không đụng `positionProvider`/`data/`/Burn/Program. Mục "Nên sửa" duy nhất (CRLF) đã sửa và được verifier xác nhận. Ghi chú để ở mục 7.

## 7. Vấn đề còn lại

- **Chưa kiểm:** điện thoại thật (cảm ứng, hiệu năng, pin); `prefers-reduced-motion` trong trình duyệt; bám camera trên thiết bị thật; hành vi khi vị trí thật chen ngang lúc đang đi (chỉ kiểm bằng test tĩnh và đọc mã, không chạy với beacon thật).
- Camera có thể lệch ≈ tốc độ × 0,28 s sau tween bay (`src/main.js` ~2525); chỉ thẩm mỹ.
- Vị trí thật độ tin cậy thấp không còn cách bấm tay qua mốc vì đã bỏ nút "Đã tới mốc này" (chủ ý của phạm vi).
- Cạnh đổi tầng dài 0 sẽ làm `pointAt` mơ hồ; dữ liệu hiện tại không có (mọi cạnh đổi tầng dài 3,6 m).
- Walker cũng áp dụng khi chưa có vị trí (`!cur`). Khi `prefers-reduced-motion`, nút bắt đầu ở "Tiếp tục".
- `tests/scan_beacon_map.test.mjs` vẫn chưa nằm trong `npm test` (việc có sẵn, ngoài phạm vi).
- Chưa commit, chưa push (theo quy tắc dự án).

## 8. Bước tiếp theo

Tự kiểm trên thiết bị (chủ dự án):

1. Chạy `npm run dev:lan`, mở link "Network:" trên điện thoại, thu hẹp ≤700 px, thêm `?mock=1` hoặc chọn điểm xuất phát thủ công.
2. Chọn phòng đích → "Bắt đầu dẫn đường": chấm phải trượt dần, số mét còn lại giảm liên tục.
3. Bấm Tạm dừng/Tiếp tục. Với tuyến đa tầng, chấm dừng khoảng 1,5 s ở cầu thang rồi sang tầng mới.
4. Tới nơi: "Bạn đã đến nơi" → "Đi lại" chạy lại từ đầu.

Việc mang về Claude Chat:

- Xác nhận chính thức ba đề xuất phạm vi (hiện dùng đề xuất mặc định).
- Vị trí thật độ tin cậy thấp có cần nút bấm tay qua mốc không.
- Có đưa `tests/scan_beacon_map.test.mjs` vào `npm test` không.
