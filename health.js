// Beta health reports: anonymous usage + error reports so bugs can be found and fixed.
// Never send names, typed text or anything private in a report.
(() => {
  const HEALTH_URL = '';        // n8n webhook, e.g. 'https://n8n.ai-tos.tech/webhook/beta-health'. Empty = nothing sent.
  const APP_ID = 'calander-app'; // lowercase repo name
  const KEY = 'ai-tos-beta';    // NOT a secret (this code is public): just lets n8n drop junk
  const HEARTBEAT_MS = 5 * 60 * 1000;
  const MAX_QUEUE = 100, MAX_PER_SESSION = 60, MAX_SAME_ERROR = 3;

  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };
  const isOn = () => ls.get('health') !== 'off';
  const active = () => !!HEALTH_URL && isOn();
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

  let id = ls.get('beta-id');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    ls.set('beta-id', id);
  }
  const session = Math.random().toString(36).slice(2, 10);
  const started = Date.now();
  let count = 0;
  const seen = {};

  function platform() {
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    if (/Windows/.test(ua)) return 'windows';
    if (/Mac/.test(ua)) return 'mac';
    if (/Linux|CrOS/.test(ua)) return 'linux';
    return 'other';
  }
  const mode = () => (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) ? 'installed' : 'browser';
  const checks = () => ({
    sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
    storage: ls.set('health-test', '1'),
    online: navigator.onLine,
  });

  const readQueue = () => { try { return JSON.parse(ls.get('health-queue') || '[]'); } catch (_) { return []; } };
  const saveQueue = (q) => ls.set('health-queue', JSON.stringify(q.slice(-MAX_QUEUE)));

  function flush() {
    if (!active() || !navigator.onLine || !navigator.sendBeacon) return;
    const events = readQueue();
    if (!events.length) return;
    const body = JSON.stringify({
      key: KEY, app: APP_ID,
      version: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?',
      id, session, platform: platform(), mode: mode(), events,
    });
    let queued = false;
    // text/plain = no CORS preflight; sendBeacon still delivers while the app is closing.
    try { queued = navigator.sendBeacon(HEALTH_URL, new Blob([body], { type: 'text/plain' })); } catch (_) {}
    if (queued) ls.del('health-queue');
  }

  function report(type, details) {
    if (!active() || count >= MAX_PER_SESSION) return;
    count++;
    const q = readQueue();
    q.push(Object.assign({ type: clip(type, 40), t: new Date().toISOString(), screen: clip(location.hash.slice(1) || 'home', 40) }, details || {}));
    saveQueue(q);
    if (type !== 'heartbeat') setTimeout(flush, 0);
  }

  function reportError(kind, msg, extra) {
    msg = clip(msg, 300);
    seen[msg] = (seen[msg] || 0) + 1;
    if (seen[msg] > MAX_SAME_ERROR) return;
    report('error', Object.assign({ kind, msg }, extra));
  }

  window.addEventListener('error', (e) => {
    if (!e.message) return;
    reportError('js', e.message, {
      file: clip((e.filename || '').replace(location.origin, ''), 200),
      line: e.lineno, col: e.colno,
      stack: clip(e.error && e.error.stack, 1500),
    });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    reportError('promise', (r && r.message) || r, { stack: clip(r && r.stack, 1500) });
  });

  window.addEventListener('load', () => {
    const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    report('open', Object.assign({
      loadMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      size: innerWidth + 'x' + innerHeight,
    }, checks()));
  });
  window.addEventListener('appinstalled', () => report('installed'));
  setInterval(() => {
    if (document.hidden) return;
    report('heartbeat', Object.assign({ minutesOpen: Math.round((Date.now() - started) / 60000) }, checks()));
    flush();
  }, HEARTBEAT_MS);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('online', flush);

  window.health = {
    report, flush, isOn,
    setEnabled(on) {
      ls.set('health', on ? 'on' : 'off');
      if (!on) ls.del('health-queue');
    },
  };
})();
