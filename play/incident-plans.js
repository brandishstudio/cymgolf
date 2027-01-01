(window.FairBuild||={})['incident-plans.js']='sig175';
/* What each choice does in the disaster stories, apart from the sinkhole's (disasters.js). PLANS holds the first choices,
   ANSWERS the second ones. The words and the numbers on screen are in incident-story.js, and the changes to a hole's flag
   and route are made by engine.js (holeWork), which also puts them back when the story ends. */
window.FairIncidentPlans = (() => {
  'use strict';
  const A = window.FairWorld, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lineOf = h => (h.points || [[h.tee.x, h.tee.y], [h.pin.x, h.pin.y]]).map(([x, y]) => ({ x, y }));
  // The spot on a hole's line nearest a point: where it is, the way play runs there and how far along it is.
  function nearest(line, p) {
    let best = null, run = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], L = dist(a, b) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, t = Math.max(0, Math.min(L, (p.x - a.x) * ux + (p.y - a.y) * uy)), q = { x: a.x + ux * t, y: a.y + uy * t }, d = dist(p, q);
      if (!best || d < best.d) best = { ...q, d, ux, uy, at: run + t }; run += L;
    }
    return { ...best, total: run };
  }
  function along(line, at) {
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = dist(a, b) || 1; if (at <= L || i === line.length - 1) { const k = Math.max(0, Math.min(1, at / L)); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ux: (b.x - a.x) / L, uy: (b.y - a.y) / L } } at -= L }
  }
  const treeAt = (s, p, r) => A.props(s).some(t => dist(t, p) < r);
  function openTurf(s, p, kinds = ['fairway', 'rough', 'fringe', 'fescue']) { return A.valid(p.x, p.y) && !A.houseArea(p.x, p.y) && !A.practiceGreenAt(s, p.x, p.y) && !A.amenityAt(s, p.x, p.y) && kinds.includes(A.material(s, p.x, p.y)) }
  // Where a ball from the marked ground is dropped: behind the damage at first, and level with it once Gus has walked it.
  function dropSpot(s, incident, hole, better) {
    const n = nearest(lineOf(hole), incident.center), cells = incident.tiles, reach = Math.max(1, ...cells.map(c => dist(c, incident.center)));
    const free = p => openTurf(s, p) && cells.every(c => dist(c, p) > .95) && !treeAt(s, p, .95) && dist(p, hole.pin) > 1.7;
    for (const f of better ? [.8, .3, 0, 1.4, -.6] : [-1.2, -1.8, -.6, -2.4, 0]) for (const side of better ? [1, -1, 1.5, -1.5, 2, -2] : [0, .7, -.7, 1.4, -1.4, 2.2, -2.2]) {
      const fwd = better ? f : f - reach, off = side * (better ? reach * .8 + .5 : 1), p = { x: n.x + n.ux * fwd - n.uy * off, y: n.y + n.uy * fwd + n.ux * off }; if (free(p)) return p;
    }
    // Nothing tidy: the closest dry ground of any kind, no nearer the hole if there's a choice.
    let best = null; for (let y = -6; y <= 6; y += .5) for (let x = -6; x <= 6; x += .5) { const p = { x: n.x + x, y: n.y + y }; if (!openTurf(s, p, ['fairway', 'rough', 'fringe', 'fescue', 'heather', 'bunker', 'path']) || cells.some(c => dist(c, p) < .95)) continue; const d = dist(p, n) + (dist(p, hole.pin) < dist(n, hole.pin) ? 1 : 0); if (!best || d < best.d) best = { x: p.x, y: p.y, d } }
    return best ? { x: best.x, y: best.y } : { x: hole.tee.x, y: hole.tee.y };
  }
  // Anyone whose next shot finds it again is waved on to the far side, so nobody is stuck behind it.
  function markDrop(c, better) {
    const { s, incident, hole } = c, line = lineOf(hole), n = nearest(line, incident.center), reach = Math.max(1, ...incident.tiles.map(t => dist(t, incident.center)));
    incident.drop = dropSpot(s, incident, hole, better); incident.past = null;
    for (const f of [1, 1.6, .5, 2.4]) for (const off of [0, .8, -.8, 1.6, -1.6]) { const q = along(line, Math.min(n.total - .4, n.at + reach + f)), p = { x: q.x - q.uy * off, y: q.y + q.ux * off }; if (!incident.past && (openTurf(s, p) || A.material(s, p.x, p.y) === 'green') && incident.tiles.every(t => dist(t, p) > .95) && !treeAt(s, p, .7)) incident.past = p }
  }
  // A short green on the fairway, about 65 yards in front of the real one.
  function shortGreen(s, hole) {
    const line = lineOf(hole), total = nearest(line, hole.pin).total;
    for (const back of [3.2, 3.8, 4.4, 5, 2.8]) for (const off of [0, .8, -.8, 1.4, -1.4]) {
      if (total - back < 3) continue; const q = along(line, total - back), p = { x: q.x - q.uy * off, y: q.y + q.ux * off };
      if (openTurf(s, p, ['fairway', 'rough', 'fringe']) && [[.7, 0], [-.7, 0], [0, .6], [0, -.6]].every(([x, y]) => !['water', 'outside', 'path', 'bunker'].includes(A.material(s, p.x + x, p.y + y))) && !treeAt(s, p, .9)) return p;
    }
    const q = along(line, Math.max(2, total - 3)); return { x: q.x, y: q.y };
  }
  // The other side of the hole from the fallen tree.
  function detour(s, incident, hole) {
    const line = lineOf(hole), n = nearest(line, incident.center), tree = incident.fallen, side = Math.sign((tree.x - n.x) * -n.uy + (tree.y - n.y) * n.ux) || 1;
    for (const off of [-3, -2.5, -3.6, -2, 3, 2.5, -4.2, 3.6, 2]) {
      const p = { x: n.x - n.uy * off * side, y: n.y + n.ux * off * side }; if (!openTurf(s, p, ['fairway', 'rough', 'fringe', 'fescue', 'heather']) || treeAt(s, p, .8)) continue;
      if (s.holes.some(h => h !== hole && Math.min(dist(h.tee, p), dist(h.pin, p)) < 2)) continue;
      const mid = line.slice(1, -1).filter(q => dist(q, n) > 3), before = mid.filter(q => nearest(line, q).at < n.at), after = mid.filter(q => nearest(line, q).at >= n.at);
      return [line[0], ...before, p, ...after, line.at(-1)].map(q => [q.x, q.y]);
    }
    return line.map(q => [q.x, q.y]); // No room on either side: golfers play over what's left of it.
  }
  // A clean corner of the green, away from the middle. Back-left as you play in for the prank.
  function corner(s, hole, backLeft) {
    const line = lineOf(hole), a = line.at(-2), b = line.at(-1), h = Math.atan2(b.y - a.y, b.x - a.x);
    for (const turn of backLeft ? [-.8, -.5, -1.1, -.2, -1.4] : [.9, -.9, 0, 1.6, -1.6, 2.6]) for (const r of [.95, .85, .75]) {
      const p = { x: hole.pin.x + Math.cos(h + turn) * r, y: hole.pin.y + Math.sin(h + turn) * r }; if ([[0, 0], [.16, 0], [-.16, 0], [0, .16], [0, -.16]].every(([x, y]) => A.material(s, p.x + x, p.y + y) === 'green')) return p;
    }
    return { x: hole.pin.x, y: hole.pin.y };
  }
  // The marks near the new cup are cleaned first, but something is always left to clean.
  const clearOf = (incident, p, r = 1.15) => { const far = incident.tiles.slice().sort((a, b) => dist(b, p) - dist(a, p)); incident.tiles = far.filter((t, i) => i < 2 || dist(t, p) > r) };
  const dryOnly = (incident, days) => { incident.tiles = incident.tiles.filter(t => t.effect === 'dry'); incident.repair.days = incident.repair.daysLeft = days };
  // price: 'emergency' and 'standard' are the club's usual quotes, a number is a share of the standard one, 0 is the club's
  // own crew. days: how long until it's over. used: Gus waits for a group to play it. credit: the supplier takes what there is.
  const PLANS = {
    boar: {
      sod: { price: 'emergency', days: () => 1, branch: 'sod' },
      drop: { price: 0, days: () => 9, branch: 'drops', used: true, start: c => { markDrop(c) } }
    },
    prank: {
      tempgreen: { price: 0, days: i => i.days + 2, branch: 'short', start: c => c.work.pin(shortGreen(c.s, c.hole), true) },
      close1: { price: 'standard', days: i => i.days, closed: () => true, branch: 'corner', wait: i => i.severity === 'Major' ? 2 : 1 }
    },
    lightning: {
      clear: { price: 'emergency', days: () => 1, closed: () => true, branch: 'cleared' },
      around: { price: 0, days: i => i.days + 4, branch: 'route', used: true, start: c => c.work.route(detour(c.s, c.incident, c.hole)) }
    },
    flood: {
      pump: { price: 'emergency', days: () => 1, closed: i => i.severity === 'Major', branch: 'pumped' },
      detour: { price: 0, days: i => i.days + 3, branch: 'detour', used: true, start: c => { markDrop(c); c.incident.slow = SLOW } }
    },
    irrigation: {
      patch: { price: .4, credit: true, days: () => 3, branch: 'held', arrive: c => dryOnly(c.incident, 3) },
      section: { price: 'emergency', days: () => 1, closed: () => true, branch: 'newpipe', arrive: c => dryOnly(c.incident, 4) }
    },
    goose: {
      shoo: { price: 'standard', days: () => 1, branch: 'clean' },
      cup: { price: 0, days: i => i.days + 2, branch: 'newpin', start: c => { const p = corner(c.s, c.hole); clearOf(c.incident, p); c.work.pin(p) } }
    }
  };
  const SLOW = 3, LATE = 570, BRIEF = 600, PATROL = { days: 7, daily: 24 }, FLOCK = { chance: .35, from: 5, to: 9 }, PIPE = 60, WATCH = 40, DRAIN = { club: 2200, hole: 900 };
  const treeCost = i => A.tools[i.fallen?.kind]?.cost ?? 120;
  // cost: like price above, or `flat`, which insurance never covers. A second choice without a cost is always there to take.
  const ANSWERS = {
    open: { run: c => { c.tender(); c.finish() } },
    restsod: { run: c => { markDrop(c, true); c.incident.filled = c.s.day; c.left(1) } },
    fix: { price: 'standard', run: c => { c.incident.repair.days = c.incident.days; c.left(c.incident.days) } },
    movedrop: { run: c => { markDrop(c, true) } },
    keepshort: { run: () => {} },
    expedite: { price: 'standard', run: c => c.left(1) },
    backleft: { run: c => { const p = corner(c.s, c.hole, true); c.incident.closures = []; clearOf(c.incident, p); c.work.pin(p); c.left(Math.max(1, c.incident.repair.daysLeft)) } },
    restgreen: { run: c => c.left(1) },
    wide: { run: c => { c.work.fell(c.incident.fallen, true); c.finish() } },
    plant: { flat: treeCost, run: c => c.finish() },
    adopt: { run: c => { c.work.adopt(); c.left(2) } },
    restore: { price: 'emergency', run: c => c.left(1) },
    dry: { run: c => c.finish() },
    drain: { flat: (i, book) => book.protection.drainage === undefined ? DRAIN.club : DRAIN.hole, run: c => { if (c.book.protection.drainage === undefined) c.book.protection.drainage = c.s.day; else (c.book.drained ||= []).push(c.hole.id); c.finish() } },
    shortcut: { price: 'standard', run: c => c.left(1) },
    space: { run: c => { c.incident.spaced = true } },
    monitor: { run: c => { c.book.patch = { hole: c.hole.id, until: c.s.day + WATCH } } },
    replace: { price: .75, run: c => { (c.book.pipes ||= {})[c.hole.id] = c.s.day + PIPE; if (c.book.patch?.hole === c.hole.id) delete c.book.patch; c.left(1) } },
    late: { run: c => { newPipe(c); c.incident.closures = []; c.incident.until = LATE; c.incident.late = true } },
    gradual: { run: c => { newPipe(c); c.incident.closures = [] } },
    patrol: { flat: () => PATROL.daily, run: c => { c.book.patrol = { until: c.s.day + PATROL.days - 1, daily: PATROL.daily }; c.finish() } },
    endpatrol: { run: c => { if (c.random() < FLOCK.chance * c.risk('goose')) c.book.flock = { hole: c.hole.id, day: c.s.day + c.between(FLOCK.from, FLOCK.to) }; c.finish() } },
    keeppin: { price: .6, run: c => c.left(1) },
    briefly: { run: c => { c.incident.closures = [c.hole.id]; c.incident.until = BRIEF } }
  };
  function newPipe(c) { (c.book.pipes ||= {})[c.hole.id] = c.s.day + PIPE; if (c.book.patch?.hole === c.hole.id) delete c.book.patch }
  const has = (id, incident) => !!PLANS[id] && (id !== 'lightning' || !!incident?.fallen);
  return Object.freeze({ PLANS, ANSWERS, has, lineOf, nearest, along, SLOW, LATE, BRIEF, PATROL, FLOCK, PIPE, WATCH, DRAIN });
})();
