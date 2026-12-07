// Hàm thuần cho chế độ "Xoay theo hướng" (bản đồ heading-up). Không đụng DOM, kiểm thử được trong Node.
//
// Quy ước góc:
// - heading: độ 0–360 tính từ Bắc thật, theo chiều kim đồng hồ (90 = Đông).
// - Bản đồ: trục x hướng Đông, trục z hướng Nam; "bắc bản đồ" là hướng −z.
//   Góc bản đồ (azimuth, radian) đo từ −z theo chiều kim đồng hồ nhìn từ trên xuống,
//   giống `mapBearing` trong src/positioning/pdr.js: atan2(dx, −dz).
// - northAngleDeg: hướng la bàn (độ, từ Bắc thật, theo chiều kim đồng hồ) của trục −z bản đồ.
//   0 nghĩa là −z trùng Bắc thật. Giá trị thật: Cần xác nhận (chủ dự án đo tại tòa nhà).

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

export function normalizeDeg(deg) {
  if (!Number.isFinite(deg)) return null;
  const v = deg % 360;
  return v < 0 ? v + 360 : v;
}

// Góc la bàn của cạnh trên màn hình, hoặc null nếu không có hướng tuyệt đối/giá trị không hợp lệ.
// screenAngleDeg: screen.orientation.angle (0 dọc, 90/270 ngang).
export function headingFromEvent(event, screenAngleDeg = 0) {
  if (!event) return null;
  // Máy úp mặt xuống: hướng cạnh trên không còn tin được.
  if (Number.isFinite(event.beta) && Math.abs(event.beta) > 135) return null;
  let base = null;
  const ios = event.webkitCompassHeading;
  if (Number.isFinite(ios) && ios >= 0 && ios <= 360) base = ios;
  else if (event.absolute === true && Number.isFinite(event.alpha)) base = 360 - event.alpha;
  if (base === null) return null;
  const screen = Number.isFinite(screenAngleDeg) ? screenAngleDeg : 0;
  return normalizeDeg(base + screen);
}

// Làm mượt góc theo đường ngắn nhất (359° → 1° đi qua 0°, không quay ngược 358°).
export function smoothAngle(prevDeg, nextDeg, factor = 0.2) {
  const next = normalizeDeg(nextDeg);
  if (next === null) return normalizeDeg(prevDeg);
  const prev = normalizeDeg(prevDeg);
  if (prev === null) return next;
  const k = Number.isFinite(factor) ? Math.min(Math.max(factor, 0), 1) : 0.2;
  const diff = ((next - prev + 540) % 360) - 180;
  return normalizeDeg(prev + diff * k);
}

// Chênh lệch nhỏ nhất giữa hai góc (độ, 0–180).
export function angleDiffDeg(aDeg, bDeg) {
  const d = Math.abs((((aDeg - bDeg) % 360) + 540) % 360 - 180);
  return Number.isFinite(d) ? d : 180;
}

// Góc bản đồ (radian, 0–2π) cần hướng lên phía trên màn hình.
export function mapAzimuthFromHeading(headingDeg, northAngleDeg = 0) {
  const north = Number.isFinite(northAngleDeg) ? northAngleDeg : 0;
  const deg = normalizeDeg(headingDeg - north);
  if (deg === null) return null;
  const rad = deg * RAD;
  return rad >= TAU ? rad - TAU : rad;
}

// Căn hướng bằng mốc: người dùng nhìn về mốc có góc bản đồ mapBearingRad khi la bàn báo headingDeg.
// Trả về northAngleDeg tương ứng (độ, 0–360) để mapAzimuthFromHeading(headingDeg, kết quả) = mapBearingRad.
export function northFromLandmark(headingDeg, mapBearingRad) {
  if (!Number.isFinite(headingDeg) || !Number.isFinite(mapBearingRad)) return null;
  return normalizeDeg(headingDeg - mapBearingRad / RAD);
}

// Góc trên màn hình (độ, 0 = phía trên, theo chiều kim đồng hồ) của hướng từ điểm from tới điểm to.
// from/to là [x, y] theo px; trả null nếu thiếu điểm hoặc hai điểm trùng nhau.
export function screenBearingDeg(from, to) {
  if (!from || !to) return null;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-3) return null;
  return normalizeDeg(Math.atan2(dx, -dy) / RAD);
}

// Góc bản đồ mà camera đang nhìn (radian), suy từ offset = camera − target; null nếu nhìn thẳng đứng.
export function azimuthOfOffset(offset) {
  const r = Math.hypot(offset?.x, offset?.z);
  if (!Number.isFinite(r) || r < 1e-6) return null;
  const az = Math.atan2(-offset.x, offset.z);
  return az < 0 ? az + TAU : az;
}

// Xoay offset camera (camera − target) quanh trục y để camera nhìn theo góc azimuthRad.
// Giữ nguyên khoảng cách ngang, độ cao (y) và do đó khoảng cách 3D và góc nghiêng.
export function cameraOffsetForAzimuth(offset, azimuthRad) {
  const r = Math.hypot(offset.x, offset.z);
  if (!Number.isFinite(azimuthRad) || !Number.isFinite(r) || r < 1e-6) {
    return { x: offset.x, y: offset.y, z: offset.z };
  }
  // Hướng nhìn ngang = (sin az, −cos az); camera đứng phía sau target theo hướng ngược lại.
  return { x: -r * Math.sin(azimuthRad), y: offset.y, z: r * Math.cos(azimuthRad) };
}
