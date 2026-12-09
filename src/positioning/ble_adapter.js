/**
 * BLE Adapter — nối nguồn beacon + RoomResolver từ bench/ vào app chính.
 * Web: RealSource (Web Bluetooth), kích hoạt bằng import động khi URL có ?beacon=real.
 * App iOS: NativeSource (plugin HinBeacon), tự bật.
 *
 * API:
 *   start(beaconMap, onRoom, options) → void
 *   stop()                            → void
 *
 * onRoom({ roomId, roomName, status }) được gọi khi kết quả thay đổi.
 * status: 'near-room' | 'lost' | 'uncertain'
 *
 * options chỉ dùng trong app iOS:
 *   onAlive({ roomId })  — vẫn đang ở phòng vừa báo (để vị trí không bị coi là cũ)
 *   onStatus(status)     — quyền và trạng thái ranging từ plugin
 *   nativeSource         — thay nguồn khi kiểm thử
 */
import { isNativeApp, NativeSource, uuidsFromBeaconMap } from './native_beacon_source.js';

const LOST_TICK_MS = 1000;

let _realSrc       = null;
let _resolver      = null;
let _resolveTimer  = null;
let _lastStatus    = null;
let _onRoom        = null;
let _native        = false;
let _onAlive       = null;
let _lostTimer     = null;
let _lastSampleAt  = 0;

export async function start(beaconMap, onRoom, { onAlive, onStatus, nativeSource } = {}) {
  if (_realSrc) stop();

  _onRoom = onRoom;

  const { RoomResolver, DEFAULT_PARAMS } = await import('../../bench/room-resolver.js');

  _resolver = new RoomResolver(beaconMap);

  _native = !!nativeSource || isNativeApp();
  if (_native) {
    _onAlive = onAlive ?? null;
    _realSrc = nativeSource ?? new NativeSource({ uuids: uuidsFromBeaconMap(beaconMap), onStatus });
    // Beacon tắt thì không còn mẫu nào đến để gọi resolve: tự gọi khi mọi mẫu đã hết hạn.
    _lostTimer = setInterval(() => {
      if (_lastSampleAt && Date.now() - _lastSampleAt > DEFAULT_PARAMS.sampleTTL_ms) _runResolve();
    }, LOST_TICK_MS);
  } else {
    const { RealSource } = await import('../../bench/beacon-source.js');
    _realSrc = new RealSource();
  }
  const source = _realSrc;
  try {
    await source.start(_onAdvertisement);
  } catch (error) {
    // Chỉ app iOS: khởi động hỏng thì không để lại đồng hồ, listener hay nguồn dở dang.
    if (_native && _realSrc === source) {
      _realSrc = null;
      stop();
      try { await source.stop(); } catch { /* giữ lỗi khởi động làm lỗi chính */ }
    }
    throw error;
  }
}

export function stop() {
  _realSrc?.stop();
  _realSrc = null;
  clearTimeout(_resolveTimer);
  clearInterval(_lostTimer);
  _resolveTimer = null;
  _lostTimer    = null;
  _resolver     = null;
  _lastStatus   = null;
  _onRoom       = null;
  _onAlive      = null;
  _native       = false;
  _lastSampleAt = 0;
}

function _onAdvertisement(ev) {
  if (!_resolver) return;
  _resolver.addSample(ev.beaconKey, ev.rssi, ev.timestamp);
  if (_native) {
    _lastSampleAt = Date.now();
    // Nhiều nhóm UUID gửi lệch nhau: không dời lịch đã hẹn, tránh resolve bị hoãn mãi.
    if (_resolveTimer === null) _resolveTimer = setTimeout(_runResolve, 500);
    return;
  }
  clearTimeout(_resolveTimer);
  _resolveTimer = setTimeout(_runResolve, 500);
}

function _runResolve() {
  _resolveTimer = null;
  if (!_resolver || !_onRoom) return;
  const result = _resolver.resolve();
  const key = result.status + ':' + (result.roomId ?? '');
  if (key === _lastStatus) {
    if (_native && result.status === 'near-room') _onAlive?.({ roomId: result.roomId });
    return;
  }
  _lastStatus = key;
  _onRoom({ roomId: result.roomId, roomName: result.roomName, status: result.status });
}
