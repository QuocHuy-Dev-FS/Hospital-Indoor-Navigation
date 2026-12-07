// Hàm thuần cho khung sơ đồ 2D trục X,Y (vị trí người dùng và beacon đã lắp). Không đụng DOM.
//
// Quy ước: X = x dữ liệu (hướng đông), Y = z dữ liệu (hướng nam, tăng xuống dưới), đơn vị mét.
// Gốc ở góc trên-trái, cùng hệ (x, z) với bản đồ 3D. Khoảng cách là đường thẳng 2D trên mặt sàn.

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Beacon đã lắp của một tầng, đã đổi sang tọa độ khung { id, x, y }. Không cần có roomId. */
export function installedBeacons(list, floorId) {
  return (Array.isArray(list) ? list : [])
    .filter((b) => b && b.status === 'installed' && b.floorId === floorId && isNum(b.x) && isNum(b.z))
    .map((b) => ({ id: String(b.id), x: b.x, y: b.z }));
}

/** Điểm khung { x, y } từ node/điểm bản đồ { x, z }; null nếu không có, khác tầng hoặc sai số liệu. */
export function userPoint(node, floorId) {
  if (!node || !isNum(node.x) || !isNum(node.z)) return null;
  if ((node.floorId ?? floorId) !== floorId) return null;
  return { x: node.x, y: node.z };
}

export function distanceM(a, b) {
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;
}

/** Số mét một chữ số thập phân, dấu phẩy kiểu Việt. */
export function formatM(v) {
  const r = Math.round(v * 10) / 10;
  return (r === 0 ? 0 : r).toFixed(1).replace('.', ',');
}

export const formatPoint = (p) => `(${formatM(p.x)}; ${formatM(p.y)})`;

/** `id (x; y) · d m`; chưa có vị trí người dùng thì bỏ phần khoảng cách. */
export function beaconLabel(beacon, user) {
  const base = `${beacon.id} ${formatPoint(beacon)}`;
  const d = distanceM(user, beacon);
  return d === null ? base : `${base} · ${formatM(d)} m`;
}

/** Bước vạch chia 1, 2, 5 × 10^n sao cho không quá maxIntervals khoảng. */
export function tickStep(span, maxIntervals = 10) {
  if (!(span > 0)) return 1;
  const raw = span / Math.max(1, maxIntervals);
  const pow = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5].find((m) => m * pow >= raw) ?? 10) * pow;
}

export function ticks(min, max, step) {
  const out = [];
  for (let i = Math.ceil(min / step); i * step <= max + 1e-9; i++) out.push(i * step);
  return out;
}

export const MARGIN = Object.freeze({ left: 48, top: 40, right: 18, bottom: 14 });

/**
 * Khung trục theo pixel màn hình (1 đơn vị SVG = 1 px) để cỡ chữ không bị thu nhỏ.
 * Phạm vi là mặt bằng tầng, nới thêm nếu có điểm nằm ngoài. Hai trục cùng tỉ lệ.
 */
export function computeFrame({ widthM, depthM, points = [], maxW, maxH }) {
  const xs = [0, widthM, ...points.map((p) => p.x)].filter(isNum);
  const ys = [0, depthM, ...points.map((p) => p.y)].filter(isNum);
  const minX = Math.min(...xs), maxX = Math.max(...xs, minX + 1);
  const minY = Math.min(...ys), maxY = Math.max(...ys, minY + 1);
  const scale = Math.max(0.1, Math.min(
    (maxW - MARGIN.left - MARGIN.right) / (maxX - minX),
    (maxH - MARGIN.top - MARGIN.bottom) / (maxY - minY),
  ));
  const plotW = (maxX - minX) * scale, plotH = (maxY - minY) * scale;
  // Dư bề ngang (bị giới hạn bởi chiều cao) thì giữ nguyên bề rộng SVG và canh giữa.
  const offX = MARGIN.left + Math.max(0, maxW - MARGIN.left - MARGIN.right - plotW) / 2;
  return {
    minX, maxX, minY, maxY, scale, plotW, plotH, left: offX, top: MARGIN.top,
    svgW: maxW, svgH: plotH + MARGIN.top + MARGIN.bottom,
    px: (x) => offX + (x - minX) * scale,
    py: (y) => MARGIN.top + (y - minY) * scale,
    // Vạch chia cách nhau tối thiểu khoảng 28 px để số không dính nhau.
    xTicks: ticks(minX, maxX, tickStep(maxX - minX, Math.min(10, Math.floor(plotW / 28)))),
    yTicks: ticks(minY, maxY, tickStep(maxY - minY, Math.min(10, Math.floor(plotH / 28)))),
  };
}

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

/**
 * Xếp nhãn quanh điểm đánh dấu, luôn nằm trong khung và cố gắng không đè nhau.
 * items: [{ cx, cy, w, h }] (pixel); trả [{ x, y }] là góc trên-trái của từng nhãn.
 */
export function placeLabels(items, bounds, gap = 10) {
  const taken = items.map((i) => ({ x: i.cx - 8, y: i.cy - 8, w: 16, h: 16 }));
  return items.map(({ cx, cy, w, h }) => {
    const fit = (x, y) => ({ x: clamp(x, 0, bounds.w - w), y: clamp(y, 0, bounds.h - h), w, h });
    const free = (box) => !taken.some((t) => overlaps(box, t));
    const sides = [
      fit(cx + gap, cy - h / 2), fit(cx - gap - w, cy - h / 2),
      fit(cx - w / 2, cy - gap - h), fit(cx - w / 2, cy + gap),
    ];
    let box = sides.find(free);
    for (let k = 1; !box && k * h <= bounds.h; k++) {
      box = [fit(cx - w / 2, cy - gap - h - k * h), fit(cx - w / 2, cy + gap + k * h)].find(free);
    }
    box ??= sides[0];
    taken.push(box);
    return { x: box.x, y: box.y };
  });
}
