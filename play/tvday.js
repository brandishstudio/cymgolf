(window.FairBuild||={})['tvday.js']='sig197';
/* Getting ready for the televised open. Booking it sets a date two days out. Channel 19's trucks and crews arrive the day
   before, the club has a short list of jobs (each one raises the broadcast fee), golfers talk about little else, and on
   the day the tournament has its course to itself. State: s.business.tv until it tees off. What it looks like is in
   broadcast.js and the tournament itself is in club.js. */
window.FairTvDay = (() => {
  'use strict';
  const A = window.FairWorld, RULES = { lead: 2, start: 540, late: 660, each: 1000, plants: 5, near: 3.6 };
  const SOON = {
    far: ['They’re putting us on television. I’ve booked a haircut.', 'Did you hear? Cameras. Here. I need new trousers.', 'My sister wants tickets. My sister hates golf.', 'I’m going to stand near hole 1 and look important.', 'If anybody asks, I’ve always been a member here.'],
    eve: ['There’s a tower next to the green. It wasn’t there yesterday.', 'A man with a headset told me to walk more naturally.', 'Is it tomorrow? I’m nervous and I’m not even playing.', 'I asked the truck driver for an autograph. He gave me one.', 'I’ve been practicing my wave all day.', 'They measured my hat for glare.']
  };
  const COUNT = n => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][n] || String(n);
  function create(s, api) {
    const now = () => s.business?.tv || null, last = () => s.holes[17] || s.holes.at(-1);
    const line = h => h.points?.length ? h.points.map(p => Array.isArray(p) ? { x: p[0], y: p[1] } : p) : [h.tee, h.pin];
    function planted() {
      const h = last(), L = line(h); let n = 0;
      for (const p of Object.values(s.props)) { if (!p || !A.tools[p.kind]?.prop || A.amenities[p.kind] || ['kiosk', 'restroom', 'worksite'].includes(p.kind)) continue; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], q = (b.x - a.x) ** 2 + (b.y - a.y) ** 2, t = q ? A.clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / q, 0, 1) : 0; if (Math.hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t) < RULES.near) { n++; break } } }
      return n;
    }
    // What the network would like done, checked against the real course every time.
    function tasks() {
      const t = now(); if (!t) return []; const h = last(), got = Math.max(0, planted() - t.plants);
      return [
        { id: 'grounds', text: 'Keep every hole open and mowed', how: 'Repair any damage and cut any long grass before they tee off.', done: !api.closures() && !api.damage() && api.wear() < .08 },
        { id: 'stand', text: 'Freshen up the grandstand', how: 'Tap it, then Freshen up. It’s where the cameras point first.', done: api.shine('grandstand') >= 95 },
        { id: 'plants', text: 'Plant ' + RULES.plants + ' things along hole ' + h.id, how: 'Trees, flowers or landmarks close to the last hole. ' + Math.min(got, RULES.plants) + ' of ' + RULES.plants + ' so far.', done: got >= RULES.plants },
        { id: 'walk', text: 'Play hole ' + h.id + ' yourself', how: 'The camera crew needs somebody to practice on. Any score will do.', done: !!t.walked }
      ];
    }
    const ready = () => tasks().filter(x => x.done).length;
    // Why the open can't tee off right now, or nothing.
    const blocker = () => api.active() ? 'another tournament is still in play' : api.closures() ? 'a hole is closed for repairs' : api.star() ? api.star() + ' is out on the course' : api.outing() ? 'the course is reserved' : '';
    function book(fee, count) {
      const t = s.business.tv = { day: s.day + RULES.lead, booked: s.day, fee, count, plants: planted() };
      api.message('Channel 19', 'The televised open is set for day ' + t.day + ' at 9:00 AM. Our trucks get there the day before. Events has a short list of things that would look nice on camera, and each one adds ' + api.money(RULES.each) + ' to the fee.', 'events');
      api.celebrate('tvsoon', { stage: 'booked', day: t.day, hole: last().id }); return t;
    }
    function morning() {
      const t = now(); if (!t) return; const d = t.day - s.day;
      if (d === 1) api.celebrate('tvsoon', { stage: 'eve', day: t.day, ready: ready() }); else if (d <= 0 && !blocker()) api.celebrate('tvsoon', { stage: 'day', day: t.day, ready: ready() });
    }
    function tick() {
      const t = now(); if (!t || s.day < t.day || s.minutes < RULES.start) return; const why = blocker();
      if (s.minutes > RULES.late || why && s.minutes === RULES.late) { t.day = s.day + 1; api.message('Channel 19', 'We can’t go on air today because ' + (why || 'we missed our start') + '. We’ll tee off tomorrow at 9:00 AM instead.', 'events'); api.changed(); return }
      if (why) return; const n = ready(), r = api.start(t.fee, t.count); if (!r?.ok) { t.day = s.day + 1; return } r.event.ready = n; delete s.business.tv; api.changed();
    }
    // The first course belongs to the tournament from the morning of the day until it's over.
    const closed = () => s.business?.active?.kind === 'televised' || !!now() && s.day >= now().day && s.minutes <= RULES.late && !blocker();
    const played = h => { const t = now(); if (t && h === last()) t.walked = true };
    function goal() { const t = now(); if (!t || s.day >= t.day) return null; const n = ready(), all = tasks().length; return n >= all ? null : { id: 'tvday', text: 'Get ready for TV day ' + (t.day - s.day === 1 ? 'tomorrow' : 'on day ' + t.day), target: all, value: n, reward: RULES.each, each: true, now: true } }
    // The finish. Once everybody still playing is on their last green, the clock waits for the player (never mid-round).
    const open = () => { const e = s.business?.active; return e?.kind === 'televised' ? e : null }, out = e => s.guests.filter(g => g.eventId === e.id && e.field.find(r => r.guest === g.id)?.cards.length < e.holes);
    // The leader goes last. With one hole to play, whoever is in front waits on the tee until the rest are in, so the
    // last putt is the one that settles it. (Left alone, the best score always finishes first: fewer shots, less time.)
    function anchor(g) {
      const e = open(); if (!e || e.route || g.eventId !== e.id || g.swings) return false; const me = e.field.find(r => r.guest === g.id); if (!me || me.cards.length !== e.holes - 1) return false;
      const on = e.field.filter(r => r !== me && r.cards.length < e.holes); if (!on.length) return false; const v = r => r.strokes - r.par;
      return !e.field.some(r => r !== me && r.cards.length < e.holes && (v(r) < v(me) || v(r) === v(me) && r.guest < me.guest));
    }
    function closing() {
      const e = open(); if (!e || e.finale || s.round) return; const left = out(e); if (!left.length || left.some(g => e.field.find(r => r.guest === g.id).cards.length !== e.holes - 1)) return;
      if (left.every(g => g.sunk || g.swings && ['ready', 'walk'].includes(g.phase) && ['green', 'fringe'].includes(A.material(s, g.ball.x, g.ball.y))) && left.some(g => !g.sunk && g.phase === 'ready')) { e.finale = 'offer'; api.changed() }
    }
    // What's at stake, from the real scores: a putt to win, a putt to tie, or nothing but pride.
    function final() {
      const e = open(); if (!e) return null; const left = out(e), done = e.field.filter(r => r.cards.length >= e.holes), best = done.length ? Math.min(...done.map(r => r.strokes - r.par)) : Infinity, par = v => v === 0 ? 'even' : (v > 0 ? '+' : '-') + Math.abs(v), name = n => n;
      const now = left.map(g => { const h = s.holes[g.hole], r = e.field.find(r => r.guest === g.id); return { g, v: g.score + (g.sunk ? 0 : 1) - r.par - h.par } }).sort((a, b) => a.v - b.v), top = now[0]; if (!top) return null;
      const lead = done.filter(r => r.strokes - r.par === best), who = lead.length === 1 ? name(lead[0].name) + ' is' : COUNT(lead.length) + ' golfers are', same = now.filter(x => x.v === top.v && !x.g.sunk).length;
      const first = name(top.g.name), putts = ['', 'this putt', 'two putts', 'three putts', 'four putts'], spare = best - top.v;
      const text = top.v > best ? (lead.length === 1 ? name(lead[0].name) + ' has won it at ' + par(best) + '. ' + first + ' still has to finish, in front of everybody.' : COUNT(lead.length) + ' golfers have tied at ' + par(best) + '. ' + first + ' still has to finish, in front of everybody.') : top.g.sunk ? first + ' has just finished at ' + par(top.v) + '. One more chance to catch up.' : spare === 0 ? who + ' in at ' + par(best) + '. ' + first + ' needs this putt to tie.' : best < Infinity ? who + ' in at ' + par(best) + '. ' + first + (spare === 1 ? ' has this putt to win the open.' : spare <= 4 ? ' has ' + putts[spare] + ' to win the open.' : ' only has to find the cup to win the open.') : same > 1 ? 'Nobody has finished yet, and ' + same + ' of them can win it from here.' : first + ' has a putt to win the open.';
      return { text, hole: s.holes[left[0].hole], solo: left.length === 1 };
    }
    const hold = () => s.round ? '' : open()?.finale === 'offer' ? 'offer' : s.business?.history?.[0]?.trophy === 'due' ? 'trophy' : '';
    function answer(watch) { const e = open(); if (e) { e.finale = watch ? 'watch' : 'skip'; api.changed() } }
    function finish() { const e = s.business?.history?.[0]; if (e?.trophy === 'due') { e.trophy = 'done'; api.over(e); api.changed() } }
    const when = () => { const t = now(), d = t ? t.day - s.day : 0; return d > 1 ? 'in ' + d + ' days' : d === 1 ? 'tomorrow' : s.minutes < RULES.start ? 'today at 9:00 AM' : 'today' };
    const talk = n => { const t = now(); if (!t) return null; const L = SOON[t.day - s.day >= 2 ? 'far' : 'eve']; return L[Math.floor(A.hash(n, s.day, 971) * L.length)] };
    return { RULES, now, tasks, ready, book, morning, tick, closed, played, goal, when, talk, blocker, anchor, closing, final, hold, answer, finish };
  }
  return Object.freeze({ create, RULES });
})();
