// Cho cổng HTTPS của server dev nhận cả HTTP thường: gõ địa chỉ thiếu "https://" (Safari tự dùng http)
// thì được chuyển sang https thay vì bị cắt kết nối. Kết nối TLS được trao nguyên socket cho server,
// nên địa chỉ máy gọi không đổi (các kiểm tra chỉ-loopback vẫn đúng).

const IDLE_MS = 30000;
const TLS_HANDSHAKE = 0x16;

// Đích chuyển hướng lấy từ địa chỉ server nhận kết nối, không lấy header Host do máy gọi gửi.
export function redirectLocation(requestText, localAddress, port) {
  const ip = String(localAddress ?? '').replace(/^::ffff:/, '');
  const host = !ip || ip.includes(':') ? 'localhost' : ip;
  const target = /^[A-Z]+ (\/[\x21-\x7e]*) HTTP\/1\.[01]\r?\n/.exec(requestText)?.[1] ?? '/';
  return `https://${host}:${port}${target}`;
}

export function redirectPlainHttp(server) {
  // Listener đầu tiên là phần bắt tay TLS của Node; các listener sau (Vite theo dõi socket) giữ nguyên.
  const [tlsListener] = server.listeners('connection');
  server.off('connection', tlsListener);
  server.prependListener('connection', (socket) => {
    const drop = () => socket.destroy();
    socket.on('error', drop);
    socket.setTimeout(IDLE_MS, drop);
    socket.once('data', (first) => {
      socket.setTimeout(0);
      socket.off('timeout', drop);
      if (first[0] === TLS_HANDSHAKE) {
        socket.pause();
        socket.unshift(first);
        tlsListener.call(server, socket);
        return;
      }
      const location = redirectLocation(first.toString('latin1'), socket.localAddress, server.address().port);
      socket.end('HTTP/1.1 307 Temporary Redirect\r\n'
        + `Location: ${location}\r\n`
        + 'Content-Length: 0\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n');
    });
  });
}
