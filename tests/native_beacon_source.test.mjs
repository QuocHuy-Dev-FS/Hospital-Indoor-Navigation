/**
 * native_beacon_source.test.mjs — Nguồn beacon trong app iOS (plugin giả), đường native
 * của ble_adapter, gia hạn vị trí, bước build:ios và kiểm tra tĩnh project iOS.
 * UUID trong file này là giá trị giả.
 */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

import {
  beaconMapProblem, NativeSource, nativeStatusMessage, toAdvertisement, uuidsFromBeaconMap,
} from '../src/positioning/native_beacon_source.js';
import * as adapter from '../src/positioning/ble_adapter.js';
import { createPositionProvider, STALE_MS } from '../src/positioning/position_provider.js';
import { beaconMapErrors } from '../tools/build_ios.mjs';

const UUID = '00000000-aaaa-bbbb-cccc-000000000001';
const KEY = `${UUID}-1-2`;
const MAP = [{ beaconKey: KEY, roomId: 'F1_R001', roomName: 'Phòng thử' }];
const beacon = (over = {}) => ({
  uuid: UUID.toUpperCase(), major: 1, minor: 2, rssi: -60, proximity: 'near', accuracy: 1.2, timestamp: 1000, ...over,
});

function mockPlugin() {
  const calls = [];
  const listeners = new Map();
  return {
    calls,
    listeners,
    emit(name, payload) { listeners.get(name)?.(payload); },
    async addListener(name, handler) {
      calls.push(`addListener:${name}`);
      listeners.set(name, handler);
      return { remove: async () => { calls.push(`remove:${name}`); listeners.delete(name); } };
    },
    async startRanging(options) { calls.push('startRanging'); this.options = options; return { state: 'prompt', ranging: false }; },
    async stopRanging() { calls.push('stopRanging'); },
  };
}

test('beaconKey dạng <uuid chữ thường>-<major>-<minor>, giữ rssi và timestamp', () => {
  assert.deepEqual(toAdvertisement(beacon()), { beaconKey: KEY, rssi: -60, timestamp: 1000 });
  assert.equal(toAdvertisement(beacon({ timestamp: undefined }), 5000).timestamp, 5000);
});

test('bỏ mẫu rssi 0 hoặc thiếu dữ liệu', () => {
  assert.equal(toAdvertisement(beacon({ rssi: 0 })), null);
  assert.equal(toAdvertisement(beacon({ rssi: undefined })), null);
  assert.equal(toAdvertisement(beacon({ major: undefined })), null);
  assert.equal(toAdvertisement(null), null);
});

test('UUID cần ranging suy từ beaconKey, gộp trùng, bỏ khóa không hợp lệ', () => {
  const map = [
    { beaconKey: KEY }, { beaconKey: `${UUID}-1-3` },
    { beaconKey: 'PLACEHOLDER-uuid-1-1' }, {},
  ];
  assert.deepEqual(uuidsFromBeaconMap(map), [UUID]);
  assert.deepEqual(uuidsFromBeaconMap(null), []);
});

test('start đăng ký sự kiện, gọi startRanging và chỉ chuyển mẫu hợp lệ', async () => {
  const plugin = mockPlugin();
  const states = [];
  const got = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true, onStatus: (s) => states.push(s.state) });
  await src.start((ev) => got.push(ev));
  assert.deepEqual(plugin.options, { uuids: [UUID] });
  plugin.emit('beacons', { beacons: [beacon(), beacon({ minor: 3, rssi: 0 })] });
  assert.deepEqual(got.map((e) => e.beaconKey), [KEY]);
  plugin.emit('status', { state: 'error', ranging: true, code: 16 });
  plugin.emit('beacons', { beacons: [beacon()] });
  assert.deepEqual(states, ['prompt', 'error', 'ready']);
});

test('stop gỡ listener, dừng ranging và không chuyển mẫu nữa', async () => {
  const plugin = mockPlugin();
  const got = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  await src.start((ev) => got.push(ev));
  const handler = plugin.listeners.get('beacons');
  await src.stop();
  assert.equal(plugin.listeners.size, 0);
  assert.ok(plugin.calls.includes('remove:beacons') && plugin.calls.includes('remove:status'));
  assert.equal(plugin.calls.at(-1), 'stopRanging');
  handler({ beacons: [beacon()] });
  assert.equal(got.length, 0);
});

