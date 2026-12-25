// The Download screen: opened in a browser, the app shows its icon and one Download button.
// One press installs it where the browser allows that. Otherwise the steps for this exact browser show after the tap.
// Same as Switch Board's, plus a way to keep using the app in the browser. #download always opens it.
// The page sets <body data-app="Name">.
(() => {
  const NAME = document.body.dataset.app || document.title;
  const KEY = 'use-in-browser:' + location.pathname;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const asked = () => /^#(download|beta)$/.test(location.hash);
  const kept = () => { try { return localStorage.getItem(KEY) === '1'; } catch (_) { return false; } };
  let prompt = null, done = false;

  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  const gate = el('div', 'gate');
  gate.id = 'gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-label', 'Download ' + NAME);
  const icon = el('img', 'gate-icon');
  icon.src = 'icons/icon-192.png';
  icon.alt = '';
  const msg = el('p', 'gate-msg');
  const btn = el('button', 'gate-btn', 'Download');
  btn.type = 'button';
  const steps = el('p', 'gate-steps');
  steps.setAttribute('aria-live', 'polite');
  const stay = el('button', 'gate-stay');
  stay.type = 'button';
  gate.append(icon, el('h2', 'gate-title', NAME), msg, btn, steps, stay);
  document.body.append(gate);

  function howTo() {
    if (isIOS) return 'Tap Share (the square with the arrow), then “Add to Home Screen”.';
    if (/; wv\)|FBAN|FBAV|Instagram/.test(ua)) return 'Open this page in Chrome first, then press Download there.';
    if (/SamsungBrowser/.test(ua)) return 'Tap ☰ (bottom right), then “Add page to”, then “Home screen”.';
    if (/Android/.test(ua)) return 'Tap ⋮ (top right), then “Install app” or “Add to Home screen”.';
    if (/Edg\//.test(ua)) return 'Click ⋯ (top right), then Apps, then “Install ' + NAME + '”.';
    if (/Chrome\//.test(ua)) return 'Click ⋮ (top right), then “Cast, save and share”, then “Install page as app”.';
    return 'Open this page in Chrome or Edge, then press Download there.';
  }
  function draw() {
    // An #add link from another app must still get through, so the screen waits until that is answered.
    const on = asked() || (!installed() && !kept() && !location.hash.startsWith('#add') && !document.body.dataset.receiving);
    gate.hidden = !on;
    document.body.classList.toggle('gated', on);
    const have = done || installed();
    btn.hidden = have;
    msg.textContent = installed() ? 'You already have the app. It updates itself.'
      : done ? 'Downloaded. Open ' + NAME + ' from your home screen or apps.' : 'Download the app to use it.';
    stay.textContent = installed() ? 'Back to ' + NAME : 'Use it in the browser instead';
  }
  btn.addEventListener('click', async () => {
    if (!prompt) { steps.textContent = howTo(); return; }
    const p = prompt;
    prompt = null; steps.textContent = '';
    p.prompt();
    try { done = (await p.userChoice).outcome === 'accepted'; } catch (_) {}
    window.health?.report('download', { outcome: done ? 'accepted' : 'dismissed' });
    draw();
  });
  stay.addEventListener('click', () => {
    if (!installed()) { try { localStorage.setItem(KEY, '1'); } catch (_) {} }
    if (asked()) location.hash = 'home';
    draw();
  });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; steps.textContent = ''; });
  window.addEventListener('appinstalled', () => { prompt = null; done = true; steps.textContent = ''; draw(); });
  window.addEventListener('hashchange', draw);
  matchMedia('(display-mode: standalone)').addEventListener?.('change', draw);
  draw();
})();
