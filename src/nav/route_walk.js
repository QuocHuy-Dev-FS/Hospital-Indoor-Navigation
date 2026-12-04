/**
 * route_walk.js — Mô phỏng "đi bộ" dọc tuyến cho vị trí demo (thuần, không DOM, không three, không timer).
 * Dùng cùng thước đo với route_summary.js: khoảng cách Euclid 3D giữa các node liên tiếp,
 * kể cả đoạn đổi tầng, nên tổng chiều dài khớp summarizeRoute().distanceM.
 * Trạng thái chỉ nằm trong bộ nhớ của nơi gọi; module này không lưu, không ghi log.
 */

function dist3(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

/**
 * track = { pts, cum, total, breaks }
 *  - pts:    [{x,y,z,floorId,id}] theo thứ tự tuyến
 *  - cum:    độ dài tích lũy tới từng node (cum[0] = 0)
 *  - total:  tổng chiều dài
 *  - breaks: chỉ số i mà cạnh i -> i+1 đổi tầng (không nội suy xuyên tầng)
 */
export function buildWalkTrack(nodes) {
  const pts = (nodes ?? []).map((n) => ({
    x: n?.x ?? 0, y: n?.y ?? 0, z: n?.z ?? 0, floorId: n?.floorId, id: n?.id,
  }));
  const cum = [];
  const breaks = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) {
      total += dist3(pts[i - 1], pts[i]);
      if (pts[i - 1].floorId !== pts[i].floorId) breaks.push(i - 1);
    }
    cum.push(total);
  }
  return { pts, cum, total, breaks };
}

/** Tốc độ (m/s) để đi hết tuyến trong ~targetSec, kẹp trong [min, max]. */
export function walkSpeed(total, { targetSec = 30, min = 2, max = 8 } = {}) {
  const v = Number.isFinite(total) && total > 0 && targetSec > 0 ? total / targetSec : min;
  return Math.min(Math.max(v, min), max);
}

/** Trạng thái ban đầu: dist = quãng đã đi; brk = chỉ số trong track.breaks của lần đổi tầng kế tiếp. */
export function createWalkState() {
  return { dist: 0, brk: 0, pausing: false, pauseLeftMs: 0, done: false, crossed: false };
}

/**
 * Tiến trạng thái thêm dtMs (kẹp 0..maxDtMs). Trả về trạng thái MỚI (không sửa state cũ).
 * Tới node trước một đoạn đổi tầng thì đứng yên pauseMs, rồi nhảy tới node tầng mới
 * (crossed = true đúng ở lần gọi vượt đoạn đó). Tới node cuối thì done = true.
 */
export function stepWalk(track, state, dtMs, { speedMps, pauseMs = 1500, maxDtMs = 100 } = {}) {
  const s = { ...state, crossed: false };
  if (s.done) return s;
  if (track.pts.length < 2 || !(track.total > 0)) { s.done = true; return s; }
  let remain = Number.isFinite(dtMs) ? Math.min(Math.max(dtMs, 0), maxDtMs) : 0;
  const v = Number.isFinite(speedMps) && speedMps > 0 ? speedMps / 1000 : 0; // m trên mili giây
  const limit = 2 * track.breaks.length + 3;
  for (let guard = 0; guard < limit; guard++) {
    if (s.pausing) {
      const use = Math.min(remain, s.pauseLeftMs);
      s.pauseLeftMs -= use;
      remain -= use;
      if (s.pauseLeftMs > 0) return s;
      s.dist = track.cum[track.breaks[s.brk] + 1];
      s.brk += 1;
      s.pausing = false;
      s.crossed = true;
      continue;
    }
    const b = track.breaks[s.brk];
    const target = b === undefined ? track.total : track.cum[b];
    const gap = target - s.dist;
    if (gap > 0) {
      const can = v * remain;
      if (can < gap) { s.dist += can; return s; }
      remain -= gap / v;
      s.dist = target;
    }
    if (b === undefined) { s.dist = track.total; s.done = true; return s; }
    s.pausing = true;
    s.pauseLeftMs = pauseMs;
  }
  return s;
}

/**
 * Đưa trạng thái tới ít nhất node pathIdx (không bao giờ lùi). Dùng khi vị trí thật đã đẩy
 * tiến độ tuyến trước chấm demo. Trả về trạng thái mới, hoặc chính state nếu không cần đổi.
 */
export function syncWalkState(track, state, pathIdx) {
  const n = track.pts.length;
  if (n === 0) return state;
  const p = Math.min(Math.max(Math.trunc(pathIdx) || 0, 0), n - 1);
  if (track.cum[p] <= state.dist) return state;
  let brk = 0;
  while (brk < track.breaks.length && track.breaks[brk] < p) brk++;
  return { dist: track.cum[p], brk, pausing: false, pauseLeftMs: 0, done: p >= n - 1, crossed: false };
}

/**
 * Điểm trên tuyến tại quãng đường dist (kẹp 0..total).
 * pathIdx = chỉ số node cuối cùng đã tới. Trong đoạn đổi tầng trả vị trí node trước đoạn đó.
 * Tuyến rỗng -> null.
 */
export function pointAt(track, dist) {
  const { pts, cum, total } = track;
  const n = pts.length;
  if (n === 0) return null;
  const d = Number.isFinite(dist) ? Math.min(Math.max(dist, 0), total) : 0;
  let lo = 0, hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid] <= d) lo = mid; else hi = mid - 1;
  }
  const a = pts[lo];
  const out = { x: a.x, y: a.y, z: a.z, floorId: a.floorId, pathIdx: lo, nodeId: a.id };
  if (lo >= n - 1 || a.floorId !== pts[lo + 1].floorId) return out;
  const b = pts[lo + 1];
  const len = cum[lo + 1] - cum[lo];
  const t = len > 0 ? (d - cum[lo]) / len : 0;
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.z = a.z + (b.z - a.z) * t;
  return out;
}
