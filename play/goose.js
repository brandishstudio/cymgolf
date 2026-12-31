(window.FairBuild||={})['goose.js']='sig9004';
/* The geese. Built from the same 3D model kit as the golfers, carts and mower (FairGolfArt in assets/golfers.js),
   so they turn, waddle and catch the light like everything else on the course. Drawing only.
   In the model, forward is f, sideways s and up z; GROW is how many course pixels one unit covers. */
window.FairGoose = (() => {
  'use strict';
  const GROW = 1.2, SIZE = [88, 80, 44, 58], N = 12, STRIDE = 5.2, TILE = 15.56;
  const BACK = 'a48c6b', WING = '8a7458', EDGE = 'd9c9a4', BREAST = 'f3ead4', RUMP = 'fffbee', TAIL = '3d3733', NECK = '312f35', BILL = '4a4541', LEG = '4d4540', EYE = '0f0e10';
  const mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Neck shapes: three points from the chest to the head, and which way the bill points.
  const NECKS = {
    up: [[3.1, 5.6], [4.0, 8.2], [4.0, 10.9], [1, -.12]],
    peck: [[3.4, 4.9], [5.9, 4.3], [6.9, 1.9], [.62, -.8]],
    hiss: [[3.4, 5.5], [5.8, 6.7], [7.9, 6.9], [1, -.06]],
    rest: [[2.9, 5.6], [2.9, 7.2], [3.1, 8.9], [1, -.2]]
  };
  function model(m, k, o) {
    const { walk, wings, honk } = o, a = o.frame / 8 * k.tau, step = walk ? Math.sin(a) : 0;
    // The waddle: weight rolls over the planted foot, and the head goes back and forth with each step.
    const roll = step * .17, bob = walk ? Math.abs(Math.cos(a)) * .35 : 0, nod = walk ? Math.sin(a * 2) * .38 : 0;
    const at = (f, s, z) => [f, s * Math.cos(roll) + (z - 2.6) * Math.sin(roll), z + bob - s * Math.sin(roll)];
    const raw = m.raw.bind(m), tube = m.tube.bind(m); m.raw = p => raw([p[0] * GROW, p[1] * GROW, p[2] * GROW]); m.tube = (p, q, r1, r2, c) => tube(p, q, r1 * GROW, r2 * GROW, c);
    m.shadow(5.2 * GROW, 2.5 * GROW);
    for (const side of [-1, 1]) {
      const swing = walk ? Math.sin(a) * side : 0, lift = walk ? Math.max(0, Math.cos(a) * side) * .9 : 0, f = swing * STRIDE / 4 + .3, hip = at(.2, side * .95, 3), foot = [f, side * 1.05, .35 + lift];
      m.tube(hip, foot, .5, .36, LEG); m.box([f + .5, side * 1.05, .02 + lift], 1.7, 1.15, .32, side * .18, LEG);
    }
    // Body: rings from the tail to the breast, colored by where they sit on the bird.
    const rings = [[-4.9, .55, .3, 5.1], [-3.9, 1.35, .95, 4.7], [-2.2, 2.2, 1.9, 4.25], [-.2, 2.55, 2.25, 4.1], [1.7, 2.35, 2.2, 4.3], [3.1, 1.6, 1.65, 4.75], [3.9, .7, .8, 5.25]];
    const ring = ([f, rs, rz, z]) => Array.from({ length: N }, (_, i) => { const q = i / N * k.tau; return at(f, Math.cos(q) * rs, z + Math.sin(q) * rz) });
    for (let r = 0; r + 1 < rings.length; r++) {
      const p = ring(rings[r]), q = ring(rings[r + 1]);
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, up = Math.sin((i + .5) / N * k.tau), back = up > .2;
        m.face([p[i], p[j], q[j], q[i]], r === 0 ? (back ? TAIL : RUMP) : r === 1 ? (up > .7 ? TAIL : RUMP) : r >= 4 ? (up > .8 && r === 4 ? BACK : BREAST) : back ? BACK : up > -.35 ? EDGE : BREAST);
      }
    }
    m.face(ring(rings[0]).reverse(), TAIL); m.face(ring(rings.at(-1)), BREAST);
    // Tail feathers.
    m.solid([[-4.2, -.9, 4.7], [-4.2, .9, 4.7], [-6.3, 1.15, 5.5], [-6.3, -1.15, 5.5]].map(p => at(...p)).reverse(), [[-4.2, -.8, 5.4], [-4.2, .8, 5.4], [-6.3, 1.15, 5.9], [-6.3, -1.15, 5.9]].map(p => at(...p)).reverse(), TAIL);
    if (wings) {
      // Spread and beating. The tips lag a little behind the shoulders.
      const beat = Math.sin(a), tip = Math.sin(a - .7);
      for (const side of [-1, 1]) {
        const line = [[0, 1.6, 5.7], [0, 4.6, 6.6 + beat * 2.1], [-.9, 7.9, 6.9 + beat * 2.3 + tip * 2.6]], wide = [[2.1, -2.4], [2, -2.5], [.4, -1.9]];
        for (let i = 0; i < 2; i++) for (const [from, to, c] of [[0, .62, i ? WING : BACK], [.62, 1, i ? TAIL : EDGE]]) {
          const pt = (n, t) => { const [f, s, z] = line[n], [l, r] = wide[n]; return at(f + mix(l, r, t), s * side, z) }, quad = [pt(i, from), pt(i, to), pt(i + 1, to), pt(i + 1, from)];
          m.face(quad, c); m.face([...quad].reverse(), i ? EDGE : BREAST);
        }
      }
    } else for (const side of [-1, 1]) {
      // Folded wings: a raised plate down each side, with dark tips crossing over the tail.
      const plate = (d, h) => [[2.3, 1.7, 5.5], [1.2, 2.45, 4.2], [-2.6, 2.05, 4.3], [-5.3, .5, 5.5], [-2.4, .75, 6.25], [.9, .75, 6.45]].map(([f, s, z]) => at(f, side * (s + d), z + h));
      const lo = plate(0, 0), hi = plate(.42, .22);
      if (side > 0) { lo.reverse(); hi.reverse() }
      m.solid(lo, hi, BACK);
      m.tube(at(1.2, side * 2.6, 4.4), at(-2.7, side * 2.3, 4.45), .34, .34, EDGE); m.tube(at(-1.2, side * 2.2, 5.4), at(-4, side * 1.3, 5.5), .5, .4, WING); m.tube(at(-3.3, side * 1.4, 5.25), at(-5.9, side * .3, 5.95), .52, .3, TAIL);
    }
    // Neck and head.
    const n = o.neck, [n0, n1, n2, dir] = n, look = o.look || 0, c = Math.cos(look), s = Math.sin(look), base = at(n0[0], 0, n0[1]), mid = at(n1[0] + nod * .5, 0, n1[1]), top = at(n2[0] + nod, 0, n2[1]);
    m.dot(at(n0[0], 0, n0[1] - .2), 1.35, BREAST); m.tube(base, mid, 1.12, .82, NECK); m.tube(mid, top, .82, .8, NECK);
    const len = Math.hypot(dir[0], dir[1]), df = dir[0] / len, dz = dir[1] / len, head = (f, s2, z) => { const F = f * df - z * dz, Z = f * dz + z * df; return [top[0] + F * c - s2 * s, top[1] + F * s + s2 * c, top[2] + Z] };
    m.tube(head(-.25, 0, .1), head(.65, 0, 0), 1.12, .92, NECK);
    // The white chin strap, one patch on each cheek.
    for (const side of [-1, 1]) { m.tube(head(-.3, side * .72, -.55), head(-.35, side * .82, .2), .52, .42, RUMP); m.dot(head(.62, side * .74, .42), .2, EYE) }
    m.dot(head(-.1, 0, -.85), .5, RUMP);
    m.tube(head(1.2, 0, honk ? .25 : -.05), head(2.7, 0, honk ? .5 : -.25), .56, .3, BILL);
    if (honk) m.tube(head(1.1, 0, -.4), head(2.3, 0, -.95), .42, .24, 'c8685a');
  }
  const blendNeck = (a, b, t) => a.map((p, i) => [mix(p[0], b[i][0], t), mix(p[1], b[i][1], t)]);
  /* pose: walk, stand, peck, honk (neck up, bill open), hiss (neck low, wings out), flap.
     phase counts walking cycles or wing beats. mix (0 to 1) eases into the pose from standing. */
  function draw(c, x, y, o) {
    const pose = o.pose || 'stand', part = Math.round(clamp(o.mix ?? 1, 0, 1) * 4) / 4, moving = pose === 'walk', wings = pose === 'hiss' || pose === 'flap', frame = moving || wings ? Math.floor(((o.phase || 0) % 1 + 1) % 1 * 8) : 0;
    const to = pose === 'peck' ? 'peck' : pose === 'hiss' ? 'hiss' : 'up', neck = blendNeck(NECKS.up, NECKS[to], smooth(part)), honk = !!o.honk || pose === 'honk' || pose === 'hiss', look = Math.round((o.look || 0) * 4) / 4;
    const art = window.FairGolfArt, img = art.sprite(['goose', pose, part, frame, honk ? 1 : 0, look].join(), SIZE, o.heading || 0, (m, k) => model(m, k, { walk: moving, wings, honk, neck, look, frame }));
    art.stamp(c, img, x, y, o.scale || 1);
  }
  // A goose with nowhere to be: strolls round a small loop, stops to eat grass, looks about, now and then complains.
  const LOOP = 11000, GO = 5600, TURN = 2.3;
  function stroll(clock, seed, r = .42) {
    const t = clock + seed * 3700, n = Math.floor(t / LOOP), q = t - n * LOOP, gone = smooth(clamp(q / GO, 0, 1)), sign = seed % 2 ? -1 : 1, a = seed * 2.4 + sign * (n + gone) * TURN;
    const out = { x: Math.cos(a) * r, y: Math.sin(a) * r, heading: a + sign * Math.PI / 2, pose: 'stand', phase: (n + gone) * TURN * r * TILE / (STRIDE * GROW) };
    if (q < GO) out.pose = q < 120 || q > GO - 120 ? 'stand' : 'walk';
    else {
      const w = q - GO, up = (from, to) => clamp(Math.min(w - from, to - w) / 260, 0, 1);
      if (w > 250 && w < 2700) { out.pose = 'peck'; const dip = Math.sin(w / 170) > .5 ? .25 : 0; out.mix = Math.max(0, up(250, 2700) - dip * (up(600, 2350) ? 1 : 0)) }
      else if (w > 2900 && w < 4400) { if ((n + seed) % 3 === 0) { out.pose = 'hiss'; out.mix = up(2900, 4400); out.phase = w / 430 } else { out.look = w < 3600 ? .75 : -.75; out.honk = w > 3300 && w < 3500 || w > 3800 && w < 4000 } }
    }
    return out;
  }
  return Object.freeze({ draw, stroll, STRIDE, TILE });
})();
