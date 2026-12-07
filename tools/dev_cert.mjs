/**
 * dev_cert.mjs — chứng chỉ HTTPS tự ký cho dev server, để trình duyệt điện thoại cho phép đọc hướng.
 * Dùng openssl (có sẵn trong Git for Windows), không thêm dependency.
 * Khóa và chứng chỉ nằm trong thư mục người dùng, NGOÀI dự án: không vào Git, Vite không phục vụ ra mạng.
 */
import { execFileSync } from 'node:child_process';
import { X509Certificate, createPrivateKey } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CERT_DIR = path.join(os.homedir(), '.hin-dev-https');
const VALID_DAYS = 397;
const RENEW_BEFORE_MS = 24 * 60 * 60 * 1000;

/** Cấu hình openssl: chứng chỉ máy chủ (không phải CA), SAN gồm localhost và các IP LAN. */
export function opensslConfig(ips) {
  return [
    '[req]', 'distinguished_name = dn', 'x509_extensions = v3', 'prompt = no',
    '[dn]', 'CN = HIN dev self-signed',
    '[v3]',
    'basicConstraints = critical,CA:FALSE',
    'keyUsage = critical,digitalSignature,keyEncipherment',
    'extendedKeyUsage = serverAuth',
    'subjectAltName = @alt',
    '[alt]', 'DNS.1 = localhost',
    ...['127.0.0.1', ...ips].map((ip, i) => `IP.${i + 1} = ${ip}`),
    '',
  ].join('\n');
}

/** Nơi tìm openssl: PATH trước, rồi thư mục Git (PowerShell thường không có openssl trong PATH). */
export function opensslCandidates(gitExecPath) {
  if (!gitExecPath) return ['openssl'];
  const gitRoot = path.resolve(gitExecPath, '..', '..', '..'); // <Git>/mingw64/libexec/git-core
  return [
    'openssl',
    path.join(gitRoot, 'usr', 'bin', 'openssl.exe'),
    path.join(gitRoot, 'mingw64', 'bin', 'openssl.exe'),
  ];
}

export function findOpenssl() {
  let gitExecPath = '';
  try { gitExecPath = execFileSync('git', ['--exec-path'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { /* không có git: chỉ thử PATH */ }
  return opensslCandidates(gitExecPath).find((bin) => {
    try { execFileSync(bin, ['version'], { stdio: 'ignore' }); return true; } catch { return false; }
  }) ?? null;
}

/** true nếu chứng chỉ còn hạn, khớp khóa riêng và có đủ IP hiện tại. */
export function certUsable(certPem, keyPem, ips, now = Date.now()) {
  try {
    const cert = new X509Certificate(certPem);
    return Date.parse(cert.validTo) - now > RENEW_BEFORE_MS
      && cert.checkPrivateKey(createPrivateKey(keyPem))
      && ['127.0.0.1', ...ips].every((ip) => cert.checkIP(ip) !== undefined);
  } catch { return false; }
}

/** Tạo (hoặc dùng lại) cert.pem + key.pem. Đổi IP LAN thì tạo lại, điện thoại sẽ cảnh báo lại. */
export function ensureDevCert(ips, dir = CERT_DIR) {
  const certFile = path.join(dir, 'cert.pem');
  const keyFile = path.join(dir, 'key.pem');
  if (fs.existsSync(certFile) && fs.existsSync(keyFile)
      && certUsable(fs.readFileSync(certFile), fs.readFileSync(keyFile), ips)) {
    return { dir, created: false };
  }
  const openssl = findOpenssl();
  if (!openssl) throw new Error('Không tìm thấy openssl. Cài Git for Windows hoặc thêm openssl vào PATH.');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const configFile = path.join(dir, 'openssl.cnf');
  fs.writeFileSync(configFile, opensslConfig(ips));
  execFileSync(openssl, [
    'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', String(VALID_DAYS),
    '-config', configFile, '-keyout', keyFile, '-out', certFile,
  ], { stdio: 'pipe' });
  return { dir, created: true };
}