test('stop trong lúc đang start vẫn gỡ listener và không bắt đầu ranging', async () => {
  const plugin = mockPlugin();
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  const starting = src.start(() => {});
  await src.stop();
  await starting;
  assert.equal(plugin.listeners.size, 0);
  assert.ok(!plugin.calls.includes('startRanging'));
});

test('trên web (không phải app) không gọi plugin', async () => {
  const plugin = mockPlugin();
  const src = new NativeSource({ uuids: [UUID], plugin }); // isNative mặc định: Capacitor trong Node là web
  await assert.rejects(src.start(() => {}), /NO_NATIVE/);
  await src.stop();
  assert.deepEqual(plugin.calls, []);
});

test('thông báo tiếng Việt cho từ chối quyền và tắt Vị trí chính xác', () => {
  assert.match(nativeStatusMessage({ state: 'denied' }), /Dịch vụ định vị/);
  assert.match(nativeStatusMessage({ state: 'reducedAccuracy' }), /Vị trí chính xác/);
  assert.match(nativeStatusMessage({ state: 'error', code: 16 }), /mã lỗi 16/);
  assert.equal(nativeStatusMessage({ state: 'ready' }), null);
});

test('unavailable: bảo kiểm tra Bluetooth và mở lại app trước, rồi mới nói đến thiết bị không hỗ trợ', () => {
  assert.match(
    nativeStatusMessage({ state: 'unavailable' }),
    /Bluetooth.*mở lại app.*có thể thiết bị này không hỗ trợ/,
  );
});

test('bluetoothOff: thông báo tiếng Việt có cách bật lại, không chứa UUID/Major/Minor', () => {
  const message = nativeStatusMessage({ state: 'bluetoothOff', ranging: false });
  assert.match(message, /Bluetooth.*tắt/);
  assert.match(message, /Cài đặt > Bluetooth/);
  assert.ok(!message.includes(UUID));
  assert.equal(nativeStatusMessage({ state: 'ready', ranging: true }), null); // bật lại thì thông báo biến mất
});

test('mỗi trạng thái quyền/Bluetooth có đúng một thông báo tiếng Việt, khác nhau', () => {
  const states = ['prompt', 'denied', 'restricted', 'reducedAccuracy', 'bluetoothOff', 'unavailable', 'error'];
  const messages = states.map((state) => nativeStatusMessage({ state }));
  messages.forEach((m, i) => assert.ok(typeof m === 'string' && m.length > 20, states[i]));
  assert.equal(new Set(messages).size, states.length);
});

test('UUID rỗng: NO_UUID rõ ràng, không gọi plugin, không crash', async () => {
  const plugin = mockPlugin();
  const src = new NativeSource({ uuids: [], plugin, isNative: () => true });
  await assert.rejects(src.start(() => {}), /NO_UUID.*npm run build:ios/s);
  await src.stop();
  assert.deepEqual(plugin.calls.filter((c) => c !== 'stopRanging'), []);
});

test('bản đồ thiếu, sai định dạng hoặc không có khóa hợp lệ: báo tiếng Việt, không ném lỗi', () => {
  for (const bad of [undefined, null, [], {}, 'x', 42]) {
    assert.match(beaconMapProblem(bad), /không có bản đồ beacon/, String(bad));
  }
  const noKey = beaconMapProblem([{ beaconKey: 'GIA-TRI-BI-MAT' }, { roomId: 'F1_R001' }, null]);
  assert.match(noKey, /không có khóa hợp lệ/);
  assert.ok(!noKey.includes('GIA-TRI-BI-MAT'));
  assert.equal(beaconMapProblem(MAP), null);
});

