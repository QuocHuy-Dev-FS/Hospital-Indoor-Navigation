import os from 'os';
import { spawn } from 'child_process';
import process from 'process';
import { fileURLToPath } from 'url';
import path from 'path';
import { ensureDevCert } from './dev_cert.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

// Resolve vite binary relative to project so it works without PATH
const viteBin = path.join(projectRoot, 'node_modules', '.bin', 'vite');

// --https (npm run dev:https): cần cho cảm biến hướng trên điện thoại.
// Dùng cổng riêng để không đụng server HTTP đang chạy ở 5173.
const useHttps = process.argv.includes('--https');
const scheme = useHttps ? 'https' : 'http';

// Port: env PORT → vite.config default 5173 (HTTPS: 5443)
const PORT = parseInt(process.env.PORT || (useHttps ? '5443' : '5173'), 10);

// Skip virtual/tunnel adapters (Windows names)
const VIRTUAL_RE = /vEthernet|WSL|VirtualBox|VMware|Docker|Loopback|Virtual|Pseudo/i;

function getLanIPs() {
  const ifaces = os.networkInterfaces();
  const result = [];
  for (const [name, addrs] of Object.entries(ifaces)) {
    if (VIRTUAL_RE.test(name)) continue;
    for (const addr of (addrs || [])) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      const ip = addr.address;
      const isPrivate =
        ip.startsWith('192.168.') ||
        ip.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
      if (isPrivate) result.push(ip);
    }
  }
  return result;
}

const ips = getLanIPs();

let env = process.env;
let viteArgs = '--host 0.0.0.0';
if (useHttps) {
  try {
    const { dir, created } = ensureDevCert(ips);
    env = { ...process.env, HIN_HTTPS_DIR: dir };
    viteArgs += ` --port ${PORT} --strictPort`;
    console.log('');
    console.log(`  Chứng chỉ tự ký ${created ? 'vừa tạo' : 'dùng lại'} tại: ${dir}`);
  } catch (err) {
    console.error('  [LỖI] Không tạo được chứng chỉ HTTPS: ' + err.message);
    process.exit(1);
  }
}

console.log('');
console.log(`  Local:   ${scheme}://localhost:${PORT}`);
if (ips.length > 0) {
  for (const ip of ips) {
    console.log(`  Network: ${scheme}://${ip}:${PORT}   ← mở link này trên điện thoại cùng Wi-Fi`);
  }
} else {
  console.warn('  [CẢNH BÁO] Không tìm thấy địa chỉ IP LAN. Kiểm tra kết nối Wi-Fi.');
  console.warn('             Server vẫn khởi động, nhưng điện thoại có thể không truy cập được.');
}
if (useHttps) {
  console.log('');
  console.log('  iPhone (Safari), lần đầu: màn hình cảnh báo chứng chỉ → "Hiện chi tiết" (Show Details)');
  console.log('  → "truy cập trang web này" (visit this website). Rồi mở bản đồ, bấm nút la bàn, chọn Cho phép.');
} else {
  console.log('');
  console.log('  Lưu ý: link http này KHÔNG dùng được la bàn / xoay theo hướng trên điện thoại.');
  console.log('  Muốn thử xoay bản đồ: chạy "npm run dev:https".');
}
console.log('');

// Spawn vite --host 0.0.0.0 (shell:true để .cmd hoạt động trên Windows; quote path vì có thể có space)
const child = spawn('"' + viteBin + '" ' + viteArgs, {
  stdio: 'inherit',
  shell: true,
  cwd: projectRoot,
  env,
});

child.on('close', (code) => {
  process.exit(code ?? 0);
});

process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
