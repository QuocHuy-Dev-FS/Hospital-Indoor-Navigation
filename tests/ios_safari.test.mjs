/**
 * ios_safari.test.mjs — Test tĩnh cho bản dùng thử trên iPhone Safari:
 * thẻ head, web manifest, biểu tượng PNG, chặn BLE khi thiếu Web Bluetooth, emit trong vite.config.js.
 */
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const HTML = read('index.html');
const SRC = read('src/main.js');
const VITE = read('vite.config.js');

test('index.html có manifest, apple-touch-icon và thẻ web app cho iOS', () => {
  assert.match(HTML, /<link rel="manifest" href="\/app\.webmanifest"/);
  assert.match(HTML, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
  assert.match(HTML, /<meta name="apple-mobile-web-app-title" content="Bản đồ 7A"/);
  assert.match(HTML, /<meta name="apple-mobile-web-app-capable" content="yes"/);
});

test('public/app.webmanifest hợp lệ, đủ trường và icon trỏ tới file có thật', () => {
  const m = JSON.parse(read('public/app.webmanifest'));
  assert.equal(m.name, 'Bản đồ Bệnh viện Quân y 7A');
  assert.ok(typeof m.short_name === 'string' && m.short_name.length > 0 && m.short_name.length <= 12);
  assert.equal(m.lang, 'vi');
  assert.equal(m.start_url, '/');
  assert.equal(m.scope, '/');
  assert.equal(m.display, 'standalone');
  const themeColor = HTML.match(/<meta name="theme-color" content="([^"]+)"/)?.[1];
  assert.ok(themeColor, 'index.html thiếu theme-color');
  assert.equal(m.theme_color, themeColor);
  // Nền màn khởi động trắng, khớp nền biểu tượng logo (quyết định 2026-12-04).
  assert.equal(m.background_color, '#ffffff');
  const sizes = m.icons.map((i) => i.sizes).sort();
  assert.deepEqual(sizes, ['192x192', '512x512']);
  for (const icon of m.icons) {
    assert.equal(icon.type, 'image/png');
    assert.ok(icon.src.startsWith('/'), icon.src);
    assert.ok(existsSync(new URL(`../public${icon.src}`, import.meta.url)), `thiếu ${icon.src}`);
  }
});

test('3 biểu tượng PNG có chữ ký PNG và IHDR đúng kích thước', () => {
  const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
    const buf = readFileSync(new URL(`../public/icons/${file}`, import.meta.url));
    assert.ok(buf.subarray(0, 8).equals(SIG), `${file}: sai chữ ký PNG`);
    assert.equal(buf.toString('ascii', 12, 16), 'IHDR', `${file}: chunk đầu không phải IHDR`);
    assert.equal(buf.readUInt32BE(16), size, `${file}: sai chiều rộng`);
    assert.equal(buf.readUInt32BE(20), size, `${file}: sai chiều cao`);
  }
});

test('_startBLEAdapter kiểm Web Bluetooth trước khi import ble_adapter.js', () => {
  const start = SRC.indexOf('async function _startBLEAdapter()');
  assert.ok(start >= 0, 'không thấy _startBLEAdapter');
  const body = SRC.slice(start);
  const check = body.indexOf("'bluetooth' in navigator");
  const imp = body.indexOf("import('./positioning/ble_adapter.js')");
  assert.ok(check >= 0, 'thiếu kiểm tra bluetooth in navigator');
  assert.ok(imp >= 0, 'thiếu import ble_adapter.js');
  assert.ok(check < imp, 'kiểm tra phải đứng trước import adapter');
  assert.match(body.slice(check, imp), /return;/);
});

test('vite.config.js emit app.webmanifest và icons/ vào bản build', () => {
  assert.match(VITE, /'app\.webmanifest'/);
  assert.match(VITE, /`icons\/\$\{/);
  for (const n of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) assert.ok(VITE.includes(`'${n}'`), n);
  assert.match(VITE, /copyPublicDir:\s*false/);
});

test('vite.config.js emit logo và ảnh trang chào brand/*.jpg mà index.html trỏ tới', () => {
  assert.match(VITE, /`brand\/\$\{/);
  for (const n of ['quan-y-7a-logo.jpg', 'quan-y-7a-care.jpg']) {
    assert.ok(VITE.includes(`'${n}'`), `vite.config.js chưa emit ${n}`);
    assert.ok(existsSync(new URL(`../public/brand/${n}`, import.meta.url)), `thiếu public/brand/${n}`);
    assert.ok(HTML.includes(`/brand/${n}`), `index.html không trỏ tới ${n}`);
  }
});
