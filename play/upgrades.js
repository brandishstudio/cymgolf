(window.FairBuild||={})['upgrades.js']='sig200';
/* Facility upgrades and the critic. Every facility has two upgrades you can see on the course (assets/upgrades.js), and the
   clubhouse grill has a chef's table. Upgrades are bought from the Facilities page; the building stays open while the crew
   works. The critic from The Back Nine Review drops in unannounced every few days and hands out one award per facility. They
   can't be bought, only earned, and a rival club can take one back.
   The level is the building's own variant (0, 1 or 2). p.up is the job in progress. s.awards and s.care hold the rest. */
(() => {
  'use strict';
  const A = window.FairWorld;
  // cap and rate are guests and dollars a guest. Each level says what it is now, not what it adds.
  const LIST = {
    bar: { award: 'Best Burger at the Turn', now: { cap: 30, rate: 8 }, steps: [
      { name: 'Fire pit patio', days: 1, cap: 40, rate: 10, upkeep: 65, line: 'Chairs round a fire, so people stay for a second one.' },
      { name: 'Rooftop deck', days: 2, cap: 50, rate: 14, upkeep: 95, line: 'A whole second floor with a view of everyone’s putting.' }] },
    drivingRange: { award: 'Best Place to Fix a Slice', now: { cap: 35, rate: 12 }, steps: [
      { name: 'Covered bays', days: 2, cap: 45, rate: 15, upkeep: 110, line: 'A long roof over the tee line. Rain is no longer an excuse.' },
      { name: 'Night lights', days: 2, cap: 55, rate: 20, upkeep: 160, line: 'Floodlights, glowing targets and a leaderboard.' }] },
    ballroom: { award: 'Wedding Venue of the Year', now: { cap: 45, rate: 18 }, steps: [
      { name: 'Garden terrace', days: 3, cap: 50, rate: 25, upkeep: 175, line: 'A pergola, roses and a fountain for the photographs.' },
      { name: 'Glass dome', days: 5, cap: 60, rate: 34, upkeep: 250, line: 'Dancing under the stars, with a roof on.' }] },
    spa: { award: 'Most Relaxed Golfers', now: { cap: 40, rate: 22 }, steps: [
      { name: 'Hot springs', days: 3, cap: 50, rate: 28, upkeep: 220, line: 'A warm cascade into the pool. Nobody asks where it comes from.' },
      { name: 'Lake pavilion', days: 4, cap: 60, rate: 38, upkeep: 310, line: 'A tea house on its own water, for golfers who shot 112.' }] },
    lodge: { award: 'Best Golf Getaway', now: { cap: 40, rate: 30 }, steps: [
      { name: 'Private cabins', days: 4, cap: 50, rate: 40, upkeep: 310, line: 'Two little log cabins, each with its own porch light.' },
      { name: 'Penthouse wing', days: 6, cap: 60, rate: 55, upkeep: 440, line: 'A stone tower with a balcony. The top floor has the good towels.' }] },
    pool: { award: 'Best Cannonball', now: { cap: 45, rate: 20 }, steps: [
      { name: 'Swim-up bar', days: 2, cap: 50, rate: 30, upkeep: 210, line: 'A thatched bar with stools in the water.' },
      { name: 'Waterslide', days: 3, cap: 60, rate: 42, upkeep: 300, line: 'Thirty feet of yellow chute. Members say it’s for the children.' }] },
    courts: { award: 'Loudest Pickleball', now: { cap: 40, rate: 17 }, steps: [
      { name: 'Court lights', days: 2, cap: 45, rate: 25, upkeep: 145, line: 'Tall floods on every corner, so dusk can’t save you.' },
      { name: 'Center court', days: 3, cap: 60, rate: 32, upkeep: 210, line: 'Proper stands, a trophy and people who shush.' }] },
    simulator: { award: 'Best Golf Without Weather', now: { cap: 30, rate: 25 }, steps: [
      { name: 'More bays', days: 3, cap: 40, rate: 32, upkeep: 195, line: 'A second floor, playing somewhere sunnier.' },
      { name: 'Late-night lounge', days: 4, cap: 50, rate: 42, upkeep: 280, line: 'A rooftop bar with a sign you can read from the 14th.' }] },
    par3: { award: 'Best Short Course', now: { cap: 40, rate: 14 }, steps: [
      { name: 'Evening lights', days: 3, cap: 55, rate: 20, upkeep: 280, line: 'Lanterns from pole to pole, so families stay past dinner.' },
      { name: 'Island green', days: 5, cap: 75, rate: 27, upkeep: 400, line: 'A bigger pond, a bridge and a lot of lost balls.' }] },
    grandstand: { award: 'Loudest Crowd', now: { cap: 40, rate: 20, tv: 12000, season: 14 }, steps: [
      { name: 'Luxury boxes', days: 4, cap: 60, rate: 30, tv: 17000, season: 14, upkeep: 250, line: 'A glass level above the canopy, with waiters.' },
      { name: 'Giant scoreboard', days: 5, cap: 90, rate: 35, tv: 27000, season: 12, upkeep: 360, line: 'Big enough to be embarrassed on from the parking lot.' }] },
    helipad: { award: 'Fewest Complaints', now: { lo: 2, hi: 3, tipLo: 1500, tipHi: 4000 }, steps: [
      { name: 'VIP lounge', days: 2, lo: 2, hi: 3, tipLo: 2800, tipHi: 6200, upkeep: 350, line: 'Glass walls, a plum carpet and somebody holding a tray.' },
      { name: 'Second pad', days: 4, lo: 1, hi: 2, tipLo: 3500, tipHi: 7000, upkeep: 500, line: 'VIPs visit more often when there’s somewhere to park.' }] },
    grill: { award: 'Best Restaurants', now: {}, base: 6000, steps: [{ name: 'Chef’s table', days: 2, cap: 8, rate: 45, upkeep: 60, line: 'Eight seats by the flat-top and a menu nobody can pronounce.' }] }
  };
  const KINDS = Object.keys(LIST);
  const RULES = {
    price: [1, 2],            // each step costs this many times the building
    fade: 2.5, polish: .06,   // how fast the shine goes (points of 100 a day), and what restoring it costs (share of everything spent)
    first: 3, gap: [4, 6], judge: 3, // days before the first visit, days between visits, facilities judged each time
    build: [24, 42, 58], grill: [34, 58], // points for the level
    bar: 66, climb: 4, most: 4, tough: { helipad: 14 }, top: 86, // what it takes to win. The rivals get better every time you beat them, and ease off once they've won
    prize: .15, draw: .015    // an award adds 15% to that facility's income and 1.5% more golfers
  };
  const CRITIC = 'Barnaby Crisp', PAPER = 'The Back Nine Review';
  const RIVALS = ['The Gilded Goose', 'Soggy Bottom Links', 'Upper Crust Country Club', 'Pretentia Pines', 'Old Money Meadows', 'Lake Wobble Golf Club'];
  const SAYS = {
    bar: ['The burger was honest. I can’t say that about the foursome beside me.', 'The burger arrived before my regrets.'],
    drivingRange: ['My slice is now a fade with paperwork.', 'I hit a hundred balls. Two were good. Both were witnessed.'],
    ballroom: ['I cried at a stranger’s wedding and stayed for the cake.', 'The dance floor has seen things.'],
    spa: ['I fell asleep in a robe that wasn’t mine.', 'I have never cared less about a double bogey.'],
    lodge: ['The pillow has a better short game than I do.', 'I asked for a view. They gave me several.'],
    pool: ['The splash reached the third row. I was in the third row.', 'A man of seventy did a cannonball. I stood.'],
    courts: ['I could hear it from the highway. Magnificent.', 'Two people argued about a line for an hour. Five stars.'],
    simulator: ['I shot 74 indoors. I will not be taking questions.', 'No wind, no sun, no excuses.'],
    par3: ['I lost to a nine-year-old. She was gracious.', 'Every hole ends just as I start to get angry.'],
    grandstand: ['Somebody cheered my walk to the restroom.', 'The wave went round twice. It’s one stand.'],
    helipad: ['There were no complaints. I checked for a pulse.', 'A man in a scarf said it was fine. I have never seen that before.'],
    grill: ['I ordered the soup. The soup ordered me to sit down.', 'I licked the plate and have no regrets.']
  };
  const WEAK = { level: ['It needs an upgrade to compete.', 'It needs more to talk about.'], shine: ['It’s looking tired.', 'The paint has given up.'], golfers: ['The golfers I met were not happy.', 'Your golfers sighed a lot.'], crowd: ['It was very quiet.', 'I was the crowd.'], grounds: ['The grounds were a mess.', 'I had to step over things.'] };

  function create(s, api) {
    const up = s.upgrades ||= {}, care = s.care ||= {}, book = s.awards ||= { held: {}, wins: {}, last: {}, log: [] };
    const find = kind => Object.values(s.props).find(p => p?.kind === kind);
    // The casino has no upgrades. Its variant says whether it's being built or is a private card room, so it's always level 0.
    const level = kind => kind === 'grill' ? up.grill?.level || 0 : LIST[kind] ? Math.min(2, find(kind)?.variant || 0) : 0;
    const job = kind => (kind === 'grill' ? up.grill?.job : find(kind)?.up) || null;
    const open = kind => kind === 'grill' ? !!api.grill()?.owned && api.unlocked() : !!find(kind);
    const now = kind => { const l = level(kind); return l ? LIST[kind].steps[l - 1] : LIST[kind]?.now };
    const cost = (kind, l = level(kind)) => kind === 'grill' ? LIST.grill.base : A.amenities[kind].cost * RULES.price[l];
    const next = kind => LIST[kind]?.steps[level(kind)] || null;
    const upkeep = kind => level(kind) ? now(kind).upkeep : kind === 'grill' ? 0 : A.amenities[kind]?.upkeep || 0;
    // Everything put into a facility so far, upgrades under way included.
    const invested = (kind, p = find(kind)) => { let n = 0; const l = kind === 'grill' ? level(kind) : p?.variant || 0, going = kind === 'grill' ? !!job(kind) : !!p?.up; for (let i = 0; i < l + (going ? 1 : 0); i++) n += cost(kind, i); return n };
    const bonus = kind => 1 + (book.held[kind] ? RULES.prize : 0);
    const held = () => KINDS.filter(k => book.held[k] && open(k));
    const pull = () => 1 + held().length * RULES.draw;
    // How fresh it looks: 100 when new, upgraded or just refreshed.
    const since = kind => Math.max(care[kind] ?? 0, kind === 'grill' ? up.grill?.day ?? s.day : find(kind)?.builtDay ?? 0);
    const shine = kind => Math.round(A.clamp(100 - Math.max(0, s.day - since(kind)) * RULES.fade, 0, 100));
    const polishCost = kind => Math.max(100, Math.round((invested(kind) + (kind === 'grill' ? 850 : A.amenities[kind].cost)) * RULES.polish / 50) * 50);

    function start(kind) {
      const step = LIST[kind] && next(kind); if (!step || !open(kind)) return { error: 'There’s nothing to upgrade there.' };
      if (job(kind)) return { error: 'The crew is already working on it.' };
      const price = cost(kind); if (s.cash < price) return { error: 'You need ' + api.money(price) + ' in club funds for the ' + step.name.toLowerCase() + '.' };
      const p = find(kind), work = { kind, makes: kind, to: level(kind) + 1, startDay: s.day, startMinute: s.minutes, days: step.days };
      if (kind === 'grill') (up.grill ||= { level: 0 }).job = work; else { work.x = p.x; work.y = p.y; p.up = work }
      api.spend(price); api.note('Club architect', 'Work started on the ' + step.name.toLowerCase() + '. It stays open while the crew is there.'); api.changed(); try { window.FairTrack?.did('facility_upgraded', kind, work.to) } catch {} return { ok: true, step, price };
    }
    // Called every ten minutes with the other builds.
    function finish() {
      let any = false;
      for (const kind of KINDS) {
        const j = job(kind); if (!j || (s.day - j.startDay) * 600 + s.minutes - j.startMinute < j.days * 600) continue;
        const step = LIST[kind].steps[j.to - 1], p = find(kind);
        if (kind === 'grill') { up.grill.level = j.to; delete up.grill.job; up.grill.day = s.day } else { p.variant = j.to; delete p.up }
        care[kind] = s.day; any = true;
        api.note('Club architect', step.name + ' is finished.'); api.celebrate('upgraded', { kind, name: step.name, at: name(kind), top: j.to === LIST[kind].steps.length });
      }
      return any;
    }
    const name = kind => kind === 'grill' ? 'Clubhouse grill' : A.amenities[kind].name;
    function polish(kind) {
      if (!open(kind)) return { error: 'It isn’t open yet.' }; if (shine(kind) >= 100) return { error: 'It already looks its best.' };
      const price = polishCost(kind); if (s.cash < price) return { error: 'You need ' + api.money(price) + ' to refresh it.' };
      care[kind] = s.day; api.spend(price); api.note('Grounds crew', name(kind) + ' got a fresh coat of paint and a good scrub.'); api.changed(); return { ok: true, price };
    }

    // ---------- The critic ----------
    const parts = kind => {
      const stars = api.rating(), busy = A.clamp(api.demand() / 55, 0, 1);
      return { level: (kind === 'grill' ? RULES.grill : RULES.build)[level(kind)], golfers: A.clamp((stars - 3) * 10, 0, 15), crowd: busy * 10, shine: shine(kind) * .15, grounds: -A.clamp(api.wear() * 12 + (api.trouble() ? 5 : 0), 0, 12) };
    };
    const ROOM = { level: 58, golfers: 15, crowd: 10, shine: 15, grounds: 0 };
    const total = p => Object.values(p).reduce((a, b) => a + b, 0);
    const score = kind => Math.round(A.clamp(total(parts(kind)), 0, 100));
    const mark = kind => Math.min(RULES.top, RULES.bar + (RULES.tough[kind] || 0) + Math.min(RULES.most, book.wins[kind] || 0) * RULES.climb);
    // Nobody has ever won Fewest Complaints.
    const rival = kind => kind === 'helipad' && !book.broke ? null : RIVALS[Math.floor(A.hash(s.mapSeed || 1, KINDS.indexOf(kind) + (book.wins[kind] || 0) * 13, 307) * RIVALS.length)];
    // The thing holding a facility back the most, as advice.
    function weakest(kind) {
      const p = parts(kind); let out = 'level', gap = -1;
      for (const k of Object.keys(ROOM)) { if (k === 'level' && !next(kind)) continue; const g = (k === 'level' ? .75 : 1) * (ROOM[k] - p[k]); if (g > gap) { gap = g; out = k } }
      return out;
    }
    const ADVICE = { level: k => 'An upgrade would do the most: ' + next(k)?.name.toLowerCase() + '.', shine: () => 'A refresh would do the most right now.', golfers: () => 'Happier golfers would do the most. See Golfer feedback.', crowd: () => 'A busier club would do the most.', grounds: () => 'Tidying up the course would do the most.' };
    const ready = () => api.unlocked() && !!s.charter.mode && KINDS.some(k => ripe(k));
    const ripe = kind => open(kind) && (kind === 'grill' ? level(kind) > 0 : s.day - (find(kind).builtDay ?? 0) >= 2);
    function plan() { if (!Number.isFinite(book.next)) { if (ready()) book.next = s.day + RULES.first; return } if (book.next < s.day) book.next = s.day }
    const visiting = () => book.next === s.day && ready();
    // At closing time on the day of a visit: judge whatever has waited longest, and always check the awards already held.
    function visit() {
      const due = KINDS.filter(ripe).sort((a, b) => (book.last[a]?.day ?? -1) - (book.last[b]?.day ?? -1) || KINDS.indexOf(a) - KINDS.indexOf(b)).slice(0, RULES.judge), results = [];
      for (const kind of due) {
        const mine = score(kind) + Math.round((A.hash(s.day, KINDS.indexOf(kind), 311) - .5) * 4), theirs = mark(kind) + Math.round((A.hash(s.day, KINDS.indexOf(kind), 313) - .5) * 6), had = !!book.held[kind], won = mine >= theirs, club = rival(kind), weak = weakest(kind);
        if (won) { book.wins[kind] = (book.wins[kind] || 0) + 1; if (!had) { book.held[kind] = { day: s.day }; if (kind === 'helipad') book.broke = true } } else if (had) { delete book.held[kind]; book.wins[kind] = Math.max(0, Math.min(RULES.most, book.wins[kind] || 0) - 2) }
        const list = won ? SAYS[kind] : WEAK[weak], says = list[Math.floor(A.hash(s.day, KINDS.indexOf(kind), 317) * list.length)];
        const r = { kind, award: LIST[kind].award, mine: A.clamp(mine, 0, 100), theirs, won, had, club, weak, says, day: s.day }; book.last[kind] = r; results.push(r);
      }
      book.count = (book.count || 0) + 1; book.next = s.day + RULES.gap[0] + Math.floor(A.hash(s.day, s.mapSeed || 1, 319) * (RULES.gap[1] - RULES.gap[0] + 1));
      if (!results.length) return;
      const gained = results.filter(r => r.won && !r.had), lost = results.filter(r => !r.won && r.had);
      for (const r of gained) book.log.unshift({ day: s.day, kind: r.kind, won: true, club: r.club }); for (const r of lost) book.log.unshift({ day: s.day, kind: r.kind, won: false, club: r.club }); book.log = book.log.slice(0, 20); book.best = Math.max(book.best || 0, held().length);
      for (const r of gained) api.note(PAPER, r.award + ': you ' + (r.club ? 'beat ' + r.club : 'are the first ever winner') + ', ' + r.mine + ' to ' + r.theirs + '.'); for (const r of lost) api.note(PAPER, r.award + ' went to ' + r.club + ', ' + r.theirs + ' to ' + r.mine + '.');
      api.celebrate(gained.length || lost.length ? 'critic' : 'criticPass', { results: results.map(({ kind, award, mine, theirs, won, had, club, says }) => ({ kind, award, mine, theirs, won, had, club, says })), gained: gained.length, lost: lost.length, held: held().length });
    }
    // The chef's table is paid for when the day closes, and so is its share of the wages.
    function closeDay() {
      if (level('grill') && api.grill()?.trading) { const w = LIST.grill.steps[0], n = Math.round(w.cap * w.rate * A.clamp(api.rating() / 4, .5, 1) * A.clamp(api.demand() / 20, 0, 1) * bonus('grill')); if (n) api.earn(n, 'grill'); up.grill.last = n }
      for (const k of Object.keys(book.held)) if (!open(k)) delete book.held[k];
      plan(); if (visiting()) visit();
    }
    // Everything the Facilities page shows about one.
    function info(kind) {
      const l = level(kind), step = next(kind);
      return { kind, name: name(kind), level: l, levels: LIST[kind].steps.length, open: open(kind), owned: LIST[kind].steps.slice(0, l), step, price: step ? cost(kind) : 0, job: job(kind), shine: shine(kind), polish: polishCost(kind), award: LIST[kind].award, held: book.held[kind] || null, last: book.last[kind] || null, score: open(kind) ? score(kind) : 0, mark: mark(kind), rival: rival(kind), advice: open(kind) ? ADVICE[weakest(kind)](kind) : '' };
    }
    // What the next upgrade changes, in the terms that facility earns in. Money is a day at a club this busy, before upkeep.
    function gain(kind) {
      const step = next(kind), a = now(kind); if (!step) return null; const more = step.upkeep - upkeep(kind), q = A.clamp(api.rating() / 4, .5, 1), busy = Math.max(api.demand(), s.finished?.[0]?.visits || 0);
      if (kind === 'helipad') return { text: 'Tips of ' + api.money(step.tipLo) + ' to ' + api.money(step.tipHi) + ', ' + (step.lo < 2 ? 'every day or two' : 'every two or three days'), more };
      if (kind === 'grandstand') return { text: step.cap + ' seats at ' + api.money(step.rate) + ', and a TV fee that starts at ' + api.money(step.tv) + (step.season < 14 ? ' every ' + step.season + ' days' : ''), more };
      const fixed = ['courts', 'par3', 'simulator'].includes(kind), at = v => v.cap ? (kind === 'grill' ? v.cap : fixed ? v.cap : Math.min(v.cap, busy)) * v.rate * q * bonus(kind) : 0;
      return { text: 'Room for ' + step.cap + ' at ' + api.money(step.rate) + ' each', day: Math.max(0, Math.round((at(step) - at(a)) / 10) * 10), more };
    }
    return { LIST, book, level, now, next, job, jobs: () => KINDS.map(k => job(k)).filter(Boolean), start, finish, invested, upkeep, bonus, held, pull, shine, polish, polishCost, closeDay, visiting, info, gain, score, mark, name, open, visit, members: () => held().length, wages: () => level('grill') ? LIST.grill.steps[0].upkeep : 0 };
  }
  window.FairUpgrades = Object.freeze({ create, LIST, KINDS, RULES, CRITIC, PAPER, RIVALS });
})();
