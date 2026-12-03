import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPdrTrack, isPdrStepLength, mapBearing } from '../src/positioning/pdr.js';
import { createPdrMotion, phoneBearing } from '../src/positioning/pdr_motion.js';

const NORTH = 0;
const EAST = Math.PI / 2;
const SOUTH = Math.PI;
const WEST = -Math.PI / 2;
const node = (id, x, z, floorId = 'F1') => ({ id, x, y: 0, z, floorId });
const walk = (from, to, options = {}) => ({ from, to, type: 'walk', bidirectional: true, ...options });

function assertPoint(track, x, z, floorId = 'F1') {
  const point = track.point();
  assert.equal(point.floorId, floorId);
  assert.ok(Math.abs(point.x - x) < 1e-8, `x=${point.x}, expected ${x}`);
  assert.ok(Math.abs(point.z - z) < 1e-8, `z=${point.z}, expected ${z}`);
}

function layout() {
  return {
    nodes: [node('start', 0, 0), node('corner', 2, 0), node('end', 2, -4)],
    edges: [walk('start', 'corner'), walk('corner', 'end')],
  };
}

test('mốc và hướng được căn trong mặt phẳng một tầng', () => {
  const { nodes, edges } = layout();
  const track = createPdrTrack(nodes, edges, 'start');
  assertPoint(track, 0, 0);
  assert.equal(mapBearing(nodes[0], nodes[1]), EAST);
  assert.equal(mapBearing(nodes[1], nodes[2]), NORTH);
  assert.equal(mapBearing(nodes[0], nodes[0]), null);
  assert.equal(mapBearing(nodes[0], node('F2', 2, 0, 'F2')), null);
  assert.equal(createPdrTrack(nodes, edges, 'missing'), null);
  for (const length of [NaN, null, Infinity, 0, 0.19, 1.51]) assert.equal(isPdrStepLength(length), false);
  assert.equal(isPdrStepLength(0.7), true);
});

test('tiến, rẽ 90° từ trước nút giao, quay đầu và đặt lại về mốc khác', () => {
  const { nodes, edges } = layout();
  const track = createPdrTrack(nodes, edges, 'start');
  assert.equal(track.step(1.5, EAST), 'moved');
  assertPoint(track, 1.5, 0);
  assert.equal(track.step(0.8, NORTH), 'moved');
  assertPoint(track, 2, -0.3);
  assert.equal(track.step(0.7, NORTH), 'moved');
  assertPoint(track, 2, -1);
  assert.equal(track.step(0.7, SOUTH), 'moved');
  assertPoint(track, 2, -0.3);
  const reset = createPdrTrack(nodes, edges, 'corner');
  assertPoint(reset, 2, 0);
});

test('hai nhánh có góc tương đương giữ nguyên điểm và có thể chọn bằng hướng rõ hơn', () => {
  const nodes = [node('a', 0, 0), node('b', 2, -2), node('c', -2, -2)];
  const track = createPdrTrack(nodes, [walk('a', 'b'), walk('a', 'c')], 'a');
  assert.equal(track.step(0.7, NORTH), 'ambiguous');
  assertPoint(track, 0, 0);
  assert.equal(track.step(0.7, Math.PI / 4), 'moved');
  assertPoint(track, 0.7 / Math.SQRT2, -0.7 / Math.SQRT2);
});

test('tôn trọng hướng cạnh hợp lệ, loại cạnh hạn chế và cạnh nối tầng', () => {
  const nodes = [node('a', 0, 0), node('b', 2, 0), node('blocked', 0, -2), node('other', 0, 2, 'F2')];
  const track = createPdrTrack(nodes, [walk('a', 'b', { bidirectional: false }),
    walk('a', 'blocked', { restricted: true }), walk('a', 'other'), walk('a', 'blocked', { type: 'stairs' })], 'a');
  assert.equal(track.step(0.7, NORTH), 'unmatched');
  assert.equal(track.step(0.7, SOUTH), 'unmatched');
  assert.equal(track.step(0.7, EAST), 'moved');
  assert.equal(track.step(0.7, WEST), 'unmatched');
  assertPoint(track, 0.7, 0);
});

