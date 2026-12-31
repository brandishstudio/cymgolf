(window.FairBuild||={})['animals.js']='sig9004';
/* The wildlife: deer, foxes, rabbits, hares, jackrabbits, lizards, ducks, gulls, hawks and the small hidden ones.
   Built from the same 3D model kit as the geese, boars, golfers and carts (FairGolfArt in assets/golfers.js), so they
   turn with the camera and catch the light. Drawing only: world.js and chatter.js say where they are.
   In the models, forward is f, sideways s and up z; one unit is `grow` course pixels. */
window.FairAnimals = (() => {
  'use strict';
  const TILE = 15.56, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
  // Scale a model without scaling its pixels.
  function grow(m, G) { const raw = m.raw.bind(m), tube = m.tube.bind(m); m.raw = p => raw([p[0] * G, p[1] * G, p[2] * G]); m.tube = (p, q, r1, r2, c) => tube(p, q, r1 * G, r2 * G, c) }
  // A body from rings [f, half width, half height, middle height]; paint(up, ring, side) picks each face's color.
  function loft(m, k, rings, at, paint, N = 12) {
    const ring = ([f, rs, rz, z]) => Array.from({ length: N }, (_, i) => { const q = i / N * k.tau; return at(f, Math.cos(q) * rs, z + Math.sin(q) * rz) });
    for (let r = 0; r + 1 < rings.length; r++) { const p = ring(rings[r]), q = ring(rings[r + 1]); for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.face([p[i], p[j], q[j], q[i]], paint(Math.sin((i + .5) / N * k.tau), r, i)) } }
    m.face(ring(rings[0]).reverse(), paint(0, 0, 0)); m.face(ring(rings.at(-1)), paint(0, rings.length - 2, 0));
  }
  const both = (m, quad, over, under = over) => { m.face(quad, over); m.face([...quad].reverse(), under) };
  // Two-part legs in diagonal pairs. legs: [f, side, pair]; hip and foot heights in units.
  function stride(m, a, legs, o) {
    for (const [f, side, pair] of legs) {
      const q = a + pair * Math.PI, go = o.moving ? 1 : 0, swing = Math.sin(q) * o.swing * go, lift = Math.max(0, Math.cos(q)) * o.lift * go, knee = o.hip * .48, bend = f < 0 ? -.5 : .15;
      m.tube([f, side * o.wide, o.hip + o.bob], [f + swing * .45 + bend, side * o.wide, knee + lift * .7], o.thigh, o.shin, o.upper);
      m.tube([f + swing * .45 + bend, side * o.wide, knee + lift * .7], [f + swing, side * o.wide, .4 + lift], o.shin, o.shin * .9, o.lower);
      m.tube([f + swing, side * o.wide, .4 + lift], [f + swing + .35, side * o.wide, .3 + lift], o.shin * 1.05, o.shin * .95, o.hoof);
    }
  }
  const FOUR = (front, back) => [[front, 1, 0], [back, -1, 0], [front, -1, 1], [back, 1, 1]];

  /* ---- Deer: a buck with antlers, a doe, and a spotted fawn trailing behind. ---- */
  const COAT = 'b0774a', DARK = '8f5d38', CREAM = 'f0dfbf', WHITE = 'fffaf0', INK = '2a211b';
  function deer(m, k, o) {
    const fawn = o.kin === 2, a = o.frame / 8 * k.tau, bob = o.moving ? Math.abs(Math.sin(a)) * .35 : 0, lie = o.pose === 'lie', low = lie ? -5.1 : 0;
    const at = (f, s, z) => [f, s, z + bob + low + (lie ? o.breath * .25 : 0)], coat = fawn ? 'c08450' : COAT;
    m.shadow((lie ? 7 : 5.8) * o.G, 2.5 * o.G);
    if (!lie) stride(m, a, FOUR(3.3, -3.6), { moving: o.moving, swing: 2.7, lift: 1.3, hip: 7.2, bob, wide: 1.15, thigh: .95, shin: .5, upper: coat, lower: DARK, hoof: INK });
    else for (const [f, side] of [[3.2, 1], [3.2, -1], [-3, 1], [-3, -1]]) m.tube([f, side * 1.7, 1.1], [f + (f > 0 ? 1.3 : .9), side * 2.2, .5], .7, .5, DARK);
    loft(m, k, [[-5.4, .8, .9, 8.4], [-4.6, 1.75, 1.9, 8.1], [-2, 1.9, 2.05, 7.9], [1.4, 1.95, 2.2, 7.8], [3.6, 1.75, 2.15, 8.2], [4.8, 1, 1.3, 8.9]], at,
      (up, r, i) => r === 0 && up < .6 ? WHITE : up < -.55 ? CREAM : fawn && up > -.1 && (i + r) % 2 === 0 && r < 4 ? 'f1d6a6' : up > .85 ? DARK : coat);
    m.tube(at(-5.3, 0, 9.1), at(-6.3, o.flick * .4, 8.4), .7, .45, WHITE);
    // Neck and head: up and alert, or down in the grass.
    const g = lie ? .16 : o.dip, base = at(4, 0, 9.3), up = [6.1, 14], down = [7.6, 2.5], poll = at(mix(up[0], down[0], g), 0, mix(up[1], down[1], g) - (lie ? -.6 : 0)), nod = mix(-.12, -.95, g), look = o.look;
    m.tube(base, poll, 1.5, .95, coat); m.tube(at(4.5, 0, 8.4), [mix(base[0], poll[0], .55) + .35, 0, mix(base[2], poll[2], .55) - .35], 1, .6, CREAM);
    const cn = Math.cos(nod), sn = Math.sin(nod), cl = Math.cos(look), sl = Math.sin(look), h = (f, s, z) => { const F = f * cn - z * sn, Z = f * sn + z * cn; return [poll[0] + F * cl - s * sl, F * sl + s * cl, poll[2] + Z] };
    m.tube(h(-.2, 0, .2), h(1.5, 0, 0), 1.12, .9, coat); m.tube(h(1.5, 0, 0), h(3.1, 0, -.35), .8, .52, fawn ? 'cf9a68' : 'c18a5c'); m.dot(h(3.45, 0, -.3), .42, INK); m.tube(h(1.6, 0, -.6), h(2.8, 0, -.75), .45, .4, CREAM);
    for (const side of [-1, 1]) {
      m.tube(h(-.3, side * .8, .7), h(-.8, side * 2.3, 1.55), .5, .26, coat); m.dot(h(1.05, side * .82, .32), .27, INK);
      if (o.kin === 0) { const A = 'dcc79b', r = [h(-.1, side * .5, 1), h(-1.1, side * 1.5, 2.8), h(-.4, side * 2.2, 4.7)]; m.tube(r[0], r[1], .32, .28, A); m.tube(r[1], r[2], .28, .18, A); m.tube(r[1], h(.6, side * 1.5, 3.9), .24, .16, A); m.tube(r[2], h(.9, side * 2, 5.3), .2, .14, A); m.tube(r[2], h(-1.2, side * 2.6, 5.9), .2, .14, A) }
    }
  }
  /* ---- Fox: black stockings, white bib, a brush as long as he is. ---- */
  function fox(m, k, o) {
    const RED = 'd2702f', a = o.frame / 8 * k.tau, bob = o.moving ? Math.abs(Math.sin(a)) * .3 : 0, at = (f, s, z) => [f, s, z + bob], sway = Math.sin(a + 1) * (o.moving ? .7 : .3) + o.flick * .3;
    m.shadow(5.6, 2);
    stride(m, a, FOUR(2.6, -2.5), { moving: o.moving, swing: 1.9, lift: .9, hip: 4, bob, wide: .85, thigh: .75, shin: .42, upper: RED, lower: '3a2a22', hoof: INK });
    loft(m, k, [[-3.8, .7, .7, 5], [-2.9, 1.3, 1.3, 4.8], [0, 1.35, 1.4, 4.7], [2.4, 1.35, 1.5, 4.9], [3.6, .85, 1, 5.4]], at, (up, r) => up < -.45 ? 'fbeeda' : up > .8 ? 'b85a22' : RED);
    m.tube(at(-3.6, 0, 5), at(-6, sway, 4.4), .7, 1.25, RED); m.tube(at(-6, sway, 4.4), at(-8.2, sway * 1.7, 4.2), 1.25, .85, RED); m.tube(at(-8.2, sway * 1.7, 4.2), at(-9.5, sway * 1.9, 4.3), .85, .25, 'fffaf0');
    const cl = Math.cos(o.look), sl = Math.sin(o.look), h = (f, s, z) => [4.4 + f * cl - s * sl, f * sl + s * cl, 6.9 + z + bob];
    m.tube(at(3, 0, 5.6), h(-.2, 0, -.3), 1.15, 1, RED); m.tube(at(3.7, 0, 4.8), h(.4, 0, -.9), .8, .7, 'fbeeda');
    m.tube(h(-.2, 0, 0), h(.7, 0, 0), 1.3, 1.15, RED); m.tube(h(.8, 0, -.25), h(2.5, 0, -.65), .72, .36, RED); m.dot(h(2.75, 0, -.6), .32, INK);
    for (const side of [-1, 1]) { m.tube(h(.5, side * .75, -.55), h(1.7, side * .35, -.8), .5, .3, 'fbeeda'); m.tube(h(-.2, side * .8, .8), h(-.35, side * 1.05, 2.1), .55, .18, RED); m.dot(h(-.35, side * 1.05, 2.15), .3, INK); m.dot(h(1.05, side * .72, .25), .23, INK) }
  }
  /* ---- Rabbits, Irish hares and desert jackrabbits: one build, different coats, legs and ears. ---- */
  const BUNNY = { rabbit: { G: 1.04, coat: '9c8a70', top: '84745d', ear: 2.7, leg: 1, inner: 'd9a995' }, hare: { G: 1.18, coat: 'b08a5c', top: '94713f', ear: 3.9, leg: 1.35, inner: 'd9ad92', tip: INK }, jackrabbit: { G: 1.18, coat: 'c4ab82', top: 'a78f68', ear: 5.2, leg: 1.4, inner: 'e8b7a2', tip: '3a2f26' } };
  function bunny(m, k, o) {
    const B = BUNNY[o.animal], f = o.frame / 8, hop = o.moving, air = hop ? Math.sin(f * Math.PI) : 0, reach = hop ? Math.cos(f * Math.PI) : 0, up = air * 3.2, tip = hop ? reach * .3 : 0;
    // Nose up as it takes off, nose down as it lands.
    const at = (x, s, z) => [x * Math.cos(tip) - (z - 2.4) * Math.sin(tip), s, 2.4 + x * Math.sin(tip) + (z - 2.4) * Math.cos(tip) + up], sit = !hop, L = B.leg;
    m.shadow(3.7 * B.G * (1 - air * .2), 1.6 * B.G);
    if (sit) loft(m, k, [[-3, .7, .8, 2], [-2.2, 1.75, 1.8, 2.2], [-.4, 1.8, 2.25, 2.7], [1.2, 1.35, 1.8, 3.6], [2, .8, 1, 4.3]], at, u => u < -.5 ? 'f3e8d2' : u > .75 ? B.top : B.coat);
    else { const w = 1 + air * .22; loft(m, k, [[-3.2 * w, .7, .75, 2.6], [-2.2 * w, 1.55, 1.55, 2.8], [0, 1.5, 1.55, 2.9], [2 * w, 1.15, 1.3, 3.2], [2.9 * w, .7, .8, 3.7]], at, u => u < -.45 ? 'f3e8d2' : u > .75 ? B.top : B.coat) }
    m.dot(at(sit ? -3.2 : -3.7, 0, sit ? 2.3 : 3.2), .85, WHITE);
    for (const side of [-1, 1]) {
      if (sit) { m.tube([-1.6, side * 1.35, 1.7], [-.2, side * 1.5, .55], 1.15, .5, B.coat); m.tube([-1.8, side * 1.5, .4], [.6, side * 1.5, .35], .5, .42, B.coat); m.tube([1.5, side * .7, 2.8], [1.9, side * .7, .4], .5, .38, B.coat) }
      else { const back = -2.2 - air * 1.6 * L + (reach < 0 ? -reach * 2.6 : 0), front = 2.2 + (reach > 0 ? reach * 1.8 : -air * .4) ; m.tube(at(-1.7, side * 1.05, 2.4), at(back, side * 1.1, 1 - air * .4), .95, .4, B.coat); m.tube(at(1.7, side * .7, 2.4), at(front, side * .7, .8 + air * .3), .5, .34, B.coat) }
    }
    const H = sit ? at(2.6, 0, 5.5) : at(3.9, 0, 4.8), h = (x, s, z) => [H[0] + x, H[1] + s, H[2] + z];
    m.tube(h(-.4, 0, .1), h(.9, 0, -.15), 1.25, .85, B.coat); m.dot(h(1.65, 0, -.15), .28, 'c98b7c'); m.tube(h(.7, 0, -.7), h(1.3, 0, -.6), .45, .4, 'f3e8d2');
    const lay = hop ? .9 + air * .5 : .16;
    for (const side of [-1, 1]) {
      const e = B.ear * (sit && side < 0 ? 1 - o.flick * .12 : 1), out = side * (.55 + (sit ? .28 : .1) + (sit && side < 0 ? o.flick * .35 : 0)), t = [-.5 - Math.sin(lay) * e, out + side * .35, .9 + Math.cos(lay) * e];
      m.tube(h(-.4, side * .5, .8), h(...t), .52, .4, B.coat); m.tube(h(-.2, side * .5, 1.1), h(t[0] + .32, t[1], t[2] - .5), .28, .2, B.inner); if (B.tip) m.dot(h(...t), .42, B.tip);
      m.dot(h(.45, side * .98, .28), .27, INK);
    }
  }
  /* ---- Lizard: low, quick, all elbows. ---- */
  function lizard(m, k, o) {
    const a = o.frame / 8 * k.tau, S = Math.sin(a) * (o.moving ? 1 : .15), BACK = '3f9d92', BAND = '2a6a6c', PALE = 'f0d98a', HEAD = 'eab13c';
    const at = (f, s, z) => [f, s + Math.sin(f * .55 + a) * (o.moving ? .45 : .1), z];
    m.shadow(4.6, 1.5);
    for (const [f, side, pair] of [[1.9, 1, 0], [-1.7, -1, 0], [1.9, -1, 1], [-1.7, 1, 1]]) { const w = Math.sin(a + pair * Math.PI) * (o.moving ? 1 : 0), e = at(f + w * .4, side * 1.9, 1.15), t = at(f + w * 1.1 + .3, side * 2.4, .25); m.tube(at(f, side * .7, 1), e, .42, .34, BACK); m.tube(e, t, .32, .3, BAND) }
    m.tube(at(-2.6, 0, .95), at(-5, -S * .9, .65), .72, .42, BACK); m.tube(at(-5, -S * .9, .65), at(-7.4, S * .9, .45), .42, .16, BAND);
    loft(m, k, [[-3, .55, .5, .95], [-1.8, 1, .75, 1], [0, 1.15, .85, 1.05], [1.8, .95, .75, 1.15], [2.7, .6, .55, 1.35]], at, (up, r) => up < -.2 ? PALE : r % 2 ? BAND : BACK, 10);
    const h = at(3.6, 0, 1.65); m.tube([h[0] - .7, h[1], h[2]], [h[0] + .5, h[1], h[2] - .05], .85, .68, HEAD); m.tube([h[0] + .4, h[1], h[2] - .1], [h[0] + 1.2, h[1], h[2] - .25], .66, .36, HEAD); m.dot([h[0] + .9, h[1], h[2] - .55], .4, PALE);
    for (const side of [-1, 1]) m.dot([h[0] + .1, h[1] + side * .62, h[2] + .48], .28, INK);
  }
  /* ---- Ducks: a drake, a hen, and ducklings (which can also waddle on land). ---- */
  const DUCK = [{ head: '2f7d57', ring: WHITE, breast: '7d4a32', side: 'd5d0c2', back: '7b7062', tail: 'f4efe2', bill: 'f0c13f' }, { head: 'b08a5c', ring: 'b08a5c', breast: '9a7448', side: 'b8935f', back: '866440', tail: 'd9bf90', bill: 'd98f3a' }, { head: 'fbd95e', ring: 'fbd95e', breast: 'fbd95e', side: 'f8cf4a', back: 'e4b23c', tail: 'e4b23c', bill: 'ec8a2e' }];
  function duck(m, k, o) {
    const D = DUCK[o.kin] || DUCK[0], a = o.frame / 8 * k.tau, land = o.pose === 'waddle', lift = land ? 1.9 : 0, roll = land ? Math.sin(a) * .16 : 0, at = (f, s, z) => [f, s + (z + lift - 1) * roll, z + lift - s * roll];
    if (land) { m.shadow(3.2 * o.G, 1.6 * o.G); for (const side of [-1, 1]) { const w = Math.sin(a) * side; m.tube([0, side * .8, 1.8], [w * .9, side * .9, .4 + Math.max(0, Math.cos(a) * side) * .6], .3, .28, D.bill); m.box([w * .9 + .4, side * .9, .02], 1.3, 1, .3, 0, D.bill) } }
    // Afloat, the lower half is under water, so nothing is drawn below the waterline.
    loft(m, k, [[-4, .5, .4, 2], [-3, 1.5, 1, 1.4], [-.6, 1.95, 1.5, 1.1], [1.6, 1.75, 1.45, 1.25], [2.8, .9, .9, 1.7]], (f, s, z) => at(f, s, land ? z : Math.max(.02, z)), (up, r) => r === 0 ? D.tail : r >= 3 || r === 2 && up < .3 ? D.breast : up > .45 ? D.back : D.side);
    if (o.kin < 2) for (const side of [-1, 1]) { m.tube(at(1, side * 1.5, 1.9), at(-2.6, side * 1.05, 2.1), .72, .4, o.kin ? D.back : 'a59c8c'); m.tube(at(-1.2, side * 1.62, 1.75), at(-2.2, side * 1.4, 1.9), .4, .3, '4f73a8') }
    if (o.kin === 0) m.tube(at(-3.6, 0, 2.3), at(-4.1, 0, 2.9), .35, .25, INK);
    const nod = Math.sin(a) * .22 + (land ? 0 : .1), big = o.kin === 2 ? 1.25 : 1, cl = Math.cos(o.look), sl = Math.sin(o.look), h = (f, s, z) => at(3 + nod + (f * cl - s * sl) * big, (f * sl + s * cl) * big, 4.5 + z * big);
    m.tube(at(2.1, 0, 2), at(2.7 + nod * .5, 0, 3.1), .85, .68, D.ring); m.tube(at(2.7 + nod * .5, 0, 3.2), h(0, 0, 0), .68, .7, D.head); m.tube(h(-.1, 0, .1), h(.5, 0, .05), 1.05, .92, D.head);
    m.tube(h(1.2, 0, -.2), h(2.4, 0, -.4), .46, .4, D.bill); for (const side of [-1, 1]) m.dot(h(.65, side * .72, .3), .22, INK);
  }
  /* ---- Gulls and hawks on the wing, and a gull standing about. ---- */
  const BIRD = { gull: { body: WHITE, belly: 'ffffff', wing: 'b4c0c8', edge: 'dfe6e8', tip: '34383c', tail: WHITE, head: WHITE, bill: 'f0b93a', span: 1, chord: 1 }, hawk: { body: '80583a', belly: 'ecdcbc', wing: '71492f', edge: 'a57a50', tip: '3d2a1e', tail: 'c0602f', head: '6d472e', bill: 'e8bd4a', span: 1.32, chord: 1.38 }, eagle: { body: '6d4a30', belly: '5a3b27', wing: '6d4a30', edge: '8a6040', tip: '3a281c', tail: WHITE, head: WHITE, bill: 'f2bb3a', span: 1.32, chord: 1.38 } };
  function bird(m, k, o) {
    const B = BIRD[o.animal], perch = o.pose === 'perch', a = o.frame / 8 * k.tau, up = perch ? 2.1 : 5, at = (f, s, z) => [f, s, z + up];
    if (perch) for (const side of [-1, 1]) { m.tube([0, side * .55, 1.6], [.1, side * .55, .2], .24, .24, 'e8a24a'); m.box([.4, side * .55, 0], 1, .7, .25, 0, 'e8a24a') }
    loft(m, k, [[-2.9, .4, .35, .2], [-1.8, .95, .85, 0], [.2, 1.25, 1.15, 0], [1.9, .95, .95, .3], [2.6, .6, .6, .6]], at, u => u < -.1 ? B.belly : B.body, 10);
    // A fanned tail.
    const w = o.animal === 'hawk' ? 1.75 : .9; both(m, [at(-2.3, -.5, .3), at(-2.3, .5, .3), at(-5, w, .35), at(-5, -w, .35)], B.tail, B.belly); if (o.animal === 'hawk') both(m, [at(-4.4, -w * .9, .4), at(-4.4, w * .9, .4), at(-4.75, w * .95, .42), at(-4.75, -w * .95, .42)], B.tip);
    const cl = Math.cos(o.look), sl = Math.sin(o.look), h = (f, s, z) => at(2.8 + f * cl - s * sl, f * sl + s * cl, (perch ? 1.7 : .8) + z); m.tube(at(2.2, 0, .5), h(0, 0, 0), .8, .8, B.head); m.tube(h(-.1, 0, 0), h(.5, 0, 0), .95, .82, B.head); m.tube(h(1.1, 0, -.15), h(2.1, 0, o.animal === 'hawk' ? -.6 : -.3), .36, .2, B.bill); for (const side of [-1, 1]) m.dot(h(.6, side * .66, .25), .2, INK);
    if (perch) { for (const side of [-1, 1]) { m.tube(at(1.4, side * .95, .45), at(-2.4, side * .65, .55), .72, .4, B.wing); m.tube(at(-2.2, side * .6, .6), at(-4.3, side * .2, .75), .4, .18, B.tip) } return }
    const beat = o.glide ? .25 : Math.sin(a), lag = o.glide ? .35 : Math.sin(a - .8), S = B.span, C = B.chord;
    for (const side of [-1, 1]) {
      const L = [[.5, .8, .6], [.9, 4.3 * S, 1 + beat * 1.7], [-.4, 7.6 * S, 1.2 + beat * 2 + lag * 1.9], [-1.5, 9.3 * S, 1.1 + beat * 1.9 + lag * 2.7]], W = [[1.3, -1.7], [1.2, -1.6], [.7, -1.1], [.2, -.3]];
      const pt = (n, t) => at(L[n][0] + mix(W[n][0], W[n][1], t) * C, side * L[n][1], L[n][2]);
      for (let i = 0; i < 3; i++) for (const [p, q, c] of [[0, .68, i === 2 ? B.tip : B.wing], [.68, 1, i === 2 ? B.tip : B.edge]]) { const quad = [pt(i, p), pt(i, q), pt(i + 1, q), pt(i + 1, p)]; if (side > 0) quad.reverse(); both(m, quad, c, i === 2 ? B.tip : p ? B.edge : B.belly) }
    }
  }
  /* ---- The hidden ones: a squirrel, a frog and a fish. ---- */
  function squirrel(m, k, o) {
    const RED = 'b5672f', a = o.frame / 8 * k.tau, climb = o.pose === 'climb';
    // Climbing down a trunk, forward is down and its back faces out.
    const at = (f, s, z) => climb ? [z * .8, s, 4.6 - f] : [f, s, z], w = Math.sin(a) * .7;
    if (!climb) m.shadow(2.8, 1.3);
    loft(m, k, [[-2.3, .6, .6, 1.5], [-1.4, 1.2, 1.15, 1.6], [.4, 1.05, 1.1, 1.8], [1.6, .75, .8, 2.1]], at, u => u < -.45 ? 'f3dfc2' : RED, 10);
    for (const side of [-1, 1]) { m.tube(at(-1.3, side * .9, 1.2), at(-.9 - w * side, side * 1.4, .3), .6, .3, RED); m.tube(at(1.1, side * .6, 1.4), at(1.6 + w * side, side * 1, .3), .36, .26, RED) }
    m.tube(at(1.6, 0, 2.3), at(2.7, 0, 2.6), .95, .66, RED); m.dot(at(3.35, 0, 2.5), .24, INK); for (const side of [-1, 1]) { m.tube(at(1.8, side * .55, 3), at(1.6, side * .75, 3.9), .3, .14, RED); m.dot(at(2.5, side * .66, 2.9), .22, INK) }
    const c = o.flick * .4; m.tube(at(-2.2, 0, 1.6), at(-3.6, c, 2.6), .6, 1.05, 'cd8142'); m.tube(at(-3.6, c, 2.6), at(-3.7, c * 1.5, 4.6), 1.05, 1.15, 'd99350'); m.tube(at(-3.7, c * 1.5, 4.6), at(-4.7, c * 2, 5.7), 1.1, .5, 'e8b070');
  }
  function frog(m, k, o) {
    const GR = 'a6d444', air = o.air, at = (f, s, z) => [f, s, z + air * 3.4]; m.shadow(2.8, 1.4);
    for (const side of [-1, 1]) { m.tube(at(-1, side * 1.2, 1.1), at(-.3 - air * 1.6, side * 2, .7 - air * .3), .7, .45, GR); m.tube(at(-.3 - air * 1.6, side * 2, .7 - air * .3), at(-1.4 - air * 2.8, side * 2.1, .3 - air * .4), .42, .34, '5c8f2c'); m.tube(at(1.3, side * .9, 1.1), at(1.7 + air, side * 1.4, .3), .4, .3, GR) }
    loft(m, k, [[-2, .6, .5, 1], [-1, 1.4, 1, 1.2], [.7, 1.4, 1.05, 1.5], [2, .8, .6, 1.6]], at, u => u < -.15 ? 'eef0b8' : u > .8 ? '5c8f2c' : GR, 10);
    for (const side of [-1, 1]) { m.dot(at(1.1, side * .85, 2.55), .55, GR); m.dot(at(1.45, side * 1, 2.7), .34, 'f4e58a'); m.dot(at(1.65, side * 1.1, 2.75), .2, INK) }
  }
  function fish(m, k, o) {
    const c = Math.cos(o.pitch), s = Math.sin(o.pitch), bend = Math.sin(o.frame / 8 * k.tau) * .8, at = (f, y, z) => [f * c - z * s, y + (f < -1 ? bend * (-f - 1) * .35 : 0), 5 + f * s + z * c], OR = 'ef8230';
    loft(m, k, [[-3, .25, .5, 0], [-1.6, .6, 1, 0], [.4, .95, 1.4, 0], [2, .75, 1.05, 0], [3, .35, .5, 0]], at, (up, r) => up < -.5 ? 'fff1dc' : r === 1 || r === 3 ? OR : up > .3 ? 'fff6e8' : OR, 10);
    both(m, [at(-2.8, 0, .2), at(-4.9, 0, 1.6), at(-4.4, 0, 0), at(-4.9, 0, -1.5)], OR); both(m, [at(-1, 0, 1), at(1, 0, 1.3), at(.2, 0, 2.3), at(-1, 0, 2)], OR); for (const side of [-1, 1]) m.dot(at(2.2, side * .7, .25), .24, INK);
  }

  /* ---- Penny, the clubhouse golden retriever: lying down, head on her paws or up for a look around (dip 1 is asleep). ---- */
  function retriever(m, k, o) {
    const GOLD = 'dc9f48', DEEP = 'a9682a', PALE = 'fae3b4', FACE = 'efbd6c', b = o.breath * .22, up = 1 - o.dip, at = (f, s, z) => [f, s, z + b * Math.max(0, 1 - Math.abs(f) / 5)];
    m.shadow(7, 3);
    // A feathered tail curled along her side, which wags when she's awake.
    const w = o.flick * 1.5; m.tube([-4.6, .4, 1.6], [-6.8, 1.6 + w, 1.2], .85, 1.15, GOLD); m.tube([-6.8, 1.6 + w, 1.2], [-7.6, 3.6 + w * 1.6, 1], 1.15, .8, PALE); m.tube([-7.6, 3.6 + w * 1.6, 1], [-7.2, 5 + w * 1.8, .9], .8, .3, PALE);
    loft(m, k, [[-5.2, .9, .8, 1.7], [-4.2, 2.2, 1.8, 2.1], [-2, 2.35, 2.1, 2.4], [1, 2.15, 2.25, 2.6], [3, 1.9, 2.3, 2.9], [4.2, 1.1, 1.4, 3.3]], at, (u, i) => u < -.35 ? PALE : u > .8 ? DEEP : GOLD);
    for (const side of [-1, 1]) {
      m.tube([-3.2, side * 1.9, 2], [-1.2, side * 2.6, 1.3], 1.5, 1, GOLD); m.tube([-1.2, side * 2.6, 1], [-3.2, side * 2.9, .5], .7, .5, DEEP); m.tube([-3.2, side * 2.9, .5], [-1.8, side * 3, .45], .5, .5, PALE);
      m.tube([3, side * 1.3, 2.2], [3.9, side * 1.4, .8], 1, .7, GOLD); m.tube([3.9, side * 1.4, .7], [7, side * 1.1, .55], .65, .55, GOLD); m.dot([7.3, side * 1.1, .55], .7, PALE);
    }
    // Chest ruff, collar, then a broad head with soft hanging ears.
    const P = [mix(6.2, 5.6, up), 0, mix(2.5, 7.8, up)], cl = Math.cos(o.look * up), sl = Math.sin(o.look * up), h = (f, s, z) => [P[0] + f * cl - s * sl, f * sl + s * cl, P[2] + z];
    m.tube(at(3.5, 0, 2.4), [mix(4.6, 4.6, up), 0, mix(2, 4, up)], 1.6, 1.4, PALE); m.tube(at(3.2, 0, 3.4), h(-.3, 0, -.2), 1.7, 1.25, GOLD); m.tube(h(-1.25, 0, -.75), h(-.85, 0, -.6), 1.55, 1.5, '2f7f86');
    m.tube(h(-.3, 0, .1), h(.9, 0, .15), 1.55, 1.45, FACE); m.tube(h(1.3, 0, -.4), h(3.4, 0, -.65), 1, .78, PALE); m.dot(h(3.95, 0, -.3), .62, INK);
    for (const side of [-1, 1]) { m.tube(h(-.2, side * 1.35, .8), h(-.35, side * 1.9, -1.5), .65, .85, DEEP); if (up > .5) m.dot(h(1.5, side * .95, .6), .42, INK); else m.tube(h(1.35, side * .95, .3), h(1.9, side * .9, .2), .2, .2, '6b4320') }
  }

  // Sprite sizes, model scale and leg swing (units each way); the swing sets how far one stride carries it.
  const KIND = {
    deer: { paint: deer, G: 1.02, size: [84, 84, 40, 60], swing: 2.7 }, fox: { paint: fox, G: 1.05, size: [72, 56, 38, 38], swing: 1.9 },
    rabbit: { paint: bunny, G: BUNNY.rabbit.G, size: [54, 58, 27, 40], hop: 1 }, hare: { paint: bunny, G: BUNNY.hare.G, size: [60, 66, 30, 46], hop: 1 }, jackrabbit: { paint: bunny, G: BUNNY.jackrabbit.G, size: [60, 72, 30, 52], hop: 1 },
    lizard: { paint: lizard, G: 1, size: [54, 40, 30, 24], swing: 1.1 }, duck: { paint: duck, G: 1.05, size: [48, 44, 24, 28], swing: 1.4 },
    gull: { paint: bird, G: .92, size: [72, 60, 36, 40], swing: 1 }, hawk: { paint: bird, G: 1, size: [92, 72, 46, 48], swing: 1 },
    eagle: { paint: bird, G: .72, size: [92, 72, 46, 48], swing: 1 },
    squirrel: { paint: squirrel, G: .9, size: [44, 48, 22, 32], swing: .8 }, frog: { paint: frog, G: 1.05, size: [46, 46, 23, 30], swing: 1 }, fish: { paint: fish, G: 1, size: [44, 44, 22, 30], swing: 1 },
    retriever: { paint: retriever, G: 1.05, size: [96, 80, 48, 50], swing: 1 }
  };
  const steps = (v, n) => Math.round((v || 0) * n) / n;
  /* o: animal, heading, moving, dist (tiles covered), phase (a running clock), kin (which one of the group),
     plus graze, pose ('lie', 'perch', 'waddle', 'climb'), glide, look, flick, air and pitch where they apply. */
  function draw(c, x, y, o) {
    const K = KIND[o.animal]; if (!K) return;
    const kin = o.kin || 0, small = o.animal === 'deer' && kin === 2 ? .7 : o.animal === 'duck' && kin === 2 ? .62 : 1, G = K.G * small, still = o.moving === false;
    const cycle = o.cycle ?? (K.hop ? (o.dist || 0) / K.hop : (o.dist || 0) * TILE / (4 * K.swing * G)), frame = still ? 0 : Math.floor(((cycle % 1) + 1) % 1 * 8), ph = o.phase || 0;
    // Small idle habits: an ear or tail that flicks now and then, a look around while standing.
    const q = { animal: o.animal, kin, G, frame, moving: !still, pose: o.pose || '', glide: !!o.glide, dip: o.animal === 'retriever' ? steps(o.dip, 4) : steps(o.graze ? .9 + Math.sin(ph * .9) * .1 : 0, 4), flick: o.flick ?? (Math.sin(ph * .55 + kin * 2) > .8 ? 1 : 0), look: steps(o.look ?? (still && !o.graze && !K.hop ? Math.sin(ph * .16 + kin) * .7 : 0), 3), breath: steps(o.breath, 2), air: steps(o.air, 4), pitch: steps(o.pitch, 4) };
    const art = window.FairGolfArt, img = art.sprite(['animal', q.animal, kin, frame, still ? 0 : 1, q.pose, q.glide ? 1 : 0, q.dip, q.flick, q.look, q.breath, q.air, q.pitch].join(), K.size, o.heading || 0, (m, k) => { grow(m, G); K.paint(m, k, q) });
    art.stamp(c, img, x, y, 1);
  }
  // Which way something faces on screen, as the direction it travels in screen pixels.
  const along = h => [(Math.cos(h) - Math.sin(h)) * .707, (Math.cos(h) + Math.sin(h)) * .354];
  // The heading that travels in a given direction on screen.
  const toward = (dx, dy) => { const e = dx / .707, t = dy / .354; return Math.atan2(t - e, t + e) };
  function wake(c, x, y, h, t) {
    const [fx, fy] = along(h); c.fillStyle = 'rgba(232,248,243,.6)';
    for (let i = 0; i < 4; i++) { const d = 5 + i * 2.6 + t * 1.6 % 2.6, w = 1.2 + i * .9; for (const side of [-1, 1]) c.fillRect(Math.round((x - fx * d - fy * side * w * 2) * 2) / 2, Math.round((y - fy * d + fx * side * w * .8) * 2) / 2, 1.5, .5) }
  }
  // One of the wild animals as world.js and chatter.js describe it. heading is already turned with the camera.
  function wild(c, p, item) {
    const x = Math.round(p.x * 2) / 2, y = Math.round(p.y * 2) / 2, kin = +(/-(\d+)$/.exec(item.key || '')?.[1] || 0), h = item.heading || 0;
    if (item.height) {
      const hawk = item.animal === 'hawk', soar = hawk && Math.sin(item.phase * .13) < .55, glide = soar || !hawk && Math.sin(item.phase * .2 + kin * 2) > .72;
      // Its shadow keeps pace on the ground below.
      c.fillStyle = 'rgba(40,56,34,.2)'; c.beginPath(); c.ellipse(x, y, hawk ? 8 : 6, hawk ? 2.6 : 2, 0, 0, Math.PI * 2); c.fill();
      draw(c, x, Math.round((p.y - item.height) * 2) / 2 + 5, { ...item, kin: 0, heading: h, cycle: item.phase * (hawk ? .16 : .22), glide, look: 0, flick: 0 }); return;
    }
    if (item.animal === 'duck') { const t = item.phase / 8; wake(c, x, y, h, t); draw(c, x, y + (Math.sin(item.phase * .6) > 0 ? 0 : .5), { ...item, kin: Math.min(1, kin), heading: h, cycle: t * .5, flick: 0, look: Math.sin(t * .4 + kin) * .6 }); return }
    draw(c, x, y, { ...item, kin, heading: h });
  }
  return Object.freeze({ draw, wild, wake, toward, KINDS: Object.keys(KIND) });
})();
