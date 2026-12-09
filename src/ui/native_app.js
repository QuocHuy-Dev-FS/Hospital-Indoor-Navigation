/**
 * native_app.js — Chỉnh giao diện trang bản đồ khi chạy trong app iOS (Capacitor).
 * Web không gọi các hàm này.
 *
 * Máy chủ cục bộ của Capacitor trả index.html gốc cho đường dẫn không có phần mở rộng,
 * nên trong app phải trỏ thẳng tới /scan/index.html.
 */

const SCAN_PAGE = '/scan/index.html';
// Thanh trên cùng của từng màn; cảnh báo phải nằm dưới thanh đang hiện.
const TOP_BARS = ['#mf-top', '#mf-nav-top', '.mf-route-top', '.map-toolbar'];

const STYLE = `
  /* Cầu nối máy tính và trang kiểm thử không chạy được trong app. */
  body.native-app .bridge-section,
  body.native-app details.mf-bridge,
  body.native-app a[href^="/bench/"] { display: none !important; }
  body.native-app #mf-fab-diag { text-decoration: none; }
  /* Một cột cảnh báo để banner mất tín hiệu và thông báo quyền không đè nhau.
     z-index: trên thanh trên cùng (500), dưới lớp tìm kiếm (600). */
  body.native-app #native-alerts {
    position: fixed; z-index: 550; top: calc(env(safe-area-inset-top, 0px) + 12px);
    left: 50%; transform: translateX(-50%); width: min(560px, calc(100vw - 24px));
    display: flex; flex-direction: column; gap: 8px; pointer-events: none;
  }
  body.native-app #native-alerts #signal-lost-banner {
    position: static; transform: none; max-width: none; margin: 0;
    white-space: normal; text-align: center; animation: none;
  }
  body.native-app.mobile-flow #toast-area { top: var(--native-toast-top, calc(env(safe-area-inset-top, 0px) + 140px)); }
  #native-beacon-notice {
    display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; pointer-events: auto;
    border: 1px solid #7a3b00; border-radius: 12px; background: #fff3e0; color: #7a3b00;
    font-size: 16px; line-height: 1.4;
  }
  #native-beacon-notice span { flex: 1; }
  #native-beacon-notice button {
    min-height: 44px; padding: 0 12px; border: 1px solid #7a3b00; border-radius: 8px;
    background: #ffffff; color: #7a3b00; font: inherit; font-weight: 600;
  }
`;

const DIAG_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/>'
  + '<path d="M6.3 6.3a8 8 0 0 0 0 11.4m11.4 0a8 8 0 0 0 0-11.4"/></svg>';

function alertsBox(doc) {
  let box = doc.getElementById('native-alerts');
  if (!box) {
    box = doc.createElement('div');
    box.id = 'native-alerts';
    doc.body.appendChild(box);
  }
  return box;
}

/** Đặt cột cảnh báo dưới thanh trên cùng đang hiện, và toast dưới cột cảnh báo. */
function keepAlertsClear(doc, box) {
  const view = doc.defaultView;
  const bars = TOP_BARS.map((selector) => doc.querySelector(selector)).filter(Boolean);
  const place = () => {
    const bottoms = bars.map((el) => el.getBoundingClientRect()).filter((r) => r.height > 0).map((r) => r.bottom);
    box.style.top = bottoms.length ? `${Math.round(Math.max(...bottoms)) + 8}px` : '';
    const rect = box.getBoundingClientRect();
    doc.body.style.setProperty('--native-toast-top', `${Math.round(rect.height ? rect.bottom + 8 : rect.top)}px`);
  };
  const observer = new view.ResizeObserver(place); // cũng chạy khi một thanh được ẩn/hiện
  for (const el of [...bars, box]) observer.observe(el);
  view.addEventListener('resize', place);
}

export function setupNativeApp(doc = document) {
  doc.body.classList.add('native-app');

  const style = doc.createElement('style');
  style.textContent = STYLE;
  doc.head.appendChild(style);

  // Lối vào màn chẩn đoán: link ở bảng bên (màn rộng) và nút nổi (điện thoại).
  const link = doc.getElementById('btn-scan-ble');
  if (link) {
    link.setAttribute('href', SCAN_PAGE);
    link.style.display = '';
  }
  const fabs = doc.getElementById('mf-fabs');
  if (fabs && !doc.getElementById('mf-fab-diag')) {
    const fab = doc.createElement('a');
    fab.id = 'mf-fab-diag';
    fab.className = 'mf-fab';
    fab.href = SCAN_PAGE;
    fab.title = 'Chẩn đoán beacon';
    fab.setAttribute('aria-label', 'Chẩn đoán beacon');
    fab.innerHTML = DIAG_ICON;
    fabs.prepend(fab);
  }

  const box = alertsBox(doc);
  const lostBanner = doc.getElementById('signal-lost-banner');
  if (lostBanner) box.prepend(lostBanner);
  keepAlertsClear(doc, box);
}

/** Hiện thông báo quyền/trạng thái beacon cho tới khi hết lỗi hoặc người dùng đóng; null để ẩn. */
export function showNativeNotice(message, doc = document) {
  const old = doc.getElementById('native-beacon-notice');
  if (old && old.dataset.message === message) return;
  old?.remove();
  if (!message) return;
  const box = doc.createElement('div');
  box.id = 'native-beacon-notice';
  box.setAttribute('role', 'alert');
  box.dataset.message = message;
  const text = doc.createElement('span');
  text.textContent = message;
  const close = doc.createElement('button');
  close.type = 'button';
  close.textContent = 'Đóng';
  close.addEventListener('click', () => box.remove());
  box.append(text, close);
  alertsBox(doc).appendChild(box);
}
