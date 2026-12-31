(window.FairBuild||={})['casinoscene.js']='sig9003';
/* Inside the casino with the roof lifted off, drawn with the clubhouse cutaway's kit (clubscene.js) and the
   course's own golfers. The crowd follows last night's count, the corner table follows the stakes, a private
   club gets a wood-paneled card room, and a dark casino is empty with the lights off. */
(() => {
  'use strict';
  const { K, ZK, P, hash, poly, box, onY, onX, line, pot } = window.FairClubScene.kit;
  const W = 14, H = 10, WALL = 46, VX = -124, VY = -58, VW = 292, VH = 206, TAU = Math.PI * 2;
  const UP = -Math.PI / 2, DOWN = Math.PI / 2, LEFT = Math.PI;
  const GOLD = '#e2b44a', FELT = '#2f7d4f', CHIPS = ['#d0453a', '#3d77c4', '#f4f1e6', '#2a2a2a', '#e2b44a'];

  // Aisles between the tables. People walk along these.
  const N = { a: [2.1, 2.3], b: [7.95, 2.3], c: [12.9, 2.3], d: [2.1, 5.55], j: [6.05, 5.55], e: [7.95, 5.55], k: [9.85, 5.55], f: [12.9, 5.55], g: [2.1, 9.35], h: [6.05, 9.35], i: [9.85, 9.35] };
  const EDGES = ['ab', 'bc', 'ad', 'be', 'cf', 'dj', 'je', 'ek', 'kf', 'dg', 'jh', 'gh', 'hi', 'ki'];
  const near = p => Object.keys(N).reduce((m, k) => Math.hypot(N[k][0] - p.x, N[k][1] - p.y) < Math.hypot(N[m][0] - p.x, N[m][1] - p.y) ? k : m, 'a');
  function way(from, to) {
    const back = { [from]: null }, q = [from];
    while (q.length) { const n = q.shift(); if (n === to) break; for (const e of EDGES) { const m = e[0] === n ? e[1] : e[1] === n ? e[0] : null; if (m && !(m in back)) { back[m] = n; q.push(m) } } }
    const out = []; for (let n = to; n; n = back[n]) out.unshift({ x: N[n][0], y: N[n][1] }); return out;
  }
  const spot = (x, y, face, node) => ({ x, y, face, node });
  const around = (cx, cy, list) => list.map(([dx, dy, node]) => spot(cx + dx, cy + dy, Math.atan2(-dy, -dx), node));
  const BAR = [1.7, 2.6, 3.5, 4.4].map((x, i) => spot(x, 1.78, UP, 'a')), CASH = [spot(10.5, 1.7, UP, 'c'), spot(12.2, 1.7, UP, 'c')];
  const PUBLIC = [
    ...[0, 1, 2, 3, 4, 5, 6].map(i => spot(1.4, 2.55 + i * 1.02, LEFT, i < 2 ? 'a' : i < 5 ? 'd' : 'g')), ...BAR, ...CASH, spot(6.7, 1.75, UP, 'b'), spot(7.8, 1.6, UP, 'b'),
    spot(4.5, 4.95, UP, 'd'), spot(5.4, 4.95, UP, 'j'), spot(6.3, 4.95, UP, 'j'), spot(7.1, 4.95, UP, 'e'), spot(4.7, 2.75, DOWN, 'a'), spot(6.9, 2.75, DOWN, 'b'),
    spot(9.0, 4.95, UP, 'e'), spot(9.9, 4.95, UP, 'k'), spot(10.8, 4.95, UP, 'k'), spot(11.6, 4.95, UP, 'f'), spot(9.1, 2.72, DOWN, 'b'), spot(11.5, 2.72, DOWN, 'c'),
    ...[4.1, 7.95].flatMap(x => around(x, 7.0, [[-1.2, .95, x < 6 ? 'd' : 'j'], [-.45, 1.6, 'h'], [.5, 1.6, 'h'], [1.25, .95, x < 6 ? 'j' : 'k']]))
  ];
  const ROUND = [[5.1, 3.85], [10.4, 3.85], [4.1, 7.5], [7.95, 7.5]];
  const PRIVATE = [...BAR, ...CASH, spot(1.5, 4.2, LEFT, 'd'), spot(1.5, 6.6, LEFT, 'd'),
    ...ROUND.flatMap(([x, y], i) => around(x, y, [[-1.2, .3, i === 1 ? 'b' : i === 3 ? 'j' : i ? 'd' : 'a'], [-.45, 1.2, i < 2 ? 'j' : 'h'], [.6, 1.15, i < 2 ? (i ? 'k' : 'j') : 'h'], [1.25, .1, i === 0 ? 'b' : i === 1 ? 'c' : i === 2 ? 'j' : 'k']]))];
  // The corner table's players come and go with the stakes, not on foot.
  const CORNER = [spot(10.95, 8.3, 0), spot(12.35, 9.25, UP), spot(13.35, 8.1, LEFT), spot(11.55, 9.05, -1.1)];

  function crowd(n, spots) {
    // Spread the crowd over the room in a fixed shuffled order, so tables fill evenly.
    const order = spots.map((s, i) => [hash(i, 9), s]).sort((a, b) => a[0] - b[0]).map(r => r[1]);
    return order.slice(0, Math.min(n, spots.length - 3)).map((s, i) => ({ x: s.x, y: s.y, spot: s, heading: s.face, path: [], dist: 0, wait: 3000 + hash(i, 5) * 26000, id: i * 37 + 11 }));
  }
  function step(people, spots, dt) {
    for (const g of people) {
      const t = g.path[0];
      if (t) {
        const dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy), v = Math.min(d, dt * .0013);
        if (d > .03) { g.x += dx / d * v; g.y += dy / d * v; g.dist += v; g.heading = Math.atan2(dy, dx); g.moving = true; continue }
        g.path.shift(); if (g.path.length) continue;
        g.moving = false; g.heading = g.spot.face; g.wait = 9000 + Math.random() * 24000;
      } else if ((g.wait -= dt) <= 0) {
        const taken = new Set(people.map(o => o.spot)), open = spots.filter(s => !taken.has(s));
        if (!open.length) { g.wait = 4000; continue }
        const to = open[Math.floor(Math.random() * open.length)];
        g.path = [...way(g.spot.node || near(g), to.node || near(to)), { x: to.x, y: to.y }]; g.spot = to;
      }
    }
  }

  // ---- Drawing helpers ----
  // A soft round light, drawn once per color and stretched to fit.
  const lights = {};
  function glow(c, p, r, a, col) {
    if (!lights[col]) { const l = lights[col] = document.createElement('canvas'); l.width = l.height = 64; const x = l.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) }
    c.save(); c.globalAlpha = Math.min(1, a * 1.9); c.imageSmoothingEnabled = true; c.drawImage(lights[col], p.x - r, p.y - r * .6, r * 2, r * 1.2); c.restore();
  }
  const GLYPH = { A: '757555', B: '655656', C: '744447', E: '746447', G: '744557', H: '557555', I: '722227', O: '755557', R: '757655', S: '744717', Y: '557222', D: '655556', ' ': '000000' };
  function sign(c, text, x, z, col, y = .06) { for (const ch of text) { for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) if (Number(GLYPH[ch][r]) >> (2 - i) & 1) onY(c, y, x + i * .12, x + (i + 1) * .12 + .01, z - (r + 1) * 1.3, z - r * 1.3 + .1, col); x += .5 } }
  const ring = (cx, cy, r, z, a0 = 0, a1 = TAU, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z) });
  const chips = (c, x, y, z, n, col) => { const p = P(x, y, z); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? col : '#fff7e0'; c.fillRect(p.x - 1.5, p.y - 1 - i, 3, 1); c.fillStyle = '#00000030'; c.fillRect(p.x + .7, p.y - 1 - i, .8, 1) } };
  const card = (c, x, y, z, red, down) => { poly(c, [P(x - .1, y - .14, z), P(x + .1, y - .14, z), P(x + .1, y + .14, z), P(x - .1, y + .14, z)], down ? '#a83a35' : '#fffdf3'); if (!down) { const p = P(x, y, z); c.fillStyle = red ? '#d0453a' : '#2a2a2a'; c.fillRect(p.x - .6, p.y - .6, 1.2, 1.2) } };
  const slab = (c, shape, h, side, dark, top, rim) => { for (let z = 0; z <= h; z += 1) poly(c, shape(z, 0), z > h - 2.5 ? rim : z < 1.5 ? dark : side); poly(c, shape(h + .5, 0), rim); poly(c, shape(h + .6, .13), top) };
  const stool = (c, x, y) => { const p = P(x, y); c.fillStyle = '#3a3038'; c.fillRect(p.x - .6, p.y - 6, 1.2, 6); c.fillStyle = '#b4362c'; c.fillRect(p.x - 3, p.y - 8, 6, 2.4); c.fillStyle = '#d35a4a'; c.fillRect(p.x - 3, p.y - 8, 6, .9) };
  const figure = (c, g, kind = 'golfer', z = 0) => {
    const p = P(g.x, g.y, z), h = k => hash(g.id, k);
    c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(p.x, p.y, 5, 2.4, 0, 0, 7); c.fill();
    window.FairGolfArt.draw(c, kind, p.x, p.y, K, Math.floor(h(1) * 12), { action: 'walk', amp: g.moving ? 1 : 0, heading: g.heading, phase: g.moving ? g.dist * 1.5 : 0, carry: false, tone: Math.floor(h(2) * 900), build: Math.floor(h(3) * 6), style: [4, 5, 0, 4, 2, 4, 7, 1][Math.floor(h(4) * 8)] });
  };

  // Everything that never moves: the night outside, the floor and the walls.
  function room(c, o) {
    const priv = o.priv, A = window.FairArt;
    c.fillStyle = '#5d8f4a'; c.fillRect(VX - 400, VY - 80, VW + 800, VH + 160);
    for (let i = 0; i < 620; i++) { c.fillStyle = i % 3 ? '#55853f' : '#6b9d55'; c.fillRect(VX - 300 + hash(i, 1) * (VW + 600), VY - 30 + hash(i, 2) * (VH + 60), 2 + i % 3, 1) }
    poly(c, [P(1.3, H + .5), P(3.1, H + .5), P(3.1, H + 6), P(1.3, H + 6)], '#dcc99f');
    if (A) [[-3, -2, 0], [2.5, -4, 3], [8, -4.5, 1], [15.5, -3, 2], [18, 1, 4], [-4.5, 4, 5], [-4, 9.5, 6], [21, -4, 1], [-9, 6, 2], [-6, -2, 3], [22, 3, 5], [-10, 12, 0]].forEach(([x, y, v]) => { const p = P(x, y); A.draw(c, o.plant, p.x, p.y, K, v) });
    c.fillStyle = 'rgba(20,28,72,.62)'; c.fillRect(VX - 400, VY - 80, VW + 800, VH + 160);
    if (!o.dark) { glow(c, P(2.2, H + 2), 34, .16, '#ffd98a'); glow(c, P(2.2, H + 1.4), 20, .2, '#ffe9b0') }

    const wallL = priv ? '#6e4a30' : '#5a2440', wallR = priv ? '#7d5638' : '#6a2c4b', trim = priv ? '#c89a4e' : GOLD;
    box(c, -.3, -.3, W + .35, H + .35, 9, '#3a2a34', '#cdb98e', '#b7a27a', -9);
    // Carpet with a repeating diamond.
    const base = priv ? '#2f5a48' : '#8e2f36', alt = priv ? '#386853' : '#9b3a3f', dot = priv ? '#c0a262' : '#dfa94c';
    poly(c, [P(0, 0), P(W, 0), P(W, H), P(0, H)], base);
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { poly(c, [P(x + .5, y + .06), P(x + .94, y + .5), P(x + .5, y + .94), P(x + .06, y + .5)], alt); const p = P(x + .5, y + .5); c.fillStyle = dot; c.fillRect(p.x - 1, p.y - .5, 2, 1); const q = P(x, y); if (x && y) { c.fillStyle = '#00000022'; c.fillRect(q.x - 1, q.y - .5, 2, 1) } }
    // A plain runner from the door.
    poly(c, [P(1.7, 5.2), P(2.55, 5.2), P(2.55, H), P(1.7, H)], priv ? '#244638' : '#6f2230');
    for (const x of [1.75, 2.46]) poly(c, [P(x, 5.2), P(x + .05, 5.2), P(x + .05, H), P(x, H)], trim);

    // Walls: panels, a rail and a baseboard.
    onY(c, 0, 0, W, 0, WALL, wallR); onX(c, 0, 0, H, 0, WALL, wallL);
    for (let i = 0; i < W; i++) { onY(c, .01, i + .1, i + .9, 3.5, 14, priv ? '#6b4629' : '#5c2442'); onY(c, .01, i + .1, i + .9, 13.4, 14, priv ? '#946a44' : '#85406a') }
    for (let i = 0; i < H; i++) onX(c, .01, i + .1, i + .9, 3.5, 14, priv ? '#5d3d25' : '#4c1d36');
    onY(c, .02, 0, W, 15, 16.2, trim); onX(c, .02, 0, H, 15, 16.2, '#b98f3a'); onY(c, .02, 0, W, 0, 2, trim); onX(c, .02, 0, H, 0, 2, '#b98f3a');
     onX(c, .02, 0, H, WALL - 2, WALL, '#b98f3a');
    poly(c, [P(W, -.3), P(W, 0), P(W, 0, WALL), P(W, -.3, WALL)], '#d9c49a'); poly(c, [P(-.3, H), P(0, H), P(0, H, WALL), P(-.3, H, WALL)], '#e3cfa4');
    const T = WALL + 4;
    onY(c, 0, 0, W, WALL, T, priv ? '#4a6e58' : '#2f4f8a'); onX(c, 0, 0, H, WALL, T, priv ? '#3e5f4b' : '#274374');
    poly(c, [P(-.5, -.5, T), P(W + .2, -.5, T), P(W + .2, 0, T), P(0, 0, T), P(0, H + .2, T), P(-.5, H + .2, T)], priv ? '#5f8a70' : '#3f66ab');

    // The bar's back shelf.
    onY(c, .03, .9, 5.1, 15, 36.5, '#3b2318'); onY(c, .04, 1.05, 4.95, 16.5, 35.5, '#4d6a75');
    for (let r = 0; r < 3; r++) {
      const z = 17 + r * 6.2; onY(c, .06, 1.05, 4.95, z - .9, z, '#8a5634');
      for (let i = 0; i < 17; i++) { const x = 1.15 + i * .22, h = 3 + Math.floor(hash(i + r * 20, 3) * 3), k = ['#4f8a4a', '#c98a3e', '#d9e4ea', '#a8402f', '#5d86b8', '#e7c766'][Math.floor(hash(i, r + 7) * 6)]; onY(c, .07, x, x + .14, z, z + h, k); onY(c, .07, x + .04, x + .1, z + h, z + h + 1.3, '#efe6cf') }
    }
    // Cashier: a dark window, brass frame and sign.
    onY(c, .03, 9.6, 13.1, 13, 34, trim); onY(c, .04, 9.72, 12.98, 14, 32.8, '#2b2233'); onY(c, .05, 9.72, 12.98, 28, 32.8, '#3b2f45');
    onY(c, .05, 9.5, 13.2, 34, 43.4, '#241c2c'); sign(c, 'CASHIER', 9.66, 42.4, '#ffd774');
    // Lamps between them.
    [5.55, 9.05, 13.5].forEach(x => { const p = P(x, .05, 34); c.fillStyle = trim; c.fillRect(p.x - .7, p.y - 4, 1.4, 4); c.fillStyle = '#ffdf96'; c.fillRect(p.x - 2.6, p.y, 5.2, 4.4); c.fillStyle = '#fff6d8'; c.fillRect(p.x - 1.4, p.y + .8, 2.4, 2.4); if (!o.dark) glow(c, { x: p.x, y: p.y + 3 }, 16, .16, '#ffdf96') });
    if (priv) {
      // Bookcases and two portraits.
      for (const y0 of [1.5, 4.9]) { box(c, 0, y0, .5, y0 + 2.9, 36, '#7e5030', '#5a3820', '#4a2e1a'); for (let r = 0; r < 4; r++) { onX(c, .51, y0 + .12, y0 + 2.78, 2 + r * 8.5, 9.4 + r * 8.5, '#2e1c10'); for (let i = 0; i < 15; i++) { const y = y0 + .18 + i * .17, h = 4.6 + hash(i + r * 16, y0) * 2.4; onX(c, .52, y, y + .13, 2 + r * 8.5, 2 + r * 8.5 + h, ['#a8402f', '#3f6f9e', '#d8b35a', '#4f7a4a', '#7a4a6a', '#d9cfb4'][Math.floor(hash(i, r + y0) * 6)]) } } }
      onY(c, .03, 6.3, 8.4, 19, 39, trim); onY(c, .04, 6.45, 8.25, 20.5, 37.5, '#8fc3d8'); onY(c, .045, 6.45, 8.25, 20.5, 28, '#6fa34f'); onY(c, .05, 7.3, 7.36, 26, 34, '#f4f1e6'); onY(c, .05, 7.36, 7.75, 31, 34, '#d0453a'); onY(c, .05, 6.6, 7.05, 23, 25, '#e8d49a');
    }
    // Raised corner for the big table.
    box(c, 10.35, 6.25, W - .1, H - .1, 3, priv ? '#24463a' : '#4a2352', trim, '#b98f3a');
    poly(c, [P(10.6, 6.5, 3), P(W - .35, 6.5, 3), P(W - .35, H - .35, 3), P(10.6, H - .35, 3)], priv ? '#2c5546' : '#5b2c65');
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) { const p = P(11.1 + x, 7 + y, 3); c.fillStyle = trim; c.fillRect(p.x - 1, p.y - .5, 2, 1) }
  }

  // ---- The games. Each returns its floor space for sorting and a draw function. ----
  const wood = priv => priv ? ['#6b4326', '#4a2c18', '#8f5d36'] : ['#7a3f26', '#542917', '#a5623a'];
  const roulette = (c, t, priv) => ({ r: [4.1, 3.2, 7.5, 4.5], draw() {
    const [side, dark, rim] = wood(priv), z = 11.6;
    box(c, 4.3, 3.4, 7.3, 4.35, 8, dark, side, dark); box(c, 4.1, 3.2, 7.5, 4.5, 3, rim, side, dark, 8); poly(c, [P(4.25, 3.33, z), P(7.36, 3.33, z), P(7.36, 4.37, z), P(4.25, 4.37, z)], FELT);
    // Betting grid.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = 5.45 + i * .2, y = 3.45 + j * .2; poly(c, [P(x, y, z), P(x + .17, y, z), P(x + .17, y + .17, z), P(x, y + .17, z)], (i + j) % 2 ? '#c23b32' : '#22222a') }
    for (let i = 0; i < 3; i++) poly(c, [P(5.45 + i * .6, 4.08, z), P(6.0 + i * .6, 4.08, z), P(6.0 + i * .6, 4.27, z), P(5.45 + i * .6, 4.27, z)], ['#c23b32', '#3f9563', '#22222a'][i]);
    poly(c, [P(5.28, 3.45, z), P(5.42, 3.45, z), P(5.42, 4.02, z), P(5.28, 4.02, z)], '#3f9563');
    // The wheel, with the ball running the other way.
    poly(c, ring(4.8, 3.86, .52, z + 1), '#4a2414'); poly(c, ring(4.8, 3.86, .46, z + 1.6), '#a5623a');
    for (let i = 0; i < 18; i++) { const a = t / 1500 + i * TAU / 18; poly(c, [P(4.8, 3.86, z + 1.7), ...ring(4.8, 3.86, .4, z + 1.7, a, a + TAU / 18, 2)], i === 0 ? '#3f9563' : i % 2 ? '#c23b32' : '#22222a') }
    poly(c, ring(4.8, 3.86, .22, z + 1.8), '#8a4a2a'); const hub = P(4.8, 3.86, z + 2); c.fillStyle = GOLD; c.fillRect(hub.x - 1, hub.y - 3, 2, 3.4);
    const run = (t / 9000) % 1, a = -t / (run < .6 ? 260 : 1e9) - (run < .6 ? 0 : 2), b = P(4.8 + Math.cos(a) * .43, 3.86 + Math.sin(a) * .43, z + 2.4); c.fillStyle = '#fff'; c.fillRect(b.x - .8, b.y - .8, 1.6, 1.6);
    const round = Math.floor(t / 9000); for (let i = 0; i < 7; i++) chips(c, 5.5 + hash(i, round) * 1.6, 3.5 + hash(i, round + 3) * .7, z, 1 + Math.floor(hash(i, 8) * 4), CHIPS[i % 5]);
  } });
  const craps = (c, t) => ({ r: [8.6, 3.15, 12.1, 4.5], draw() {
    const [side, dark, rim] = wood(false), z = 10;
    box(c, 8.8, 3.35, 11.9, 4.35, 8, dark, side, dark); box(c, 8.6, 3.15, 12.1, 4.5, 6.5, rim, '#8a4a2c', side, 8);
    // Looking down into the tub: far walls, then the felt.
    poly(c, [P(8.76, 3.3, 14.5), P(11.94, 3.3, 14.5), P(11.94, 4.36, 14.5), P(8.76, 4.36, 14.5)], '#1f5a38');
    c.save(); c.beginPath(); [P(8.76, 3.3, 14.5), P(11.94, 3.3, 14.5), P(11.94, 4.36, 14.5), P(8.76, 4.36, 14.5)].forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.clip();
    poly(c, [P(8.76, 3.3, z), P(11.94, 3.3, z), P(11.94, 4.8, z), P(8.76, 4.8, z)], FELT);
    for (const [x0, x1] of [[8.95, 10.2], [10.5, 11.75]]) { const q = [P(x0, 3.45, z), P(x1, 3.45, z), P(x1, 3.85, z), P(x0, 3.85, z)]; q.forEach((p, i) => line(c, p, q[(i + 1) % 4], '#f3e9b8', .5)); for (let i = 1; i < 5; i++) { const x = x0 + (x1 - x0) * i / 5; line(c, P(x, 3.45, z), P(x, 3.85, z), '#f3e9b8', .4) } line(c, P(x0, 4.0, z), P(x1, 4.0, z), '#f2c24a', .6) }
    c.restore();
    const n = Math.floor(t / 5200), k = (t / 5200) % 1, f = Math.min(1, k / .16);
    for (let i = 0; i < 2; i++) { const x = 11.6 - f * (1.9 + hash(n, i) * .9) + i * .1, y = 4.2 - f * (.3 + hash(n, i + 4) * .25) + i * .12, hop = Math.abs(Math.sin(f * Math.PI * 2)) * 8 * (1 - f), p = P(x, y, z + hop + (1 - f) * 6); if (k < .9) { c.fillStyle = '#fff'; c.fillRect(p.x - 1.3, p.y - 2.4, 2.6, 2.6); c.fillStyle = '#c23b32'; c.fillRect(p.x - .4, p.y - 1.5, .9, .9) } }
    for (let i = 0; i < 6; i++) chips(c, 9.1 + i * .5, 3.62, z, 1 + Math.floor(hash(i, n) * 3), CHIPS[(i + n) % 5]);
    for (let i = 0; i < 8; i++) chips(c, 8.85 + i * .42, 4.44, 14.5, 1 + Math.floor(hash(i, 2) * 3), CHIPS[i % 5]);
  } });
  const blackjack = (c, t, cx, cy, seed) => ({ r: [cx - 1.1, cy - .35, cx + 1.1, cy + 1.05], draw() {
    const [side, dark, rim] = wood(false), z = 11, shape = (h, inset) => [P(cx - 1.12 + inset, cy - .35 + inset * .7, h), P(cx + 1.12 - inset, cy - .35 + inset * .7, h), ...ring(cx, cy - .1, 1.12 - inset, h, 0, Math.PI, 16)];
    slab(c, shape, 10.5, side, dark, FELT, rim);
    const arc = ring(cx, cy - .1, .55, z + .2, .25, Math.PI - .25, 10); for (let i = 1; i < arc.length; i++) line(c, arc[i - 1], arc[i], '#f3e9b8', .5);
    box(c, cx - .42, cy - .28, cx + .3, cy - .12, 1, '#2a2a2a', '#2a2a2a', '#2a2a2a', z); for (let i = 0; i < 5; i++) chips(c, cx - .34 + i * .14, cy - .18, z + 1, 2, CHIPS[i]);
    box(c, cx + .6, cy - .3, cx + .85, cy - .08, 3, '#3a3a42', '#26262c', '#1e1e24', z);
    const round = Math.floor(t / 8000 + seed), k = (t / 8000 + seed) % 1;
    for (let i = 0; i < 4; i++) { const a = .42 + i * .75, x = cx + Math.cos(a) * .78, y = cy - .1 + Math.sin(a) * .78, got = Math.min(3, Math.floor(k * 14 - i)); if (k < .93) for (let j = 0; j < Math.max(0, got); j++) card(c, x - .06 + j * .1, y - .04 - j * .05, z + .3 + j * .2, hash(i + j, round) < .5); chips(c, x * .75 + cx * .25, y * .75 + cy * .25, z, 1 + Math.floor(hash(i, round) * 4), CHIPS[(i + round) % 5]) }
    if (k > .3 && k < .93) { card(c, cx - .08, cy + .1, z + .3, hash(9, round) < .5); card(c, cx + .12, cy + .1, z + .3, true, k < .75) }
  } });
  const poker = (c, t, cx, cy, seed, z0 = 0, live = true, top = FELT) => ({ r: [cx - .9, cy - .9, cx + .9, cy + .9], draw() {
    const [side, dark, rim] = wood(true), z = 11 + z0, shape = (h, inset) => ring(cx, cy, .92 - inset, h + z0);
    for (let h = 0; h < 8; h++) poly(c, ring(cx, cy, .38, h + z0, 0, TAU, 14), dark);
    for (let h = 8; h <= 10; h++) poly(c, shape(h, 0), side); poly(c, shape(10.6, 0), rim); poly(c, shape(10.8, .13), top);
    if (!live) return;
    const round = Math.floor(t / 9500 + seed), k = (t / 9500 + seed) % 1;
    for (let i = 0; i < Math.min(5, Math.floor(k * 9)); i++) card(c, cx - .32 + i * .16, cy - .06, z, hash(i, round) < .5);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + .5, x = cx + Math.cos(a) * .62, y = cy + Math.sin(a) * .62; card(c, x - .06, y, z, 1, true); card(c, x + .05, y + .03, z, 1, true); chips(c, x + Math.sin(a) * .22, y - Math.cos(a) * .22, z, 2 + Math.floor(hash(i, round) * 5), CHIPS[i]) }
    for (let i = 0; i < 1 + k * 5; i++) chips(c, cx - .15 + hash(i, round) * .35, cy + .18 + hash(i, round + 1) * .16, z, 2, CHIPS[i % 5]);
  } });
  const slot = (c, t, i, on, dark) => ({ r: [0, 2.12 + i * 1.02, .85, 2.98 + i * 1.02], draw() {
    const y = 2.12 + i * 1.02, col = [['#c23b32', '#8f2a26'], ['#3d77c4', '#2c5896'], ['#e0a53a', '#a8762a'], ['#3e8a5a', '#2c6641']][i % 4], y1 = y + .86, X = .72;
    box(c, .05, y, .85, y1, 9, col[1], '#3a2a34', col[1]); box(c, .05, y, X, y1, 25, col[0], '#3a2a34', col[1], 0); poly(c, [P(.85, y, 9), P(.85, y1, 9), P(X, y1, 11.5), P(X, y, 11.5)], '#efe2bd');
    [.18, .4, .62].forEach((d, j) => { const p = P(.8, y + d, 10); c.fillStyle = ['#d0453a', '#f2c24a', '#3e8a4a'][j]; c.fillRect(p.x - .8, p.y - .8, 1.6, 1.2) });
    onX(c, X + .01, y + .08, y1 - .08, 12.5, 20, dark ? '#20242e' : '#fff4d0');
    const beat = Math.floor(t / 90), cyc = (t / 6200 + hash(i, 6)) % 1, n = Math.floor(t / 6200 + hash(i, 6)), hit = on && !dark && hash(i, n) < .16 && cyc > .5;
    if (!dark) for (let j = 0; j < 3; j++) { const spin = on && cyc < .22 + j * .12, v = hit ? 2 : Math.floor(hash(i * 5 + j, spin ? beat : n) * 4), yy = y + .13 + j * .21; onX(c, X + .015, yy, yy + .18, 13, 19.5, '#fff'); onX(c, X + .02, yy + .04, yy + .14, spin ? 13.5 : 14.6, spin ? 19 : 18, ['#d0453a', '#3e8a4a', '#f0b429', '#3d77c4'][v]) }
    // Lit topper with a blinking lamp.
    const flash = hit && Math.floor(t / 140) % 2; box(c, .12, y + .06, .6, y1 - .06, 6, dark ? '#4a4450' : flash ? '#fff' : '#ffe08a', '#3a2a34', dark ? '#3a3440' : flash ? '#fff3b0' : '#f0b429', 25);
    const lamp = P(.36, y + .43, 31); c.fillStyle = dark ? '#5a5460' : (Math.floor(t / 420) + i) % 2 ? '#ff6a52' : '#ffd774'; c.fillRect(lamp.x - 1.2, lamp.y - 2.4, 2.4, 2.6);
    const arm = P(X - .1, y1 + .03, 15), pull = on && cyc < .06 ? 5 : 0; c.fillStyle = '#c8ccd0'; c.fillRect(arm.x - .5, arm.y - 6 + pull, 1, 7 - pull); c.fillStyle = '#d0453a'; c.fillRect(arm.x - 1.3, arm.y - 8 + pull, 2.6, 2.4);
    if (!dark) glow(c, P(1, y + .45, 14), 9, hit ? .3 : .1, '#ffe08a');
    if (hit) for (let j = 0; j < 7; j++) { const q = ((cyc - .5) * 5 + j / 7) % 1, p = P(1 + q * .3, y + .2 + hash(j, n) * .5, 12 * (1 - q * q)); c.fillStyle = '#f2c24a'; c.fillRect(p.x - .8, p.y - .8, 1.6, 1.6) }
  } });

  function wheel(c, t, dark) {
    // The money wheel on the back wall: spins, slows, stops.
    const cx = 7.25, z = 26, R = 13, at = (a, r) => P(cx + Math.cos(a) * r / 11.6, .12, z + Math.sin(a) * r), n = Math.floor(t / 11000), k = (t / 11000) % 1, e = 1 - (1 - Math.min(1, k / .7)) ** 3, turn = dark ? .2 : hash(n, 1) * TAU + e * TAU * 4;
    onY(c, .05, cx - .16, cx + .16, 0, z, '#4a2414');
    const disc = (r, col) => poly(c, Array.from({ length: 30 }, (_, i) => at(i * TAU / 30, r)), col);
    disc(R + 1.8, dark ? '#8a6e34' : GOLD); disc(R + .6, '#3a1f2c');
    for (let i = 0; i < 16; i++) { const a = -turn + i * TAU / 16; poly(c, [at(0, 0), at(a, R), at(a + TAU / 32, R), at(a + TAU / 16, R)], ['#d0453a', '#f4f1e6', '#3d77c4', '#f2c24a'][i % 4]) }
    disc(3.4, GOLD); disc(1.6, '#8a4a2a');
    const p = at(Math.PI / 2, R + 2.6); poly(c, [{ x: p.x - 1.8, y: p.y - 2.5 }, { x: p.x + 1.8, y: p.y - 2.5 }, { x: p.x, y: p.y + 2.8 }], '#fff7e0');
    if (!dark) for (let i = 0; i < 14; i++) { const b = at(i * TAU / 14, R + 1.2); c.fillStyle = (Math.floor(t / 220) + i) % 2 ? '#fffbe2' : '#e8872e'; c.fillRect(b.x - .7, b.y - .7, 1.4, 1.4) }
  }

  // Back to front for boxes on a floor: a goes first when it's wholly behind b on one axis and not in front on the other.
  function inOrder(items) {
    const out = [], seen = new Set(), before = (a, b) => { const p = a.r[2] <= b.r[0] || a.r[3] <= b.r[1], q = b.r[2] <= a.r[0] || b.r[3] <= a.r[1]; return p !== q ? p : !p && a.r[0] + a.r[2] + a.r[1] + a.r[3] < b.r[0] + b.r[2] + b.r[1] + b.r[3] };
    const visit = b => { if (seen.has(b)) return; seen.add(b); for (const a of items) if (a !== b && !seen.has(a) && before(a, b)) visit(a); out.push(b) };
    items.sort((a, b) => a.r[0] + a.r[1] + a.r[2] + a.r[3] - b.r[0] - b.r[1] - b.r[2] - b.r[3]).forEach(visit); return out;
  }

  function scene(c, t, people, o) {
    const { priv, dark } = o, items = [], add = it => items.push(it), body = (g, kind, z) => add({ r: [g.x - .22, g.y - .22, g.x + .22, g.y + .22], draw: () => figure(c, g, kind, z) });
    const staff = (x, y, id, face = DOWN, z = 0) => { if (!dark) body({ x, y, id, heading: face, t: t / 3000 + id * .3 }, 'dealer', z) };
    // Bar sign and money wheel hang on the wall.
    const lit = !dark && (t % 7000 > 260 || t % 7000 < 90); 
    if (!priv) { wheel(c, t, dark); if (!dark) glow(c, P(7.25, .2, 26), 24, .1, '#ffd774') }
    // Marquee bulbs running along the top of both walls.
    if (!dark && !priv) { for (let i = 0; i < W * 2; i++) { const p = P(i / 2 + .25, 0, WALL + 2); c.fillStyle = (i + Math.floor(t / 260)) % 3 ? '#ffe9a8' : '#c98a3e'; c.fillRect(p.x - .9, p.y - .9, 1.8, 1.8) } for (let i = 0; i < H * 2; i++) { const p = P(0, i / 2 + .25, WALL + 2); c.fillStyle = (i + 900 - Math.floor(t / 260) % 900) % 3 ? '#ffe9a8' : '#c98a3e'; c.fillRect(p.x - .9, p.y - .9, 1.8, 1.8) } }

    staff(3.0, .62, 3); staff(11.4, .5, 8);
    add({ r: [1, .85, 5, 1.4], draw() {
      const [side, dk, rim] = wood(priv); box(c, 1, .9, 5, 1.32, 11, side, side, dk); for (let i = 0; i < 6; i++) onY(c, 1.33, 1.1 + i * .65, 1.62 + i * .65, 2.5, 9, dk); box(c, .92, .82, 5.08, 1.42, 1.6, rim, side, dk, 11);
      [[1.6, '#f0b429'], [2.4, '#d0453a'], [3.6, '#9fd8ee'], [4.4, '#f0b429']].forEach(([x, k]) => { const p = P(x, 1.15, 12.6); c.fillStyle = '#e8f2f4'; c.fillRect(p.x - 1.1, p.y - 3.6, 2.2, 3.6); c.fillStyle = k; c.fillRect(p.x - 1.1, p.y - 2.6, 2.2, 2.4) });
      const n = P(3, .85, 30); if (lit) glow(c, { x: n.x, y: n.y }, 26, .05, '#ffb0c8');
    } });
    if (!dark || priv) [1.7, 2.6, 3.5, 4.4].forEach(x => add({ r: [x - .1, 1.5, x + .1, 1.55], draw: () => stool(c, x, 1.55) }));
    add({ r: [9.6, .85, 13.1, 1.3], draw() {
      const [side, dk, rim] = wood(priv); box(c, 9.6, .85, 13.1, 1.25, 12, side, side, dk); for (let i = 0; i < 5; i++) onY(c, 1.26, 9.7 + i * .68, 10.25 + i * .68, 2.5, 10, dk); box(c, 9.52, .78, 13.18, 1.34, 1.4, rim, side, dk, 12);
      for (let x = 9.7; x <= 13.05; x += .28) { if (x > 11 && x < 11.8) continue; onY(c, 1.05, x, x + .06, 13.4, 31, GOLD) } onY(c, 1.05, 9.6, 13.1, 30.4, 32, GOLD); onY(c, 1.05, 9.6, 13.1, 21, 21.8, '#b98f3a');
      [10.1, 12.5].forEach((x, i) => { for (let j = 0; j < 3; j++) chips(c, x + j * .16, 1.16, 13.4, 3 + (i + j) % 3, CHIPS[(i * 2 + j) % 5]) });
    } });
    if (!priv) {
      for (let i = 0; i < 7; i++) add(slot(c, t, i, people.some(g => !g.moving && g.x < 1.6 && Math.abs(g.y - 2.55 - i * 1.02) < .2), dark));
      const still = dark ? 0 : t; add(roulette(c, still, priv)); add(craps(c, dark ? 5000 : t)); add(blackjack(c, dark ? 7600 : t, 4.1, 7.0, 0)); add(blackjack(c, dark ? 7600 : t, 7.95, 7.0, .45));
      staff(5.8, 2.82, 21); staff(10.3, 2.78, 34); staff(4.1, 6.3, 47); staff(7.95, 6.3, 58);
    } else ROUND.forEach(([x, y], i) => { add(poker(c, t, x, y, i * .27, 0, !dark)); staff(x, y - 1.2, 21 + i * 13) });

    // The corner table: roped off at low stakes, busy at high ones.
    const Z = 3, big = dark ? 0 : { low: 0, medium: 2, high: 4 }[o.stakes] ?? 2;
    add(poker(c, t, 12.15, 8.1, .6, Z, big > 0, priv ? '#7d2f3a' : '#2f5a9e'));
    if (big) { staff(12.05, 6.95, 71, DOWN, Z); CORNER.slice(0, big).forEach((s, i) => body({ x: s.x, y: s.y, heading: s.face, id: 300 + i * 17, t: t / 3400 + i * .3 }, i === 0 && o.stakes === 'high' ? 'vip' : 'golfer', Z)); glow(c, P(12.15, 8.1, 3), 34, .1, '#ffe08a') }
    const posts = [[10.4, 6.35], [10.4, 7.45], [10.4, 8.55], [10.4, 9.7]], open = big > 0;
    posts.forEach(([x, y], i) => add({ r: [x - .06, y - .06, x + .06, y + .06], draw() {
      const next = posts[i + 1]; if (next && !(open && i === 1)) { const a = P(x, y, Z + 9.5), b = P(next[0], next[1], Z + 9.5); c.strokeStyle = '#b4362c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 6, b.x, b.y); c.stroke() }
      const p = P(x, y, Z); c.fillStyle = GOLD; c.fillRect(p.x - .7, p.y - 10, 1.4, 10); c.fillRect(p.x - 1.5, p.y - 11.5, 3, 2.2); c.fillRect(p.x - 2, p.y - .8, 4, 1.4)
    } }));
    [[13.5, 5.3], [.5, 9.6], [8.9, .55], [5.6, .55]].forEach(([x, y]) => add({ r: [x - .2, y - .2, x + .2, y + .2], draw: () => pot(c, x, y, 3) }));
    if (priv) [[1.0, 4.0], [1.0, 8.6]].forEach(([x, y]) => add({ r: [x - .3, y - .3, x + .3, y + .3], draw() { box(c, x - .3, y - .3, x + .3, y + .3, 5, '#7d2f3a', '#6a2630', '#571f28'); box(c, x - .4, y - .3, x - .2, y + .3, 12, '#94404a', '#6a2630', '#571f28') } }));
    if (!dark) people.forEach(g => { g.t = t / 3200 + g.id * .07; body(g) });
    inOrder(items).forEach(it => it.draw());

    // Warm pools of light over the tables, then a low gold rail along the open edges with a gap for the door.
    if (!dark) (priv ? ROUND : [[5.8, 3.9], [10.3, 3.9], [4.1, 7.4], [7.95, 7.4]]).forEach(([x, y]) => glow(c, P(x, y, 10), 32, .07, '#ffe9b0'));
    const X = W + .1, Y = H + .1, edge = (x0, y0, x1, y1) => box(c, x0, y0, x1, y1, 5, GOLD, '#c99a3a', '#a87c2c');
    edge(X, 0, X + .14, Y + .14); edge(0, Y, 1.35, Y + .14); edge(2.95, Y, X + .14, Y + .14);
    box(c, 1.4, H + .35, 2.9, H + .85, 5, '#cdb98e', '#bda878', '#a8946a', -9);
    if (dark) { c.fillStyle = 'rgba(14,18,46,.66)'; c.fillRect(VX - 400, VY - 80, VW + 800, VH + 160) }
  }

  // live() returns {priv, dark, stakes, guests, plant} and is read every frame.
  function mount(canvas, live) {
    const c = canvas.getContext('2d'), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, bg = document.createElement('canvas');
    let last = performance.now(), key = '', set = '', people = [], spots = PUBLIC, cssW = 0, dpr = 1, k = 1, cx = 0, cy = 0;
    const frame = now => {
      if (!canvas.isConnected) return;
      const dt = Math.min(80, now - last), o = live(), w = Math.round(canvas.clientWidth); last = now;
      if (w) {
        if (w !== cssW) { cssW = w; dpr = Math.min(window.devicePixelRatio || 1, 2); const h = Math.min(Math.round(w * VH / VW), 400), s = Math.min(w / VW, h / VH); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); k = s * dpr; cx = canvas.width / 2 - (VX + VW / 2) * k; cy = canvas.height / 2 - (VY + VH / 2) * k; key = '' }
        const nextSet = [o.priv, o.guests].join(); if (nextSet !== set) { set = nextSet; spots = o.priv ? PRIVATE : PUBLIC; people = crowd(Math.max(5, Math.round(o.guests / (o.priv ? 3.6 : 4.6))), spots) }
        const nextKey = [o.priv, o.dark, o.plant].join(); if (nextKey !== key) { key = nextKey; bg.width = canvas.width; bg.height = canvas.height; const b = bg.getContext('2d'); b.imageSmoothingEnabled = false; b.setTransform(k, 0, 0, k, cx, cy); room(b, o); if (!o.dark) sign(b, 'BOGEY BAR', .85, 45.2, o.priv ? '#ffd774' : '#ff9ab8') }
        if (!still && !o.dark) step(people, spots, dt);
        c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(bg, 0, 0); c.setTransform(k, 0, 0, k, cx, cy); scene(c, still ? 4000 : now, people, o);
      }
      if (still) setTimeout(() => requestAnimationFrame(frame), 600); else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  window.FairCasinoScene = Object.freeze({ mount });
})();