test('start gọi hai lần liên tiếp không đăng ký listener trùng', async () => {
  const plugin = mockPlugin();
  const got = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  await Promise.all([src.start((e) => got.push(e)), src.start((e) => got.push(e))]);
  await src.start((e) => got.push(e));
  assert.equal(plugin.calls.filter((c) => c === 'addListener:beacons').length, 1);
  assert.equal(plugin.calls.filter((c) => c === 'addListener:status').length, 1);
  assert.equal(plugin.calls.filter((c) => c === 'startRanging').length, 1);
  plugin.emit('beacons', { beacons: [beacon()] });
  assert.equal(got.length, 1, 'một mẫu không được chuyển hai lần');
});

test('start → stop → start nhiều lần không rò listener, mỗi mẫu chỉ chuyển một lần', async () => {
  const plugin = mockPlugin();
  const got = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  for (let i = 0; i < 5; i += 1) {
    await src.start((e) => got.push(e));
    await src.stop();
  }
  assert.equal(plugin.listeners.size, 0);
  await src.start((e) => got.push(e));
  assert.equal(plugin.listeners.size, 2);
  plugin.emit('beacons', { beacons: [beacon()] });
  assert.equal(got.length, 1);
  await src.stop();
  assert.equal(plugin.listeners.size, 0);
  const adds = plugin.calls.filter((c) => c.startsWith('addListener')).length;
  const removes = plugin.calls.filter((c) => c.startsWith('remove')).length;
  assert.equal(adds, removes, 'số listener thêm = số listener gỡ');
});

test('stop rồi start ngay (không đợi stop): stopRanging cũ không chen vào sau startRanging mới', async () => {
  const plugin = mockPlugin();
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  await src.start(() => {});
  src.stop(); // không await
  await src.start(() => {});
  assert.equal(plugin.calls.at(-1), 'startRanging');
  assert.equal(plugin.calls.filter((c) => c === 'stopRanging').length, 1);
  assert.equal(plugin.listeners.size, 2);
  await src.stop();
});

test('startRanging lỗi: tự dọn listener, ném lại đúng lỗi, thử lại được', async () => {
  const plugin = mockPlugin();
  const failure = new Error('RANGING_FAILED');
  const start = plugin.startRanging;
  plugin.startRanging = async () => { throw failure; };
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  await assert.rejects(src.start(() => {}), (e) => e === failure);
  assert.equal(plugin.listeners.size, 0);
  plugin.startRanging = start;
  await src.start(() => {});
  assert.equal(plugin.listeners.size, 2);
  await src.stop();
});

test('UUID chưa khai báo bị bỏ qua im lặng, UUID đã khai báo vẫn qua (không phân biệt hoa/thường)', async () => {
  const plugin = mockPlugin();
  const got = [];
  const statuses = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true, onStatus: (s) => statuses.push(s) });
  await src.start((e) => got.push(e));
  statuses.length = 0;
  const stranger = '00000000-ffff-eeee-dddd-00000000ffff';
  plugin.emit('beacons', { beacons: [beacon({ uuid: stranger }), beacon({ uuid: undefined }), beacon({ uuid: 7 }), beacon()] });
  assert.deepEqual(got.map((e) => e.beaconKey), [KEY]);
  assert.deepEqual(statuses, [], 'không báo lỗi hay trạng thái nào vì UUID lạ');
});

test('trạng thái bluetoothOff chuyển tới onStatus nguyên vẹn, rồi ready khi bật lại', async () => {
  const plugin = mockPlugin();
  const states = [];
  const src = new NativeSource({ uuids: [UUID], plugin, isNative: () => true, onStatus: (s) => states.push(s) });
  await src.start(() => {});
  plugin.emit('status', { state: 'bluetoothOff', ranging: false });
  plugin.emit('status', { state: 'ready', ranging: true });
  assert.deepEqual(states.map((s) => s.state), ['prompt', 'bluetoothOff', 'ready']);
  assert.ok(!JSON.stringify(states).includes(UUID));
  assert.equal(nativeStatusMessage(states[2]), null);
});

// ─── Đường native của ble_adapter (đồng hồ giả) ────────────────────────────────

