// Calendar + connections to the other ai-tos apps.
// Everything is stored on this device (localStorage). Nothing is sent anywhere.
// Show anything that came from a file, a link or the user with textContent only.
(() => {
  const BASE = 'https://neyshanaddo-chat.github.io/';
  // The other apps. `src` tags the events each one brings in.
  const APPS = [
    { id: 'my-life', name: 'My Life', url: BASE + 'My-Life/', kind: 'mylife',
      what: 'Tasks with a due date, goal target dates and events from My Life (it also holds your to-do list).',
      how: 'In My Life: Settings → Download backup. Then press Import here and pick that file.' },
    { id: 'roster', name: 'Rostering app', url: BASE + 'Rostering-app/', kind: 'ics',
      what: 'Your shifts.',
      how: 'Import a roster calendar file (.ics). The Rostering app can link shifts here with the Add-to-calendar link below.' },
    { id: 'projects', name: 'Project manager', url: BASE + 'Project-manager/', kind: 'ics',
      what: 'Project deadlines and milestones.',
      how: 'Import a project calendar file (.ics). The Project manager can link deadlines here with the Add-to-calendar link below.' },
    { id: 'clock', name: 'Clock', url: BASE + 'clock-app/', kind: null,
      what: 'Alarms, timers, stopwatch and world clocks. Open it from here.' },
    { id: 'switchboard', name: 'Switch board', url: '', kind: null,
      what: 'Your AI-TOS job switches. It only opens on your private Tailscale network, so add its address below.' },
  ];
  const SRC_NAMES = { calendar: 'Calendar' };
  APPS.forEach((a) => { SRC_NAMES[a.id] = a.name; });

  // ---- Storage ----
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } },
  };
  let events = store.get('events', []);
  // Mini Me reads "events" straight from this device's storage. Keep it a plain list, and keep
  // id, title, date, time, end, notes and src on every item. New fields are fine (`kind` is one).
  // He reads the first 3000 items only, so a longer list is saved newest first.
  const save = () => {
    if (events.length > 3000) events.sort((a, b) => b.date.localeCompare(a.date));
    if (!store.set('events', events)) toast('Could not save. This device\'s storage may be full.');
  };
  // 100-day cycle: { title, start: 'YYYY-MM-DD', days: { 'YYYY-MM-DD': true }, src }
  let cycle = store.get('cycle', null);
  const saveCycle = () => store.set('cycle', cycle);
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  const isTime = (s) => /^\d{2}:\d{2}$/.test(s || '');

  // ---- Dates ----
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const dayDiff = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 864e5);
  const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const shortDay = (s) => parseIso(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  // An end time earlier than the start means it finishes the next day. It stays one item, on the day it starts.
  const overnight = (e) => !!(e.time && e.end && e.end < e.time);
  const timeText = (e) => (e.time ? e.time + (e.end ? ' – ' + e.end + (overnight(e) ? ' (next day)' : '') : '') : 'All day');

  // ---- Shifts ----
  const JOBS = [{ name: 'DoorDash', re: /dash/i }, { name: 'Support work', re: /support|ndis|care/i }, { name: 'Cleaning', re: /clean/i }];
  // Items saved before `kind` existed are judged the way Mini Me does it: by the title, or by coming from a roster.
  const isShift = (e) => (e.kind ? e.kind === 'shift' : !!e.time && e.src !== 'my-life' && (e.src === 'roster' || /dash|support|ndis|care|clean|shift|work\b/i.test(e.title)));
  const jobLetter = (e) => { const j = JOBS.find((x) => x.re.test(e.title)); return (j ? j.name : e.title.trim() || 'W')[0].toUpperCase(); };
  const longDay = (s) => parseIso(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  // Day number (1-100) of a date inside the cycle, or 0 when outside it.
  const cycleDay = (s) => { if (!cycle) return 0; const n = dayDiff(cycle.start, s) + 1; return n >= 1 && n <= 100 ? n : 0; };
  function cycleStats() {
    const t = today();
    const done = Object.keys(cycle.days).filter((d) => cycle.days[d] && cycleDay(d)).length;
    let streak = 0;
    for (let d = cycle.days[t] ? t : addDays(t, -1); cycle.days[d] && cycleDay(d); d = addDays(d, -1)) streak++;
    return { day: dayDiff(cycle.start, t) + 1, done, streak, todayDone: !!cycle.days[t], end: addDays(cycle.start, 99) };
  }

  let selected = today();
  let view = parseIso(selected); view.setDate(1);

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---- Holiday pay days ----
  // Saved in "events" as all-day items so Mini Me shows them too. On this screen they get their own card.
  // Their titles must not contain a word Mini Me takes for work (shift, work, care, clean...).
  const Pay = window.PayDays;
  function syncHolidays() {
    const from = addDays(today(), -31), to = addDays(today(), 400);
    const list = Pay.list().filter((h) => h.date >= from && h.date <= to).map((h) => ({ id: 'holiday-' + h.date,
      title: h.name + ', holiday pay day', date: h.date, time: '', end: '', notes: h.note, src: 'holiday', kind: 'holiday' }));
    if (JSON.stringify(list) === JSON.stringify(events.filter((e) => e.kind === 'holiday'))) return;
    events = events.filter((e) => e.kind !== 'holiday').concat(list);
    save();
  }
  const shown = () => events.filter((e) => e.kind !== 'holiday');

  function eventsOn(day) {
    return shown().filter((e) => e.date === day)
      .sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
  }

  // ---- Month grid (weeks start on Monday) ----
  function renderMonth() {
    $('monthLabel').textContent = view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const grid = $('calGrid');
    grid.replaceChildren();
    const start = new Date(view); start.setDate(1 - ((view.getDay() + 6) % 7));
    const ref = new Date(2024, 0, 1); // a Monday
    for (let i = 0; i < 7; i++) {
      const d = new Date(ref); d.setDate(1 + i);
      grid.append(el('div', 'cal-dow', d.toLocaleDateString(undefined, { weekday: 'narrow' })));
    }
    const byDay = {};
    shown().forEach((e) => { (byDay[e.date] = byDay[e.date] || []).push(e); });
    const holidays = new Map(Pay.list().map((h) => [h.date, h.name]));
    const t = today();
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = iso(d);
      const b = el('button', 'cal-day', String(d.getDate()));
      b.type = 'button';
      const items = (byDay[key] || []).sort((x, y) => (x.time || '').localeCompare(y.time || ''));
      const shifts = items.filter(isShift), others = items.length - shifts.length;
      const many = (n, word) => (n ? ', ' + n + ' ' + word + (n > 1 ? 's' : '') : '');
      b.setAttribute('aria-label', longDay(key) + many(shifts.length, 'shift') + many(others, 'event') + (holidays.has(key) ? ', ' + holidays.get(key) + ', holiday pay day' : ''));
      if (holidays.has(key)) b.classList.add('holiday');
      if (d.getMonth() !== view.getMonth()) b.classList.add('other');
      if (key === t) b.classList.add('today');
      if (key === selected) b.classList.add('selected');
      const cd = cycleDay(key);
      if (cd) {
        b.classList.add('in-cycle');
        if (cycle.days[key]) b.classList.add('cycle-done');
        b.setAttribute('aria-label', b.getAttribute('aria-label') + ', day ' + cd + ' of 100' + (cycle.days[key] ? ', done' : ''));
      }
      if (items.length) {
        const marks = el('span', 'cal-marks');
        const fit = shifts.length > 2 ? 1 : 2; // two chips fit in a day, or one and a count
        shifts.slice(0, fit).forEach((s) => marks.append(el('i', 'chip', jobLetter(s))));
        if (shifts.length > fit) marks.append(el('span', 'more', '+' + (shifts.length - fit)));
        for (let n = 0; n < Math.min(others, shifts.length ? 1 : 3); n++) marks.append(el('i', 'dot'));
        b.append(marks);
      }
      b.addEventListener('click', () => select(key));
      grid.append(b);
    }
  }

  function renderDay() {
    $('dayLabel').textContent = longDay(selected);
    const list = $('eventList');
    list.replaceChildren();
    const items = eventsOn(selected);
    $('noEvents').hidden = items.length > 0;
    items.forEach((e) => {
      const li = el('li', isShift(e) ? 'event shift' : 'event');
      const main = el('button', 'event-main');
      main.type = 'button';
      main.setAttribute('aria-label', 'Change ' + e.title + ', ' + timeText(e));
      main.addEventListener('click', () => openItem(isShift(e) ? 'shift' : 'event', e));
      const title = el('div', 'event-title', e.title);
      if (e.src && e.src !== 'calendar') title.append(el('span', 'tag', SRC_NAMES[e.src] || e.src));
      main.append(title);
      main.append(el('div', 'event-meta', timeText(e)));
      if (e.notes) main.append(el('div', 'event-notes', e.notes));
      const del = el('button', 'event-del', '×');
      del.type = 'button';
      del.setAttribute('aria-label', 'Remove ' + e.title);
      del.addEventListener('click', () => {
        removeItem(e.id);
      });
      li.append(main, del);
      list.append(li);
    });
  }

  // ---- Delete, with Undo ----
  let toastTimer = 0, undo = null;
  function toast(text, undoFn) {
    undo = undoFn || null;
    $('toastText').textContent = text;
    $('toastUndo').hidden = !undo;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; undo = null; }, 10000);
  }
  $('toastUndo').addEventListener('click', () => { const fn = undo; undo = null; $('toast').hidden = true; if (fn) fn(); });
  function removeItem(id) {
    const at = events.findIndex((x) => x.id === id);
    if (at < 0) return;
    const [gone] = events.splice(at, 1);
    save(); render(); renderApps();
    window.health?.report('event-removed', { src: gone.src });
    toast('Deleted ' + clip(gone.title, 40) + '.', () => { events.splice(Math.min(at, events.length), 0, gone); save(); select(gone.date); renderApps(); });
  }

  // One holiday: what it is, whether you're working, and what you can do about it.
  function fillPay(box, h, heading) {
    box.replaceChildren();
    box.hidden = !h;
    if (!h) return;
    const s = eventsOn(h.date).find(isShift), plan = Pay.plan(h.date), past = h.date < today();
    box.append(el('div', 'pay-title', heading));
    box.append(el('p', null, [h.note, s ? 'Holiday pay day, and you ' + (past ? 'worked ' : 'have a shift ') + timeText(s) + '.'
      : past ? 'Holiday pay day.' : plan === 'asked' ? 'Holiday pay day. You asked for a shift.' : plan === 'skip' ? 'Holiday pay day. You are taking it off.'
      : 'Holiday pay day, and you have no shift yet.'].filter(Boolean).join(' ')));
    if (s || past) return;
    const acts = el('div', 'form-actions');
    const btn = (label, cls, fn) => { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); acts.append(b); };
    const set = (p) => () => { Pay.setPlan(h.date, p); render(); };
    if (plan !== 'skip') btn('Add shift', 'btn solid', () => openItem('shift', null, h.date));
    if (plan) btn('Change my mind', 'btn', set(''));
    else { btn('I asked for one', 'btn', set('asked')); btn('Taking it off', 'btn', set('skip')); }
    box.append(acts);
  }
  function renderPay() {
    const t = today(), h = Pay.next(t, 6).find((x) => x.date !== selected && Pay.plan(x.date) !== 'skip'), n = h && dayDiff(t, h.date);
    fillPay($('payNext'), h, h && 'Next holiday pay day: ' + h.name + ', ' + (n === 0 ? 'today' : n === 1 ? 'tomorrow' : longDay(h.date)));
    const d = Pay.on(selected);
    fillPay($('dayHoliday'), d, d && d.name);
  }

  function renderDayCycle() {
    const box = $('dayCycle');
    box.replaceChildren();
    const cd = cycleDay(selected);
    box.hidden = !cd;
    if (!cd) return;
    box.append(el('span', null, 'Day ' + cd + ' of your 100-day cycle' + (cycle.days[selected] ? ' ✓' : '')));
    if (selected <= today()) {
      const b = el('button', 'btn', cycle.days[selected] ? 'Undo' : 'Mark done');
      b.type = 'button';
      b.addEventListener('click', () => toggleCycleDay(selected));
      box.append(b);
    }
  }

  function renderCycle() {
    const box = $('cycle');
    box.replaceChildren();
    if (!cycle) {
      box.append(el('p', 'small muted', 'Track a 100-day cycle: one step every day, marked on the calendar.'));
      const start = el('button', 'btn', 'Start a 100-day cycle');
      start.type = 'button';
      start.addEventListener('click', openCycleForm);
      box.append(start);
      return;
    }
    const s = cycleStats();
    box.append(el('div', 'cycle-title', cycle.title));
    box.append(el('div', 'event-meta', s.day < 1 ? 'Starts ' + longDay(cycle.start) + '.'
      : s.day > 100 ? 'Finished ' + longDay(s.end) + '. ' + s.done + ' of 100 days done.'
      : 'Day ' + s.day + ' of 100 · ' + s.done + ' done · ' + s.streak + '-day streak · ends ' + longDay(s.end)));
    const bar = el('div', 'cycle-bar');
    const fill = el('i');
    fill.style.width = s.done + '%';
    bar.append(fill);
    box.append(bar);
    const acts = el('div', 'form-actions');
    if (s.day >= 1 && s.day <= 100) {
      const mark = el('button', s.todayDone ? 'btn' : 'btn solid', s.todayDone ? 'Today done ✓' : 'Mark today done');
      mark.type = 'button';
      mark.addEventListener('click', () => toggleCycleDay(today()));
      acts.append(mark);
    }
    const change = el('button', 'btn', 'Change');
    change.type = 'button';
    change.addEventListener('click', openCycleForm);
    acts.append(change);
    box.append(acts);
    if (cycle.src === 'my-life') box.append(el('p', 'small muted', 'From My Life. Days you tick here stay on this calendar, so tick them in My Life too.'));
  }

  function toggleCycleDay(d) {
    if (!cycleDay(d) || d > today()) return;
    if (cycle.days[d]) delete cycle.days[d]; else cycle.days[d] = true;
    saveCycle();
    window.health?.report('cycle-day', { done: !!cycle.days[d] });
    render();
  }

  const cycleForm = $('cycleForm'), cycleDlg = $('cycleDlg');
  function openCycleForm() {
    $('cTitle').value = cycle ? cycle.title : '100-Day AI Skills Project';
    $('cStart').value = cycle ? cycle.start : today();
    $('cStop').hidden = !cycle;
    cycleDlg.showModal();
  }
  $('cCancel').addEventListener('click', () => cycleDlg.close());
  $('cycleSetting').addEventListener('click', openCycleForm); // the same setting, from Settings
  $('cStop').addEventListener('click', () => {
    cycle = null; saveCycle(); cycleDlg.close();
    window.health?.report('cycle-stopped');
    render();
  });
  cycleForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const title = $('cTitle').value.trim(), start = $('cStart').value;
    if (!title || !isDate(start)) return;
    const keep = cycle && cycle.start === start ? cycle.days : {};
    cycle = { title: clip(title, 80), start, days: keep, src: cycle && cycle.start === start ? cycle.src : 'calendar' };
    saveCycle(); cycleDlg.close();
    window.health?.report('cycle-started');
    render();
  });

  function render() { renderCycle(); renderMonth(); renderDay(); renderDayCycle(); renderPay(); }

  function select(day) {
    selected = day;
    const d = parseIso(day);
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) { view = d; view.setDate(1); }
    render();
  }

  $('prevMonth').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); renderMonth(); });
  $('nextMonth').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); renderMonth(); });
  $('todayBtn').addEventListener('click', () => select(today()));

  // ---- Add or change a shift or an event (one pop-up for both) ----
  const itemDlg = $('itemDlg'), form = $('eventForm');
  let editing = null;   // the item being changed, or null for a new one
  let mode = 'event', job = '', filled = '|';
  const times = () => $('fTime').value + '|' + $('fEnd').value;
  JOBS.map((j) => j.name).concat('Other').forEach((name) => {
    const b = el('button', 'btn', name);
    b.type = 'button'; b.dataset.job = name;
    b.addEventListener('click', () => pickJob(name));
    $('fJobs').append(b);
  });
  function pickJob(name) {
    job = name;
    $('fJobs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.job === name)));
    $('fTitleRow').hidden = mode === 'shift' && name !== 'Other';
    $('fError').textContent = '';
    // A new shift starts with the last times used for that job, unless you already typed some.
    const last = store.get('shift-times', {})[name];
    if (mode === 'shift' && !editing && last && times() === filled) {
      $('fTime').value = last[0]; $('fEnd').value = last[1]; filled = times(); hint();
    }
  }
  function hint() {
    const date = $('fDate').value, time = $('fTime').value, end = $('fEnd').value, h = isDate(date) && Pay.on(date);
    $('fHint').textContent = [overnight({ time, end }) && isDate(date) ? 'Finishes the next day, ' + shortDay(addDays(date, 1)) + ' at ' + end + '.' : '',
      h ? h.name + ', holiday pay day.' : ''].filter(Boolean).join(' ');
  }
  ['fDate', 'fTime', 'fEnd'].forEach((id) => $(id).addEventListener('input', hint));
  function openItem(kind, item, date) {
    editing = item || null; mode = kind;
    const shift = kind === 'shift', it = item || {};
    form.reset();
    $('itemHead').textContent = (item ? 'Change ' : 'Add ') + (shift ? 'shift' : 'event');
    $('fJobs').hidden = !shift;
    $('fTitleLabel').textContent = shift ? 'What kind of work?' : 'Title';
    $('fDate').value = it.date || date || selected;
    $('fTime').value = it.time || ''; $('fEnd').value = it.end || ''; $('fNotes').value = it.notes || '';
    filled = '|';
    const known = JOBS.find((j) => j.name === it.title);
    $('fTitle').value = shift ? (known ? '' : (it.title || '').replace(/\s*\bshift$/i, '')) : it.title || '';
    $('fTitleRow').hidden = shift && (!item || !!known);
    $('fFrom').textContent = item && item.src && item.src !== 'calendar' ? 'From ' + (SRC_NAMES[item.src] || item.src) + '. Importing its file again replaces changes you make here.' : '';
    pickJob(shift && item ? (known ? known.name : 'Other') : '');
    if (!shift) $('fTitleRow').hidden = false;
    else if (!item) $('fTitleRow').hidden = true;
    $('fDelete').hidden = !item;
    hint();
    itemDlg.showModal();
  }
  $('addBtn').addEventListener('click', () => openItem('event'));
  $('addShiftBtn').addEventListener('click', () => openItem('shift'));
  $('fCancel').addEventListener('click', () => itemDlg.close());
  $('fDelete').addEventListener('click', () => { const id = editing && editing.id; itemDlg.close(); removeItem(id); });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const shift = mode === 'shift', date = $('fDate').value, time = $('fTime').value, end = $('fEnd').value;
    let title = $('fTitle').value.trim();
    // Mini Me spots work by the title, so a shift always has the job's name or the word "shift" in it.
    if (shift && job !== 'Other') title = job;
    else if (shift && !/shift/i.test(title)) title = title ? title + ' shift' : 'Shift';
    const problem = shift && !job ? 'Pick a job first.' : !title ? 'Give it a title.' : !isDate(date) ? 'Pick a date.'
      : shift && !(time && end) ? 'A shift needs a start and an end time.' : end && !time ? 'Add a start time too.'
      : time && time === end ? 'The start and end are the same.' : '';
    $('fError').textContent = problem;
    if (problem) return;
    const item = Object.assign({ id: newId(), src: 'calendar' }, editing,
      { title: clip(title, 120), date, time, end, notes: clip($('fNotes').value.trim(), 1000), kind: mode });
    const at = editing ? events.findIndex((x) => x.id === editing.id) : -1;
    if (at < 0) events.push(item); else events[at] = item;
    save();
    if (shift) store.set('shift-times', Object.assign(store.get('shift-times', {}), { [job]: [time, end] }));
    window.health?.report(editing ? 'event-changed' : 'event-added', { src: item.src, kind: mode });
    itemDlg.close();
    select(date);
  });

  // ---- Add-to-calendar links from other apps:  #add?title=&date=&time=&end=&notes=&from= ----
  let pending = null;
  function receive(params) {
    const date = params.get('date') || '';
    const title = clip((params.get('title') || '').trim(), 120);
    if (!title || !isDate(date)) return;
    const from = params.get('from') || '';
    pending = {
      title, date,
      time: isTime(params.get('time')) ? params.get('time') : '',
      end: isTime(params.get('end')) ? params.get('end') : '',
      notes: clip(params.get('notes') || '', 1000),
      src: SRC_NAMES[from] ? from : 'calendar',
    };
    pending.kind = isShift(pending) ? 'shift' : 'event';
    const who = pending.src !== 'calendar' ? SRC_NAMES[pending.src] + ' wants to add: ' : 'Add to your calendar: ';
    $('incomingText').textContent = who + pending.title + ' on ' + longDay(pending.date) + (pending.time ? ' at ' + pending.time : '') + '?';
    $('incoming').hidden = false;
    select(pending.date);
  }
  $('incomingAdd').addEventListener('click', () => {
    if (pending) {
      events.push(Object.assign({ id: newId() }, pending)); save();
      window.health?.report('event-added', { src: pending.src, via: 'link' });
      select(pending.date);
    }
    pending = null; $('incoming').hidden = true;
  });
  $('incomingSkip').addEventListener('click', () => { pending = null; $('incoming').hidden = true; });

  // ---- Importing from other apps ----
  // Replace everything previously imported from `src` with the new list.
  function replaceFrom(src, list) {
    events = events.filter((e) => e.src !== src).concat(list.slice(0, 3000));
    save(); render();
  }

  // My Life backup file: { app: 'life-manager', data: { tasks, goals, events } }
  function fromMyLife(backup) {
    if (!backup || backup.app !== 'life-manager' || !backup.data) throw new Error('This is not a My Life backup file.');
    const d = backup.data, out = [];
    const live = (r) => r && !r.deleted_at;
    (d.tasks || []).filter((t) => live(t) && !t.done && isDate(t.due)).forEach((t) =>
      out.push({ id: newId(), title: clip('☐ ' + t.title, 120), date: t.due, time: '', end: '', notes: clip(t.notes, 1000), src: 'my-life', kind: 'event' }));
    (d.goals || []).filter((g) => live(g) && g.status !== 'achieved' && g.kind !== 'hundred_day' && isDate(g.target_date)).forEach((g) =>
      out.push({ id: newId(), title: clip('★ Goal: ' + g.title, 120), date: g.target_date, time: '', end: '', notes: clip(g.why, 1000), src: 'my-life', kind: 'event' }));
    (d.events || []).filter((e) => live(e) && e.starts_at).forEach((e) => {
      const s = new Date(e.starts_at); if (isNaN(s)) return;
      const en = e.ends_at ? new Date(e.ends_at) : null;
      const hm = (x) => pad(x.getHours()) + ':' + pad(x.getMinutes());
      out.push({ id: newId(), title: clip(e.title, 120), date: e.all_day ? String(e.starts_at).slice(0, 10) : iso(s),
        time: e.all_day ? '' : hm(s), end: !e.all_day && en && !isNaN(en) ? hm(en) : '', notes: clip(e.location, 1000), src: 'my-life', kind: 'event' });
    });
    // The 100-day project becomes the calendar's 100-day cycle (ticked days are merged).
    const hd = (d.goals || []).find((g) => live(g) && g.kind === 'hundred_day' && isDate(g.start_date));
    if (hd) {
      const days = Object.assign({}, cycle && cycle.start === hd.start_date ? cycle.days : {});
      Object.keys(hd.days || {}).forEach((k) => { if (isDate(k) && hd.days[k] && hd.days[k].done) days[k] = true; });
      cycle = { title: clip(hd.title || '100-day cycle', 80), start: hd.start_date, days, src: 'my-life' };
      saveCycle();
    }
    return out;
  }

  // Minimal .ics reader: VEVENT SUMMARY / DTSTART / DTEND / DESCRIPTION / LOCATION.
  function fromIcs(text, src) {
    if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('This is not a calendar (.ics) file.');
    const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
    const unesc = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
    const out = [];
    let cur = null;
    const when = (prop, val) => {
      const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(val);
      if (!m) return null;
      if (!m[4] || /VALUE=DATE(?!-)/.test(prop)) return { date: m[1] + '-' + m[2] + '-' + m[3], time: '' };
      // UTC times are shown in this device's time zone; others are taken as written.
      const d = m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
      return { date: iso(d), time: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
    };
    // Same-day end times, and shifts that finish after midnight (under 24 hours).
    const endFor = ({ start, end }) => (end && start.time && (end.date === start.date
      || (end.date === addDays(start.date, 1) && end.time < start.time)) ? end.time : '');
    for (const line of lines) {
      if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
      if (line === 'END:VEVENT') {
        if (cur && cur.start) {
          out.push({ id: newId(), title: clip(cur.summary || '(no title)', 120), date: cur.start.date, time: cur.start.time,
            end: endFor(cur),
            notes: clip([cur.location, cur.description].filter(Boolean).join('\n'), 1000), src,
            kind: src === 'roster' && cur.start.time ? 'shift' : 'event' });
        }
        cur = null; continue;
      }
      if (!cur) continue;
      const i = line.indexOf(':'); if (i < 0) continue;
      const prop = line.slice(0, i), name = prop.split(';')[0].toUpperCase(), val = line.slice(i + 1);
      if (name === 'SUMMARY') cur.summary = unesc(val);
      else if (name === 'DESCRIPTION') cur.description = unesc(val);
      else if (name === 'LOCATION') cur.location = unesc(val);
      else if (name === 'DTSTART') cur.start = when(prop, val);
      else if (name === 'DTEND') cur.end = when(prop, val);
    }
    return out;
  }

  // ---- Export everything as .ics ----
  function toIcs() {
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const ymd = (s) => s.replace(/-/g, '');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ai-tos//Calendar//EN', 'CALSCALE:GREGORIAN'];
    shown().forEach((e) => {
      out.push('BEGIN:VEVENT', 'UID:' + e.id + '@calendar.ai-tos.tech', 'DTSTAMP:' + stamp);
      if (e.time) {
        out.push('DTSTART:' + ymd(e.date) + 'T' + e.time.replace(':', '') + '00');
        if (e.end) out.push('DTEND:' + ymd(overnight(e) ? addDays(e.date, 1) : e.date) + 'T' + e.end.replace(':', '') + '00');
      } else {
        const next = parseIso(e.date); next.setDate(next.getDate() + 1);
        out.push('DTSTART;VALUE=DATE:' + ymd(e.date), 'DTEND;VALUE=DATE:' + ymd(iso(next)));
      }
      out.push('SUMMARY:' + esc(e.title));
      if (e.notes) out.push('DESCRIPTION:' + esc(e.notes));
      if (e.src && e.src !== 'calendar') out.push('CATEGORIES:' + esc(SRC_NAMES[e.src] || e.src));
      out.push('END:VEVENT');
    });
    if (cycle) {
      [[cycle.start, 'Day 1'], [addDays(cycle.start, 99), 'Day 100']].forEach(([d, label]) => {
        out.push('BEGIN:VEVENT', 'UID:cycle-' + d + '@calendar.ai-tos.tech', 'DTSTAMP:' + stamp,
          'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(addDays(d, 1)),
          'SUMMARY:' + esc(cycle.title + ': ' + label), 'END:VEVENT');
      });
    }
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }
  $('exportIcs').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toIcs()], { type: 'text/calendar' }));
    a.download = 'calendar-' + today() + '.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const total = shown().length;
    $('exportStatus').textContent = total + ' item' + (total === 1 ? '' : 's') + ' downloaded.';
    window.health?.report('export-ics', { count: total });
  });

  // ---- App addresses (can be changed per device; only https:// links are accepted) ----
  const addrs = store.get('app-addresses', {});
  const urlFor = (a) => addrs[a.id] || a.url;
  const safeUrl = (s) => { try { const u = new URL(s); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; } };

  function renderLinks() {
    const box = $('appLinks');
    box.replaceChildren();
    APPS.forEach((a) => {
      const url = urlFor(a);
      const link = el('a', 'nav-link nav-ext', a.name);
      if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      else { link.href = '#apps'; }
      box.append(link);
    });
  }

  // Address of an app (needed for the Switch board, optional for the others). Shown here and in Settings.
  function addrForm(a, status) {
    const form = el('form', 'addr');
    const inp = el('input');
    inp.type = 'url'; inp.placeholder = 'https://…'; inp.value = addrs[a.id] || a.url;
    inp.setAttribute('aria-label', a.name + ' address');
    const saveBtn = el('button', 'btn', 'Save');
    saveBtn.type = 'submit';
    form.append(inp, saveBtn);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = inp.value.trim();
      if (v && !safeUrl(v)) { status.textContent = 'Use a full https:// address.'; return; }
      if (!v || v === a.url) delete addrs[a.id]; else addrs[a.id] = safeUrl(v);
      store.set('app-addresses', addrs);
      renderLinks(); renderApps();
    });
    return form;
  }

  function renderApps() {
    $('addrSettings').replaceChildren(...APPS.map((a) => {
      const row = el('div'), status = el('p', 'status muted');
      status.setAttribute('aria-live', 'polite');
      row.append(el('div', 'small', a.name), addrForm(a, status), status);
      return row;
    }));
    const box = $('appCards');
    box.replaceChildren();
    APPS.forEach((a) => {
      const card = el('div', 'app-card');
      card.append(el('h3', null, a.name), el('p', 'muted', a.what));
      const actions = el('div', 'app-actions');
      const url = urlFor(a);
      if (url) {
        const open = el('a', 'btn solid', 'Open ' + a.name);
        open.href = url; open.target = '_blank'; open.rel = 'noopener noreferrer';
        actions.append(open);
      }
      const status = el('p', 'status muted');
      status.setAttribute('aria-live', 'polite');
      if (a.kind) {
        const count = events.filter((e) => e.src === a.id).length;
        const last = store.get('imported-' + a.id, null);
        status.textContent = count ? count + ' item' + (count === 1 ? '' : 's') + ' on the calendar' + (last ? ', imported ' + new Date(last).toLocaleDateString() : '') + '.' : '';
        const input = el('input', 'visually-hidden');
        input.type = 'file';
        input.accept = a.kind === 'mylife' ? 'application/json,.json' : 'text/calendar,.ics';
        input.addEventListener('change', async () => {
          const f = input.files && input.files[0];
          input.value = '';
          if (!f) return;
          try {
            if (f.size > 5 * 1024 * 1024) throw new Error('That file is too big (over 5 MB).');
            const text = await f.text();
            const list = a.kind === 'mylife' ? fromMyLife(JSON.parse(text)) : fromIcs(text, a.id);
            replaceFrom(a.id, list);
            store.set('imported-' + a.id, Date.now());
            window.health?.report('import', { src: a.id, count: list.length });
            renderApps();
          } catch (err) {
            status.textContent = 'Could not import: ' + (err && err.message ? err.message : 'unknown problem');
          }
        });
        const imp = el('button', 'btn', 'Import');
        imp.type = 'button';
        imp.addEventListener('click', () => input.click());
        actions.append(imp, input);
        if (count) {
          const rm = el('button', 'btn', 'Remove from calendar');
          rm.type = 'button';
          rm.addEventListener('click', () => { replaceFrom(a.id, []); store.set('imported-' + a.id, null); renderApps(); });
          actions.append(rm);
        }
        card.append(actions, el('p', 'small', a.how));
      } else {
        card.append(actions);
      }
      card.append(addrForm(a, status), status);
      box.append(card);
    });
    const help = el('div', 'app-card');
    help.append(el('h3', null, 'Add-to-calendar link'),
      el('p', 'muted', 'Any of your apps can send something here by opening this address. You confirm before it is added:'),
      el('p', 'small', location.origin + location.pathname + '#add?title=Late%20shift&date=2026-12-20&time=14:00&end=22:00&from=roster'),
      el('p', 'muted small', 'from = roster, projects or my-life. time, end and notes are optional.'));
    box.append(help);
  }

  // Keep in step when another tab changes the calendar.
  window.addEventListener('storage', (e) => { if (['events', 'cycle', 'holidays.v1'].includes(e.key)) { events = store.get('events', []); cycle = store.get('cycle', null); render(); renderApps(); } });

  document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncHolidays(); render(); } });

  // ---- State for public holidays (Settings) ----
  const stateSel = $('stateSelect');
  if (!Pay.state()) stateSel.append(new Option('Choose your state', ''));
  Object.keys(Pay.STATES).forEach((k) => stateSel.append(new Option(Pay.STATES[k], k)));
  stateSel.value = Pay.state();
  stateSel.addEventListener('change', () => { Pay.setState(stateSel.value); syncHolidays(); render(); });

  syncHolidays();
  renderLinks();
  renderApps();
  render();
  window.cal = { receive };
})();
