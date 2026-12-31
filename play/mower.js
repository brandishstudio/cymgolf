(window.FairBuild||={})['mower.js']='sig9003';
/* The greens mower, for the Mow tool and for the crew's paid sweep. A ride-on triplex built from the same model
   kit as the golf carts and the construction machines (FairGolfArt in assets/golfers.js), so it turns, steers and
   sits on the course the way they do. Drawing only: view.js calls follow() each frame and draw() in the depth sort.
   In the model, forward is f, sideways s and up z, and TILE units make one tile. */
window.FairMower = (() => {
  'use strict';
  const TILE = 15.56, GROW = 1.25, SIZE = [156, 146, 78, 104], BODY = '2f858d', LOW = '1f6067', CREAM = 'f2e6c4', DARK = '2f3a38', STEEL = 'b9c2bd', LEAF = ['5f8f3e', '86ad55', 'a9c96e'];
  // The same green shirt for the crew everywhere; on the links he wears the flat cap and waistcoat they build holes in.
  const CREW = { shirt: 'e7dcc0', pants: '56635c', cap: 'e9b44a' }, LINKS = { shirt: 'efe6cf', vest: '3f4a44', pants: '6b5c48', cap: '8a7a5c', hat: 'flat' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // One cutting unit: a spinning reel between two end plates, a roller behind it and a grass box in front.
  function reel(m, k, f, s, spin, load) {
    const half = 2.95, box = (x, y, z, l, b, h, c) => m.box([f + x, s + y, z], l, b, h, 0, c);
    const ring = (y, r, z) => k.points.map(([a, b]) => [f + a * r, s + y, z - b * r]);
    m.solid(ring(-half, 1.05, 1.35), ring(half, 1.05, 1.35), DARK);
    for (let i = 0; i < 4; i++) {
      // The blades wrap round the reel, so they seem to run sideways as it turns.
      const at = (y, a) => [f + Math.sin(a) * 1.35, s + y, 1.4 + Math.cos(a) * 1.35], a = (spin + i / 4) * k.tau;
      m.tube(at(-half, a), at(0, a + .5), .24, .24, STEEL); m.tube(at(0, a + .5), at(half, a + 1), .24, .24, STEEL);
    }
    for (const y of [-half - .2, half + .2]) box(0, y, .3, 3, .42, 2.7, BODY);
    m.solid(ring(-half, .55, .6).map(p => [p[0] - 1.9, p[1], p[2]]), ring(half, .55, .6).map(p => [p[0] - 1.9, p[1], p[2]]), '6c7772');
    box(-.5, 0, 2.9, 2.6, half * 2 + .8, .4, BODY);
    // The box: open on top, filling with clippings as he goes.
    const wall = (z, l, b) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [f + 3.1 + u * l / 2, s + v * b / 2, z]);
    m.solid(wall(.5, 2.3, 5.6), wall(2.9, 3.1, 6.2), CREAM); m.box([f + 3.1, s, 2.92], 2.5, 5.6, .06, 0, load ? LEAF[0] : 'b9ad8c');
    if (load) m.jacket([f + 3.1, s, 2.9], [1.25, 2.7], 0, [f + 3, s, 2.9 + load * .75], [.45, 1.3], 0, LEAF[load % 2]);
  }
  function machine(m, k, roll, steer, spin, load, buzz, wear) {
    const at = (f, s, z) => [f, s, z + buzz], box = (f, s, z, l, b, h, c) => m.box(at(f, s, z), l, b, h, 0, c);
    // A touch over cart size, so it holds its own against the wide strip it cuts.
    const raw = m.raw.bind(m), tube = m.tube.bind(m); m.raw = p => raw([p[0] * GROW, p[1] * GROW, p[2] * GROW]); m.tube = (a, b, r1, r2, c) => tube(a, b, r1 * GROW, r2 * GROW, c);
    m.shadow(12.5, 5.4);
    // Two wide reels out front, a third tucked under the middle.
    reel(m, k, 7.2, -3.6, spin, load); reel(m, k, 7.2, 3.6, spin + .12, load);
    for (const s of [-3.6, 3.6]) m.tube(at(2.4, s * .6, 3), [6.6, s, 3.2], .4, .36, DARK);
    m.solid(k.points.map(([a, b]) => [-.4 + a, -2.7, 1.3 - b]), k.points.map(([a, b]) => [-.4 + a, 2.7, 1.3 - b]), DARK);
    for (const s of [-4.5, 4.5]) k.wheel(m, 2.1, s, 2.25, roll, 0);
    k.wheel(m, -6.2, 0, 1.75, roll * 1.28, -steer);
    // Frame, engine cover, tank and the platform he rests his boots on.
    box(-1.2, 0, 2.4, 11.6, 3.6, 1, DARK); box(2.7, 0, 3.1, 4.4, 5.8, .5, '6c7772');
    m.solid([[-8.6, -2.3], [-3.6, -2.7], [-3.6, 2.7], [-8.6, 2.3]].map(([f, s]) => at(f, s, 3.2)), [[-8.2, -1.8], [-3.6, -2.5], [-3.6, 2.5], [-8.2, 1.8]].map(([f, s]) => at(f, s, 6.4)), BODY);
    box(-6, 0, 6.35, 3.4, 1.1, .22, CREAM); for (const s of [-1.1, 0, 1.1]) box(-8.5, s, 4, .3, .6, 1.6, LOW);
    for (const s of [-3.3, 3.3]) box(-.6, s, 3.2, 5.2, 1.7, 1.7, BODY);
    m.tube(at(-7.2, 1.7, 5.4), at(-7.5, 1.9, 8.2), .36, .32, '6c7772');
    // Seat, steering column and wheel.
    box(-1.9, 0, 5, 2.9, 3.4, .8, DARK); box(-3.3, 0, 5.5, .7, 3.4, 2.5, DARK);
    m.tube(at(3.9, 0, 3.5), at(2.3, 0, 7), .34, .28, STEEL);
    const rim = k.points.map(([a, b]) => at(2.1 + .5 * a, b * 1.15, 7.1 + .85 * a)); rim.forEach((p, i) => m.tube(p, rim[(i + 1) % rim.length], .22, .22, DARK));
    // The driver, leaning into the turn.
    const v = 4, skin = k.skins[v % k.skins.length], lean = steer * .7, waist = at(-1.9, 0, 6.3), chest = at(-1.45, lean * .6, 9.6); k.setSkin(v);
    for (const s of [-1, 1]) {
      const hip = k.offset(waist, 0, s * .7, 0), knee = at(.9, s * 1.25, 6.2), foot = at(2.4, s * 1.35, 3.9);
      m.tube(hip, knee, .74, .64, wear.pants); m.tube(knee, foot, .6, .5, wear.pants); m.tube(foot, k.offset(foot, .9, 0, -.1), .5, .46, '4a3a2c');
      k.arm(m, k.offset(chest, 0, s * 1.5, -.05), at(-.2, s * 1.75 + lean * .4, 8), at(1.9 + s * steer * .5, s * 1.05, 7.35), wear.shirt, skin, false);
    }
    k.body(m, waist, chest, 0, steer * .25, v); k.head(m, at(-1.25, lean, 11.5), steer * .5, v);
  }

  // Chases the pointer (or the sweep) a step behind, turning like a vehicle instead of snapping round.
  function follow(old, to, now) {
    if (!old && !to) return null;
    const far = old && to && Math.hypot(to.x - old.x, to.y - old.y) > 5;
    if (!old || far) return { x: to.x - (far ? 0 : .9), y: to.y, h: far ? old.h : 0, steer: 0, dist: old?.dist || 0, spin: 0, speed: 0, at: now, born: far ? old.born : now, seen: now, bits: old?.bits || [], tick: 0 };
    const dt = clamp((now - old.at) / 1000, 0, .1), m = old; m.at = now;
    if (to) { m.tx = to.x; m.ty = to.y; m.seen = now; }
    if (now - m.seen > 900) return null;
    const dx = m.tx - m.x, dy = m.ty - m.y, gap = Math.hypot(dx, dy), go = gap < .04 ? 0 : Math.min(gap, gap * (1 - Math.exp(-dt * 11)) + dt * .8);
    m.speed += (go / Math.max(dt, .001) - m.speed) * Math.min(1, dt * 12);
    if (go) {
      m.x += dx / gap * go; m.y += dy / gap * go; m.dist += go;
      // Small wobbles of the hand don't turn it; a real change of direction does.
      if (gap > .16) { const off = wrap(Math.atan2(dy, dx) - m.h), step = clamp(off, -dt * 9, dt * 9); m.h = wrap(m.h + step); m.steer += (clamp(off * .9, -.5, .5) - m.steer) * Math.min(1, dt * 10) }
    }
    if (!go || gap <= .16) m.steer *= Math.exp(-dt * 7);
    const cutting = now - m.seen < 250; m.spin += dt * (cutting ? 3.1 : .5);
    // Clippings thrown forward into the boxes, and a few that miss.
    m.tick += dt * (m.speed > .6 ? 70 : 0);
    while (m.tick >= 1) { m.tick--; const s = (Math.random() < .5 ? -1 : 1) * (.06 + Math.random() * .34), f = .42 + Math.random() * .1, c = Math.cos(m.h), n = Math.sin(m.h); m.bits.push({ x: m.x + c * f - n * s, y: m.y + n * f + c * s, vx: c * (.7 + Math.random()) - n * s * 2, vy: n * (.7 + Math.random()) + c * s * 2, z: 2, vz: 16 + Math.random() * 20, born: now, c: '#' + LEAF[Math.floor(Math.random() * 3)], w: Math.random() < .3 ? 2 : 1 }) }
    m.bits = m.bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 85 * dt; b.z += b.vz * dt; return b.z > 0 && now - b.born < 900 });
    return m;
  }
  function draw(c, p, m, now, ground, turn, links) {
    const art = window.FairGolfArt, wear = links ? LINKS : CREW, roll = Math.floor(((m.dist * TILE / (2 * Math.PI * 2.25 * GROW)) % 1 + 1) % 1 * 8) / 8, steer = Math.round(clamp(m.steer, -.5, .5) * 4) / 4, spin = Math.floor(m.spin % 1 * 4) / 16, load = Math.min(3, Math.floor(m.dist / 7));
    const img = art.sprite(['mower', links ? 'l' : 'c', roll, steer, spin, load].join(), SIZE, m.h + turn * Math.PI / 2, (model, k) => machine(model, k, roll, steer, spin, load, 0, wear), wear);
    const was = c.globalAlpha, gone = now - m.seen; c.globalAlpha = was * clamp((now - m.born) / 140, 0, 1) * clamp((900 - gone) / 300, 0, 1);
    // The engine ticks over: half a pixel, a few times a second.
    const shake = Math.floor(now / 70) % 3 === 0 ? .5 : 0;
    const back = [m.x - Math.cos(m.h) * .5, m.y - Math.sin(m.h) * .5], puff = ground(...back);
    for (let n = 0; n < 3; n++) { const t = (now / 900 + n / 3) % 1; c.fillStyle = 'rgba(236,240,232,' + (.42 * (1 - t)).toFixed(2) + ')'; c.fillRect(Math.round(puff.x - 1 + Math.sin(now / 300 + n * 2) * 1.5), Math.round(puff.y - 8 - t * 9), t > .5 ? 3 : 2, 2) }
    art.stamp(c, img, p.x, p.y - shake);
    for (const b of m.bits) { const q = ground(b.x, b.y); c.fillStyle = b.c; c.fillRect(Math.round(q.x), Math.round(q.y - b.z), b.w, 1) }
    c.globalAlpha = was;
  }
  return Object.freeze({ follow, draw, machine, SIZE });
})();
