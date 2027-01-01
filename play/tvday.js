(window.FairBuild||={})['tvday.js']='sig184';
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
    const when = () => { const t = now(), d = t ? t.day - s.day : 0; return d > 1 ? 'in ' + d + ' days' : d === 1 ? 'tomorrow' : s.minutes < RULES.start ? 'today at 9:00 AM' : 'today' };
    const talk = n => { const t = now(); if (!t) return null; const L = SOON[t.day - s.day >= 2 ? 'far' : 'eve']; return L[Math.floor(A.hash(n, s.day, 971) * L.length)] };
    return { RULES, now, tasks, ready, book, morning, tick, closed, played, goal, when, talk, blocker };
  }
  return Object.freeze({ create, RULES });
})();
