# Báo cáo thực thi: bản đồ xoay theo hướng điện thoại (chế độ la bàn)

- Ngày: 2026-12-04. Nhánh: `chore/buoc-0-bao-toan` (HEAD `c658f8d`). **Chưa commit.**
- Prompt: `docs/prompts/2026-12-04-ban-do-xoay-theo-la-ban.md`. Người dùng duyệt bằng "HÃY THỰC THI PROMPT NÀY"; Q1–Q3 theo mặc định:
  - Q1: dùng `northAngleDeg`, thêm thao tác giữ lâu nút để căn hướng (độ lệch chỉ giữ trong RAM);
  - Q2: cho xoay cả khi đang dẫn đường, camera vẫn bám vị trí;
  - Q3: chờ bản deploy Vercel (HTTPS) rồi mới thử trên máy thật.
- Quy trình:
  - hin-executor thực thi;
  - hin-verifier ĐẠT ngay vòng 1 (DoD 1, 2, 3, 6, kèm đọc lại logic);
  - đội trưởng tự kiểm DoD 4 và 5 trên preview, rồi tự rà diff: không có mục Chặn.

## 1. Kết quả

**Hoàn thành DoD 1–6.** DoD 7 là mục ghi nhận: chưa thử trên điện thoại thật. Phase giữ nguyên: Chuẩn bị → chờ Phase 0.

## 2. Thay đổi (5 file sửa, +164/−5; 2 file mới)

| File | Nội dung |
|---|---|
| `src/ui/compass_view.js` (mới) | Các hàm thuần: `headingFromEvent`, `smoothAngle`, `mapAzimuthFromHeading`, `cameraOffsetForAzimuth`. Hàm phụ: `normalizeDeg`, `angleDiffDeg`, `northFromLandmark`, `azimuthOfOffset`. |
| `tests/compass_view.test.mjs` (mới) | 14 test, gồm 1 test tĩnh kiểm `#mf-compass` nằm trong `#mf-fabs`, đặt sau `#mf-reorient`, có `aria-pressed` và `aria-label`. |
| `index.html` | Nút `#mf-compass` (biểu tượng la bàn SVG), đặt sau "Định lại hướng". |
| `src/ui/mobile-flow.css` | 2 dòng cho trạng thái bật `aria-pressed="true"`: nền `--mf-primary`, icon `--mf-on-primary`. |
| `src/main.js` | Trạng thái `_compass` và 4 hằng `COMPASS_*`; gọi `_compassTick` trong `animate`, trước `controls.update()`; các hàm `_compass*`; bộ chọn mốc thêm chế độ `'compass-heading'`; thêm 1 listener `pointermove` để tắt chế độ khi kéo. |
| `package.json` | Chỉ thêm `tests/compass_view.test.mjs` vào cuối `scripts.test`. |
| `README.md` | 1 dòng trong mục "Dùng trên iPhone (Safari)". |

Các file đã có đều được sao lưu `.bak-2026-12-04[-n]` trước khi sửa (gitignore). Không đụng PDR, BLE, `data/`, `package-lock.json`.

## 3. Kiểm chứng (lệnh thật)

| DoD | Kết quả | Bằng chứng |
|---|---|---|
| 1 | ĐẠT | `npm test`: 236/236 (222 + 14). `git diff --stat tests/` rỗng, nghĩa là không test cũ nào bị sửa. Executor và verifier đều tự chạy. |
| 2 | ĐẠT | `npm run build` đạt (còn cảnh báo cũ: chunk lớn hơn 500 kB). `npm run validate`: 0 lỗi, 1 cảnh báo cũ (27 node). |
| 3 | ĐẠT | `node --check` đạt cho `compass_view.js`, `main.js` và `compass_view.test.mjs`. |
| 4 | ĐẠT (giả lập) | Xem chi tiết bên dưới. |
| 5 | ĐẠT | Gán `isSecureContext=false` rồi bấm nút: hiện toast "Xoay theo hướng cần mở bản đồ qua HTTPS.", `aria-pressed` vẫn là `false`. |
| 6 | ĐẠT | `git diff --stat` chỉ gồm 5 file ở mục 3 của prompt, cộng 2 file mới. `package-lock.json`, `data/` và `src/positioning/` không đổi. Không có UUID, MAC hay token. |
| 7 | Ghi nhận | **Chưa thử trên điện thoại thật.** Cần HTTPS (bản deploy Vercel). |

