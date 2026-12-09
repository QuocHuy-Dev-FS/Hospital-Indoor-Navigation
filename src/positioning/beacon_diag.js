/**
 * beacon_diag.js — Tóm tắt cho màn Chẩn đoán beacon trong app iOS.
 * Hàm thuần: không DOM, không mạng, không storage, không log.
 * Không để UUID/Major/Minor đầy đủ lọt ra màn hình: khóa được che bằng maskBeaconKey.
 */
import { STALE_MS } from './position_provider.js';

// Cùng ngưỡng với vị trí beacon của app chính (position_provider.STALE_MS).
// Lưu ý: bench/room-resolver.js dùng sampleTTL_ms = 10 s riêng cho việc xét "lost" của phòng;
// màn Chẩn đoán nhãn từng beacon theo STALE_MS để khớp với lúc app chính coi vị trí là cũ.
export const DIAG_LOST_MS = STALE_MS;

const KEY_RE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(\d+)-(\d+)$/i;
const MASK = 'XXXXXXXX…';

/** UUID → `XXXXXXXX…` + 4 ký tự cuối. Giá trị lạ → chỉ phần che. */
export function maskUuid(uuid) {
  const text = typeof uuid === 'string' ? uuid : '';
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)
    ? `${MASK}${text.slice(-4).toLowerCase()}`
    : MASK;
}

/** beaconKey `<uuid>-<major>-<minor>` → `XXXXXXXX…abcd · major-minor`. Khóa sai dạng → chỉ phần che. */
export function maskBeaconKey(beaconKey) {
  const m = KEY_RE.exec(typeof beaconKey === 'string' ? beaconKey : '');
  return m ? `${maskUuid(m[1])} · ${m[2]}-${m[3]}` : MASK;
}

/**
 * @param {Map<string,{rssi:number,timestamp:number}>} seen — beaconKey → mẫu cuối
 * @param {string[]} uuids — UUID đã khai báo (từ bản đồ); khóa thuộc UUID khác bị bỏ qua
 * @param {number} now
 * @param {Map<string,string>} [rooms] — beaconKey → roomId (không nhạy cảm), nếu có
 * @returns {{count:number, active:number, lost:number, lastTimestamp:number, items:Array}}
 *   count: số beacon (thuộc UUID đã khai) đã thấy; active: còn nhận trong DIAG_LOST_MS; lost: đã quá hạn.
 */
export function summarizeSeen(seen, uuids, now = Date.now(), rooms = new Map()) {
  const known = new Set((uuids ?? []).map((u) => String(u).toLowerCase()));
  const items = [];
  for (const [key, sample] of seen ?? []) {
    const m = KEY_RE.exec(key);
    if (!m || !known.has(m[1].toLowerCase())) continue;
    const ageMs = Math.max(0, now - sample.timestamp);
    items.push({
      label: maskBeaconKey(key),
      roomId: rooms.get(key) ?? null,
      rssi: sample.rssi,
      timestamp: sample.timestamp,
      ageSec: Math.round(ageMs / 1000),
      lost: ageMs > DIAG_LOST_MS,
    });
  }
  items.sort((a, b) => Number(a.lost) - Number(b.lost) || b.rssi - a.rssi);
  const lost = items.filter((i) => i.lost).length;
  return {
    count: items.length,
    active: items.length - lost,
    lost,
    lastTimestamp: items.reduce((max, i) => Math.max(max, i.timestamp), 0),
    items,
  };
}

/** Gợi ý khi chưa thấy beacon hoặc đã mất tín hiệu; null khi đang nhận bình thường. */
export function diagHint(summary) {
  if (summary.count === 0) {
    return 'Chưa thấy beacon nào. Kiểm tra: (1) Bluetooth đang bật; (2) beacon đang có nguồn; '
      + '(3) quyền Vị trí đã cho phép "Khi dùng ứng dụng" và bật "Vị trí chính xác"; '
      + '(4) UUID của beacon đúng với bản đồ beacon của app.';
  }
  if (summary.active === 0) {
    return `Mất tín hiệu: không nhận được beacon nào trong ${Math.round(DIAG_LOST_MS / 1000)} giây. `
      + 'Kiểm tra beacon còn nguồn, còn trong tầm và Bluetooth đang bật.';
  }
  return null;
}
