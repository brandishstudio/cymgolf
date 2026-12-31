(window.FairBuild||={})['boar.js']='sig9004';
/* The wild boars. Built from the same 3D model kit as the geese, golfers and carts (FairGolfArt in assets/golfers.js):
   grizzled grown-ups with a bristly back and tusks, and striped piglets. Drawing only.
   In the model, forward is f, sideways s and up z; `grow` is how many course pixels one unit covers. */
window.FairBoar = (() => {
  'use strict';
  const SIZE = [96, 80, 48, 58], N = 12, STRIDE = 5.6, TILE = 15.56;
  const GROWN = { grow: 1.22, coat: 'a08e78', top: '857361', belly: 'c4b299', leg: '4a3d34', face: 'b5a38b', mane: '3f342d', snout: 'd99a88' };
  const PIGLET = { grow: .72, coat: 'c98d50', top: 'c98d50', belly: 'efd6a6', leg: '7a5232', face: 'd59c5e', mane: '', snout: 'e8a898', stripe: 'f6e3b8' };
  const TUSK = 'fffbee', EYE = '14100c';
  const mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function model(m, k, o) {
    const L = o.piglet ? PIGLET : GROWN, a = o.frame / 8 * k.tau, G = L.grow, trot = o.trot;
    const raw = m.raw.bind(m), tube = m.tube.bind(m); m.raw = p => raw([p[0] * G, p[1] * G, p[2] * G]); m.tube = (p, q, r1, r2, c) => tube(p, q, r1 * G, r2 * G, c);
    const bob = trot ? Math.abs(Math.sin(a)) * .5 : 0, rock = trot ? Math.sin(a * 2) * .04 : 0, at = (f, s, z) => [f, s, z + bob + f * rock];
    m.shadow(6.6 * G, 3 * G);
    // A trot: legs move in diagonal pairs.
    for (const [f, side, pair] of [[3, 1, 0], [-3.6, -1, 0], [3, -1, 1], [-3.6, 1, 1]]) {
      const q = a + pair * Math.PI, swing = trot ? Math.sin(q) * STRIDE / 4 : 0, lift = trot ? Math.max(0, Math.cos(q)) * 1 : 0;
      m.tube(at(f, side * 1.5, 3.4), [f + swing * .45, side * 1.5, 1.8 + lift * .6], 1.05, .68, L.leg); m.tube([f + swing * .45, side * 1.5, 1.8 + lift * .6], [f + swing, side * 1.5, .5 + lift], .62, .6, L.leg);
    }
    // Body: narrow hips, deep chest, high shoulders.
    const rings = [[-5.7, .8, .9, 4.9], [-4.8, 2, 2, 4.7], [-2.4, 2.55, 2.45, 4.7], [.6, 2.75, 2.85, 5], [2.8, 2.5, 2.95, 5.3], [4.6, 1.8, 2.1, 5]];
    const ring = ([f, rs, rz, z]) => Array.from({ length: N }, (_, i) => { const q = i / N * k.tau; return at(f, Math.cos(q) * rs, z + Math.sin(q) * rz) });
    for (let r = 0; r + 1 < rings.length; r++) {
      const p = ring(rings[r]), q = ring(rings[r + 1]);
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, up = Math.sin((i + .5) / N * k.tau), striped = L.stripe && r < 4 && up > -.1 && i % 2 === 1;
        m.face([p[i], p[j], q[j], q[i]], up < -.5 ? L.belly : striped ? L.stripe : up > .8 ? L.top : L.coat);
      }
    }
    m.face(ring(rings[0]).reverse(), L.coat);
    // Tail with a tuft, flicking while it eats.
    const flick = o.flick * .9; m.tube(at(-5.6, 0, 5.4), at(-6.7, flick, 4.3), .3, .25, L.leg); m.dot(at(-6.8, flick, 4), .42, L.mane || L.leg);
    // Bristles down the spine, tallest over the shoulders.
    if (L.mane) for (let i = 0; i < 11; i++) { const f = -4 + i * .85, u = Math.sin(clamp((f + 5) / 9, 0, 1) * 2.5), z = 7 + (f > -1 ? .75 : .1 + (f + 4) * .2); m.tube(at(f, 0, z), at(f - .55, 0, z + .5 + u * 1.15), .62, .22, L.mane) }
    // Head: one long wedge down to the snout, swinging from the shoulders.
    const pitch = mix(.36, .98, o.dig) + o.nudge * .1, look = o.look, cp = Math.cos(pitch), sp = Math.sin(pitch), cl = Math.cos(look), sl = Math.sin(look), big = o.piglet ? 1.12 : 1;
    const head = (f, s, z) => { f *= big; s *= big; z *= big; const F = f * cp + z * sp, Z = -f * sp + z * cp; return at(3.9 + F * cl - s * sl, F * sl + s * cl, 5.3 + Z) };
    m.tube(head(0, 0, 0), head(2.3, 0, -.05), 2.05, 1.62, L.coat); m.tube(head(2.1, 0, -.1), head(5.1, 0, -.45), 1.45, .92, L.face); m.tube(head(5.1, 0, -.45), head(5.75, 0, -.5), .98, .98, L.snout);
    for (const side of [-1, 1]) {
      m.tube(head(.7, side * 1.3, 1.2), head(.15, side * 2, 2.9), .72, .22, L.mane || L.top);
      m.dot(head(2.7, side * 1.22, .62), .3, EYE);
      m.dot(head(6.3, side * .4, -.4), .2, L.leg);
      if (!o.piglet) m.tube(head(4.1, side * 1.05, -.75), head(4.6, side * 1.6, .55), .36, .18, TUSK);
    }
  }
  /* pose: trot, stand, root. phase counts trotting cycles. mix (0 to 1) lowers the head to dig, clods throws up dirt. */
  function draw(c, x, y, o) {
    const trot = o.pose === 'trot', frame = trot ? Math.floor(((o.phase || 0) % 1 + 1) % 1 * 8) : 0, dig = o.pose === 'root' ? Math.round(clamp(o.mix ?? 1, 0, 1) * 4) / 4 : 0;
    const nudge = Math.round((o.nudge || 0) * 2) / 2, look = Math.round((o.look || 0) * 4) / 4, flick = Math.sign(Math.round(o.flick || 0));
    const art = window.FairGolfArt, img = art.sprite(['boar', o.piglet ? 1 : 0, trot ? 1 : 0, frame, dig, nudge, look, flick].join(), SIZE, o.heading || 0, (m, k) => model(m, k, { trot, frame, dig: smooth(dig), nudge, look, flick, piglet: o.piglet }));
    art.stamp(c, img, x, y, 1);
    // Clods flung back from the snout.
    if (o.clods > 0 && dig === 1) {
      const G = (o.piglet ? PIGLET : GROWN).grow, h = o.heading || 0, fx = (Math.cos(h) - Math.sin(h)) * .707, fy = (Math.cos(h) + Math.sin(h)) * .354, X = x + fx * 8.2 * G, Y = y + fy * 8.2 * G;
      for (let i = 0; i < (o.piglet ? 3 : 6); i++) { const q = (o.clods + i * .17) % 1, side = (i % 3 - 1) * 3.4, up = 5 + i % 3 * 2; c.fillStyle = i % 2 ? '#4a2f1e' : '#c08a55'; c.fillRect(Math.round((X + (side - fx * 4) * q) * 2) / 2, Math.round((Y - (up * q * 3.4 - up * q * q * 3.6) * G) * 2) / 2, i % 3 ? 1 : 1.5, 1) }
    }
  }
  // One boar's day: trot round a loop, stop and plow up the turf, look about for witnesses.
  const LOOP = 12500, GO = 5200, TURN = 2.7;
  function rummage(clock, seed, r, lag = 0, piglet = false) {
    const t = clock + seed * 5300 - lag * 420, n = Math.floor(t / LOOP), q = t - n * LOOP, gone = smooth(clamp(q / GO, 0, 1)), sign = seed % 2 ? -1 : 1, far = (n + gone) * TURN;
    const R = r + (lag ? (lag % 2 ? .1 : -.12) : 0), a = seed * 2.1 + sign * (far - (lag ? (.62 + lag * .55) / r : 0)), G = (piglet ? PIGLET : GROWN).grow;
    const out = { piglet, x: Math.cos(a) * R, y: Math.sin(a) * R, heading: a + sign * Math.PI / 2, pose: 'stand', phase: far * R * TILE / (STRIDE * G) + lag * .37 };
    if (q < GO) { if (q > 120 && q < GO - 120) out.pose = 'trot'; return out }
    const w = q - GO + lag * 90, len = piglet ? 3600 + lag * 700 : 5200, up = clamp(Math.min(w - 200, len - w) / 300, 0, 1);
    out.flick = Math.sin(clock / 210 + seed + lag * 2) * 1.2;
    if (w > 200 && w < len) { out.pose = 'root'; out.mix = up; out.nudge = Math.sin(w / 130); out.clods = up === 1 ? w / 620 % 1 + .001 : 0; out.look = Math.sin(w / 900) * .4 }
    else if (w >= len) out.look = w % 1700 < 850 ? .75 : -.6;
    return out;
  }
  // The whole family, as offsets in tiles from the middle of the damage: a boar on his own and a sow with three piglets behind her.
  function family(clock) {
    const by = (g, x, y) => ({ ...g, x: g.x + x, y: g.y + y });
    return [by(rummage(clock, 0, .62), -1.15, -.35), ...[0, 1, 2, 3].map(i => by(rummage(clock, 1, .95, i, i > 0), .85, .45))];
  }
  return Object.freeze({ draw, family });
})();
