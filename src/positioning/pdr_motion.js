const RAD = Math.PI / 180;
const GRAVITY = 9.80665;
const SAMPLE_TIMEOUT_MS = 2500;

// Hướng của camera sau khi máy dựng nhẹ về phía trước.
// Công thức chiếu vector (0, 0, -1) của W3C Device Orientation and Motion, phụ lục A.1.
export function phoneBearing({ alpha, beta, gamma }) {
  if (![alpha, beta, gamma].every(Number.isFinite)) return null;
  const a = alpha * RAD;
  const b = beta * RAD;
  const g = gamma * RAD;
  const east = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
  const north = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
  return Math.hypot(east, north) >= 0.35 ? Math.atan2(east, north) : null;
}

function magnitude(vector) {
  if (!vector || ![vector.x, vector.y, vector.z].every(Number.isFinite)) return null;
  return Math.hypot(vector.x, vector.y, vector.z);
}

function createStepDetector() {
  let lastSample = -Infinity;
  let lastStep = -Infinity;
  let peakAt = null;
  let usedGravity;

  return (value, withGravity, now) => {
    if (withGravity !== usedGravity || now - lastSample > 500) peakAt = null;
    usedGravity = withGravity;
    lastSample = now;

    const signal = value - (withGravity ? GRAVITY : 0);
    if (signal > 12 || (peakAt !== null && now - peakAt > 420)) {
      peakAt = null;
      return false;
    }
    if (peakAt === null && signal >= (withGravity ? 1.4 : 2.2)) {
      peakAt = now;
      return false;
    }
    if (peakAt === null || signal > 0.55) return false;
    const width = now - peakAt;
    peakAt = null;
    if (width < 55 || now - lastStep < 280) return false;
    lastStep = now;
    return true;
  };
}

export function createPdrMotion({ host = window, onReady, onStep, onEnd }) {
  const page = host.document;
  let session = null;

  function stop(reason = 'stopped') {
    if (!session) return;
    const current = session;
    session = null;
    current.cleanup();
    onEnd(reason);
  }

  async function start(mapDirection) {
    if (session) return;
    if (!host.isSecureContext) { onEnd('insecure'); return; }
    const motionType = host.DeviceMotionEvent;
    const orientationType = host.DeviceOrientationEvent;
    if (!motionType || !orientationType) { onEnd('unsupported'); return; }
    if (page.hidden) { onEnd('hidden'); return; }

    const current = { cleanup };
    session = current;
    const screenOrientation = host.screen?.orientation;
    // Chỉ cần mẫu hướng đầu tiên và các thay đổi tiếp theo. Một số trình duyệt
    // phát sự kiện hướng khi giá trị thay đổi dù gia tốc vẫn gửi liên tục.
    let heading = null;
    let initialHeading = null;
    let lastMotion = null;
    let watchdog;
    const detectStep = createStepDetector();

    function cleanup() {
      host.removeEventListener('deviceorientation', receiveHeading);
      host.removeEventListener('devicemotion', receiveMotion);
      host.removeEventListener('pagehide', hide);
      page.removeEventListener('visibilitychange', visibilityChanged);
      screenOrientation?.removeEventListener('change', rotateScreen);
      host.clearInterval(watchdog);
    }

    function hide() { stop('hidden'); }
    function visibilityChanged() { if (page.hidden) hide(); }
    function rotateScreen() { stop('heading'); }

    function ready() {
      if (heading === null || lastMotion === null || initialHeading !== null) return;
      initialHeading = heading;
      onReady();
    }

    function receiveHeading(event) {
      heading = phoneBearing(event);
      if (heading === null && initialHeading !== null) { stop('heading'); return; }
      ready();
    }

    function receiveMotion(event) {
      const gravity = magnitude(event.accelerationIncludingGravity);
      const value = gravity ?? magnitude(event.acceleration);
      if (value === null) return;
      lastMotion = host.performance.now();
      ready();
      if (initialHeading !== null && detectStep(value, gravity !== null, lastMotion)) {
        onStep(mapDirection + heading - initialHeading);
      }
    }

    page.addEventListener('visibilitychange', visibilityChanged);
    host.addEventListener('pagehide', hide);
    screenOrientation?.addEventListener('change', rotateScreen);

    try {
      // Gọi cả hai API trong cùng lần nhấn, trước khi nhường luồng qua await.
      const permissions = [motionType, orientationType].map((type) => type.requestPermission?.());
      const results = await Promise.all(permissions);
      if (session !== current) return;
      if (results.some((result) => result !== undefined && result !== 'granted')) { stop('denied'); return; }
    } catch {
      if (session === current) stop('denied');
      return;
    }

    host.addEventListener('deviceorientation', receiveHeading);
    host.addEventListener('devicemotion', receiveMotion);
    const listeningSince = host.performance.now();
    watchdog = host.setInterval(() => {
      const now = host.performance.now();
      if ((initialHeading === null && now - listeningSince >= SAMPLE_TIMEOUT_MS) ||
        now - (lastMotion ?? listeningSince) >= SAMPLE_TIMEOUT_MS) stop('missing');
    }, 250);
  }

  return { start, stop };
}
