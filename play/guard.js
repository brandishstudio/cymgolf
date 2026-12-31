(window.FairBuild||={})['guard.js']='sig9004';
/* The overnight security patrol. Nobody sees him during the day. After closing he leaves the clubhouse (or the lodge)
   with a flashlight, tries a few doors, checks a few greens and is back inside by sunrise. The Irish Links has a night
   watchman with a lantern instead. His round is worked out once a night from the day number, so nothing is saved.
   Built from the FairGolfArt model kit. Drawing only: what he does for the club is in disasters.js. */
window.FairGuard = (() => {
  'use strict';
  const A = window.FairWorld, HASH = A.hash, SIZE = [92, 84, 46, 68], PACE = 1.15, STRIDE = .7, OUT = 3.4, IN = 55.4, ARM = [3.35, 1.7, 9.1];
  const clamp = A.clamp, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const UNIFORM = { shirt: '8fb0d8', pants: '35466e', cap: '35466e', hat: 'none' }, WATCH = { shirt: '8d7a5c', pants: '5d5344', cap: 'a08a62', hat: 'flat' };
  const GOLD = 'f7cc4e', LINES = {
    door: ['Locked. Good.', 'Who keeps leaving this open?', 'I heard music. Nobody ever believes me.', 'Every night I check it. Every night it’s a door.'],
    green: ['Evening, geese.', 'Nobody tell them I putt out here.', 'I know you’re in that bunker.', 'All quiet. Suspiciously quiet.', 'Flag’s still here. That’s a good night.'],
    links: ['Is that a ghost or a sheep?', 'Forty years and still no ghost.', 'Go home, lads. The bar’s shut.', 'Wind’s up. Wind’s always up.']
  };

  // ---------- The figure ----------
  function figure(m, k, o) {
    const a = o.f * k.tau, step = o.walk ? 1 : 0, wave = Math.sin(a) * step, bob = -.24 * Math.cos(2 * a) * step, wear = o.old ? WATCH : UNIFORM, skin = k.skins[1];
    k.setSkin(1); m.shadow(4.3, 1.6);
    const waist = [0, 0, 6.24 + bob], chest = [.2, 0, 10.66 + bob * .6];
    for (const side of [-1, 1]) {
      const t = (o.f + (side < 0 ? .5 : 0)) % 1, sw = k.clamp((t - .53) / .47, 0, 1), stride = step * (t < .53 ? 1 - 2 * t / .53 : -1 + 2 * sw * sw * (3 - 2 * sw)), lift = step * Math.sin(sw * Math.PI);
      k.limbs(m, k.turn(waist, 0, side * 1.05, -.3, .14 * wave), [.4 + stride * 1.4 + 1.2 * lift, side * 1.02, 3.53 + bob + .6 * lift], [2.8 * stride, side * 1.06, .06 + 1.5 * lift], wear.pants, -.07 * side);
      { const foot = [2.8 * stride + .4, side * 1.06, .06 + 1.5 * lift]; m.jacket(foot, [1.42, .86], -.07 * side, [foot[0] - .2, foot[1], foot[2] + 1.15], [1.0, .7], -.07 * side, o.old ? '4a3a2c' : '23232b') }
      const sh = k.turn(chest, 0, side * 1.86, -.02, -.12 * wave);
      if (side > 0) k.arm(m, sh, [1.1, 2.35, 8.7 + bob], [ARM[0], ARM[1] + o.reach * .2, ARM[2] + bob + o.reach], wear.shirt, skin, false);
      else k.arm(m, sh, [-.2 - stride * 1.1, -2.2, 8.75 + bob], [.3 - stride * 1.8, -2.25, 7.2 + bob], wear.shirt, skin, false);
    }
    k.body(m, waist, chest, .14 * wave, -.12 * wave, 1);
    const front = (f, s, z) => k.turn([0, 0, z + bob], f, s, 0, -.06 * wave);
    if (o.old) {
      // A long wool coat, a scarf and a lantern.
      m.jacket([0, 0, 3.4 + bob], [2.05, 2.3], 0, [0, 0, 7.4 + bob], [1.62, 1.98], 0, '7d6b50'); m.jacket(front(.3, 0, 11.1), [1.35, 1.7], 0, front(.35, 0, 12), [1.1, 1.3], 0, 'c9b06a');
      const h = [ARM[0], ARM[1] + o.reach * .2, ARM[2] + bob + o.reach - .3], c = z => [h[0] + .25, h[1], h[2] + z];
      m.tube(h, c(-.9), .2, .2, '4c4a45'); m.box(c(-3.6), 1.7, 1.7, .5, 0, '4c4a45'); m.tube(c(-2.8), c(-1.7), .95, .85, 'ffe38a'); m.box(c(-1.2), 1.6, 1.6, .45, 0, '4c4a45');
    } else {
      // A belly, a dark tie, a loaded belt, a badge and a radio on the shoulder.
      m.jacket([.42, 0, 6.95 + bob], [1.5, 1.66], 0, [.38, 0, 8.7 + bob], [1.5, 1.8], 0, wear.shirt);
      m.tube(front(1.62, 0, 11), front(1.98, 0, 8), .26, .4, '232d4a');
      m.jacket([.3, 0, 6.2 + bob], [1.72, 1.92], 0, [.3, 0, 7.05 + bob], [1.72, 1.92], 0, '2b2a30'); m.box(front(1.98, 0, 6.3), .35, .9, .7, 0, GOLD);
      m.box(front(.2, -2.05, 5.5), 1, .6, 1.5, 0, '2b2a30'); m.dot(front(1.6, -.95, 10.5), .46, GOLD); m.box(front(.95, 1.35, 11.1), .6, .6, 1, 0, '2b2a30');
      const h = [ARM[0], ARM[1] + o.reach * .2, ARM[2] + bob + o.reach]; m.tube(h, [h[0] + 1.9, h[1], h[2] - .25], .42, .42, '3a3d46'); m.tube([h[0] + 1.7, h[1], h[2] - .22], [h[0] + 2.4, h[1], h[2] - .3], .66, .72, '3a3d46'); m.dot([h[0] + 2.75, h[1], h[2] - .32], .52, 'fff3b0');
    }
    const p = [.4, 0, 13.75 + bob * .5]; k.head(m, p, 0, 1);
    m.tube([p[0] + 1.3, -.62, p[2] - .22], [p[0] + 1.3, .62, p[2] - .22], .3, .3, o.old ? 'e2ddd0' : '6f665c');
    if (!o.old) {
      // Peaked cap: a dark band, a wide flat crown and a shiny peak.
      const ring = (f, z, lf, ls) => k.points.map(([u, w]) => [p[0] + f + u * lf, w * ls, p[2] + z]);
      m.solid(ring(-.1, 1.1, 1.62, 1.54), ring(-.1, 1.75, 1.66, 1.58), '232d4a'); m.solid(ring(-.05, 1.7, 1.7, 1.62), ring(.1, 2.5, 2.15, 2.05), wear.cap); m.solid(ring(.1, 2.5, 2.15, 2.05), ring(0, 2.85, 1.5, 1.45), wear.cap);
      m.solid(ring(1.1, .98, 1.45, 1.4), ring(1.05, 1.3, 1.4, 1.36), '1f2434'); m.dot([p[0] + 1.75, 0, p[2] + 2.05], .46, GOLD);
    }
  }
  function draw(c, x, y, o, scale = 1) {
    const f = Math.floor(((o.phase || 0) % 1 + 1) % 1 * 12) / 12, reach = Math.round((o.reach || 0) * 2) / 2, art = window.FairGolfArt;
    art.stamp(c, art.sprite(['guard', o.old ? 1 : 0, o.walk ? 1 : 0, o.walk ? f : 0, reach].join(), SIZE, o.heading || 0, (m, k) => figure(m, k, { f: o.walk ? f : 0, walk: o.walk, reach, old: o.old }), o.old ? WATCH : UNIFORM), x, y, scale);
  }
  // The Insurance and prevention card.
  function card(c, W, H, old) {
    c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    if (!old) for (const [w, color] of [[1, '#fff3b03d'], [.62, '#fff3b05c']]) { c.fillStyle = color; c.beginPath(); c.moveTo(82, 54); c.lineTo(W - 8, 74 - 19 * w); c.lineTo(W - 8, 74 + 19 * w); c.closePath(); c.fill() }
    c.save(); c.translate(old ? 78 : 56, 88); c.scale(4, 4); draw(c, 0, 0, { heading: -.45, old }); c.restore();
  }

  // ---------- Tonight's round ----------
  let plan = null, planKey = '';
  const hired = s => s.disasters?.protection?.patrol !== undefined;
  function route(s) {
    const id = s.day + '|' + s.course + '|' + s.holes.length; if (planKey === id) return plan; planKey = id; plan = null;
    const bases = A.homeBases(s), home = bases[Math.floor(HASH(s.day, 3, 911) * bases.length)] || bases[0], door = home.door, stops = [];
    const dry = p => A.valid(p.x, p.y) && !A.houseArea(p.x, p.y) && !A.amenityAt(s, p.x, p.y) && A.material(s, p.x, p.y) !== 'water';
    // Doors to try: the near side of each building, where he can be seen.
    for (const p of Object.values(s.props)) {
      const size = p && A.amenities[p.kind]; if (!size || p.kind === 'casino' || p === home) continue;
      const w = (size.width || 1) / 2, h = (size.height || 1) / 2, at = [[w + .6, 0], [0, h + .6], [w + .6, h * .5], [w * .5, h + .6]].map(([x, y]) => ({ x: p.x + x, y: p.y + y })).find(dry); if (at) stops.push({ ...at, kind: 'door', look: Math.atan2(p.y - at.y, p.x - at.x) });
    }
    for (const h of s.holes) { const a = Math.atan2(h.tee.y - h.pin.y, h.tee.x - h.pin.x), at = [2.4, 3, 1.6].map(r => ({ x: h.pin.x + Math.cos(a) * r, y: h.pin.y + Math.sin(a) * r })).find(dry); if (at) stops.push({ ...at, kind: 'green', look: a + Math.PI }) }
    // Pick the longest of a few random loops he can walk and still be home by sunrise.
    const room = (IN - OUT) * PACE, wait = 2.6 * PACE; let best = [], score = 0;
    for (let i = 0; i < 60; i++) {
      let left = stops.filter((_, n) => HASH(n, i + s.day * 7, 613) < Math.min(1, .15 + 6 / stops.length)), at = door, used = 0; const loop = [];
      while (left.length && loop.length < 6) {
        left.sort((p, q) => dist(at, p) - dist(at, q)); const next = left.shift(), go = dist(at, next) * 1.14; if (go < 2 || used + go + wait + dist(next, door) * 1.14 > room) continue;
        used += go + wait; loop.push(next); at = next;
      }
      const total = used + dist(at, door) + (loop.some(p => p.kind === 'door') ? 5 : 0) + (loop.some(p => p.kind === 'green') ? 5 : 0); if (loop.length && total > score) { score = total; best = loop }
    }
    // Real paths around ponds and buildings. A stop he can't reach on foot is dropped.
    const M = window.FairMotion, wet = path => { for (let d = 0; d < path.length; d += .3) { const p = M.onPath(path, d); if (A.material(s, p.x, p.y) === 'water' && !s.bridges?.[A.key(p.x, p.y)]) return true } return false };
    const walk = list => { const legs = []; let at = door; for (const p of [...list, null]) { const to = p || door, path = M.routeBetween(at, to, false); if (wet(path)) return { bad: p || list.at(-1) }; legs.push({ path, stop: p }); at = to } return { legs, length: legs.reduce((n, l) => n + l.path.length, 0) } };
    let list = best, out = null;
    while (list.length) { const w = walk(list); if (!w.bad && w.length / PACE + list.length * 2 <= IN - OUT) { out = w; break } list = w.bad ? list.filter(p => p !== w.bad) : list.slice(0, -1) }
    // Nowhere to go: he keeps an eye on the front door.
    if (!out) return plan = { door, timeline: [], line: null };
    const spare = IN - OUT - out.length / PACE, hold = Math.min(5.5, spare / list.length); let t = OUT + (spare - hold * list.length) / 2, far = 0; const timeline = [];
    for (const l of out.legs) { const end = t + l.path.length / PACE; timeline.push({ from: t, to: end, path: l.path, far }); far += l.path.length; t = end; if (l.stop) { timeline.push({ from: t, to: t + hold, stop: l.stop }); t += hold } }
    // One remark a night.
    const chat = timeline.filter(x => x.stop), x = chat[Math.floor(HASH(s.day, 9, 77) * chat.length)], pool = LINES[s.terrain === 'links' ? 'links' : x.stop.kind];
    return plan = { door, timeline, line: { from: x.from + .5, to: Math.min(x.to + 1.2, x.from + 4.4), text: pool[s.day % pool.length] } };
  }
  // Where he is right now, or null when he's indoors.
  function now(s) {
    if (!s.night || !hired(s)) return null; const r = route(s), t = A.NIGHT - s.night.left, first = r.timeline[0], last = r.timeline.at(-1), old = s.terrain === 'links';
    if (!first) { if (t < OUT || t > IN) return null; return { ...r.door, heading: Math.PI / 4 + Math.sin(t * .5) * .8, aim: 0, show: 1, old, reach: 0 } }
    if (t < first.from || t > last.to) return null; const i = r.timeline.findIndex(x => t <= x.to), x = r.timeline[i], show = clamp(Math.min((t - first.from) / .4, (last.to - t) / .4), 0, 1), M = window.FairMotion;
    if (x.path) { const d = (t - x.from) * PACE, p = M.onPath(x.path, d), a = M.onPath(x.path, Math.max(0, d - .3)), b = M.onPath(x.path, Math.min(x.path.length, d + .3)), heading = dist(a, b) > .01 ? Math.atan2(b.y - a.y, b.x - a.x) : p.heading; return { x: p.x, y: p.y, heading, aim: Math.sin(t * 1.7) * .2, walk: true, phase: (x.far + d) / STRIDE, show, old, reach: 0 } }
    // Turn to look, then try the handle or sweep the light over the green, then turn to go.
    const q = t - x.from, len = x.to - x.from, came = M.onPath(r.timeline[i - 1].path, 1e9).heading, next = M.onPath(r.timeline[i + 1].path, .4).heading, ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v) };
    const look = x.stop.look, a = came + wrap(look - came) * ease(q / .45), heading = a + wrap(next - a) * ease((q - len + .45) / .45), busy = clamp(Math.min(q - .5, len - .5 - q) / .3, 0, 1);
    return { x: x.stop.x, y: x.stop.y, heading: heading + (x.stop.kind === 'green' ? Math.sin(q * 1.5) * .3 * busy : 0), aim: 0, show, old, reach: x.stop.kind === 'door' && busy === 1 && q % 1.3 < .5 ? (Math.floor(q * 9) % 2 ? .5 : 1) : 0 };
  }
  function quote(s) { const g = now(s), l = g && plan?.line, t = A.NIGHT - (s.night?.left || 0); return l && t > l.from && t < l.to ? { p: g, text: l.text } : null }
  // His light, for night.js: a cone from a flashlight or the glow of a lantern.
  function light(s) { const g = now(s); return g && { ...g, dir: g.heading + g.aim } }
  return Object.freeze({ draw, card, now, quote, light, route });
})();