test('đồ thị mẫu đi qua mốc cửa trùng hướng và qua cạnh cửa 0,02 m', () => {
  const nodes = JSON.parse(readFileSync(new URL('../data/nodes.json', import.meta.url), 'utf8'));
  const edges = JSON.parse(readFileSync(new URL('../data/edges.json', import.meta.url), 'utf8'));
  const hall = createPdrTrack(nodes, edges, 'F1_D001');
  for (let count = 0; count < 16; count++) assert.equal(hall.step(0.7, EAST), 'moved');
  assertPoint(hall, 14.58, 7.5);
  const shortDoor = createPdrTrack(nodes, edges, 'F1_D002');
  assert.equal(shortDoor.step(0.7, EAST), 'moved');
  assertPoint(shortDoor, 8.94, 7.5);
});

test('chiếu hướng camera theo quy ước W3C và bỏ mẫu nằm phẳng hoặc null', () => {
  const orientation = (alpha, beta = 90, gamma = 0) => ({ alpha, beta, gamma });
  assert.ok(Math.abs(phoneBearing(orientation(0))) < 1e-8);
  assert.ok(Math.abs(phoneBearing(orientation(270)) - EAST) < 1e-8);
  assert.ok(Math.abs(Math.abs(phoneBearing(orientation(180))) - SOUTH) < 1e-8);
  assert.ok(Math.abs(phoneBearing(orientation(90)) - WEST) < 1e-8);
  assert.ok(phoneBearing(orientation(359)) > 0);
  assert.ok(phoneBearing(orientation(1)) < 0);
  assert.equal(phoneBearing(orientation(0, 0)), null);
  assert.equal(phoneBearing(orientation(null)), null);
});

function motionHarness({ permissionMotion, permissionHeading } = {}) {
  const host = new EventTarget();
  host.document = new EventTarget();
  host.document.hidden = false;
  host.screen = { orientation: new EventTarget() };
  host.isSecureContext = true;
  host.DeviceMotionEvent = { requestPermission: permissionMotion };
  host.DeviceOrientationEvent = { requestPermission: permissionHeading };
  let now = 0;
  const intervals = new Set();
  host.setInterval = (callback) => { intervals.add(callback); return callback; };
  host.clearInterval = (callback) => intervals.delete(callback);
  host.performance = { now: () => now };
  const advance = (ms) => { now += ms; for (const callback of intervals) callback(); };
  function send(name, props) { host.dispatchEvent(Object.assign(new Event(name), props)); }
  const orient = (alpha, beta = 90, gamma = 0) => send('deviceorientation', { alpha, beta, gamma });
  const gravity = (z, y = 0) => send('devicemotion', { accelerationIncludingGravity: { x: 0, y, z } });
  const hide = () => {
    host.document.hidden = true;
    host.document.dispatchEvent(new Event('visibilitychange'));
  };
  const readings = { ready: 0, steps: [], reasons: [] };
  const controller = createPdrMotion({ host, onReady: () => { readings.ready++; },
    onStep: (bearing) => readings.steps.push(bearing), onEnd: (reason) => readings.reasons.push(reason) });

  function step() {
    advance(300);
    gravity(12.5);
    advance(90);
    gravity(9.8);
  }

  return { host, controller, readings, orient, gravity, hide, step, advance };
}

test('đứng yên và xoay máy không phát bước, chuỗi bước áp dụng hướng tương đối', async () => {
  const { controller, readings, orient, gravity, step, advance } = motionHarness();
  await controller.start(EAST);
  orient(0);
  assert.equal(readings.ready, 0);
  gravity(9.8);
  assert.equal(readings.ready, 1);
  for (const angle of [15, 70, 180, 270, 0]) {
    advance(50);
    orient(angle);
    gravity(0, 9.8);
  }
  gravity(12.5);
  advance(20);
  gravity(9.8);
  assert.deepEqual(readings.steps, []);
  step();
  orient(90);
  step();
  orient(270);
  step();
  assert.equal(readings.steps.length, 3);
  for (const [actual, expected] of readings.steps.map((reading, index) => [reading, [EAST, NORTH, SOUTH][index]])) {
    assert.ok(Math.abs(Math.sin(actual - expected)) < 1e-8 && Math.cos(actual - expected) > 0.999);
  }
});

