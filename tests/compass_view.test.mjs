/**
 * compass_view.test.mjs — Hàm thuần của chế độ "Xoay theo hướng" (src/ui/compass_view.js)
 * và test tĩnh nút #mf-compass trong index.html.
 */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  headingFromEvent, smoothAngle, angleDiffDeg, mapAzimuthFromHeading,
  northFromLandmark, azimuthOfOffset, cameraOffsetForAzimuth, screenBearingDeg,
} from '../src/ui/compass_view.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const DEG = Math.PI / 180;

test('iOS: dùng webkitCompassHeading, kể cả khi có alpha tương đối', () => {
  near(headingFromEvent({ webkitCompassHeading: 42, alpha: 300, beta: 10, gamma: 0 }, 0), 42);
  near(headingFromEvent({ webkitCompassHeading: 0, absolute: false }), 0);
});

test('iOS: webkitCompassHeading âm (chưa hiệu chỉnh) thì không dùng', () => {
  assert.equal(headingFromEvent({ webkitCompassHeading: -1, alpha: 10, absolute: false }), null);
});

test('Android: alpha tuyệt đối → heading = 360 − alpha', () => {
  near(headingFromEvent({ absolute: true, alpha: 90, beta: 5, gamma: 0 }, 0), 270);
  near(headingFromEvent({ absolute: true, alpha: 0 }, 0), 0);
  near(headingFromEvent({ absolute: true, alpha: 270 }, 0), 90);
});

test('alpha tương đối (absolute không phải true) thì trả null', () => {
  assert.equal(headingFromEvent({ absolute: false, alpha: 90 }), null);
  assert.equal(headingFromEvent({ alpha: 90 }), null);
});

test('giá trị không hợp lệ hoặc máy úp mặt xuống thì trả null', () => {
  assert.equal(headingFromEvent(null), null);
  assert.equal(headingFromEvent({ absolute: true, alpha: NaN }), null);
  assert.equal(headingFromEvent({ absolute: true, alpha: null }), null);
  assert.equal(headingFromEvent({ absolute: true, alpha: 10, beta: 170 }), null);
  assert.equal(headingFromEvent({ webkitCompassHeading: 10, beta: -160 }), null);
});

test('bù góc xoay màn hình ngang 90° và 270°', () => {
  near(headingFromEvent({ webkitCompassHeading: 10 }, 90), 100);
  near(headingFromEvent({ webkitCompassHeading: 10 }, 270), 280);
  near(headingFromEvent({ absolute: true, alpha: 0 }, 90), 90);
  near(headingFromEvent({ absolute: true, alpha: 0 }, 270), 270);
  near(headingFromEvent({ webkitCompassHeading: 300 }, 90), 30);
});

test('smoothAngle đi đường ngắn qua 0° (359° → 1°)', () => {
  near(smoothAngle(359, 1, 0.5), 0);
  near(smoothAngle(1, 359, 0.5), 0);
  near(smoothAngle(350, 10, 0.25), 355);
  near(smoothAngle(359, 1, 1), 1);
  near(smoothAngle(null, 123, 0.2), 123);
  near(smoothAngle(10, NaN, 0.2), 10);
});

test('angleDiffDeg đo chênh lệch nhỏ nhất', () => {
  near(angleDiffDeg(359, 1), 2);
  near(angleDiffDeg(0, 180), 180);
  near(angleDiffDeg(90, 90.4), 0.4, 1e-9);
});

test('mapAzimuthFromHeading: northAngleDeg = 0 và khác 0', () => {
  near(mapAzimuthFromHeading(0, 0), 0);
  near(mapAzimuthFromHeading(90, 0), 90 * DEG);
  near(mapAzimuthFromHeading(90, 30), 60 * DEG);
  near(mapAzimuthFromHeading(10, 30), 340 * DEG);
  near(mapAzimuthFromHeading(90), 90 * DEG);
  assert.equal(mapAzimuthFromHeading(NaN, 0), null);
});

test('northFromLandmark: căn hướng bằng mốc cho ra đúng góc bản đồ', () => {
  const north = northFromLandmark(100, 30 * DEG);
  near(north, 70);
  near(mapAzimuthFromHeading(100, north), 30 * DEG, 1e-12);
  near(northFromLandmark(10, 90 * DEG), 280);
  assert.equal(northFromLandmark(null, 0), null);
});

