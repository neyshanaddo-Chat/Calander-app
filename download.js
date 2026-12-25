// "This app" card in Settings: puts the app on the home screen.
// One press installs it where the browser allows that. Otherwise the steps for this exact browser show after the tap.
// The page sets <body data-app="Name"> and has <div id="install">. #download and #beta open Settings here.
(() => {
  const NAME = document.body.dataset.app || document.title;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompt = null, done = false;

  const box = document.getElementById('install');
  const msg = document.createElement('p');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn solid wide'; btn.id = 'installBtn'; btn.textContent = 'Download ' + NAME;
  const steps = document.createElement('p');
  steps.id = 'installSteps'; steps.className = 'status'; steps.setAttribute('aria-live', 'polite');
  box.append(msg, btn, steps);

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
    btn.hidden = done || installed();
    msg.textContent = installed() ? NAME + ' is on this device. It updates itself.'
      : done ? 'Downloaded. Open ' + NAME + ' from your home screen or apps.' : 'Put ' + NAME + ' on your home screen. It works offline and updates itself.';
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
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; steps.textContent = ''; });
  window.addEventListener('appinstalled', () => { prompt = null; done = true; steps.textContent = ''; draw(); });
  matchMedia('(display-mode: standalone)').addEventListener?.('change', draw);
  draw();
})();
