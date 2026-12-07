/**
 * dev_https.test.mjs — chứng chỉ tự ký cho `npm run dev:https` (tools/dev_cert.mjs).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CERT_DIR, opensslConfig, opensslCandidates, findOpenssl, certUsable, ensureDevCert } from '../tools/dev_cert.mjs';
import { redirectLocation, redirectPlainHttp } from '../tools/https_redirect.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('khóa riêng nằm ngoài thư mục dự án (không vào Git, Vite không phục vụ)', () => {
  assert.ok(path.relative(root, CERT_DIR).startsWith('..') || path.isAbsolute(path.relative(root, CERT_DIR)));
});

test('cấu hình openssl: chứng chỉ máy chủ, SAN có localhost, loopback và IP LAN', () => {
  const conf = opensslConfig(['192.168.1.20', '10.0.0.5']);
  for (const line of ['DNS.1 = localhost', 'IP.1 = 127.0.0.1', 'IP.2 = 192.168.1.20', 'IP.3 = 10.0.0.5',
    'extendedKeyUsage = serverAuth', 'basicConstraints = critical,CA:FALSE']) {
    assert.ok(conf.includes(line), `thiếu: ${line}`);
  }
});

test('tìm openssl trong thư mục Git khi PATH không có', () => {
  const exec = path.join(os.tmpdir(), 'Git', 'mingw64', 'libexec', 'git-core');
  assert.deepEqual(opensslCandidates(exec), [
    'openssl',
    path.join(os.tmpdir(), 'Git', 'usr', 'bin', 'openssl.exe'),
    path.join(os.tmpdir(), 'Git', 'mingw64', 'bin', 'openssl.exe'),
  ]);
  assert.deepEqual(opensslCandidates(''), ['openssl']);
});

test('nội dung hỏng thì không dùng lại', () => {
  assert.equal(certUsable('không phải chứng chỉ', 'không phải khóa', []), false);
});

test('tạo chứng chỉ thật: dùng lại khi IP không đổi, tạo lại khi đổi IP hoặc sắp hết hạn',
  { skip: findOpenssl() ? false : 'máy này không có openssl' }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hin-cert-'));
    try {
      const pem = () => [fs.readFileSync(path.join(dir, 'cert.pem')), fs.readFileSync(path.join(dir, 'key.pem'))];
      assert.equal(ensureDevCert(['192.168.1.20'], dir).created, true);
      assert.equal(ensureDevCert(['192.168.1.20'], dir).created, false);
      const cert = new X509Certificate(pem()[0]);
      assert.equal(cert.ca, false);
      assert.equal(cert.checkHost('localhost'), 'localhost');
      assert.equal(certUsable(...pem(), ['192.168.1.20']), true);
      assert.equal(certUsable(...pem(), ['192.168.1.99']), false);
      assert.equal(certUsable(...pem(), ['192.168.1.20'], Date.parse(cert.validTo)), false);
      assert.equal(ensureDevCert(['192.168.1.99'], dir).created, true);
      assert.equal(certUsable(...pem(), ['192.168.1.99']), true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

test('đích chuyển hướng http → https: giữ đường dẫn, không tin header Host, nội dung lạ về "/"', () => {
  const text = 'GET /scan/?at=F1_R101 HTTP/1.1\r\nHost: evil.example\r\n\r\n';
  assert.equal(redirectLocation(text, '::ffff:192.168.1.20', 5443), 'https://192.168.1.20:5443/scan/?at=F1_R101');
  assert.equal(redirectLocation('rác', '127.0.0.1', 5443), 'https://127.0.0.1:5443/');
  assert.equal(redirectLocation('GET http://evil.example/ HTTP/1.1\r\n', '127.0.0.1', 5443), 'https://127.0.0.1:5443/');
  assert.equal(redirectLocation('GET / HTTP/1.1\r\n', '::1', 5443), 'https://localhost:5443/');
});

test('cùng một cổng: https phục vụ bình thường và giữ địa chỉ máy gọi, http thường được chuyển hướng',
  { skip: findOpenssl() ? false : 'máy này không có openssl' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hin-redirect-'));
    let server;
    try {
      ensureDevCert([], dir);
      const cert = fs.readFileSync(path.join(dir, 'cert.pem'));
      server = https.createServer({ key: fs.readFileSync(path.join(dir, 'key.pem')), cert }, (req, res) => {
        let size = 0;
        req.on('data', (chunk) => { size += chunk.length; });
        req.on('end', () => res.end(`${req.url} ${req.socket.remoteAddress} ${size}`));
      });
      redirectPlainHttp(server);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address();
      const call = (client, options, body) => new Promise((resolve, reject) => {
        const req = client.request({ host: '127.0.0.1', port, agent: false, timeout: 5000, ...options }, (res) => {
          let text = '';
          res.on('data', (chunk) => { text += chunk; });
          res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location, text }));
        });
        req.on('timeout', () => req.destroy(new Error('quá thời gian chờ')));
        req.on('error', reject);
        req.end(body);
      });

      const secure = await call(https, { path: '/a', method: 'POST', ca: cert }, 'x'.repeat(100000));
      assert.equal(secure.status, 200);
      assert.equal(secure.text, '/a 127.0.0.1 100000');
      const plain = await call(http, { path: '/b?c=1' });
      assert.equal(plain.status, 307);
      assert.equal(plain.location, `https://127.0.0.1:${port}/b?c=1`);
    } finally {
      server?.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

test('package.json có dev:https; vite.config.js chỉ bật HTTPS khi có HIN_HTTPS_DIR', () => {
  assert.equal(JSON.parse(read('package.json')).scripts['dev:https'], 'node tools/dev-lan.mjs --https');
  assert.match(read('vite.config.js'), /if \(!dir\) return \{\};/);
});
