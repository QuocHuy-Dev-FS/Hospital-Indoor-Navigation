#!/usr/bin/env node
/**
 * build_ios.mjs — Build bản web cho app iOS (npm run build:ios).
 *
 * 1. Kiểm tra data/beacon-map.local.json (UUID thật, Git bỏ qua). Thiếu hoặc sai thì dừng.
 * 2. vite build → chép file đó vào dist/data/ → npx cap sync ios.
 * 3. Xóa file đó khỏi dist/ để dist/ không bao giờ giữ UUID thật (tránh deploy nhầm lên web).
 *
 * Bản đồ beacon chỉ còn ở ios/App/App/public/ (Git bỏ qua). `npm run build` thường không đổi.
 * Không in giá trị trong file ra màn hình.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAP_REL = 'data/beacon-map.local.json';
const KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-\d+-\d+$/;

/** Trả về danh sách lỗi của nội dung bản đồ beacon (rỗng là hợp lệ). */
export function beaconMapErrors(text) {
  let map;
  try {
    map = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return ['không phải JSON hợp lệ'];
  }
  if (!Array.isArray(map) || map.length === 0) return ['phải là một mảng có ít nhất 1 beacon'];
  const errors = [];
  map.forEach((entry, i) => {
    if (!KEY_RE.test(entry?.beaconKey ?? '')) {
      errors.push(`mục ${i + 1}: beaconKey phải có dạng <uuid chữ thường>-<major>-<minor>`);
    }
    if (typeof entry?.roomId !== 'string' || entry.roomId === '') errors.push(`mục ${i + 1}: thiếu roomId`);
  });
  return errors;
}

function run(label, script, args) {
  const result = spawnSync(process.execPath, [path.join(ROOT, script), ...args], { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${label} thất bại (mã ${result.status})`);
}

function main() {
  const source = path.join(ROOT, MAP_REL);
  if (!existsSync(source)) {
    throw new Error(`Thiếu ${MAP_REL}. File này chứa UUID thật nên không có trên GitHub; `
      + 'xin chủ dự án gửi riêng rồi đặt đúng đường dẫn (xem docs/IOS_BUILD.md).');
  }
  const errors = beaconMapErrors(readFileSync(source, 'utf8'));
  if (errors.length) throw new Error(`${MAP_REL} không hợp lệ:\n  - ${errors.join('\n  - ')}`);

  run('vite build', 'node_modules/vite/bin/vite.js', ['build']);

  const packaged = path.join(ROOT, 'dist', MAP_REL);
  try {
    mkdirSync(path.dirname(packaged), { recursive: true });
    copyFileSync(source, packaged);
    run('cap sync ios', 'node_modules/@capacitor/cli/bin/capacitor', ['sync', 'ios']);
    if (!existsSync(path.join(ROOT, 'ios/App/App/public', MAP_REL))) {
      throw new Error('cap sync không chép bản đồ beacon vào ios/App/App/public');
    }
  } finally {
    rmSync(packaged, { force: true });
  }
  console.log('\n[build:ios] Xong. Bản đồ beacon đã nằm trong ios/App/App/public (không đưa lên Git).');
  console.log('[build:ios] Bước tiếp: npx cap open ios (trên máy Mac).');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(`[build:ios] LỖI: ${e.message}`);
    process.exitCode = 1;
  }
}