Chi tiết DoD 4: preview tại `http://localhost:5173/`, viewport 390×844.
- **Cách giả lập:**
  - Phát liên tục `DeviceOrientationEvent('deviceorientationabsolute', {alpha, absolute:true})`.
  - Đo camera và target bằng cách bọc tạm `OrbitControls.prototype.update` trong trang. Không sửa mã.
- **Quyền cảm biến:**
  - Trình duyệt trong app có `DeviceOrientationEvent.requestPermission` và **từ chối**, kể cả khi bấm chuột thật. Nhánh "bị từ chối" vì thế đã chạy đúng: hiện toast "Chưa được cấp quyền hướng…" và không bật chế độ.
  - Để kiểm phần xoay, tôi gán `requestPermission` trả `'granted'`, tức giả lập trường hợp người dùng đã cấp quyền.
- **Kết quả:**
  - Bấm nút: `aria-pressed="true"`.
  - Heading 0°: offset camera nằm ở góc 180°, tức camera ở phía Nam của target và nhìn về Bắc. Heading 90°: offset −90,14°, camera nhìn về Đông. Camera đã xoay ≈ 90°.
  - Khoảng cách camera–target là 121,3073 ở cả hai lần đo, sai lệch 0%. Độ cao không đổi.
  - Kéo bản đồ (chuột kéo khoảng 120 px): `aria-pressed="false"`. Sau đó đổi heading thì camera không xoay theo la bàn nữa.
  - Bấm lại nút: chế độ tắt. Phát heading 270° sau đó thì camera không đổi, nghĩa là listener đã được gỡ.
  - Ngừng phát mẫu: sau 3 s hiện toast "Thiết bị không cung cấp hướng la bàn." và chế độ tự tắt.
  - Console không có lỗi.
- **Lưu ý đo:** khi pane trình duyệt bị ẩn, khung hình bị bóp xuống còn khoảng 1–2 fps, nên góc hội tụ chậm. Số đo cuối được lấy sau khi đã chờ đủ để góc hội tụ.

## 4. Rà diff (đội trưởng)

Không có mục Chặn. Ghi chú:
- Tắt chế độ khi kéo quá 6 px hoặc chụm hai ngón (`pointerStart.moved`), **khác câu chữ prompt** (`controls 'start'`). Lý do: `start` phát ngay khi chạm, nên chạm chọn phòng cũng tắt la bàn. Cuộn chuột để zoom thì không tắt.
- `headingFromEvent` chỉ trả `null` khi máy úp mặt xuống (|beta| > 135°), **khác câu chữ prompt** ("nằm ngửa quá phẳng"). Cầm máy phẳng là tư thế xem bản đồ chính, và heading ở tư thế này chính xác nhất.
- Quy ước `northAngleDeg`: là hướng la bàn của trục −z bản đồ; góc bản đồ = heading − northAngleDeg. Đã ghi trong đầu `compass_view.js`, nhưng `docs/DATA_MODEL.md` chưa định nghĩa.
- Nit: tham số `nowMs` của `_compassTick` không dùng tới.

## 5. Còn lại / giới hạn

- Chưa thử trên iPhone hay Android thật. Cần xác nhận:
  - `webkitCompassHeading` trên iOS đã tự bù màn hình ngang hay chưa (mã đang cộng thêm `screen.orientation.angle`);
  - độ ổn định khi cầm máy gần dựng đứng.
- `northAngleDeg` trong `data/coordinate_system.json` vẫn là 0 (Cần xác nhận). Trong lúc chờ đo, giữ lâu nút để căn hướng bằng một mốc.
- Căn hướng bằng mốc chưa được kiểm trên preview, mới chỉ có test đơn vị cho `northFromLandmark`.
- Chưa commit, chưa deploy.

## 6. Tiếp theo

- 2 chỗ lệch câu chữ ở mục 4: chủ dự án **đã chấp nhận** (2026-12-04). Còn chờ xác nhận quy ước `northAngleDeg`.
- Commit, deploy Vercel, rồi thử trên máy thật: bật nút, xoay người, giữ lâu nút để căn hướng theo một mốc.
- Đo hướng Bắc thật của tòa nhà để điền `northAngleDeg`.
