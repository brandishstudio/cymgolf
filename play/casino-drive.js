(window.FairBuild||={})['casino-drive.js']='sig200';
/* Getting to the casino: a driveway from the edge of the property, a parking lot beside the building, and a shuttle for
   golfers once a cart path joins it to the clubhouse or lodge. Everything is worked out from the course as it stands, so
   nothing is saved and the drive moves over by itself when something is built in its way. It never paves a hole: where it
   has to cross one it goes underneath, through a tunnel. casino.js asks link() for the shuttle; the rest is drawing. */
window.FairCasinoDrive = (() => {
  'use strict';
  const A = window.FairWorld, H = A.hash, clamp = A.clamp, HALF = .46, TAU = Math.PI * 2;
  const SIZES = [[6, 4], [5, 4], [4, 4], [6, 3], [5, 3], [4, 3], [3, 3]], OPEN = new Set(['rough', 'fescue', 'heather', 'sand', 'path', 'fairway']);
  const CLEAR = new Set(['rough', 'fescue', 'heather', 'sand']);
  const find = s => A.own() ? null : Object.values(s?.props || {}).find(p => p?.kind === 'casino') || null;

  /* ---------- Where it goes ---------- */
  let plan = null, planFor = null, planRev = null;
  function layout(s) {
    const p = find(s), rev = window.FairGame?.revision ?? null; if (!p) return plan = null; if (plan && planFor === s.props && planRev === rev) return plan;
    // It stays where it is until something gets in its way, so painting elsewhere never moves it (or costs anything).
    const same = plan && planFor === s.props && plan.casino === p && plan.at === p.x + ',' + p.y; planFor = s.props; planRev = rev; if (same && !blocked(s, plan)) { plan.link = connect(s, p); return plan } const made = work(s, p); if (plan && made && plan.key === made.key) { plan.link = made.link; return plan } return plan = made;
  }
  function blocked(s, P) {
    const ok = (x, y) => { const m = A.material(s, x, y); return CLEAR.has(m) || m === 'path' }, built = Object.values(s.props).filter(p => p && p !== P.casino && (A.amenities[p.makes || p.kind] || !A.baseProps[A.key(p.x, p.y)] && p)), L = P.lot;
    if (L) for (let j = L.y; j < L.y + L.h; j++) for (let i = L.x; i < L.x + L.w; i++) if (!CLEAR.has(A.material(s, i + .5, j + .5))) return true;
    for (let n = 2; n < P.road.length - 2; n += 2) { const p = P.road[n]; if (!p.under && !ok(p.x, p.y)) return true }
    for (const p of built) { const a = A.amenities[p.makes || p.kind], w = a ? a.width / 2 : .5, h = a ? a.height / 2 : .5; if (P.was.has(p)) continue; if (L && p.x + w > L.x && p.x - w < L.x + L.w && p.y + h > L.y && p.y - h < L.y + L.h) return true; if (P.road.some(q => !q.under && Math.abs(q.x - p.x) < w + .4 && Math.abs(q.y - p.y) < h + .4)) return true }
    return s.holes.some(h => { const t = [h.tee, h.pin].map(q => [q.x, q.y]).join(); return !P.holes.has(t) && [h.tee, h.pin].some(q => P.road.some(r => !r.under && Math.hypot(r.x - q.x, r.y - q.y) < 1.4)) });
  }
  function work(s, casino) {
    const b = A.bounds, built = new Set(), cell = (i, j) => i + ',' + j, cx = Math.floor(casino.x), cy = Math.floor(casino.y), bought = new Set();
    for (const p of Object.values(s.props)) { if (!p) continue; const a = A.amenities[p.makes || p.kind]; if (a) { const w = Math.floor(a.width / 2), h = Math.floor(a.height / 2), x = Math.floor(p.x), y = Math.floor(p.y); for (let j = y - h; j <= y + h; j++) for (let i = x - w; i <= x + w; i++) built.add(cell(i, j)) } else bought.add(cell(Math.floor(p.x), Math.floor(p.y))) }
    const mats = new Map(), mat = (i, j) => { const k = cell(i, j); if (!mats.has(k)) mats.set(k, !A.valid(i + .5, j + .5) ? 'outside' : A.houseArea(i + .5, j + .5) || built.has(k) ? 'building' : A.material(s, i + .5, j + .5)); return mats.get(k) };
    const nearHole = (x, y) => s.holes.some(h => Math.hypot(h.tee.x - x, h.tee.y - y) < 1.5 || Math.hypot(h.pin.x - x, h.pin.y - y) < 2.4), green = (x, y) => A.practiceGreenAt(s, x, y);
    const free = (i, j) => CLEAR.has(mat(i, j)) && !bought.has(cell(i, j)) && !nearHole(i + .5, j + .5) && !green(i + .5, j + .5);
    // The biggest lot that fits against the building, then one a short walk away.
    let lot = null, best = Infinity;
    for (const [far, sizes] of [[0, SIZES], [5, SIZES], [9, SIZES.slice(3)]]) {
      sizes.forEach(([L, D], rank) => { for (const along of [0, 1]) { const w = along ? L : D, h = along ? D : L; for (let j = cy - 2 - h - far; j <= cy + 3 + far; j++) for (let i = cx - 2 - w - far; i <= cx + 3 + far; i++) {
        const gapX = Math.max(i - (cx + 3), cx - 2 - (i + w), 0), gapY = Math.max(j - (cy + 3), cy - 2 - (j + h), 0); if (Math.max(gapX, gapY) > far || i < cx + 3 && i + w > cx - 2 && j < cy + 3 && j + h > cy - 2) continue;
        if (!far && !(gapX === 0 && gapY === 0 && (Math.min(i + w, cx + 3) - Math.max(i, cx - 2) >= 3 || Math.min(j + h, cy + 3) - Math.max(j, cy - 2) >= 3))) continue;
        let score = rank * 5 + (gapX + gapY) * 3; if (score >= best) continue; let ok = true, lo = 1e9, hi = -1e9;
        for (let y = j; ok && y < j + h; y++) for (let x = i; x < i + w; x++) { if (!free(x, y)) { ok = false; break } const e = A.elevation(s, x + .5, y + .5); lo = Math.min(lo, e); hi = Math.max(hi, e) }
        if (!ok) continue; score += Math.max(0, hi - lo - 3) * .6 + Math.abs(i + w / 2 - casino.x) * .05 + Math.abs(j + h / 2 - casino.y) * .05; if (score < best) { best = score; lot = { x: i, y: j, w, h, along } }
      } } }); if (lot) break;
    }
    // The drive: cheapest way to the edge. Going under something costs a lot more than going round it.
    const inLot = (i, j) => lot && i >= lot.x && i < lot.x + lot.w && j >= lot.y && j < lot.y + lot.h;
    const lines = s.holes.map(h => h.points ? h.points.map(([x, y]) => ({ x, y })) : [h.tee, h.pin]), line = (x, y) => lines.some(l => l.some((q, n) => { if (!n) return false; const o = l[n - 1], u = q.x - o.x, v = q.y - o.y, t = clamp(((x - o.x) * u + (y - o.y) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(o.x + u * t - x, o.y + v * t - y) < 1.5 }));
    const costs = new Map(), cost = (i, j) => {
      const k = cell(i, j); if (costs.has(k)) return costs.get(k); const m = mat(i, j), x = i + .5, y = j + .5; let n, under = false;
      if (m === 'outside' || inLot(i, j) || Math.abs(i - cx) < 3 && Math.abs(j - cy) < 3) n = Infinity; else if (m === 'building') { n = 40; under = true }
      else if (!CLEAR.has(m) && m !== 'path' || nearHole(x, y) || green(x, y)) { n = m === 'fairway' ? 9 : m === 'water' ? 12 : 16; under = true } else n = 1 + (m === 'path' ? 1.4 : 0) + (bought.has(k) ? 7 : A.baseProps[k] ? .5 : 0) + (line(x, y) ? 3 : 0);
      const c = [n, under]; costs.set(k, c); return c;
    };
    const starts = []; if (lot) { const m = lot.along ? lot.y + lot.h / 2 : lot.x + lot.w / 2; for (const q of [0, 1]) starts.push(lot.along ? [q ? lot.x + lot.w : lot.x - 1, Math.floor(m), q ? lot.x + lot.w : lot.x, m] : [Math.floor(m), q ? lot.y + lot.h : lot.y - 1, m, q ? lot.y + lot.h : lot.y]) }
    else for (let n = -2; n <= 2; n++) starts.push([cx + 3, cy + n, cx + 3, cy + n + .5], [cx - 3, cy + n, cx - 2, cy + n + .5], [cx + n, cy + 3, cx + n + .5, cy + 3], [cx + n, cy - 3, cx + n + .5, cy - 2]);
    const from = new Map(), dist = new Map(), heap = [], push = q => { let n = heap.push(q) - 1; while (n) { const u = n - 1 >> 1; if (heap[u][0] <= q[0]) break; heap[n] = heap[u]; n = u } heap[n] = q }, pop = () => { const top = heap[0], q = heap.pop(); if (heap.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= q[0]) break; heap[n] = heap[c]; n = c } heap[n] = q } return top };
    for (const [i, j, x, y] of starts) { const c = cost(i, j)[0]; if (c === Infinity || c === undefined) continue; const k = cell(i, j); if (c < (dist.get(k) ?? Infinity)) { dist.set(k, c); from.set(k, { start: [x, y] }); push([c, i, j]) } }
    let end = null; while (heap.length) {
      const [d, i, j] = pop(), k = cell(i, j); if (d > dist.get(k)) continue; const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([u, v]) => !A.valid(i + u + .5, j + v + .5)); if (rim && !cost(i, j)[1]) { end = [i, j, rim]; break }
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const c = cost(i + u, j + v)[0]; if (!(c < Infinity)) continue; if (u && v && !(cost(i + u, j)[0] < Infinity && cost(i, j + v)[0] < Infinity)) continue; const n = d + c * (u && v ? 1.42 : 1), q = cell(i + u, j + v); if (n < (dist.get(q) ?? Infinity)) { dist.set(q, n); from.set(q, { i, j }); push([n, i + u, j + v]) } }
    }
    let road = []; if (end) {
      let [i, j] = end; const pts = [[i + .5 + end[2][0] * .5, j + .5 + end[2][1] * .5]]; for (;;) { pts.push([i + .5, j + .5]); const f = from.get(cell(i, j)); if (f.start) { pts.push(f.start); break } i = f.i; j = f.j }
      // Round off the corners, then walk it in even steps from the gate to the lot.
      let soft = pts; for (let n = 0; n < 5; n++) soft = soft.map((p, k) => k && k < soft.length - 1 ? [(soft[k - 1][0] + 2 * p[0] + soft[k + 1][0]) / 4, (soft[k - 1][1] + 2 * p[1] + soft[k + 1][1]) / 4] : p);
      let d = 0, left = 0; for (let n = 1; n < soft.length; n++) { const [ax, ay] = soft[n - 1], [bx, by] = soft[n], l = Math.hypot(bx - ax, by - ay); for (let t = left; t < l; t += .25) { road.push({ x: ax + (bx - ax) * t / l, y: ay + (by - ay) * t / l, d: d + t }) } left = (Math.ceil((l - left) / .25) * .25 + left) - l; d += l } const z = soft.at(-1); road.push({ x: z[0], y: z[1], d });
      road.forEach((p, n) => { const a = road[Math.max(0, n - 1)], q = road[Math.min(road.length - 1, n + 1)], l = Math.hypot(q.x - a.x, q.y - a.y) || 1; p.u = (q.x - a.x) / l; p.v = (q.y - a.y) / l });
      const wet = p => [0, -HALF - .06, HALF + .06].some(o => { const x = p.x - p.v * o, y = p.y + p.u * o, m = mat(Math.floor(x), Math.floor(y)); if (m === 'outside' || inLot(Math.floor(x), Math.floor(y)) || Math.abs(Math.floor(x) - cx) < 3 && Math.abs(Math.floor(y) - cy) < 3) return false; if (m === 'building') return true; const f = A.material(s, x, y); return !CLEAR.has(f) && f !== 'path' });
      const under = road.map(wet); under[0] = false; under[under.length - 1] = false; const fill = (want, size) => { for (let a = 0; a < under.length;) { let z = a; while (z < under.length && under[z] === under[a]) z++; if (under[a] !== want && a && z < under.length && z - a < size) for (let n = a; n < z; n++) under[n] = want; a = z } };
      // Brushing the corner of something isn't a tunnel. A real one starts a little early and runs a little long.
      for (let a = 0; a < under.length;) { let z = a; while (z < under.length && under[z] === under[a]) z++; if (under[a] && z - a < 8 && !road.slice(a, z).some(p => { const m = mat(Math.floor(p.x), Math.floor(p.y)), f = A.material(s, p.x, p.y); return m === 'building' || !CLEAR.has(f) && f !== 'path' })) for (let n = a; n < z; n++) under[n] = false; a = z }
      const real = under.slice(); real.forEach((w, n) => { if (w) for (let k = -2; k <= 2; k++) if (n + k > 1 && n + k < under.length - 2) under[n + k] = true });
      // Two tunnels close together are one tunnel.
      fill(true, 8); road.forEach((p, n) => p.under = under[n]);
    }
    const tunnels = []; road.forEach((p, n) => { if (n && p.under !== road[n - 1].under) { if (p.under) tunnels.push({ a: road[n - 1], z: null }); else tunnels.at(-1).z = p } });
    // Two rows of spaces either side of an aisle.
    const spaces = []; if (lot) { const L = lot.along ? lot.w : lot.h, D = lot.along ? lot.h : lot.w, n = Math.floor((L - .5) / .6), rows = D > 2.9 ? 2 : 1; for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const a = .25 + (L - .5 - n * .6) / 2 + (k + .5) * .6, o = r ? D - .78 : .78, flip = H(k, r, 91) < .25; spaces.push(lot.along ? { x: lot.x + a, y: lot.y + o, heading: (r ? 1 : -1) * Math.PI / 2 + (flip ? Math.PI : 0) } : { x: lot.x + o, y: lot.y + a, heading: (r ? 0 : Math.PI) + (flip ? Math.PI : 0) }) } lot.rows = rows; lot.n = n }
    // Not the order they're painted in, so a half-full lot doesn't fill from one corner.
    const order = spaces.map((_, n) => n).sort((a, z) => H(a, 3, 17) - H(z, 3, 17));
    const poles = []; if (lot) for (const [u, v] of [[.12, .12], [lot.w - .12, .12], [.12, lot.h - .12], [lot.w - .12, lot.h - .12]]) poles.push({ x: lot.x + u, y: lot.y + v });
    const link = connect(s, casino), key = [casino.x, casino.y, lot && [lot.x, lot.y, lot.w, lot.h].join('.'), road.map(p => p.x.toFixed(1) + p.y.toFixed(1) + +p.under).join('')].join('|');
    return { casino, lot, road, length: road.at(-1)?.d || 0, tunnels, spaces, order, poles, link, key, at: casino.x + ',' + casino.y, was: new Set(Object.values(s.props)), holes: new Set(s.holes.map(h => [h.tee, h.pin].map(q => [q.x, q.y]).join())) };
  }
  // A cart path that runs from the casino's plaza to the clubhouse or the lodge.
  function connect(s, casino) {
    const is = new Map(), on = (i, j) => { const k = i + ',' + j; if (!is.has(k)) is.set(k, A.valid(i + .5, j + .5) && (s.tiles[k] === 'path' || A.material(s, i + .5, j + .5) === 'path')); return is.get(k) };
    const cx = Math.floor(casino.x), cy = Math.floor(casino.y), q = [], from = new Map(); for (let j = cy - 4; j <= cy + 4; j++) for (let i = cx - 4; i <= cx + 4; i++) if (Math.max(Math.abs(i - cx), Math.abs(j - cy)) > 2 && on(i, j)) { q.push([i, j]); from.set(i + ',' + j, null) } q.sort((a, z) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(z[0] - cx, z[1] - cy));
    const bases = A.homeBases(s); for (let n = 0; n < q.length; n++) {
      const [i, j] = q[n], home = bases.find(b => Math.hypot(b.door.x - i - .5, b.door.y - j - .5) < 2.4);
      if (home) { const cells = []; for (let k = i + ',' + j; k; k = from.get(k)) { const [x, y] = k.split(',').map(Number), r = s.tiles[k] === 'path' && A.pathPoint?.(s, k); cells.push(r && Number.isFinite(r.x) ? { x: r.x, y: r.y } : { x: x + .5, y: y + .5 }) } let d = 0; return { name: home.name, line: cells.map((p, k) => { if (k) d += Math.hypot(p.x - cells[k - 1].x, p.y - cells[k - 1].y); return { ...p, d } }), length: d } }
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = (i + u) + ',' + (j + v); if ((u || v) && !from.has(k) && on(i + u, j + v)) { from.set(k, i + ',' + j); q.push([i + u, j + v]) } }
    }
    return null;
  }
  const along = (line, d) => { let a = 0, z = line.length - 1; while (z - a > 1) { const m = a + z >> 1; if (line[m].d <= d) a = m; else z = m } const p = line[a], q = line[z] || p, t = clamp((d - p.d) / (q.d - p.d || 1), 0, 1), l = Math.hypot(q.x - p.x, q.y - p.y) || 1; return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, u: (q.x - p.x) / l, v: (q.y - p.y) / l, under: p.under } };
  // Trees that grew there by themselves are cleared for it. Anything the player planted stays.
  function clears(p) {
    if (!plan || !A.baseProps[A.key(p.x, p.y)]) return false; const l = plan.lot; if (l && p.x > l.x - .3 && p.x < l.x + l.w + .3 && p.y > l.y - .3 && p.y < l.y + l.h + .3) return true;
    plan.cut ||= new Map(); const k = A.key(p.x, p.y); if (!plan.cut.has(k)) plan.cut.set(k, plan.road.some(q => !q.under && Math.abs(q.x - p.x) < .85 && Math.abs(q.y - p.y) < .85 && Math.hypot(q.x - p.x, q.y - p.y) < .82)); return plan.cut.get(k);
  }

  /* ---------- Who's coming and going ---------- */
  const going = G => { const p = find(G.s); return p && p.variant === 1 ? clamp(G.buildProgress(p), 0, 1) : 1 };
  function crowd(G) {
    const s = G.s, c = s.casino; if (!c?.open || c.dark) return 0; const last = c.nights?.[0]?.guests || 90, full = clamp(last / (G.casino.private() ? 62 : 118), .35, 1);
    if (s.night) { const t = window.FairNight.past(s); return Math.max(.14, full * clamp(t / 11, .3, 1) * clamp(s.night.left / 9, 0, 1)) }
    const m = s.minutes; return m > 960 ? .14 + (full * .3 - .14) * clamp((m - 960) / 120, 0, 1) : m < 540 ? .14 + .1 * (1 - (m - 480) / 60) : .14;
  }
  // Cars on the drive right now: d from the gate, out when they're leaving.
  function traffic(G, view) {
    const s = G.s, c = s.casino, out = [], P = plan; if (!c?.open || c.dark || !P?.road.length) return out; const speed = s.night ? 3.4 : 2.5, trip = P.length / speed;
    const run = (T, gap, seed, back) => { for (let n = Math.floor((T - trip) / gap); n <= T / gap; n++) { const t = T - n * gap - H(n, seed, 7) * gap * .5; if (t < 0 || t > trip || !s.night && H(n, seed, 8) < .35) continue; const d = back ? P.length - t * speed : t * speed, q = along(P.road, d), o = back ? -.2 : .2; out.push({ x: q.x - q.v * o * 1, y: q.y + q.u * o * 1, heading: Math.atan2(back ? -q.v : q.v, back ? -q.u : q.u), under: q.under, color: Math.floor(H(n, seed, 9) * 997), show: clamp(Math.min(d, 99) / .9, 0, 1) }) } };
    if (s.night) { const t = window.FairNight.past(s), l = s.night.left; if (t < 16) run(t, 1.5, 1 + s.day, false); else if (l < 15) run(t, 1.35, 2 + s.day, true); else { run(t, 5.5, 3 + s.day, false); run(t, 7, 4 + s.day, true) } }
    else { const T = view.worldTime / 1000; run(T, 34, 5, false); run(T, 41, 6, true) } return out;
  }
  // The golfer shuttle: back and forth from four o'clock until the small hours.
  function shuttle(G, view) {
    const s = G.s, c = s.casino, L = plan?.link; if (!L || !c?.open || c.dark || L.length < 1.5) return null; if (!s.night && s.minutes < 960 || s.night && s.night.left < 8) return null;
    const walk = s.terrain === 'links', speed = walk ? .8 : 1.9, one = L.length / speed + 2.2, T = (view.worldTime + (s.night ? window.FairNight.past(s) * 1000 - view.worldTime : 0)) / 1000, k = T / one, back = Math.floor(k) % 2 === 1, t = clamp((k % 1) * one - 1.1, 0, L.length / speed), d = back ? t * speed : L.length - t * speed;
    // The line runs from the base out to the casino, so going over is up the line.
    const q = along(L.line, back ? L.length - t * speed : t * speed), moving = t > 0 && t < L.length / speed; return { ...q, walk, moving, heading: Math.atan2(back ? -q.v : q.v, back ? -q.u : q.u), phase: d / .7 };
  }

  /* ---------- Drawing ---------- */
  const PAINT = ['4f7f9a', 'd9d6cb', '3c444d', '7c8a5a', 'e0b24a', '8a8f93', 'f2f0e8', '5b6f8c', 'b98e58', '2f6d5f'], GLASS = '35434f';
  function car(c, x, y, heading, tone, lit) {
    const g = window.FairGolfArt, paint = PAINT[tone % PAINT.length], tall = tone % 7 < 2;
    g.stamp(c, g.sprite(['visitorcar', tone % PAINT.length, +tall, +!!lit].join(), [80, 74, 40, 46], heading, m => {
      m.shadow(9, 4.2); for (const f of [-5, 5]) for (const s of [-1, 1]) m.box([f, s * 3.25, .1], 3, 1, 2.7, 0, '20262c');
      m.box([0, 0, 1.3], 16.5, 6.8, 2.7, 0, paint); m.box([tall ? -1.6 : -.9, 0, 4], tall ? 11.5 : 8.6, 6.1, 2.5, 0, GLASS); m.box([tall ? -1.7 : -1, 0, tall ? 6.3 : 6], tall ? 10.6 : 6.9, 5.7, .8, 0, paint);
      for (const s of [-1, 1]) { m.box([8.3, s * 2.4, 2.4], .5, 1.3, 1, 0, lit ? 'fff3c4' : 'f2f0e8'); m.box([-8.3, s * 2.5, 2.4], .5, 1.2, 1, 0, 'd9822b') }
    }), x, y);
  }
  let sheet = null;
  function pave(view, P, close, done) {
    const K = view.kit, t = K.turn(), R = close ? 2 : 1, dirt = done < .55, share = dirt ? clamp(done / .4, 0, 1) : clamp((done - .55) / .35, 0, 1), step = done >= 1 ? 99 : Math.floor(done * 60), probe = [P.road[0], P.road[P.road.length >> 1], P.lot && { x: P.lot.x, y: P.lot.y }].filter(Boolean).map(p => K.ground(p.x, p.y).y.toFixed(1)).join(), key = [P.key, t, R, step, probe, window.FairGame.s.terrain].join('/');
    if (sheet?.key === key) return sheet; const pts = [...P.road, ...(P.lot ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => ({ x: P.lot.x + u * P.lot.w, y: P.lot.y + v * P.lot.h })) : [])].map(p => K.ground(p.x, p.y)); if (!pts.length) return sheet = { key };
    const x0 = Math.floor(Math.min(...pts.map(p => p.x))) - 16, y0 = Math.floor(Math.min(...pts.map(p => p.y))) - 12, w = Math.ceil(Math.max(...pts.map(p => p.x))) + 16 - x0, h = Math.ceil(Math.max(...pts.map(p => p.y))) + 12 - y0;
    const cv = document.createElement('canvas'); cv.width = w * R; cv.height = h * R; const c = cv.getContext('2d', { willReadFrequently: true }); c.scale(R, R); c.translate(-x0, -y0);
    const poly = (list, color) => { c.fillStyle = color; c.beginPath(); list.forEach(([x, y], n) => { const q = K.ground(x, y); c[n ? 'lineTo' : 'moveTo'](q.x, q.y) }); c.closePath(); c.fill() };
    const runs = []; { let r = null; const far = P.length * (dirt ? share : 1), hard = P.length * share; for (const p of P.road) { if (p.under || p.d > far) { r = null; continue } const kind = dirt ? 'dirt' : p.d <= hard ? 'hard' : 'dirt'; if (!r || r.kind !== kind) { const last = r?.at(-1); runs.push(r = []); r.kind = kind; if (last) r.push(last) } r.push(p) } }
    const strip = (r, wide, color) => poly([...r.map(p => [p.x - p.v * wide, p.y + p.u * wide]), ...[...r].reverse().map(p => [p.x + p.v * wide, p.y - p.u * wide])], color);
    // Flat marker colors first. The pass below turns them into pixels with crisp edges.
    const C = { edge: '#ff0000', road: '#00ff00', mark: '#0000ff', dirt: '#ffff00' }, L = P.lot, lotOn = dirt ? share > .8 : share > .6 || done >= 1, lot = (q, color) => poly([[L.x - q, L.y - q], [L.x + L.w + q, L.y - q], [L.x + L.w + q, L.y + L.h + q], [L.x - q, L.y + L.h + q]], color);
    for (const r of runs) if (r.length > 1) strip(r, HALF + .1, r.kind === 'hard' ? C.edge : C.dirt); if (L && (lotOn || !dirt)) lot(-.02, lotOn && !dirt ? C.edge : C.dirt);
    for (const r of runs) if (r.length > 1 && r.kind === 'hard') strip(r, HALF, C.road); if (L && lotOn && !dirt) {
      lot(-.12, C.road); const M = L.along ? [L.w, L.h] : [L.h, L.w], at = (a, o) => L.along ? [L.x + a, L.y + o] : [L.x + o, L.y + a], side = .25 + (M[0] - .5 - L.n * .6) / 2;
      // The opening where the drive comes in.
      const z = P.road.at(-1); if (z) poly([[z.x - z.u * .3 - z.v * HALF, z.y - z.v * .3 + z.u * HALF], [z.x + z.u * .3 - z.v * HALF, z.y + z.v * .3 + z.u * HALF], [z.x + z.u * .3 + z.v * HALF, z.y + z.v * .3 - z.u * HALF], [z.x - z.u * .3 + z.v * HALF, z.y - z.v * .3 - z.u * HALF]], C.road);
      for (let r = 0; r < L.rows; r++) for (let k = 0; k <= L.n; k++) { const a = side + k * .6, o = r ? M[1] - 1.28 : .2; poly([at(a - .035, o), at(a + .035, o), at(a + .035, o + 1.08), at(a - .035, o + 1.08)], C.mark) }
    }
    if (!dirt) for (const r of runs) if (r.kind === 'hard') for (let n = 2; n + 2 < r.length; n += 5) { const a = r[n], b = r[n + 2]; poly([[a.x - a.v * .035, a.y + a.u * .035], [b.x - b.v * .035, b.y + b.u * .035], [b.x + b.v * .035, b.y - b.u * .035], [a.x + a.v * .035, a.y - a.u * .035]], C.mark) }
    const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data, tone = { edge: [['#d9d2bd', .5], ['#c9c1aa', .85], ['#b7ae97', 1]], road: [['#6c7275', .62], ['#63696c', .88], ['#767c7f', 1]], mark: [['#e9e4d2', .8], ['#cfcab9', 1]], dirt: [['#a88558', .55], ['#997748', .85], ['#b89468', 1]] }, rgb = {}; for (const k in tone) rgb[k] = tone[k].map(([h, n]) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), n]);
    for (let n = 0, p = 0; n < d.length; n += 4, p++) { if (d[n + 3] < 128) { d[n + 3] = 0; continue } const r = d[n], g = d[n + 1], b = d[n + 2], set = rgb[b > 110 ? 'mark' : r > 128 && g > 128 ? 'dirt' : g >= r ? 'road' : 'edge'], k = H(p % cv.width, p / cv.width | 0, 5), q = set.find(x => k <= x[3]); d[n] = q[0]; d[n + 1] = q[1]; d[n + 2] = q[2]; d[n + 3] = 255 }
    c.putImageData(img, 0, 0); return sheet = { key, cv, x: x0, y: y0, w, h };
  }
  function ground(c, G, view) {
    const P = layout(G.s); if (!P) return; const q = pave(view, P, view.close, going(G)); if (q.cv) c.drawImage(q.cv, q.x, q.y, q.w, q.h);
  }
  // A stone headwall. You only see the mouth when the road runs away from you into it.
  function portal(c, K, p, dir) {
    const wide = HALF + .16, at = (o, f = 0) => K.ground(p.x - p.v * o + p.u * f * dir, p.y + p.u * o + p.v * f * dir), a = at(-wide), b = at(wide), into = at(0, .6), m = at(0), facing = into.y < m.y - .5, up = 9, px = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h) }, [l, r] = a.x <= b.x ? [a, b] : [b, a], n = Math.max(2, Math.ceil((r.x - l.x) * 2));
    for (let i = 0; i <= n; i++) { const t = i / n, x = l.x + (r.x - l.x) * t, y = l.y + (r.y - l.y) * t, e = Math.abs(t - .5) * 2, arch = e < .74 ? up - 2.5 - 2.6 * e * e : 0;
      px(x, y - up, .6, up + .5, i % 8 === 0 || i % 2 && Math.floor(t * 9) % 3 === 0 ? '#9d978a' : '#b5af9f'); if (facing && arch > 0) { px(x, y - arch, .6, arch + .5, '#23262b'); px(x, y - arch, .6, 1, '#837c6e') } px(x, y - up - 1.5, .6, 2, '#d8d2c0') }
  }
  function items(G, view, list, depth) {
    const P = plan, K = view.kit, s = G.s; if (!P || P.casino !== find(s)) return; const done = going(G), q = K.turn() * Math.PI / 2, cam = view.camera(), seen = p => { const g = K.ground(p.x, p.y), x = g.x * cam.scale + cam.tx, y = g.y * cam.scale + cam.ty; return x > -40 * cam.scale && y > -20 * cam.scale && x < view.width + 40 * cam.scale && y < view.height + 50 * cam.scale }, put = (p, dz, paint) => { if (seen(p)) list.push({ x: p.x, y: p.y, kind: 'site', depth: depth(p.x, p.y) + dz, paint }) };
    if (done > .4) for (const t of P.tunnels) { put(t.a, .1, c => portal(c, K, t.a, 1)); if (t.z) put(t.z, .1, c => portal(c, K, t.z, -1)) }
    if (done < .9) return; const lit = s.night && window.FairNight.dark(s) > .3 && !s.casino?.dark;
    for (const p of P.poles) put(p, .05, (c, g) => { const x = Math.round(g.x), y = Math.round(g.y); c.fillStyle = '#3d474d'; c.fillRect(x, y - 21, 1, 21); c.fillRect(x - 1, y - 1, 3, 1); c.fillStyle = '#566168'; c.fillRect(x - 2, y - 22, 5, 1); c.fillStyle = lit ? '#fff3c4' : '#d9dcd6'; c.fillRect(x - 2, y - 21, 5, 1) });
    const n = Math.round(P.spaces.length * crowd(G)); for (let i = 0; i < n; i++) { const p = P.spaces[P.order[i]]; put(p, .08, (c, g) => car(c, g.x, g.y, p.heading + q, Math.floor(H(P.order[i], s.night ? s.day : s.day + 400, 23) * 997))) }
    for (const v of traffic(G, view)) if (!v.under) put(v, .12, (c, g) => { c.globalAlpha = v.show; car(c, g.x, g.y, v.heading + q, v.color, lit); c.globalAlpha = 1 });
    const r = shuttle(G, view); if (r) put(r, .15, (c, g) => { const T = window.FairGolfArt; if (r.walk) { T.draw(c, 'golfer', g.x, g.y, .9, 4, { action: 'walk', amp: r.moving ? 1 : 0, carry: false, heading: r.heading + q, phase: r.phase }); c.fillStyle = '#4a3b22'; c.fillRect(Math.round(g.x) + 4, Math.round(g.y) - 10, 3, 1); c.fillStyle = s.night ? '#ffe08a' : '#e8c56a'; c.fillRect(Math.round(g.x) + 4, Math.round(g.y) - 9, 3, 3) } else T.draw(c, 'cart', g.x, g.y, 1, 3, { action: 'ride', heading: r.heading + q, phase: r.phase }) });
  }
  // Lot lamps, headlights and the shuttle, for night.js.
  function lights(G, view) {
    const P = plan, s = G.s; if (!P || going(G) < 1 || s.casino?.dark || !s.casino?.open) return []; const k = clamp((window.FairNight.past(s) - 2.4) / .5, 0, 1) * clamp(s.night.left / 4, 0, 1), out = P.poles.map(p => ({ x: p.x, y: p.y, r: 25, k: .8 * k }));
    for (const v of traffic(G, view)) if (!v.under) { const u = Math.cos(v.heading), w = Math.sin(v.heading); out.push({ x: v.x + u * .95, y: v.y + w * .95, r: 11, k: .95 * k * v.show }, { x: v.x + u * 1.7, y: v.y + w * 1.7, r: 14, k: .55 * k * v.show }) }
    const r = shuttle(G, view); if (r) out.push({ x: r.x, y: r.y, r: 17, k: .85 * k }); return out;
  }
  // For the Casino page.
  function panel(G) {
    const P = layout(G.s); if (!P) return ''; const n = P.spaces.length, under = P.tunnels.length, links = G.s.terrain === 'links', cap = P.link?.name, run = links ? 'A caddie with a lantern walks golfers over' : 'A cart runs golfers over';
    return '<section class="cz-way"><h4>Getting here</h4><p>' + (P.road.length ? 'The driveway comes in from the edge of the property' + (under ? ' and goes under the course in ' + (under === 1 ? 'a tunnel' : under + ' tunnels') : '') : 'There isn’t a way in for a driveway') + (n ? ', with ' + n + ' parking spaces at the end of it.' : '. There’s no room for a parking lot, so guests get dropped off.') + '</p><p>' + (P.link ? '<b>Golfer shuttle: running.</b> ' + run + ' from the ' + cap + ' every evening. About 10% more guests.' : '<b>Golfer shuttle: not running.</b> Lay a cart path from the casino to the clubhouse' + (A.homeBases(G.s)[1] ? ' or the lodge' : '') + ' to start one. About 10% more guests.') + '</p></section>';
  }
  return Object.freeze({ layout, clears, ground, items, lights, panel, link: s => layout(s)?.link || null, traffic, shuttle, crowd, find });
})();
