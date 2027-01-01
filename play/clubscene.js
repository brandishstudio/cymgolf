(window.FairBuild||={})['clubscene.js']='sig198';
/* Animated clubhouse cutaway for the Clubhouse screen. It uses the course's own projection (tiles 22 x 11)
   and draws golfers with the same sprites and scale as the course, so it reads like the roof was lifted off. */
(() => {
  'use strict';
  const HW = 11, HH = 5.5;                 // same tile half sizes as view.js
  const W = 12, H = 7, WALL = 40, T = .3;   // room size in tiles, wall height and thickness
  const VX = -106, VY = -84, VW = 262, VH = 214; // area shown, in room units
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

  // Where people stand, and the nearest corner of the walkways (NODES) for each spot.
  const NODES = { shop: [1.45, 2.3], bar: [2.6, 3.0], a: [2.3, 3.35], b: [4.7, 3.2], c: [7.0, 3.15], fire: [8.6, 2.85], case: [10.6, 1.5], d: [9.6, 3.2], hall: [7.75, 4.4], door: [2.2, 6.15], front: [5, 6.2], pool: [7.75, 6.1], end: [9.6, 6.45], bags: [1.3, 4.7], far: [11.45, 4.35], far2: [11.45, 6.2] };
  const EDGES = [['shop', 'a'], ['bar', 'a'], ['bar', 'b'], ['a', 'b'], ['b', 'c'], ['c', 'fire'], ['fire', 'case'], ['c', 'd'], ['fire', 'd'], ['d', 'case'], ['c', 'hall'], ['d', 'hall'], ['hall', 'pool'], ['pool', 'front'], ['front', 'door'], ['door', 'bags'], ['bags', 'a'], ['pool', 'end'], ['end', 'far2'], ['far2', 'far'], ['far', 'd']];
  const SPOTS = [
    { x: 1.2, y: 1.5, face: Math.PI, n: 'shop' }, { x: 1.25, y: 2.75, face: Math.PI, n: 'shop' },
    { x: 4.7, y: 2.75, face: -Math.PI / 2, n: 'b' }, { x: 5.7, y: 2.8, face: -Math.PI / 2, n: 'b' },
    { x: 5.0, y: 3.55, face: Math.PI / 2, n: 'b' }, { x: 8.0, y: 5.2, face: 0, n: 'hall' },
    { x: 8.7, y: 2.65, face: -Math.PI / 2, n: 'fire' }, { x: 1.2, y: 4.95, face: Math.PI, n: 'bags' },
    { x: 2.2, y: 6.35, face: Math.PI / 2, n: 'door' }, { x: 10.9, y: 1.3, face: -Math.PI / 2, n: 'case' },
    { x: 9.5, y: 6.45, face: -Math.PI / 2, n: 'end' }, { x: 10.05, y: 3.35, face: 0, n: 'd' },
    { x: .85, y: 6.1, face: Math.PI, n: 'door' }, { x: 4.6, y: 6.0, face: 0, n: 'front' }, { x: 11.45, y: 5.5, face: Math.PI, n: 'far2' }
  ];
  const ATM_SPOT = { x: 7.15, y: 1.4, face: -Math.PI / 2, n: 'c' };
  const GRILL_SPOT = { x: 2.75, y: 1.65, face: -Math.PI / 2, n: 'bar' };
  function walk(from, to) {
    const seen = { [from]: null }, queue = [from];
    while (queue.length) { const n = queue.shift(); if (n === to) break; for (const [a, b] of EDGES) { const m = a === n ? b : b === n ? a : null; if (m && !(m in seen)) { seen[m] = n; queue.push(m) } } }
    const out = []; for (let n = to; n; n = seen[n]) out.unshift({ x: NODES[n][0], y: NODES[n][1] }); return out;
  }
  function route(g, from, s) {
    const j = () => (Math.random() - .5) * .2;
    g.path = from.n === s.n ? [{ x: s.x + j(), y: s.y + j() }] : [...walk(from.n, s.n).map(p => ({ x: p.x + j(), y: p.y + j() })), { x: s.x + j(), y: s.y + j() }];
  }
  const guest = i => { const s = SPOTS[(i * 4) % SPOTS.length]; return { x: s.x, y: s.y, path: [], wait: 600 + i * 1100, heading: s.face, dist: 0, variant: [0, 1, 5, 7, 4, 9, 2, 10, 8, 11][i % 10], spot: s } };
  function step(guests, dt, atm, grill) {
    for (const g of guests) {
      const t = g.path[0];
      if (t) {
        const dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy), v = Math.min(d, dt * .0011);
        if (d > .03) { g.x += dx / d * v; g.y += dy / d * v; g.dist += v; g.heading = Math.atan2(dy, dx); g.moving = true; continue }
        g.path.shift(); if (g.path.length) continue;
        g.moving = false; g.heading = g.spot.face; g.wait = 2500 + Math.random() * 6500;
      } else if ((g.wait -= dt) <= 0) {
        const taken = new Set(guests.map(o => o.spot)), all = SPOTS.concat(atm ? [ATM_SPOT] : [], grill ? [GRILL_SPOT] : []);
        const open = all.filter(s => !taken.has(s));
        if (open.length) { const from = g.spot; g.spot = open[Math.floor(Math.random() * open.length)]; route(g, from, g.spot) } else g.wait = 1500;
      }
    }
  }
  // One golfer outside walks between the steps and the parked cart.
  const OUT = [{ x: 2.3, y: 8.1 }, { x: 4.2, y: 9.9 }, { x: 6.2, y: 10.9 }];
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

  const dab = (c, p, dx, dy, w, h, f) => { c.fillStyle = f; c.fillRect(p.x + dx, p.y + dy, w, h) };
  const TREES = [[-2.2, -2.4, 0], [1.6, -3.0, 3], [4.6, -2.6, 1], [8.0, -2.9, 6], [11.0, -2.2, 2], [13.9, -.4, 4], [-3.4, 1.8, 5], [-3.7, 5.4, 6], [15.4, 2.8, 7], [-6.4, -.6, 2], [-7.2, 4.0, 3], [-5.4, -4.6, 7], [17.6, -1.2, 5], [19.2, 2.0, 1], [14.6, -5.0, 3], [18.8, 5.4, 0], [-7.6, 7.6, 1], [4.8, -7.0, 4]];

  // ---- What never moves is painted once: the grounds behind the house, then the house itself. ----
  function grounds(c, o) {
    const A = window.FairArt, X0 = VX - 130, Y0 = VY - 70, XW = VW + 260, YH = VH + 140;
    c.fillStyle = '#8fbf63'; c.fillRect(X0, Y0, XW, YH);
    for (let i = 0; i < 9; i++) { c.fillStyle = '#94c468'; poly(c, [P(-22 + i * 5, -24), P(-19.5 + i * 5, -24), P(-19.5 + i * 5, 34), P(-22 + i * 5, 34)], '#93c367') }
    for (let i = 0; i < 1100; i++) { c.fillStyle = ['#84b558', '#9ccb6e', '#7fae54'][i % 3]; c.fillRect(X0 + hash(i, 1) * XW, Y0 + hash(i, 2) * YH, 1 + i % 3 * .6, .7) }
    for (let i = 0; i < 70; i++) { c.fillStyle = ['#fff6da', '#f7c6dc', '#f5d06b'][i % 3]; c.fillRect(X0 + hash(i, 5) * XW, Y0 + hash(i, 6) * YH, 1, 1) }
    // Flagstone path from the steps down to the cart.
    const pw = .8; poly(c, [P(2.2 - pw, H + .6), P(2.2 + pw, H + .6), P(4.6 + pw, 9.6), P(7.4 + pw, 10.6), P(8.4, 13), P(5.6, 13), P(4.0 - pw, 10.3)], '#d3bf93');
    const inPath = (x, y) => y < 9.6 ? x > 1.5 + (y - 7.6) * .85 && x < 2.9 + (y - 7.6) * 1.2 : x > 3.3 + (y - 10) * .9 && x < 5.5 + (y - 9.6) * 2.4 && y < 12.6;
    for (let j = 0; j < 14; j++) for (let i = 0; i < 18; i++) { const x = 1.2 + i * .42 + j % 2 * .2, y = 7.7 + j * .38; if (!inPath(x, y) || !inPath(x + .34, y + .3)) continue; const e = .03 + hash(i, j) * .05; poly(c, [P(x + e, y), P(x + .36, y + e), P(x + .36 - e, y + .3), P(x, y + .3 - e)], ['#e6d6b0', '#dcc99f', '#efe2c2', '#cdb888'][Math.floor(hash(i, j + 40) * 4)]) }
    // Putting green with a mown edge.
    const gc = P(15.0, 7.4); [['#7fb153', 46, 23], ['#a7d06f', 42, 20.5], ['#b7dc7a', 38, 18]].forEach(([f, a, b]) => { c.fillStyle = f; c.beginPath(); c.ellipse(gc.x, gc.y, a, b, 0, 0, 7); c.fill() });
    for (let i = 0; i < 60; i++) { const a = hash(i, 7) * 6.28, r = Math.sqrt(hash(i, 8)); c.fillStyle = i % 2 ? '#c6e78d' : '#aad46f'; c.fillRect(gc.x + Math.cos(a) * r * 36, gc.y + Math.sin(a) * r * 17, 1.6, .6) }
    if (A) TREES.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]).filter(([x, y]) => x + y < 24 && (y < 0 || x < 0 || x > 13)).forEach(([x, y, v]) => { const p = P(x, y); A.draw(c, o.plant, p.x, p.y, K, v) });
  }
  function photo(c, x0, x1, z0, z1, k) {
    onY(c, .02, x0, x1, z0, z1, '#6e4426'); onY(c, .025, x0 + .05, x1 - .05, z0 + .8, z1 - .8, '#f6ecd2'); const a = x0 + .1, b = x1 - .1, m = (a + b) / 2;
    onY(c, .03, a, b, z0 + 1.8, z1 - 1.8, ['#a9d3df', '#f3c98a', '#b7d8e4'][k % 3]); onY(c, .035, a, b, z0 + 1.8, z0 + 3.6, ['#6fb05a', '#7fa65f', '#5f9f4e'][k % 3]);
    onY(c, .04, m - .05, m + .05, z0 + 3, z0 + 6, ['#d0453a', '#2c4a78', '#f2c24a'][k % 3]); onY(c, .045, m - .04, m + .04, z0 + 6, z0 + 7.2, '#d9a57c');
  }
  function signed(c, img, x0, z0) {
    const w = .76, h = 11.4, a = x0 + .05, cw = w - .1, ch = h - 1.1, q = P(a, .035, z0 + h - .55); onY(c, .015, x0 + .04, x0 + w + .04, z0 - .5, z0 + h - .5, '#00000026'); onY(c, .02, x0, x0 + w, z0, z0 + h, '#c49d3f'); onY(c, .025, x0, x0 + w, z0 + h - .35, z0 + h, '#f1d27a');
    c.save(); c.transform(cw * HW / img.width, cw * HH / img.width, 0, ch / img.height, q.x, q.y); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0); c.restore();
  }
  // A plaque with the course's crest for each signature course finished, spread along the wall behind the desk. The fewer
  // there are, the bigger they hang. The crest is doubled up twice before it's leaned onto the wall, so its pixels stay even.
  const PLAQUES = [['mutt', 'plaque3', '#5a3a22', '#e9f1ee'], ['abandon', 'plaque2', '#4c4238', '#fbeccf'], ['mourneview', 'plaque', '#7a4c2b', '#eef3f6'], ['moraga', 'plaque4', '#2f4a33', '#f6f1df']], crests = {};
  function crestOf(id) {
    if (crests[id]) return crests[id];
    const k = window.FairSignature?.COURSES?.[id]; if (!k || !window.FairLogo) return null;
    const small = document.createElement('canvas'), big = document.createElement('canvas'); small.width = small.height = 64; big.width = big.height = 256;
    window.FairLogo.paint(small, { name: k.name, terrain: k.terrain, logo: k.logo }); const x = big.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, 256, 256); return crests[id] = big;
  }
  function hangPlaques(c, o) {
    const own = PLAQUES.filter(p => o[p[1]]), n = own.length; if (!n) return;
    const A0 = 3.8, A1 = 7.76, gap = .07, w = Math.min(1.3, (A1 - A0 - gap * (n - 1)) / n), h = w * 14.2, z0 = 25.6 - h / 2, x0 = (A0 + A1 - n * w - (n - 1) * gap) / 2;
    own.forEach(([id, , wood, mat], i) => {
      const a = x0 + i * (w + gap), b = a + w, e = w * .06, top = z0 + h; onY(c, .015, a + .05, b + .05, z0 - .7, top - .7, '#00000026'); onY(c, .02, a, b, z0, top, wood); onY(c, .024, a, b, top - .5, top, '#ffffff38'); onY(c, .025, a + e, b - e, z0 + e * 12, top - e * 12, '#d9b25a'); onY(c, .03, a + e * 1.5, b - e * 1.5, z0 + e * 18, top - e * 18, mat);
      const cw = w * .8, ch = cw * 12.3, cx = a + (w - cw) / 2, cz = top - e * 18 - .15, q = P(cx, .035, cz), img = crestOf(id);
      if (img) { c.save(); c.transform(cw * HW / 256, cw * HH / 256, 0, ch / 256, q.x, q.y); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0); c.restore() }
      onY(c, .04, a + w * .24, b - w * .24, z0 + e * 21, z0 + e * 21 + 1.1, '#c49d3f'); onY(c, .045, a + w * .3, b - w * .3, z0 + e * 21 + .4, z0 + e * 21 + .7, '#7a5a1c');
    });
  }
  function house(c, o) {
    // Raised deck: coursed stone, a slate rim, then the wood floor.
    const DX = W + .65, DY = H + .65; box(c, -T, -T, DX, DY, 9, '#4f6a66', '#e0d0ac', '#c9b88f', -9);
    for (let r = 0; r < 3; r++) { for (let i = 0; i < 30; i++) { const a = -T + (i + r % 2 * .5) * .45; if (a + .4 > DX) break; onY(c, DY + .005, Math.max(-T, a) + .02, Math.min(DX, a + .43), -8.6 + r * 2.9, -6.2 + r * 2.9, ['#ead9b4', '#dccba6', '#e6d6b2', '#d2c09a'][Math.floor(hash(i, r + 11) * 4)]) }
      for (let i = 0; i < 20; i++) { const a = -T + (i + r % 2 * .5) * .45; if (a + .4 > DY) break; onX(c, DX + .005, a + .02, a + .43, -8.6 + r * 2.9, -6.2 + r * 2.9, ['#cbb98f', '#bfae86', '#c6b48c', '#b5a47c'][Math.floor(hash(i, r + 21) * 4)]) } }
    // Flower beds along the foundation.
    [[3.3, DX - .1, 0], [-.2, 1.3, 0]].forEach(([a, b]) => { poly(c, [P(a, DY + .05), P(b, DY + .05), P(b, DY + .5), P(a, DY + .5)], '#6b4f35'); for (let i = 0; i < (b - a) * 9; i++) { const p = P(a + hash(i, 31) * (b - a), DY + .15 + hash(i, 32) * .3, -8.5); dab(c, p, -2, -3, 4, 3, i % 2 ? '#4f8a45' : '#69a553'); dab(c, p, -1 + hash(i, 33) * 2, -4, 1.4, 1.4, ['#f7a8bf', '#fff6da', '#f5c04a', '#e2705a'][i % 4]) } });
    for (let r = 0, y = 0; y < H - .01; y += .35, r++) { let x = 0, i = 0; while (x < W) { const l = 1.4 + hash(i, r + 50) * 1.8, e = Math.min(W, x + l); poly(c, [P(x, y), P(e, y), P(e, y + .35), P(x, y + .35)], ['#b8743f', '#ae6b39', '#c07c46', '#b37040', '#a66535'][Math.floor(hash(i, r + 60) * 5)]); if (hash(i, r + 70) > .4) line(c, P(x + .2, y + .17), P(x + .2 + (e - x) * .5, y + .17), '#a2622f', .3); line(c, P(e, y), P(e, y + .35), '#84491f', .4); const n = P(x + .08, y + .17); dab(c, n, 0, 0, .6, .5, '#7a431c'); x = e; i++ } line(c, P(0, y), P(W, y), '#8a4d24', .4) }
    // Sunlight from the windows, then the rugs.
    c.save(); c.globalAlpha = .2; poly(c, [P(1.1, .1), P(2.3, .1), P(3.6, 2.6), P(2.4, 2.6)], '#fff2c4'); poly(c, [P(.1, 4.0), P(.1, 5.2), P(2.5, 5.9), P(2.5, 4.7)], '#fff2c4'); c.restore();
    const rug = (x0, y0, x1, y1, a, b, d, dots) => { const R = (e, f) => poly(c, [P(x0 + e, y0 + e), P(x1 - e, y0 + e), P(x1 - e, y1 - e), P(x0 + e, y1 - e)], f); R(0, a); R(.1, dots); R(.16, b); R(.3, a); R(.36, d); for (let i = 0; x0 + .2 + i * .22 < x1 - .1; i++) for (const y of [y0 + .23, y1 - .23]) { const p = P(x0 + .23 + i * .22, y); dab(c, p, -.7, -.4, 1.4, .8, dots) } for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const u = x0 + (x1 - x0) * (.25 + i * .25), v = y0 + (y1 - y0) * (.35 + j * .3); poly(c, [P(u - .14, v), P(u, v - .14), P(u + .14, v), P(u, v + .14)], b) } for (let y = y0; y < y1; y += .08) for (const x of [x0 - .05, x1]) line(c, P(x, y), P(x + .06, y), dots, .4) };
    rug(2.8, 3.8, 7.2, 5.65, '#2f5a86', '#3f6f9e', '#4a7cab', '#e9d9a8'); rug(8.1, .95, 10.0, 2.35, '#2f6a58', '#3f8069', '#4d917a', '#e9d9a8');
    // Walls: paint above, beadboard below, with a chair rail and crown.
    onY(c, 0, 0, W, 0, WALL, '#f7dfb8'); onX(c, 0, 0, H, 0, WALL, '#eed0a3'); c.save(); c.globalAlpha = .5; onY(c, .003, 0, W, 34, WALL, '#fbe8c6'); onX(c, .003, 0, H, 34, WALL, '#f3d9af'); c.restore();
    onY(c, .005, 0, W, 0, 12, '#e8cc9a'); onX(c, .005, 0, H, 0, 12, '#dcbd88'); for (let x = .18; x < W; x += .18) line(c, P(x, .006, 1), P(x, .006, 12), '#d6b780', .35); for (let y = .18; y < H; y += .18) line(c, P(.006, y, 1), P(.006, y, 12), '#c9a972', .35);
    onY(c, .01, 0, W, 12, 13, '#fbeccb'); onX(c, .01, 0, H, 12, 13, '#efd7ac'); onY(c, .01, 0, W, 0, 1.8, '#cfae7a'); onX(c, .01, 0, H, 0, 1.8, '#bf9c68'); onY(c, .01, 0, W, 38, 40, '#fdf3dc'); onX(c, .01, 0, H, 38, 40, '#f3e0bd');
    poly(c, [P(W, -T), P(W, 0), P(W, 0, WALL), P(W, -T, WALL)], '#e3c493'); poly(c, [P(-T, H), P(0, H), P(0, H, WALL), P(-T, H, WALL)], '#e8c99a');
    // Paned windows with curtains, and the course outside.
    const win = (pl, a, b) => { const f = pl === 'y' ? (a1, b1, z0, z1, col, d = 0) => onY(c, .02 + d, a1, b1, z0, z1, col) : (a1, b1, z0, z1, col, d = 0) => onX(c, .02 + d, a1, b1, z0, z1, col), m = (a + b) / 2; f(a - .06, b + .06, 14.5, 33, '#8a5a36'); f(a, b, 15.5, 32, '#fbf3de'); f(a + .07, b - .07, 16.3, 31.2, '#9fd8ee'); f(a + .07, b - .07, 27, 31.2, '#86c6e4'); f(a + .15, a + .45, 26, 27.6, '#f2fafc'); f(m, m + .4, 28, 29.2, '#f2fafc'); f(a + .07, b - .07, 16.3, 21, '#6fb05a'); f(a + .07, b - .07, 20.4, 22.2, '#4f8a4a'); f(m - .15, b - .2, 17, 19, '#a5d274'); f(m + .1, m + .14, 18.5, 23, '#fff'); f(m + .14, m + .3, 21.6, 23, '#e2705a');
      f(m - .03, m + .03, 16.3, 31.2, '#fbf3de'); f(a, b, 24.4, 25.2, '#fbf3de'); f(a - .14, a + .1, 15, 33, pl === 'y' ? '#4f86a8' : '#457a9b'); f(b - .1, b + .14, 15, 33, pl === 'y' ? '#4f86a8' : '#457a9b'); f(a - .08, a - .04, 15, 33, '#76a8c4'); f(b + .02, b + .06, 15, 33, '#76a8c4'); f(a - .22, b + .22, 33, 34, '#e2b44a'); f(a - .1, b + .1, 13.6, 14.6, '#fbeccb') };
    win('y', 1.15, 2.35); win('x', 4.05, 5.15);
    // The two newest signed photos from visiting stars hang in the corner, in place of the plain ones.
    const pics = o.photos || []; pics[0] ? signed(c, pics[0], .1, 25.1) : photo(c, .15, .62, 24, 34, 0); pics[1] ? signed(c, pics[1], .1, 13.3) : photo(c, .15, .62, pics[0] ? 14.4 : 13.8, pics[0] ? 23.6 : 23, 1);
    // A framed plan of the course hangs mid-wall until there are plaques from the signature courses to take its place.
    if (!o.plaque && !o.plaque2 && !o.plaque3 && !o.plaque4) {
      onY(c, .02, 4.3, 6.7, 15.5, 33, '#8a5a36'); onY(c, .025, 4.36, 6.64, 16.2, 32.3, '#b98350'); onY(c, .03, 4.44, 6.56, 17, 31.5, '#f3e6c4');
      const m = (x, z) => P(x, .035, z); poly(c, [m(4.6, 20), m(4.7, 29), m(5.4, 30.5), m(6.3, 29.4), m(6.45, 21), m(5.6, 18.4)], '#8fc06a'); poly(c, [m(5.1, 21), m(5.5, 22.4), m(5.9, 21), m(5.6, 19.8)], '#5aa8c8'); [[4.75, 27, 5.2, 28.5], [5.4, 28.6, 6.2, 28], [6.25, 26.6, 6.1, 23], [4.8, 25, 4.95, 21.6], [5.3, 25.8, 5.8, 24.4]].forEach(([a, b, d, e], i) => { line(c, m(a, b), m(d, e), '#c8e69a', 1.5); const p = m(d, e); dab(c, p, -.6, -2.4, .5, 2.4, '#5a3a22'); dab(c, p, -.1, -2.4, 1.4, .9, '#d0453a') });
    }
    hangPlaques(c, o); medals(c, o.awards);
    // Fireplace: brick, a stone surround and a heavy mantel, with logs stacked beside it.
    box(c, 8.4, 0, 9.7, .55, WALL - 2, '#b9b5ab', '#b0aba0', '#958f84'); for (let r = 0; r < 13; r++) for (let i = 0; i < 7; i++) { const a = 8.4 + (i + r % 2 * .5) * .2; if (a >= 9.68) break; onY(c, .555, a + .012, Math.min(9.7, a + .19), .4 + r * 2.9, 2.9 + r * 2.9, ['#b8b2a6', '#a59f93', '#c4beb2', '#aca69a', '#999387'][Math.floor(hash(i, r + 80) * 5)]) }
    onY(c, .56, 8.58, 9.52, 0, 16.5, '#8d877c'); onY(c, .565, 8.66, 9.44, 1.5, 15, '#1f1a18'); onY(c, .57, 8.66, 9.44, 11, 15, '#2f2724'); box(c, 8.3, 0, 9.8, .72, 2.4, '#9a6238', '#7a4a2a', '#5f3a20', 18); box(c, 8.36, 0, 9.74, .64, 1, '#8a5a36', '#6e4426', '#5a341c', 17); box(c, 8.5, .55, 9.6, .85, .8, '#a59f93', '#8d877c', '#7e786e');
    { const z = 20.4; let p = P(8.55, .45, z); dab(c, p, -.7, -4, 1.4, 4, '#f4ecd2'); dab(c, p, -.4, -5.2, .8, 1.2, '#f5a04a'); p = P(9.55, .45, z); dab(c, p, -.7, -4, 1.4, 4, '#f4ecd2'); dab(c, p, -.4, -5.2, .8, 1.2, '#f5a04a') }
    if (o.policy) { onY(c, .57, 8.7, 9.4, 23, 34, '#8a5a36'); onY(c, .575, 8.76, 9.34, 24, 33, '#fbf3dc'); onY(c, .58, 8.84, 9.26, 31, 32, '#2f5a86'); [29.2, 27.9, 26.6].forEach(z => onY(c, .58, 8.84, 9.26, z, z + .5, '#b9ae96')); const q = P(9.2, .58, 25.4); dab(c, q, -1.2, -1.2, 2.4, 2.4, '#e2b44a') }
    else { onY(c, .57, 8.75, 9.35, 23, 33, '#5a3a22'); const q = P(9.05, .575, 28); c.fillStyle = '#fbf3dc'; c.beginPath(); c.ellipse(q.x, q.y, 3, 4, .35, 0, 7); c.fill(); line(c, q, { x: q.x, y: q.y - 2.6 }, '#2a2a2a', .6); line(c, q, { x: q.x + 1.6, y: q.y + 1 }, '#2a2a2a', .6) }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const q = P(8.02 + i * .1 + r * .05, .35, 1.4 + r * 2.2); c.fillStyle = '#8a5a33'; c.fillRect(q.x - 1.1, q.y - 1.1, 2.2, 2.2); c.fillStyle = '#e0b985'; c.fillRect(q.x - .7, q.y - .7, 1.4, 1.4) }
    // The rating, in a gold frame over the trophy case.
    onY(c, .02, 10.3, 11.5, 29.5, 38.5, '#c49d3f'); onY(c, .025, 10.36, 11.44, 30.3, 37.7, '#f1d27a'); onY(c, .03, 10.42, 11.38, 31, 37, '#24443a');
    if (o.rating) { const F = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'], txt = String(o.rating), x0 = 10.9 - txt.length * .16; [...txt].forEach((ch, n) => { const g = F[+ch]; for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) if (+g[r] >> (2 - i) & 1) onY(c, .035, x0 + n * .34 + i * .09, x0 + n * .34 + i * .09 + .095, 35.4 - r * .95, 36.4 - r * .95, '#ffe49a') }) }
    // Roof trim along the top of both walls, tiled.
    const RZ = WALL, RH = 5; poly(c, [P(-T, 0, RZ), P(W, 0, RZ), P(W, 0, RZ + RH), P(-T, 0, RZ + RH)], '#c9573c'); poly(c, [P(0, -T, RZ), P(0, H, RZ), P(0, H, RZ + RH), P(0, -T, RZ + RH)], '#bb4c34');
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 48; i++) { const a = i * .25 + r * .12; if (a + .2 > W) break; onY(c, .01, a, a + .22, RZ + .3 + r * 2.4, RZ + 2.4 + r * 2.4, ['#d2644a', '#c4543a', '#bd4d34'][Math.floor(hash(i, r + 90) * 3)]) } for (let i = 0; i < 28; i++) { const a = i * .25 + r * .12; if (a + .2 > H) break; onX(c, .01, a, a + .22, RZ + .3 + r * 2.4, RZ + 2.4 + r * 2.4, ['#c4563f', '#b54932', '#ad432d'][Math.floor(hash(i, r + 95) * 3)]) } }
    poly(c, [P(-T - .5, -T - .5, RZ + RH), P(W + .2, -T - .5, RZ + RH), P(W + .2, 0, RZ + RH), P(0, 0, RZ + RH), P(0, H + .2, RZ + RH), P(-T - .5, H + .2, RZ + RH)], '#d86a4c'); for (let i = 0; i < 50; i++) { const a = -T + i * .25; if (a < W) line(c, P(a, -T - .5, RZ + RH), P(a, 0, RZ + RH), '#c65a3e', .35); if (a < H) line(c, P(-T - .5, a, RZ + RH), P(0, a, RZ + RH), '#c65a3e', .35) } line(c, P(-T, -.4, RZ + RH), P(W + .2, -.4, RZ + RH), '#ec8a6c', .6); line(c, P(-.4, -T, RZ + RH), P(-.4, H + .2, RZ + RH), '#ec8a6c', .6);
    poly(c, [P(W, -T - .5, RZ), P(W + .2, -T - .5, RZ + RH), P(W + .2, 0, RZ + RH), P(W, 0, RZ)], '#a94330'); poly(c, [P(-T - .5, H + .2, RZ + RH), P(0, H + .2, RZ + RH), P(0, H, RZ), P(-T - .5, H, RZ)], '#b24732'); line(c, P(0, 0, RZ + RH), P(W + .2, 0, RZ + RH), '#a94330', .6); line(c, P(0, 0, RZ + RH), P(0, H + .2, RZ + RH), '#a94330', .6);
    box(c, 8.65, -1.0, 9.45, -.25, 18, '#c9c4b8', '#b3aea2', '#bdb8ac', RZ + RH); for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) { const a = 8.65 + (i + r % 2 * .5) * .21; if (a > 9.4) break; onY(c, -.245, a + .01, Math.min(9.45, a + .2), RZ + RH + .3 + r * 2.9, RZ + RH + 2.8 + r * 2.9, ['#beb8ac', '#aaa498', '#c9c3b7'][Math.floor(hash(i, r + 99) * 3)]) } box(c, 8.55, -1.1, 9.55, -.15, 2, '#8d8980', '#7e7a72', '#86827a', RZ + RH + 18);
    // The noticeboard by the door: cards, a photo and a flyer.
    onX(c, .02, 5.5, 6.75, 14, 32, '#7a4c2b'); onX(c, .025, 5.57, 6.68, 15, 31, '#c99a5e'); [[5.63, 5.92, 24, 30, '#fffdf2'], [5.97, 6.3, 25, 29.6, '#cfe6f2'], [6.35, 6.62, 22.5, 30, '#f7e29a'], [5.66, 6.02, 16.5, 22.6, '#f9d3c4'], [6.07, 6.32, 17, 23.5, '#fffdf2'], [6.37, 6.62, 16, 21, '#d6ecc6']].forEach(([a, b, z0, z1, f], i) => { onX(c, .03, a, b, z0, z1, f); for (let k = 0; k < 3; k++) onX(c, .035, a + .05, b - .05 - k % 2 * .06, z1 - 2 - k * 1.3, z1 - 1.5 - k * 1.3, '#8a8f86'); const p = P(.04, (a + b) / 2, z1 - .6); dab(c, p, -.5, -.5, 1, 1, ['#e2705a', '#3d77c4', '#3e8a4a'][i % 3]) });
    if (o.shop) { onX(c, .02, 3.5, 3.92, 24, 31, '#8a5a36'); onX(c, .025, 3.55, 3.87, 25, 30, '#2c4a78'); onX(c, .03, 3.62, 3.8, 26.4, 28.6, '#fff3c4') }
  }

  // A gold medal over the windows for every award the club holds from the critic.
  function medals(c, n) {
    for (let i = 0; i < Math.min(12, n || 0); i++) { const y = .35 + i * .52, m = y + .17; onX(c, .02, y, y + .34, 34.3, 38.7, '#6e4426'); onX(c, .025, y + .04, y + .3, 34.8, 38.2, '#24503f'); const q = P(.03, m, 36.2); dab(c, q, -1.1, -2, .9, 1.6, '#4a7cab'); dab(c, q, .3, -2, .9, 1.6, '#4a7cab'); c.fillStyle = '#c49d3f'; c.beginPath(); c.ellipse(q.x, q.y + .5, 1.5, 1.6, 0, 0, 7); c.fill(); c.fillStyle = '#ffe49a'; c.beginPath(); c.ellipse(q.x - .1, q.y + .3, 1, 1.1, 0, 0, 7); c.fill() }
  }
  function furniture(c, t, o, add) {
    const A = window.FairArt;
    if (!o.shop) add(2.4, () => { box(c, 0, 1.0, .5, 3.1, 6, '#9a6238', '#7a4a2a', '#5f3a20'); box(c, 0, 1.0, .15, 3.1, 13, '#9a6238', '#7a4a2a', '#5f3a20'); [[1.1, '#4a7cab'], [1.75, '#4a7cab'], [2.4, '#4a7cab']].forEach(([y, f]) => box(c, .05, y, .48, y + .6, 1.2, f, '#3f6f9e', '#2f5a86', 6)); for (let i = 0; i < 4; i++) onX(c, .02, 1.05 + i * .52, 1.45 + i * .52, 18, 30, '#6e4426'), onX(c, .025, 1.1 + i * .52, 1.4 + i * .52, 19, 29, ['#a9d3df', '#f3c98a', '#d6ecc6', '#f7e29a'][i]), onX(c, .03, 1.1 + i * .52, 1.4 + i * .52, 19, 22, '#6fb05a') });
    if (o.shop) add(2.4, () => {
      box(c, 0, .8, .65, 3.4, 33, '#8a5a36', '#6e4426', '#4f2f1a'); onX(c, .655, .85, 3.35, 1, 32, '#4f2f1a'); for (let r = 0; r < 5; r++) onX(c, .665, .82, 3.38, r * 8 + .2, r * 8 + 1.4, '#9a6238'); for (let i = 0; i < 5; i++) onX(c, .665, .8 + i * .65 - .04, .8 + i * .65 + .04, 0, 33, '#8a5a36');
      const caps = ['#f4f1e6', '#2c4a78', '#f2c24a', '#3e8a4a'], tees = ['#d0453a', '#3d77c4', '#3e8a4a', '#f2c24a', '#7d5a8c', '#f4f1e6', '#e88c3a'];
      for (let i = 0; i < 4; i++) { const y = .9 + i * .65;
        for (const d of [.05, .29]) { const f = caps[(i + (d > .1 ? 1 : 0)) % 4]; onX(c, .67, y + d, y + d + .2, 25.6, 28, f); onX(c, .675, y + d + .03, y + d + .17, 28, 29.4, f); onX(c, .68, y + d + .12, y + d + .25, 25.6, 26.2, '#00000033'); onX(c, .68, y + d + .07, y + d + .12, 26.4, 27.4, '#fff3c4') }
        for (let k = 0; k < 4; k++) { onX(c, .67, y + .04, y + .5, 17.6 + k * 1.5, 18.9 + k * 1.5, tees[(i * 2 + k) % 7]); onX(c, .67, y + .04, y + .5, 9.6 + k * 1.5, 10.9 + k * 1.5, tees[(i * 3 + k + 3) % 7]) } onX(c, .675, y + .24, y + .3, 22.2, 23, '#fff');
        if (i % 2) for (const d of [.04, .28]) { onX(c, .67, y + d, y + d + .21, 1.8, 4.2, '#fffdf2'); onX(c, .675, y + d, y + d + .21, 1.8, 2.5, '#2b303a'); onX(c, .675, y + d + .12, y + d + .21, 4.2, 5, '#fffdf2') } else for (let k = 0; k < 3; k++) { onX(c, .67, y + .04 + k * .16, y + .17 + k * .16, 1.8, 6.2, ['#f2c24a', '#3d77c4', '#f4f1e6'][k]); onX(c, .675, y + .07 + k * .16, y + .14 + k * .16, 3.2, 4.8, '#fff') } }
      const s = P(.35, 1.2, 33); dab(c, s, -3, -5, 6, 5, '#4f8a45'); dab(c, s, -2, -7, 4, 3, '#69a553');
    });
    // Golf bags under the window.
    add(5.0, () => [[.22, 4.15, '#3e8a4a', '#2f6e3a', '#f4f1e6'], [.28, 4.62, '#2c4a78', '#203a60', '#f2c24a'], [.22, 5.05, '#d98a3c', '#b56a26', '#f4f1e6']].forEach(([x, y, a, b, d]) => {
      box(c, x, y, x + .34, y + .36, 14, '#2a2a2a', a, b); box(c, x - .02, y - .02, x + .36, y + .38, 2, d, d, d, 9); box(c, x - .02, y - .02, x + .36, y + .38, 1.4, '#3a2a20', '#3a2a20', '#2a1e16'); onY(c, y + .365, x + .06, x + .28, 3, 7.6, b);
      const p = P(x + .17, y + .18, 14); [[-2.5, 5, '#c8ccd0'], [-1.2, 7.4, '#e4e8ea'], [.4, 6.2, '#c8ccd0'], [1.8, 7, '#e4e8ea'], [2.9, 4.6, '#c8ccd0']].forEach(([dx, h, f], i) => { dab(c, p, dx, -h, .6, h, f); dab(c, p, dx - .6, -h - 1.4, 1.9, 1.5, i % 2 ? d : f) });
    }));
    if (o.atm && A) add(7.55, () => { const p = P(7.15, .4); A.draw(c, 'atm', p.x, p.y, K * .5, 0); glow(c, { x: p.x, y: p.y - 18 }, 6, .25 + .1 * Math.sin(t / 300), '#bff0c8') });
    if (o.grill) {
      add(2.25, () => {
        onY(c, .02, 2.72, 3.72, 15, 32, '#6e4426'); onY(c, .025, 2.8, 3.64, 16, 31, '#2a352f'); onY(c, .03, 2.9, 3.54, 28.6, 29.8, '#f2c24a'); [[26.4, .5, .12], [24.4, .42, .14], [22.4, .54, .1], [20.4, .36, .14], [18.4, .46, .12]].forEach(([z, w, r]) => { onY(c, .03, 2.86, 2.86 + w, z, z + .8, '#e9e4cf'); onY(c, .03, 3.58 - r, 3.58, z, z + .8, '#b8e0c0') });
        // Pans and utensils on a rail.
        onY(c, .02, .75, 1.05, 27, 27.5, '#8d989d'); [[.8, 3.4], [.93, 4.4]].forEach(([x, h]) => { onY(c, .03, x, x + .02, 27 - h, 27, '#8d989d'); const q = P(x + .01, .035, 27 - h); c.fillStyle = '#3a4142'; c.beginPath(); c.ellipse(q.x, q.y + 1.2, 1.4, 1.7, .4, 0, 7); c.fill() });
        if (A) { const p = P(1.85, .3); A.draw(c, 'caddie', p.x, p.y, K, 6, { action: 'rest', heading: Math.PI / 2, phase: 0 });
          const h = { x: p.x, y: p.y - 21 * K * .64 }; dab(c, h, -3, -5, 6, 5, '#ffffff'); dab(c, h, -4, -8, 8, 4, '#ffffff'); dab(c, h, -3, -1, 6, 1, '#dcdcd2'); dab(c, h, -1.5, -8, .6, 6, '#e4e4da'); dab(c, h, 1, -8, .6, 6, '#e4e4da') }
      });
      add(3.1, () => {
        box(c, .95, .62, 3.4, 1.12, 11, '#7a4a2a', '#6b3f22', '#5a341c'); for (let i = 0; i < 5; i++) { onY(c, 1.125, 1.02 + i * .48, 1.42 + i * .48, 1.6, 9.8, '#824f2d'); onY(c, 1.13, 1.08 + i * .48, 1.36 + i * .48, 2.6, 8.8, '#5f381e') } box(c, .9, .58, 3.45, 1.18, 1.5, '#d9cbb0', '#b9a988', '#a39474', 11); line(c, P(.9, 1.18, 12.5), P(3.45, 1.18, 12.5), '#f6ecd6', .5);
        box(c, 1.2, .66, 2.3, 1.02, .8, '#2a2a2a', '#3a3a3a', '#333', 12.5); for (let i = 0; i < 6; i++) line(c, P(1.28 + i * .17, .68, 13.35), P(1.28 + i * .17, 1.0, 13.35), '#454545', .4);
        [[1.4, .78, 0], [1.62, .9, 1], [1.84, .78, 2], [2.06, .9, 0], [2.18, .76, 3]].forEach(([x, y, k], i) => { const q = P(x, y, 13.5); if (k === 3) { dab(c, q, -2, -.8, 4, 1.4, '#c8693a'); dab(c, q, -1.4, -.8, .5, 1.4, '#8a3f1e'); dab(c, q, .4, -.8, .5, 1.4, '#8a3f1e') } else { dab(c, q, -1.8, -.9, 3.6, 1.8, '#5f2f18'); dab(c, q, -1.4, -1.4, 2.8, 1.2, '#8a4a28'); if ((Math.floor(t / 900) + i) % 3 === 0) { dab(c, q, -1.5, -1.7, 3, .8, '#f2c24a') } } });
        glow(c, P(1.75, .84, 13.5), 9, .16 + .05 * Math.sin(t / 80), '#ff9a4a'); for (let i = 0; i < 4; i++) { const k = (t / 1700 + i / 4) % 1, q = P(1.4 + i * .22 + Math.sin(t / 600 + i) * .08, .8, 14 + k * 20), r = 1 + k * 2.2; c.save(); c.globalAlpha = .5 * (1 - k); dab(c, q, -r, -r, r * 2, r * 2, '#f2f2ea'); c.restore() }
        // A burger on a plate, fries, and bottles in a caddy.
        let b = P(2.62, .92, 12.5); dab(c, b, -3, -1, 6, 1.8, '#f4f1e6'); dab(c, b, -2, -1.6, 4, 1, '#8a4a28'); dab(c, b, -2.2, -2.1, 4.4, .7, '#7fb04f'); dab(c, b, -1.9, -3.6, 3.8, 1.6, '#d99a4c'); dab(c, b, -1, -3.4, .5, .4, '#f7e2b0'); dab(c, b, .5, -3.1, .5, .4, '#f7e2b0'); b = P(2.92, .84, 12.5); dab(c, b, -1.3, -2.4, 2.6, 2.6, '#e2705a'); for (let i = 0; i < 4; i++) dab(c, b, -1.1 + i * .6, -4 - i % 2 * .6, .45, 2, '#f5cf5c'); [['#c8402e', 0], ['#f2c24a', 1.6], ['#e8e2d0', 3.2]].forEach(([f, d]) => { const q = P(3.2, .8, 12.5); dab(c, q, -1.5 + d, -3, 1.2, 3, f); dab(c, q, -1.2 + d, -3.8, .6, .9, '#fffdf2') });
      });
    }
    // The chef's table: white cloth, a candle, a silver cloche and a rope so nobody sits there by accident.
    if (o.chef) add(5.72, () => {
      for (const [x, y] of [[3.38, 2.62], [3.98, 2.02]]) { box(c, x, y, x + .26, y + .26, 5, '#4f86a8', '#3f6f8e', '#33607c'); }
      box(c, 3.42, 1.92, 4.0, 2.5, 8.6, '#fffdf6', '#f1ead8', '#d9d0b8'); for (let i = 1; i < 4; i++) { line(c, P(3.42 + i * .145, 2.505, 1), P(3.42 + i * .145, 2.505, 7), '#ddd3bb', .5); line(c, P(4.005, 1.92 + i * .145, 1), P(4.005, 1.92 + i * .145, 7), '#c4baa0', .5) }
      let q = P(3.62, 2.3, 8.6); dab(c, q, -2.2, -.6, 4.4, 1.2, '#cfd6d6'); c.fillStyle = '#eef3f3'; c.beginPath(); c.ellipse(q.x, q.y - .6, 1.8, 1.9, 0, Math.PI, 0); c.fill(); dab(c, q, -.3, -3.1, .7, .7, '#c49d3f');
      q = P(3.84, 2.1, 8.6); dab(c, q, -.4, -3.2, .9, 3.2, '#f7efd8'); dab(c, q, -.3, -4.4 - (Math.floor(t / 160) % 2) * .3, .7, 1.2, '#ffb84d'); glow(c, { x: q.x, y: q.y - 4 }, 6, .22 + .05 * Math.sin(t / 120), '#ffdf9a'); q = P(3.84, 2.38, 8.6); dab(c, q, -.4, -2.4, .9, 1.3, '#9c3b56'); dab(c, q, -.1, -1.2, .3, 1.2, '#e3eded');
    });
    // Front desk: panelled, with a screen, bell, key rack, plant and today's papers.
    add(6.9, () => {
      box(c, 4.2, 1.6, 6.3, 2.2, 12, '#6b3f22', '#6b3f22', '#4c2c17'); for (let i = 0; i < 4; i++) { onY(c, 2.205, 4.28 + i * .51, 4.72 + i * .51, 1.6, 10.6, '#7d4c2b'); onY(c, 2.21, 4.35 + i * .51, 4.65 + i * .51, 2.8, 9.4, '#5c351c'); line(c, P(4.35 + i * .51, 2.215, 9.4), P(4.65 + i * .51, 2.215, 9.4), '#8f5c38', .4) } box(c, 4.1, 1.52, 6.4, 2.3, 1.5, '#a86b40', '#8a5634', '#6b3f22', 12); line(c, P(4.1, 2.3, 13.5), P(6.4, 2.3, 13.5), '#d09a68', .5);
      box(c, 5.35, 1.72, 5.95, 1.8, 6.4, '#2b2b2b', '#3a3f42', '#2a2e30', 14.4); box(c, 5.58, 1.72, 5.72, 1.92, 1, '#4a4f52', '#3a3f42', '#2a2e30', 13.5); box(c, 5.4, 1.96, 5.86, 2.1, .4, '#dfe5e2', '#b8c0bc', '#a3aba7', 13.5);
      const bell = P(4.95, 2.08, 13.5); dab(c, bell, -1.6, -.5, 3.2, .8, '#8a6a22'); dab(c, bell, -1.2, -1.7, 2.4, 1.3, '#f1d27a'); dab(c, bell, -.3, -2.3, .7, .7, '#fff3c4'); const pp = P(6.12, 2.02, 13.5); dab(c, pp, -2, -1, 4, 1.7, '#fffdf2'); dab(c, pp, -1.4, -.5, 2.4, .35, '#8a8f86'); const pen = P(4.72, 1.75, 13.5); dab(c, pen, -.8, -2, 1.7, 2, '#2f6a58'); dab(c, pen, -.5, -3.6, .35, 1.8, '#f2c24a'); dab(c, pen, .2, -3.2, .35, 1.4, '#d0453a');
      const f = P(4.35, 1.85, 13.5); dab(c, f, -1.7, -3, 3.4, 3, '#4a7cab'); shrub(c, 4.35, 1.85, 16.5, 2.4); dab(c, f, -1.6, -7.6, 1, 1, '#f7a8bf'); dab(c, f, .8, -6.6, 1, 1, '#fff6da');
    });
    // Brochure rack at the end of the desk (Marketing).
    add(8.9, () => { box(c, 6.55, 1.8, 6.95, 2.2, 19, '#8a5a36', '#7a4a2a', '#5a341c'); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { onY(c, 2.205, 6.58 + i * .18, 6.73 + i * .18, 2.6 + r * 5.4, 7 + r * 5.4, ['#f2c24a', '#8fcbe4', '#f7a8bf', '#d6ecc6', '#fffdf2', '#e88c3a'][r * 2 + i]); onY(c, 2.21, 6.6 + i * .18, 6.71 + i * .18, 5.4 + r * 5.4, 6.2 + r * 5.4, '#2f5a86'); onY(c, 2.215, 6.56, 6.94, 2 + r * 5.4, 3 + r * 5.4, '#a86b40') } });
    // Lounge: two club chairs, a sofa table and a reading lamp.
    const seat = (x0, y0, back) => () => { const L = '#d35a4a', M = '#b4362c', R = '#8f261f'; box(c, x0 + .06, y0 + .06, x0 + .74, y0 + .74, 1.4, '#3a2418', '#3a2418', '#2a1810'); box(c, x0, y0, x0 + .8, y0 + .8, 3.8, '#c94a3c', M, R, 1.4); if (back > x0) box(c, x0, y0, x0 + .8, y0 + .16, 7.4, L, M, R, 1.4); box(c, back, y0, back + .2, y0 + .8, 11.5, L, M, R, 1.4); if (back === x0) box(c, x0, y0, x0 + .8, y0 + .16, 7.4, L, M, R, 1.4);
      poly(c, [P(x0 + .2, y0 + .18, 5.6), P(x0 + .62, y0 + .18, 5.6), P(x0 + .62, y0 + .62, 5.6), P(x0 + .2, y0 + .62, 5.6)], '#de6d5b'); box(c, x0, y0 + .64, x0 + .8, y0 + .8, 6, L, M, R, 1.4); line(c, P(x0, y0 + .8, 7.4), P(x0 + .8, y0 + .8, 7.4), '#ea8a78', .5); for (let i = 0; i < 4; i++) { const p = P(x0 + .1 + i * .2, y0 + .805, 3); dab(c, p, -.3, -.3, .7, .7, '#e2b44a') } };
    add(3.4 + 4.7, seat(3.0, 4.3, 3.0)); add(6.4 + 4.7, seat(6.0, 4.3, 6.6));
    add(9.5, () => {
      box(c, 4.4, 4.4, 5.3, 4.9, 1, '#6e4426', '#5f3a20', '#4c2c17', 1.6); [[4.4, 4.9], [5.3, 4.9], [5.3, 4.4]].forEach(([x, y]) => box(c, x - .05, y - .05, x + .05, y + .05, 5, '#6e4426', '#5f3a20', '#4c2c17')); box(c, 4.32, 4.32, 5.38, 4.98, 1.2, '#a86b40', '#7a4a2a', '#5f3a20', 4.6);
      if (o.grill) [[4.58, 4.76], [5.1, 4.52]].forEach(([x, y]) => { const p = P(x, y, 5.8); dab(c, p, -2.7, -1, 5.4, 1.7, '#f4f1e6'); dab(c, p, -1.6, -2.8, 3.2, 1.6, '#d99a4c'); dab(c, p, -1.7, -1.3, 3.4, .6, '#7fb04f'); dab(c, p, 1.2, -1.9, 1.2, 1.2, '#f5cf5c') });
      else [[4.6, 4.62], [5.1, 4.72]].forEach(([x, y]) => { const p = P(x, y, 5.8); dab(c, p, -1.5, -2.6, 3, 2.8, '#f4f1e6'); dab(c, p, 1.5, -2, .9, 1.4, '#d9d4c4'); dab(c, p, -1, -2.6, 2, .7, '#7a4a2a') });
      const m = P(4.85, 4.5, 5.8); dab(c, m, -2, -.6, 4, 1.6, '#8fcbe4'); dab(c, m, -1.4, -.2, 1.8, .5, '#fffdf2'); const g = P(4.9, 4.84, 5.8); dab(c, g, -.6, -2, 1.3, 2, '#e9b64c'); dab(c, g, -.6, -2.5, 1.3, .6, '#fffdf2');
    });
    add(7.5 + 3.9, () => { const p = P(7.5, 3.95); dab(c, p, -2.4, -1, 4.8, 1.4, '#4a3a2a'); dab(c, p, -.4, -19, .9, 18, '#6d5a45'); poly(c, [{ x: p.x - 4, y: p.y - 18 }, { x: p.x - 2.4, y: p.y - 24 }, { x: p.x + 2.4, y: p.y - 24 }, { x: p.x + 4, y: p.y - 18 }], '#f7e2b0'); dab(c, p, -3.8, -18.8, 7.6, .9, '#e0bd78'); glow(c, { x: p.x, y: p.y - 14 }, 13, .16 + .03 * Math.sin(t / 500), '#ffe3a0') });
    // Penny, the golden retriever, asleep by the fire. Every so often she lifts her head, looks around and wags her tail.
    add(9.2 + 1.75, () => {
      const p = P(8.95, 1.6), q = still ? 0 : t / 1000 % 22, up = Math.max(0, Math.min(1, (q - 13) / .7, (21 - q) / .9)), wag = up === 1 ? Math.sin(t / 95) > 0 ? 1 : -1 : 0;
      c.save(); c.translate(p.x, p.y); c.scale(K, K); window.FairAnimals?.draw(c, 0, 0, { animal: 'retriever', moving: false, heading: -.45, dip: 1 - up, breath: still ? 0 : (Math.sin(t / 900) + 1) / 2, look: up ? Math.sin((q - 14) * 1.1) * .7 + .35 : 0, flick: wag }); c.restore();
    });
    // Trophy case: one for every objective the club has finished.
    add(10.9 + .25, () => {
      box(c, 10.05, 0, 11.75, .62, 27, '#9a6238', '#5f3a20', '#4c2c17'); onY(c, .625, 10.13, 11.67, 7.4, 25.6, '#3a2a30'); onY(c, .63, 10.13, 11.67, 24.4, 25.6, '#ffe9b0'); onY(c, .64, 10.13, 11.67, 16, 16.8, '#c9e3e8'); onY(c, .63, 10.13, 11.67, 7.4, 8.2, '#c9e3e8'); for (const x of [10.1, 10.95]) { onY(c, .63, x + .05, x + .75, 1.4, 6, '#7a4a2a'); const q = P(x + .4, .64, 3.8); dab(c, q, -.6, -.6, 1.2, 1.2, '#e2b44a') }
      const n = Math.min(14, o.trophies || 0); for (let i = 0; i < n; i++) { const row = i % 2, k = i >> 1, x = 10.28 + k * .2, z = row ? 8.2 : 16.8, q = P(x, .64, z), g = i % 5 === 4 ? ['#dfe5e8', '#aab4b8', '#fff'] : i % 5 === 2 ? ['#d08a4c', '#a5622c', '#f0b880'] : ['#f1c94f', '#b98a22', '#fff3c4'], h = 4 + hash(i, 17) * 2.4; dab(c, q, -.9, -1, 1.9, 1, '#4a2e1a'); dab(c, q, -.3, -2.4, .7, 1.5, g[1]); dab(c, q, -1, -h, 2.1, h - 2.2, g[0]); dab(c, q, .5, -h, .6, h - 2.2, g[1]); dab(c, q, -.7, -h + .3, .5, h - 3, g[2]); if (i % 3) { dab(c, q, -1.6, -h + .5, .5, 1.5, g[1]); dab(c, q, 1.2, -h + .5, .5, 1.5, g[1]) } }
      c.save(); c.globalAlpha = .22; poly(c, [P(10.2, .65, 9), P(10.55, .65, 9), P(10.95, .65, 25), P(10.6, .65, 25)], '#ffffff'); poly(c, [P(11.0, .65, 9), P(11.1, .65, 9), P(11.5, .65, 25), P(11.4, .65, 25)], '#ffffff'); c.restore(); onY(c, .645, 10.88, 10.93, 7.4, 25.6, '#8a5a36'); glow(c, P(10.9, .7, 20), 14, .1, '#ffe9b0');
    });
    // The scale model of the property (Facilities): a green table with a building on it for each one that's built.
    add(10.95 + 3.5, () => {
      [[10.5, 3.95], [11.5, 3.95], [11.5, 2.95]].forEach(([x, y]) => box(c, x - .05, y - .05, x + .05, y + .05, 8, '#8a5a36', '#6e4426', '#5a341c')); box(c, 10.4, 2.85, 11.6, 4.05, 2.2, '#8a5a36', '#7a4a2a', '#5f3a20', 8); poly(c, [P(10.5, 2.95, 10.3), P(11.5, 2.95, 10.3), P(11.5, 3.95, 10.3), P(10.5, 3.95, 10.3)], '#8fc06a'); poly(c, [P(10.55, 3.4, 10.35), P(10.85, 3.25, 10.35), P(11.0, 3.45, 10.35), P(10.7, 3.6, 10.35)], '#6cc0d0'); line(c, P(10.9, 2.98, 10.4), P(11.25, 3.9, 10.4), '#e6d6b0', 1);
      const M = [['#b8603f', '#ecd3a5'], ['#4d647b', '#f3e9d0'], ['#729384', '#f5f0e3'], ['#5e473b', '#c28c57'], ['#3b6a57', '#e6cfa0'], ['#45535c', '#e8dfca'], ['#58bccd', '#ece0c0']]; [[10.62, 3.05], [11.1, 3.05], [11.3, 3.35], [10.65, 3.72], [11.02, 3.68], [11.32, 3.7], [10.88, 3.02]].slice(0, Math.min(7, o.built || 0)).forEach(([x, y], i) => { const [r, w] = M[i]; box(c, x, y, x + .16, y + .16, 2.4, r, w, '#b8ab8c', 10.35); box(c, x - .02, y - .02, x + .18, y + .18, 1, r, r, r, 12.75) }); [[10.6, 3.88], [11.42, 3.1], [11.05, 3.3], [11.44, 3.86], [10.98, 3.88]].forEach(([x, y]) => { const q = P(x, y, 10.4); dab(c, q, -1, -2.4, 2, 2.2, '#3f7a3a'); dab(c, q, -.7, -2.8, 1.2, 1.2, '#69a553') }); const q = P(10.52, 3.98, 10.3); dab(c, q, 0, -5, .4, 5, '#fff'); dab(c, q, .4, -5, 2.4, 1.6, '#e2705a');
    });
    // Billiards, under a green shade.
    add(9.6 + 5.2, () => {
      [[8.55, 5.95], [10.85, 5.95], [10.85, 4.65]].forEach(([x, y]) => box(c, x - .1, y - .1, x + .1, y + .1, 6, '#6e4426', '#5f3a20', '#4c2c17')); box(c, 8.4, 4.5, 11.0, 6.1, 3.4, '#8a5634', '#7a4a2a', '#5a341c', 6); poly(c, [P(8.56, 4.66, 9.5), P(10.84, 4.66, 9.5), P(10.84, 5.94, 9.5), P(8.56, 5.94, 9.5)], '#1f6a50'); poly(c, [P(8.64, 4.74, 9.6), P(10.76, 4.74, 9.6), P(10.76, 5.86, 9.6), P(8.64, 5.86, 9.6)], '#2f8a68'); [[8.6, 4.7], [9.7, 4.68], [10.8, 4.7], [8.6, 5.9], [9.7, 5.92], [10.8, 5.9]].forEach(([x, y]) => { const q = P(x, y, 9.7); c.fillStyle = '#16211d'; c.beginPath(); c.ellipse(q.x, q.y, 1.7, 1, 0, 0, 7); c.fill() });
      for (let i = 0; i < 7; i++) { const a = P(8.5 + i * .4, 6.02, 9.5); dab(c, a, -.3, -.3, .7, .6, '#f4e8c6') } const roll = still ? 0 : (t / 5200) % 1, bx = 9.0 + Math.min(1, roll * 2.4) * .9; [[10.1, 5.3, '#f2c24a'], [10.22, 5.2, '#d0453a'], [10.22, 5.4, '#2c4a78'], [10.34, 5.1, '#3e8a4a'], [10.34, 5.3, '#16211d'], [10.34, 5.5, '#e88c3a'], [9.3, 4.95, '#7d5a8c'], [bx, 5.3, '#fffdf2']].forEach(([x, y, f]) => { const q = P(x, y, 9.6); dab(c, q, -.9, -.4, 2, .9, '#1f6a50'); dab(c, q, -.9, -1.8, 1.8, 1.8, f); dab(c, q, -.6, -1.6, .6, .6, '#ffffffcc') }); line(c, P(8.6, 5.7, 10), P(9.3, 5.55, 10.4), '#e0b985', .8);
    });
    // Leaderboard on an easel by the door (Events).
    add(3.75 + 6.55, () => { const y = 6.55; line(c, P(3.35, y, 0), P(3.6, y, 24), '#7a4a2a', 1); line(c, P(4.35, y, 0), P(4.1, y, 24), '#7a4a2a', 1); onY(c, y + .01, 3.3, 4.4, 6, 23, '#fbf3dc'); onY(c, y + .015, 3.36, 4.34, 7, 22, '#24503f'); onY(c, y + .02, 3.36, 4.34, 19.4, 22, '#fbf3dc'); onY(c, y + .025, 3.5, 4.2, 20.3, 21.2, '#24503f'); for (let r = 0; r < 5; r++) { onY(c, y + .02, 3.42, 3.42 + .34 + hash(r, 3) * .16, 17.2 - r * 2.2, 18.1 - r * 2.2, '#fbf3dc'); onY(c, y + .02, 4.02, 4.12, 17.2 - r * 2.2, 18.2 - r * 2.2, r < 3 ? '#f5a08a' : '#fbf3dc'); onY(c, y + .02, 4.18, 4.28, 17.2 - r * 2.2, 18.2 - r * 2.2, '#f5d06b') } });
    // Fire bucket and extinguisher by the hearth (Disasters), and plants.
    add(8.15 + .75, () => { const p = P(8.12, .9); dab(c, p, -1.7, -7.4, 3.4, 7.4, '#d0453a'); dab(c, p, .7, -7.4, 1, 7.4, '#9c2f26'); dab(c, p, -1.2, -9.4, 2.4, 2, '#2a2a2a'); dab(c, p, -2.6, -8.6, 1.4, .7, '#2a2a2a'); dab(c, p, -1.2, -5.2, 1.7, 2, '#fff3c4') });
    add(12.9, () => { pot(c, 11.6, 1.25, 2.8); const p = P(11.6, 1.25); for (let i = 0; i < 7; i++) { const a = -2.7 + i * .38; line(c, { x: p.x, y: p.y - 8 }, { x: p.x + Math.cos(a) * 7, y: p.y - 9 + Math.sin(a) * 9 }, i % 2 ? '#69a553' : '#4f8a45', 1.3) } }); add(7.6, () => pot(c, .4, 6.95 - .15, 2.4));
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function moving(c, t, guests, out, o) {
    const A = window.FairArt;
    const LZ = o.plaque || o.plaque2 || o.plaque3 || o.plaque4 ? 39.4 : 34; // the lamps go up over the plaques
    [[P(4.05, .03, LZ), 1], [P(7.95, .03, LZ), 2], [P(.03, 3.7, 34), 3]].forEach(([p, k]) => { glow(c, { x: p.x, y: p.y + 2 }, 12, .2 + .05 * Math.sin(t / 420 + k), '#ffe3a0'); dab(c, p, -.5, -2, 1, 2, '#5a3a22'); dab(c, p, -2.5, 0, 5, 4, '#f2a33a'); dab(c, p, -1.5, 1, 2, 2, '#ffd27a'); dab(c, p, -2.8, -.4, 5.6, .8, '#5a3a22') });
    const fl = 1 + Math.sin(t / 90) * .25 + Math.sin(t / 37) * .15, fb = P(9.05, .58, 2.6); dab(c, fb, -5, -1, 10, 1.6, '#5a3a22'); dab(c, fb, -4, -2.2, 8, 1.4, '#7a4a2a');
    [[-3, 5.5, '#e8722e', 3], [0, 8.5, '#e8722e', 4.4], [3, 6, '#e8722e', 3], [-1.4, 5.2, '#f5c86f', 2.4], [1.2, 6, '#f5c86f', 2.4], [0, 3.6, '#fff3cc', 1.8]].forEach(([x, h, f, w], i) => { const H = h * (fl + Math.sin(t / 60 + i * 2) * .12); poly(c, [{ x: fb.x + x - w / 2, y: fb.y - 1.5 + x * .3 }, { x: fb.x + x + Math.sin(t / 120 + i) * .8, y: fb.y - 1.5 - H + x * .3 }, { x: fb.x + x + w / 2, y: fb.y - 1.5 + x * .3 }], f) }); glow(c, P(9.05, 1.5), 32, .12 + .04 * Math.sin(t / 70), '#f5a04a');
    for (let i = 0; i < 4; i++) { const k = (t / 2800 + i / 4) % 1, p = P(9.05 - k * .5, -.6 - k * .7, WALL + 5 + 24 + k * 34), r = 2 + k * 4; c.save(); c.globalAlpha = .7 * (1 - k); dab(c, p, -r, -r, r * 2, r * 2, '#eef0ea'); dab(c, p, -r, r * .4, r * 2, r * .6, '#d9ddd6'); c.restore() }
    const items = [], add = (d, draw) => items.push({ d, draw }); furniture(c, t, o, add);
    if (A && !o.night) add(5.0 + 1.05, () => golfer(c, A, { x: 5.0, y: 1.05, heading: Math.PI / 2 }, 3));
    if (A) for (const g of guests) add(g.x + g.y, () => golfer(c, A, g, g.variant));
    items.sort((a, b) => a.d - b.d).forEach(it => it.draw());

    // Railings along the two front edges, with a gap for the steps.
    const RX = W + .45, RY = H + .45, rail = '#f4ecd8', railL = '#e2d6bb', railR = '#d6c9ab';
    const postsY = (x0, x1) => { for (let x = x0; x <= x1 + .001; x += .3) box(c, x - .04, RY - .04, x + .04, RY + .04, 9, rail, railL, railR) }, postsX = (y0, y1) => { for (let y = y0; y <= y1 + .001; y += .3) box(c, RX - .04, y - .04, RX + .04, y + .04, 9, rail, railL, railR) };
    postsX(0, RY); box(c, RX - .09, -.1, RX + .09, RY, 1.6, rail, railL, railR, 9); postsY(-.1, 1.45); box(c, -.1, RY - .09, 1.5, RY + .09, 1.6, rail, railL, railR, 9); postsY(2.95, RX); box(c, 2.9, RY - .09, RX, RY + .09, 1.6, rail, railL, railR, 9);
    [[RX, RY], [1.5, RY], [2.9, RY], [RX, -.1], [6, RY], [9.2, RY], [RX, 3.7]].forEach(([x, y]) => { box(c, x - .12, y - .12, x + .12, y + .12, 11, '#fbf5e6', railL, railR); box(c, x - .08, y - .08, x + .08, y + .08, 1.6, '#fff', '#efe4ca', '#ddd0b2', 11) });
    // Window boxes of flowers on the rail.
    [[4.0, 5.4], [7.0, 8.4], [10.0, 11.4]].forEach(([a, b]) => { box(c, a, RY + .09, b, RY + .3, 3, '#6b4f35', '#8a5a36', '#6e4426', 5.4); for (let i = 0; i < 12; i++) { const p = P(a + .06 + i * (b - a - .1) / 12, RY + .2, 8.4); dab(c, p, -1.2, -1.8, 2.4, 2.2, i % 2 ? '#4f8a45' : '#69a553'); if (i % 2) dab(c, p, -.6, -2.8, 1.5, 1.5, ['#f7a8bf', '#fff6da', '#f5c04a'][(i >> 1) % 3]) } });
    for (let i = 0; i < 3; i++) box(c, 1.55, H + .65 + i * .3, 2.85, H + .97 + i * .3, 6.6 - i * 2.2, '#e0d0aa', '#c8b78f', '#b5a47e', -9);
    pot(c, 1.25, H + 1.0); pot(c, 3.15, H + 1.0); pot(c, W + 1.0, 1.0); pot(c, W + 1.0, 5.6);
    if (A) {
      // Bench, lamp posts, the parked cart, and a few people outside.
      for (const [x, y] of [[1.0, 9.0], [6.0, 9.4]]) { const p = P(x, y); dab(c, p, -.6, -26, 1.4, 26, '#3a4a46'); dab(c, p, -2.4, -31, 5, 5, '#ffe9a6'); dab(c, p, -3, -32, 6.2, 1.2, '#3a4a46'); dab(c, p, -1.6, -1, 3.4, 1.2, '#3a4a46') } const bp = P(8.6, 9.2); A.draw(c, 'bench', bp.x, bp.y, K, 0);
      const cp = P(7.3, 11.6); if (o.links) A.draw(c, 'caddie', cp.x, cp.y, K, 2, { action: 'rest', heading: -2.3, phase: 0 }); else A.draw(c, 'cart', cp.x, cp.y, K, 2, { action: 'park', heading: -2.3, phase: 0 });
      const fa = P(14.2, 7.0); A.draw(c, 'flag', fa.x, fa.y, K, 1); const pg = P(15.2, 8.0); if (!o.night) A.draw(c, 'golfer', pg.x, pg.y, K, 8, { action: 'address', heading: -1.2, phase: 0, club: 'putter' });
      if (!o.night) golfer(c, A, out, out.variant); [[-.5, 11.0, 2], [-3.4, 12.2, 4], [12.6, 15.0, 3], [21.4, 7.6, 1]].forEach(([x, y, v]) => { const p = P(x, y); A.draw(c, o.plant, p.x, p.y, K, v) });
    }
  }
  function flagpole(c, t) { const pole = P(5.6, -1.3); dab(c, pole, -.5, -WALL - 40, 1.5, WALL + 40, '#efe9da'); dab(c, pole, -1, -WALL - 42, 2.5, 2, '#e2b44a'); const wave = Math.sin(t / 260) * 1.5, ft = pole.y - WALL - 40; poly(c, [{ x: pole.x + 1, y: ft }, { x: pole.x + 16, y: ft + 3 + wave }, { x: pole.x + 15, y: ft + 7 + wave }, { x: pole.x + 1, y: ft + 9 }], '#d9533a'); c.fillStyle = '#b8402c'; c.fillRect(pole.x + 1, ft + 6, 14, 1.5) }

  // Things you can tap when the picture is open full size: which screen each one leads to, and where its label sits.
  const PINS = [['operations', 'Operations', 5.25, 1.9, 24], ['marketing', 'Marketing', 6.95, 2.0, 21], ['facilities', 'Facilities', 11.0, 3.45, -13, 7], ['feedback', 'Golfer feedback', 0, 6.1, 34], ['events', 'Events', 3.85, 6.55, 26], ['course-rating', 'Course rating', 10.9, 0, 41], ['objectives', 'Objectives', 11.35, .6, -1, 14], ['disaster', 'Disasters', 8.12, .9, 12], ['starvisit', 'Signed photos', .5, 0, 40, 25]];
  let shots = 0;
  function mount(canvas, opts = {}) {
    const c = canvas.getContext('2d'), FLAGS = ['atm', 'links', 'shop', 'grill', 'chef', 'policy', 'plaque', 'plaque2', 'plaque3', 'plaque4'];
    const o = { plant: opts.plant || 'oak' }; for (const k of FLAGS) o[k] = !!opts[k];
    const guests = Array.from({ length: 4 }, (_, i) => guest(i)), out = { x: OUT[0].x, y: OUT[0].y, i: 1, dir: 1, wait: 1500, heading: 0, dist: 0, variant: 6 };
    let last = performance.now(), raf = 0, size = '', dpr = 1, s = 1, big = false, pan = { x: 0, y: 0 }, room = { x: 0, y: 0 }, key = '', layers = null;
    // Small, the room fills its box. Open, it fills the screen, and a tall phone shows part of it at a time and drags.
    const fit = () => {
      const w = Math.round(canvas.clientWidth || canvas.parentElement?.clientWidth || 320), h = big ? Math.round(canvas.clientHeight) : 0, now = w + 'x' + h; if (now === size) return; size = now;
      dpr = Math.min(window.devicePixelRatio || 1, 2); const fw = w / (VW * ZK), fh = h / (VH * ZK); s = big ? Math.min(Math.max(Math.min(fw, fh), Math.min(fh * .82, fw * 2)), 7) : fw;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round((big ? h : w * VH / VW) * dpr); room = { x: Math.max(0, (VW * ZK * s - w) / 2), y: Math.max(0, (VH * ZK * s - h) / 2) }; if (!big) room = { x: 0, y: 0 }; slide(0, 0);
    };
    const slide = (dx, dy) => { pan.x = Math.max(-room.x, Math.min(room.x, pan.x + dx)); pan.y = Math.max(-room.y, Math.min(room.y, pan.y + dy)) };
    const paint = (k, f) => { const M = 128, L = document.createElement('canvas'); L.width = Math.ceil((VW + M * 2) * k); L.height = Math.ceil((VH + 70 * 2) * k); const x = L.getContext('2d'); x.imageSmoothingEnabled = false; x.setTransform(k, 0, 0, k, -(VX - M) * k, -(VY - 70) * k); f(x, o); return { L, x: VX - M, y: VY - 70 } };
    const frame = now => {
      if (!canvas.isConnected) return;
      const dt = Math.min(80, now - last); last = now; fit();
      if (opts.live) { const l = opts.live(); for (const k of ['shop', 'atm', 'grill', 'chef', 'policy']) o[k] = !!l[k]; for (const k of ['rating', 'trophies', 'built', 'awards']) o[k] = l[k] || 0; o.photos = l.photos || []; o.night = !!l.night; const n = o.night ? 0 : Math.max(3, Math.min(10, l.crowd || 4)); while (guests.length < n) guests.push(guest(guests.length)); guests.length = Math.min(guests.length, n) }
      if (!still) { step(guests, dt, o.atm, o.grill); stepOut(out, dt) }
      const k = s * dpr * ZK, cx = canvas.width / 2 - (VX + VW / 2) * k + pan.x * dpr, cy = canvas.height / 2 - (VY + VH / 2) * k + pan.y * dpr, id = [k, o.plant, ...FLAGS.map(f => +o[f]), o.rating, o.awards, (o.photos || []).map(p => p.id ||= 'sp' + ++shots)].join();
      if (id !== key) { key = id; layers = [paint(k, grounds), paint(k, house)] }
      const lay = l => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(l.L, Math.round(cx + l.x * k), Math.round(cy + l.y * k)) }, t = still ? 0 : now;
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.fillStyle = '#8fbf63'; c.fillRect(0, 0, canvas.width, canvas.height);
      lay(layers[0]); c.setTransform(k, 0, 0, k, cx, cy); flagpole(c, t); lay(layers[1]); c.setTransform(k, 0, 0, k, cx, cy); moving(c, t, guests, out, o);
      // After closing, the fire and the lamps are all that's on.
      if (o.night) { const f = P(8.2, 2.6), g = c.createRadialGradient(f.x, f.y, 10, f.x, f.y, 170); g.addColorStop(0, '#ffe6bd'); g.addColorStop(.45, '#c9a7a0'); g.addColorStop(1, '#4d5b98'); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(VX - 2000, VY - 2000, VW + 4000, VH + 4000); c.restore() }
      if (big && opts.placed) opts.placed(PINS.map(([id, label, x, y, z, mid = z * .5]) => { const p = P(x, y, z); return { id, x: (cx + p.x * k) / dpr, y: (cy + p.y * k) / dpr, my: (cy + P(x, y, mid).y * k) / dpr, r: Math.max(12, mid * 1.24) * k / dpr } }));
      if (!still || big) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return { stop: () => cancelAnimationFrame(raf), slide, open(on) { big = on; pan = { x: 0, y: 0 }; size = ''; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } };
  }
  // Penny by the fire, close up, for her posts on CymFeed.
  function closeup(canvas, o) {
    const c = canvas.getContext('2d'), k = canvas.width / 92, at = P(8.75, 1.35, 11), t = 4000; o = { photos: [], ...o }; c.save(); c.imageSmoothingEnabled = false; c.setTransform(k, 0, 0, k, canvas.width / 2 - at.x * k, canvas.height / 2 - at.y * k);
    grounds(c, o); house(c, o); moving(c, t, [], { x: OUT[0].x, y: OUT[0].y, heading: 0, dist: 0, variant: 6, wait: 1 }, o);
    if (o.night) { const f = P(8.6, 1.6), g = c.createRadialGradient(f.x, f.y, 10, f.x, f.y, 74); g.addColorStop(0, '#fff0d2'); g.addColorStop(.45, '#cfa79d'); g.addColorStop(1, '#4f5c9a'); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(-900, -900, 1800, 1800) }
    c.restore();
  }
  window.FairClubScene = Object.freeze({ mount, closeup, pins: PINS, kit: { K, ZK, P, hash, poly, box, onY, onX, line, glow, pot }, size: { width: VW, height: VH } });
})();
