#!/usr/bin/env node
// DỰ PHÒNG: biểu tượng chính thức dùng logo bệnh viện, sinh bởi tools/gen_app_icons.ps1 (từ 2026-12-04).
// Sinh biểu tượng ứng dụng trung tính (nền teal, chữ thập trắng, không chữ, không logo)
// bằng Node thuần: tự ghi PNG (IHDR/IDAT/IEND + CRC) và nén bằng node:zlib.
// Chạy: node tools/gen_app_icons.mjs  → ghi vào public/icons/
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'icons');

const BG = [0x0d, 0x7a, 0x6e]; // teal thương hiệu #0d7a6e
const FG = [0xff, 0xff, 0xff];

export const ICONS = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([len, typeAndData, crc]);
}

// Chữ thập: hai thanh chồng nhau, cạnh dài 60% và bề rộng 20% kích thước, căn giữa.
function inCross(x, y) {
  const arm = 0.3, half = 0.1; // tọa độ chuẩn hóa quanh tâm (0..1)
  const dx = Math.abs(x - 0.5), dy = Math.abs(y - 0.5);
  return (dx <= half && dy <= arm) || (dy <= half && dx <= arm);
}

export function renderIcon(size) {
  const SS = 4; // siêu lấy mẫu 4×4 để mép mịn
  const rowLen = 1 + size * 3; // byte lọc + RGB
  const raw = Buffer.alloc(rowLen * size);
  for (let py = 0; py < size; py++) {
    raw[py * rowLen] = 0; // filter: None
    for (let px = 0; px < size; px++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          if (inCross((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size)) hit++;
        }
      }
      const t = hit / (SS * SS);
      const o = py * rowLen + 1 + px * 3;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(BG[i] * (1 - t) + FG[i] * t);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const { file, size } of ICONS) {
    const png = renderIcon(size);
    writeFileSync(join(OUT_DIR, file), png);
    console.log(`Đã ghi public/icons/${file} (${size}×${size}, ${png.length} byte)`);
  }
}
