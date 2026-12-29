(window.FairBuild||={})['clubscene.js']='sig113';
/* Animated clubhouse cutaway for the Clubhouse screen. It uses the course's own projection (tiles 22 x 11)
   and draws golfers with the same sprites and scale as the course, so it reads like the roof was lifted off. */
(() => {
  'use strict';
  const HW = 11, HH = 5.5;                 // same tile half sizes as view.js
  const W = 9, H = 6, WALL = 40, T = .3;   // room size in tiles, wall height and thickness
  const VX = -92, VY = -86, VW = 214, VH = 196; // area shown, in room units
  // The room is drawn smaller than course tiles so it fits the frame; course objects (golfers, carts, trees, flags)
  // are drawn at 1 / ZK so they come out exactly the size and pixel scale they have on the course.
  const ZK = .64, K = 1 / ZK;
  const P = (x, y, z = 0) => ({ x: (x - y) * HW, y: (x + y) * HH - z });
  const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) };

  function poly(c, pts, fill) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
    c.fillStyle = fill; c.fill();
  }
  // Box from (x0,y0) to (x1,y1), z0 to z0+h: top plus the two faces toward the viewer.
  function box(c, x0, y0, x1, y1, h, top, left, right, z0 = 0) {
    poly(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], left);
    poly(c, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], right);
    poly(c, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], top);
  }
  // Flat rectangles on a plane: y = const (runs along x) or x = const (runs along y).
  const onY = (c, y, x0, x1, z0, z1, f) => poly(c, [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], f);
  const onX = (c, x, y0, y1, z0, z1, f) => poly(c, [P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], f);
  const line = (c, a, b, col, w = .5) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke() };
  const glow = (c, p, r, a, col) => { c.save(); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(p.x, p.y, r, r * .6, 0, 0, 7); c.fill(); c.restore() };

  const SPOTS = [
    { x: 1.2, y: 1.5, face: Math.PI }, { x: 1.25, y: 2.75, face: Math.PI },
    { x: 4.7, y: 2.75, face: -Math.PI / 2 }, { x: 5.7, y: 2.8, face: -Math.PI / 2 },
    { x: 5.0, y: 3.55, face: Math.PI / 2 }, { x: 7.5, y: 4.6, face: Math.PI },
    { x: 8.0, y: 1.45, face: -Math.PI / 2 }, { x: 1.2, y: 4.95, face: Math.PI },
    { x: 2.2, y: 5.55, face: Math.PI / 2 }
  ];
  const ATM_SPOT = { x: 6.95, y: 1.3, face: -Math.PI / 2 };
  const GRILL_SPOT = { x: 2.75, y: 1.55, face: -Math.PI / 2 };
  const zone = p => p.y >= 3.7;
  function route(g, s) {
    const to = { x: s.x + (Math.random() - .5) * .25, y: s.y + (Math.random() - .5) * .25 };
    g.path = zone(g) === zone(to) ? [to] : [to.x < 5 ? { x: 2.3, y: 3.4 } : { x: 7.7, y: 3.3 }, to];
  }
  function makeGuests(n) {
    return Array.from({ length: n }, (_, i) => {
      const s = SPOTS[(i * 4) % SPOTS.length];
      return { x: s.x, y: s.y, path: [], wait: 600 + i * 1100, heading: s.face, dist: 0, variant: [0, 1, 5, 7, 4][i % 5], spot: s };
    });
  }
  function step(guests, dt, atm, grill) {
    for (const g of guests) {
      const t = g.path[0];
      if (t) {
        const dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy), v = Math.min(d, dt * .0011);
        if (d > .03) { g.x += dx / d * v; g.y += dy / d * v; g.dist += v; g.heading = Math.atan2(dy, dx); g.moving = true; continue }
        g.path.shift(); if (g.path.length) continue;
        g.moving = false; g.heading = g.spot.face; g.wait = 2000 + Math.random() * 4500;
      } else if ((g.wait -= dt) <= 0) {
        const taken = new Set(guests.map(o => o.spot)), all = SPOTS.concat(atm ? [ATM_SPOT] : [], grill ? [GRILL_SPOT] : []);
        const open = all.filter(s => !taken.has(s));
        if (open.length) { g.spot = open[Math.floor(Math.random() * open.length)]; route(g, g.spot) } else g.wait = 1500;
      }
    }
  }
  // One golfer outside walks between the steps and the parked cart.
  const OUT = [{ x: 2.3, y: 7.1 }, { x: 4.2, y: 8.9 }, { x: 6.2, y: 9.9 }];
  function stepOut(o, dt) {
    if (o.wait > 0) { o.wait -= dt; return }
    const t = OUT[o.i], dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy), v = Math.min(d, dt * .0009);
    if (d > .03) { o.x += dx / d * v; o.y += dy / d * v; o.dist += v; o.heading = Math.atan2(dy, dx); o.moving = true; return }
    o.moving = false;
    if (o.i === 0 || o.i === OUT.length - 1) { o.dir = o.i === 0 ? 1 : -1; o.wait = 2500 + Math.random() * 3000 }
    o.i += o.dir;
  }

  const golfer = (c, A, g, variant) => { const p = P(g.x, g.y); A.draw(c, 'golfer', p.x, p.y, K, variant, g.moving ? { action: 'walk', heading: g.heading, phase: g.dist * 1.5 } : { action: 'rest', heading: g.heading, phase: 0 }) };
  function shrub(c, x, y, z, r) { const p = P(x, y, z); c.fillStyle = '#3f7a3a'; c.fillRect(p.x - r, p.y - r * 1.6, r * 2, r * 1.6); c.fillStyle = '#5c9a48'; c.fillRect(p.x - r + 1, p.y - r * 1.6 - 1, r * 1.4, r); c.fillStyle = '#7bb35a'; c.fillRect(p.x - r + 2, p.y - r * 1.6 - 1, r * .6, r * .5) }
  function pot(c, x, y, r = 3) { const p = P(x, y); c.fillStyle = '#b86a44'; c.fillRect(p.x - r, p.y - 5, r * 2, 5); c.fillStyle = '#9c5434'; c.fillRect(p.x - r, p.y - 1, r * 2, 1); c.fillStyle = '#cf7d54'; c.fillRect(p.x - r - .5, p.y - 6, r * 2 + 1, 1.5); shrub(c, x, y, 6, r + .5) }

  function scene(c, t, guests, out, o) {
    const A = window.FairArt;
    // Lawn with a little dither.
    c.fillStyle = '#8fbf63'; c.fillRect(VX - 40, VY - 40, VW + 80, VH + 80);
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? '#86b75a' : '#9ccb6e'; c.fillRect(Math.floor(VX - 30 + hash(i, 1) * (VW + 60)), Math.floor(VY - 30 + hash(i, 2) * (VH + 60)), 2 + (i % 3), 1) }
    // Path from the steps down to the cart, and a putting green.
    const pw = .75;
    poly(c, [P(2.2 - pw, H + .6), P(2.2 + pw, H + .6), P(4.6 + pw, 8.6), P(7.4 + pw, 9.6), P(8.2, 12), P(5.6, 12), P(4.0 - pw, 9.3)], '#dcc99f');
    for (let i = 0; i < 40; i++) { const p = P(2.4 + hash(i, 3) * 5, 7 + hash(i, 4) * 3.6); c.fillStyle = '#cbb68a'; c.fillRect(Math.floor(p.x), Math.floor(p.y), 2, 1) }
    const gc = P(12.4, 6.4); c.fillStyle = '#7fb153'; c.beginPath(); c.ellipse(gc.x, gc.y, 44, 22, 0, 0, 7); c.fill();
    c.fillStyle = '#b7dc7a'; c.beginPath(); c.ellipse(gc.x, gc.y, 40, 19, 0, 0, 7); c.fill();
    // Trees behind the clubhouse.
    if (A) [[-2.2, -2.4, 0], [1.6, -3.0, 3], [4.6, -2.6, 1], [8.8, -2.4, 2], [11.3, -.6, 4], [-3, 1.8, 5], [-3.3, 5.0, 6], [12.6, 2.6, 7]].forEach(([x, y, v]) => { const p = P(x, y); A.draw(c, o.plant, p.x, p.y, K, v) });
    // Flag pole behind the right wall (the wall hides its foot).
    const pole = P(4.6, -1.3); c.fillStyle = '#efe9da'; c.fillRect(pole.x - .5, pole.y - WALL - 40, 1.5, WALL + 40);
    const wave = Math.sin(t / 260) * 1.5, ft = pole.y - WALL - 40;
    poly(c, [{ x: pole.x + 1, y: ft }, { x: pole.x + 16, y: ft + 3 + wave }, { x: pole.x + 15, y: ft + 7 + wave }, { x: pole.x + 1, y: ft + 9 }], '#d9533a');
    c.fillStyle = '#b8402c'; c.fillRect(pole.x + 1, ft + 6, 14, 1.5);

    // Raised deck: stone foundation, slate rim, then the wood floor.
    const DX = W + .65, DY = H + .65;
    box(c, -T, -T, DX, DY, 9, '#4f6a66', '#e0d0ac', '#d0bf98', -9);
    c.fillStyle = '#bfae86';
    for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
      const k = (i + (r % 2) * .5) / 26; const a = P(-T + k * (DX + T), DY, -2 - r * 3); c.fillRect(Math.floor(a.x), Math.floor(a.y), 1, 1);
      const b = P(DX, -T + k * (DY + T), -2 - r * 3); c.fillRect(Math.floor(b.x), Math.floor(b.y), 1, 1);
    }
    poly(c, [P(0, 0), P(W, 0), P(W, H), P(0, H)], '#b8743f');
    for (let y = 0; y < H; y += .5) { poly(c, [P(0, y), P(W, y), P(W, y + .5), P(0, y + .5)], (y * 2) % 2 ? '#b8743f' : '#ae6b39'); line(c, P(0, y), P(W, y), '#93552d', .4) }
    for (let y = 0; y < H; y += .5) for (let x = (y * 2) % 3 * .9; x < W; x += 2.7) line(c, P(x, y), P(x, y + .5), '#93552d', .4);
    // Rug.
    poly(c, [P(2.8, 3.85), P(7.2, 3.85), P(7.2, 5.6), P(2.8, 5.6)], '#2f5a86');
    poly(c, [P(3.0, 4.0), P(7.0, 4.0), P(7.0, 5.45), P(3.0, 5.45)], '#3f6f9e');
    poly(c, [P(3.25, 4.2), P(6.75, 4.2), P(6.75, 5.25), P(3.25, 5.25)], '#4a7cab');
    for (let i = 0; i < 6; i++) { const p = P(3.6 + i * .6, 4.1); c.fillStyle = '#6f9cc6'; c.fillRect(p.x - 1, p.y - .5, 2, 1) }

    // Back walls: inner faces, wainscot, then the decor.
    poly(c, [P(0, 0), P(W, 0), P(W, 0, WALL), P(0, 0, WALL)], '#f7dfb8');
    poly(c, [P(0, 0), P(0, H), P(0, H, WALL), P(0, 0, WALL)], '#eed0a3');
    onY(c, .01, 0, W, 0, 3, '#d9b98a'); onX(c, .01, 0, H, 0, 3, '#cfae80');
    // wall ends at the front corners
    poly(c, [P(W, -T), P(W, 0), P(W, 0, WALL), P(W, -T, WALL)], '#e3c493');
    poly(c, [P(-T, H), P(0, H), P(0, H, WALL), P(-T, H, WALL)], '#e8c99a');
    // windows with sky and hills
    const win = (pl, a, b) => {
      const f = pl === 'y' ? (a1, b1, z0, z1, col) => onY(c, .02, a1, b1, z0, z1, col) : (a1, b1, z0, z1, col) => onX(c, .02, a1, b1, z0, z1, col);
      f(a, b, 14, 31, '#8a5a36'); f(a + .1, b - .1, 15.5, 29.5, '#9fd8ee'); f(a + .1, b - .1, 15.5, 19.5, '#7fbf6a'); f(a + .1, (a + b) / 2, 23, 29.5, '#bfe8f6');
      f((a + b) / 2 - .03, (a + b) / 2 + .03, 15.5, 29.5, '#8a5a36');
    };
    win('y', 1.1, 2.4); win('x', 4.0, 5.3); win('y', 6.6, 7.3);
    // framed course map, which gives up its spot once there are plaques from the signature courses to hang
    if (!o.plaque && !o.plaque2 && !o.plaque3 && !o.plaque4) {
      onY(c, .02, 3.6, 5.6, 16, 31, '#8a5a36'); onY(c, .02, 3.72, 5.48, 17.3, 29.7, '#f3e6c4');
      poly(c, [P(3.9, .02, 20), P(4.6, .02, 25), P(5.2, .02, 22), P(5.3, .02, 27), P(4.5, .02, 28.5), P(3.9, .02, 24)], '#6fb05a');
      onY(c, .02, 4.4, 4.8, 19, 21.5, '#5aa8c8');
    }
    // wall lamps
    [[P(3.1, .03, 32), 1], [P(6.0, .03, 32), 2], [P(.03, 3.6, 32), 3]].forEach(([p, k]) => {
      glow(c, { x: p.x, y: p.y + 2 }, 11, .2 + .05 * Math.sin(t / 420 + k), '#ffe3a0');
      c.fillStyle = '#5a3a22'; c.fillRect(p.x - .5, p.y - 2, 1, 2); c.fillStyle = '#f2a33a'; c.fillRect(p.x - 2.5, p.y, 5, 4); c.fillStyle = '#ffd27a'; c.fillRect(p.x - 1.5, p.y + 1, 2, 2);
    });
    // fireplace on the right wall
    box(c, 7.5, 0, 8.8, .55, 31, '#b9b5ab', '#a9a59c', '#9a968c');
    box(c, 7.4, 0, 8.9, .65, 2.5, '#8d8980', '#7e7a72', '#86827a', 18);
    onY(c, .56, 7.8, 8.5, 2, 14, '#2a2420'); onY(c, .565, 7.75, 8.55, 0, 2, '#6e6a62');
    const fl = 1 + Math.sin(t / 90) * .25 + Math.sin(t / 37) * .15, fb = P(8.15, .56, 2.5);
    c.fillStyle = '#e8722e'; c.fillRect(fb.x - 5, fb.y - 7 * fl, 10, 7 * fl);
    c.fillStyle = '#f5c86f'; c.fillRect(fb.x - 3, fb.y - 5 * fl, 6, 5 * fl);
    c.fillStyle = '#fff3cc'; c.fillRect(fb.x - 1, fb.y - 3 * fl, 2, 3 * fl);
    glow(c, P(8.15, 1.4), 30, .12 + .04 * Math.sin(t / 70), '#f5a04a');
    // Framed insurance certificate over the mantel once the club is insured.
    if (o.policy) {
      onY(c, .57, 7.72, 8.58, 19.5, 29, '#8a5a36'); onY(c, .575, 7.8, 8.5, 20.5, 28, '#fbf3dc');
      onY(c, .58, 7.9, 8.4, 26, 27, '#2f5a86');
      [24.2, 22.9].forEach(z => onY(c, .58, 7.9, 8.4, z, z + .55, '#b9ae96'));
      const seal = P(8.3, .58, 21.6); c.fillStyle = '#e2b44a'; c.fillRect(seal.x - 1.2, seal.y - 1.2, 2.4, 2.4); c.fillStyle = '#c0392b'; c.fillRect(seal.x - .4, seal.y + 1, .8, 1.6);
    }
    // The plaque from Mourneview Links, once it's been won (signature.js).
    if (o.plaque) {
      onY(c, .03, 4.7, 5.8, 14.5, 27, '#7a4c2b'); onY(c, .035, 4.78, 5.72, 15.5, 26, '#f4ecd2'); onY(c, .04, 4.85, 5.65, 19, 25, '#a8cbd6');
      const m = z => P(4.85, .045, z), pk = (x, z) => P(x - .35, .045, z); poly(c, [m(20.6), pk(5.42, 23.8), pk(5.6, 21.8), pk(5.75, 23), pk(6, 20.6)], '#6d7f96');
      onY(c, .05, 4.85, 5.65, 19.6, 20.8, '#7fa65f'); onY(c, .05, 4.85, 5.65, 19, 19.7, '#4f93a6'); onY(c, .05, 5.0, 5.5, 16.8, 17.5, '#8a6844');
    }
    // And the one from Abandon Dunes beside it.
    if (o.plaque2) {
      onY(c, .03, 3.5, 4.6, 14.5, 27, '#4c4238'); onY(c, .035, 3.58, 4.52, 15.5, 26, '#f4ecd2'); onY(c, .04, 3.65, 4.45, 19, 25, '#f3c98a');
      onY(c, .045, 3.65, 4.45, 19, 21.4, '#3f7f97'); onY(c, .05, 4.15, 4.27, 21.4, 23, '#fff3c4'); poly(c, [P(3.65, .05, 19), P(3.65, .05, 22.8), P(3.93, .05, 22.6), P(4.03, .05, 19)], '#7fa65f'); onY(c, .05, 3.8, 4.3, 16.8, 17.5, '#7d6a55');
    }
    // Black Mutt Ranch's hangs left of the other two.
    if (o.plaque3) {
      onY(c, .03, 2.52, 3.42, 14.5, 26, '#5a3a22'); onY(c, .035, 2.59, 3.35, 15.4, 25.1, '#f4ecd2'); onY(c, .04, 2.65, 3.29, 18.6, 24.4, '#a9d3df');
      const v = (x, z) => P(x, .045, z); poly(c, [v(2.72, 19.8), v(2.97, 23.8), v(3.24, 19.8)], '#6f7f95'); poly(c, [v(2.87, 22.3), v(2.97, 23.8), v(3.08, 22.3)], '#fbfbf6');
      onY(c, .05, 2.65, 3.29, 18.6, 19.9, '#4f8a55'); onY(c, .05, 2.75, 3.2, 16.4, 17.1, '#8f6238');
    }
    // Moraga Country Club's goes on the end of the row.
    if (o.plaque4) {
      onY(c, .03, 5.9, 6.8, 14.5, 26, '#2f4a33'); onY(c, .035, 5.97, 6.73, 15.4, 25.1, '#f4f2ea'); onY(c, .04, 6.03, 6.67, 18.6, 24.4, '#b7d8e4');
      const v = (x, z) => P(x, .045, z); poly(c, [v(6.03, 18.6), v(6.03, 20), v(6.25, 20.9), v(6.45, 20.4), v(6.67, 20.8), v(6.67, 18.6)], '#d0ac50');
      onY(c, .05, 6.32, 6.38, 20, 21.8, '#5a3a22'); onY(c, .055, 6.17, 6.53, 21.4, 23, '#3d6b3a'); onY(c, .055, 6.24, 6.46, 22.6, 23.7, '#4a7d43'); onY(c, .05, 6.13, 6.57, 16.4, 17.1, '#4a6b4a');
    }
    // Roof trim along the top of both walls.
    const RZ = WALL, RH = 5;
    poly(c, [P(-T, 0, RZ), P(W, 0, RZ), P(W, 0, RZ + RH), P(-T, 0, RZ + RH)], '#c9573c');
    poly(c, [P(0, -T, RZ), P(0, H, RZ), P(0, H, RZ + RH), P(0, -T, RZ + RH)], '#bb4c34');
    poly(c, [P(-T - .5, -T - .5, RZ + RH), P(W + .2, -T - .5, RZ + RH), P(W + .2, 0, RZ + RH), P(0, 0, RZ + RH), P(0, H + .2, RZ + RH), P(-T - .5, H + .2, RZ + RH)], '#d86a4c');
    poly(c, [P(W, -T - .5, RZ), P(W + .2, -T - .5, RZ + RH), P(W + .2, 0, RZ + RH), P(W, 0, RZ)], '#a94330');
    poly(c, [P(-T - .5, H + .2, RZ + RH), P(0, H + .2, RZ + RH), P(0, H, RZ), P(-T - .5, H, RZ)], '#b24732');
    line(c, P(0, 0, RZ + RH), P(W + .2, 0, RZ + RH), '#a94330', .6); line(c, P(0, 0, RZ + RH), P(0, H + .2, RZ + RH), '#a94330', .6);
    // chimney and smoke
    box(c, 7.75, -1.0, 8.55, -.25, 18, '#c9c4b8', '#b3aea2', '#bdb8ac', RZ + RH);
    box(c, 7.65, -1.1, 8.65, -.15, 2, '#8d8980', '#7e7a72', '#86827a', RZ + RH + 18);
    for (let i = 0; i < 4; i++) {
      const k = (t / 2800 + i / 4) % 1, p = P(8.15 - k * .5, -.6 - k * .7, RZ + RH + 24 + k * 34), r = 2 + k * 4;
      c.save(); c.globalAlpha = .7 * (1 - k); c.fillStyle = '#eef0ea'; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); c.fillStyle = '#d9ddd6'; c.fillRect(p.x - r, p.y + r * .4, r * 2, r * .6); c.restore();
    }

    // Furniture and people, sorted back to front.
    const items = [];
    const add = (d, draw) => items.push({ d, draw });
    // pro shop shelf against the left wall: caps on top, folded shirts below
    if (!o.shop) add(.3 + 2.1, () => {
      onX(c, .02, 1.1, 3.0, 14, 30, '#8a5a36'); onX(c, .02, 1.2, 2.9, 15.2, 28.8, '#c99a5e');
      [[1.35, 1.8, 20, 27, '#f4f1e6'], [1.95, 2.45, 22, 28, '#f2c24a'], [2.55, 2.8, 17, 25, '#bfe0f0'], [1.5, 2.1, 16, 19.5, '#f4c9c0']].forEach(([y0, y1, z0, z1, f]) => onX(c, .03, y0, y1, z0, z1, f));
      box(c, 0, 1.0, .5, 3.1, 6, '#8a5a36', '#6e4426', '#5f3a20'); box(c, 0, 1.0, .15, 3.1, 12, '#8a5a36', '#6e4426', '#5f3a20');
    });
    if (o.shop) add(.3 + 2.1, () => {
      box(c, 0, .8, .65, 3.4, 33, '#7e5030', '#6e4426', '#5f3a20');
      for (let r = 0; r < 4; r++) onX(c, .66, .85, 3.35, 1 + r * 8, 2 + r * 8, '#7e5030');
      for (let i = 1; i < 4; i++) onX(c, .66, .8 + i * .65 - .04, .8 + i * .65 + .04, 0, 33, '#7e5030');
      const caps = ['#f4f1e6', '#2c4a78', '#f2c24a', '#f4f1e6'], shirts = [['#d0453a', '#3d77c4', '#d0453a', '#3d77c4'], ['#3d77c4', '#3e8a4a', '#d0453a', '#f2c24a']];
      for (let i = 0; i < 4; i++) {
        const y0 = .9 + i * .65, ym = y0 + .23;
        onX(c, .67, ym - .17, ym + .17, 26, 29, caps[i]); onX(c, .67, ym - .1, ym + .1, 29, 30.5, caps[i]); onX(c, .67, ym + .12, ym + .24, 26, 26.8, caps[i]);
        onX(c, .67, y0 + .06, y0 + .5, 18, 23, shirts[0][i]); onX(c, .67, y0 + .06, y0 + .5, 20.5, 21, '#00000022');
        onX(c, .67, y0 + .06, y0 + .5, 10, 15, shirts[1][i]); onX(c, .67, y0 + .1, y0 + .46, 2.5, 7, ['#c8b27a', '#8a6a48', '#2c4a78', '#c8b27a'][i]);
      }
    });
    // golf bags by the shop
    add(.4 + 4.6, () => [[.25, 4.3, '#3e8a4a', '#2f6e3a'], [.3, 4.85, '#2c4a78', '#203a60']].forEach(([x, y, a, b]) => {
      box(c, x, y, x + .38, y + .4, 15, a, a, b); box(c, x - .02, y - .02, x + .4, y + .42, 2, '#5a3a22', '#4a2e1a', '#3e2614', 2);
      const p = P(x + .19, y + .2, 15); c.fillStyle = '#c8ccd0';
      [[-2.5, 5], [-.5, 7], [1.5, 6], [3, 4]].forEach(([dx, h]) => { c.fillRect(p.x + dx, p.y - h, .8, h); c.fillRect(p.x + dx - .5, p.y - h - 1.5, 2, 1.5) });
    }));
    // the club ATM between the desk and the fireplace, once the club has installed one
    if (o.atm && A) add(6.95 + .4, () => { const p = P(6.95, .4); A.draw(c, 'atm', p.x, p.y, K * .5, 0); glow(c, { x: p.x, y: p.y - 18 }, 6, .25 + .1 * Math.sin(t / 300), '#bff0c8') });
    // the clubhouse grill, once the club has opened it: a counter with a flat-top under the back window,
    // a cook in whites and a chef's hat, a chalk menu, sizzle smoke, and plates on the lounge table
    if (o.grill) {
      add(2.0 + .25, () => {
        onY(c, .02, 2.55, 3.45, 15, 29, '#6e4426'); onY(c, .025, 2.63, 3.37, 16, 28, '#2f3a33');
        [[19.5, .55], [22, .7], [24.5, .45], [26.5, .6]].forEach(([z, w]) => onY(c, .03, 2.72, 2.72 + w, z, z + .8, '#e9e4cf'));
        onY(c, .03, 2.7, 3.0, 17, 17.7, '#f2c24a');
        if (A) { const p = P(1.85, .3); A.draw(c, 'caddie', p.x, p.y, K, 6, { action: 'rest', heading: Math.PI / 2, phase: 0 });
          const h = { x: p.x, y: p.y - 21 * K * .64 }; c.fillStyle = '#ffffff'; c.fillRect(h.x - 3, h.y - 5, 6, 5); c.fillRect(h.x - 4, h.y - 8, 8, 4); c.fillStyle = '#dcdcd2'; c.fillRect(h.x - 3, h.y - 1, 6, 1) }
      });
      add(2.2 + .9, () => {
        box(c, .95, .62, 3.4, 1.12, 11, '#7a4a2a', '#6b3f22', '#5a341c');
        box(c, .9, .58, 3.45, 1.16, 1.5, '#a86b40', '#7a4a2a', '#6b3f22', 11);
        box(c, 1.25, .66, 2.35, 1.02, .8, '#2a2a2a', '#3a3a3a', '#333', 12.5);
        const sz = Math.sin(t / 110) * .5;
        [[1.5, .8], [1.85, .86], [2.12, .78]].forEach(([x, y], i) => { const q = P(x, y, 13.4); c.fillStyle = '#7a3e22'; c.fillRect(q.x - 2, q.y - 1, 4, 2); c.fillStyle = (Math.floor(t / 400) + i) % 3 ? '#a8582e' : '#f2c24a'; c.fillRect(q.x - 1, q.y - 1.5 + sz * .2, 2, .8) });
        glow(c, P(1.8, .84, 13.5), 9, .18 + .06 * Math.sin(t / 80), '#ff9a4a');
        for (let i = 0; i < 4; i++) { const k = (t / 1700 + i / 4) % 1, q = P(1.5 + i * .22 + Math.sin(t / 600 + i) * .08, .8, 14 + k * 20), r = 1.2 + k * 2.4;
          c.save(); c.globalAlpha = .55 * (1 - k); c.fillStyle = '#f2f2ea'; c.fillRect(q.x - r, q.y - r, r * 2, r * 2); c.restore() }
        const b = P(2.9, .85, 12.5); c.fillStyle = '#f4f1e6'; c.fillRect(b.x - 3, b.y - 1, 6, 2); c.fillStyle = '#c98a3e'; c.fillRect(b.x - 2, b.y - 3, 4, 2); c.fillStyle = '#6e8e3a'; c.fillRect(b.x - 2.5, b.y - 1.2, 5, .7);
      });
    }
    // front desk with a monitor and a plant
    add(5.25 + 1.9, () => {
      box(c, 4.2, 1.6, 6.3, 2.2, 12, '#6b3f22', '#5a341c', '#4c2c17');
      box(c, 4.12, 1.55, 6.38, 2.28, 1.5, '#8a5634', '#6b3f22', '#5a341c', 12);
      onY(c, 2.21, 4.35, 6.15, 3, 9, '#61391f');
      box(c, 5.4, 1.7, 5.95, 1.8, 7, '#2b2b2b', '#3a3a3a', '#333', 13.5); box(c, 5.6, 1.75, 5.75, 1.9, 1, '#3a3a3a', '#2b2b2b', '#333', 13.5);
      const f = P(4.5, 1.9, 13.5); c.fillStyle = '#e8e2d0'; c.fillRect(f.x - 1.5, f.y - 3, 3, 3); shrub(c, 4.5, 1.9, 16.5, 2.2);
    });
    // armchairs, coffee table and two mugs
    const chair = (x0, y0, backX) => () => {
      box(c, x0, y0, x0 + .8, y0 + .8, 5, '#c94a3c', '#b4362c', '#9a2c24');
      box(c, backX, y0, backX + .2, y0 + .8, 12, '#d35a4a', '#b4362c', '#9a2c24');
      box(c, x0, y0, x0 + .8, y0 + .16, 8, '#d35a4a', '#b4362c', '#9a2c24'); box(c, x0, y0 + .64, x0 + .8, y0 + .8, 8, '#d35a4a', '#b4362c', '#9a2c24');
    };
    add(3.4 + 4.7, chair(3.0, 4.3, 3.0));
    add(6.4 + 4.7, chair(6.0, 4.3, 6.6));
    add(4.85 + 4.65, () => {
      box(c, 4.35, 4.35, 5.35, 4.95, 5, '#8a5a36', '#6e4426', '#5f3a20');
      if (o.grill) [[4.6, 4.75], [5.1, 4.55]].forEach(([x, y]) => { const p = P(x, y, 5); c.fillStyle = '#f4f1e6'; c.fillRect(p.x - 2.5, p.y - 1, 5, 1.6); c.fillStyle = '#c98a3e'; c.fillRect(p.x - 1.5, p.y - 2.6, 3, 1.8); c.fillStyle = '#f2c24a'; c.fillRect(p.x + 1, p.y - 2, 1.2, 1.2) });
      else [[4.65, 4.6], [5.05, 4.7]].forEach(([x, y]) => { const p = P(x, y, 5); c.fillStyle = '#f4f1e6'; c.fillRect(p.x - 1.5, p.y - 3, 3, 3); c.fillStyle = '#d9d4c4'; c.fillRect(p.x + 1.5, p.y - 2.5, 1, 1.5); c.fillStyle = '#7a4a2a'; c.fillRect(p.x - 1, p.y - 3, 2, .8) });
    });
    // potted plant by the fireplace
    add(8.6 + 1.3, () => pot(c, 8.6, 1.3, 2.6));
    // staff behind the desk, in the yellow club shirt
    if (A) add(5.0 + 1.05, () => golfer(c, A, { x: 5.0, y: 1.05, heading: Math.PI / 2 }, 3));
    if (A) for (const g of guests) add(g.x + g.y, () => golfer(c, A, g, g.variant));
    items.sort((a, b) => a.d - b.d).forEach(it => it.draw());

    // Railings along the two front edges, with a gap for the steps.
    const RX = W + .45, RY = H + .45, rail = '#f4ecd8', railL = '#e2d6bb', railR = '#d6c9ab';
    const postsY = (x0, x1) => { for (let x = x0; x <= x1 + .001; x += .45) box(c, x - .06, RY - .06, x + .06, RY + .06, 9, rail, railL, railR) };
    const postsX = (y0, y1) => { for (let y = y0; y <= y1 + .001; y += .45) box(c, RX - .06, y - .06, RX + .06, y + .06, 9, rail, railL, railR) };
    postsX(0, RY); box(c, RX - .09, -.1, RX + .09, RY, 1.6, rail, railL, railR, 9);
    postsY(-.1, 1.45); box(c, -.1, RY - .09, 1.5, RY + .09, 1.6, rail, railL, railR, 9);
    postsY(2.95, RX); box(c, 2.9, RY - .09, RX, RY + .09, 1.6, rail, railL, railR, 9);
    [[RX, RY], [1.5, RY], [2.9, RY], [RX, -.1]].forEach(([x, y]) => box(c, x - .12, y - .12, x + .12, y + .12, 11, '#fbf5e6', railL, railR));
    // steps down to the path
    box(c, 1.55, H + .65, 2.85, H + 1.0, 6, '#d0c09a', '#c2b18a', '#b5a47e', -9);
    box(c, 1.55, H + 1.0, 2.85, H + 1.35, 3, '#d0c09a', '#c2b18a', '#b5a47e', -9);

    // Outside, in front: planters, a parked cart, a golfer by the path and one on the putting green.
    pot(c, 1.25, H + 1.0); pot(c, 3.15, H + 1.0); pot(c, W + 1.0, 1.0);
    if (A) {
      const cp = P(7.3, 10.6); if (o.links) A.draw(c, 'caddie', cp.x, cp.y, K, 2, { action: 'rest', heading: -2.3, phase: 0 }); else A.draw(c, 'cart', cp.x, cp.y, K, 2, { action: 'park', heading: -2.3, phase: 0 });
      const fa = P(11.6, 6.0); A.draw(c, 'flag', fa.x, fa.y, K, 1);
      const pg = P(12.6, 7.0); A.draw(c, 'golfer', pg.x, pg.y, K, 8, { action: 'address', heading: -1.2, phase: 0, club: 'putter' });
      golfer(c, A, out, out.variant);
      [[13.6, 1.4, 1], [-.5, 9.8, 2]].forEach(([x, y, v]) => { const p = P(x, y); A.draw(c, o.plant, p.x, p.y, K, v) });
    }
  }

  function mount(canvas, opts = {}) {
    const c = canvas.getContext('2d');
    const o = { plant: opts.plant || 'oak', atm: !!opts.atm, links: !!opts.links, shop: !!opts.shop, grill: !!opts.grill, policy: !!opts.policy, plaque: !!opts.plaque, plaque2: !!opts.plaque2, plaque3: !!opts.plaque3, plaque4: !!opts.plaque4 };
    const guests = makeGuests(4), out = { x: OUT[0].x, y: OUT[0].y, i: 1, dir: 1, wait: 1500, heading: 0, dist: 0, variant: 6 };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = performance.now(), raf = 0, cssW = 0, dpr = 1, s = 1;
    // Size the canvas to its box and draw at the course's scale, so golfers match the ones outside.
    const fit = () => {
      const w = Math.round(canvas.clientWidth || canvas.parentElement?.clientWidth || 320);
      if (w === cssW) return;
      cssW = w; dpr = Math.min(window.devicePixelRatio || 1, 2);
      const fitScale = w / (VW * ZK);
      s = Math.max(fitScale * .75, Math.min(fitScale, opts.scale || fitScale));
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(Math.min(w * VH / VW, VH * ZK * s * 1.08) * dpr);
    };
    const frame = now => {
      if (!canvas.isConnected) return;
      const dt = Math.min(80, now - last); last = now;
      fit();
      if (opts.live) { const l = opts.live(); o.shop = !!l.shop; o.atm = !!l.atm; o.grill = !!l.grill; o.policy = !!l.policy }
      if (!still) { step(guests, dt, o.atm, o.grill); stepOut(out, dt) }
      const k = s * dpr * ZK, cx = canvas.width / 2 - (VX + VW / 2) * k, cy = canvas.height / 2 - (VY + VH / 2) * k;
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
      c.fillStyle = '#8fbf63'; c.fillRect(0, 0, canvas.width, canvas.height);
      c.setTransform(k, 0, 0, k, cx, cy);
      scene(c, still ? 0 : now, guests, out, o);
      if (!still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }
  window.FairClubScene = Object.freeze({ mount, kit: { K, ZK, P, hash, poly, box, onY, onX, line, glow, pot }, size: { width: VW, height: VH } });
})();
