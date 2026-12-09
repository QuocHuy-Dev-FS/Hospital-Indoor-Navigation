/**
 * beacon_diag.test.mjs — Màn Chẩn đoán beacon: che UUID, đếm đúng, mất tín hiệu, gợi ý.
 * UUID trong file này là giá trị giả.
 */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import { DIAG_LOST_MS, diagHint, maskBeaconKey, maskUuid, summarizeSeen } from '../src/positioning/beacon_diag.js';
import { STALE_MS } from '../src/positioning/position_provider.js';

const UUID = '00000000-aaaa-bbbb-cccc-000000001234';
const OTHER = '00000000-ffff-eeee-dddd-00000000abcd';
const NOW = 1_000_000;

test('che UUID: XXXXXXXX… + 4 ký tự cuối, không lộ phần còn lại', () => {
  assert.equal(maskUuid(UUID), 'XXXXXXXX…1234');
  assert.equal(maskBeaconKey(`${UUID.toUpperCase()}-7-9`), 'XXXXXXXX…1234 · 7-9');
  const masked = maskBeaconKey(`${UUID}-7-9`);
  assert.ok(!masked.includes('aaaa') && !masked.includes('bbbb') && !masked.includes('cccc'));
  assert.ok(!masked.includes('00000000'));
});

test('che giá trị lạ: chỉ phần che, không phản chiếu đầu vào', () => {
  for (const bad of [undefined, null, 5, '', 'GIA-TRI-BI-MAT', `${UUID}-x-1`]) {
    assert.equal(maskBeaconKey(bad), 'XXXXXXXX…');
  }
  assert.equal(maskUuid('GIA-TRI-BI-MAT'), 'XXXXXXXX…');
});

test('đếm đúng: chỉ beacon thuộc UUID đã khai báo; UUID lạ và khóa sai dạng bị bỏ qua', () => {
  const seen = new Map([
    [`${UUID}-1-1`, { rssi: -60, timestamp: NOW - 1000 }],
    [`${UUID}-1-2`, { rssi: -50, timestamp: NOW - 2000 }],
    [`${OTHER}-1-1`, { rssi: -40, timestamp: NOW - 500 }],
    ['rac', { rssi: -40, timestamp: NOW }],
  ]);
  const summary = summarizeSeen(seen, [UUID.toUpperCase()], NOW);
  assert.equal(summary.count, 2);
  assert.equal(summary.active, 2);
  assert.equal(summary.lost, 0);
  assert.deepEqual(summary.items.map((i) => i.rssi), [-50, -60], 'xếp theo RSSI mạnh trước');
  assert.equal(summary.lastTimestamp, NOW - 1000);
  assert.ok(summary.items.every((i) => i.label.startsWith('XXXXXXXX…1234')));
  assert.ok(!JSON.stringify(summary).includes('aaaa'));
  assert.ok(!JSON.stringify(summary).includes(OTHER));
});

test('không khai UUID nào hoặc seen rỗng: đếm 0', () => {
  assert.equal(summarizeSeen(new Map([[`${UUID}-1-1`, { rssi: -60, timestamp: NOW }]]), [], NOW).count, 0);
  assert.equal(summarizeSeen(new Map(), [UUID], NOW).count, 0);
  assert.equal(summarizeSeen(undefined, undefined, NOW).count, 0);
});

test('mất tín hiệu dùng cùng ngưỡng STALE_MS của position_provider (15 giây)', () => {
  assert.equal(DIAG_LOST_MS, STALE_MS);
  assert.equal(STALE_MS, 15000);
  const seen = new Map([
    [`${UUID}-1-1`, { rssi: -60, timestamp: NOW - STALE_MS }],       // vừa đủ ngưỡng: còn nhận
    [`${UUID}-1-2`, { rssi: -50, timestamp: NOW - STALE_MS - 1 }],   // quá ngưỡng: mất
  ]);
  const summary = summarizeSeen(seen, [UUID], NOW);
  assert.equal(summary.active, 1);
  assert.equal(summary.lost, 1);
  assert.equal(summary.items[0].lost, false, 'beacon còn nhận xếp trước');
  assert.equal(summary.items[1].lost, true);
});

test('roomId (không nhạy cảm) được gắn theo beaconKey nếu có', () => {
  const key = `${UUID}-1-1`;
  const summary = summarizeSeen(new Map([[key, { rssi: -60, timestamp: NOW }]]), [UUID], NOW, new Map([[key, 'F1_R001']]));
  assert.equal(summary.items[0].roomId, 'F1_R001');
  assert.equal(summarizeSeen(new Map([[key, { rssi: -60, timestamp: NOW }]]), [UUID], NOW).items[0].roomId, null);
});

test('gợi ý khi chưa thấy beacon: Bluetooth, nguồn beacon, quyền Vị trí chính xác, UUID', () => {
  const hint = diagHint(summarizeSeen(new Map(), [UUID], NOW));
  assert.match(hint, /Bluetooth/);
  assert.match(hint, /nguồn/);
  assert.match(hint, /Vị trí chính xác/);
  assert.match(hint, /UUID/);
  assert.ok(!hint.includes(UUID));
});

test('gợi ý: mất tín hiệu khi mọi beacon quá hạn; không gợi ý khi đang nhận', () => {
  const lost = summarizeSeen(new Map([[`${UUID}-1-1`, { rssi: -60, timestamp: NOW - 60_000 }]]), [UUID], NOW);
  assert.match(diagHint(lost), /Mất tín hiệu/);
  const ok = summarizeSeen(new Map([[`${UUID}-1-1`, { rssi: -60, timestamp: NOW - 1000 }]]), [UUID], NOW);
  assert.equal(diagHint(ok), null);
  const onlyStranger = summarizeSeen(new Map([[`${OTHER}-1-1`, { rssi: -60, timestamp: NOW }]]), [UUID], NOW);
  assert.match(diagHint(onlyStranger), /Chưa thấy beacon/);
});

test('màn Chẩn đoán dùng module che UUID và không còn in khóa đầy đủ', () => {
  const html = readFileSync(new URL('../scan/index.html', import.meta.url), 'utf8');
  assert.match(html, /summarizeSeen/);
  assert.match(html, /diagHint/);
  assert.doesNotMatch(html, /diagPart\('diag-key', key\)/);
  assert.match(html, /id="diag-hint"/);
});
