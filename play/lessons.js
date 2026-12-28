/* Gus's lessons: the first holes of a new club, one small job at a time.
   Each lesson is a card in the middle of the screen (the clock stops while it's open), then a strip above
   the grounds kit that keeps saying what to do until it's done. Progress is s.lessons = {on, at, seen}.
   Steps: hello, hole4, fee, hole5, business, estimate, done. Only clubs started with lessons have it. */
window.FairLessons = (() => {
  'use strict';
  const HOUSE = { x: 8, y: 6.5 }, WATCH = 22000;
  let h = null, dlg = null, watching = null, holdUntil = 0, stopFace = null, last = null, editedAt = 0;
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
      (c.big ? '<p class="gl-big">' + c.big + '</p>' : '') + '<p class="gl-say">' + c.text + '</p>' +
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
        then: id => { go('done'); if (id === 'why') h.ratingDialog(); if (id === 'go') h.addHole(); h.tip('Keep an eye on my estimate as you build. Nine holes makes it official.') } };
    }
  };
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
      buttons: [['off', 'Yes, I’ve got it'], ['stay', 'Keep helping', true]], then: id => { if (id === 'off') off(); else h.sync() } });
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

  // Called every frame. `free` is true when no other window, crew or round has the screen.
  function frame(now, free) {
    if (!on() || dlg.open) return;
    const l = L(), n = S().holes.length;
    if (n >= 9) { l.on = false; watching = null; h.G.save(); h.sync(); return }
    // Someone who builds ahead skips to the lesson for the course they have.
    if (n >= 4 && (l.at === 'hello' || l.at === 'hole4')) go('fee');
    if (n >= 5 && (l.at === 'fee' || l.at === 'hole5')) { watching = null; go('business') }
    if (!free || now < holdUntil) return;
    if (watching) { watchTick(now); return }
    if (l.at === 'business') { if (h.G.celebrationNow()?.id !== 'firstBusiness') go('estimate'); return }
    if (h.editing()) return;
    if (CARDS[l.at] && !l.seen) card(CARDS[l.at]());
  }
  // The first business card is one of Gus's while lessons are on.
  function business(choices, both, onPick) {
    card({ tag: 'Your first business', title: 'Let’s sell them something', text: 'Green fees only go so far. ' + (both ? 'Pick one to start with, and open the other any time.' : 'Pick one now, and the other can open at seven holes.'), choices,
      buttons: [['x', 'Decide later']], then: id => { onPick(id === 'x' ? null : id); go('estimate') } });
  }

  // What the strip above the grounds kit says. Routing steps come from the editor; null hides the strip.
  const ROUTE = { add: 'Tap <b>Add a hole</b>', tee: 'Tap a grassy spot for the <b>tee</b>', flag: 'Now tap where the <b>flag</b> goes', confirm: 'Looks good. Tap <b>Confirm route</b>' };
  function strip(step, lost) {
    if (step) return { text: lost ? 'Next job: open hole ' + (S().holes.length + 1) : ROUTE[step], show: lost, key: step + lost + S().holes.length };
    if (!on() || dlg.open) return null;
    if (watching) return { text: 'Watch the front desk. Someone’s about to check in', key: 'watch' };
    if (L().at === 'fee' && L().seen) return { text: 'Next job: see how golfers pay you', show: true, key: 'fee' };
    return null;
  }
  function show() { if (on() && L().at === 'fee') watch(); else h.openRoute() }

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
  return { setup, begin, off, ask, frame, business, strip, show, estimate, get on() { return on() }, get at() { return on() ? L().at : null }, get open() { return !!dlg?.open }, get pace() { return watching && !watching.paid ? 3 : 1 }, get watching() { return !!watching } };
})();
