(window.FairBuild||={})['controversy-art.js']='sig105';
/* Isometric pixel scenes for the clubhouse controversies, drawn with the game's own sprites and golfer art
   on a 384 x 192 canvas: a 192 x 96 scene drawn at 2x, then shown at 2x again. One small diorama per story. */
(() => {
  'use strict';
  const W = 192, H = 96, ZOOM = 2, HW = 11, HH = 5.5;
  let c, A, OX = 96, OY = 18;
  // Center the scene on a tile, a little low so figures and buildings have headroom.
  const look = (x, y) => { OX = W / 2 - (x - y) * HW; OY = H / 2 + 14 - (x + y) * HH };
  const P = (x, y, z = 0) => ({ x: OX + (x - y) * HW, y: OY + (x + y) * HH - z });
  const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) };
  const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h) };
  function poly(pts, fill) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fillStyle = fill; c.fill() }
  function box(x0, y0, x1, y1, h, top, left, right, z0 = 0) {
    poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], left);
    poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], right);
    poly([P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], top);
  }
  const flat = (x0, y0, x1, y1, col, z = 0) => poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], col);
  // 3 x 5 pixel lettering, the same style as the club logo initials.
  const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', Y: '101101010010010',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', ':': '000010000010000', '?': '111001011000010', '!': '010010010000010', '-': '000000111000000' };
  function text(str, x, y, col, s = 1) {
    let cx = Math.round(x);
    for (const ch of String(str).toUpperCase()) {
      if (ch === ' ') { cx += 3 * s; continue }
      const g = FONT[ch]; if (g) [...g].forEach((b, i) => { if (b === '1') r(cx + (i % 3) * s, y + Math.floor(i / 3) * s, s, s, col) });
      cx += 4 * s;
    }
    return cx;
  }
  const textWidth = (str, s = 1) => [...String(str)].reduce((t, ch) => t + (ch === ' ' ? 3 : 4) * s, 0) - s;
  function lawn(base = '#8fbf63') {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { c.fillStyle = i % 3 ? '#86b75a' : '#9ccb6e'; c.fillRect(Math.floor(hash(i, 1) * W), Math.floor(hash(i, 2) * H), 2 + (i % 3), 1) }
  }
  const items = [];
  const add = (x, y, draw) => items.push({ d: x + y, draw });
  const flush = () => { items.sort((a, b) => a.d - b.d).forEach(i => i.draw()); items.length = 0 };
  const sprite = (kind, x, y, v = 0, s = 1, anim) => add(x, y, () => { const p = P(x, y); A.draw(c, kind, p.x, p.y, s, v, anim) });
  const golfer = (x, y, v, anim = {}) => add(x, y, () => { const p = P(x, y); A.draw(c, anim.kind || 'golfer', p.x, p.y, 1, v, { action: 'rest', heading: Math.PI * .75, phase: 0, ...anim }) });
  // A speech or thought bubble above a spot, with a few pixels of content.
  function bubble(x, y, z, paint, w = 11) {
    const p = P(x, y, z), bx = Math.round(p.x - w / 2), by = Math.round(p.y - 10);
    r(bx + 1, by, w - 2, 9, '#45614c'); r(bx, by + 1, w, 7, '#45614c'); r(bx + 3, by + 8, 3, 3, '#45614c');
    r(bx + 2, by + 1, w - 4, 7, '#fff1cb'); r(bx + 1, by + 2, w - 2, 5, '#fff1cb'); r(bx + 4, by + 8, 1, 2, '#fff1cb');
    paint(bx, by);
  }
  function bubbleAt(px, py, paint, w = 11) {
    const bx = Math.round(px - w / 2), by = Math.round(py - 10);
    r(bx + 1, by, w - 2, 9, '#45614c'); r(bx, by + 1, w, 7, '#45614c'); r(bx + 3, by + 8, 3, 3, '#45614c');
    r(bx + 2, by + 1, w - 4, 7, '#fff1cb'); r(bx + 1, by + 2, w - 2, 5, '#fff1cb'); r(bx + 4, by + 8, 1, 2, '#fff1cb');
    paint(bx, by);
  }
  const heart = (bx, by) => { r(bx + 3, by + 2, 2, 2, '#d2556a'); r(bx + 6, by + 2, 2, 2, '#d2556a'); r(bx + 3, by + 3, 5, 2, '#d2556a'); r(bx + 4, by + 5, 3, 1, '#d2556a'); r(bx + 5, by + 6, 1, 1, '#d2556a') };
  const mark = ch => (bx, by) => text(ch, bx + 4, by + 2, '#9e2f27');
  const bag = (x, y, col) => add(x, y, () => { box(x, y, x + .3, y + .3, 12, col, col, '#203a60'); const p = P(x + .15, y + .15, 12); r(p.x - 2, p.y - 4, 1, 4, '#c8ccd0'); r(p.x, p.y - 5, 1, 5, '#c8ccd0'); r(p.x + 2, p.y - 3, 1, 3, '#c8ccd0') });
  const tree = (x, y, v = 0, kind = 'oak') => sprite(kind, x, y, v);
  function sign(x, y, label, bg = '#f4efdc', fg = '#1d2a44') {
    add(x, y, () => {
      const p = P(x, y), w = textWidth(label) + 6;
      r(p.x - 1, p.y - 16, 2, 16, '#6e4426');
      r(p.x - w / 2 - 1, p.y - 26, w + 2, 11, '#6e4426'); r(p.x - w / 2, p.y - 25, w, 9, bg);
      text(label, p.x - w / 2 + 3, p.y - 23, fg);
    });
  }

  // ---------- The scenes ----------
  const SCENES = {
    range() {
      look(13.4, 10.6); lawn();
      flat(6, 13.6, 20, 15.2, '#dcc99f');
      [[8, 6, 0], [18.5, 5.5, 1], [9, 12.4, 4], [19, 10.5, 5]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('drivingRange', 13, 9);
      // Bays: the two on the right belong to the team now.
      const bayX = b => 13 - 1.55 + b * .78;
      [0, 1].forEach(b => golfer(bayX(b), 9.95, [5, 2][b], { action: 'swing', heading: -Math.PI / 2, phase: .35 + b * .2, club: 'iron' }));
      [2, 3].forEach(b => golfer(bayX(b), 9.95, 9 + b, { action: 'swing', heading: -Math.PI / 2, phase: .15 + b * .25, club: 'iron' }));
      golfer(14.7, 10.9, 3, { heading: Math.PI });                                    // the coach
      add(14.7, 10.95, () => { const p = P(14.7, 10.9); r(p.x - 6, p.y - 12, 4, 5, '#f4efdc'); r(p.x - 6, p.y - 12, 4, 1, '#6e4426') });
      // Walk-ins waiting with their bags.
      [[14.4, 12.6, 0], [15.3, 13.1, 6], [16.2, 13.6, 1]].forEach(([x, y, v], i) => { golfer(x, y, v, { heading: -2.4 }); bag(x + .45, y - .25, ['#3e8a4a', '#2c4a78', '#8a3a3a'][i]) });
      bubble(15.3, 13.1, 24, mark('!'));
      sign(10.6, 12.4, '3:15');
      flush();
    },
    phantom() {
      look(12.2, 11.8); lawn();
      box(9.5, 9, 14.5, 12.5, 3, '#a6d07a', '#79a450', '#6c9249');
      flat(9.7, 9.2, 14.3, 12.3, '#b2d886', 3);
      [[10, 10.6], [14, 10.6]].forEach(([x, y]) => add(x, y, () => { const p = P(x, y, 3); r(p.x - 2, p.y - 3, 4, 3, '#f4efdc'); r(p.x - 2, p.y - 1, 4, 1, '#c8c2b0') }));
      [[7, 6, 0], [16.5, 6, 1], [6.5, 15, 2], [18, 12.5, 3]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('kiosk', 8.6, 12.6);
      sign(8.2, 11.4, '9:00');
      // Vincent and one friend. Two bags stand where the other two should be.
      golfer(11.4, 10.4, 5, { heading: -Math.PI / 4 }); golfer(12.2, 11.1, 2, { heading: -Math.PI / 4 });
      bag(12.9, 9.8, '#2c4a78'); bag(13.5, 10.3, '#3e8a4a');
      add(13.6, 10.4, () => { const p = P(13.2, 10.05, 3); bubbleAt(p.x, p.y - 22, mark('?')) });
      // Golfers waiting to get on, behind the rope.
      add(15, 14, () => { const a = P(13.2, 14.6), b = P(17.2, 12.4); c.strokeStyle = '#c8b27a'; c.lineWidth = 1; c.beginPath(); c.moveTo(a.x, a.y - 6); c.lineTo(b.x, b.y - 6); c.stroke(); [a, b].forEach(p => r(p.x - 1, p.y - 8, 2, 8, '#6e4426')) });
      [[14.2, 15, 0], [15, 14.4, 7], [15.8, 13.8, 1]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -2.6 }));
      bubble(15, 14.4, 24, mark('!'));
      flush();
    },
    marshal() {
      look(10.2, 11.2); lawn();
      poly([P(5, 9), P(18, 9), P(18, 13.5), P(5, 13.5)], '#7fb153');
      box(6.4, 9.4, 9.8, 12.6, 2, '#a6d07a', '#79a450', '#6c9249');
      sprite('flag', 17, 11, 1);
      [[5, 5, 0], [12, 5, 1], [16.5, 6.5, 2], [6, 16, 4], [15.5, 15.5, 5]].forEach(([x, y, v]) => tree(x, y, v));
      // Strangers stuck on the tee, getting the hand.
      [[7.2, 10.2, 0], [8.2, 10.6, 2], [7.5, 11.4, 7]].forEach(([x, y, v]) => add(x, y, () => { const p = P(x, y, 2); A.draw(c, 'golfer', p.x, p.y, 1, v, { action: 'rest', heading: 0, phase: 0 }) }));
      add(8.3, 10.7, () => { const p = P(8.2, 10.6, 2); bubbleAt(p.x, p.y - 22, (bx, by) => { r(bx + 3, by + 2, 5, 5, '#6a7a8a'); r(bx + 4, by + 3, 3, 3, '#f4efdc'); r(bx + 5, by + 3, 1, 2, '#1d2a44'); r(bx + 5, by + 4, 2, 1, '#1d2a44') }) });
      // The marshal, his cart, and the old friends he's waving through.
      sprite('cart', 11.2, 13.4, 2, 1, { action: 'park', heading: -2.3, phase: 0 });
      add(10.4, 12.2, () => { const p = P(10.4, 12.2); A.draw(c, 'golfer', p.x, p.y, 1, 6, { action: 'rest', heading: -Math.PI * .6, phase: 0 }); r(p.x - 2, p.y - 20, 5, 5, '#f4c36c'); r(p.x, p.y - 19, 1, 3, '#294537'); r(p.x - 7, p.y - 13, 3, 2, '#e0b48c') });
      [[12.6, 10.4, 6], [13.5, 10.9, 5]].forEach(([x, y, v], i) => golfer(x, y, v, { action: 'walk', heading: 0, phase: i * .5 }));
      bubble(13, 10.6, 24, heart);
      sign(9.4, 8.8, 'PACE');
      flush();
    },
    sponsor() {
      look(11.8, 10.4); lawn();
      flat(4, 4, 17, 8.4, '#dcc99f');
      sprite('clubhouse', 8.5, 5.2);
      [[5.5, 11, 0], [16.5, 5, 1], [18, 10.5, 2]].forEach(([x, y, v]) => tree(x, y, v));
      // Sponsor banner between two poles.
      add(13, 8, () => {
        const a = P(10.6, 8.8), b = P(15, 6.6);
        r(a.x, a.y - 30, 2, 30, '#efe9da'); r(b.x, b.y - 30, 2, 30, '#efe9da');
        c.beginPath(); c.moveTo(a.x + 2, a.y - 29); c.lineTo(b.x, b.y - 29); c.lineTo(b.x, b.y - 20); c.lineTo(a.x + 2, a.y - 20); c.closePath(); c.fillStyle = '#1f3a6a'; c.fill();
        const label = 'BRAMBLE LANE', mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 27; text(label, mx - textWidth(label) / 2 + 1, my, '#f2c24a');
      });
      // Awards table with the trophy, and the leaderboard easel.
      box(9.2, 10.6, 11.6, 11.6, 7, '#f4f1e6', '#e0dccd', '#cfcab8');
      add(10.4, 11.1, () => { const p = P(10.4, 11.1, 7); r(p.x - 3, p.y - 3, 6, 2, '#b5862e'); r(p.x - 2, p.y - 9, 4, 6, '#e8b84a'); r(p.x - 4, p.y - 9, 8, 2, '#f2c24a'); r(p.x - 1, p.y - 8, 1, 4, '#fff1b0') });
      add(14, 11.4, () => {
        const p = P(14, 11.4);
        r(p.x - 13, p.y - 2, 2, 8, '#6e4426'); r(p.x + 11, p.y - 2, 2, 8, '#6e4426');
        r(p.x - 15, p.y - 32, 30, 30, '#6e4426'); r(p.x - 14, p.y - 31, 28, 28, '#2f3a33');
        text('BLM', p.x - 12, p.y - 28, '#f4efdc'); text('27', p.x + 4, p.y - 28, '#ff8a7a');
        c.strokeStyle = '#ff5a4a'; c.lineWidth = 1; c.strokeRect(p.x + 2.5, p.y - 29.5, 11, 8);
        text('GOR', p.x - 12, p.y - 20, '#f4efdc'); text('30', p.x + 4, p.y - 20, '#f4efdc');
        text('PRO', p.x - 12, p.y - 12, '#f4efdc'); text('31', p.x + 4, p.y - 12, '#f4efdc');
      });
      golfer(12.8, 12.8, 7, { heading: -Math.PI / 2 });                                // Gordon, at the board
      add(12.8, 12.85, () => { const p = P(12.8, 12.8); r(p.x + 3, p.y - 14, 4, 2, '#e0b48c') });
      bubble(12.8, 12.8, 24, mark('?'));
      golfer(10.8, 13, 0, { heading: -Math.PI / 3 });                                  // Rick, card in hand
      add(10.8, 13.05, () => { const p = P(10.8, 13); r(p.x - 7, p.y - 12, 5, 3, '#f4efdc'); r(p.x - 6, p.y - 11, 3, 1, '#9aa3ad') });
      [[8.6, 13.4, 1], [9.4, 14.1, 2], [14.6, 13.6, 5], [15.4, 14.2, 3]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -Math.PI / 2 }));
      flush();
    },
    affair() {
      look(11.2, 9.4); lawn('#a0bf63');
      [[16.5, 5, 1], [17.5, 11.5, 2], [6, 14.5, 3]].forEach(([x, y, v]) => tree(x, y, v));
      flush();
      // The clubhouse deck at sunrise.
      box(7, 6, 14.4, 11.4, 5, '#b8743f', '#8a5634', '#6e4426');
      for (let y = 6; y < 11.4; y += .5) { const a = P(7, y, 5), b = P(14.4, y, 5); c.strokeStyle = '#a5683a'; c.lineWidth = .5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke() }
      box(6.7, 5.7, 14.4, 6, 22, '#f2dcb4', '#e8cfa2', '#dcc192');
      box(6.7, 5.7, 7, 11.4, 22, '#f2dcb4', '#eed0a3', '#dcc192');
      // Yoga mats, the instructor up front, two students.
      [[8.4, 7.4, '#7a5ca8'], [10.6, 6.8, '#3f8f8a'], [10.6, 9.4, '#d68153']].forEach(([x, y, col]) => flat(x, y, x + 1.5, y + .7, col, 5.2));
      add(9.1, 7.7, () => { const p = P(9.1, 7.7, 5); A.draw(c, 'golfer', p.x, p.y, 1, 8, { action: 'rest', heading: 0, phase: 0 }); r(p.x - 4, p.y - 22, 2, 6, '#e0b48c'); r(p.x + 3, p.y - 22, 2, 6, '#e0b48c') });
      [[11.3, 7.1, 2], [11.3, 9.7, 4]].forEach(([x, y, v]) => add(x, y, () => { const p = P(x, y, 5); A.draw(c, 'golfer', p.x, p.y, 1, v, { action: 'rest', heading: Math.PI, phase: 0 }) }));
      // The pro, leaning on the rail and not watching the range.
      add(13.6, 10.6, () => { const p = P(13.6, 10.6, 5); A.draw(c, 'golfer', p.x, p.y, 1, 1, { action: 'rest', heading: Math.PI * 1.1, phase: 0 }); bubbleAt(p.x, p.y - 22, heart) });
      // Railing along the front edges.
      for (let x = 7; x <= 14.4; x += .55) box(x - .05, 11.35, x + .05, 11.45, 7, '#f4ecd8', '#e2d6bb', '#d6c9ab', 5);
      for (let y = 6; y <= 11.4; y += .55) box(14.35, y - .05, 14.45, y + .05, 7, '#f4ecd8', '#e2d6bb', '#d6c9ab', 5);
      // Golfers on the lawn, very interested.
      [[15.8, 8.8, 0], [16.5, 9.6, 6]].forEach(([x, y, v]) => golfer(x, y, v, { heading: Math.PI }));
      bubble(15.8, 8.8, 24, mark('!'));
      flush();
      // Warm sunrise wash.
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,190,120,.30)'); g.addColorStop(1, 'rgba(255,190,120,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  };

  function paint(canvas, id) {
    A = window.FairArt; if (!A || !SCENES[id]) return false;
    canvas.width = W * ZOOM; canvas.height = H * ZOOM; c = canvas.getContext('2d'); c.setTransform(ZOOM, 0, 0, ZOOM, 0, 0); c.imageSmoothingEnabled = false;
    items.length = 0; SCENES[id]();
    return true;
  }
  window.FairControversyArt = Object.freeze({ paint, ids: Object.keys(SCENES) });
})();
