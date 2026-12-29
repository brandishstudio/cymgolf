(window.FairBuild||={})['signature-edit.js']='sig102';
/* Edit mode for a signature course: /play/?signature=moraga&edit=1. Preview only, never merged to main.
   Moves the traced greens, traps, tees and bends, paints ground and plants or clears trees, all free.
   Loaded after the course's land and before signature.js, so saved edits are in the land when it's built. */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search), id = q.get('signature'), D = window.FairSignatureLand?.[id];
  if (!q.has('edit') || id !== 'moraga' || !D || /(^|\.)cymgolf\.com$/.test(location.hostname)) return;
  const KEY = 'cymgolf.edit.' + id, copy = v => JSON.parse(JSON.stringify(v)), ORIG = copy({ green: D.green, bunker: D.bunker, lines: D.lines }), N = ORIG.bunker.length;
  const blank = () => ({ v: 1, course: id, green: {}, bunker: {}, sand: [], lines: {}, paint: [], cut: [], plant: [] });
  let E = blank(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1) E = { ...blank(), ...s } } catch {}
  const past = [], redo = [];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); return true } catch { return false } };
  function apply() {
    D.green = ORIG.green.map((p, i) => E.green[i] || p); D.bunker = [...ORIG.bunker.map((p, i) => E.bunker[i] === 0 ? [] : E.bunker[i] || p), ...E.sand.map(p => p || [])];
    D.lines = ORIG.lines.map((l, i) => copy(E.lines[i] || l)); D.paint = E.paint; D.cut = E.cut; D.plant = E.plant;
  }
  apply();

  // Outlines are stored as steps of 1/50 tile. These turn them into points and back.
  const points = p => { const o = []; let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; o.push([x / 50, y / 50]) } return o };
  const steps = o => { let x = 0, y = 0; return o.flatMap(([a, b]) => { const X = Math.round(a * 50), Y = Math.round(b * 50), r = [X - x, Y - y]; x = X; y = Y; return r }) };
  const middle = o => [0, 1].map(k => (Math.min(...o.map(p => p[k])) + Math.max(...o.map(p => p[k]))) / 2);
  const within = (o, x, y) => { let on = false; for (let i = 0, k = o.length - 1; i < o.length; k = i++) if ((o[i][1] > y) !== (o[k][1] > y) && x < (o[k][0] - o[i][0]) * (y - o[i][1]) / (o[k][1] - o[i][1]) + o[i][0]) on = !on; return on };
  const gap = (o, x, y) => within(o, x, y) ? 0 : Math.min(...o.map((a, i) => { const b = o[(i + 1) % o.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) }));

  const BRUSH = [.35, .8, 1.6], KIND = { sand: 3, green: 2, fairway: 1, rough: 11, water: 9 }, TINT = { sand: '#f2dfa8', green: '#c4ec86', fairway: '#93c662', rough: '#5f8a42', water: '#58a5bd', plant: '#2f6b2f', clear: '#ffffff' };
  const TOOLS = [['move', 'Move'], ['sand', 'Sand'], ['green', 'Green'], ['fairway', 'Fairway'], ['rough', 'Rough'], ['water', 'Water'], ['plant', 'Plant trees'], ['clear', 'Clear trees']];
  let o, G, S, A, view, over, ctx, panel, tool = 'move', size = 1, sel = null, hole = 0, drag = null, greenOf = [], line = '';

  const poly = s => points(s.t === 'green' ? D.green[greenOf[s.i]] : D.bunker[s.i]);
  const spot = s => s.t === 'tee' ? D.lines[s.i][0] : s.t === 'bend' ? D.lines[s.i][s.k] : D.lines[s.i].at(-1);
  const isArea = s => s.t === 'green' || s.t === 'sand';
  const yards = i => Math.round(D.lines[i].slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - D.lines[i][k][0], p[1] - D.lines[i][k][1]), 0) * A.YARDS);
  const nearestHole = (x, y) => D.lines.reduce((b, l, i) => { const d = gap([...l, ...[...l].reverse()], x, y); return d < b[0] ? [d, i] : b }, [99, 0])[1];

  // Put the edits on the course: ground, slopes, trees and holes, redrawing only what changed.
  function rebuild() {
    apply(); const was = S.elevation, props = { ...A.baseProps }, old = A.own();
    window.FairSignature.reshape(); A.configureLandscape(S.mapSeed, S.terrain, { dunes: true }); S.elevation = A.generatedElevations();
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const mark = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) };
    for (const k in S.elevation) if (S.elevation[k] !== was[k]) mark(...k.split(',').map(Number));
    const now = A.own(), P = A.bounds; for (let y = P.minY; y < P.maxY; y++) for (let x = P.minX; x < P.maxX; x++) if (now.differs(old, x, y)) mark(x, y);
    S.holes.forEach((h, i) => { const l = D.lines[i], t = l[0], p = l.at(-1); if (h.tee.x !== t[0] || h.tee.y !== t[1]) { mark(h.tee.x, h.tee.y); mark(...t) } h.tee = { x: t[0], y: t[1] }; h.pin = { x: p[0], y: p[1] }; h.points = l.map(v => [...v]); h.yards = yards(i) });
    const m = 4; G.touch(a > c ? { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 } : { minX: Math.floor(a) - m, minY: Math.floor(b) - m, maxX: Math.ceil(c) + m, maxY: Math.ceil(d) + m, width: Math.ceil(c) - Math.floor(a) + 2 * m, height: Math.ceil(d) - Math.floor(b) + 2 * m });
    view.planCache = null; view.draw(performance.now());
  }
  function change(fn, text) { const before = JSON.stringify(E); fn(); if (JSON.stringify(E) === before) return; past.push(before); if (past.length > 200) past.shift(); redo.length = 0; const kept = store(); rebuild(); say(kept ? text || '' : 'This browser isn’t saving. Copy your changes before you close the page.') }
  function step(from, to, text) { if (!from.length) return; to.push(JSON.stringify(E)); E = JSON.parse(from.pop()); store(); apply(); if (sel && isArea(sel) && !poly(sel).length) sel = null; if (sel?.t === 'sand' && !D.bunker[sel.i]) sel = null; rebuild(); say(text) }
  const setPoly = (s, pts) => { const p = steps(pts); if (s.t === 'green') E.green[greenOf[s.i]] = p; else if (s.i < N) E.bunker[s.i] = p; else E.sand[s.i - N] = p };
  const setLine = (i, fn) => { const l = copy(D.lines[i]); fn(l); E.lines[i] = l.map(p => p.map(v => Math.round(v * 100) / 100)) };

  function shift(s, dx, dy) {
    const to = isArea(s) && s.t === 'sand' ? middle(poly(s)) : spot(s), x = to[0] + dx, y = to[1] + dy;
    if (!A.valid(x, y)) { say('That’s past the edge of the property, so I left it where it was.'); o.sound('error'); return }
    if (s.t === 'tee' && A.own().material(x, y) === 'water') { say('A tee can’t go in the water.'); o.sound('error'); return }
    const y0 = s.t === 'sand' ? 0 : yards(s.i);
    change(() => { if (isArea(s)) setPoly(s, poly(s).map(p => [p[0] + dx, p[1] + dy])); if (s.t !== 'sand') setLine(s.i, l => { const p = s.t === 'tee' ? l[0] : s.t === 'bend' ? l[s.k] : l.at(-1); p[0] += dx; p[1] += dy }) });
    if (s.t === 'sand') return say('Trap moved.');
    const pin = D.lines[s.i].at(-1), off = A.own().material(...pin) !== 'green', y1 = yards(s.i);
    say(off ? 'Heads up: the flag isn’t on the green now.' : 'Hole ' + (s.i + 1) + (y1 === y0 ? ' is still ' + y1 + ' yards.' : ' is now ' + y1 + ' yards. It was ' + y0 + '.'));
  }
  const reshape = (k, turn) => change(() => { const p = poly(sel), m = sel.t === 'green' ? spot(sel) : middle(p), c = Math.cos(turn) * k, s = Math.sin(turn) * k; setPoly(sel, p.map(([x, y]) => [m[0] + (x - m[0]) * c - (y - m[1]) * s, m[1] + (x - m[0]) * s + (y - m[1]) * c])) }, turn ? 'Turned.' : k > 1 ? 'Bigger.' : 'Smaller.');

  // What's under a tap. Handles on the selected hole come first, then any flag or tee, then sand and greens.
  function find(p) {
    const at = view.forScreen(p), near = t => { const v = view.forScreen({ x: t[0], y: t[1] }); return Math.hypot(v.x - at.x, v.y - at.y) };
    if (sel && sel.t !== 'sand') {
      const l = D.lines[sel.i];
      for (let k = 1; k < l.length - 1; k++) if (near(l[k]) < 20) return { t: 'bend', i: sel.i, k };
      if (near(l[0]) < 20) return { t: 'tee', i: sel.i };
      if (near(l.at(-1)) < 15) return { t: sel.t === 'green' ? 'flag' : 'green', i: sel.i };
    }
    let best = null, d = .45; D.bunker.forEach((b, i) => { if (!b.length) return; const g = gap(points(b), p.x, p.y); if (g < d) { d = g; best = { t: 'sand', i } } });
    if (best && d === 0) return best;
    for (let i = 0; i < D.lines.length; i++) { if (gap(points(D.green[greenOf[i]]), p.x, p.y) < .15) return { t: 'green', i }; if (near(D.lines[i][0]) < 18) return { t: 'tee', i } }
    return best;
  }
  const holds = p => sel && (isArea(sel) ? gap(poly(sel), p.x, p.y) < Math.max(.3, 14 / (view.camera().scale * 22)) : (() => { const a = view.forScreen(p), b = view.forScreen({ x: spot(sel)[0], y: spot(sel)[1] }); return Math.hypot(a.x - b.x, a.y - b.y) < 24 })());
  const idle = () => !S.round && !view.overview;

  // ui.js hands over presses here. Returning false lets it pan the map as usual.
  function down(e, p) {
    if (!idle() || e.button !== 0 || e.shiftKey) return false;
    if (tool === 'move') {
      if (!holds(p)) { const hit = e.pointerType === 'mouse' ? find(p) : null; if (!hit) return false; pick(hit) }
      drag = { from: p, to: p, x: e.clientX, y: e.clientY, far: false }; return true;
    }
    drag = { stroke: [[p.x, p.y]] }; return true;
  }
  function move(e, p) {
    if (!drag) return;
    if (drag.stroke) { const l = drag.stroke.at(-1); if (Math.hypot(p.x - l[0], p.y - l[1]) > .12) drag.stroke.push([p.x, p.y]); return }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.far = true; drag.to = p;
  }
  function up(e, p) {
    const d = drag; drag = null; if (!d) return;
    if (!d.stroke) { if (d.far) shift(sel, d.to.x - d.from.x, d.to.y - d.from.y); else if (e.pointerType !== 'mouse' || sel.t === 'green') tap(p); return }
    const r = BRUSH[size], hits = (x, y) => d.stroke.some(([a, b], i) => { const [u, v] = d.stroke[i + 1] || [a, b], dx = u - a, dy = v - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a + dx * t - x, b + dy * t - y) <= r });
    if (tool === 'clear') {
      const gone = Object.entries(A.baseProps).filter(([, t]) => ['oak', 'bush', 'reeds', 'rock', 'flowers', 'home'].includes(t.kind) && hits(t.x, t.y)).map(([k]) => k);
      if (!gone.length) return say('Nothing to clear there.');
      return change(() => { const had = new Set(gone); E.plant = E.plant.filter(t => !had.has(A.key(t[0], t[1]))); E.cut = [...new Set([...E.cut, ...gone])] }, gone.length + (gone.length === 1 ? ' thing' : ' things') + ' cleared.');
    }
    if (tool === 'plant') {
      const add = [], cells = new Set(); for (const [x, y] of d.stroke) for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) cells.add(i + ',' + j);
      for (const k of cells) { const [i, j] = k.split(',').map(Number), single = size === 0, x = i + .25 + A.hash(i, j, 41) * .5, y = j + .25 + A.hash(i, j, 42) * .5; if (!A.valid(x, y) || (!single && (!hits(x, y) || A.hash(i, j, 43) > .55))) continue; if (single && !d.stroke.some(p => Math.floor(p[0]) === i && Math.floor(p[1]) === j)) continue; const m = A.own().material(x, y); if (['water', 'green', 'bunker', 'path'].includes(m) || A.baseProps[k]) continue; add.push([+(single ? d.stroke.find(p => Math.floor(p[0]) === i && Math.floor(p[1]) === j)[0] : x).toFixed(2), +(single ? d.stroke.find(p => Math.floor(p[0]) === i && Math.floor(p[1]) === j)[1] : y).toFixed(2), 'oak', +(.8 + A.hash(i, j, 44) * .35).toFixed(2)]) }
      if (!add.length) return say('No room for a tree there.');
      return change(() => { const k = new Set(add.map(t => A.key(t[0], t[1]))); E.cut = E.cut.filter(c => !k.has(c)); E.plant.push(...add) }, add.length + (add.length === 1 ? ' oak' : ' oaks') + ' planted.');
    }
    change(() => E.paint.push([KIND[tool], Math.round(r * 50), ...steps(d.stroke)]), TOOLS.find(t => t[0] === tool)[1] + ' painted.');
  }
  const abort = () => { drag = null };
  function tap(p) { if (!idle() || tool !== 'move') return; pick(find(p)) }
  function pick(s) { sel = s; if (s && s.t !== 'sand') hole = s.i; else if (s) hole = nearestHole(...middle(poly(s))); say(''); if (s) o.sound('click') }
  // Center a spot in the part of the map the panel leaves open.
  function look(x, y) { view.setZoom((view.width < 530 ? 3.6 : 4.6) / view.baseScale()); const v = view.forScreen({ x, y }), r = view.el.getBoundingClientRect(), top = 60, foot = panel.getBoundingClientRect().top - r.top; view.pan.x += view.width / 2 - v.x; view.pan.y += (top + foot) / 2 - v.y; view.clampPan(); view.draw(performance.now()) }
  function go(i) { hole = (i + D.lines.length) % D.lines.length; sel = tool === 'move' ? { t: 'green', i: hole } : null; const h = S.holes[hole]; say(''); view.setOverview(false); view.frameBetween(D.lines[hole].map(([x, y]) => ({ x, y })), 60, panel.getBoundingClientRect().height + 24) }

  // ---- The panel along the bottom.
  const NAME = { green: 'Green', flag: 'Flag', tee: 'Tee', bend: 'Bend', sand: 'Trap' };
  function say(t) { line = t || ''; draw() }
  function draw() {
    if (!panel) return;
    const b = (act, text, on = '', off) => '<button data-le="' + act + '" class="secondary ' + on + '"' + (off ? ' disabled' : '') + '>' + text + '</button>';
    const hint = tool === 'move' ? sel ? NAME[sel.t] + (sel.t === 'sand' ? ' near hole ' : ' on hole ') + (hole + 1) + '. Drag it to move it.' : 'Tap a green, trap or tee to pick it up.' : tool === 'clear' ? 'Drag over trees and houses to clear them.' : tool === 'plant' ? 'Tap or drag to plant oaks.' : 'Drag to paint ' + tool + '.';
    let row = '';
    if (tool !== 'move') row = '<span>Brush</span>' + ['Small', 'Medium', 'Large'].map((t, i) => b('size-' + i, t, size === i ? 'on' : '')).join('');
    else if (!sel) row = b('add', 'Add a trap');
    else { if (isArea(sel)) row = b('small', 'Smaller') + b('big', 'Bigger') + b('turn', 'Turn'); if (sel.t === 'sand') row += b('copy', 'Copy') + b('remove', 'Remove'); if (sel.t === 'green') row += b('flag', 'Flag only'); if (sel.t === 'flag') row += b('whole', 'Whole green'); row += b('zoom', 'Zoom in') }
    panel.innerHTML = '<div class="le-row le-top">' + b('prev', '‹') + '<b>Hole ' + (hole + 1) + '</b>' + b('next', '›') + '<i></i>' + b('undo', 'Undo', '', !past.length) + b('redo', 'Redo', '', !redo.length) + b('play', 'Play') + '<button data-le="send" class="primary yellow">Finish</button></div>' +
      '<div class="le-row le-tools" role="group" aria-label="Tools">' + TOOLS.map(([k, t]) => '<button data-le="tool-' + k + '" class="secondary' + (tool === k ? ' on' : '') + '" aria-pressed="' + (tool === k) + '">' + t + '</button>').join('') + '</div>' +
      '<div class="le-row le-ctx">' + row + '</div><p role="status">' + (line || hint) + '</p>';
  }
  function act(a) {
    if (a.startsWith('tool-')) { tool = a.slice(5); if (tool !== 'move') sel = null; const s = panel.querySelector('.le-tools').scrollLeft; say(''); panel.querySelector('.le-tools').scrollLeft = s; return }
    if (a.startsWith('size-')) { size = +a.slice(5); return say('') }
    if (a === 'prev' || a === 'next') return go(hole + (a === 'next' ? 1 : -1));
    if (a === 'undo') return step(past, redo, 'Undone.'); if (a === 'redo') return step(redo, past, 'Put back.');
    if (a === 'small') return reshape(1 / 1.15, 0); if (a === 'big') return reshape(1.15, 0); if (a === 'turn') return reshape(1, Math.PI / 8);
    if (a === 'zoom') { const p = isArea(sel) ? middle(poly(sel)) : spot(sel); look(p[0], p[1]); return } if (a === 'flag') { sel = { t: 'flag', i: sel.i }; return say('') } if (a === 'whole') { sel = { t: 'green', i: sel.i }; return say('') }
    if (a === 'remove') { const s = sel; sel = null; return change(() => { if (s.i < N) E.bunker[s.i] = 0; else E.sand[s.i - N] = 0 }, 'Trap removed. Undo brings it back.') }
    if (a === 'copy' || a === 'add') {
      let pts; if (a === 'copy') pts = poly(sel).map(p => [p[0] + .9, p[1] + .5]);
      else { const r = view.el.getBoundingClientRect(), p = view.point(r.left + r.width / 2, r.top + (panel.getBoundingClientRect().top - r.top) * .5); pts = Array.from({ length: 14 }, (_, i) => { const t = i / 14 * Math.PI * 2, k = .42 + .07 * Math.sin(t * 2 + 1) + .05 * Math.sin(t * 3); return [p.x + Math.cos(t) * k * 1.25, p.y + Math.sin(t) * k] }) }
      if (!A.valid(...middle(pts))) return say('Move the map so the middle of the screen is on the course first.');
      change(() => E.sand.push(steps(pts)), 'New trap. Drag it where you want it.'); sel = { t: 'sand', i: N + E.sand.length - 1 }; hole = nearestHole(...middle(pts)); return draw();
    }
    if (a === 'play') { sel = null; o.play(hole); return }
    if (a === 'send') return finish();
  }
  function finish() {
    const text = 'Moraga edits: ' + JSON.stringify(E), n = Object.keys(E.green).length + Object.keys(E.lines).length + Object.keys(E.bunker).length + E.sand.length + E.paint.length + E.cut.length + E.plant.length;
    o.open('signature', 'Send your changes to Claude', 'flag', (n ? '<p>Copy your changes, then paste them into our chat. It looks like code, and that’s fine.</p><textarea readonly class="le-code" rows="4" aria-label="Your changes"></textarea>' : '<p>You haven’t changed anything yet.</p>') + '<div class="actions sg-actions">' + (n ? '<button class="primary yellow" data-le="copyout">Copy my changes</button><button class="secondary" data-le="reset">Start over</button>' : '') + '<button class="secondary" data-le="back">Keep editing</button></div><p class="le-done" role="status">' + (n ? 'Your changes are saved in this browser, so you can also come back to them later.' : '') + '</p>');
    const t = document.querySelector('.le-code'); if (t) t.value = text;
  }
  async function dialogAct(a, b) {
    const say = t => document.querySelector('.le-done').textContent = t;
    if (a === 'back') document.querySelector('#dialog').close();
    else if (a === 'copyout') { const t = document.querySelector('.le-code'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true } catch { t.focus(); t.select(); try { ok = document.execCommand('copy') } catch {} } say(ok ? 'Copied. Now paste it into our chat.' : 'The browser blocked copying. Select the text above and copy it by hand.') }
    else if (a === 'reset') { if (b.dataset.sure) { document.querySelector('#dialog').close(); sel = null; change(() => { E = blank() }, 'Back to the original Moraga. Undo brings your changes back.') } else { b.dataset.sure = '1'; b.textContent = 'Yes, start over' } }
  }

  // ---- Outlines and handles over the course.
  function paintOver() {
    requestAnimationFrame(paintOver); const w = view.width, h = view.height, r = view.dpr || 1;
    const show = idle(); panel.hidden = !!S.round || view.overview; if (over.width !== w * r || over.height !== h * r) { over.width = w * r; over.height = h * r }
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h); if (!show) return;
    const scr = (x, y) => { const v = view.forScreen({ x, y }); return [v.x, v.y] }, trace = (pts, close) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...scr(...p))); if (close) ctx.closePath() };
    const dx = drag && !drag.stroke && drag.far ? drag.to.x - drag.from.x : 0, dy = drag && !drag.stroke && drag.far ? drag.to.y - drag.from.y : 0;
    ctx.lineJoin = ctx.lineCap = 'round';
    if (tool === 'move') {
      if (sel && sel.t !== 'sand') {
        const l = copy(D.lines[sel.i]), k = sel.t === 'tee' ? 0 : sel.t === 'bend' ? sel.k : l.length - 1; l[k][0] += dx; l[k][1] += dy;
        trace(l); ctx.setLineDash([7, 6]); ctx.strokeStyle = '#14261ccc'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#fffbe6'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
        l.forEach((p, i) => { const [x, y] = scr(...p), on = i === k && sel.t !== 'green'; ctx.beginPath(); ctx.arc(x, y, on ? 11 : 8, 0, 7); ctx.fillStyle = on ? '#f5a12c' : '#fffbe6'; ctx.fill(); ctx.strokeStyle = '#14261c'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#14261c'; ctx.font = '13px Tiny,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i === 0 ? 'T' : i === l.length - 1 ? 'F' : '', x, y + 1) });
      }
      if (sel && isArea(sel)) { trace(poly(sel).map(p => [p[0] + dx, p[1] + dy]), true); ctx.fillStyle = sel.t === 'sand' ? '#f2dfa866' : '#c4ec8666'; ctx.fill(); ctx.strokeStyle = '#14261c'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#f5a12c'; ctx.lineWidth = 2; ctx.stroke() }
    } else if (drag?.stroke) { const s = drag.stroke, R = BRUSH[size]; ctx.fillStyle = TINT[tool] + '88'; ctx.beginPath(); for (const [x, y] of s) { for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](...scr(x + Math.cos(t) * R, y + Math.sin(t) * R)) } } ctx.fill('nonzero') }
    else if (view.hover && matchMedia('(hover:hover)').matches) { const p = view.hover, R = BRUSH[size]; trace(Array.from({ length: 24 }, (_, i) => [p.x + Math.cos(i / 24 * 6.2832) * R, p.y + Math.sin(i / 24 * 6.2832) * R]), true); ctx.strokeStyle = '#14261c'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = TINT[tool]; ctx.lineWidth = 1.5; ctx.stroke() }
  }

  function start(opts) {
    o = opts; G = o.G; S = G.s; A = window.FairWorld; view = o.view; view.maxZoom = 5 / view.baseScale();
    greenOf = ORIG.lines.map(l => { let b = 0, d = 99; ORIG.green.forEach((g, i) => { const v = gap(points(g), ...l.at(-1)); if (v < d) { d = v; b = i } }); return b });
    const css = document.createElement('style'); css.textContent = `
      .le-panel{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:30;width:min(760px,calc(100vw - 16px));box-sizing:border-box;background:#4a7630;color:#fff;border:1px solid #14100c;box-shadow:inset 2px 2px #a5cc74,inset -2px -2px #274614;padding:8px}
      .le-panel[hidden],body.land-edit .sg-tee{display:none!important}
      .le-row{display:flex;gap:5px;align-items:center;margin-bottom:6px}.le-row i{flex:1}.le-top b{font:400 19px/1 var(--pixel);min-width:62px;text-align:center;color:#ffe88a}
      .le-tools,.le-ctx{overflow-x:auto;scrollbar-width:none}.le-ctx{min-height:40px}
      .le-panel button{flex:none;min-height:40px;min-width:40px;padding:0 11px;margin:0;font-size:16px;white-space:nowrap}
      .le-panel button.on{background:#22400f;color:#ffe88a;box-shadow:inset 2px 2px #14260a,inset -1px -1px #a5cc74}.le-panel button:disabled{opacity:.45}
      .le-panel p{margin:0;font-size:16px;line-height:1.2;min-height:19px;color:#dcefc6}
      .le-code{width:100%;box-sizing:border-box;font:13px/1.3 monospace;margin-top:8px}.le-over{position:absolute;pointer-events:none}
      @media(max-width:700px){.le-panel{padding:6px;bottom:6px}.le-panel button{padding:0 7px;font-size:15px}.le-top b{min-width:54px;font-size:18px}.le-top [data-le=prev],.le-top [data-le=next]{min-width:36px}.le-tools{flex-wrap:wrap}.le-tools button{flex:1 0 22%;padding:0 4px;font-size:15px}.le-ctx button{flex:1 1 auto;padding:0 4px}.le-ctx span{flex:none}.le-ctx{overflow:visible;gap:4px}.le-row{gap:4px}}`;
    document.head.append(css); document.body.classList.add('land-edit');
    over = document.createElement('canvas'); over.className = 'le-over'; const el = view.el; over.style.cssText = 'left:' + el.offsetLeft + 'px;top:' + el.offsetTop + 'px;width:100%;height:100%'; el.after(over); ctx = over.getContext('2d');
    panel = document.createElement('section'); panel.className = 'le-panel'; panel.setAttribute('aria-label', 'Edit ' + S.name); document.body.append(panel);
    document.addEventListener('click', e => { const b = e.target.closest('[data-le]'); if (b) panel.contains(b) ? act(b.dataset.le) : dialogAct(b.dataset.le, b) });
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && idle()) { e.preventDefault(); act(e.shiftKey ? 'redo' : 'undo') } });
    draw(); go(0); sel = null; draw(); paintOver();
  }
  window.FairLandEdit = { start, down, move, up, abort, tap, get dragging() { return !!drag }, state: () => ({ E, sel, tool }) };
})();
