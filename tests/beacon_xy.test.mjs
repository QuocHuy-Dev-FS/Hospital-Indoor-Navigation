import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  installedBeacons, userPoint, distanceM, formatM, beaconLabel,
  tickStep, ticks, computeFrame, placeLabels,
} from '../src/ui/beacon_xy.js';

const list = [
  { id: 'B1', floorId: 'F1', x: 3, z: 4, status: 'installed', roomId: 'F1_R001' },
  { id: 'B2', floorId: 'F1', x: 10, z: 0, status: 'installed' },
  { id: 'B3', floorId: 'F1', x: 1, z: 1, status: 'planned' },
  { id: 'B4', floorId: 'F2', x: 1, z: 1, status: 'installed' },
  { id: 'B5', floorId: 'F1', x: null, z: null, status: 'installed' },
  null,
];

test('lọc beacon: chỉ installed, đúng tầng, có tọa độ; không cần roomId', () => {
  assert.deepEqual(installedBeacons(list, 'F1').map((b) => b.id), ['B1', 'B2']);
  assert.deepEqual(installedBeacons(list, 'F2').map((b) => b.id), ['B4']);
});

test('đổi tọa độ: X = x, Y = z', () => {
  assert.deepEqual(installedBeacons(list, 'F1')[0], { id: 'B1', x: 3, y: 4 });
  assert.deepEqual(userPoint({ x: 2, y: 3.6, z: 7, floorId: 'F2' }, 'F2'), { x: 2, y: 7 });
});

test('không có beacon hoặc dữ liệu sai kiểu thì trả danh sách rỗng', () => {
  assert.deepEqual(installedBeacons([], 'F1'), []);
  assert.deepEqual(installedBeacons(undefined, 'F1'), []);
  assert.deepEqual(installedBeacons(list, 'F3'), []);
});

test('vị trí người dùng: thiếu, khác tầng hoặc sai số liệu thì null', () => {
  assert.equal(userPoint(null, 'F1'), null);
  assert.equal(userPoint({ x: 1, z: 1, floorId: 'F2' }, 'F1'), null);
  assert.equal(userPoint({ x: NaN, z: 1 }, 'F1'), null);
  assert.deepEqual(userPoint({ x: 1, z: 2 }, 'F1'), { x: 1, y: 2 });
});

test('khoảng cách thẳng 2D, làm tròn 0,1 m', () => {
  assert.equal(distanceM({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(distanceM(null, { x: 3, y: 4 }), null);
  assert.equal(formatM(7.25001), '7,3');
  assert.equal(formatM(-0.01), '0,0');
});

test('nhãn có khoảng cách khi có vị trí, không có khi chưa có vị trí', () => {
  const b = { id: 'B1', x: 3, y: 4 };
  assert.equal(beaconLabel(b, { x: 0, y: 0 }), 'B1 (3,0; 4,0) · 5,0 m');
  assert.equal(beaconLabel(b, null), 'B1 (3,0; 4,0)');
});

test('vạch chia theo bước 1-2-5', () => {
  assert.equal(tickStep(41.92, 10), 5);
  assert.equal(tickStep(8, 10), 1);
  assert.equal(tickStep(0, 10), 1);
  assert.deepEqual(ticks(0, 34.92, 10), [0, 10, 20, 30]);
});

test('khung: cùng tỉ lệ, Y tăng xuống dưới, vừa bề rộng 339 px', () => {
  const f = computeFrame({ widthM: 34.92, depthM: 41.92, maxW: 339, maxH: 520 });
  assert.equal(f.svgW, 339);
  assert.ok(f.svgH <= 520);
  assert.ok(f.py(10) > f.py(0));
  assert.ok(Math.abs((f.px(1) - f.px(0)) - (f.py(1) - f.py(0))) < 1e-9);
  assert.ok(f.px(34.92) <= 339);
  assert.ok(f.xTicks.length >= 3 && f.yTicks.length >= 3);
});

test('khung nới ra để chứa điểm nằm ngoài mặt bằng', () => {
  const f = computeFrame({ widthM: 34.92, depthM: 41.92, points: [{ x: -2, y: 50 }], maxW: 400, maxH: 500 });
  assert.equal(f.minX, -2);
  assert.equal(f.maxY, 50);
  assert.ok(f.px(-2) >= 0 && f.py(50) <= f.svgH);
});

test('nhãn không tràn khung và không đè nhau khi hai điểm trùng chỗ', () => {
  const bounds = { w: 339, h: 384 };
  const items = [
    { cx: 70, cy: 375, w: 190, h: 18 },
    { cx: 70, cy: 375, w: 190, h: 18 },
    { cx: 330, cy: 5, w: 190, h: 18 },
  ];
  const pos = placeLabels(items, bounds);
  pos.forEach((p, i) => {
    assert.ok(p.x >= 0 && p.x + items[i].w <= bounds.w);
    assert.ok(p.y >= 0 && p.y + items[i].h <= bounds.h);
  });
  assert.ok(Math.abs(pos[0].y - pos[1].y) >= 18 || Math.abs(pos[0].x - pos[1].x) >= 190);
});