test('cameraOffsetForAzimuth giữ nguyên độ dài và độ cao, nhìn đúng hướng', () => {
  const offset = { x: 10, y: 25, z: 15 };
  const len = Math.hypot(offset.x, offset.y, offset.z);
  for (const deg of [0, 45, 90, 180, 270, 333]) {
    const az = deg * DEG;
    const o = cameraOffsetForAzimuth(offset, az);
    near(o.y, offset.y);
    near(Math.hypot(o.x, o.y, o.z), len, 1e-9);
    near(angleDiffDeg(azimuthOfOffset(o) / DEG, deg), 0, 1e-9);
  }
  // az = 0: camera ở phía Nam (+z) của target, nhìn về −z (bắc bản đồ)
  const north = cameraOffsetForAzimuth(offset, 0);
  near(north.x, 0); assert.ok(north.z > 0);
  // az = 90°: nhìn về +x (Đông), camera ở phía −x
  const east = cameraOffsetForAzimuth(offset, 90 * DEG);
  assert.ok(east.x < 0); near(east.z, 0, 1e-9);
});

test('heading 0° → 90° làm góc camera quanh target đổi 90°', () => {
  const offset = { x: 3, y: 20, z: 12 };
  const a0 = cameraOffsetForAzimuth(offset, mapAzimuthFromHeading(0, 0));
  const a90 = cameraOffsetForAzimuth(offset, mapAzimuthFromHeading(90, 0));
  near(angleDiffDeg(azimuthOfOffset(a0) / DEG, azimuthOfOffset(a90) / DEG), 90, 1e-9);
});

test('offset thẳng đứng (không có thành phần ngang) thì giữ nguyên', () => {
  assert.deepEqual(cameraOffsetForAzimuth({ x: 0, y: 30, z: 0 }, 1), { x: 0, y: 30, z: 0 });
  assert.equal(azimuthOfOffset({ x: 0, y: 30, z: 0 }), null);
});

test('screenBearingDeg: góc trên màn hình tính từ phía trên, theo chiều kim đồng hồ', () => {
  near(screenBearingDeg([100, 100], [100, 40]), 0);
  near(screenBearingDeg([100, 100], [160, 100]), 90);
  near(screenBearingDeg([100, 100], [100, 160]), 180);
  near(screenBearingDeg([100, 100], [40, 100]), 270);
  near(screenBearingDeg([0, 0], [1, -1]), 45, 1e-9);
});

test('screenBearingDeg: thiếu điểm, trùng điểm hoặc giá trị hỏng thì trả null', () => {
  assert.equal(screenBearingDeg(null, [1, 1]), null);
  assert.equal(screenBearingDeg([1, 1], null), null);
  assert.equal(screenBearingDeg([5, 5], [5, 5]), null);
  assert.equal(screenBearingDeg([0, 0], [NaN, 1]), null);
});

test('index.html: vùng quét hướng nằm trong #mf-here, dưới chấm và mặc định ẩn', () => {
  const html = read('index.html');
  const here = html.match(/<div id="mf-here"[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.match(here, /<span class="mf-here-beam" hidden>/);
  assert.ok(here.indexOf('mf-here-beam') < here.indexOf('mf-here-dot'), 'vùng quét phải được vẽ trước (nằm dưới) chấm');
});

test('index.html có nút #mf-compass trong #mf-fabs với aria-pressed và aria-label', () => {
  const html = read('index.html');
  const fabs = html.match(/<div id="mf-fabs"[\s\S]*?<\/div>/)?.[0] ?? '';
  const btn = fabs.match(/<button id="mf-compass"[^>]*>/)?.[0];
  assert.ok(btn, 'thiếu #mf-compass trong #mf-fabs');
  assert.match(btn, /aria-pressed="false"/);
  assert.match(btn, /aria-label="Xoay bản đồ theo hướng điện thoại"/);
  assert.ok(fabs.indexOf('id="mf-reorient"') < fabs.indexOf('id="mf-compass"'), '#mf-compass phải nằm sau "Định lại hướng"');
});
