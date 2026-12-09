/**
 * Test cho src/nav/route_walk.js (chấm demo tự đi dọc tuyến ở S3) và kiểm tra tĩnh mã tích hợp
 * trong src/main.js + index.html. Không cần trình duyệt, không đụng mạng/storage.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  buildWalkTrack, walkSpeed, createWalkState, stepWalk, syncWalkState, pointAt,
} from '../src/nav/route_walk.js';
import { summarizeRoute } from '../src/nav/route_summary.js';
import { buildGraph, astar } from '../src/nav/astar.js';
import { scopeFloors } from '../src/ui/floorScope.js';

const N = (id, floorId, x, y, z) => ({ id, floorId, x, y, z });
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// Tuyến cùng tầng: đoạn 5 m (tam giác 3-4-5) rồi 6 m
const FLAT = [N('a', 'F1', 0, 0, 0), N('b', 'F1', 3, 0, 4), N('c', 'F1', 3, 0, 10)];
// Một lần đổi tầng ở cạnh b -> c (3,6 m theo trục y)
const ONE_CHANGE = [N('a', 'F1', 0, 0, 0), N('b', 'F1', 10, 0, 0), N('c', 'F2', 10, 3.6, 0), N('d', 'F2', 10, 3.6, 20)];
// Hai lần đổi tầng liên tiếp (thang máy qua tầng giữa)
const TWO_CHANGES = [
  N('a', 'F1', 0, 0, 0), N('b', 'F1', 10, 0, 0), N('c', 'F2', 10, 3.6, 0),
  N('d', 'F3', 10, 7.2, 0), N('e', 'F3', 10, 7.2, 10),
];

function runToEnd(track, { speedMps, pauseMs = 1500, dt = 16 } = {}) {
  let s = createWalkState();
  let elapsed = 0, crossings = 0, guard = 0;
  const trace = [];
  while (!s.done && guard++ < 200000) {
    s = stepWalk(track, s, dt, { speedMps, pauseMs });
    elapsed += dt;
    if (s.crossed) crossings++;
    trace.push({ dist: s.dist, pathIdx: pointAt(track, s.dist).pathIdx, pausing: s.pausing });
  }
  return { s, elapsed, crossings, trace };
}

describe('route_walk — đo tuyến', () => {
  test('buildWalkTrack: tổng chiều dài = tổng các đoạn Euclid 3D, cum không giảm, breaks đúng chỉ số', () => {
    const t = buildWalkTrack(FLAT);
    assert.deepEqual(t.cum.map((v) => Math.round(v * 1e9) / 1e9), [0, 5, 11]);
    assert.ok(near(t.total, 11));
    assert.deepEqual(t.breaks, []);
    const c = buildWalkTrack(ONE_CHANGE);
    assert.ok(near(c.total, 10 + 3.6 + 20));
    assert.deepEqual(c.breaks, [1]);
    for (let i = 1; i < c.cum.length; i++) assert.ok(c.cum[i] >= c.cum[i - 1]);
    assert.deepEqual(buildWalkTrack(TWO_CHANGES).breaks, [1, 2]);
  });

  test('tổng chiều dài khớp summarizeRoute().distanceM (cùng thước đo, kể cả đoạn đổi tầng)', () => {
    for (const nodes of [FLAT, ONE_CHANGE, TWO_CHANGES]) {
      const t = buildWalkTrack(nodes);
      assert.ok(near(t.total, summarizeRoute(nodes, []).distanceM), 'lệch với route_summary');
    }
  });

  test('dữ liệu thật: tuyến tầng trệt -> tầng 2 khớp summarizeRoute và số lần đổi tầng', async () => {
    const source = {};
    for (const name of ['floors', 'rooms', 'nodes', 'edges', 'connectors', 'beacons']) {
      source[name] = JSON.parse(await readFile(new URL(`../data/${name}.json`, import.meta.url)));
    }
    source.coordSys = JSON.parse(await readFile(new URL('../data/coordinate_system.json', import.meta.url)));
    const data = scopeFloors(source);
    const graph = buildGraph(data.nodes, data.edges);
    const from = data.rooms.find((r) => r.floorId === 'F1' && r.doorNodeId);
    const to = data.rooms.find((r) => r.floorId === 'F3' && r.doorNodeId);
    const res = astar(graph, from.doorNodeId, to.doorNodeId, { wheelchairOnly: false });
    assert.ok(res, 'có tuyến F1 -> F3');
    const nodes = res.path.map((id) => data.nodes.find((n) => n.id === id));
    const sum = summarizeRoute(nodes, data.edges);
    const t = buildWalkTrack(nodes);
    assert.ok(sum.floorChanges >= 1, 'tuyến thử phải có đổi tầng');
    assert.ok(near(t.total, sum.distanceM), `total ${t.total} != distanceM ${sum.distanceM}`);
    assert.equal(t.breaks.length, sum.floorChanges);

    // Đi hết tuyến ở tốc độ demo: thời gian = (tổng trừ các cạnh đổi tầng)/tốc độ + pauseMs mỗi lần đổi tầng
    const speed = walkSpeed(t.total);
    const breakLen = t.breaks.reduce((a, b) => a + (t.cum[b + 1] - t.cum[b]), 0);
    const { s, elapsed, crossings } = runToEnd(t, { speedMps: speed, pauseMs: 1500, dt: 16 });
    assert.equal(s.done, true);
    assert.ok(near(s.dist, t.total));
    assert.equal(crossings, sum.floorChanges);
    const expectMs = (t.total - breakLen) / speed * 1000 + 1500 * sum.floorChanges;
    assert.ok(Math.abs(elapsed - expectMs) <= 100, `thời gian ${elapsed} ms lệch dự kiến ${expectMs} ms`);
  });
});

describe('route_walk — pointAt', () => {
  test('pointAt(0) = node đầu, pointAt(total) = node cuối; ngoài khoảng được kẹp, NaN về đầu', () => {
    for (const nodes of [FLAT, ONE_CHANGE, TWO_CHANGES]) {
      const t = buildWalkTrack(nodes);
      const p0 = pointAt(t, 0), pe = pointAt(t, t.total);
      const first = nodes[0], last = nodes[nodes.length - 1];
      assert.deepEqual([p0.x, p0.y, p0.z, p0.floorId, p0.pathIdx, p0.nodeId], [first.x, first.y, first.z, first.floorId, 0, first.id]);
      assert.deepEqual([pe.x, pe.y, pe.z, pe.floorId, pe.pathIdx, pe.nodeId], [last.x, last.y, last.z, last.floorId, nodes.length - 1, last.id]);
      assert.equal(pointAt(t, -5).pathIdx, 0);
      assert.equal(pointAt(t, t.total + 99).pathIdx, nodes.length - 1);
      assert.equal(pointAt(t, NaN).pathIdx, 0);
    }
  });

  test('nội suy giữa đoạn; tới đúng node thì pathIdx = node đó', () => {
    const t = buildWalkTrack(FLAT);
    const m = pointAt(t, 2.5);
    assert.ok(near(m.x, 1.5) && near(m.z, 2) && near(m.y, 0));
    assert.equal(m.pathIdx, 0);
    assert.equal(m.nodeId, 'a');
    assert.equal(pointAt(t, 5).pathIdx, 1);
    const q = pointAt(t, 8);
    assert.ok(near(q.x, 3) && near(q.z, 7));
    assert.equal(q.pathIdx, 1);
    assert.equal(q.floorId, 'F1');
  });

  test('trong đoạn đổi tầng trả vị trí node trước, không nội suy xuyên tầng', () => {
    const t = buildWalkTrack(ONE_CHANGE);
    const p = pointAt(t, 11); // giữa cum[1] = 10 và cum[2] = 13,6
    assert.deepEqual([p.x, p.y, p.z, p.floorId, p.pathIdx], [10, 0, 0, 'F1', 1]);
    const after = pointAt(t, 13.6 + 5);
    assert.equal(after.floorId, 'F2');
    assert.ok(near(after.z, 5) && near(after.y, 3.6));
  });
});

describe('route_walk — stepWalk', () => {
  test('pathIdx và dist đơn điệu không giảm suốt tuyến; kết thúc đúng ở node cuối', () => {
    for (const nodes of [FLAT, ONE_CHANGE, TWO_CHANGES]) {
      const t = buildWalkTrack(nodes);
      const { s, trace } = runToEnd(t, { speedMps: 7, pauseMs: 300, dt: 16 });
      for (let i = 1; i < trace.length; i++) {
        assert.ok(trace[i].dist >= trace[i - 1].dist, 'dist lùi');
        assert.ok(trace[i].pathIdx >= trace[i - 1].pathIdx, 'pathIdx lùi');
      }
      assert.equal(s.done, true);
      assert.ok(near(s.dist, t.total));
      assert.equal(trace[trace.length - 1].pathIdx, nodes.length - 1);
    }
  });

  test('dừng đúng pauseMs tại điểm đổi tầng rồi nhảy tới node tầng mới, cờ crossed đúng một khung', () => {
    const t = buildWalkTrack(ONE_CHANGE);
    // Đặt sẵn ở node b (dist = 10), ngay trước đoạn đổi tầng
    let s = syncWalkState(t, createWalkState(), 1);
    assert.equal(s.dist, 10);
    s = stepWalk(t, s, 0, { speedMps: 5, pauseMs: 1500 });
    assert.equal(s.pausing, true);
    assert.equal(s.pauseLeftMs, 1500);
    assert.equal(s.crossed, false);
    for (let i = 0; i < 14; i++) { // 14 x 100 ms = 1400 ms
      s = stepWalk(t, s, 100, { speedMps: 5, pauseMs: 1500 });
      assert.equal(s.crossed, false, `crossed sớm ở khung ${i}`);
      assert.equal(s.dist, 10, 'đứng yên khi đang dừng');
      assert.equal(pointAt(t, s.dist).floorId, 'F1');
    }
    assert.equal(s.pauseLeftMs, 100);
    s = stepWalk(t, s, 100, { speedMps: 5, pauseMs: 1500 }); // đủ 1500 ms
    assert.equal(s.crossed, true);
    assert.equal(s.pausing, false);
    assert.ok(near(s.dist, t.cum[2]));
    const p = pointAt(t, s.dist);
    assert.deepEqual([p.floorId, p.pathIdx], ['F2', 2]);
    s = stepWalk(t, s, 100, { speedMps: 5, pauseMs: 1500 });
    assert.equal(s.crossed, false, 'crossed chỉ bật ở đúng khung vượt');
    assert.ok(s.dist > t.cum[2]);
  });

  test('nhiều lần đổi tầng liên tiếp: dừng mỗi lần (hai crossed, thêm đúng 2 x pauseMs)', () => {
    const t = buildWalkTrack(TWO_CHANGES);
    const speed = 10; // 20 m đi bộ (trừ 2 cạnh đổi tầng) = 2000 ms
    const { s, elapsed, crossings } = runToEnd(t, { speedMps: speed, pauseMs: 1500, dt: 10 });
    assert.equal(s.done, true);
    assert.equal(crossings, 2);
    const expectMs = 20 / speed * 1000 + 2 * 1500;
    assert.ok(Math.abs(elapsed - expectMs) <= 30, `elapsed ${elapsed} != ${expectMs}`);
  });

  test('kẹp dt: dt lớn (tab ẩn) chỉ tiến tối đa maxDtMs; dt âm/NaN không làm chấm lùi hay nhảy', () => {
    const t = buildWalkTrack(FLAT);
    const big = stepWalk(t, createWalkState(), 10_000, { speedMps: 10 });
    assert.ok(near(big.dist, 1), `dist ${big.dist}`); // 10 m/s x 0,1 s
    const custom = stepWalk(t, createWalkState(), 10_000, { speedMps: 10, maxDtMs: 50 });
    assert.ok(near(custom.dist, 0.5));
    for (const bad of [-100, NaN, undefined, Infinity * 0]) {
      assert.equal(stepWalk(t, createWalkState(), bad, { speedMps: 10 }).dist, 0);
    }
    assert.equal(stepWalk(t, createWalkState(), 100, { speedMps: 0 }).dist, 0);
    assert.equal(stepWalk(t, createWalkState(), 100, {}).dist, 0, 'thiếu speedMps thì đứng yên, không lỗi');
  });

  test('stepWalk không sửa state cũ; sau done giữ nguyên', () => {
    const t = buildWalkTrack(FLAT);
    const s0 = createWalkState();
    const copy = { ...s0 };
    const s1 = stepWalk(t, s0, 100, { speedMps: 10 });
    assert.deepEqual(s0, copy);
    assert.notEqual(s1, s0);
    const end = runToEnd(t, { speedMps: 50 }).s;
    assert.equal(end.done, true);
    const again = stepWalk(t, end, 100, { speedMps: 50 });
    assert.equal(again.dist, end.dist);
    assert.equal(again.done, true);
    assert.equal(again.crossed, false);
  });

  test('tuyến rỗng, null, 1 node: không ném lỗi, coi như đã xong', () => {
    for (const nodes of [[], null, undefined, [N('x', 'F1', 1, 0, 1)]]) {
      const t = buildWalkTrack(nodes);
      assert.equal(t.total, 0);
      const s = stepWalk(t, createWalkState(), 100, { speedMps: 5 });
      assert.equal(s.done, true);
      assert.equal(s.dist, 0);
      const p = pointAt(t, s.dist);
      if (nodes?.length === 1) assert.deepEqual([p.x, p.z, p.pathIdx, p.nodeId], [1, 1, 0, 'x']);
      else assert.equal(p, null);
    }
  });
});

describe('route_walk — walkSpeed và syncWalkState', () => {
  test('walkSpeed = tổng/30 s, luôn nằm trong [min, max] kể cả đầu vào lạ', () => {
    assert.equal(walkSpeed(150), 5);
    assert.equal(walkSpeed(30), 2);   // 1 m/s < min
    assert.equal(walkSpeed(900), 8);  // 30 m/s > max
    for (const bad of [0, -10, NaN, undefined, Infinity]) {
      const v = walkSpeed(bad);
      assert.ok(v >= 2 && v <= 8, `walkSpeed(${bad}) = ${v}`);
    }
    for (let total = 0; total <= 1000; total += 7) {
      const v = walkSpeed(total);
      assert.ok(v >= 2 && v <= 8);
    }
    assert.equal(walkSpeed(100, { targetSec: 10, min: 1, max: 20 }), 10);
  });

  test('syncWalkState: không bao giờ lùi; tiến tới node pathIdx; tới node cuối thì done', () => {
    const t = buildWalkTrack(TWO_CHANGES);
    const ahead = { ...createWalkState(), dist: 20 };
    assert.equal(syncWalkState(t, ahead, 1), ahead, 'không lùi, trả nguyên state');
    const s2 = syncWalkState(t, createWalkState(), 2);
    assert.ok(near(s2.dist, t.cum[2]));
    assert.equal(s2.brk, 1, 'cạnh đổi tầng 1 đã qua, cạnh 2 còn lại');
    assert.equal(s2.pausing, false);
    assert.equal(s2.done, false);
    // Từ node 2 đi tiếp: dừng lần đổi tầng thứ hai
    const s3 = stepWalk(t, s2, 0, { speedMps: 5, pauseMs: 1500 });
    assert.equal(s3.pausing, true);
    const last = syncWalkState(t, createWalkState(), 99);
    assert.equal(last.done, true);
    assert.ok(near(last.dist, t.total));
  });
});

// ─── Kiểm tra tĩnh mã tích hợp (không chạy trình duyệt) ──────────────────────
// Chuẩn hóa CRLF -> LF ngay sau khi đọc (Windows có core.autocrlf=true) để indexOf('\n}\n') và regex theo dòng không lệch.
const SRC = (await readFile(new URL('../src/main.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const HTML = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const WALK_SRC = (await readFile(new URL('../src/nav/route_walk.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

function fnBody(name) {
  const start = SRC.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `không thấy hàm ${name} trong src/main.js`);
  const end = SRC.indexOf('\n}\n', start);
  assert.ok(end > start, `không xác định được thân hàm ${name}`);
  // Bỏ chú thích dòng để kiểm tra chỉ dựa trên mã thật (chú thích có thể nhắc tên hàm/cờ)
  return SRC.slice(start, end + 2).replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/\s.*$/gm, '');
}

describe('S3 chấm demo — kiểm tra tĩnh src/main.js và index.html', () => {
  test('animate(): _mfWalkTick chạy TRƯỚC controls.update(), TRƯỚC quality.shouldRender() và _mfPreRender()', () => {
    const body = fnBody('animate');
    const tick = body.indexOf('_mfWalkTick(');
    assert.ok(tick >= 0, 'animate không gọi _mfWalkTick');
    const controlsUpdate = body.indexOf('controls.update()');
    const gate = body.indexOf('quality.shouldRender()');
    const pre = body.indexOf('_mfPreRender()');
    assert.ok(tick < controlsUpdate, 'tick phải đứng trước controls.update()');
    assert.ok(controlsUpdate < gate && tick < gate, 'tick phải đứng trước cổng shouldRender');
    assert.ok(gate < pre, 'cổng shouldRender phải nằm trước _mfPreRender (tick không được đặt sau cổng)');
  });

  test('_mfWalkTick gọi quality.requestRender() mỗi khung đang đi, không dùng setAnimating', () => {
    const body = fnBody('_mfWalkTick');
    assert.match(body, /quality\.requestRender\(\)/);
    assert.doesNotMatch(body, /setAnimating/);
    assert.match(body, /MF_WALK_UI_MS/, 'chữ khoảng cách phải được làm mới có giới hạn tần suất');
  });

  test('đã gỡ nút "Đã tới mốc này": không còn _mfNextLandmark / mf-next ở main.js và index.html', () => {
    assert.doesNotMatch(SRC, /_mfNextLandmark/);
    assert.doesNotMatch(SRC, /mf-next/);
    assert.doesNotMatch(HTML, /mf-next/);
    assert.doesNotMatch(HTML, /Đã tới mốc này/);
  });

  test('có nút #mf-walk (Tạm dừng / Tiếp tục / Đi lại) và listener', () => {
    assert.match(HTML, /<button id="mf-walk" type="button" class="mf-btn-secondary"[^>]*>Tạm dừng<\/button>/);
    assert.match(SRC, /_mf\('mf-walk'\)\.addEventListener\('click', _mfWalkToggle\)/);
    const btn = fnBody('_mfWalkRenderButton');
    for (const label of ['Tạm dừng', 'Tiếp tục', 'Đi lại']) assert.ok(btn.includes(label), `thiếu nhãn ${label}`);
    assert.match(btn, /aria-label/);
  });

  test('_mfEnterNav không còn _startMockPlayback, có _mfWalkInit; mock desktop (findRoute) giữ nguyên', () => {
    const enter = fnBody('_mfEnterNav');
    assert.doesNotMatch(enter, /_startMockPlayback/);
    assert.match(enter, /_mfWalkInit\(\)/);
    assert.match(SRC, /if \(isMock\) \{ setTimeout\(startNavMode, 400\); _startMockPlayback\(\); \}/);
    assert.match(SRC, /function _startMockPlayback\(/);
  });

  test('chế độ thử (?mock=1, chấm tự đi) chỉ ở dev: isMock và MF_WALK_DEMO đều gắn import.meta.env.DEV', () => {
    assert.match(SRC, /const isMock\s*=\s*import\.meta\.env\.DEV && params\.has\('mock'\)/);
    assert.match(SRC, /const MF_WALK_DEMO = import\.meta\.env\.DEV && isMock;/);
    assert.doesNotMatch(HTML, /<div id="nav-mock-badge"[^>]*>\s*MOCK/, 'chữ MOCK chỉ được đặt bằng JS khi isMock');
    assert.doesNotMatch(HTML, /\(demo\)|di chuyển demo|Vị trí demo/, 'không còn nhãn demo hiển thị trong index.html');
  });

  test('reset/rời S3: _mfResetStand khởi tạo lại walker TRƯỚC setManual; exitNavMode xóa walker', () => {
    const reset = fnBody('_mfResetStand');
    assert.ok(reset.indexOf('_mfWalkInit()') >= 0);
    assert.ok(reset.indexOf('_mfWalkInit()') < reset.indexOf('positionProvider.setManual('));
    assert.match(fnBody('exitNavMode'), /_mfWalk = null/);
  });

  test('chấm, tuyến đã đi/còn lại và camera dùng chung điểm của walker', () => {
    assert.match(fnBody('_mfOverlayUpdate'), /_mfWalkPoint\(\)/);
    assert.match(fnBody('_mfFlyToCurrent'), /_mfWalkPoint\(\)/);
    assert.match(fnBody('_mfNavSub'), /_mfDistTo\(/);
    assert.match(fnBody('_mfRemainingText'), /_mfDistTo\(/);
    const tick = fnBody('_mfWalkTick');
    assert.match(tick, /!cameraTween/, 'không dịch camera khi tween 280 ms đang chạy');
    assert.match(tick, /controls\.target\.add\(/);
    assert.match(tick, /camera\.position\.add\(/);
    assert.match(tick, /_mfSetPathIdx\(/);
  });

  test('walker chỉ đọc vị trí: không ghi vào positionProvider, không storage/console/mạng', () => {
    for (const name of ['_mfWalkInit', '_mfWalkApplies', '_mfWalkPoint', '_mfWalkTick', '_mfWalkToggle', '_mfWalkRefreshText', '_mfWalkRenderButton']) {
      const body = fnBody(name);
      assert.doesNotMatch(body, /positionProvider\.(setManual|report|markLost|clear)\(/, `${name} ghi vào provider`);
      assert.doesNotMatch(body, /localStorage|sessionStorage|indexedDB|console\.|fetch\(|history\./, `${name} chạm storage/log/mạng`);
    }
  });

  test('route_walk.js thuần: không import, không DOM, không timer, không đồng hồ hệ thống', () => {
    assert.doesNotMatch(WALK_SRC, /^\s*import\s/m);
    assert.doesNotMatch(WALK_SRC, /\b(document|window|navigator|localStorage)\b/);
    assert.doesNotMatch(WALK_SRC, /setInterval|setTimeout|requestAnimationFrame|Date\.now|performance\.now/);
  });
});
