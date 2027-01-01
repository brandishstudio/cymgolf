(window.FairBuild||={})['clubs.js']='sig184';
/* More than one club. The first club keeps its own save, untouched. A rescue is a second club with a save of its
   own: somebody else's run-down course, a loan at the bank and four jobs that bring it back. Which club is open is
   kept in cymgolf.clubs, with a short summary of each one for the list and for the manager's daily share.
   Also here: the road to the casino, the other thing to do after a perfect 100.
   Loaded before signature.js and engine.js, because engine.js asks for the save's name here.
   State: s.next = {asked, path}, s.rescue = {id, debt, start, done:{job:day}}. */
window.FairClubs = (() => {
  'use strict';
  const HOME = 'fairway-club.pine-hollow.v1', BOOK = 'cymgolf.clubs', A = window.FairWorld;
  const RULES = { share: .1, most: 500, name: 6, payment: 200, holes: 3, stars: 4, reviews: 40, mornings: 5 };
  const RESCUES = {
    ballymuckle: {
      id: 'ballymuckle', name: 'Ballymuckle Golf Links', terrain: 'links', seed: 505, logo: 4417, cash: 7500, debt: 25000, members: 11,
      picture: 'assets/ballymuckle.png', owner: 'Fintan Mulgrew',
      names: ['The long walk', 'The slog', 'Wee one', 'Wee one again', 'Mind your head', 'The wrong way home'],
      // The overgrowth on each hole, 0 to 1.
      wear: [.62, .55, .7, .85, 1, .8, .95, 1, .9],
      lines: [[[5.5,11.5],[0.5,-6.5]],[[-6.5,-1.5],[27.5,5.5]],[[22.5,10.5],[15.5,6.5]],[[13.5,-4.5],[6.5,-6.5]],[[1.5,-8.5],[-2.5,9.5]],[[10.5,1.5],[27.5,-3.5]]],
      sizes: [[392,4],[729,5],[169,3],[153,3],[387,4],[372,4]],
      cuts: [[0,-8,-1,-7,0,-7,1,-7,-1,-6,0,-6,1,-6,0,-5,1,-5,0,-4,1,-4,2,-4,0,-3,1,-3,2,-3,0,-2,1,-2,2,-2,1,-1,2,-1,3,-1,1,0,2,0,3,0,1,1,2,1,3,1,2,2,3,2,2,3,3,3,4,3,2,4,3,4,4,4,2,5,3,5,4,5,3,6,4,6,3,7,4,7,5,7,3,8,4,8,5,8,4,9,5,9,4,10,5,10,6,10,4,11,5,11,6,11,5,12],[-7,-3,-6,-3,-8,-2,-6,-2,-5,-2,-4,-2,-3,-2,-2,-2,-1,-2,-7,-1,-6,-1,-5,-1,-4,-1,-3,-1,-2,-1,-1,-1,0,-1,4,-1,-3,0,-2,0,-1,0,0,0,4,0,5,0,6,0,7,0,8,0,9,0,4,1,5,1,7,1,8,1,10,1,11,1,12,1,7,2,11,2,12,2,13,2,14,2,15,2,16,2,17,2,18,2,19,2,11,3,12,3,13,3,14,3,15,3,16,3,17,3,18,3,19,3,20,3,23,3,16,4,17,4,18,4,19,4,23,4,24,4,25,4,26,4,23,5,24,5,25,5,26,5,27,5,28,5,26,6,27,6],[15,5,15,6,16,6,17,6,15,7,16,7,17,7,18,7,19,7,16,8,17,8,18,8,19,8,18,9,19,9,20,9,21,9,20,10,21,10,22,10,22,11],[8,-7,9,-7,10,-7,7,-6,8,-6,9,-6,10,-6,11,-6,12,-6,13,-6,9,-5,10,-5,11,-5,12,-5,13,-5,14,-5,12,-4,13,-4],[1,-10,0,-9,1,-9,2,-9,2,-8,-1,-5,-1,-4,-1,-3,-2,1,-1,1,0,1,-2,2,-1,2,-3,3,-2,3,-1,3,-3,4,-2,4,-1,4,-3,5,-2,5,-1,5,-3,6,-2,6,-1,6,-3,7,-2,7,-4,8,-4,9,-3,9,-2,9,-3,10],[26,-5,23,-4,24,-4,25,-4,19,-3,20,-3,21,-3,22,-3,23,-3,24,-3,25,-3,17,-2,18,-2,19,-2,20,-2,21,-2,22,-2,23,-2,24,-2,14,-1,15,-1,16,-1,17,-1,18,-1,19,-1,20,-1,21,-1,10,0,11,0,12,0,13,0,14,0,15,0,16,0,13,1]],
      clear: [1,-8,-7,-2,6,1,14,1,6,2,21,3,22,3,27,4,28,4,14,6,20,8,21,8,22,9,23,10,16,5,14,7,6,-8,7,-8,5,-7,6,-7,7,-7,6,-6,5,-6,-3,8,-2,8,-4,10,27,-5,26,-4,27,-4,28,-4,26,-3,27,-3,16,-2,13,-1,17,0,18,0,28,-5]
    }
  };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } };
  const book = () => { const b = read(BOOK); return b && b.clubs ? b : { active: 'home', clubs: {} } };
  const keep = b => { try { localStorage.setItem(BOOK, JSON.stringify(b)); return true } catch { return false } };
  const keyOf = id => id === 'home' ? HOME : 'cymgolf.club.' + id;
  const start = book(), active = Object.hasOwn(RESCUES, start.active) ? start.active : 'home';
  const here = RESCUES[active] || null;

  // Sound starts on. A player who mutes it stays muted in every later club, and someone with an older club keeps what that club has.
  function soundOn() {
    try {
      const pick = localStorage.getItem('cymgolf.sound'); if (pick) return pick !== 'off';
      const club = JSON.parse(localStorage.getItem('fairway-club.pine-hollow.v1')); if (club && 'sound' in club) return !!club.sound;
    } catch {}
    return true;
  }
  function pickSound(on) { try { localStorage.setItem('cymgolf.sound', on ? 'on' : 'off') } catch {} }

  // ---- A rescue the day you take it over. engine.js adds the ground heights.
  function fresh() {
    const c = here, holes = JSON.parse(JSON.stringify(A.holes)), tiles = {}, props = {};
    c.lines.forEach(([t, p], i) => {
      const cuts = {}, list = c.cuts[i];
      for (let n = 0; n < list.length; n += 2) { const k = list[n] + ',' + list[n + 1]; cuts[k] = null; tiles[k] = 'fairway'; props[k] = null }
      holes.push({ id: i + 4, name: c.names[i], tee: { x: t[0], y: t[1] }, pin: { x: p[0], y: p[1] }, yards: c.sizes[i][0], par: c.sizes[i][1], rerouted: false, fairwayCuts: cuts });
    });
    for (let n = 0; n < c.clear.length; n += 2) props[c.clear[n] + ',' + c.clear[n + 1]] = null;
    const wear = {}; holes.forEach((h, i) => wear[h.id] = c.wear[i]);
    return {
      version: 1, mapSeed: c.seed, terrain: c.terrain, dunes: true, landSize: 9, name: c.name, terrainPending: false, namePending: false, welcomePending: false, tourDone: true, firstPraise: true,
      logo: { seed: c.logo, kept: true }, cash: c.cash, fee: 28, feeGrows: true, day: 1, minutes: 480, speed: 1, paused: false, grid: false, sound: soundOn(),
      guests: [], nextGuest: 0, holes, tiles, props, undo: [], best: {}, history: [], round: null, income: 0, expenses: 0, visits: 0, rounds: 0, totalVisits: 0, totalRounds: 0, revenue: 0, soldSnacks: 0, finished: [], log: [],
      ratingSince: 1, milestones: 3, goalsDone: ['Open a fourth hole', 'Welcome 25 golfers', 'Open six holes', 'Build a nine-hole course', 'Welcome 100 golfers'], clubHonors: { sigPrize: true },
      inbox: { messages: [], sequence: 0, unlocked: true, low: false }, nineCelebration: { pending: false, day: 1, award: 0 },
      celebrated: { hole4: true, firstBusiness: true, firstSponsor: true, secondBusiness: true, eightHoles: true, eighteen: false, rating100: false, ratingPrimed: true }, celebrations: [{ id: 'rescue', tier: 'big', day: 1 }],
      away: { wear, rate: 550, pending: null, back: null, super: false },
      rescue: { id: c.id, debt: c.debt, start: c.debt, done: {} }
    };
  }

  // ---- Moving between clubs. Each one stays exactly as it was left, so time away doesn't touch it.
  const summary = G => ({ name: G.s.name, terrain: G.s.terrain, day: G.s.day, holes: G.s.holes.length, rating: window.FairCourseScore?.calculate(G).total ?? null, profit: G.away.dailyProfit(), logo: G.s.logo || null });
  function go(G, id) {
    if (id !== 'home' && !RESCUES[id]) return 'That club isn’t on the list.';
    G.save(); const b = book(); b.clubs[active] = summary(G);
    const old = read(keyOf(id)); if (old?.away) { old.away.seen = Date.now(); try { localStorage.setItem(keyOf(id), JSON.stringify(old)) } catch {} }
    b.clubs[id] ||= { name: RESCUES[id]?.name || '', terrain: RESCUES[id]?.terrain, day: 1, holes: 9, rating: null, profit: 0 };
    b.active = id; if (!keep(b)) return 'This browser is out of room to save another club.';
    location.reload(); return '';
  }
  const others = () => Object.entries(book().clubs).filter(([id]) => id !== active);
  const taken = id => !!book().clubs[id];

  // ---- What engine.js asks for while a club is open.
  function create(s, api) {
    const money = api.money, r = s.rescue || null;
    if (r) { r.done ||= {}; r.debt ??= 0 }
    const clean = () => s.holes.filter(h => !((s.away?.wear?.[h.id] || 0) > .05)).length;
    const JOBS = [
      { id: 'mow', text: 'Get all ' + s.holes.length + ' holes back in shape', short: 'Cut the course back', value: clean, target: () => s.holes.length, how: 'Drag the Mow tool along a hole for ' + money(A.tools.mow.cost) + ' a tile, or pay the crew to do it. They also clear a little every day for free.' },
      { id: 'holes', text: 'Reroute three of the old holes', short: 'Fix the layout', value: () => s.holes.filter(h => h.id >= 4 && h.id <= 9 && h.rerouted).length, target: () => RULES.holes, how: 'Holes 4 to 9 are the bad ones. Hole 5 is 729 yards and crosses two others, so I’d start there.' },
      { id: 'stars', text: 'Hold 4 stars for ' + RULES.mornings + ' mornings in a row', short: 'Win golfers over', value: () => r?.streak || 0, target: () => RULES.mornings, note: v => v + ' of ' + RULES.mornings, get how() { return 'Golfers give it ' + api.rating().toFixed(1) + ' right now, and it counts once ' + RULES.reviews + ' holes have been reviewed. A clean course, short walks and a fair green fee help the most.' } },
      { id: 'bank', text: 'Pay off the bank', short: 'Pay off the bank', value: () => (r?.start || 0) - (r?.debt || 0), target: () => r?.start || 1, note: () => money(r?.debt || 0) + ' left', how: 'The bank takes ' + money(RULES.payment) + ' every morning. You can pay it off early, and there’s no interest.' }
    ];
    const jobs = () => r ? JOBS.map(j => { const target = j.target(), done = !!r.done[j.id], value = done ? target : Math.max(0, Math.min(target, j.value())); return { id: j.id, text: j.text, short: j.short, how: j.how, target, value, done, reward: 0, plan: true, note: done ? 'Done' : j.note ? j.note(value) : value + ' of ' + target } }) : [];
    const left = () => jobs().filter(j => !j.done).length;
    // The old reputation comes off the course rating until the jobs are done, 6 points each.
    const penalty = () => left() * RULES.name;
    function check() {
      if (!r) return;
      for (const j of jobs()) if (!j.done && j.value >= j.target) {
        r.done[j.id] = s.day; const n = left();
        api.note('Rescue plan', j.short + ': done. The course’s old reputation costs it ' + n * RULES.name + ' points now.');
        if (n) api.celebrate('rescueJob', { job: j.short, left: n, points: RULES.name }, { repeat: true });
        else api.celebrate('rescued', { days: s.day, visits: s.totalVisits || 0 });
      }
    }
    // The start of each day: the bank's payment and the other club's share.
    function morning() {
      if (r?.debt > 0) { const pay = Math.min(r.debt, RULES.payment); api.spend(pay); r.debt -= pay; if (!r.debt) api.note('The bank', 'The loan is paid off.') }
      const cut = share(); if (cut.amount) { api.earn(cut.amount, 'other'); api.note(cut.name, 'Sent over ' + money(cut.amount) + ', its share for the day.') }
      if (r && !r.done.stars) r.streak = api.reviews() >= RULES.reviews && Math.round(api.rating() * 10) / 10 >= RULES.stars ? (r.streak || 0) + 1 : 0;
      check();
    }
    function share() { const [, c] = others().sort((a, b) => (b[1].profit || 0) - (a[1].profit || 0))[0] || []; return { name: c?.name || '', amount: c ? Math.min(RULES.most, Math.round(Math.max(0, c.profit || 0) * RULES.share / 10) * 10) : 0 } }
    function pay(amount) {
      if (!r?.debt) return 'The loan is already paid off.';
      const sum = Math.min(r.debt, amount); if (s.cash < sum) return 'You need ' + money(sum) + ' in club funds.';
      api.spend(sum); r.debt -= sum; api.note('The bank', 'Took a payment of ' + money(sum) + '. ' + (r.debt ? money(r.debt) + ' to go.' : 'The loan is paid off.')); check(); api.save(); return '';
    }

    // ---- The road to the casino: every step from here to opening night, and a button for the next one.
    const casino = () => api.casino(), R = window.FairCasino.RULES;
    function road() {
      const c = casino().book, at = ['locked', 'ready', 'campaign', 'failed', 'won', 'signed', 'open'].indexOf(c.phase), land = api.nextLand(), rate = Math.round(api.courseRating() || 0), holes = s.holes.length, priv = s.charter.mode === 'private';
      const step = (text, done, how, act, label, value = 0, target = 1, note = '') => ({ text, done, how, act, label, value: done ? target : Math.min(value, target), target, note: done ? 'Done' : note || 'Next', reward: 0, plan: true });
      const list = [
        step('Buy room for ' + R.holes + ' holes', s.landSize >= R.holes, land ? land.name + ' for ' + money(land.cost) + '. You have ' + money(s.cash) + '.' : '', 'land', 'See the land', 0, 1, land ? money(land.cost) : ''),
        step('Open ' + R.holes + ' holes', holes >= R.holes, 'From 27 holes the second course gets its own tee times, so there’s room for a lot more golfers.', 'hole', 'Add hole ' + (holes + 1), holes, R.holes, holes + ' of ' + R.holes),
        step('Reach a course rating of ' + R.rating, at > 0 || rate >= R.rating, 'New holes can pull the rating down for a while, so keep an eye on it.', 'rating', 'See the rating', rate, R.rating, rate + ' of ' + R.rating),
        step('Pick a site and start the campaign', at >= 2 && c.phase !== 'failed', c.phase === 'failed' ? 'The vote failed. You can try again on day ' + c.retryDay + ' for ' + money(R.again) + '.' : 'Beside the clubhouse earns more. Out on the edge keeps the peace. The study costs ' + money(R.study) + '.', 'casino', 'Open the casino plan'),
        step('Win the vote', at >= 4, 'Ten days to win over ' + (priv ? 'your members' : 'the town') + '. You choose what to promise, and promises are for good.', 'casino', 'Open the casino plan', 0, 1, c.phase === 'campaign' ? 'Vote on day ' + c.voteDay : ''),
        step('Decide who pays for it', at >= 5, 'Put up ' + money(R.cost + R.bankroll) + ' yourself, or bring in a partner who pays half and keeps ' + Math.round(R.partnerCut * 100) + '% of the profit.', 'casino', 'Open the casino plan'),
        step('Choose the spot and open the doors', at >= 6, 'It takes a week to build, then it opens every night.', 'casino', 'Open the casino plan')
      ];
      return list;
    }
    const finished = () => casino().book.phase === 'open';
    // The goal in Gus's bar follows the plan the player picked.
    function goal() {
      if (r && left()) return jobs().find(j => !j.done);
      if (s.next?.path === 'casino' && !finished()) return road().find(x => !x.done) || null;
      return null;
    }
    function choose(path) { s.next = { ...(s.next || {}), asked: s.day, path }; api.save() }
    // Clubs that reached 100 before there was anything after it get asked once.
    if (s.celebrated?.rating100 === true && !s.next && !s.celebrations?.some(c => c.id === 'rating100' || c.id === 'whatsnext')) { s.next = { asked: s.day }; s.celebrations.push({ id: 'whatsnext', tier: 'big', day: s.day }) }
    return { book: r, jobs, left, penalty, check, morning, pay, share, road, goal, choose, finished, get open() { return !!(r || s.next || others().length) } };
  }

  // ---- On screen
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // The choice after a perfect 100 (milestone.js shows it).
  function choicesHtml(G) {
    const open = G.clubs.finished(), priv = G.s.charter.mode === 'private', steps = G.clubs.road().filter(x => !x.done).length, been = taken('ballymuckle');
    const box = (id, off, title, tag, text) => '<button class="da-choice nx-choice" data-next="' + id + '"' + (off ? ' disabled' : '') + '><b>' + title + '</b><span class="da-price">' + tag + '</span><small>' + text + '</small></button>';
    return '<h3 class="da-ask">What do you want to do next?</h3><div class="da-choices nx-choices">' +
      box('casino', open, 'Build toward a casino', open ? 'Already open' : steps + ' step' + (steps === 1 ? '' : 's') + ' to go', open ? 'You’ve done this one. The house is yours.' : 'Buy more land, open a second course and win ' + (priv ? 'your members’' : 'the town’s') + ' vote. Gus keeps the list.') +
      (here ? box('clubs', false, 'Visit your first club', 'Right where you left it', 'Switch over whenever you like. This one waits for you.')
        : been ? box('clubs', false, 'Go back to Ballymuckle', 'Your second club', 'It’s right where you left it.')
        : box('call', false, 'Answer Gus’s phone', 'Somebody needs help', 'An old friend of his has a links course that’s falling apart.')) + '</div>';
  }
  function callHtml(G, preview) {
    const c = RESCUES.ballymuckle, profit = Math.min(RULES.most, Math.round(G.away.dailyProfit() * RULES.share / 10) * 10);
    return '<div class="da-banner ms-banner"><span class="da-flash ms-flash">Gus’s phone</span> Day ' + G.s.day + (preview ? ' · Preview' : '') + '</div><img class="da-scene nx-photo" src="' + c.picture + '" width="768" height="384" alt="Ballymuckle Golf Links, badly overgrown, with a deer asleep on the first green"><div class="da-body">' +
      '<div class="da-tag ms-tag">Irish Links · nine holes</div><h2 id="ms-heading">' + c.name + '</h2>' +
      '<div class="aw-gus"><canvas width="48" height="48" aria-hidden="true"></canvas><p>“That was Fintan. We mowed greens together when we were nineteen. He’s got a links by the sea, a loan he can’t pay and a deer on his first green. He asked if I knew anybody.”</p></div>' +
      '<dl class="aw-ledger"><div><dt>The land</dt><dd>Dunes, sea views and room to grow</dd></div><div><dt>The course</dt><dd>Overgrown, and hole 5 crosses two others</dd></div><div><dt>In the till</dt><dd>' + G.money(c.cash) + '</dd></div><div><dt>Owed to the bank</dt><dd>' + G.money(c.debt) + '</dd></div></dl>' +
      '<p>' + esc(G.s.name) + ' stays exactly as you left it. A manager looks after it' + (profit ? ' and sends about ' + G.money(profit) + ' here each day' : '') + ', and you can switch between the two from the Menu.</p>' +
      '<div class="ms-actions"><button class="secondary" data-next="later">Not yet</button><button class="primary" data-next="take">Take it on</button></div><p class="da-error" role="alert" hidden></p></div>';
  }
  const list = (steps, now) => '<ol class="nx-steps">' + steps.map((x, i) => '<li class="' + (x.done ? 'done' : i === now ? 'now' : '') + '"><i aria-hidden="true">' + (x.done ? '✓' : i + 1) + '</i><div><b>' + esc(x.text) + '</b>' + (x.done ? '' : '<small>' + esc(x.how) + '</small>') + '</div><span>' + (x.done ? 'Done' : i === now || x.id ? esc(x.note) : '') + '</span></li>').join('') + '</ol>';
  function roadHtml(G) {
    const steps = G.clubs.road(), now = steps.findIndex(x => !x.done), next = steps[now], on = G.s.next?.path === 'casino';
    return '<p>The last big thing a club can build. Golfers gamble, you run the house and it earns money every night.</p>' + list(steps, now) +
      '<div class="actions">' + (next ? '<button class="primary yellow" data-next="step-' + next.act + '">' + next.label + '</button>' : '') + (on ? '<button class="secondary" data-next="drop">Take this off my goals</button>' : '<button class="secondary" data-next="road">Make this my goal</button>') + '</div>';
  }
  function planHtml(G) {
    const jobs = G.clubs.jobs(), r = G.clubs.book, now = jobs.findIndex(x => !x.done), cash = G.s.cash, m = G.money;
    const pays = r.debt ? [2500, 5000].filter(v => v < r.debt).concat(r.debt) : [];
    return '<p>' + (now < 0 ? 'Every job is done and the old reputation is gone. From here it’s your course, and 100 is still up there.' : 'Four jobs, in any order. People still remember how bad this place got, and that takes <b>' + G.clubs.penalty() + ' points</b> off the course rating. Each job you finish gives ' + RULES.name + ' back.') + '</p>' + list(jobs, now) +
      (r.debt ? '<h3>Pay the bank</h3><p>You owe <b>' + m(r.debt) + '</b> and have <b>' + m(cash) + '</b>.</p><div class="actions">' + pays.map(v => '<button class="secondary" data-next="pay-' + v + '"' + (cash < v ? ' disabled' : '') + '>Pay ' + (v === r.debt ? 'it all, ' : '') + m(v) + '</button>').join('') + '</div>' : '') +
      (G.away.worn().length ? '<div class="actions"><button class="primary yellow" data-next="mow">Mow it myself</button><button class="secondary" data-next="repairs">Pay the crew</button></div>' : '');
  }
  function clubsHtml(G) {
    const row = (id, c, now) => '<li class="' + (now ? 'now' : '') + '"><canvas width="64" height="64" data-club-crest="' + id + '" aria-hidden="true"></canvas><div><b>' + esc(c.name) + '</b><small>' + esc(A.terrains[c.terrain]?.name || '') + ' · Day ' + c.day + ' · ' + c.holes + ' holes' + (c.rating != null ? ' · Rated ' + c.rating : '') + '</small></div>' + (now ? '<span>You’re here</span>' : '<button class="primary yellow" data-next="go-' + id + '">Go there</button>') + '</li>';
    const cut = G.clubs.share(), more = others();
    return '<ul class="nx-clubs">' + row(active, summary(G), true) + more.map(([id, c]) => row(id, c, false)).join('') + '</ul>' +
      (more.length ? '<p>The club you’re not at stays exactly as you left it.' + (cut.amount ? ' Its manager sends ' + G.money(cut.amount) + ' here each game day.' : '') + '</p>' : '') +
      (!here && !taken('ballymuckle') ? '<p>Gus knows somebody with a links course that needs saving.</p><div class="actions"><button class="secondary" data-next="call">Call Fintan back</button></div>' : '');
  }
  function paint(G, root) {
    root.querySelectorAll('canvas[data-club-crest]').forEach(c => { const id = c.dataset.clubCrest, v = id === active ? summary(G) : book().clubs[id]; if (v?.logo) window.FairLogo?.paint(c, v) });
    root.querySelectorAll('.aw-gus canvas').forEach(c => window.FairStory?.portrait(c.getContext('2d')));
  }

  // ---- Clicks. ui.js passes what these need.
  let ui = null;
  function dialog(id) {
    const G = ui.G;
    if (id === 'road') ui.open('road', 'The road to the casino', 'trophy', roadHtml(G));
    else if (id === 'plan') ui.open('plan', 'The rescue plan', 'trophy', planHtml(G));
    else { ui.open('clubs', 'My clubs', 'club', clubsHtml(G)); paint(G, document.querySelector('#dialog')) }
  }
  const track = (name, extra) => { try { window.FairTrack?.signature(name, extra) } catch {} };
  function act(id) {
    const G = ui.G, m = id.match(/^(go|pay|step)-(.+)$/);
    if (id === 'casino') { const real = !ui.sample(); if (real) { G.clubs.choose('casino'); track('after_100_choice', { choice: 'casino' }) } ui.done(); if (real) { ui.update(); dialog('road') } }
    else if (id === 'call') ui.call();
    else if (id === 'clubs') { ui.done(); dialog('clubs') }
    else if (id === 'later') { const real = !ui.sample(); ui.done(); if (!real) return; if (!G.s.next) G.clubs.choose(null); ui.update(); ui.tip('Fintan’s number is under My clubs in the Menu whenever you’re ready.') }
    else if (id === 'take') { if (ui.sample()) { ui.done(); return } track('after_100_choice', { choice: 'second_club' }); ui.done(); const e = go(G, 'ballymuckle'); if (e) ui.error(e) }
    else if (id === 'road') { G.clubs.choose('casino'); ui.update(); dialog('road') }
    else if (id === 'drop') { G.clubs.choose(null); ui.update(); dialog('road') }
    else if (id === 'repairs') ui.repairs();
    else if (id === 'mow') ui.mow();
    else if (id === 'plan' || id === 'road-open' || id === 'list') dialog({ plan: 'plan', 'road-open': 'road', list: 'clubs' }[id]);
    else if (m?.[1] === 'go') { const e = go(G, m[2]); if (e) ui.notify(e) }
    else if (m?.[1] === 'pay') { const e = G.clubs.pay(Number(m[2])); if (e) ui.notify(e); else ui.sound('build'); ui.update(); dialog('plan') }
    else if (m?.[1] === 'step') ui.step(m[2]);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-next]'); if (b && ui && !b.disabled) act(b.dataset.next) });
  function setup(o) {
    ui = o; const menu = document.querySelector('.crew-menu'); if (!menu) return;
    const add = (id, text) => { const b = document.createElement('button'); b.className = 'cm-tour cm-next'; b.dataset.next = id; b.textContent = text; menu.querySelector('.cm-tour').before(b); return b };
    const plan = add('plan', 'The rescue plan'), road = add('road-open', 'The road to the casino'), clubs = add('list', 'My clubs');
    const show = () => { const c = ui.G.clubs, s = ui.G.s; plan.hidden = !s.rescue; road.hidden = !(s.next && !c.finished()); clubs.hidden = !c.open };
    show(); new MutationObserver(show).observe(menu, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }
  return Object.freeze({ key: () => keyOf(active), KEYS: ['home', ...Object.keys(RESCUES)].map(keyOf).concat(BOOK), active, here, RESCUES, RULES, soundOn, pickSound, fresh, create, go, setup, choicesHtml, callHtml, roadHtml, planHtml, paint, taken, book });
})();
