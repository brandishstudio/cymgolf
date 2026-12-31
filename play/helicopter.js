(window.FairBuild||={})['helicopter.js']='sig9003';
/* The helicopter, built from the FairGolfArt model kit so it can face any way, lean into its flight and hold a
   passenger. Drawing only: venues.js decides when it comes. In the model, forward is f, sideways s and up z. */
window.FairHelicopter = (() => {
  'use strict';
  const SIZE = [184, 148, 92, 108], N = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) };
  const WHITE = 'f2efe4', NAVY = '2f5686', GOLD = 'f0b63c', GLASS = '6fb4cf', SHINE = 'bfe6f2', DARK = '3c454f', METAL = '9aa5ab';
  const HUB = [1, 0, 21.4], TAIL = [-25.4, 1.35, 13.4];
  function model(m, k, o) {
    // Lean the whole machine nose down in forward flight.
    const raw = m.raw.bind(m), cp = Math.cos(o.lean), sp = Math.sin(o.lean); m.raw = ([f, s, z]) => raw([f * cp + (z - 9) * sp, s, 9 + (z - 9) * cp - f * sp]);
    // Fuselage: rings from nose to tail boom. [f, half width, half height, middle]
    const rings = [[14.6, .7, .7, 7.2], [13.4, 2.7, 2.3, 7.7], [11, 4.5, 4.2, 8.9], [7.6, 5.5, 5.7, 10], [3, 5.8, 6, 10.3], [-2.5, 5.6, 5.8, 10.4], [-6.2, 4.3, 4.4, 11.1], [-9.4, 2.4, 2.4, 12.2], [-17, 1.6, 1.6, 12.9], [-25.6, 1, 1, 13.5]];
    const ring = ([f, w, h, z]) => Array.from({ length: N }, (_, i) => { const q = (i + .5) / N * k.tau; return [f, Math.cos(q) * w, z + Math.sin(q) * h] });
    for (let r = 0; r + 1 < rings.length; r++) {
      const p = ring(rings[r]), q = ring(rings[r + 1]);
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, up = Math.sin((i + 1) / N * k.tau), post = (i + 1) % 7 === 3 || (i + 1) % 7 === 4; let c = up < -.35 ? NAVY : up < .01 ? GOLD : WHITE;
        if (r > 6) c = up < -.2 ? NAVY : WHITE;
        // The bubble in front, then a door window and a cabin window with a post between them.
        if (r < 3 && r > 0 && up > -.1) c = up > .8 ? SHINE : GLASS; else if (r === 0) c = NAVY;
        if ((r === 3 || r === 4) && up > .1 && up < .8) c = up > .6 ? SHINE : GLASS;
        m.face([p[j], p[i], q[i], q[j]], c);
      }
    }
    // Door posts, a door line and a handle on each side.
    for (const s of [-1, 1]) {
      for (const f of [7.6, 3, -2.4]) m.tube([f, s * 5.75, 10.2], [f, s * 4, 14.7], .34, .34, WHITE);
      m.tube([3, s * 5.65, 8.6], [3, s * 4.5, 5.8], .22, .22, DARK); m.box([4.3, s * 5.75, 9], 1.1, .4, .4, 0, DARK);
      // Skids with a curled front.
      m.tube([-6, s * 5.4, .5], [9, s * 5.4, .5], .5, .5, DARK); m.tube([9, s * 5.4, .5], [11, s * 5.4, 1.9], .5, .4, DARK);
      for (const f of [-2.8, 6]) m.tube([f, s * 5.4, .6], [f, s * 3.4, 5.2], .42, .42, METAL);
      m.tube([-20.5, s * .8, 13.1], [-21.4, s * 4.6, 13.1], .75, .55, NAVY); m.tube([-20.2, s * 4.6, 13.1], [-22.4, s * 4.6, 13.1], .5, .4, GOLD);
    }
    // Engine housing, exhausts and mast.
    m.jacket([-1.4, 0, 15], [6, 3.1], 0, [-1.6, 0, 18.3], [4.4, 2.1], 0, WHITE); m.jacket([-1.6, 0, 18.2], [4.4, 2.1], 0, [-1.6, 0, 18.7], [3.2, 1.4], 0, NAVY);
    for (const s of [-1, 1]) { m.box([1.6, s * 2.75, 15.8], 2.4, .5, 1.3, 0, DARK); m.tube([-6, s * 1.1, 16.4], [-7.8, s * 1.4, 16.9], .7, .7, METAL) }
    m.tube([HUB[0], 0, 18], HUB, .55, .5, METAL); m.jacket([HUB[0], 0, 20.8], [1.5, 1.5], 0, [HUB[0], 0, 21.5], [1, 1], 0, DARK);
    // Tail fin, swept back.
    m.solid([[-22.2, -.4, 13.5], [-22.2, .4, 13.5], [-26, .4, 13.5], [-26, -.4, 13.5]], [[-25.6, -.3, 20.6], [-25.6, .3, 20.6], [-27.8, .3, 20.6], [-27.8, -.3, 20.6]], NAVY);
    m.solid([[-24, -.3, 13.2], [-24, .3, 13.2], [-26, .3, 13.2], [-26, -.3, 13.2]].reverse().map(p => p), [[-25.4, -.2, 9.8], [-25.4, .2, 9.8], [-26.6, .2, 9.8], [-26.6, -.2, 9.8]].reverse(), NAVY);
    m.box([-26.7, 0, 19], 2.4, 1, 1, 0, GOLD); m.dot(TAIL, .5, METAL);
    if (o.tail != null) for (const n of [0, 1]) { const a = o.tail + n * Math.PI / 2, c = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1; m.tube([TAIL[0] - c, TAIL[1] + .5, TAIL[2] - z], [TAIL[0] + c, TAIL[1] + .5, TAIL[2] + z], .26, .26, DARK) }
    m.dot([11.4, 0, 5], .6, o.blink ? 'fff6c2' : METAL); m.dot([-27.9, 0, 20.4], .5, o.blink ? 'ff7a5a' : GOLD);
  }
  // The model's own axes, for the parts drawn over the sprite.
  const spot = ([f, s, z], a, lean) => { const F = f * Math.cos(lean) + (z - 9) * Math.sin(lean), Z = 9 + (z - 9) * Math.cos(lean) - f * Math.sin(lean), r = (Math.cos(a) - Math.sin(a)) * Math.SQRT1_2, t = (Math.cos(a) + Math.sin(a)) * Math.SQRT1_2; return [r * F - t * s, (t * F + r * s) * .5 - Z] };
  /* o: heading, lean (radians), spin (blade angle), speed 0 to 1 (0 parked with the blades still), blink */
  function draw(c, x, y, o) {
    const bearing = Math.round((o.heading || 0) * 32 / (Math.PI * 2)) * Math.PI * 2 / 32, lean = Math.round((o.lean || 0) * 20) / 20, speed = o.speed ?? 1, art = window.FairGolfArt, tail = speed > .5 ? Math.floor((o.spin * 2.3 % 1 + 1) % 1 * 3) * .55 : .4;
    art.stamp(c, art.sprite(['heli', lean, tail.toFixed(2), o.blink ? 1 : 0].join(), SIZE, bearing, (m, k) => model(m, k, { lean, tail, blink: o.blink })), x, y);
    const [hx, hy] = spot(HUB, bearing, lean), R = 27, tilt = (Math.cos(bearing) - Math.sin(bearing)) * Math.SQRT1_2 * lean * .8, X = x + hx, Y = y + hy;
    const half = (v) => Math.round(v * 2) / 2;
    c.save(); c.translate(half(X), half(Y));
    if (speed > .35) { c.globalAlpha = .2 * speed; for (const [q, color] of [[1, '#eaf2f3'], [.72, '#ffffff'], [.4, '#dbe6e8']]) { c.fillStyle = color; c.beginPath(); c.ellipse(0, 0, R * q, R * q * .5, tilt, 0, Math.PI * 2); c.fill() } }
    // Four blades, each a run of half pixels with a gold tip.
    for (let i = 0; i < 4; i++) {
      const a = o.spin * Math.PI * 2 + i * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a) * .5 + Math.cos(a) * tilt; c.globalAlpha = speed > .35 ? .55 : 1;
      for (let r = 1; r < R; r += .5) { c.fillStyle = r > R - 3 ? '#f0b63c' : '#414c56'; const sag = speed > .35 ? 0 : (r / R) ** 2 * 1.4; c.fillRect(half(dx * r), half(dy * r + sag), 1.5, 1) }
    }
    c.globalAlpha = 1; c.fillStyle = '#59646b'; c.fillRect(-1, -1, 2.5, 1.5); c.restore();
  }
  // Rings of dust and flattened grass on the ground under a low helicopter.
  function wash(c, x, y, clock, near) {
    if (near <= 0) return; c.save(); c.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const q = (clock / 620 + i / 3) % 1, r = 16 + q * 30; c.strokeStyle = 'rgba(245,240,215,' + (.55 * (1 - q) * near).toFixed(3) + ')'; for (let n = 0; n < 9; n++) { const a = n / 9 * Math.PI * 2 + i * .5; c.beginPath(); c.ellipse(x, y, r, r * .5, 0, a, a + .38); c.stroke() } }
    c.restore();
  }
  // Where it is on its way in or out. heli comes from venues.js. Offsets are in tiles from the pad, headings in course directions.
  const FROM = Math.atan2(-.5, .9), AWAY = Math.atan2(.35, -.95), REST = FROM + Math.PI;
  function flight(h) {
    const l = h.lift, turn = Math.atan2(Math.sin(AWAY - REST), Math.cos(AWAY - REST)), go = clamp((l - .04) / .96, 0, 1), far = go * go * 15 + go * 2, dir = h.leaving ? AWAY : FROM, moving = l > .02 ? 1 : 0;
    // Coming in it flares, nose up, just before it touches down.
    return { dx: Math.cos(dir) * far * moving, dy: Math.sin(dir) * far * moving, height: l * 135, heading: h.leaving ? REST + turn * ease(l / .12) : REST, lean: !l ? 0 : h.leaving ? .3 * ease((l - .06) / .3) : l < .22 ? -.1 * ease(l / .08) : .2 * ease((l - .22) / .3) };
  }
  return Object.freeze({ draw, wash, flight });
})();
