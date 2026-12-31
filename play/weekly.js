(window.FairBuild||={})['weekly.js']='sig9004';
/* The committee's weekly goal: one at a time from nine holes, picked from what this club actually does, worth
   about two days of its usual profit. Missing one costs nothing. State is in s.weekly; engine.js calls tick(),
   closeDay() and startDay(). */
(() => {
  'use strict';
  const A = window.FairWorld;
  const RULES = { days: 7, pay: 2, least: 600, most: 8000, stretch: 1.06, waitOk: 5, waitDays: 3 };
  function create(s, api) {
    const w = s.weekly ||= {}; w.log ||= []; w.recent ||= []; w.done ||= 0;
    const to = (n, step) => Math.max(step, Math.ceil(n / step) * step);
    const trading = id => api.outletOpen(id) && api.outlets()[id]?.trading, sold = id => api.outlets()[id]?.units || 0;
    const days = () => (s.finished || []).slice(0, 5).filter(d => Number.isFinite(d.operatingIncome));
    const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
    // How many a business sells on a usual day, from the closes on record. Null until there are two to compare.
    const perDay = id => { const l = w.log.filter(d => d.units?.[id] !== undefined); return l.length < 3 ? null : (l[0].units[id] - l.at(-1).units[id]) / (l[0].day - l.at(-1).day) };
    const plants = () => Object.values(s.props || {}).filter(p => p && !A.amenities[p.makes || p.kind] && p.kind !== 'worksite').length;
    const sales = (id, one, text, how) => ({ fits: () => trading(id) && (perDay(id) || 0) >= 4, target: () => to(perDay(id) * RULES.days * RULES.stretch, 5), text: n => text(n), read: () => sold(id), how, one });
    const KINDS = {
      golfers: { fits: () => days().length > 2, target: () => to(mean(days().map(d => d.visits)) * RULES.days * .99, 5), text: n => 'Welcome ' + n.toLocaleString('en-US') + ' golfers this week', read: () => s.totalVisits || 0, how: () => s.charter.mode === 'private' ? 'Lower dues or a campaign from the Marketing page bring more members.' : 'A lower green fee or a campaign from the Marketing page fills more tee times.' },
      profit: { money: true, fits: () => days().length > 2 && api.profit() >= 200, target: () => to(api.profit() * RULES.days * RULES.stretch, 100), text: n => 'Clear ' + api.money(n) + ' from operations this week', read: () => w.goal?.banked || 0, how: () => 'It counts at the end of each day, after wages and upkeep.' },
      grill: sales('grill', 'meal', n => 'Serve ' + n + ' grill meals this week', () => 'A lower price brings more diners.'),
      shop: sales('shop', 'item', n => 'Sell ' + n + ' items in the pro shop this week', () => 'A lower price sells more.'),
      cart: sales('cart', 'sale', n => 'Make ' + n + ' snack and drink sales from Maya this week', () => 'Golfers get hungry after the eighth hole.'),
      wait: { fits: () => (s.ratingLog || []).slice(0, 4).some(d => slow(d)), target: () => RULES.waitDays, text: n => 'Keep every tee wait under ' + RULES.waitOk + ' minutes for ' + n + ' days', read: () => w.goal?.banked || 0, how: () => 'A course marshal and shorter walks to the next tee both help.' },
      round: { pay: 1.2, fits: () => true, target: () => 1, text: () => 'Finish a round at your own club this week', read: () => s.personalRounds || 0, how: () => 'Nine holes or 18, either counts. A single hole doesn’t.' },
      plant: { pay: 1.2, fits: () => true, target: () => 8, text: n => 'Add ' + n + ' plants or pieces of scenery this week', read: plants, how: () => 'Put them beside a hole and they help your Scenery score too.' }
    };
    const slow = d => Object.values(d?.holes || {}).some(h => h.dayGroups >= 2 && h.dayWait >= RULES.waitOk);
    const open = () => s.holes.length >= 9 && !!s.charter.mode;
    const reward = kind => Math.round(A.clamp(api.profit() * (kind.pay || RULES.pay), RULES.least, RULES.most) / 50) * 50;
    function begin() {
      const fits = Object.keys(KINDS).filter(k => { try { return KINDS[k].fits() } catch { return false } });
      const fresh = fits.filter(k => !w.recent.includes(k)), pool = fresh.length ? fresh : fits.filter(k => k !== w.recent[0]);
      const id = pool[Math.floor(A.hash(s.day, w.done + w.recent.length, 731) * pool.length) % pool.length]; if (!id) return;
      const k = KINDS[id], target = k.target();
      w.goal = { id, target, reward: reward(k), start: s.day, end: s.day + RULES.days - 1, base: 0, banked: 0 };
      if (id !== 'profit' && id !== 'wait') w.goal.base = k.read();
      w.recent = [id, ...w.recent].slice(0, 3); w.next = w.goal.end + 1;
      api.celebrate('weekly', { text: k.text(target), amount: w.goal.reward, days: RULES.days });
    }
    const value = g => Math.max(0, Math.min(g.target, KINDS[g.id].read() - g.base));
    function check() {
      const g = w.goal; if (!g || g.won || !KINDS[g.id] || value(g) < g.target) return;
      g.won = s.day; w.done++; api.earn(g.reward, 'other'); const text = KINDS[g.id].text(g.target);
      api.note('Club committee', text + ': done. Weekly award ' + api.money(g.reward) + '.');
      api.celebrate('weeklyDone', { amount: g.reward, text, next: w.next });
    }
    function tick() { if (!open()) return; if (!w.goal && !(s.day < w.next)) begin(); check() }
    function closeDay() {
      const o = api.outlets(), today = s.finished?.[0];
      w.log.unshift({ day: s.day, units: Object.fromEntries(Object.keys(o).map(id => [id, o[id].units || 0])) }); w.log = w.log.slice(0, 8);
      const g = w.goal; if (!g) return;
      if (!g.won) {
        if (g.id === 'profit' && today?.day === s.day) g.banked = Math.max(0, g.banked + Math.round(today.operatingIncome - today.operatingCost));
        const r = s.ratingLog?.[0]; if (g.id === 'wait' && r?.day === s.day && Object.values(r.holes || {}).some(h => h.dayGroups >= 2) && !slow(r)) g.banked++;
        check();
      }
      if (s.day >= g.end) { if (!g.won) api.note('Club committee', 'The weekly goal ran out of time. There’s a new one in the morning.'); w.goal = null }
    }
    // What the objectives panel and Gus's bar show.
    function current() {
      const g = w.goal; if (!open() || !g || !KINDS[g.id]) return null; const k = KINDS[g.id];
      return { weekly: true, id: g.id, text: k.text(g.target), value: g.won ? g.target : value(g), target: g.target, reward: g.reward, money: !!k.money, done: !!g.won, left: Math.max(1, g.end - s.day + 1), next: w.next, how: k.how(), count: w.done };
    }
    return { book: w, tick, closeDay, current, KINDS: Object.keys(KINDS), RULES };
  }
  window.FairWeekly = Object.freeze({ create, RULES });
})();