async function withAdapter(run) {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const rooms = [];
  let alive = 0;
  let emit;
  const nativeSource = { async start(cb) { emit = cb; }, stop() {} };
  try {
    await adapter.start(MAP, (r) => rooms.push(r.status), { nativeSource, onAlive: () => { alive += 1; } });
    const advance = (ms) => { for (let t = 0; t < ms; t += 100) mock.timers.tick(100); };
    run({
      rooms,
      advance,
      alive: () => alive,
      sample: () => emit({ beaconKey: KEY, rssi: -60, timestamp: Date.now() }),
    });
  } finally {
    adapter.stop();
    mock.timers.reset();
  }
}

test('đứng yên: near-room một lần, sau đó gia hạn; beacon tắt thì lost đúng một lần', async () => {
  await withAdapter(({ rooms, advance, alive, sample }) => {
    for (let i = 0; i < 20; i += 1) { sample(); advance(1000); }
    assert.deepEqual(rooms, ['uncertain', 'near-room']);
    assert.ok(alive() >= 15, `alive=${alive()}`);

    const before = alive();
    advance(9000);
    assert.deepEqual(rooms, ['uncertain', 'near-room']);
    advance(4000);
    assert.deepEqual(rooms, ['uncertain', 'near-room', 'lost']);
    advance(20_000);
    assert.deepEqual(rooms, ['uncertain', 'near-room', 'lost']);
    assert.equal(alive(), before);
  });
});

test('khởi động native hỏng: dọn đồng hồ, listener, nguồn rồi ném lại đúng lỗi', async () => {
  const setSpy = mock.method(globalThis, 'setInterval');
  const clearSpy = mock.method(globalThis, 'clearInterval');
  const failure = new Error('RANGING_FAILED');
  const plugin = mockPlugin();
  plugin.startRanging = async function startRanging() {
    this.emit('beacons', { beacons: [beacon()] }); // mẫu đến trước khi lệnh báo lỗi
    throw failure;
  };
  const rooms = [];
  const nativeSource = new NativeSource({ uuids: [UUID], plugin, isNative: () => true });
  try {
    await assert.rejects(
      adapter.start(MAP, (r) => rooms.push(r.status), { nativeSource }),
      (error) => error === failure,
    );
    assert.equal(setSpy.mock.callCount(), 1);
    const interval = setSpy.mock.calls[0].result;
    assert.ok(clearSpy.mock.calls.some((call) => call.arguments[0] === interval), 'chưa dọn đồng hồ lost');
    assert.equal(plugin.listeners.size, 0);
    assert.equal(plugin.calls.filter((c) => c === 'stopRanging').length, 1);
    await new Promise((resolve) => { setTimeout(resolve, 700); }); // quá hạn resolve 500 ms
    assert.deepEqual(rooms, []);
    adapter.stop();
    assert.equal(plugin.calls.filter((c) => c === 'stopRanging').length, 1, 'nguồn đã bỏ không bị dừng lại lần nữa');
  } finally {
    adapter.stop();
    mock.restoreAll();
  }
});

test('mẫu đến dày hơn 500 ms (nhiều nhóm UUID) không làm resolve bị hoãn mãi', async () => {
  await withAdapter(({ rooms, advance, sample }) => {
    for (let i = 0; i < 15; i += 1) { sample(); advance(200); }
    assert.ok(rooms.includes('near-room'), rooms.join(','));
  });
});

test('touch giữ vị trí beacon không bị cũ và không phát lại khi không đổi', () => {
  let now = 0;
  const provider = createPositionProvider({ now: () => now });
  let events = 0;
  provider.subscribe(() => { events += 1; });
  provider.report({ source: 'native', roomId: 'F1_R001', confidence: 1 });
  for (let i = 0; i < 5; i += 1) { now += STALE_MS - 1000; provider.touch('native'); }
  assert.equal(provider.isReliable(), true);
  assert.equal(events, 1);

  now += STALE_MS + 1;
  provider.refresh();
  assert.equal(provider.isReliable(), false);
  provider.touch('native');
  assert.equal(provider.isReliable(), true);

  provider.markLost('native');
  provider.touch('native');
  assert.equal(provider.isReliable(), false);
});

// ─── build:ios và project iOS ─────────────────────────────────────────────────

