(window.FairBuild||={})['night.js']='sig199';
/* Night. The club closes at 6:00 PM and opens at 8:00 AM. The hours between take a minute of real time at any speed.
   engine.js keeps s.night = {left} (real seconds to go) and holds every game minute until it reaches zero. This file is
   what the night looks like: the light on the course, lamps that go out through the evening, fireflies, and the small
   card that says when the club opens. */
(() => {
  'use strict';
  const A = window.FairWorld, HASH = A.hash, FADE = 7, LENGTH = window.FairWorld.NIGHT;
  const clamp = A.clamp, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => 'rgb(' + c.map(Math.round).join(',') + ')', mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // The course is multiplied by this color. Seconds since closing, then the same thing backward to opening.
  const DUSK = [[0, '#ffffff'], [2.6, '#f3c0a2'], [4.8, '#8f7fae'], [FADE, '#465796']].map(([t, c]) => [t, rgb(c)]), DAWN = [[0, '#ffffff'], [2.4, '#ffdcc4'], [4.6, '#a69cc4'], [FADE, '#465796']].map(([t, c]) => [t, rgb(c)]);
  const along = (keys, t) => { let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++; const [a, x] = keys[i - 1], [b, y] = keys[i]; return mix(x, y, clamp((t - a) / (b - a), 0, 1)) };
  const past = s => LENGTH - s.night.left;
  // How dark it is, 0 to 1.
  const dark = s => s.night ? smooth(past(s) / FADE) * smooth(s.night.left / FADE) : 0;
  function sky(s) { const t = past(s), l = s.night.left; return t < FADE ? along(DUSK, t) : l < FADE ? along(DAWN, l) : DUSK.at(-1)[1] }
  // Golfers head home in the first few seconds.
  const leaving = s => s.night ? clamp(1 - (past(s) - .8) / 3, 0, 1) : 1;

  // Radius of each building's light in course pixels, and when (in seconds after closing) somebody switches it off. The lodge has guests and the casino never sleeps.
  const LAMPS = { bar: [34, 21], drivingRange: [34, 15], ballroom: [44, 27], spa: [40, 17], lodge: [52, 99], pool: [42, 14], courts: [38, 13], simulator: [38, 24], par3: [38, 16], grandstand: [40, 12], helipad: [38, 99], casino: [78, 99], kiosk: [16, 10], restroom: [15, 99] };
  const WARM = rgb('#ffe2ad'), COOL = rgb('#e3eefb'), GOLD = rgb('#ffd27a');
  // On at dusk one after another, off at their own time.
  const switched = (t, on, off) => clamp((t - on) / .5, 0, 1) * clamp((off - t) / .35, 0, 1);
  function lamps(G, view, ground) {
    const s = G.s, t = past(s), out = [], add = (x, y, r, k, color = WARM, up = 0) => { if (k > 0) { const p = ground(x, y); out.push({ x: p.x, y: p.y - up, r, k, color }) } };
    const down = clamp(s.night.left / 4, 0, 1), house = switched(t, 2.6, 30);
    add(A.HOUSE.x + .4, A.HOUSE.y + .6, 58, Math.max(house, .62 * switched(t, 2.6, 99)) * down, WARM, 8);
    for (const p of Object.values(s.props)) {
      if (!p) continue; const w = p.kind === 'worksite' || p.up;
      if (w) add(p.x, p.y, 30, .7 * switched(t, 4, 99) * down, COOL, 4);
      const l = LAMPS[p.kind]; if (!l || p.kind === 'casino' && s.casino?.dark) continue; const n = HASH(p.x, p.y, 77);
      add(p.x, p.y, l[0] + (p.variant || 0) * 7, .95 * switched(t, 2.4 + n * 2.4, l[1] + n * 5) * down, p.kind === 'casino' ? GOLD : l[0] > 40 || p.kind === 'bar' ? WARM : COOL, 10);
    }
    if (window.FairCasinoDrive?.find(s)) for (const l of window.FairCasinoDrive.lights(G, view)) add(l.x, l.y, l.r, l.k, GOLD, 2);
    const guard = window.FairGuard.light(s); if (guard) guard.old ? add(guard.x, guard.y, 34, guard.show, GOLD, 5) : add(guard.x, guard.y, 15, guard.show * .8, COOL, 5);
    // Anyone still out there can see what they're doing.
    const r = s.round, h = r && s.holes[r.hole]; if (h) { add(r.ball.x, r.ball.y, 74, dark(s), COOL); add(h.pin.x, h.pin.y, 50, dark(s) * .9, COOL) }
    return out;
  }

  let sheet = null, sx = null, ease = 0;
  // Drawn over the course and under the hole numbers. c is in course pixels when this is called.
  function draw(c, G, view, cam, ground, now) {
    const s = G.s, W = view.width, H = view.height, cell = Math.max(2, 2 * cam.scale), ox = ((cam.tx % cell) + cell) % cell - cell, oy = ((cam.ty % cell) + cell) % cell - cell, w = Math.ceil(W / cell) + 2, h = Math.ceil(H / cell) + 2;
    if (!sheet) { sheet = document.createElement('canvas'); sx = sheet.getContext('2d') }
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h }
    // Lighter while the player is working on something, so building at night isn't guesswork.
    const ed = view.opts.editor(), busy = ed.hole || ed.armed || view.site || s.round ? .42 : 0; ease += clamp(busy - ease, -.03, .03);
    const base = mix(sky(s), [255, 255, 255], ease), list = lamps(G, view, ground).map(l => ({ ...l, X: (l.x * cam.scale + cam.tx - ox) / cell, Y: (l.y * cam.scale + cam.ty - oy) / cell, R: l.r * cam.scale / cell })).filter(l => l.X > -l.R && l.X < w + l.R && l.Y > -l.R && l.Y < h + l.R);
    sx.globalCompositeOperation = 'source-over'; sx.fillStyle = css(base); sx.fillRect(0, 0, w, h); sx.globalCompositeOperation = 'lighten';
    // Four hard-edged rings to a lamp, like everything else out here.
    for (const [size, k] of [[1.35, .22], [1.05, .45], [.78, .72], [.5, 1]]) for (const l of list) { sx.fillStyle = css(mix(base, l.color, k * l.k)); sx.beginPath(); sx.ellipse(l.X, l.Y, l.R * size, l.R * size * .6, 0, 0, Math.PI * 2); sx.fill() }
    // The guard's flashlight, a cone along the ground with a brighter middle.
    const beam = window.FairGuard.light(s);
    if (beam && !beam.old) for (const [reach, wide, k] of [[5.6, .3, .3], [5, .21, .6], [4.3, .13, 1]]) {
      sx.fillStyle = css(mix(base, WARM, k * beam.show)); sx.beginPath();
      for (let i = -1; i <= 8; i++) { const a = beam.dir + (i < 0 ? 0 : (i / 4 - 1) * wide), r = i < 0 ? .3 : reach * (1 - .06 * (i / 4 - 1) ** 2), p = ground(beam.x + Math.cos(a) * r, beam.y + Math.sin(a) * r); sx.lineTo((p.x * cam.scale + cam.tx - ox) / cell, (p.y * cam.scale + cam.ty - oy) / cell) }
      sx.fill();
    }
    c.save(); c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'multiply'; c.drawImage(sheet, ox, oy, w * cell, h * cell); c.restore();
    flies(c, s, view, ground, cam);
  }
  // Fireflies near the woods and ponds, on the landscapes that have them.
  function flies(c, s, view, ground, cam) {
    if (!['countryside', 'mountain', undefined].includes(s.terrain)) return; const k = dark(s); if (k < .6) return; const T = (view.airTime || 0) / 1000, b = A.bounds;
    for (let i = 0; i < 110; i++) {
      const glow = Math.sin(T * (.7 + HASH(i, 3, 5) * .6) + i * 2.4); if (glow < .35) continue;
      const x = b.minX + HASH(i, 1, 401) * (b.maxX - b.minX) + Math.sin(T * .21 + i) * 1.4, y = b.minY + HASH(i, 2, 401) * (b.maxY - b.minY) + Math.cos(T * .17 + i * 1.7) * 1.4;
      const p = ground(x, y), X = p.x * cam.scale + cam.tx, Y = p.y * cam.scale + cam.ty; if (X < 0 || Y < 0 || X > view.width || Y > view.height || !A.valid(x, y)) continue;
      const lift = 5 + HASH(i, 4, 9) * 9 + Math.sin(T * .8 + i) * 2, at = (n, z) => Math.round(n * 2) / 2 + z;
      c.globalAlpha = (glow - .35) * .5 * k; c.fillStyle = '#d8f27a'; c.fillRect(at(p.x, -1), at(p.y - lift, -1), 2.5, 2.5); c.globalAlpha = Math.min(1, (glow - .35) * 2.4) * k; c.fillStyle = '#fbffc4'; c.fillRect(at(p.x, 0), at(p.y - lift, 0), 1, 1);
    }
    c.globalAlpha = 1;
  }
  const NIGHT_LIFE = new Set(['deer', 'fox', 'rabbit', 'hare', 'jackrabbit']);

  // ---------- The card ----------
  let chip = null, shown = '';
  function card({ G, hide, skip }) {
    const s = G.s; if (!s.night || hide) { if (chip) chip.hidden = true; document.body.classList.remove('night'); return }
    if (!chip) { chip = document.createElement('div'); chip.id = 'night-chip'; chip.className = 'guide-chip site-chip night-chip'; chip.setAttribute('role', 'status'); chip.innerHTML = '<span><b></b><small></small><u><em></em></u></span><button type="button">Skip to morning</button>'; chip.querySelector('button').onclick = skip; document.body.append(chip) }
    chip.hidden = false; document.body.classList.add('night');
    const d = s.finished[0], net = d ? Math.round(d.operatingIncome - d.operatingCost) : 0, line = d ? 'Day ' + d.day + ': ' + d.visits + (d.visits === 1 ? ' golfer, ' : ' golfers, ') + G.money(Math.abs(net)) + (net < 0 ? ' loss' : ' profit') : '', key = s.day + line;
    if (shown !== key) { shown = key; chip.querySelector('b').textContent = 'Closed for the night'; chip.querySelector('small').textContent = line }
    chip.querySelector('em').style.width = clamp(past(s) / LENGTH * 100, 0, 100) + '%';
  }
  window.FairNight = { draw, dark, leaving, past, card, wild: a => NIGHT_LIFE.has(a), houseLit: s => !!s.night && switched(past(s), 2.6, 30) > .5 && s.night.left > 3 };
})();
