(window.FairBuild||={})['broadcast.js']='sig196';
/* The televised open takes over the course: TV trucks, camera towers, roving crews, galleries that follow the field,
   scoreboards with the real scores and a blimp. Everything is worked out from the tournament in play (club.js) and
   nothing here is saved or changes how anybody plays. view.js asks for the scene, ui.js shows the chip, the watching
   camera and the announcers, and feed.js posts about it. Figures and machines use the FairGolfArt model kit. */
window.FairBroadcast = (() => {
  'use strict';
  const A = window.FairWorld, H = A.hash, TAU = Math.PI * 2, clamp = A.clamp, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const NETWORK = 'Channel 19', NAVY = '2f4f7f', DARK = '2b333d', WHITE = 'f2f0e8', GOLD = 'f5a12c', METAL = '9aa5ab', GLASS = '8cc4d6';
  const CREW = { shirt: '2b3a55', pants: '4a4f58', cap: '2b3a55', hat: 'cap' }, VOLUNTEER = { shirt: 'f0b63c', pants: 'e4e0d2', cap: 'f2f0e8', hat: 'bucket' };
  const PEOPLE = [16, 11, 8], REST = 3, LOOKS = 10, FIG = [92, 92, 46, 76];
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 560, last = n => String(n).replace(/[“”"].*?[“”"]\s*/g, '').trim().split(/\s+/).at(-1);
  const par = n => n < 0 ? '−' + -n : n ? '+' + n : 'E', nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ---------- The tournament ----------
  // The open in play, or the one that finished today (the crews stay to pack up until closing).
  function live(s) {
    const b = s?.business, e = b?.active; if (e?.kind === 'televised') return { event: e, over: false };
    const h = b?.history?.[0]; return h?.kind === 'televised' && h.endDay === s.day ? { event: h, over: true } : null;
  }
  const score = r => r.strokes - r.par;
  // The days before it: 2 is the day it was booked, 1 the day the trucks arrive, 0 the morning of.
  const ahead = s => { const t = s?.business?.tv; return t ? Math.max(0, t.day - s.day) : null };
  const leaders = e => [...e.field].sort((a, b) => !a.cards.length || !b.cards.length ? b.cards.length - a.cards.length || a.name.localeCompare(b.name) : score(a) - score(b) || b.cards.length - a.cards.length || a.name.localeCompare(b.name));
  const thru = (r, e) => r.cards.length >= e.holes ? 'F' : r.cards.length;
  function leadLine(s, brief) {
    const L = live(s); if (!L) return ''; const [a, b] = leaders(L.event); if (!a?.cards.length) return 'The field is on the course';
    const tied = leaders(L.event).filter(r => r.cards.length && score(r) === score(a)).length; return tied > 1 ? tied + ' tied for the lead at ' + par(score(a)) : (brief ? last(a.name) : a.name) + ' leads at ' + par(score(a));
  }

  // ---------- Models ----------
  const art = () => window.FairGolfArt, GROUND = .0;
  function person(c, x, y, kind, o, scale = 1) {
    const f = Math.floor(((o.phase || 0) % 1 + 1) % 1 * 8) / 8, tone = o.tone || 0, up = o.up ? 1 : 0;
    art().stamp(c, art().sprite(['tv', kind, tone, o.walk ? f : 'x', up].join(), FIG, o.heading || 0, (m, k) => {
      k.golfer(m, tone, 'walk', o.walk ? f : 0, 'iron', o.walk ? 1 : 0, false);
      if (kind === 'camera') {
        m.box([.9, 2.15, 11.5], 5, 1.7, 2.1, 0, DARK); m.tube([3.2, 2.15, 12.6], [5.3, 2.15, 12.6], .75, .95, '3c454f'); m.dot([5.7, 2.15, 12.6], .6, GLASS); m.box([0, 2.15, 13.6], 2, .9, .7, 0, METAL); m.box([-2.1, 2.15, 11.9], 1.2, 1.5, 1.7, 0, GOLD); m.dot([1.6, 2.15, 14.5], .34, GOLD);
      } else if (kind === 'boom') {
        m.tube([-1.5, 1.6, 9.5], [7.6, -.4, 20.5], .24, .2, DARK); m.tube([7.2, -.4, 20.1], [10.2, -.9, 19.4], .85, .7, '8a8f93'); for (const s of [-1, 1]) m.dot([.35, s * 1.42, 14.1], .58, DARK); m.box([-.2, -2.3, 6.3], 1.5, .9, 1.9, 0, DARK);
      } else if (kind === 'reporter') {
        m.tube([2.2, .9, 10.3], [2, .35, 12.2], .3, .3, DARK); m.dot([2, .3, 12.5], .62, GOLD); m.dot([.35, 1.45, 14.1], .5, DARK);
      } else if (kind === 'quiet') {
        const z = up ? 20 : 9; m.tube([1.4, 2.2, up ? 9.5 : 4.5], [1.4, 2.2, z], .24, .24, '8a6a42'); m.box([1.4, 2.2, z], .5, 5, 3.9, 0, WHITE); m.box([1.72, 2.2, z + .6], .12, 3.7, .7, 0, NAVY); m.box([1.72, 2.2, z + 2], .12, 3.7, .7, 0, NAVY);
      }
    }, kind === 'quiet' ? VOLUNTEER : kind === 'reporter' ? { shirt: 'd98a4e', pants: '3f4f6e', cap: '3b2a20', hat: 'none' } : CREW), x, y, scale);
  }
  const DECK = 23;
  function tower(c, x, y, heading, aim, part) {
    const a = art();
    if (part) { a.stamp(c, a.sprite('tvframe', [96, 124, 48, 104], heading, m => { m.shadow(7.5, 3.4); for (const f of [-4.2, 4.2]) for (const s of [-4.2, 4.2]) { m.tube([f, s, 0], [f, s, f > 0 ? 12 : 17], .42, .42, METAL); m.box([f, s, 0], 1.5, 1.5, .5, 0, DARK) } for (const s of [-4.2, 4.2]) { m.tube([-4.2, s, 1], [4.2, s, 11], .24, .24, METAL); m.tube([s, -4.2, 11], [s, 4.2, 1], .24, .24, METAL) } for (const z of [0, 1, 2]) m.box([9.5, 0, z], 2.6, 9, .8, 0, z % 2 ? 'a87f4c' : 'b98e58') }), x, y); return }
    a.stamp(c, a.sprite('tvtower', [96, 124, 48, 104], heading, (m, k) => {
      m.shadow(7.5, 3.4);
      for (const f of [-4.2, 4.2]) for (const s of [-4.2, 4.2]) { m.tube([f, s, 0], [f, s, DECK], .42, .42, METAL); m.box([f, s, 0], 1.5, 1.5, .5, 0, DARK) }
      for (const [z, t] of [[1, 11], [12, 21]]) for (const s of [-4.2, 4.2]) { m.tube([-4.2, s, z], [4.2, s, t], .24, .24, METAL); m.tube([s, -4.2, t], [s, 4.2, z], .24, .24, METAL) }
      m.box([0, 0, DECK - 1], 10.4, 10.4, 1, 0, 'b98e58');
      // A skirt with the network's stripe round the top.
      for (const q of [[4.9, 0, .3, 9.8], [-4.9, 0, .3, 9.8], [0, 4.9, 9.8, .3], [0, -4.9, 9.8, .3]]) { m.box([q[0], q[1], DECK - 5.2], q[2], q[3], 4.2, 0, NAVY); m.box([q[0] * 1.02, q[1] * 1.02, DECK - 3.6], q[2], q[3], 1, 0, GOLD) }
    }), x, y);
    if (aim != null) a.stamp(c, a.sprite('tvdeckcam', FIG, aim, (m, k) => {
      k.golfer(m, 6, 'walk', 0, 'iron', 0, false); const F = 3.4;
      for (const q of [0, 1, 2]) m.tube([F, 0, 9], [F + Math.cos(q * TAU / 3) * 1.8, Math.sin(q * TAU / 3) * 1.8, .1], .26, .26, DARK);
      m.box([F, 0, 9.2], 4.6, 2.1, 2.6, 0, '4a535d'); m.tube([F + 2, 0, 10.5], [F + 6, 0, 10.5], 1, 1.25, DARK); m.dot([F + 6.5, 0, 10.5], .85, GLASS); m.dot([F - 1.5, 0, 12.3], .4, GOLD);
    }, CREW), x, y - DECK);
    // The rail goes over the operator's boots.
    a.stamp(c, a.sprite('tvrail', [96, 124, 48, 104], heading, m => { const front = m.front > 0 ? 1 : -1, side = m.right > 0 ? 1 : -1; for (const z of [DECK + 3, DECK + 5.4]) { m.tube([4.8 * front, -4.8, z], [4.8 * front, 4.8, z], .24, .24, WHITE); m.tube([-4.8, 4.8 * side, z], [4.8, 4.8 * side, z], .24, .24, WHITE) } }), x, y);
  }
  function truck(c, x, y, heading, dish) {
    const a = art();
    a.stamp(c, a.sprite('tvtruck' + (dish ? 1 : 0), [200, 190, 100, 140], heading, (m, k) => {
      m.shadow(20, 8); m.box([0, 0, 2.2], 42, 6, 1.2, 0, DARK);
      m.box([-5.5, 0, 3.4], 30, 12, 15.5, 0, dish ? WHITE : NAVY); m.box([-5.5, 0, 8.6], 30.3, 12.3, 2.6, 0, GOLD); m.box([-5.5, 0, 6.8], 30.3, 12.3, 1, 0, dish ? NAVY : WHITE);
      // Equipment hatches, a side door with a step, and air conditioning on the roof.
      for (const s of [-1, 1]) { m.box([-14, s * 6.1, 12.5], 6, .3, 4, 0, DARK); m.box([1.5, s * 6.1, 4], 4, .3, 11, 0, METAL); m.box([1.5, s * 6.4, 11.4], 2.4, .2, 2.4, 0, GLASS) } m.box([1.5, 7.6, 1], 4, 2.6, .8, 0, METAL);
      for (const f of dish ? [3] : [-13, -3]) m.box([f, 0, 18.9], 5, 6, 1.8, 0, 'c9cfcc');
      m.box([15.2, 0, 3], 8, 11, 11.5, 0, WHITE); m.box([19.3, 0, 9], .5, 9.4, 4.4, 0, GLASS); for (const s of [-1, 1]) m.box([16.4, s * 5.6, 9], 3.6, .3, 4, 0, GLASS); m.box([19.8, 0, 2.6], 1, 11, 1.8, 0, DARK);
      for (const f of [14.5, -11, -15.5]) for (const s of [-5.6, 5.6]) k.wheel(m, f, s, 2.3, 0, 0);
      if (dish) {
        m.tube([-12, 0, 18.9], [-12, 0, 23], 1.3, 1, METAL); m.jacket([-12, 0, 23], [1.6, 1.6], 0, [-11, 0, 25.4], [7.6, 7.6], 0, WHITE); m.jacket([-11, 0, 25.45], [6.7, 6.7], 0, [-11, 0, 25.5], [6.5, 6.5], 0, 'cdd6d4');
        for (const q of [.3, 2.4, 4.5]) m.tube([-11 + Math.cos(q) * 6, Math.sin(q) * 6, 25.4], [-10, 0, 31.5], .22, .22, METAL); m.dot([-10, 0, 31.5], .9, GOLD);
      }
    }), x, y);
  }
  function tent(c, x, y, heading) {
    const a = art();
    a.stamp(c, a.sprite('tvtent', [150, 130, 75, 96], heading, (m, k) => {
      m.shadow(15, 7); const R = 10.5, sq = (r, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([f, s]) => [f * r, s * r, z]);
      for (const f of [-1, 1]) for (const s of [-1, 1]) m.tube([f * 10, s * 10, 0], [f * 10, s * 10, 10], .4, .4, METAL);
      m.box([0, 0, 0], 13, 5, 5.5, 0, NAVY); m.box([0, 0, 5.5], 14, 6, .6, 0, WHITE); for (const f of [-4, 0, 4]) m.box([f, 0, 6.1], 1.4, 1.4, 1.9, 0, f ? GOLD : GLASS);
      m.solid(sq(11.2, 9), sq(11.2, 11), NAVY); m.solid(sq(11.2, 11), sq(6, 15), WHITE); m.solid(sq(6, 15), sq(.7, 21), WHITE); m.tube([0, 0, 20.5], [0, 0, 24.5], .25, .25, METAL); m.box([1.5, 0, 22.6], 3, .3, 1.9, 0, GOLD);
    }), x, y);
  }
  function blimpModel(m, k) {
    const N = 16, L = [[54, .6, 0], [52, 4.6, 0], [47, 8.6, 0], [38, 12.6, 0], [25, 15.3, 0], [8, 16.4, 0], [-10, 15.8, .2], [-26, 13.2, .7], [-40, 9, 1.3], [-50, 4.8, 1.9], [-55, 1, 2.2]];
    const ring = ([f, r, z]) => Array.from({ length: N }, (_, i) => { const q = (i + .5) / N * TAU; return [f, Math.cos(q) * r, z + Math.sin(q) * r] });
    // Fins first, so the hull covers their roots.
    for (const q of [Math.PI / 2, 0, Math.PI, -Math.PI / 2]) { const at = (f, r) => [f, Math.cos(q) * r, 1.6 + Math.sin(q) * r], t = .6, w = Math.abs(Math.sin(q)) > .5 ? [0, t, 0] : [0, 0, t], P = [at(-34, 8), at(-50, 4), at(-57, 15), at(-46, 17)]; const lo = P.map(p => [p[0], p[1] - w[1], p[2] - w[2]]), hi = P.map(p => [p[0], p[1] + w[1], p[2] + w[2]]); m.solid(lo, hi, GOLD); m.solid([...lo].reverse(), [...hi].reverse(), GOLD) }
    for (let r = 0; r + 1 < L.length; r++) { const p = ring(L[r]), q = ring(L[r + 1]); for (let i = 0; i < N; i++) { const j = (i + 1) % N, up = Math.sin((i + 1) / N * TAU); m.face([p[j], p[i], q[i], q[j]], r === 0 || r >= L.length - 2 ? GOLD : up < -.45 ? NAVY : up < -.1 ? GOLD : WHITE) } }
    m.box([8, 0, -21.5], 18, 5.4, 5.6, 0, NAVY); m.box([8, 0, -19.2], 18.3, 5.7, 2, 0, GLASS); m.box([17.4, 0, -20.6], 1.4, 4.4, 3.4, 0, GLASS);
    for (const s of [-1, 1]) { m.tube([-2, s * 2.6, -18.5], [-2, s * 7, -17.5], .5, .5, METAL); m.tube([-4.4, s * 7.4, -17.4], [.4, s * 7.4, -17.4], 1.5, 1.7, DARK) } m.dot([14, 0, -22.4], 1.3, DARK);
  }

  // ---------- Small pixel lettering, 3 wide and 5 tall ----------
  const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '−': '000000111000000', '-': '000000111000000', '+': '000010111010000', '’': '010010000000000', "'": '010010000000000', '&': '010101010101011', '.': '000000000000010' };
  const plain = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), wide = t => t.length * 4 - 1;
  function letters(c, t, x, y, col) { c.fillStyle = col; for (const ch of plain(t)) { const g = FONT[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); x += 4 } }
  const canvas = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q };
  let boardKey = '', boardArt = null;
  function board(c, x, y, L) {
    const soon = L.soon, top = soon ? [] : leaders(L.event).slice(0, 5), key = [L.event?.id, L.over, soon, ...top.map(r => r.name + score(r) + r.cards.length)].join(), W = 66, T = 50;
    if (key !== boardKey) {
      boardKey = key; boardArt = canvas(W, T); const b = boardArt.getContext('2d'), box = (x, y, w, h, f) => { b.fillStyle = f; b.fillRect(x, y, w, h) };
      box(0, 0, W, T, '#1c2c44'); box(1, 1, W - 2, T - 2, '#24406a'); box(1, 1, W - 2, 9, '#f5a12c'); letters(b, soon ? 'CHANNEL' : L.over ? 'FINAL' : 'LEADERS', 4, 3, '#2b1500'); if (soon) [['TELEVISED', '#ffffff'], ['OPEN', '#ffffff'], [soon, '#ffe06a'], ['9 AM', '#ffe06a']].forEach(([t, f], i) => letters(b, t, Math.round((W - wide(t)) / 2), 13 + i * 9, f)); letters(b, '19', W - 11, 3, '#2b1500');
      top.forEach((r, i) => { const Y = 12 + i * 7.4 | 0; if (i % 2 === 0) box(2, Y - 1, W - 4, 7, '#2f5082'); const on = r.cards.length; letters(b, last(r.name).slice(0, 8), 4, Y, '#ffffff'); const t = on ? par(score(r)) : '·'; letters(b, t, W - 4 - wide(t), Y, '#ffe06a') });
    }
    const X = Math.round(x - W / 2), Y = Math.round(y - T - 12); c.fillStyle = '#26392f55'; c.fillRect(X + 4, Math.round(y) - 1, W - 4, 3);
    for (const q of [8, W - 11]) { c.fillStyle = '#8f9a9c'; c.fillRect(X + q, Y + T, 3, 12); c.fillStyle = '#6c7779'; c.fillRect(X + q + 2, Y + T, 1, 12) }
    c.fillStyle = '#101a29'; c.fillRect(X - 1, Y - 1, W + 2, T + 2); c.drawImage(boardArt, X, Y);
  }

  // ---------- Where things stand for this tournament ----------
  let plan = null, planKey = '', stood = {};
  const route = h => h.points?.length ? h.points.map(p => Array.isArray(p) ? { x: p[0], y: p[1] } : p) : [h.tee, h.pin];
  function setup(G) {
    const s = G.s, L = live(s), e = L?.event || { holes: 18 }, key = [s.mapSeed, G.revision, s.holes.length, (e.route || '') + ''].join(); if (planKey === key) return plan; planKey = key;
    const holes = (e.route || Array.from({ length: Math.min(e.holes, s.holes.length) }, (_, i) => i)).map(i => s.holes[i]).filter(Boolean), lines = s.holes.map(route);
    const off = (p, skip) => { let d = 99; lines.forEach((l, n) => { if (s.holes[n] === skip) return; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], q = (b.x - a.x) ** 2 + (b.y - a.y) ** 2, t = q ? clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / q, 0, 1) : 0; d = Math.min(d, Math.hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t)) } }); return d };
    const build = Object.values(s.props).filter(p => p && A.amenities[p.makes || p.kind]), blocked = (x, y) => A.houseArea(x, y) || build.some(p => { const a = A.amenities[p.makes || p.kind]; return Math.abs(x - p.x) < a.width / 2 + .3 && Math.abs(y - p.y) < a.height / 2 + .3 });
    const thing = (x, y) => { const k = A.key(x, y); return k in s.props ? !!s.props[k] : !!A.baseProps[k] };
    const open = (x, y) => A.valid(x, y) && !blocked(x, y) && !['water', 'green', 'fringe', 'tee', 'bunker', 'path'].includes(A.material(s, x, y)) && !thing(x, y);
    const taken = [], clear = (x, y, r) => taken.every(t => Math.hypot(t.x - x, t.y - y) > r + t.r);
    // The nearest level, empty patch of ground to a place.
    function patch(name, c, w, h, lo, hi, gap) {
      // Once it's up it stays put, unless somebody builds there.
      const fits = q => { for (let i = -w / 2; i <= w / 2; i += .5) for (let j = -h / 2; j <= h / 2; j += .5) if (!open(q.x + i, q.y + j)) return false; return off(q) >= gap }, old = stood[name];
      if (old && old.seed === s.mapSeed && fits(old)) { taken.push({ ...old, r: Math.max(w, h) / 2 }); return old }
      let best = null, score = 1e9;
      for (let x = Math.floor(c.x - hi); x <= c.x + hi; x++) for (let y = Math.floor(c.y - hi); y <= c.y + hi; y++) {
        const q = { x: x + .5, y: y + .5 }, d = dist(c, q); if (d < lo || d > hi || d > score || !clear(q.x, q.y, Math.max(w, h) / 2)) continue;
        if (!fits(q)) continue; best = q; score = d;
      }
      if (best) { best.seed = s.mapSeed; taken.push({ ...best, r: Math.max(w, h) / 2 }) } return stood[name] = best;
    }
    const home = { x: A.HOUSE.x, y: A.HOUSE.y }, stand = build.find(p => p.kind === 'grandstand'), end = holes.at(-1), out = { trucks: [], tents: [], boards: [], towers: [], crowds: [], ropes: [], holes };
    const main = patch('main', { x: home.x + 1, y: home.y + 5.5 }, 4, 4, 0, 24, 2); if (main) out.boards.push(main);
    const yard = main || home; for (let i = 0; i < 2; i++) { const p = patch('truck' + i, stand || yard, 3.4, 1.8, 2, 26, 2.3); if (p) out.trucks.push({ ...p, dish: !i }) }
    for (let i = 0; i < 2; i++) { const p = patch('tent' + i, i && stand ? stand : yard, 2, 2, i && stand ? 1.5 : 4.5, 26, 2.3); if (p) out.tents.push(p) }
    if (end && dist(end.pin, yard) > 14) { const p = patch('end', end.pin, 3, 2, 4, 13, 2.6); if (p) out.boards.push(p) }
    // Camera towers at the last green, a short hole and a few more spread round the course.
    const short = holes.filter(h => h.par === 3 && h !== end).sort((a, b) => a.id - b.id)[0], want = [end, short, ...[.28, .5, .72, .1].map(k => holes[Math.floor(k * holes.length)])].filter((h, i, l) => h && l.indexOf(h) === i).slice(0, 5);
    for (const [n, h] of want.entries()) {
      const line = route(h), from = line.at(-2) || h.tee, back = Math.atan2(h.pin.y - from.y, h.pin.x - from.x);
      const edge = a => { for (let r = 2; r < 7; r += .25) { const x = h.pin.x + Math.cos(a) * r, y = h.pin.y + Math.sin(a) * r; if (!A.valid(x, y)) return 0; if (!['green', 'fringe', 'bunker'].includes(A.material(s, x, y))) return r } return 0 };
      let spot = null; for (const r of [1.6, 2.4, .9, 3.3]) { for (const q of [.5, -.5, .9, -.9, 1.4, -1.4, 0, 2, -2]) { const a = back + q, R = edge(a) + r, p = { x: h.pin.x + Math.cos(a) * R, y: h.pin.y + Math.sin(a) * R }; if (R > r && open(p.x, p.y) && open(p.x + .5, p.y) && open(p.x, p.y + .5) && off(p, h) > 1.5 && clear(p.x, p.y, .7)) { spot = { ...p, hole: h, n }; break } } if (spot) break }
      if (spot) { out.towers.push(spot); taken.push({ ...spot, r: .7 }) }
      if (n > 2) continue;
      // A roped crowd behind this green, two or three deep.
      const crowd = { hole: h, people: [], rope: [] }, arc = n ? 1.9 : 2.7, rows = n ? 2 : 3;
      for (let a = -arc / 2; a <= arc / 2 + .01; a += .14) {
        const q = back + a, R = edge(q); if (!R) continue; const at = r => ({ x: h.pin.x + Math.cos(q) * r, y: h.pin.y + Math.sin(q) * r }), rope = at(R + .55); if (open(rope.x, rope.y)) crowd.rope.push({ ...rope, a }); else crowd.rope.push(null);
        for (let k = 0; k < rows; k++) { const id = Math.round((a + 2) * 50) * 7 + k, seat = H(id, h.id, 41); if (seat < .22) continue; const p = at(R + .98 + k * .55 + H(id, h.id, 42) * .22); if (open(p.x, p.y) && off(p, h) > 1.3 && clear(p.x, p.y, .2)) crowd.people.push({ ...p, look: q + Math.PI, tone: id % LOOKS, seed: H(id, h.id, 43) }) }
      }
      if (crowd.people.length) { const v = crowd.people.find(p => Math.abs(wrap(p.look - back - Math.PI)) > arc * .3); if (v) v.quiet = true; out.crowds.push(crowd) }
      // Rope down both sides of the fairway.
      const pts = []; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], d = dist(a, b); for (let t = 0; t < d; t += .5) pts.push({ x: a.x + (b.x - a.x) * t / d, y: a.y + (b.y - a.y) * t / d, h: Math.atan2(b.y - a.y, b.x - a.x) }) }
      for (const side of [-1, 1]) { const run = []; for (let i = Math.floor(pts.length * .14); i < pts.length * .84; i += 3) { const p = pts[i], q = { x: p.x + Math.cos(p.h + side * Math.PI / 2) * 2.7, y: p.y + Math.sin(p.h + side * Math.PI / 2) * 2.7 }; run.push(open(q.x, q.y) && off(q, h) > 1.6 ? q : null) } out.ropes.push(run) }
    }
    for (const k of out.crowds) out.ropes.push(k.rope);
    const xs = s.holes.map(h => h.pin.x), ys = s.holes.map(h => h.pin.y), mid = l => (Math.min(...l) + Math.max(...l)) / 2; out.sky = { x: mid(xs), y: mid(ys), rx: Math.max(7, (Math.max(...xs) - Math.min(...xs)) * .38), ry: Math.max(6, (Math.max(...ys) - Math.min(...ys)) * .36) }; out.open = open;
    return plan = out;
  }

  // ---------- Galleries and roving crews ----------
  const people = id => { let h = Math.imul(id + 77, 2654435761) >>> 0; h ^= h >>> 15; return { tone: [3, 41, 88, 132, 205, 310, 477, 560, 701, 912][id % LOOKS], style: [0, 2, 3, 4, 6, 1, 4, 7, 5, 0][id % LOOKS], build: [0, 1, 2, 3, 4, 5, 0, 2, 1, 4][id % LOOKS], seed: (h % 1000) / 1000 } };
  let mem = null, air = 0, lastAir = 0;
  const KINDS = ['camera', 'boom', 'reporter'];
  function memory(s, e) {
    if (mem?.id === e.id && mem.seed === s.mapSeed) return mem;
    return mem = { id: e.id, seed: s.mapSeed, at: 0, groups: new Map(), crews: [null, null], cards: new Map(e.field.map(r => [r.guest, r.cards.length])), cheers: [], grown: 0, quote: null, nextQuote: 0, air: 0, lead: null, news: [] };
  }
  const WET = new Set(['water']), KEEP = new Set(['water', 'green', 'fringe', 'tee', 'bunker']);
  function stepOne(p, to, dt, speed, m) {
    let gap = Math.hypot(to.x - p.x, to.y - p.y);
    // Too far to walk in time: they turn up at the new spot.
    if (gap > 11) { p.x = to.x; p.y = to.y; p.fade = 0; gap = 0 }
    if (!p.going && gap > .38) p.going = true;
    if (p.going && dt) { const go = Math.min(gap, Math.max(speed, gap * speed * .55) * dt); if (gap > .05) { const h = Math.atan2(to.y - p.y, to.x - p.x); p.h = p.h == null ? h : p.h + wrap(h - p.h) * Math.min(1, dt * 9 + .12); p.x += (to.x - p.x) / gap * go; p.y += (to.y - p.y) / gap * go; p.step += go } if (gap - go < .06) p.going = false }
    p.fade = Math.min(1, (p.fade ?? 0) + dt * 1.6 + (m.fast ? 1 : 0));
  }
  function update(G, E) {
    const s = G.s, L = live(s), e = L.event, m = memory(s, e), P = setup(G), now = E.now, real = m.at ? clamp((now - m.at) / 1000, 0, .12) : 0, dt = s.paused || s.night ? 0 : real, speed = 2.9 * Math.max(1, s.speed || 1), fast = !m.at; m.at = now; m.fast = fast; m.air += real;
    const ranked = leaders(e), cut = small() ? .6 : 1;
    // New scores: a cheer from whoever is watching, louder for a birdie.
    for (const r of e.field) { const had = m.cards.get(r.guest) ?? 0; if (r.cards.length > had) { const c = r.cards.at(-1), d = c.strokes - c.par; m.cards.set(r.guest, r.cards.length); if (d <= 0) m.cheers.push({ guest: r.guest, hole: c.hole, big: d < 0, at: now }); m.news.push({ name: r.name, hole: c.hole, d, strokes: c.strokes, guest: r.guest, at: now }) } }
    m.cheers = m.cheers.filter(c => now - c.at < 4200); m.news = m.news.filter(c => now - c.at < 15000);
    const field = new Map(); for (const g of s.guests) if (g.eventId === e.id) field.set(g.id, g);
    if (!L.over) for (const [n, r] of ranked.entries()) {
      const g = field.get(r.guest); if (!g) { m.groups.delete(r.guest); continue }
      const pose = window.FairMotion.guestAt(g, s, G.phaseProgress, E.worldTime) || g; let q = m.groups.get(g.id);
      const want = Math.round(((r.cards.length ? PEOPLE[n] : 0) || REST + (g.regular ? 5 : 0)) * cut); if (!q) m.groups.set(g.id, q = { list: [], trail: [], rank: n });
      q.rank = n; q.g = g; q.pose = pose;
      const t = q.trail, end = t.at(-1); if (!end || dist(end, pose) > .3) { if (end && dist(end, pose) > 6) t.length = 0; t.push({ x: pose.x, y: pose.y }); if (t.length > 40) t.shift() }
      // People drift over one at a time as somebody climbs the board, and wander off again as they drop.
      if (fast) while (q.list.length < want) q.list.push({ id: g.id * 31 + q.list.length * 7, x: pose.x, y: pose.y, step: 0, new: true });
      else if (dt && now - (q.grown || 0) > 900 / (s.speed || 1)) { q.grown = now; if (q.list.length < want) { const a = H(g.id, q.list.length, 9) * TAU; q.list.push({ id: g.id * 31 + q.list.length * 7, x: pose.x + Math.cos(a) * 4, y: pose.y + Math.sin(a) * 4, step: 0, fade: 0 }) } else if (q.list.length > want) q.list.at(-1).leaving = true }
      place(G, P, q, pose, g, now, dt, speed, m);
    }
    else m.groups.clear();
    for (const id of m.groups.keys()) if (!field.has(id)) m.groups.delete(id);
    // Two crews on foot: one with the leader, one with whoever is chasing.
    const out = ranked.filter(r => field.has(r.guest));
    for (let n = 0; n < 2; n++) {
      const r = out[n], q = r && m.groups.get(r.guest); if (!q) { m.crews[n] = null; continue }
      // Stay with the same golfer for a while, so a tie at the top doesn't have them running back and forth.
      let c = m.crews[n]; const other = m.crews[1 - n]; if (!c || !m.groups.has(c.guest) || c.guest !== r.guest && now - c.since > 20000 && other?.guest !== r.guest) c = m.crews[n] = { guest: other?.guest === r.guest && out[1 - n] ? out[1 - n].guest : r.guest, since: now, list: c?.list || KINDS.slice(0, n ? 2 : 3).map(kind => ({ kind, x: q.pose.x, y: q.pose.y, step: 0, fade: 0 })) };
      const o = m.groups.get(c.guest); if (!o) continue; const aim = o.aim ?? 0, side = o.side || 1;
      c.list.forEach((p, i) => { const a = aim + side * [1.25, 1.6, 2.3][i], R = [2.1, 2.55, 2.7][i] * (o.close ? 1.15 : 1); let to = { x: o.pose.x + Math.cos(a) * R, y: o.pose.y + Math.sin(a) * R }; if (!p.slot || now - p.look > 260) { p.look = now; p.slot = A.valid(to.x, to.y) && !WET.has(A.material(s, to.x, to.y)) ? to : { x: o.pose.x - Math.cos(aim) * (1 + i * .5), y: o.pose.y - Math.sin(aim) * (1 + i * .5) } } stepOne(p, p.slot, dt, speed * 1.1, m); p.wet = !A.valid(p.x, p.y) || WET.has(A.material(s, p.x, p.y)) && !s.bridges?.[A.key(p.x, p.y)]; p.face = Math.atan2(o.pose.y - p.y, o.pose.x - p.x) });
    }
    return { L, m, P, ranked };
  }
  const moving = pose => pose.action === 'walk' && (pose.amp ?? 1) > .3 && pose.settle == null || pose.action === 'ride';
  function place(G, P, q, pose, g, now, dt, speed, m) {
    const s = G.s, hole = s.holes[g.hole]; if (!hole) return; const going = moving(pose), pin = hole.pin, toPin = dist(pose, pin), close = toPin < 3.6 && g.swings > 0; q.close = close; q.hole = hole;
    const line = route(hole), from = line.at(-2) || hole.tee, back = Math.atan2(pin.y - from.y, pin.x - from.x), head = going ? pose.heading || 0 : Math.atan2(pin.y - pose.y, pin.x - pose.x);
    q.aim = head; q.side ||= H(g.id, 5, 3) < .5 ? -1 : 1;
    const mode = going ? 'walk' : close ? 'green' : 'shot' + Math.round(pose.x * 2) + ',' + Math.round(pose.y * 2), changed = mode !== q.mode; q.mode = mode;
    q.list.forEach((p, i) => {
      const k = people(p.id), side = (i % 2 ? 1 : -1) * q.side, row = i >> 1;
      if (!p.slot || changed || going && now - p.look > 200 + k.seed * 120 || now - p.look > 1500) {
        p.look = now; let to = null;
        const tries = going ? [1, .6, .25] : [1, 1.35, 1.75, 2.3];
        for (const z of tries) {
          if (going) {
            // Strung out behind, along the way the golfer came.
            const need = 1.5 + row * .5 + k.seed * .5; let far = 0, n = q.trail.length - 1, at = pose; while (n >= 0 && far < need) { far += dist(at, q.trail[n]); at = q.trail[n]; n-- } const prev = q.trail[Math.max(0, n)] || at, h = dist(prev, at) > .05 ? Math.atan2(at.y - prev.y, at.x - prev.x) : head;
            const lat = side * (.75 + k.seed * 1.5) * z; to = { x: at.x - Math.cos(h) * Math.max(0, need - far) + Math.cos(h + Math.PI / 2) * lat, y: at.y - Math.sin(h) * Math.max(0, need - far) + Math.sin(h + Math.PI / 2) * lat };
          } else if (close) { const spread = Math.min(4.4, .36 * q.list.length + .5), a = back + (q.list.length > 1 ? (i / (q.list.length - 1) - .5) * spread : 0) + (k.seed - .5) * .1, R = (3.5 + (i % 3) * .5 + k.seed * .2) * (.9 + z * .1) + (z - 1) * 2; to = { x: pin.x + Math.cos(a) * R, y: pin.y + Math.sin(a) * R } }
          else { const a = head + Math.PI + side * (.45 + (row % 5) * .26 + k.seed * .08), R = (2.05 + Math.floor(row / 5) * .65 + (row % 2) * .4 + k.seed * .25) * z; to = { x: pose.x + Math.cos(a) * R, y: pose.y + Math.sin(a) * R } }
          if (A.valid(to.x, to.y) && !(going ? WET : KEEP).has(A.material(s, to.x, to.y)) && !A.houseArea(to.x, to.y)) break; to = null;
        }
        p.hide = !to; if (to) p.slot = to;
        p.wet = A.valid(p.x, p.y) ? WET.has(A.material(s, p.x, p.y)) && !s.bridges?.[A.key(p.x, p.y)] : true;
      }
      if (p.new && p.slot) { p.x = p.slot.x; p.y = p.slot.y; p.new = false }
      if (p.slot) stepOne(p, p.slot, dt, speed * (.94 + k.seed * .14), m);
      if (p.leaving) { p.fade -= dt * 3.2; if (p.fade <= 0) p.gone = true }
      p.face = Math.atan2(pose.y - p.y, pose.x - p.x);
    });
    q.list = q.list.filter(p => !p.gone);
  }

  // ---------- Drawing ----------
  const PUT = [['#6d4522', 2], ['#8a5a2f', 1]];
  function rope(c, a, b) { if (!a) return; c.fillStyle = '#26392f44'; c.fillRect(Math.round(a.x), Math.round(a.y), 3, 1); c.fillStyle = '#f2f0e8'; c.fillRect(Math.round(a.x), Math.round(a.y) - 7, 1, 7); c.fillStyle = '#f5a12c'; c.fillRect(Math.round(a.x), Math.round(a.y) - 7, 1, 2); if (!b) return; const n = Math.max(1, Math.round(Math.abs(b.x - a.x))), m = Math.max(n, Math.round(Math.abs(b.y - a.y))); c.fillStyle = '#ffd98a'; for (let i = 0; i <= m; i++) { const t = i / m; c.fillRect(Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t - 6 + Math.sin(t * Math.PI) * 2), 1, 1) } }
  const fan = (c, x, y, k, o) => art().draw(c, 'golfer', x, y, 1, k.tone % 12, { action: o.cheer != null ? 'cheer' : 'walk', amp: o.walk ? 1 : 0, carry: false, bag: false, heading: o.heading, phase: o.cheer != null ? Math.round(o.cheer * 6) / 6 : o.walk ? Math.floor((o.phase % 1 + 1) % 1 * 8) / 8 : 0, tone: k.tone, style: k.style, build: k.build, lefty: false });
  // Adds everything to the depth-sorted list. E has the view's own helpers.
  function scene(G, E) {
    const s = G.s, on = live(s), days = on ? null : ahead(s); if (!on && (days == null || days > 1) || !G.club.unlocked()) return null;
    const { items, ground, depth, turn, cam, w, h, worldTime } = E, dark = !!s.night, L = on || { soon: days ? 'TOMORROW' : 'TODAY', over: false }, P = setup(G), q = turn * Math.PI / 2, pad = 40, m = on && !dark ? update(G, E).m : { groups: new Map(), crews: [], cheers: [] };
    air += lastAir ? clamp((E.now - lastAir) / 1000, 0, .12) : 0; lastAir = E.now;
    const seen = (p, up = 30) => { const x = p.x * cam.scale + cam.tx, y = p.y * cam.scale + cam.ty; return x > -pad * cam.scale && x < w + pad * cam.scale && y > -12 * cam.scale && y < h + up * cam.scale };
    const put = (p, d, paint, up) => { const at = ground(p.x, p.y); if (seen(at, up)) items.push({ x: p.x, y: p.y, kind: 'site', depth: depth(p.x, p.y) + d, paint: (c, z) => paint(c, z) }) };
    for (const t of P.trucks) put(t, .9, (c, p) => truck(c, p.x, p.y, q, t.dish), 50);
    for (const t of P.tents) put(t, .7, (c, p) => tent(c, p.x, p.y, q), 40);
    for (const b of P.boards) put(b, .4, (c, p) => board(c, p.x, p.y, L), 70);
    const building = days === 1 && !dark && s.minutes < 1020, half = days === 1 && s.minutes < 900;
    if (building) rig(P, put, q, worldTime);
    const field = [...m.groups.values()];
    const pod = L.over && facing(P, turn)?.spot;
    for (const t of P.towers) {
      // Nobody films the trophy with a tower in the way: the one beside the winner has been wheeled off.
      if (pod && dist(t, pod) < 3.6) continue;
      // The operator stays on whoever is nearest, and swings round rather than snapping.
      const near = field.map(f => [dist(f.pose, t), f]).sort((a, b) => a[0] - b[0])[0], to = near && near[0] < 22 ? Math.atan2(near[1].pose.y - t.y, near[1].pose.x - t.x) : Math.atan2(t.hole.pin.y - t.y, t.hole.pin.x - t.x); t.aim = t.aim == null ? to : t.aim + clamp(wrap(to - t.aim), -.05, .05);
      put(t, .5, (c, p) => tower(c, p.x, p.y, q, dark || days === 1 ? null : t.aim + q, half && t.n * 45 + 660 > s.minutes), 60);
    }
    if (!half) for (const run of P.ropes) for (let i = 0; i < run.length; i++) if (run[i]) put(run[i], .05, (c, p) => { const b = run[i + 1] && ground(run[i + 1].x, run[i + 1].y); rope(c, p, b) });
    if (dark) return { L, m, P };
    const cheering = (id, hole, seed) => { const x = m.cheers.find(c => c.guest === id || hole && c.hole === hole); if (!x) return null; const t = (E.now - x.at) / 1000 - seed * .5; return t > 0 && t < (x.big ? 3.2 : 1.5) && (x.big || seed < .5) ? t / 1.1 % 1 : null };
    // The seats fill up from eight on the morning of the day.
    const full = on ? 1 : days ? 0 : clamp((s.minutes - 470) / 60, 0, 1);
    for (const k of P.crowds) {
      const busy = field.find(f => f.hole === k.hole && dist(f.pose, k.hole.pin) < 7), hush = busy && ['address', 'setup', 'swing'].includes(busy.pose.action);
      for (const [i, p] of k.people.entries()) { if (pod && dist(p, pod) < 3 || i % 5 > 2 && small() || full < 1 && p.seed > full) continue; put(p, .06, (c, z) => { const heading = (busy ? Math.atan2(busy.pose.y - p.y, busy.pose.x - p.x) : p.look + Math.sin(worldTime / 2600 + p.seed * 9) * .3) + q; p.quiet ? person(c, z.x, z.y, 'quiet', { heading, up: hush, tone: 2 }) : fan(c, z.x, z.y, people(p.tone), { heading, cheer: L.over ? null : cheering(null, k.hole.id, p.seed) }) }) }
    }
    for (const g of field) for (const p of g.list) { if (p.hide && !p.going || p.wet || p.fade <= 0) continue; const k = people(p.id); put(p, .05, (c, z) => { const f = p.fade; if (f < 1) c.globalAlpha = f; fan(c, z.x, z.y, k, { walk: p.going, phase: p.step / .7, heading: (p.going ? p.h : p.face) + q, cheer: p.going ? null : cheering(g.g.id, null, k.seed) }); if (f < 1) c.globalAlpha = 1 }) }
    for (const r of m.crews) if (r) for (const p of r.list) if (!p.wet && !(p.hide && !p.going)) put(p, .07, (c, z) => { if (p.fade < 1) c.globalAlpha = p.fade; person(c, z.x, z.y, p.kind, { walk: p.going, phase: p.step / .7, heading: (p.going && p.kind !== 'camera' ? p.h : p.face ?? 0) + q, tone: { camera: 8, boom: 3, reporter: 0 }[p.kind] }); if (p.fade < 1) c.globalAlpha = 1 });
    if (L.over) ceremony(L, P, E, put, q);
    return { L, m, P };
  }
  // The day before: hard hats at the towers, boxes by the trucks and somebody being told where to stand.
  function rig(P, put, q, time) {
    const K = window.FairSite.kit, hand = (p, i, v) => put(p, .2, (c, z) => { const turnTo = (i * 1.7 + Math.sin(time / 1700 + i * 2) * .5) + q; art().stamp(c, art().sprite('tvhand' + v, K.SIZE, turnTo, (m, k) => K.worker(m, k, 'stand', 0, v, K.SUIT), K.SUIT), z.x, z.y) });
    P.towers.forEach((t, i) => { for (const [k, d] of [[0, 1.05], [1, 1.25]]) { const a = i * 2.1 + k * 2.4, p = { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d }; if (P.open(p.x, p.y)) hand(p, i + k, (i + k) % 4) } });
    P.trucks.forEach((t, i) => { const p = { x: t.x + .6, y: t.y + 1.3 }; if (!P.open(p.x, p.y)) return; hand({ x: p.x + 1, y: p.y }, i + 3, i + 1); put(p, .1, (c, z) => { const X = Math.round(z.x), Y = Math.round(z.y); for (const [x, y, w, h, f] of [[-9, -6, 9, 7, '#2b333d'], [-9, -6, 9, 2, '#4a535d'], [1, -5, 8, 6, '#2f4f7f'], [1, -5, 8, 1, '#f5a12c'], [-6, -12, 8, 6, '#3c454f'], [-6, -12, 8, 1, '#8a8f93']]) { c.fillStyle = f; c.fillRect(X + x, Y + y, w, h) } }); if (!i) put({ x: p.x - 1.2, y: p.y + .3 }, .1, (c, z) => person(c, z.x, z.y, 'reporter', { heading: q + .4 })) });
  }
  // The trophy, in front of the big board, until the club closes. While finale.js has the camera there (`stage`, in
  // seconds), the winner walks in, Gus hands it over and the confetti goes up. Otherwise it has already happened.
  const HANDOVER = 4.2; let stage = null; const presenting = t => { stage = t }, facing = (P, turn) => { const at = P.boards[0], a = Math.PI / 4 - turn * Math.PI / 2; return at && { a, spot: { x: at.x + Math.cos(a) * 2.9, y: at.y + Math.sin(a) * 2.9 } } };
  const podium = G => facing(setup(G), G.s.cameraTurn || 0)?.spot || null;
  function cup(c, x, y) { for (const [X, Y, W, T, f] of [[0, -3, 7, 3, '#5a3b26'], [2, -6, 3, 3, '#c98a1e'], [0, -12, 7, 6, '#f5c542'], [1, -12, 2, 5, '#fff0a8'], [-1, -11, 1, 3, '#c98a1e'], [7, -11, 1, 3, '#c98a1e']]) { c.fillStyle = f; c.fillRect(Math.round(x) - 3 + X, Math.round(y) + Y, W, T) } }
  function ceremony(L, P, E, put, q) {
    const f = facing(P, E.turn); if (!f) return; const { a, spot } = f, T = stage ?? 99, best = Math.min(...L.event.field.map(r => r.strokes)), won = L.event.field.filter(r => r.strokes === best).slice(0, 3);
    // In from whichever side has more open ground.
    const reach = side => { let d = 0; while (d < 4 && P.open(spot.x + Math.cos(side) * (d + .3), spot.y + Math.sin(side) * (d + .3))) d += .3; return d }, A1 = a + Math.PI / 2, A2 = a - Math.PI / 2, r1 = reach(A1), r2 = reach(A2), side = r1 >= r2 ? A1 : A2, far = Math.max(r1, r2), k = clamp((T - .8) / 2.6, 0, 1), away = far * (1 - k), got = T >= HANDOVER;
    won.forEach((r, i) => { const d = away + i, p = { x: spot.x + Math.cos(side) * d, y: spot.y + Math.sin(side) * d }; put(p, .3, (c, z) => { const look = window.FairMotion.lookFor({ id: r.guest, regular: r.regular }), walk = k > 0 && k < 1 && far > .1; art().draw(c, 'golfer', z.x, z.y, 1, r.v || 0, walk ? { action: 'walk', carry: false, amp: Math.min(1, k * 8 + .2, (1 - k) * 8 + .2), heading: side + Math.PI + q, phase: k * far / .7, ...look } : got ? { action: 'cheer', carry: false, heading: .6, phase: stage == null ? E.worldTime / 1500 % 1 : Math.min(1, (T - HANDOVER) / 1.2) * .5 + (T > HANDOVER + 1.2 ? .5 * ((T - HANDOVER - 1.2) / 1.5 % 1) : 0), ...look } : { action: 'walk', amp: 0, carry: false, heading: k >= 1 ? side + Math.PI + q : .6, phase: 0, ...look }); if (!i && got) cup(c, z.x, z.y - 16) }) });
    const host = { x: spot.x - Math.cos(side) * .95, y: spot.y - Math.sin(side) * .95 };
    put(host, .28, (c, z) => { art().stamp(c, art().sprite('tvgus' + (got ? 0 : 1), FIG, side + q, (m, k) => k.golfer(m, 0, 'walk', 0, 'iron', 0, false), { shirt: '3a444a', pants: 'b39b6a', cap: 'a99a7e' }), z.x, z.y, 1); if (!got) { const s = Math.cos(side + q) - Math.sin(side + q) > 0 ? 1 : -1, j = clamp((T - HANDOVER + .5) / .5, 0, 1); cup(c, z.x + s * (5 + j * 4), z.y - 6 - j * 5) } });
    for (let i = 0; i < (small() ? 14 : 26); i++) { const k = people(i), b = a + Math.PI + (i % 13 / 12 - .5) * 2.7, R = 2.15 + Math.floor(i / 13) * .5 + k.seed * .2, p = { x: spot.x + Math.cos(b) * R, y: spot.y + Math.sin(b) * R }; if (P.open(p.x, p.y)) put(p, .05, (c, z) => { const roar = stage != null && got && T < HANDOVER + 5, t = (E.worldTime / 1100 + k.seed * 5) % (roar ? 1.3 : 6); fan(c, z.x, z.y, k, { heading: b + Math.PI + q, cheer: (stage == null || got) && t < 1 ? t : null }) }) }
    if (stage != null && got) put(spot, 9, (c, z) => { const t = T - HANDOVER, n = small() ? 46 : 80; for (let i = 0; i < n; i++) { const a = H(i, 1, 61), b = H(i, 2, 62), d = H(i, 3, 63), u = t - d * 1.6; if (u < 0 || u > 4.6) continue; const x = z.x + (a - .5) * 110 * Math.min(1, u * 1.1) + Math.sin(u * 3 + i) * 3, y = z.y - 30 - b * 46 * Math.sin(Math.min(1, u) * Math.PI / 2) + Math.max(0, u - .7) * 20; if (y > z.y + 8) continue; c.fillStyle = ['#f5c542', '#ffffff', '#7fb2ea', '#f5a12c', '#8fd0b8'][i % 5]; c.fillRect(Math.round(x), Math.round(y), 2, Math.sin(u * 9 + i) > 0 ? 2 : 1) } });
  }

  // ---------- The blimp ----------
  // A long, thin loop across the screen, so it's side-on nearly all the time, whichever way the camera is turned.
  function flight(G, turn = 0) { const { sky } = setup(G), R = Math.max(sky.rx, sky.ry) * 1.15, r = R * .16, t = air * .42 / R + H(G.s.mapSeed || 1, 3, 7) * TAU, a = -Math.PI / 4 - turn * Math.PI / 2, u = Math.cos(t) * R, v = Math.sin(t) * r, du = -Math.sin(t) * R, dv = Math.cos(t) * r; return { x: sky.x + Math.cos(a) * u - Math.sin(a) * v, y: sky.y + Math.sin(a) * u + Math.cos(a) * v, heading: a + Math.atan2(dv, du) } }
  const UP = 104; let sign = null, signKey = '';
  function blimpShadow(G, c, ground, turn) { const f = flight(G, turn), p = ground(f.x, f.y); c.save(); c.fillStyle = 'rgba(30,54,44,.17)'; c.beginPath(); const u = ground(f.x + Math.cos(f.heading), f.y + Math.sin(f.heading)); c.ellipse(p.x + 14, p.y + 7, 40, 11, Math.atan2(u.y - p.y, u.x - p.x), 0, TAU); c.fill(); c.restore() }
  function blimp(G, c, E) {
    const L = live(G.s), f = flight(G, E.turn), p = E.ground(f.x, f.y), B = window.FairMotion.bearings, a = Math.round((f.heading + E.turn * Math.PI / 2) * B / TAU) * TAU / B, x = p.x, y = Math.round((p.y - UP + Math.sin(E.worldTime / 1900) * 1.5) * 2) / 2;
    c.save(); c.globalAlpha = E.quiet || document.body.classList.contains('on-air') ? .22 : 1; art().stamp(c, art().sprite('tvblimp', [260, 190, 130, 95], a, blimpModel), x, y);
    // The lights on whichever side faces us.
    const r = (Math.cos(a) - Math.sin(a)) * Math.SQRT1_2, t = (Math.cos(a) + Math.sin(a)) * Math.SQRT1_2;
    if (Math.abs(r) > .3) {
      const top = L && leaders(L.event)[0], says = ['CHANNEL 19', plain(G.s.name || '').replace(/[^A-Z0-9 ’'&.-]/g, '').slice(0, 20), top?.cards.length ? plain(last(top.name)).slice(0, 10) + ' ' + par(score(top)) : 'LIVE TODAY'].filter(Boolean), text = says[Math.floor(air / 5) % says.length];
      if (text !== signKey) { signKey = text; sign = canvas(wide(text) + 4, 9); const b = sign.getContext('2d'); b.fillStyle = '#1c2c44'; b.fillRect(0, 0, sign.width, 9); letters(b, text, 2, 2, '#ffe06a') }
      const o = Math.sign(r), sx = -t * o * 15.6, sy = r * o * 15.6 * .5, long = Math.min(1.25, 62 / sign.width); c.imageSmoothingEnabled = false; c.transform(o * r * long, o * t * .5 * long, 0, 1.2, x + sx + o * r * 4, y + sy + o * t * 2 - 7); c.drawImage(sign, -sign.width / 2, -5);
    }
    c.restore();
  }

  // ---------- What gets said ----------
  const YELL = ['Get in the hole!', 'Down in front, please.', 'I’ve been holding this sandwich since the first tee.', 'Which one is he? The one with the club?', 'Mashed potatoes!', 'Am I on TV? Don’t look. Am I?', 'I waved at the blimp. It didn’t wave back.', 'My feet hurt and I’m not even playing.', 'Shh. I’m whispering.', 'I came for the free hat.'];
  const ROAR = ['That went in! I saw it go in!', 'YES! I don’t know who that is!', 'I spilled everything and I don’t care.'];
  // One voice from the crowd now and then, near the middle of the screen.
  function quote(G, E) {
    const m = mem; if (!m || !live(G.s) || live(G.s).over || G.s.night) return null; const now = E.now;
    if (m.quote) { if (now < m.quote.until && !m.quote.p.gone) return { x: m.quote.p.x, y: m.quote.p.y, text: m.quote.text }; m.quote = null; m.nextQuote = now + 24000 }
    if (now < (m.nextQuote ||= now + 5000)) return null;
    const on = [...m.groups.values()].flatMap(g => g.list.filter(p => !p.hide && !p.wet && p.fade >= 1).map(p => ({ p, g }))).filter(({ p }) => { const z = E.ground(p.x, p.y), x = z.x * E.cam.scale + E.cam.tx, y = z.y * E.cam.scale + E.cam.ty; return x > E.w * .18 && x < E.w * .82 && y > E.h * .25 && y < E.h * .75 });
    if (!on.length) { m.nextQuote = now + 2500; return null } const pick = on[Math.floor(H(now & 65535, 3, 5) * on.length)], won = m.cheers.some(c => c.big && c.guest === pick.g.g.id), L = won ? ROAR : YELL; m.said = (m.said ?? Math.floor(H(G.s.day, 8, 2) * L.length)) + 1; m.quote = { p: pick.p, text: L[m.said % L.length], until: now + 5200 }; return quote(G, E);
  }
  // Two announcers for anyone watching the broadcast. Bev is thrilled. Chip has seen golf before.
  let booth = { key: '', line: null, at: 0, n: 0 };
  function commentary(G, g, now) {
    const s = G.s, L = live(s), r = L?.event.field.find(r => r.guest === g.id), h = s.holes[g.hole]; if (!r || !h) return null;
    const pose = window.FairMotion.guestAt(g, s, G.phaseProgress, 0) || g, news = mem?.news.filter(x => x.guest === g.id).at(-1), lie = A.material(s, g.ball?.x ?? g.x, g.ball?.y ?? g.y), n = last(r.name), lead = leaders(L.event)[0], yd = Math.round(Math.hypot((g.ball?.x ?? g.x) - h.pin.x, (g.ball?.y ?? g.y) - h.pin.y) * A.YARDS);
    const key = [g.id, h.id, g.swings, news ? 'news' + news.hole : moving(pose) ? 'walk' : 'set'].join(); if (key === booth.key && now - booth.at < 9000 || now - booth.at < 3600 && booth.line && booth.who === g.id) return booth.line;
    const B = 'Bev', C = 'Chip'; let list;
    if (news) list = news.d <= -2 ? [[B, news.strokes === 1 ? 'A HOLE IN ONE for ' + n + '! I’m standing on my chair!' : 'An eagle for ' + n + '! Did you see that? Somebody tell me you saw that!'], [C, 'I’ll admit it. That was good.']] : news.d < 0 ? [[B, 'Birdie for ' + n + ' on the ' + nth(news.hole) + '! Listen to this crowd!'], [C, n + ' makes ' + news.strokes + '. I’d have done it in more.']] : news.d === 0 ? [[C, 'A par for ' + n + '. Nobody ever put a par on a poster.'], [B, 'Another par for ' + n + '! I love a par!']] : [[C, news.strokes + ' for ' + n + ' on the ' + nth(news.hole) + '. We’ve all been there. We weren’t on television.'], [B, 'A ' + news.strokes + ' for ' + n + '. Chin up! There’s always the next one!']];
    else if (!g.swings) list = [[B, n + ' on the ' + nth(h.id) + ' tee. ' + h.yards + ' yards, par ' + h.par + ', and I can hardly breathe!'], [C, 'The ' + nth(h.id) + '. ' + h.yards + ' yards. You start here and you finish over there.']];
    else if (['green', 'fringe'].includes(lie)) list = [[C, n + ' is on the green now. This is the quiet part, so I’ll keep talking.'], [B, 'It’s so quiet out here! I LOVE how quiet it is!'], [C, 'He’ll want to hit this one at the hole.'.replace('He’ll', n + ' will')]];
    else if (lie === 'bunker') list = [[C, n + ' has found the sand. It wasn’t lost.'], [B, 'In the bunker! Oh, I hope there’s a rake!']];
    else if (['rough', 'fescue', 'heather'].includes(lie)) list = [[C, n + ' is in the long grass. Lovely up there this time of year.'], [B, yd + ' yards out, and ' + n + ' can nearly see the ball!']];
    else if (moving(pose)) list = [[B, 'Here comes ' + n + '! Look at that walk!'], [C, 'And now some walking. It’s a big part of the sport.'], [B, 'The gallery’s going with ' + n + '! Every one of them!']];
    else list = [[B, yd + ' yards to the flag for ' + n + '. What a place to be standing!'], [C, yd + ' yards left. ' + (lead?.guest === g.id ? 'This is how leaders do it. Slowly.' : 'Plenty of ways to do this. Most of them wrong.')]];
    booth.n++; const [who, text] = list[booth.n % list.length]; booth = { ...booth, key, at: now, who: g.id, line: { who, text } }; return booth.line;
  }
  // Which golfer the watching camera is on. It cuts between shots, and prefers the leaders and anyone about to swing.
  let shot = { guest: null, since: 0, cut: 0 };
  function director(G, now) {
    const s = G.s, L = live(s); if (!L || L.over || s.night) return null; const field = s.guests.filter(g => g.eventId === L.event.id); if (!field.length) return null; // On the last green it goes to whoever is putting, and nowhere else.
    if (L.event.finale === 'watch') { const was = field.find(g => g.id === shot.guest), putting = was && (was.phase === 'shot' || now - shot.since < 1400), next = putting ? was : field.find(g => g.phase === 'shot') || field.find(g => !g.sunk && g.phase === 'ready') || field.find(g => !g.sunk) || was || field[0]; if (next.id !== shot.guest) shot = { guest: next.id, was: shot.guest, since: now, cut: shot.cut + 1 }; return next }
    const on = field.find(g => g.id === shot.guest), pose = on && window.FairMotion.guestAt(on, s, G.phaseProgress, 0), held = now - shot.since;
    const busy = pose && (['swing', 'setup', 'address'].includes(pose.action) || pose.ball?.height > .1); if (on && (held < 9000 || busy && held < 17000)) return on;
    const order = leaders(L.event).map(r => r.guest), value = g => { const p = window.FairMotion.guestAt(g, s, G.phaseProgress, 0) || g, h = s.holes[g.hole]; return 14 / (2 + Math.max(0, order.indexOf(g.id))) + (p.action === 'address' || p.action === 'setup' ? 5 : p.action === 'swing' ? 3 : 0) + (h && g.swings && dist(p, h.pin) < 4 ? 4 : 0) + (g.regular ? 2 : 0) - (g.id === shot.guest ? 9 : 0) - (shot.was === g.id ? 4 : 0) + H(g.id, now >> 13, 3) * 3 };
    const next = field.slice().sort((a, b) => value(b) - value(a))[0]; shot = { guest: next.id, was: shot.guest, since: now, cut: shot.cut + 1 }; return next;
  }
  // The strip along the bottom of the picture.
  function third(G, g) {
    const s = G.s, L = live(s), r = L?.event.field.find(r => r.guest === g?.id), h = g && s.holes[g.hole]; if (!r || !h) return null; const order = leaders(L.event), same = order.filter(x => x.cards.length && score(x) === score(r)).length > 1, pos = r.cards.length ? (same ? 'T' : '') + (order.findIndex(x => x.cards.length && score(x) === score(r)) + 1) : '';
    return { name: r.name, par: r.cards.length ? par(score(r)) : 'E', pos, info: 'Hole ' + h.id + ', par ' + h.par + ' · ' + (g.swings ? g.swings + (g.swings === 1 ? ' shot' : ' shots') : 'On the tee') + (r.cards.length ? ' · Through ' + r.cards.length : ''), cut: shot.cut };
  }
  return Object.freeze({ NETWORK, live, ahead, leaders, score, par, thru, leadLine, scene, blimp, blimpShadow, quote, commentary, director, third, setup, podium, presenting, HANDOVER, letters, get memory() { return mem } });
})();