test('build:ios từ chối bản đồ beacon sai mà không in giá trị', () => {
  assert.deepEqual(beaconMapErrors(JSON.stringify(MAP)), []);
  assert.equal(beaconMapErrors('{').length, 1);
  assert.equal(beaconMapErrors('[]').length, 1);
  const errors = beaconMapErrors(JSON.stringify([{ beaconKey: 'GIA-TRI-BI-MAT', roomId: '' }]));
  assert.equal(errors.length, 2);
  assert.ok(!errors.join(' ').includes('GIA-TRI-BI-MAT'));
});

test('bản đồ beacon thật không nằm trong danh sách đóng gói của bản web', () => {
  const vite = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
  assert.ok(!vite.includes('beacon-map'));
});

test('project iOS: plugin có trong Xcode, đăng ký qua MainViewController, không chạy nền', () => {
  const read = (rel) => readFileSync(new URL(`../ios/App/${rel}`, import.meta.url), 'utf8');
  const project = read('App.xcodeproj/project.pbxproj');
  for (const file of ['HinBeaconPlugin.swift', 'MainViewController.swift']) {
    const name = file.replace('.', '\\.');
    assert.match(project, new RegExp(`/\\* ${name} in Sources \\*/ = \\{isa = PBXBuildFile;`), `${file}: PBXBuildFile`);
    assert.match(project, new RegExp(`/\\* ${name} \\*/ = \\{isa = PBXFileReference;`), `${file}: PBXFileReference`);
    assert.match(project, new RegExp(`^\\s+\\w+ /\\* ${name} \\*/,`, 'm'), `${file}: group App`);
    assert.match(project, new RegExp(`^\\s+\\w+ /\\* ${name} in Sources \\*/,`, 'm'), `${file}: Sources build phase`);
  }
  assert.match(read('App/SceneDelegate.swift'), /rootViewController = MainViewController\(\)/);
  assert.match(read('App/MainViewController.swift'), /registerPluginInstance\(HinBeaconPlugin\(\)\)/);
  assert.match(read('App/Base.lproj/Main.storyboard'), /customClass="MainViewController"/);
  const plist = read('App/Info.plist');
  assert.match(plist, /NSLocationWhenInUseUsageDescription/);
  assert.match(plist, /UIApplicationSceneManifest/);
  assert.doesNotMatch(plist, /UIBackgroundModes|UISceneStoryboardFile/);
});


test('Bluetooth: Swift và JS dùng cùng tên trạng thái bluetoothOff; chỉ đọc trạng thái, không quét/kết nối', () => {
  const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
  const swift = read('ios/App/App/HinBeaconPlugin.swift');
  assert.match(swift, /import CoreBluetooth/);
  assert.match(swift, /"bluetoothOff"/);
  assert.match(swift, /centralManagerDidUpdateState/);
  assert.match(swift, /CBCentralManagerOptionShowPowerAlertKey: false/);
  assert.doesNotMatch(swift, /scanForPeripherals|\.connect\(|retrievePeripherals|CBCentralManagerOptionRestoreIdentifierKey/);
  assert.match(read('src/positioning/native_beacon_source.js'), /bluetoothOff:/);
  const plist = read('ios/App/App/Info.plist');
  assert.match(plist, /NSBluetoothAlwaysUsageDescription<\/key>\s*<string>[^<]*Bluetooth[^<]*<\/string>/);
  assert.doesNotMatch(plist, /bluetooth-central|bluetooth-peripheral/);
});

test('B6: mã quét beacon không ghi console/log và capacitor.config giữ loggingBehavior "none"', () => {
  const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
  for (const file of ['src/positioning/native_beacon_source.js', 'src/positioning/beacon_diag.js']) {
    assert.doesNotMatch(read(file), /console\.|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon/, file);
  }
  assert.doesNotMatch(read('ios/App/App/HinBeaconPlugin.swift'), /\bprint\(|NSLog|os_log|Logger\(|debugPrint|dump\(/);
  assert.equal(JSON.parse(read('capacitor.config.json')).loggingBehavior, 'none');
});
