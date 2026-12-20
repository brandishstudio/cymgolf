/* Animated clubhouse cutaway for the Clubhouse screen, drawn in the game's own isometric pixel style.
   Golfers wander between the pro shop, the front desk, the lounge and the fireplace. */
(() => {
  'use strict';
  const W = 9, H = 6, WALL = 40, TW = 32, TH = 16;
  const CW = 312, CH = 228;
  let ox = 0, oy = 0;
  const P = (x, y, z = 0) => ({ x: ox + (x - y) * TW / 2, y: oy + (x + y) * TH / 2 - z });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function poly(c, pts, fill, stroke) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(Math.round(p.x), Math.round(p.y)) : c.moveTo(Math.round(p.x), Math.round(p.y))); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill() }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke() }
  }
  // An isometric box from (x0,y0) to (x1,y1), z0 to z0+h. Draws the top and the two faces toward the viewer.
  function box(c, x0, y0, x1, y1, h, top, left, right, z0 = 0) {
    poly(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], left);
    poly(c, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], right);
    poly(c, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], top);
  }
  // A flat rectangle on the back wall that runs along y=0 (from x0 to x1, z0 to z1), nudged off the wall.
  const onBackX = (c, x0, x1, z0, z1, fill) => poly(c, [P(x0, 0.02, z0), P(x1, 0.02, z0), P(x1, 0.02, z1), P(x0, 0.02, z1)], fill);
  const onBackY = (c, y0, y1, z0, z1, fill) => poly(c, [P(0.02, y0, z0), P(0.02, y1, z0), P(0.02, y1, z1), P(0.02, y0, z1)], fill);

  const SPOTS = [
    { x: 1.3, y: 1.6, face: Math.PI, name: 'shop' }, { x: 1.3, y: 3.0, face: Math.PI, name: 'shop' },
    { x: 4.1, y: 2.2, face: -Math.PI / 2, name: 'desk' }, { x: 3.4, y: 2.3, face: -Math.PI / 2, name: 'desk' },
    { x: 5.4, y: 4.6, face: -Math.PI / 2, name: 'lounge' }, { x: 6.9, y: 4.5, face: -Math.PI / 2, name: 'lounge' },
    { x: 7.4, y: 1.4, face: -Math.PI / 2, name: 'fire' }, { x: 2.0, y: 4.6, face: Math.PI / 2, name: 'bags' },
    { x: 3.0, y: 5.4, face: Math.PI / 2, name: 'door' }
  ];
  const ATM_SPOT = { x: 5.85, y: 1.05, face: -Math.PI / 2, name: 'atm' };
  function makeGuests(n) {
    const gs = [];
    for (let i = 0; i < n; i++) {
      const s = SPOTS[(i * 3) % SPOTS.length];
      gs.push({ x: s.x, y: s.y, tx: s.x, ty: s.y, wait: 800 + i * 900, heading: s.face, dist: 0, variant: (i * 5 + 1) % 12, spot: s });
    }
    return gs;
  }
  function pick(g, guests) {
    const taken = new Set(guests.filter(o => o !== g).map(o => o.spot));
    const spots = scene.atm ? SPOTS.concat(ATM_SPOT) : SPOTS;
    const open = spots.filter(s => s !== g.spot && !taken.has(s));
    const s = open[Math.floor(Math.random() * open.length)] || g.spot;
    g.spot = s; g.tx = s.x + (Math.random() - .5) * .3; g.ty = s.y + (Math.random() - .5) * .3;
  }
  function step(guests, dt) {
    for (const g of guests) {
      const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy);
      if (d > .04) {
        const v = Math.min(d, dt * .0011);
        g.x += dx / d * v; g.y += dy / d * v; g.dist += v; g.heading = Math.atan2(dy, dx); g.moving = true;
      } else if (g.moving) { g.moving = false; g.heading = g.spot.face; g.wait = 1800 + Math.random() * 4200 }
      else if ((g.wait -= dt) <= 0) pick(g, guests);
    }
  }

  function scene(c, t, guests, opts) {
    const A = window.FairArt, o = opts;
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    // Grass with a little dither, flowers and the path to the door.
    c.fillStyle = '#8fbf63'; c.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 140; i++) { c.fillStyle = i % 3 ? '#86b75a' : '#9ccb6e'; c.fillRect((i * 97) % CW, (i * 53) % CH, 3 + (i % 3), 1) }
    const door = P(3.1, H), d2 = P(2.4, H);
    poly(c, [d2, door, { x: door.x + 30, y: CH }, { x: d2.x - 34, y: CH }], '#d8c39a');
    for (let i = 0; i < 6; i++) { c.fillStyle = '#c7b086'; c.fillRect(d2.x - 20 + i * 9, door.y + 12 + i * 7, 6, 2) }
    if (A) [[18, 120, 0], [296, 112, 1], [26, 222, 2], [292, 224, 3]].forEach(([x, y, v]) => A.draw(c, opts.plant, x, y, 1, v));
    // Stone foundation under the floor, on the two faces toward the viewer.
    box(c, 0, 0, W, H, 10, '#a59a86', '#8d8370', '#b3a892', -10);
    c.fillStyle = '#7b7262';
    for (let i = 0; i <= W * 2; i++) { const p = P(i / 2, H, -5); c.fillRect(p.x, p.y, 1, 1) }
    // Wooden floor, plank by plank.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      poly(c, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], (x + y) % 2 ? '#a8714a' : '#b07a51');
      const a = P(x, y + .5), b = P(x + 1, y + .5); c.strokeStyle = '#94603e'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    // Lounge rug.
    poly(c, [P(4.6, 3.1), P(7.6, 3.1), P(7.6, 5.0), P(4.6, 5.0)], '#3f6a7a');
    poly(c, [P(4.8, 3.3), P(7.4, 3.3), P(7.4, 4.8), P(4.8, 4.8)], '#4d7f8a');
    for (let i = 0; i < 5; i++) { const a = P(5 + i * .5, 3.3), b = P(5 + i * .5, 4.8); c.strokeStyle = '#3a5f6a'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke() }

    // Back walls with a wainscot, windows, pictures and lamps.
    poly(c, [P(0, 0), P(W, 0), P(W, 0, WALL), P(0, 0, WALL)], '#efe2c4');
    poly(c, [P(0, 0), P(0, H), P(0, H, WALL), P(0, 0, WALL)], '#e2d1ad');
    onBackX(c, 0, W, 0, 9, '#8a5a3a'); onBackY(c, 0, H, 0, 9, '#7c5034');
    onBackX(c, 0, W, 9, 10.5, '#6b4129'); onBackY(c, 0, H, 9, 10.5, '#5f3a24');
    // windows
    [[2.6, 3.6]].forEach(([a, b]) => { onBackX(c, a, b, 16, 32, '#5f4a3a'); onBackX(c, a + .08, b - .08, 17.5, 30.5, '#bfe3ef'); onBackX(c, a + .08, (a + b) / 2 - .03, 17.5, 30.5, '#d7eff5') });
    [[1.6, 2.7], [3.6, 4.7]].forEach(([a, b]) => { onBackY(c, a, b, 16, 32, '#5f4a3a'); onBackY(c, a + .08, b - .08, 17.5, 30.5, '#a9d4e2') });
    // pictures of the course
    [[4.6, 5.8], [8.1, 8.8]].forEach(([a, b]) => { onBackX(c, a, b, 20, 30, '#7b5532'); onBackX(c, a + .07, b - .07, 21.2, 28.8, '#9cc77a'); onBackX(c, a + .07, b - .07, 25.5, 28.8, '#bfe0f0') });
    onBackY(c, 4.9, 5.7, 20, 29, '#7b5532'); onBackY(c, 4.97, 5.63, 21, 28, '#9cc77a');
    // fireplace on the back wall near the right, with a flickering fire
    box(c, 6.4, 0, 7.9, .55, 30, '#b5aa98', '#9b907e', '#a89d8a');
    box(c, 6.3, 0, 8.0, .62, 3, '#8d8370', '#7b7262', '#857b68', 30);
    const fp = [P(6.75, .56, 3), P(7.55, .56, 3), P(7.55, .56, 15), P(6.75, .56, 15)]; poly(c, fp, '#2b2018');
    const fl = 1 + Math.sin(t / 90) * .25 + Math.sin(t / 37) * .15, base = P(7.15, .56, 4);
    c.fillStyle = '#e8722e'; c.fillRect(base.x - 7, base.y - 7 * fl, 14, 7 * fl);
    c.fillStyle = '#f5c86f'; c.fillRect(base.x - 4, base.y - 5 * fl, 8, 5 * fl);
    c.fillStyle = '#fff3cc'; c.fillRect(base.x - 1, base.y - 3 * fl, 2, 3 * fl);
    c.save(); c.globalAlpha = .13 + .05 * Math.sin(t / 70); c.fillStyle = '#f5a04a'; c.beginPath(); c.ellipse(base.x, base.y + 8, 46, 20, 0, 0, 7); c.fill(); c.restore();
    // wall lamps with a soft glow
    [[P(4.2, .04, 33), 1], [P(.04, 3.2, 33), 2], [P(6.1, .04, 33), 3]].forEach(([p, k]) => {
      c.save(); c.globalAlpha = .22 + .06 * Math.sin(t / 400 + k); c.fillStyle = '#ffe6a3'; c.beginPath(); c.arc(p.x, p.y + 2, 12, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#4a3a2a'; c.fillRect(p.x - 1, p.y - 3, 2, 3); c.fillStyle = '#f5c86f'; c.fillRect(p.x - 3, p.y, 6, 4);
    });
    // Roof eaves along the back walls, cut open over the room.
    poly(c, [P(0, 0, WALL), P(W + .25, 0, WALL), P(W + .25, -1.2, WALL + 16), P(-1.2, -1.2, WALL + 16)], '#c4563a');
    poly(c, [P(0, 0, WALL), P(0, H + .25, WALL), P(-1.2, H + .25, WALL + 16), P(-1.2, -1.2, WALL + 16)], '#b04a32');
    for (let i = 1; i < 4; i++) {
      const a = P(-.3 * i, -.3 * i, WALL + 4 * i), b = P(W + .25, -.3 * i, WALL + 4 * i), d = P(-.3 * i, H + .25, WALL + 4 * i);
      c.strokeStyle = '#9e3f2a'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.stroke();
    }
    // chimney with smoke and the club flag
    box(c, 6.7, -1.0, 7.5, -.35, 22, '#cfc6b4', '#b3a892', '#c0b6a2', WALL + 10);
    for (let i = 0; i < 4; i++) {
      const k = ((t / 2600 + i / 4) % 1), p = P(7.1 - k * .6, -.7 - k * .4, WALL + 34 + k * 40);
      c.save(); c.globalAlpha = .5 * (1 - k); c.fillStyle = '#eef0ea'; c.beginPath(); c.arc(p.x, p.y, 3 + k * 6, 0, 7); c.fill(); c.restore();
    }
    const pole = P(4.4, -.9, WALL + 10); c.fillStyle = '#e8e2d0'; c.fillRect(pole.x, pole.y - 32, 2, 32);
    const wave = Math.sin(t / 260) * 2;
    poly(c, [{ x: pole.x + 2, y: pole.y - 32 }, { x: pole.x + 20, y: pole.y - 28 + wave }, { x: pole.x + 2, y: pole.y - 23 }], '#e8722e');

    // Furniture and people, sorted back to front.
    const items = [];
    // pro shop shelves along the left wall with hats and shirts
    items.push({ d: .4 + 3.2, draw: () => {
      box(c, .05, .8, .75, 3.8, 28, '#8a5a3a', '#6b4129', '#7c5034');
      const cols = ['#e8722e', '#3e7a3a', '#2c4a78', '#f5c86f', '#c4563a', '#f4efdc'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const p = P(.76, 1 + i * .46, 6 + r * 8); c.fillStyle = cols[(i + r * 2) % 6]; c.fillRect(p.x - 2, p.y - 4, 4, 4) }
    } });
    // the club ATM against the back wall, once the club has installed one
    if (o.atm && A) items.push({ d: 5.85 + .35, draw: () => { const p = P(5.85, .35); A.draw(c, 'atm', p.x, p.y, .8, 0);
      c.save(); c.globalAlpha = .25 + .1 * Math.sin(t / 300); c.fillStyle = '#bff0c8'; c.beginPath(); c.arc(p.x, p.y - 26, 9, 0, 7); c.fill(); c.restore() } });
    // golf bags by the shop
    items.push({ d: .9 + 4.4, draw: () => { [[.5, 4.2, '#2c4a78'], [.55, 4.7, '#f4efdc'], [.5, 5.2, '#3e7a3a']].forEach(([x, y, col]) => {
      const p = P(x, y); c.fillStyle = col; c.fillRect(p.x - 3, p.y - 16, 6, 16); c.fillStyle = '#4a3a2a'; c.fillRect(p.x - 3, p.y - 3, 6, 3);
      c.fillStyle = '#d9d9d0'; c.fillRect(p.x - 2, p.y - 20, 1, 4); c.fillRect(p.x, p.y - 21, 1, 5); c.fillRect(p.x + 2, p.y - 19, 1, 3);
    }) } });
    // front desk with a computer, a calendar and flowers
    items.push({ d: 4.1 + 1.2, draw: () => {
      box(c, 2.9, .9, 5.3, 1.5, 14, '#7c5034', '#6b4129', '#5f3a24');
      box(c, 2.85, .85, 5.35, 1.55, 2, '#9a6a44', '#7c5034', '#6b4129', 14);
      const m = P(4.6, 1.15, 16); box(c, 4.4, 1.0, 4.8, 1.1, 8, '#2b2b2b', '#3a3a3a', '#333', 16); c.fillStyle = '#9fd3e0'; c.fillRect(m.x - 2, m.y - 8, 5, 4);
      const f = P(3.3, 1.2, 16); c.fillStyle = '#3e7a3a'; c.fillRect(f.x - 1, f.y - 5, 2, 5); c.fillStyle = '#f5c86f'; c.fillRect(f.x - 3, f.y - 8, 6, 3);
    } });
    // staff behind the desk
    if (A) {
      items.push({ d: 3.7 + .45, draw: () => { const p = P(3.7, .45); A.draw(c, 'golfer', p.x, p.y, 1.15, 9, { action: 'rest', heading: Math.PI / 2, phase: 0 }) } });
      items.push({ d: 4.8 + .5, draw: () => { const p = P(4.8, .5); A.draw(c, 'golfer', p.x, p.y, 1.15, 3, { action: 'rest', heading: Math.PI / 2 + .3, phase: 0 }) } });
    }
    // lounge: coffee table and two armchairs
    items.push({ d: 6.0 + 3.6, draw: () => { box(c, 5.6, 3.5, 6.5, 4.0, 6, '#8a5a3a', '#6b4129', '#7c5034'); const p = P(6.05, 3.75, 6); c.fillStyle = '#fff'; c.fillRect(p.x - 4, p.y - 2, 3, 2); c.fillStyle = '#f5c86f'; c.fillRect(p.x + 1, p.y - 4, 3, 3) } });
    items.push({ d: 5.0 + 3.3, draw: () => { box(c, 4.7, 3.0, 5.3, 3.6, 6, '#8e4a36', '#743a2a', '#80422f'); box(c, 4.7, 3.0, 4.95, 3.6, 8, '#9c5540', '#743a2a', '#80422f', 6) } });
    items.push({ d: 7.3 + 3.3, draw: () => { box(c, 7.0, 3.0, 7.6, 3.6, 6, '#8e4a36', '#743a2a', '#80422f'); box(c, 7.35, 3.0, 7.6, 3.6, 8, '#9c5540', '#743a2a', '#80422f', 6) } });
    // a plant and a stool
    items.push({ d: 8.5 + .5, draw: () => { box(c, 8.3, .3, 8.7, .7, 6, '#8a5a3a', '#6b4129', '#7c5034'); const p = P(8.5, .5, 6); c.fillStyle = '#3e7a3a'; c.beginPath(); c.arc(p.x, p.y - 7, 6, 0, 7); c.fill(); c.fillStyle = '#5f9a4a'; c.beginPath(); c.arc(p.x - 2, p.y - 9, 3, 0, 7); c.fill() } });
    if (A) for (const g of guests) items.push({ d: g.x + g.y, draw: () => { const p = P(g.x, g.y); A.draw(c, 'golfer', p.x, p.y, 1.15, g.variant, g.moving ? { action: 'walk', heading: g.heading, phase: g.dist * 1.6 } : { action: 'rest', heading: g.heading, phase: 0 }) } });
    items.sort((a, b) => a.d - b.d).forEach(it => it.draw());

    // Low front walls drawn over everything, with a doorway.
    const fw = 9;
    box(c, W - .18, 0, W, H, fw, '#d9cbb0', '#c4b597', '#cbbd9f');
    box(c, 0, H - .18, 2.3, H, fw, '#d9cbb0', '#c4b597', '#cbbd9f');
    box(c, 3.3, H - .18, W, H, fw, '#d9cbb0', '#c4b597', '#cbbd9f');
    // steps at the doorway
    box(c, 2.3, H, 3.3, H + .35, 3, '#bdb3a0', '#a59a86', '#b3a892', -3);
  }

  function mount(canvas, opts = {}) {
    canvas.width = CW; canvas.height = CH;
    const c = canvas.getContext('2d');
    ox = CW / 2 - ((W - H) * TW / 4); oy = 84;
    const guests = makeGuests(5);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const o = { plant: opts.plant || 'oak', atm: !!opts.atm };
    scene.atm = o.atm;
    let last = performance.now(), raf = 0;
    const frame = now => {
      if (!canvas.isConnected) return;
      const dt = Math.min(80, now - last); last = now;
      if (!still) step(guests, dt);
      scene(c, still ? 0 : now, guests, o);
      if (!still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }
  window.FairClubScene = Object.freeze({ mount, size: { width: CW, height: CH } });
})();
