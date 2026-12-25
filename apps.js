// The connected apps: one list, shown under Settings > Your apps the way Mini Me shows it.
// Calendar and the Rostering app use the same copy of this file: change both together.
// `used` looks for what each app saves on this device (they all share one web address).
window.MyApps = (() => {
  const BASE = 'https://neyshanaddo-chat.github.io/';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const has = (k) => { try { return localStorage.getItem(k) != null; } catch (_) { return false; } };
  // get: where Download goes, when that is not the app's own front page.
  const LIST = [
    { id: 'calendar', name: 'Calendar', url: BASE + 'Calander-app/', get: BASE + 'Calander-app/#download', what: 'Shows your shifts and events',
      used: () => has('cycle') || (read('events') || []).some((e) => e && e.kind === 'holiday') },
    { id: 'roster', name: 'Rostering app', url: BASE + 'Rostering-app/', get: BASE + 'Rostering-app/#download', what: 'Where you add your shifts', used: () => has('shift-times') },
    { id: 'mini-me', name: 'Mini Me', url: BASE + 'My-Life/mini-me/', what: 'He reads your shifts by himself on this phone', used: () => has('minime.v1') },
    { id: 'my-life', name: 'My Life', url: BASE + 'My-Life/', what: 'Tasks, goals and your 100 days', used: () => has('imported-my-life') && read('imported-my-life') != null },
    { id: 'clock', name: 'Tick Clock', url: BASE + 'clock-app/docs/', get: BASE + 'clock-app/docs/?install=1', what: 'Alarms, timers and stopwatch', used: () => has('tickclock.web.v1') },
    { id: 'projects', name: 'Project manager', url: BASE + 'Project-manager/', what: 'Project dates', used: () => read('imported-projects') != null },
    { id: 'switchboard', name: 'Switch board', url: '', what: 'Your job switches. It needs its private address, below', used: () => false },
  ];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const saved = () => read('app-addresses') || {}; // addresses changed on this device
  const safeUrl = (s) => { try { const u = new URL(s); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; } };
  const url = (a) => saved()[a.id] || a.url;
  const byId = (id) => LIST.find((a) => a.id === id);

  function row(a) {
    const box = el('div', 'app-row'), text = el('div'), own = saved()[a.id], on = a.used();
    text.append(el('b', null, a.name), el('small', null, a.what));
    if (a.url) text.append(el('small', on ? 'on' : null, on ? 'Connected' : 'Not connected yet'));
    box.append(text);
    const to = own || (on ? a.url : a.get || a.url);
    if (to) {
      const go = el('a', 'btn solid', on || own ? 'Open' : 'Download');
      go.href = to; go.target = '_blank'; go.rel = 'noopener noreferrer';
      go.setAttribute('aria-label', go.textContent + ' ' + a.name);
      box.append(go);
    }
    return box;
  }
  function addresses(list, changed) {
    const d = el('details');
    d.append(el('summary', null, 'App addresses'), el('p', 'small muted', 'Only change these if an app moves.'));
    list.forEach((a) => {
      const form = el('form', 'addr'), label = el('label', null, a.name), inp = el('input'), save = el('button', 'btn', 'Save'), status = el('p', 'status');
      inp.type = 'url'; inp.placeholder = 'https://…'; inp.value = url(a); inp.id = label.htmlFor = 'addr-' + a.id;
      form.noValidate = true; save.type = 'submit';
      status.setAttribute('aria-live', 'polite');
      form.append(label, inp, save, status);
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const v = inp.value.trim(), all = saved();
        if (v && !safeUrl(v)) { status.textContent = 'Use a full https:// address.'; return; }
        if (!v || v === a.url) delete all[a.id]; else all[a.id] = safeUrl(v);
        try { localStorage.setItem('app-addresses', JSON.stringify(all)); status.textContent = 'Saved.'; } catch (_) { status.textContent = 'Could not save.'; }
        inp.value = url(a);
        changed();
      });
      d.append(form);
    });
    return d;
  }
  return { LIST, byId, url, row, addresses };
})();
