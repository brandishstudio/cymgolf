(window.FairBuild||={})['controversy-art.js']='sig9004';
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
    },
    hotdog() {
      look(11.6, 10.8); lawn();
      flat(6, 11.6, 19, 13.2, '#dcc99f');
      [[6.5, 6, 0], [17.5, 6, 1], [6, 15.5, 4]].forEach(([x, y, v]) => tree(x, y, v));
      // The turn window: a little stand with its shutter down and smoke still coming off the grill.
      box(9.4, 7.6, 13.2, 10.2, 24, '#8a5634', '#f2dcb4', '#dcc192');
      box(9.1, 7.3, 13.5, 10.5, 4, '#c8643c', '#a84e2c', '#8e4024', 24);
      add(11.4, 10.3, () => {
        const a = P(9.9, 10.2, 20), b = P(12.6, 10.2, 20);
        for (let i = 0; i < 12; i++) poly([{ x: a.x, y: a.y + i }, { x: b.x, y: b.y + i }, { x: b.x, y: b.y + i + 1 }, { x: a.x, y: a.y + i + 1 }], i % 3 ? '#9aa8ae' : '#7d8b92');
        const p = P(11.1, 10.2, 13); r(p.x - 13, p.y - 1, 26, 9, '#6e4426'); r(p.x - 12, p.y, 24, 7, '#f4efdc'); text('CLOSED', p.x - 11, p.y + 1, '#1d2a44');
        const g = P(12.6, 8, 28); [[0, 0, 4], [2, -5, 3], [-1, -10, 3], [2, -15, 2]].forEach(([x, y, w]) => r(g.x + x, g.y + y, w, w, '#eef1ea99'));
      });
      add(14.6, 9.6, () => { const p = P(14.6, 9.6); r(p.x - 1, p.y - 22, 2, 22, '#6e4426'); r(p.x - 7, p.y - 31, 14, 14, '#6e4426'); r(p.x - 6, p.y - 30, 12, 12, '#fff8e4'); r(p.x, p.y - 28, 1, 5, '#1d2a44'); r(p.x, p.y - 24, 4, 1, '#1d2a44') });
      [[10.2, 12.6, 0], [11.2, 13, 5], [12.3, 12.7, 2], [13.4, 13.2, 7]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -Math.PI / 2 }));
      bubble(11.2, 13, 24, (bx, by) => { r(bx + 2, by + 3, 7, 3, '#e0a85c'); r(bx + 1, by + 3, 9, 1, '#b0503a'); r(bx + 3, by + 3, 1, 1, '#f2c24a'); r(bx + 6, by + 3, 1, 1, '#f2c24a') });
      flush();
    },
    frost() {
      look(12, 11.4); lawn('#cfe0d6');
      for (let i = 0; i < 260; i++) r(hash(i, 5) * W, hash(i, 6) * H, 2, 1, i % 2 ? '#eef6f8' : '#b9d2c2');
      box(9.5, 9, 14.5, 12.5, 3, '#dcebdc', '#9fbfa0', '#8fb092');
      [[10, 10.6], [14, 10.6]].forEach(([x, y]) => add(x, y, () => { const p = P(x, y, 3); r(p.x - 2, p.y - 3, 4, 3, '#f4efdc') }));
      [[7, 6.4, 0, 'pine'], [17, 6, 1, 'pine'], [6.6, 15, 2, 'pine'], [18.4, 11, 3, 'pine']].forEach(([x, y, v, k]) => tree(x, y, v, k));
      sprite('kiosk', 8.4, 12.8); sign(8, 11.2, '8:00');
      // One group that has been here for ages, one that has just strolled up.
      [[10.8, 13.8, 4], [11.6, 14.2, 1], [10, 14.3, 6], [10.8, 14.8, 8]].forEach(([x, y, v]) => { golfer(x, y, v, { heading: -1.2 }); add(x, y + .02, () => { const p = P(x, y); r(p.x + 3, p.y - 19, 3, 2, '#ffffffbb'); r(p.x + 5, p.y - 22, 2, 2, '#ffffff77') }) });
      [[14.8, 13.4, 0], [15.6, 13, 5], [16.4, 12.6, 2]].forEach(([x, y, v]) => golfer(x, y, v, { action: 'walk', heading: Math.PI, phase: v * .13 }));
      golfer(12.4, 10.7, 3, { heading: 1.2 }); bubble(12.4, 10.7, 27, mark('?'));
      flush();
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,214,170,.28)'); g.addColorStop(.6, 'rgba(190,220,245,.18)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    },
    soldout() {
      look(12, 11.4); lawn();
      box(10.2, 8.4, 14.6, 11.4, 3, '#a6d07a', '#79a450', '#6c9249'); flat(10.4, 8.6, 14.4, 11.2, '#b2d886', 3);
      [[7.4, 5.8, 0], [17.4, 6.4, 1], [18.6, 11.6, 2]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('kiosk', 8.2, 10.4); sign(9.2, 12.2, 'FULL', '#d9b13c', '#2b1500');
      golfer(12.4, 9.9, 1, { heading: 0 });
      // Three empty spots, chalked in.
      [[11.2, 9.3], [13.4, 9.3], [13.2, 10.6]].forEach(([x, y]) => add(x, y, () => { const p = P(x, y, 3); for (const [a, b] of [[-3, -1], [-1, -2], [2, -2], [3, 0], [1, 1], [-2, 1]]) r(p.x + a, p.y + b, 2, 1, '#ffffff'); text('?', p.x - 1, p.y - 9, '#ffffff') }));
      add(15, 13.4, () => { const a = P(9.6, 15.4), b = P(17.4, 11.6); c.strokeStyle = '#c8b27a'; c.lineWidth = 1; c.beginPath(); c.moveTo(a.x, a.y - 6); c.lineTo(b.x, b.y - 6); c.stroke(); [a, b].forEach(p => r(p.x - 1, p.y - 9, 2, 9, '#6e4426')) });
      [[10.6, 16, 0], [11.5, 15.5, 7], [12.4, 15.1, 4], [13.3, 14.7, 2], [14.2, 14.2, 5], [15.1, 13.8, 6], [16, 13.4, 8], [16.9, 12.9, 3]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -2.4 }));
      bubble(13.3, 14.7, 24, mark('!'));
      flush();
    },
    buckets() {
      look(13.4, 10.4); lawn();
      flat(6, 13.4, 20, 15, '#dcc99f');
      [[8, 6, 0], [18.7, 5.8, 1], [8.6, 12.2, 4]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('drivingRange', 13, 9);
      const bayX = b => 13 - 1.55 + b * .78;
      [0, 1, 2, 3].forEach(b => golfer(bayX(b), 9.95, [5, 2, 7, 1][b], { action: 'swing', heading: -Math.PI / 2, phase: [.35, .7, .15, .5][b], club: 'iron' }));
      // His buckets, and the tripod.
      const bucket = (x, y) => add(x, y, () => { const p = P(x, y); r(p.x - 3, p.y - 6, 6, 6, '#c8643c'); r(p.x - 3, p.y - 7, 6, 2, '#f4f1e6'); r(p.x - 1, p.y - 8, 2, 1, '#ffffff') });
      bucket(14.6, 10.3); bucket(15.1, 10.6);
      add(14.2, 11.6, () => { const p = P(14.2, 11.6); c.strokeStyle = '#2d363d'; c.lineWidth = 1; for (const dx of [-4, 0, 4]) { c.beginPath(); c.moveTo(p.x, p.y - 12); c.lineTo(p.x + dx, p.y); c.stroke() } r(p.x - 3, p.y - 17, 6, 5, '#2d363d'); r(p.x + 2, p.y - 19, 2, 2, '#ff8a3c'); r(p.x - 1, p.y - 16, 2, 2, '#7fc3dc') });
      [[10.6, 12.8, 0], [11.4, 13.2, 6], [12.2, 13.6, 4], [13, 14, 8]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -1.2 }));
      bubble(11.4, 13.2, 24, (bx, by) => { r(bx + 3, by + 2, 5, 5, '#6a7a8a'); r(bx + 4, by + 3, 3, 3, '#f4efdc'); r(bx + 5, by + 3, 1, 2, '#1d2a44') });
      flush();
    },
    pitch() {
      look(11.8, 11); lawn('#7fb153');
      const p0 = P(11.8, 10.6); c.fillStyle = '#a5cf6d'; c.beginPath(); c.ellipse(p0.x, p0.y, 62, 27, 0, 0, 7); c.fill(); c.fillStyle = '#c3e586'; c.beginPath(); c.ellipse(p0.x, p0.y, 54, 22, 0, 0, 7); c.fill();
      for (let i = 0; i < 26; i++) { const a = hash(i, 8) * 6.28, q = Math.sqrt(hash(i, 9)) * .85; r(p0.x + Math.cos(a) * 54 * q, p0.y + Math.sin(a) * 22 * q, 2, 1, '#7f9c4f') }
      [[6, 6.5, 0], [18, 6.5, 1], [17.4, 15, 2]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('flag', 12.8, 8.6, 1);
      // Exhibit A.
      add(11.6, 11.6, () => { const p = P(11.6, 11.6); c.fillStyle = '#7f6a3c'; c.beginPath(); c.ellipse(p.x, p.y, 9, 4.5, 0, 0, 7); c.fill(); c.fillStyle = '#4f3d22'; c.beginPath(); c.ellipse(p.x, p.y + 1, 6, 2.6, 0, 0, 7); c.fill(); r(p.x - 10, p.y - 3, 4, 2, '#b3d877'); r(p.x + 7, p.y - 2, 3, 2, '#b3d877') });
      golfer(10.2, 11.8, 5, { heading: 0 }); add(10.2, 11.85, () => { const p = P(10.2, 11.8); r(p.x + 4, p.y - 16, 5, 7, '#2d363d'); r(p.x + 5, p.y - 15, 3, 5, '#7fc3dc') });
      golfer(13.6, 12, 0, { heading: Math.PI }); add(13.6, 12.05, () => { const p = P(13.6, 12); r(p.x - 8, p.y - 18, 2, 5, '#e0b48c'); r(p.x + 6, p.y - 18, 2, 5, '#e0b48c') });
      [[14.8, 10, 7], [9, 10, 2]].forEach(([x, y, v]) => golfer(x, y, v, { heading: 1.6 }));
      bubble(10.2, 11.8, 25, mark('!')); bubble(13.6, 12, 25, mark('?'));
      flush();
    },
    sand() {
      look(11.4, 10.6); lawn('#a0bf63');
      [[17.4, 6, 1], [18, 12, 2]].forEach(([x, y, v]) => tree(x, y, v));
      flat(5.6, 5.4, 17, 9, '#dcc99f');
      sprite('cart', 14.4, 6.6, 0, 1, { action: 'park', heading: 2.4, phase: 0 }); sprite('cart', 16, 7.6, 1, 1, { action: 'park', heading: 2.4, phase: 0 });
      // The committee table and six empties.
      box(7.6, 9.6, 12.8, 11.4, 9, '#a9703f', '#8a5634', '#6e4426');
      add(10.3, 11.3, () => { for (let i = 0; i < 6; i++) { const p = P(8.3 + i * .76, 10.7, 9); r(p.x - 2, p.y - 9, 5, 9, '#eef3f2'); r(p.x - 1, p.y - 8, 1, 7, '#ffffff'); r(p.x + 2, p.y - 9, 1, 9, '#b8c6c8'); r(p.x - 1, p.y - 12, 3, 3, '#2f7a4c'); r(p.x - 2, p.y - 1, 5, 1, '#d9c08a') } });
      [[8, 9, 6], [9.6, 8.9, 1], [11.2, 8.8, 5]].forEach(([x, y, v]) => golfer(x, y, v, { heading: 1.57 }));
      golfer(13.4, 12.2, 3, { heading: -2.6 }); bubble(9.6, 8.9, 24, mark('?'));
      // Divots nobody filled.
      [[8, 13.6], [9.4, 14.2], [10.6, 13.4], [11.8, 14.4], [15, 13.6], [14, 14.6]].forEach(([x, y]) => { const p = P(x, y); r(p.x - 3, p.y, 7, 2, '#8a6d42'); r(p.x - 2, p.y, 4, 1, '#a98a56') });
      flush();
    },
    tip() {
      look(11, 9.8);
      c.fillStyle = '#4a2e4c'; c.fillRect(0, 0, W, H);
      flat(5, 5, 17, 15, '#a9703f'); for (let i = 5; i < 15; i += .6) { const a = P(5, i), b = P(17, i); c.strokeStyle = '#96612f'; c.lineWidth = .5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke() }
      box(5, 4.8, 17, 5, 46, '#7a4a5e', '#7a4a5e', '#6a3e52'); box(4.8, 4.8, 5, 15, 46, '#8a5569', '#6a3e52', '#7d4b60');
      // Back shelf.
      box(7.4, 5.1, 15, 5.7, 30, '#8a5634', '#6e4426', '#5a3820');
      add(11, 5.8, () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) { const p = P(7.8 + i * .55, 5.7, 12 + k * 11); r(p.x, p.y - 6, 3, 6, ['#5f9a6a', '#d9a441', '#b8593c', '#dfe9ea', '#4f7fae'][(i + k * 2) % 5]); r(p.x + 1, p.y - 8, 1, 2, '#efe6cc') } });
      golfer(10.4, 6.9, 5, { heading: 1.57 });
      box(7, 7.8, 15.4, 9, 13, '#c08a4e', '#8a5634', '#6e4426');
      // Two codes. One goes in the pool.
      const code = (x, y, k) => add(x, y, () => { const p = P(x, y, 13); r(p.x - 6, p.y - 14, 13, 14, '#1d2a44'); r(p.x - 5, p.y - 13, 11, 11, '#f7f4ea'); for (let i = 0; i < 81; i++) if (hash(i, k) > .5) r(p.x - 4 + i % 9, p.y - 12 + Math.floor(i / 9), 1, 1, '#1d2a44'); for (const [a, b] of [[-4, -12], [2, -12], [-4, -6]]) { r(p.x + a, p.y + b, 3, 3, '#1d2a44'); r(p.x + a + 1, p.y + b + 1, 1, 1, '#f7f4ea') } });
      code(10, 8.9, 11); code(12, 8.95, 12);
      golfer(11.4, 10.6, 0, { heading: -1.57 }); bubble(11.4, 10.6, 25, mark('?'));
      [[8, 10.4], [14, 10.4]].forEach(([x, y]) => { box(x - .3, y - .3, x + .3, y + .3, 9, '#c94f3a', '#8a5634', '#6e4426') });
      golfer(14.6, 12.4, 2, { heading: -2 }); golfer(7.4, 12.6, 6, { heading: -.8 });
      flush();
    },
    board() {
      look(12, 10.6); lawn();
      sprite('clubhouse', 8.2, 5);
      flat(8.4, 8.4, 20, 12.6, '#8e9397'); for (let i = 0; i <= 5; i++) flat(9 + i * 2, 8.6, 9.1 + i * 2, 11.2, '#f4f1e6');
      [[6, 13, 0], [19.4, 6, 1]].forEach(([x, y, v]) => tree(x, y, v));
      // Table, banner and cooler, across four spaces.
      box(10, 9.4, 12.4, 10.2, 7, '#f4f1e6', '#2f5a94', '#24487a');
      add(13, 9, () => { const a = P(9.8, 9), b = P(16.6, 9); r(a.x, a.y - 31, 2, 31, '#efe9da'); r(b.x, b.y - 31, 2, 31, '#efe9da'); poly([{ x: a.x + 2, y: a.y - 30 }, { x: b.x, y: b.y - 30 }, { x: b.x, y: b.y - 17 }, { x: a.x + 2, y: a.y - 17 }], '#1f3a6a'); [...'CHESTER'].forEach((ch, i) => text(ch, a.x + 10 + i * 8, a.y - 25 + (10 + i * 8) * .5, '#ffe88a')) });
      box(13.4, 9.8, 14.4, 10.4, 6, '#f4f1e6', '#d0563c', '#b0442e');
      golfer(12.8, 10.9, 5, { heading: 1.2 }); add(12.8, 10.95, () => { const p = P(12.8, 10.9); r(p.x + 4, p.y - 17, 5, 4, '#f4efdc'); r(p.x + 9, p.y - 18, 2, 6, '#c8ccd0') });
      [[15.2, 11.6, 0], [16, 11.9, 7]].forEach(([x, y, v]) => golfer(x, y, v, { heading: Math.PI }));
      sprite('cart', 14.2, 14.4, 1, 1, { action: 'park', heading: -2, phase: 0 }); add(14.3, 14.5, () => { const p = P(14.2, 14.4); bubbleAt(p.x, p.y - 24, mark('!')) });
      flush();
    },
    bedside() {
      look(12.2, 10.6); lawn();
      flat(6, 7.4, 19, 9, '#b2d886'); [[7, 5.4, 0], [18, 5.6, 1], [18.6, 13, 2]].forEach(([x, y, v]) => tree(x, y, v));
      sprite('flag', 17, 8.2, 1);
      flat(10.4, 10, 12.4, 11, '#3f7a52');
      golfer(11.4, 10.5, 8, { action: 'swing', heading: 0, phase: .95, club: 'iron' });
      golfer(9.2, 10.6, 1, { heading: 0 }); add(9.2, 10.65, () => { const p = P(9.2, 10.6); r(p.x + 4, p.y - 14, 5, 2, '#e0b48c') });
      add(9.3, 10.7, () => { const p = P(9.2, 10.6); bubbleAt(p.x, p.y - 23, (bx, by) => { for (let i = 0; i < 5; i++) r(bx + 3 + i * 3, by + 4, 2, 2, i ? '#c9c2a8' : '#d9a441') }, 21) });
      [[13.8, 12.8, 0], [14.7, 12.5, 6], [15.6, 12.1, 4]].forEach(([x, y, v]) => golfer(x, y, v, { heading: -2.5 }));
      bubble(14.7, 12.5, 24, mark('!')); bag(8.4, 12, '#2c4a78');
      add(11, 12.4, () => { const p = P(11, 12.4); r(p.x - 4, p.y - 6, 8, 6, '#c8643c'); r(p.x - 4, p.y - 8, 8, 2, '#f4f1e6') });
      flush();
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
