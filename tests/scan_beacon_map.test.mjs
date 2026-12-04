/**
 * Test tĩnh cho scan/index.html: trang quét beacon phải nạp bản đồ beacon
 * qua helper chung src/positioning/load_beacon_map.js (ưu tiên
 * /data/beacon-map.local.json, fallback placeholder), không fetch cứng
 * /data/beacon-map.json.
 * Đọc file HTML dạng text — không chạy trình duyệt, không dùng UUID thật.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SCAN_HTML = fileURLToPath(new URL('../scan/index.html', import.meta.url));

describe('scan/index.html — nạp bản đồ beacon', () => {
  let html = '';

  before(() => {
    html = readFileSync(SCAN_HTML, 'utf8');
  });

  it('import helper loadBeaconMap từ load_beacon_map.js', () => {
    assert.match(
      html,
      /import\s*\{\s*loadBeaconMap\s*\}\s*from\s*['"]\.\.\/src\/positioning\/load_beacon_map\.js['"]/,
      'Thiếu import loadBeaconMap từ ../src/positioning/load_beacon_map.js'
    );
  });

  it('không còn fetch cứng tới /data/beacon-map.json (placeholder)', () => {
    // Chỉ cấm lời gọi fetch(...) cứng; chuỗi trong chữ thông báo lỗi vẫn được phép.
    const hardFetch = /fetch\(\s*['"`]\/data\/beacon-map\.json['"`]/;
    assert.equal(hardFetch.test(html), false, 'Còn fetch cứng tới /data/beacon-map.json');
  });

  it('có gọi helper chung để ưu tiên bản đồ local', () => {
    // Lời gọi helper (khác với định nghĩa import) phải xuất hiện ít nhất một lần.
    const callMatches = html.match(/await\s+loadBeaconMap\s*\(/g) ?? [];
    assert.ok(callMatches.length >= 1, 'Không thấy lời gọi await loadBeaconMap()');
  });

  it('không định nghĩa lại hàm cục bộ trùng tên loadBeaconMap', () => {
    const redefined = /(?:async\s+)?function\s+loadBeaconMap\s*\(/;
    assert.equal(redefined.test(html), false, 'Hàm cục bộ loadBeaconMap trùng tên với import');
  });

  it('cả luồng "Bắt đầu quét" và luồng cầu nối đều dùng hàm nạp chung', () => {
    const calls = html.match(/await\s+loadScanBeaconMap\s*\(/g) ?? [];
    assert.ok(calls.length >= 2, `Cần ≥ 2 chỗ gọi loadScanBeaconMap (hiện ${calls.length})`);
  });

  it('không chứa UUID đầy đủ (định dạng 8-4-4-4-12 hex)', () => {
    const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    assert.equal(uuid.test(html), false, 'scan/index.html chứa chuỗi giống UUID');
  });
});
