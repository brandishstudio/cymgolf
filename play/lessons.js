(window.FairBuild||={})['lessons.js']='sig200';
/* Gus's lessons: the first holes of a new club, one small job at a time.
   Each lesson is a card in the middle of the screen (the clock stops while it's open), then a strip above
   the grounds kit that keeps saying what to do until it's done. Progress is s.lessons = {on, at, seen}.
   Steps are in ORDER. Holes 7 and 8 come with a job (s.lessons.job): something to place beside a hole, checked
   against what's really on the course. Only clubs started with lessons have any of this. */
window.FairLessons = (() => {
  'use strict';
  const HOUSE = { x: 8, y: 6.5 }, WATCH = 22000;
  let h = null, dlg = null, watching = null, holdUntil = 0, stopFace = null, last = null, editedAt = 0;
  const ORDER = ['hello', 'hole4', 'fee', 'hole5', 'business', 'feed', 'estimate', 'hole6', 'money', 'hole7', 'listen', 'plant', 'hole8', 'goals', 'landmark', 'place', 'hole9', 'official'];
  // Someone who builds ahead skips to the first lesson for the course they have.
  const FLOOR = { 4: 'fee', 5: 'business', 6: 'money', 7: 'listen', 8: 'goals', 9: 'official' };
  const PLANTS = 3, REWARD = 500;
  const S = () => h.G.s, L = () => S().lessons;
  const on = () => !!(h && L()?.on);
  const cash = n => h.G.money(n);

  function begin() { S().lessons = { on: true, at: 'hello', seen: false }; h.G.save() }
  function go(at) { const l = L(); if (l.at === at) return; l.at = at; l.seen = false; h.G.save(); h.update(); h.sync() }
  function off() { const l = L(); if (!l) return; l.on = false; S().guideDone = true; watching = null; h.G.save(); h.fullKit(); h.update(); h.sync(); h.tip('You’ve got it from here. How to play is in the Menu if you need it.') }

  // The card. The X always closes it and the strip takes over; the main button starts the job.
  function card(c) {
    if (dlg.open) return;
    dlg.innerHTML = '<button class="gl-x" data-gus="x" aria-label="Close">×</button><div class="gl-top"><canvas class="gl-face" width="96" height="96" aria-hidden="true"></canvas>' +
      '<div><small>' + c.tag + '</small><h2 id="gl-heading">' + c.title + '</h2></div></div>' +
      (c.big ? '<p class="gl-big">' + c.big + '</p>' : '') + (c.list ? '<dl class="gl-list">' + c.list + '</dl>' : '') + (c.quote ? '<p class="gl-quote">“' + c.quote + '”</p>' : '') + '<p class="gl-say">' + c.text + '</p>' +
      (c.choices ? '<div class="mc-choices">' + c.choices.map(o => '<button class="mc-choice" data-gus="' + o.id + '"' + (o.off ? ' disabled' : '') + '><b>' + o.label + '</b><span>' + o.price + '</span><small>' + o.note + '</small></button>').join('') + '</div>' : '') +
      '<div class="gl-actions">' + c.buttons.map(([id, label, main]) => '<button class="' + (main ? 'primary' : 'secondary') + '" data-gus="' + id + '">' + label + '</button>').join('') + '</div>';
    const done = id => { stopFace?.(); stopFace = null; dlg.close(); holdUntil = performance.now() + 900; c.then(id) };
    dlg.onclick = e => { const b = e.target.closest('[data-gus]'); if (b && !b.disabled) { h.sound('click'); done(b.dataset.gus) } };
    dlg.oncancel = e => { e.preventDefault(); done('x') };
    dlg.showModal(); stopFace = window.FairStory.live(dlg.querySelector('canvas'));
    (dlg.querySelector('.primary') || dlg.querySelector('.mc-choice'))?.focus({ preventScroll: true });
  }

  const CARDS = {
    hello: () => ({ tag: 'Head groundskeeper', title: 'Let’s build this together', text: 'I’ll walk you through your first few holes, one job at a time. We’ll start with a quick look around.',
      buttons: [['off', 'I know my way around'], ['go', 'Show me around', true]],
      then: id => { if (id === 'off') { off(); return } go('hole4'); if (id === 'go') window.FairTour.start(done => { if (done) h.addHole(); h.update(); h.sync() }, true) } }),
    fee: () => ({ tag: 'Money out, money in', title: 'That hole cost ' + cash(h.G.HOLE_COST), text: 'Golfers pay it back, one green fee at a time. Let’s go watch one check in.',
      buttons: [['go', 'Show me', true]], then: id => { L().seen = true; h.G.save(); if (id === 'go') watch(); else h.sync() } }),
    estimate: () => {
      const score = h.score(), WEAK = { reviews: 'Golfers aren’t sold yet, so read what they say in Golfer feedback.', layout: 'The layout needs the most work, so keep each tee close to the last green.', scenery: 'Scenery needs the most work, and planting beside a hole will lift it.', service: 'Service needs the most work, so pave a path wherever the walk to a tee is long.', finance: 'Money needs the most work, so build up a cushion before the next big job.' };
      const weak = score.factors.slice().sort((a, b) => a.value - b.value)[0];
      return { tag: 'My estimate', title: 'How the course is shaping up', big: '<b>' + score.estimate + '</b> out of 100', text: 'It’s only my guess until nine holes make it official. ' + WEAK[weak.key],
        buttons: [['why', 'See what counts'], ['go', 'Add hole ' + (S().holes.length + 1), true]],
        then: id => { go('hole6'); if (id === 'why') h.ratingDialog(); if (id === 'go') h.addHole() } };
    },
    // Hole 6: what came in, what went out. The tee sponsor's offer follows.
    money: () => {
      const G = h.G, came = Object.values(G.club.book.today).reduce((a, v) => a + v, 0), run = G.upkeep();
      const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
      return { tag: 'Your books', title: 'Where the money goes', list: row('In today', cash(came)) + row('Spent today', cash(S().expenses)) + row('Tonight’s running costs', cash(run)),
        text: 'Every hole, tree and business adds a little to the running costs. If a full day brings in more than that, you’re growing.',
        buttons: [['go', 'Got it', true]], then: () => { L().seen = true; h.G.save(); h.sync() } };
    },
    // Hole 7: a golfer's comment, and planting beside the hole they mean.
    listen: () => {
      const target = plainest(), who = S().guests.find(g => S().holes[g.hole]?.id === target.id) || S().guests[0];
      return { tag: 'Listen to your golfers', title: (who ? esc(who.name) : 'A golfer') + ' on hole ' + target.id, quote: 'Nice hole, but it’s a bit bare out here. I’d love something to look at.',
        text: 'Fix what golfers mention and your rating goes up. Let’s put ' + PLANTS + ' plants beside hole ' + target.id + '.',
        buttons: [['go', 'Show me the hole', true]], then: id => {
          L().job = { hole: target.id, base: beside(target).length, before: factor('scenery'), who: who?.name || '' }; go('plant'); if (id === 'go') show() } };
    },
    // Hole 8: where a hole goes matters as much as what's on it.
    hole8: () => ({ tag: 'Course design', title: 'Where you put it matters', text: 'Golfers don’t like a long walk between holes. Start hole 8 close to hole 7’s green and your Layout score stays up.',
      buttons: [['go', 'Add hole 8', true]], then: id => { L().seen = true; h.G.save(); if (id === 'go') h.addHole(); else h.sync() } }),
    landmark: () => {
      const walk = walkTo(8), items = h.attractions().items, pick = ['duckling', 'beacon'].map(k => items.find(i => i.kind === k)).filter(i => i && !i.counts);
      const near = walk == null ? '' : walk <= 125 ? 'Only ' + walk + ' yards from the last green, nice work. ' : 'That’s a ' + walk + ' yard walk to hole 8, so a cart path would help. ';
      if (h.G.celebrationNow()?.id === 'eightHoles') h.G.closeCelebration();
      return { tag: 'Eight holes open', title: 'Give them something to talk about', text: near + 'A landmark beside a hole adds points straight to your rating.',
        choices: pick.map(i => ({ id: i.kind, label: esc(i.name), price: cash(i.cost), off: S().cash < i.cost, note: '+' + i.points + (i.points === 1 ? ' rating point.' : ' rating points.') + (i.kind === 'beacon' ? ' Its lamp sweeps the fairway.' : ' Give it a tap once it’s there.') })),
        buttons: [['x', 'Not now']], then: id => { if (id === 'x') { go('hole9'); return } L().job = { kind: id, name: items.find(i => i.kind === id).name, points: items.find(i => i.kind === id).points }; go('place'); show() } };
    },
    // Hole 9: the turn. Said before it's routed, because afterwards it costs a reroute.
    hole9: () => ({ tag: 'The turn', title: 'Bring the 9th home', text: 'Finish hole 9 inside the ring around the clubhouse and it’s worth 2 rating points. Golfers can grab lunch there too, once you open the grill.',
      buttons: [['go', 'Add hole 9', true]], then: id => { L().seen = true; h.G.save(); if (id === 'go') h.addHole(); else h.sync() } }),
    official: () => {
      const score = h.score();
      return { tag: 'It’s official', title: 'Your first course rating', big: '<b>' + score.total + '</b> out of 100', text: 'New courses start capped at about 50. It climbs with every new hole and every day you’re open, and I’ll always have your next move in the rating panel.',
        buttons: [['why', 'See my next move'], ['go', 'Thanks, Gus', true]], then: id => { const l = L(); l.on = false; l.at = 'done'; h.G.save(); h.sync(); if (id === 'why') h.ratingDialog() } };
    }
  };

  // Course measurements behind the jobs.
  const esc = t => String(t ?? '').replace(/[&<>"]/g, '');
  const plans = () => h.G.feedback.survey.holes();
  const factor = key => Math.round(h.score().factors.find(f => f.key === key).value);
  const walkTo = id => { const p = plans().find(p => p.h.id === id); return p ? Math.round(p.walk * h.G.YARDS) : null };
  // The hole with the least to look at, leaving out any with trees already in the way.
  function plainest() { const p = plans(), open = p.filter(p => p.blocked < .15); return (open.length ? open : p).slice().sort((a, b) => a.dressed * 22 + a.framed * 20 - b.dressed * 22 - b.framed * 20)[0].h }
  // Everything the owner has placed for looks beside one hole, by the same rule the rating uses.
  function beside(hole) {
    const plan = plans().find(p => p.h.id === hole.id), range = window.FairWorld.sceneryRange.view;
    return Object.entries(S().props).filter(([, p]) => p && !window.FairWorld.amenities[p.kind] && !['kiosk', 'restroom', 'worksite'].includes(p.kind) && plan.stations.some(q => Math.hypot(q.x - p.x, q.y - p.y) <= range));
  }
  // Part of the nine-hole award, handed over early for a finished job.
  // Paid once per job, so a reload on the thank-you card doesn't pay again.
  function reward() { const j = L().job; if (j.paid == null) { j.paid = 0; j.paid = h.G.advanceAward(REWARD); h.G.save() } const a = j.paid; return a ? ' The committee sent ' + cash(a) + ' of your nine-hole award early.' : '' }
  let checked = -1, count = 0, placed = -1;
  function jobTick() {
    const l = L(), j = l.job, G = h.G;
    if (!j) { go(l.at === 'plant' ? 'hole8' : 'hole9'); return }
    if (checked === G.changed) return; checked = G.changed;
    if (l.at === 'plant') {
      const hole = S().holes.find(x => x.id === j.hole), n = hole ? Math.max(0, beside(hole).length - j.base) : PLANTS;
      const all = Object.values(S().props).filter(Boolean).length;
      if (n === count && placed >= 0 && all > placed && n < PLANTS) h.notify('That one’s too far from hole ' + j.hole + '. Plant within a few steps of its fairway.');
      placed = all;
      if (n !== count) { count = n; h.sync() }
      if (n < PLANTS) return;
      const now = factor('scenery'), up = now > j.before, thanks = up ? 'Scenery went from ' + j.before + ' to ' + now + '.' : 'If a hole ever scores lower, look for something standing in the shot line.';
      finish({ tag: 'Hole ' + j.hole, title: (j.who ? esc(j.who) : 'Someone') + ' noticed', quote: 'Now that’s more like it.', text: thanks + reward(), next: 'hole8' });
    } else {
      const item = h.attractions().items.find(i => i.kind === j.kind);
      if (!item?.counts) return;
      finish({ tag: 'Your first landmark', title: '+' + item.points + (item.points === 1 ? ' rating point' : ' rating points'), text: 'You can only earn those once for each kind, so mix them up. One more hole and your rating is official.' + reward(), next: 'hole9' });
    }
  }
  function finish(c) {
    h.putAway(); h.sound('award'); count = 0; placed = -1;
    card({ ...c, buttons: [['go', 'What’s next?', true]], then: id => { L().job = null; go(c.next) } });
    h.sync();
  }
  // The tee sponsor's offer, shown by Gus after the books.
  function sponsor(d, answer) {
    if (!d.accept) { answer(null); go('hole7'); return }
    card({ tag: 'Easy money', title: esc(d.sponsor) + ' wants a sign', text: 'They’ll pay ' + d.fee + ' today to put their name on hole ' + d.hole + '’s tee for seven days. It costs you nothing.',
      buttons: [['x', 'Not now'], ['yes', 'Sign for ' + d.fee, true]], then: id => { answer(id === 'yes' ? 'yes' : null); go('hole7') } });
  }
  function paidCard(paid) {
    const G = h.G, s = S(), fee = s.fee, next = G.FAIR_FEE[5], n = Math.ceil(G.HOLE_COST / Math.max(1, fee));
    const who = paid ? (paid.count === 1 ? 'One golfer just paid ' + cash(fee) : paid.count + ' golfers just paid ' + cash(fee) + ' each') : s.visits + ' golfers have paid ' + cash(fee) + ' each today';
    return { tag: 'Green fees', title: paid ? '+' + cash(paid.amount) + ' at the front desk' : 'Every golfer pays at the front desk',
      text: who + ', and it takes ' + n + ' green fees to pay back a hole. With five holes, golfers will pay about ' + cash(next) + '.',
      buttons: [['go', 'Add hole 5', true]], then: id => { go('hole5'); if (id === 'go') h.addHole() } };
  }

  // The strip's × asks first, so a stray tap doesn't end the lessons.
  function ask() {
    watching = null;
    card({ tag: 'Your call', title: 'Want to build on your own?', text: 'I can stop the step-by-step. You’ll still see my tips at the top of the screen.',
      buttons: [['off', 'Yes, I’ve got it'], ...(L().job ? [['skip', 'Skip this job']] : []), ['stay', 'Keep helping', true]],
      then: id => { if (id === 'off') off(); else if (id === 'skip') { h.putAway(); L().job = null; go(L().at === 'plant' ? 'hole8' : 'hole9') } else h.sync() } });
    h.sync();
  }

  // Watch the front desk until the next group pays. The clock runs three times faster so it isn't a long wait.
  function watch() {
    if (S().paused) S().paused = false;
    watching = { from: performance.now(), visits: S().visits, day: S().day, paid: null };
    h.view.workAt(HOUSE); h.update(); h.sync();
  }
  function pop(text) {
    const at = h.view.forScreen({ x: HOUSE.x, y: HOUSE.y - 1.5 }), r = h.view.el.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'fee-pop'; el.textContent = text; el.style.left = (r.left + at.x) + 'px'; el.style.top = (r.top + at.y) + 'px';
    document.body.append(el); setTimeout(() => el.remove(), 2200);
  }
  function watchTick(now) {
    const w = watching, s = S();
    if (!w.paid && s.day === w.day && s.visits > w.visits) { const a = h.G.lastAdmission; w.paid = { count: a?.count || 1, amount: a?.amount || s.fee, at: now }; pop('+' + cash(w.paid.amount)); h.sound('award') }
    if (w.paid ? now - w.paid.at > 1900 : now - w.from > WATCH || s.day !== w.day) { watching = null; card(paidCard(w.paid)); h.sync() }
  }

  // CymFeed after hole 5 and Club objectives after hole 8: Gus lights up the button, says what it's for, then opens it.
  // Either button moves on, and the next card waits until the screen it opened is closed.
  const SPOTS = { feed: { next: 'estimate', open: () => h.openFeed() }, goals: { next: 'landmark', open: () => h.openGoals() } };
  function spot(s) {
    const which = L().at; h.putAway();
    window.FairTour.start(yes => { go(s.next); h.update(); if (yes) s.open() }, which);
  }

  // Called every frame. `free` is true when no other window, crew or round has the screen.
  function frame(now, free) {
    if (!on() || dlg.open) return;
    const l = L(), n = S().holes.length;
    const floor = FLOOR[Math.min(9, n)];
    if (floor && ORDER.indexOf(l.at) < ORDER.indexOf(floor)) { watching = null; l.job = null; go(floor) }
    if (!free) { holdUntil = Math.max(holdUntil, now + 450); return }
    if (now < holdUntil) return;
    if (watching) { watchTick(now); return }
    if (l.at === 'business') { if (h.G.celebrationNow()?.id !== 'firstBusiness') go('feed'); return }
    if (SPOTS[l.at]) { if (!h.editing()) spot(SPOTS[l.at]); return }
    if (l.at === 'money' && l.seen) { if (h.G.celebrationNow()?.id !== 'firstSponsor') go('hole7'); return }
    if (l.at === 'plant' || l.at === 'place') { jobTick(); return }
    if (h.editing() || (l.at === 'official' && h.score().total == null)) return;
    if (CARDS[l.at] && !l.seen) card(CARDS[l.at]());
  }
  // True while one of Gus's cards goes ahead of a celebration for the same hole.
  const first = () => on() && !L().seen && (L().at === 'money' || L().at === 'goals' || L().at === 'landmark');
  // The next hole Gus is asking for, or 0.
  const building = () => { const m = on() && /^hole([4-9])$/.exec(L().at); return m && S().holes.length === m[1] - 1 && (m[1] < 8 || L().seen) ? +m[1] : 0 };
  // The first business card is one of Gus's while lessons are on.
  function business(choices, both, onPick) {
    card({ tag: 'Your first business', title: 'Let’s sell them something', text: 'Green fees only go so far. ' + (both ? 'Pick one to start with, and open the other any time.' : 'Pick one now, and the other can open at seven holes.'), choices,
      buttons: [['x', 'Decide later']], then: id => { onPick(id === 'x' ? null : id); go('feed') } });
  }

  // What the strip above the grounds kit says. Routing steps come from the editor; null hides the strip.
  const ROUTE = { add: 'Tap <b>Add a hole</b>', tee: 'Tap a grassy spot for the <b>tee</b>', flag: 'Now tap where the <b>flag</b> goes', confirm: 'Looks good. Tap <b>Confirm route</b>' };
  function strip(step, lost) {
    const n = S().holes.length;
    if (step) return { text: lost ? 'Next job: open hole ' + (n + 1) : step === 'flag' && n === 8 ? 'Tap inside the <b>ring by the clubhouse</b> for the flag' : step === 'tee' && n > 3 && on() ? 'Tap a spot for the <b>tee</b>, close to hole ' + n + '’s green' : ROUTE[step], show: lost, key: step + lost + n };
    if (!on() || dlg.open || S().round) return null;
    const l = L(), j = l.job;
    if (watching) return { text: 'Watch the front desk. Someone’s about to check in', key: 'watch' };
    if (l.at === 'fee' && l.seen) return { text: 'Next job: see how golfers pay you', show: true, key: 'fee' };
    if (l.at === 'plant' && j) { const ready = h.tool().kit === 'plant'; return { text: ready ? (h.tool().armed ? 'Tap beside <b>hole ' + j.hole + '</b>' : 'Pick a plant for <b>hole ' + j.hole + '</b>') + ' · ' + count + ' of ' + PLANTS : 'Next job: ' + PLANTS + ' plants beside hole ' + j.hole + ' · ' + count + ' of ' + PLANTS, show: !ready, key: 'plant' + ready + h.tool().armed + count } }
    if (l.at === 'place' && j) { const ready = h.tool().armed === j.kind; return { text: ready ? 'Tap a spot close to a hole' : 'Next job: place your ' + esc(j.name).toLowerCase(), show: !ready, key: 'place' + ready } }
    return null;
  }
  function show() {
    if (!on()) { h.openRoute(); return }
    const l = L(), j = l.job;
    if (l.at === 'fee') watch();
    else if (l.at === 'plant' && j) { const hole = S().holes.find(x => x.id === j.hole); h.openPlants(); h.look(hole, true) }
    else if (l.at === 'place' && j) { h.arm(j.kind); h.look(S().holes[S().holes.length - 1], true) }
    else h.openRoute();
  }

  // Tell the owner when something they just built moved the estimate.
  const NAMES = { layout: 'Layout', scenery: 'Scenery', service: 'Service' };
  function estimate(score) {
    if (score.estimate == null) { last = null; return }
    const now = { total: score.estimate, n: S().holes.length };
    for (const f of score.factors) now[f.key] = Math.round(f.value);
    if (last && last.n === now.n && performance.now() - editedAt < 2500 && !dlg.open && !S().round) {
      const key = Object.keys(NAMES).sort((a, b) => Math.abs(now[b] - last[b]) - Math.abs(now[a] - last[a]))[0], d = now[key] - last[key];
      if (d) h.tip(NAMES[key] + ' went ' + (d > 0 ? 'up' : 'down') + ' from ' + last[key] + ' to ' + now[key] + '.' + (now.total !== last.total ? ' My estimate is ' + now.total + ' now.' : ''));
    }
    last = now;
  }
  function setup(hooks) { h = hooks; dlg = document.querySelector('#gus-card'); h.G.onMapChange(() => { editedAt = performance.now() }) }
  return { setup, begin, off, ask, frame, business, sponsor, get first() { return first() }, get building() { return building() }, strip, show, estimate, get on() { return on() }, get at() { return on() ? L().at : null }, get open() { return !!dlg?.open }, get pace() { return watching && !watching.paid ? 3 : 1 }, get watching() { return !!watching } };
})();
