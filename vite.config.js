import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';
import { addPlacementRoutes } from './tools/beacon_placement_server.mjs';
import { redirectPlainHttp } from './tools/https_redirect.mjs';

// Chỉ đóng gói dữ liệu mẫu, font và ảnh thương hiệu được phép công khai (liệt kê tường minh).
const publicData = [
  'coordinate_system.json',
  'floors.json',
  'rooms.json',
  'nodes.json',
  'edges.json',
  'connectors.json',
  'beacons.json',
  'manifest.json',
  'geofence.json',
  'visit_plans.sample.json',
];
const appIcons = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
// Logo và ảnh trang chào (index.html) — chủ dự án cho công khai từ 2026-12-04.
const brandImages = ['quan-y-7a-logo.jpg', 'quan-y-7a-care.jpg'];

// ─── In-memory relay store (dev only) ────────────────────────────────────────
// Laptop pushes {code, roomId, floorId, confidence, timestamp} here.
// Phone polls here with the same code.
const _relaySessions = new Map(); // code → {roomId, floorId, confidence, timestamp} | null

function _isLocalhost(remoteAddr) {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddr);
}

function _addRelayRoutes(middlewares) {
  // POST /api/loc/new-code — laptop requests a fresh pairing code
  middlewares.use('/api/loc/new-code', (req, res, next) => {
    if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
    const code = String(100000 + Math.floor(Math.random() * 900000));
    _relaySessions.set(code, null);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify({ code }));
  });

  // POST /api/loc/push — laptop pushes current room (only from localhost)
  middlewares.use('/api/loc/push', (req, res, next) => {
    if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
    if (!_isLocalhost(req.socket.remoteAddress)) {
      res.statusCode = 403;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: false, error: 'forbidden' }));
      return;
    }
    let body = '';
    req.on('data', d => { body += d; });
    req.on('end', () => {
      try {
        const { code, roomId, floorId, confidence, timestamp } = JSON.parse(body);
        if (!code || !roomId) { res.statusCode = 400; res.end(); return; }
        if (!_relaySessions.has(code)) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: 'code-not-found' })); return; }
        _relaySessions.set(code, { roomId, floorId: floorId ?? roomId.split('_')[0], confidence: confidence ?? 1, timestamp: timestamp ?? Date.now() });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true }));
      } catch { res.statusCode = 400; res.end(); }
    });
  });

  // GET /api/loc/poll?code=XXXXXX — phone polls for current location
  middlewares.use('/api/loc/poll', (req, res, next) => {
    if (req.method !== 'GET') { res.statusCode = 405; res.end(); return; }
    const url = new URL(req.url, 'http://localhost');
    const code = url.searchParams.get('code') ?? '';
    const entry = _relaySessions.get(code);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-cache, no-store');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (entry === undefined) {
      res.end(JSON.stringify({ found: false, error: 'code-not-found' }));
    } else if (entry === null) {
      res.end(JSON.stringify({ found: false, reason: 'no-data-yet' }));
    } else {
      res.end(JSON.stringify({ found: true, ...entry }));
    }
  });
}

// `npm run dev:https` (tools/dev-lan.mjs --https) đặt HIN_HTTPS_DIR; không đặt thì giữ HTTP như cũ.
function devHttpsOptions(dir = process.env.HIN_HTTPS_DIR) {
  if (!dir) return {};
  return {
    https: { key: readFileSync(path.join(dir, 'key.pem')), cert: readFileSync(path.join(dir, 'cert.pem')) },
    // proxy rỗng khiến Vite dùng HTTP/1.1 thay vì HTTP/2. Công cụ beacon kiểm tra header Host, HTTP/2 không gửi header này.
    proxy: {},
    open: false,
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    copyPublicDir: false,
    target: 'es2020',
    rollupOptions: {
      input: {
        main:          './index.html',
        scan:          './scan/index.html',
        'beacon-admin': './beacon-admin.html',
      },
    },
  },
  server: {
    port: 5173,
    open: true,
    ...devHttpsOptions(),
  },
  plugins: [
    {
      name: 'public-prototype-assets',
      apply: 'build',
      async generateBundle() {
        for (const name of publicData) {
          const fileName = `data/${name}`;
          const source = await readFile(new URL(`./${fileName}`, import.meta.url));
          this.emitFile({ type: 'asset', fileName, source });
        }
        for (const weight of [400, 500, 600, 700]) {
          const fileName = `brand/fonts/be-vietnam-pro-${weight}.ttf`;
          const source = await readFile(new URL(`./public/${fileName}`, import.meta.url));
          this.emitFile({ type: 'asset', fileName, source });
        }
        // Web manifest, biểu tượng "Thêm vào Màn hình chính" (sinh bởi tools/gen_app_icons.ps1) và ảnh thương hiệu.
        for (const fileName of [
          'app.webmanifest',
          ...appIcons.map((n) => `icons/${n}`),
          ...brandImages.map((n) => `brand/${n}`),
        ]) {
          const source = await readFile(new URL(`./public/${fileName}`, import.meta.url));
          this.emitFile({ type: 'asset', fileName, source });
        }
      },
    },
    {
      // Chỉ khi chạy dev:https: địa chỉ gõ thiếu "https://" được chuyển sang https thay vì lỗi.
      name: 'dev-http-to-https',
      configureServer(server) {
        if (process.env.HIN_HTTPS_DIR && server.httpServer) redirectPlainHttp(server.httpServer);
      },
    },
    {
      name: 'loc-relay',
      configureServer(server) {
        _addRelayRoutes(server.middlewares);
      },
    },
    {
      // Chỉ dev server (không có trong build/preview): ghi vị trí beacon, chỉ loopback.
      name: 'beacon-placement',
      configureServer(server) {
        addPlacementRoutes(server.middlewares, server.config.root);
      },
    },
  ],
  optimizeDeps: {
    include: ['three'],
  },
});