test('hướng không đổi vẫn theo dõi nếu trình duyệt chỉ phát sự kiện khi góc đổi', async () => {
  const { controller, readings, orient, gravity, step } = motionHarness();
  await controller.start(EAST);
  orient(0);
  gravity(9.8);
  for (let i = 0; i < 9; i++) step();
  assert.equal(readings.steps.length, 9);
  assert.deepEqual(readings.reasons, []);
});

test('chuỗi mẫu cảm biến đưa chấm từ mốc mẫu D001 đến ngã rẽ rồi đi về nam', async () => {
  const nodes = JSON.parse(readFileSync(new URL('../data/nodes.json', import.meta.url), 'utf8'));
  const edges = JSON.parse(readFileSync(new URL('../data/edges.json', import.meta.url), 'utf8'));
  const track = createPdrTrack(nodes, edges, 'F1_D001');
  const { controller, readings, orient, gravity, step } = motionHarness();
  await controller.start(EAST);
  orient(0);
  gravity(9.8);
  for (let count = 0; count < 8; count++) step();
  for (const bearing of readings.steps.splice(0)) assert.equal(track.step(0.61, bearing), 'moved');
  assertPoint(track, 8.26, 7.5);
  orient(270);
  step();
  assert.equal(track.step(0.61, readings.steps[0]), 'moved');
  assertPoint(track, 8.26, 8.11);
});

test('từ chối quyền ngừng phiên và gọi cả hai API trước khi chờ promise', async () => {
  const requested = [];
  const { controller, readings, orient, gravity } = motionHarness({
    permissionMotion: () => { requested.push('motion'); return Promise.resolve('denied'); },
    permissionHeading: () => { requested.push('orientation'); return Promise.resolve('granted'); },
  });
  const started = controller.start(EAST);
  assert.deepEqual(requested, ['motion', 'orientation']);
  await started;
  orient(0);
  gravity(9.8);
  assert.deepEqual(readings, { ready: 0, steps: [], reasons: ['denied'] });
});

test('mất mẫu, mất hướng, ẩn trang và dừng chủ động đều gỡ listener', async () => {
  const exits = {
    missing: ({ advance }) => advance(2500),
    heading: ({ orient }) => orient(0, 0),
    hidden: ({ hide }) => hide(),
    stopped: ({ controller }) => controller.stop(),
  };
  for (const [reason, exit] of Object.entries(exits)) {
    const h = motionHarness();
    await h.controller.start(EAST);
    h.orient(0);
    h.gravity(9.8);
    h.step();
    exit(h);
    h.orient(0);
    h.step();
    assert.deepEqual(h.readings, { ready: 1, steps: [EAST], reasons: [reason] });
  }
});

test('ẩn trang trong lúc xin quyền không thể khởi động phiên sau khi quyền được cấp', async () => {
  let grant;
  const h = motionHarness({ permissionMotion: () => new Promise((resolve) => { grant = resolve; }) });
  const pending = h.controller.start(EAST);
  h.hide();
  grant('granted');
  await pending;
  h.orient(0);
  h.gravity(9.8);
  h.step();
  assert.deepEqual(h.readings, { ready: 0, steps: [], reasons: ['hidden'] });
});

test('HTTP ngoài loopback và trình duyệt thiếu API báo lỗi', async () => {
  const insecure = motionHarness();
  insecure.host.isSecureContext = false;
  await insecure.controller.start(EAST);
  assert.deepEqual(insecure.readings.reasons, ['insecure']);
  const unsupported = motionHarness();
  delete unsupported.host.DeviceMotionEvent;
  await unsupported.controller.start(EAST);
  assert.deepEqual(unsupported.readings.reasons, ['unsupported']);
});
