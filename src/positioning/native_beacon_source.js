/**
 * native_beacon_source.js — Nguồn beacon trong app iOS (Capacitor), qua plugin cục bộ HinBeacon.
 * Cùng giao diện start(onAdvertisement)/stop() với RealSource của bench/beacon-source.js.
 * Trên web không gọi plugin. Không ghi log, không lưu, không gửi dữ liệu.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

const HinBeacon = registerPlugin('HinBeacon');

const KEY_RE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(\d+)-(\d+)$/i;

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

/** Danh sách UUID cần ranging, suy ra từ beaconKey "<uuid>-<major>-<minor>" của bản đồ beacon. */
export function uuidsFromBeaconMap(beaconMap) {
  const uuids = new Set();
  for (const entry of Array.isArray(beaconMap) ? beaconMap : []) {
    const m = KEY_RE.exec(entry?.beaconKey ?? '');
    if (m) uuids.add(m[1].toLowerCase());
  }
  return [...uuids];
}

/** Đổi một beacon do plugin gửi thành mẫu cho RoomResolver; trả null nếu không dùng được. */
export function toAdvertisement(beacon, now = Date.now()) {
  const { uuid, major, minor, rssi, timestamp } = beacon ?? {};
  if (typeof uuid !== 'string' || !Number.isInteger(major) || !Number.isInteger(minor)) return null;
  if (!Number.isFinite(rssi) || rssi >= 0) return null; // rssi 0 = không đo được
  return {
    beaconKey: `${uuid.toLowerCase()}-${major}-${minor}`,
    rssi,
    timestamp: Number.isFinite(timestamp) ? timestamp : now,
  };
}

const STATUS_MESSAGES = {
  prompt: 'Hãy chọn "Cho phép khi dùng ứng dụng" để app dò được beacon.',
  denied: 'App chưa được phép dùng vị trí. Vào Cài đặt > Quyền riêng tư & Bảo mật > Dịch vụ định vị: bật dịch vụ, chọn app và chọn "Khi dùng ứng dụng".',
  restricted: 'Thiết bị đang hạn chế dịch vụ vị trí nên app không dò được beacon.',
  reducedAccuracy: 'Hãy bật "Vị trí chính xác": Cài đặt > Quyền riêng tư & Bảo mật > Dịch vụ định vị > chọn app > Vị trí chính xác.',
  unavailable: 'Chưa dò được beacon. Kiểm tra Bluetooth đang bật rồi mở lại app. Nếu vẫn báo như vậy, có thể thiết bị này không hỗ trợ dò beacon.',
  error: 'Không dò được beacon. Kiểm tra Bluetooth đang bật rồi mở lại app.',
};

/** Thông báo tiếng Việt cho trạng thái của plugin; null khi mọi thứ bình thường. */
export function nativeStatusMessage(status) {
  const message = STATUS_MESSAGES[status?.state];
  if (!message) return null;
  return Number.isInteger(status.code) ? `${message} (mã lỗi ${status.code})` : message;
}

export class NativeSource {
  /**
   * @param {object} options
   * @param {string[]} options.uuids       — UUID cần ranging
   * @param {function} [options.onStatus]  — nhận { state, ranging, code? }
   * @param {object}   [options.plugin]    — thay bằng mock khi kiểm thử
   * @param {function} [options.isNative]  — thay khi kiểm thử
   */
  constructor({ uuids = [], onStatus, plugin = HinBeacon, isNative = isNativeApp } = {}) {
    this.type = 'native';
    this._uuids = uuids;
    this._onStatus = onStatus;
    this._plugin = plugin;
    this._isNative = isNative;
    this._handles = [];
    this._running = false;
    this._state = null;
  }

  async start(onAdvertisement) {
    if (!this._isNative()) throw new Error('NO_NATIVE: Chỉ đọc beacon native trong ứng dụng iOS.');
    if (this._uuids.length === 0) throw new Error('NO_UUID: Bản đồ beacon không có khóa hợp lệ.');
    this._running = true;

    await this._listen('beacons', (event) => {
      if (!this._running) return;
      // Đang báo lỗi mà lại đọc được beacon thì xóa báo lỗi.
      if (this._state === 'error') this._status({ state: 'ready', ranging: true });
      for (const beacon of event?.beacons ?? []) {
        const advertisement = toAdvertisement(beacon);
        if (advertisement) onAdvertisement(advertisement);
      }
    });
    await this._listen('status', (status) => { if (this._running) this._status(status); });
    if (!this._running) return;

    const status = await this._plugin.startRanging({ uuids: this._uuids });
    if (this._running) this._status(status);
  }

  async stop() {
    const wasRunning = this._running;
    this._running = false;
    const handles = this._handles.splice(0);
    await Promise.all(handles.map((h) => h.remove()));
    if (wasRunning) await this._plugin.stopRanging().catch(() => {});
  }

  async _listen(eventName, handler) {
    if (!this._running) return;
    const handle = await this._plugin.addListener(eventName, handler);
    if (this._running) this._handles.push(handle);
    else await handle.remove(); // stop() được gọi trong lúc đang đăng ký
  }

  _status(status) {
    this._state = status?.state ?? null;
    this._onStatus?.(status);
  }
}
