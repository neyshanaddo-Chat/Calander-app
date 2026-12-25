// Holiday pay days: Australian public holidays for your state, stored on this device as
//   holidays.v1  { state, plans: { 'YYYY-MM-DD': 'asked' | 'skip' } }
//
// Dates come from the Fair Work Ombudsman's 2026 and 2027 lists and the WA Government's list to 2029.
// Left out: days that only cover part of a state (show days, regattas) and dates not announced yet
// (Victoria's 2027 Friday before the AFL Grand Final). Add each new year here once it is published.
window.PayDays = (() => {
  const STATES = { ACT: 'Australian Capital Territory', NSW: 'New South Wales', NT: 'Northern Territory', QLD: 'Queensland',
    SA: 'South Australia', TAS: 'Tasmania', VIC: 'Victoria', WA: 'Western Australia' };
  const ALL = 'ACT NSW NT QLD SA TAS VIC WA';
  const REGIONAL = 'Some regional areas have this on another date.';
  // [month-day, name, states, note]
  const DAYS = {
    2026: [
      ['01-01', 'New Year\'s Day', ALL], ['01-26', 'Australia Day', ALL],
      ['03-02', 'Labour Day', 'WA'], ['03-09', 'Labour Day', 'VIC'], ['03-09', 'Canberra Day', 'ACT'],
      ['03-09', 'Adelaide Cup Day', 'SA'], ['03-09', 'Eight Hours Day', 'TAS'],
      ['04-03', 'Good Friday', ALL], ['04-04', 'Easter Saturday', 'ACT NSW NT QLD SA VIC'],
      ['04-05', 'Easter Sunday', 'ACT NSW NT QLD SA VIC WA'], ['04-06', 'Easter Monday', ALL],
      ['04-25', 'Anzac Day', ALL], ['04-27', 'Anzac Day (extra day)', 'ACT NSW WA'],
      ['05-04', 'Labour Day', 'QLD'], ['05-04', 'May Day', 'NT'],
      ['06-01', 'Reconciliation Day', 'ACT'], ['06-01', 'Western Australia Day', 'WA'],
      ['06-08', 'King\'s Birthday', 'ACT NSW NT SA TAS VIC'], ['08-03', 'Picnic Day', 'NT'],
      ['09-25', 'Friday before the AFL Grand Final', 'VIC'], ['09-28', 'King\'s Birthday', 'WA', REGIONAL],
      ['10-05', 'Labour Day', 'ACT NSW SA'], ['10-05', 'King\'s Birthday', 'QLD'], ['11-03', 'Melbourne Cup Day', 'VIC', REGIONAL],
      ['12-24', 'Christmas Eve', 'QLD', 'From 6pm.'], ['12-24', 'Christmas Eve', 'NT SA', 'From 7pm.'],
      ['12-25', 'Christmas Day', ALL], ['12-26', 'Boxing Day', 'ACT NSW NT QLD VIC WA'], ['12-26', 'Proclamation Day', 'SA'],
      ['12-28', 'Boxing Day (extra day)', 'ACT NSW NT QLD VIC WA'], ['12-28', 'Proclamation Day (extra day)', 'SA'],
      ['12-28', 'Boxing Day', 'TAS'], ['12-31', 'New Year\'s Eve', 'NT SA', 'From 7pm.'],
    ],
    2027: [
      ['01-01', 'New Year\'s Day', ALL], ['01-26', 'Australia Day', ALL],
      ['03-01', 'Labour Day', 'WA'], ['03-08', 'Labour Day', 'VIC'], ['03-08', 'Canberra Day', 'ACT'],
      ['03-08', 'Adelaide Cup Day', 'SA'], ['03-08', 'Eight Hours Day', 'TAS'],
      ['03-26', 'Good Friday', ALL], ['03-27', 'Easter Saturday', 'ACT NSW NT QLD SA VIC'],
      ['03-28', 'Easter Sunday', 'ACT NSW NT QLD SA VIC WA'], ['03-29', 'Easter Monday', ALL],
      ['04-25', 'Anzac Day', 'ACT NSW SA TAS VIC WA'], ['04-26', 'Anzac Day (extra day)', 'ACT NSW WA'], ['04-26', 'Anzac Day', 'NT QLD'],
      ['05-03', 'Labour Day', 'QLD'], ['05-03', 'May Day', 'NT'],
      ['05-31', 'Reconciliation Day', 'ACT'], ['06-07', 'Western Australia Day', 'WA'],
      ['06-14', 'King\'s Birthday', 'ACT NSW NT SA TAS VIC'], ['08-02', 'Picnic Day', 'NT'],
      ['09-27', 'King\'s Birthday', 'WA', REGIONAL], ['10-04', 'Labour Day', 'ACT NSW SA'], ['10-04', 'King\'s Birthday', 'QLD'],
      ['11-02', 'Melbourne Cup Day', 'VIC', REGIONAL],
      ['12-24', 'Christmas Eve', 'QLD', 'From 6pm.'], ['12-24', 'Christmas Eve', 'NT SA', 'From 7pm.'],
      ['12-25', 'Christmas Day', ALL], ['12-26', 'Boxing Day', 'ACT NSW NT QLD VIC WA'], ['12-26', 'Proclamation Day', 'SA'],
      ['12-27', 'Christmas Day (extra day)', ALL],
      ['12-28', 'Boxing Day (extra day)', 'ACT NSW NT QLD VIC WA'], ['12-28', 'Proclamation Day (extra day)', 'SA'],
      ['12-28', 'Boxing Day', 'TAS'], ['12-31', 'New Year\'s Eve', 'NT SA', 'From 7pm.'],
    ],
    // WA moves some holidays from 2028 and adds Easter Saturday and Show Day.
    2028: [
      ['01-01', 'New Year\'s Day', 'WA'], ['01-03', 'New Year\'s Day (extra day)', 'WA'], ['01-26', 'Australia Day', 'WA'],
      ['03-13', 'Labour Day', 'WA'], ['04-14', 'Good Friday', 'WA'], ['04-15', 'Easter Saturday', 'WA'], ['04-16', 'Easter Sunday', 'WA'],
      ['04-17', 'Easter Monday', 'WA'], ['04-25', 'Anzac Day', 'WA'], ['06-12', 'King\'s Birthday', 'WA'],
      ['09-25', 'Show Day', 'WA', 'Date still to be confirmed.'], ['11-13', 'Western Australia Day', 'WA'],
      ['12-25', 'Christmas Day', 'WA'], ['12-26', 'Boxing Day', 'WA'],
    ],
    2029: [
      ['01-01', 'New Year\'s Day', 'WA'], ['01-26', 'Australia Day', 'WA'], ['03-19', 'Labour Day', 'WA'],
      ['03-30', 'Good Friday', 'WA'], ['03-31', 'Easter Saturday', 'WA'], ['04-01', 'Easter Sunday', 'WA'], ['04-02', 'Easter Monday', 'WA'],
      ['04-25', 'Anzac Day', 'WA'], ['06-11', 'King\'s Birthday', 'WA'], ['09-24', 'Show Day', 'WA', 'Date still to be confirmed.'],
      ['11-12', 'Western Australia Day', 'WA'], ['12-25', 'Christmas Day', 'WA'], ['12-26', 'Boxing Day', 'WA'],
    ],
  };

  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };

  // ---- State: the one you picked, or a first guess from this device's time zone ----
  const ZONES = { Perth: 'WA', Eucla: 'WA', Sydney: 'NSW', Broken_Hill: 'NSW', Melbourne: 'VIC', Brisbane: 'QLD', Lindeman: 'QLD', Adelaide: 'SA', Darwin: 'NT', Hobart: 'TAS' };
  const guess = () => { try { const [a, z] = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/'); return a === 'Australia' && ZONES[z] || ''; } catch (_) { return ''; } };
  const picked = () => { const s = read('holidays.v1'); return !!(s && STATES[s.state]); };
  const state = () => (picked() ? read('holidays.v1').state : guess());
  const setState = (s) => { if (STATES[s]) write('holidays.v1', Object.assign({}, read('holidays.v1'), { state: s })); };

  // Every holiday for your state in date order. Until a state is known, only the days all of Australia shares.
  function list() {
    const st = state(), out = [];
    Object.keys(DAYS).forEach((y) => DAYS[y].forEach(([md, name, where, note]) => {
      if (st ? where.split(' ').includes(st) : where === ALL) out.push({ date: y + '-' + md, name, note: note || '' });
    }));
    return out;
  }
  const on = (date) => list().find((h) => h.date === date) || null;
  const next = (from, count) => list().filter((h) => h.date >= from).slice(0, count);

  // ---- What you decided about a holiday: 'asked' (for a shift) or 'skip' (taking it off) ----
  const plans = () => { const s = read('holidays.v1'); return s && s.plans && typeof s.plans === 'object' ? s.plans : {}; };
  const plan = (date) => plans()[date] || '';
  function setPlan(date, p) {
    const all = Object.assign({}, plans());
    if (p) all[date] = p; else delete all[date];
    write('holidays.v1', Object.assign({}, read('holidays.v1'), { plans: all }));
  }

  return { STATES, state, setState, list, on, next, plan, setPlan };
})();
