(window.FairBuild||={})['facility-site.js']='sig9004';
/* Building a facility takes days. Placing one leaves a worksite in the save (kind 'worksite', engine.js), and this file
   draws the crew that works there until it opens: one person with a shovel and a hammer for a snack hut or restroom, a full
   crew with a foreman for a building, and the golf construction crew for the par-3 course. view.js calls ground(), items(),
   quote() and board() for each site in view.works; ui.js adds and removes them. How far along it is comes from
   G.buildProgress; what people are doing from one moment to the next runs on real time, and none of that is saved.
   Everything is placed in the sprite's own space: u runs down to the right, v down to the left, in tiles from the middle
   of the building. A building's picture doesn't turn with the camera, so the crew around it doesn't either. */
(() => {
  'use strict';
  const A = window.FairWorld, S = window.FairSite.kit, { SIZE, BIG, smooth, clamp, hash } = S, HW = 11, HH = 5.5;
  const WOOD = 'd9a867', STEEL = 'b9c2bd', DARK = '38403d';

  // ---------- What they say ----------
  // One of the crew can't believe his luck, one can't believe he's here, and the foreman has a clipboard.
  const HAPPY = ['Wow. We’re really building this.', 'This is so cool. I’m telling my mom.', 'Look at it! It’s got corners and everything.', 'I’d live here. Can I live here?', 'Best job I’ve had since the water slide.', 'Somebody take my picture with it.', 'It’s my birthday hammer. First day using it.', 'They’re going to love this. I already love this.', 'I’ve never built one of these! Don’t write that down.', 'We made that. With our hands. And a digger.', 'Are you seeing this? Are you seeing this?'];
  const GRUMPY = ['Why am I building this here?', 'There was a perfectly good field here this morning.', 'Nobody asked me where it should go.', 'I could’ve been a dentist.', 'It’s always one more thing with this club.', 'My knees voted against this.', 'I give it a week before someone hits it with a ball.', 'You know what was here before? Quiet.', 'It’s going to block the breeze. I liked that breeze.', 'I just moved that dirt.', 'Forty feet to the left there’s shade. Forty feet.'];
  const FOREMAN = ['The clipboard says we’re ahead. The clipboard is new.', 'If it leans, call it rustic.', 'I don’t lift things. I lift spirits.', 'Permit, check. Hard hats, check. Dave? Dave?', 'Two weeks, I told them. I didn’t say which two.', 'Who approved this? Oh. That’s my signature.', 'There’s a box here for lunch. Checking it.', 'That’s holding up the other thing. Put it back.', 'Page two is just a drawing of a duck.', 'Nobody lean on anything until I say so.'];
  const DONE = ['It’s open! Act like we planned it.', 'That’s a wrap. Whose hammer is this?', 'Done, and only two leftover screws.', 'Finished. Mostly on budget.', 'Open for business! Nobody touch the paint.', 'There. Tell them it was easy.'];
  const LOCAL = {
    ballroom: ['I’m going to dance in here when nobody’s looking.', 'Grand ballroom. Nobody’s ever asked me to one.'], spa: ['I can smell the cucumber water already.', 'I hurt my back building a place for backs.'],
    lodge: ['It’s like a log cabin that went to college.', 'They get the suites. I get the truck.'], bar: ['First round’s on the club, right? Right?', 'Building a bar, and I’m on the clock. Figures.'],
    drivingRange: ['They just hit them into a field? All day? Amazing.', 'I’ll be picking golf balls out of this roof for years.'], simulator: ['Golf, but inside! What a time to be alive.', 'There’s a golf course right there. Right there!'],
    pool: ['Cannonball on opening day. I’m calling it.', 'I dug them a nice hole. Now they want water in it.'], courts: ['I love pickleball. What is it?', 'Straight lines. They always want straight lines.'],
    par3: ['A whole golf course, but tiny! Look at the tiny flags!', 'They already have a golf course. We built it.'], grandstand: ['We’re going to be on TV! The seats are, anyway.', 'All these seats and I’m still standing.'],
    helipad: ['A helicopter! Here! I’m never washing this vest.', 'It’s a parking spot. A very expensive parking spot.'], casino: ['Do you think they’ll let us in?', 'The house always wins. The house never carries lumber.'],
    kiosk: ['Hot dogs will live here. I’m honored.', 'They said bring the crew. I’m the crew.', 'I’ll be back at lunch, as a customer.', 'Why here? There’s nobody here.', 'Smallest building I’ve ever loved.', 'One hammer, one shovel, one of me.', 'Four walls and a mustard pump. Beautiful.', 'I asked for a helper. They sent a pencil.'],
    restroom: ['Someday somebody will run toward this.', 'Nobody ever thanks the restroom guy.', 'This one’s going to make people very happy.', 'I went to trade school for this.', 'Best view on the course and I can’t add a window.', 'No, it’s not open yet. Please stop asking.']
  };
  // Coming back to add to something they already built.
  const AGAIN = [['They liked it so much they want more of it!', 'I just finished this one. Finished. That was the word.'], ['Mind the customers. They don’t mind us.', 'Who keeps upgrading things? I had plans.']];
  const turnOf = {};
  // Lists are walked in order from a different start for each club, so nothing repeats until the rest have had a turn.
  const next = (id, list, seed, day = 0) => { const n = turnOf[id] ??= Math.floor(hash(seed + day * 5, id.length * 7 + id.charCodeAt(0), 3) * list.length); turnOf[id] = n + 1; return list[n % list.length] };

  // ---------- Carpenters and the foreman ----------
  function builder(m, k, act, t, v, wear) {
    k.setSkin(v); const skin = k.skins[v % k.skins.length];
    if (act === 'carry') { k.golfer(m, v, 'walk', t, 'iron', 1, false); if (wear.hard) S.band(m, k); m.box([.4, 2.1, 12.9], 17, 1.7, .9, 0, WOOD); m.box([.4, 2.1, 13.8], 16, 1.5, .7, 0, 'c08d4e'); return }
    m.shadow(4.4, 1.6); let lean = .1, hands, tools = () => {};
    if (act === 'hammer') {
      // Slow back, quick through, and a little bounce off the nail.
      const up = t < .55 ? smooth(t / .55) : t < .68 ? 1 - (t - .55) / .13 : .12 * Math.sin((t - .68) / .32 * Math.PI), h = [k.mix(3.9, 1.1, up), 1.9 - .5 * (1 - up), k.mix(10.6, 15.2, up)], a = k.mix(.15, 1.9, up), e = [h[0] + Math.cos(a) * 3, h[1] - .5, h[2] + Math.sin(a) * 3];
      hands = [[3.9, -1.3, 10], h]; lean = .3 * (1 - up);
      tools = () => { m.tube(h, e, .32, .32, 'c0925a'); m.tube([e[0] - Math.sin(a) * 1.1, e[1], e[2] + Math.cos(a) * 1.1], [e[0] + Math.sin(a) * 1.2, e[1], e[2] - Math.cos(a) * 1.2], .72, .72, DARK) };
    } else if (act === 'saw') {
      const r = .5 + .5 * Math.cos(t * k.tau); lean = .75; hands = [[4.2, -2.2, 7], [k.mix(2.6, 5, r), .9, 7.4]];
      tools = () => { for (const s of [-3.4, 3.4]) for (const f of [-1.1, 1.1]) m.tube([4.6, s, 5.4], [4.6 + f, s, .1], .4, .4, '9a7040'); m.box([4.6, 0, 5.4], 1.8, 11, .9, 0, WOOD); const f = k.mix(2.6, 5, r); m.tube([f, .9, 7.2], [f + 4.4, .7, 6.2], .3, .5, 'dfe7e2') };
    } else if (act === 'paint') {
      const z = k.mix(8.4, 13.4, .5 + .5 * Math.sin(t * k.tau)); hands = [[2.6, -.7, z - 1.6], [2.8, .8, z]];
      tools = () => { m.tube([2.5, 0, z - 3], [4.3, .1, z + 3.4], .3, .3, 'c9d0cc'); m.tube([4.6, -1.5, z + 3.6], [4.6, 1.6, z + 3.6], .75, .75, 'fffaf0') };
    } else { // The clipboard: writing on it, or holding it down and pointing at whatever's wrong.
      const point = act === 'point', w = Math.sin(t * k.tau) * .35; hands = [[2.7, -1.1, point ? 8 : 9.2], point ? [5, 2.4, 12.6 + w] : [2.9, .6 + w, 10.2]];
      const z = point ? 6.6 : 8;
      tools = () => { m.box([3.4, -.2, z], .4, 3.6, 4.4, 0, '8a5a33'); m.box([3.08, -.2, z + .3], .3, 3, 3.5, 0, 'fffdf2'); m.box([3.2, -.2, z + 4], .7, 1.4, .7, 0, STEEL); if (!point) m.tube([2.8, .5 + w, 10.6], [2.95, .1 + w, 9.4], .22, .16, 'f2c24a') };
    }
    const waist = [-.3 * lean, 0, 6.15 - .3 * lean], chest = [1.5 * lean, 0, 10.6 - 1.1 * lean];
    for (const s of [-1, 1]) { const f = act === 'check' || act === 'point' ? 0 : s < 0 ? 1.3 : -1; k.limbs(m, [waist[0], s, 6], [f * .6 + .35 + lean * .5, s * 1.25, 3.4], [f, s * 1.35, .04], wear.pants, -.12 * s) }
    k.body(m, waist, chest, 0, 0, v); if (wear.hard) S.band(m, k);
    for (const [n, s] of [[0, -1], [1, 1]]) { const sh = k.offset(chest, 0, s * 1.7, 0), h = hands[n]; k.arm(m, sh, k.offset(k.blend(sh, h, .5), -.6, s * .7, -.7), h, wear.shirt, skin, true) }
    tools(); k.head(m, [chest[0] + .35 + .5 * lean, 0, 13.75 - 1.7 * lean], act === 'point' ? .4 : 0, v, act === 'check' ? .3 : .3 * lean);
  }

  // ---------- The jobs ----------
  // t runs along each job's own timeline. The first stretch (up to go) plays as the crew arrives; the rest is spread
  // over the build's days. show: [from, to, 'up' or 'over'], how the finished picture comes in. frame and scaffold are
  // [up from, up by, gone from, gone by]. Each stage has a name for the player and the work people do in it.
  const JOBS = {
    hut: { total: 10, go: 2.2, dirt: .9, show: [5, 9, 'up'], frame: [3, 5], stages: [[0, 'Digging the footings', 'dig'], [3, 'Framing it', 'frame'], [5, 'Nailing it together', 'walls']] },
    building: { total: 19, go: 2.8, dirt: 1.6, show: [8.8, 14.8, 'up'], frame: [5.4, 8.6], scaffold: [6.4, 8.4, 15.2, 16.2], stages: [[0, 'Digging the foundation', 'dig'], [5.4, 'Raising the frame', 'frame'], [8.8, 'Putting up the walls', 'walls'], [15.2, 'Taking down the scaffold', 'finish'], [16.4, 'Finishing touches', 'finish']] },
    pool: { total: 18, go: 2.8, dirt: 1.6, pit: [3, 6.8], show: [10, 15.4, 'over'], stages: [[0, 'Digging the deep end', 'dig'], [5, 'Digging the shallow end', 'dig'], [7.2, 'Smoothing it off', 'rake'], [10, 'Tiling and filling', 'walls'], [15.6, 'Testing the water', 'finish']] },
    slab: { total: 16, go: 2.6, dirt: 1.4, flat: [5.4, 8.8], show: [9.6, 14, 'over'], stages: [[0, 'Clearing the ground', 'dig'], [5.2, 'Rolling it flat', 'rake'], [9.4, 'Painting the lines', 'finish']] },
    course: { total: 20, go: 2.8, dirt: 1.8, flat: [8.6, 12], show: [12.2, 18, 'over'], stages: [[0, 'Clearing the land', 'dig'], [5, 'Moving dirt', 'dig'], [8.4, 'Rolling it flat', 'rake'], [12, 'Laying the turf', 'rake'], [18.2, 'Planting tiny flags', 'finish']] },
    // The casino draws its own scaffolding (sprites.js), so only the people come from here.
    casino: { total: 10, go: 0, bare: true, stages: [[0, 'Building the casino', 'walls']] },
    // An upgrade: the building stays open and the new part goes up over it. Low, flat places don't need scaffolding.
    upgrade: { total: 12, go: 0, bare: true, over: true, show: [2.4, 10.4, 'up'], scaffold: [.2, 2, 10.6, 11.6], stages: [[0, 'Unloading the truck', 'frame'], [2.4, 'Adding it on', 'walls'], [10.4, 'Finishing touches', 'finish']] },
    lowUpgrade: { total: 12, go: 0, bare: true, over: true, show: [2.4, 10.4, 'up'], stages: [[0, 'Unloading the truck', 'dig'], [2.4, 'Adding it on', 'walls'], [10.4, 'Finishing touches', 'finish']] }
  };
  const TYPE = { kiosk: 'hut', restroom: 'hut', pool: 'pool', courts: 'slab', helipad: 'slab', par3: 'course', casino: 'casino' };
  const ACTS = { dig: ['dig', 'dig', 'dig', 'rake'], frame: ['hammer', 'saw', 'hammer', 'dig'], walls: ['hammer', 'paint', 'saw', 'hammer'], rake: ['rake', 'dig', 'rake', 'stand'], finish: ['paint', 'rake', 'hammer', 'stand'] };
  const SPEED = { dig: .72, hammer: 1.7, saw: 1.4, paint: .7, rake: .8, check: .8, point: .7, cheer: 2, walk: 1.4, carry: 1.4 }, FRAMES = { dig: 14, hammer: 10, saw: 8, paint: 8, rake: 12, check: 6, point: 4, cheer: 6, walk: 10, carry: 10 }, MINE = ['hammer', 'saw', 'paint', 'check', 'point', 'carry'];
  const CHEER = 5, IN_V = -Math.PI / 2, IN_U = Math.PI;

  // prop is the worksite in the save (kind 'worksite', makes the facility), or the casino. fresh plays the arrival.
  function create({ G, view, prop, prior, fresh }) {
    const K = view.kit, s = G.s, art = window.FairGolfArt, Art = window.FairArt, kind = prop.makes || prop.kind, size = A.amenities[kind], adding = prop.to > 0, type = adding ? (['pool', 'courts', 'helipad', 'par3', 'drivingRange'].includes(kind) ? 'lowUpgrade' : 'upgrade') : TYPE[kind] || 'building', small = type === 'hut', job = JOBS[type];
    const hu = small ? .5 : size.width / 2, hv = small ? .5 : size.height / 2, byHand = s.terrain === 'links', variant = adding ? prop.to : prop.variant || 0, scale = prop.scale || 1, top = Art.top(kind, variant), seed = (s.mapSeed || 1) + (small ? prop.x * 3 + prop.y : 0);
    // T is where the job stands. R is the crew's own clock: real seconds, stopped while the game is paused.
    let T = fresh ? 0 : job.go, R = 0, arrive = fresh ? 0 : job.go, last = 0, dt = 0, forced = null, doneAt = null, seen = false, turn = null, crew = [], cars = {}, plans = [];
    const still_ = matchMedia('(prefers-reduced-motion: reduce)').matches; if (still_) arrive = job.go;
    const world = (u, v) => { const a = -K.turn() * Math.PI / 2, c = Math.cos(a), d = Math.sin(a); return { x: prop.x + u * c - v * d, y: prop.y + u * d + v * c } };
    const inside = (u, v, pad = 0) => Math.abs(u) < hu + pad && Math.abs(v) < hv + pad;
    // Ground the crew can stand on or drive over: dry, and not somebody's green or another building.
    const firm = (u, v, wheels) => { if (inside(u, v)) return true; const p = world(u, v); if (!A.valid(p.x, p.y) || A.houseArea(p.x, p.y)) return false; const m = A.material(s, p.x, p.y), o = A.amenityAt(s, p.x, p.y); return !['water', 'outside'].includes(m) && !(o && (o.x !== prop.x || o.y !== prop.y)) && !(wheels && (m === 'green' || m === 'tee')) };
    const open = (a, b, wheels = true) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .3) || 1; for (let i = 0; i <= n; i++) if (!firm(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, wheels)) return false; return true };
    const stage = () => { let out = job.stages[0]; for (const x of job.stages) if (T >= x[0]) out = x; return out };

    // ---------- Dirt ----------
    let patch = null, res = 0, painted = -1;
    const land = s.terrain in S.SOIL ? s.terrain : 'countryside', pack = h => { const [r, g, b] = S.rgb(h); return (0xff000000 | b << 16 | g << 8 | r) >>> 0 }, soil = S.SOIL[land].map(pack), flat = (type === 'slab' ? ['#6d7371', '#777d7a', '#646a68'] : S.FLAT[land]).map(pack), deep = ['#5d412b', '#694a32', '#4f3724'].map(pack);
    function prepare() {
      res = view.close ? 2 : 1; const pad = small ? .35 : .55, ex = Math.ceil((hu + hv + pad * 2) * HW) + 4, ey = Math.ceil((hu + hv + pad * 2) * HH) + 4, w = ex * 2 * res, h = ey * 2 * res;
      const dry = new Map(), solid = (u, v) => { const a = Math.round(u * 6), b = Math.round(v * 6), k = a * 1000 + b; if (!dry.has(k)) dry.set(k, firm(a / 6, b / 6)); return dry.get(k) };
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const x = canvas.getContext('2d'), data = x.createImageData(w, h); patch = { canvas, x, data, out: new Uint32Array(data.data.buffer), ex, ey, px: [] };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = (i + .5) / res - ex, dy = (j + .5) / res - ey, u = (dx / HW + dy / HH) / 2, v = (dy / HH - dx / HW) / 2, n = hash(i, j, 33), cl = hash(i / res >> 2, j / res >> 1, 31), o = Math.max(Math.abs(u) - hu, Math.abs(v) - hv) - .16 * Math.sin(u * 3.1 + v * 2.3) - (cl - .5) * .24;
        if (o > pad - .32) continue; if (o > -.1 && !solid(u, v)) continue;
        const m = Math.max(Math.abs(u) / hu, Math.abs(v) / hv), sweep = (u + hu) / (2 * hu), over = job.show[2] === 'over', near = clamp(over ? sweep : (u + v + hu + hv) / (2 * (hu + hv)), 0, 1);
        patch.px.push({ i: j * w + i, n, cl, edge: o > pad - .46, on: job.dirt * .45 + (job.go - job.dirt * .45 - .75) * near + n * .4 + cl * .3, pit: job.pit && m < .8 ? job.pit[0] + (job.pit[1] - job.pit[0]) * clamp(sweep, 0, 1) + cl * .3 : 99, flat: job.flat && m < 1.04 ? job.flat[0] + (job.flat[1] - job.flat[0]) * clamp(sweep, 0, 1) + n * .1 : 99,
          off: over ? job.show[0] + (job.show[1] - job.show[0]) * clamp(sweep, 0, 1) + .3 + n * .5 : job.total - 1 + n * .6 + cl * .3 });
      }
      painted = -1;
    }
    function ground(c, now) {
      // The crew turns up and breaks ground even while the clock is paused, so a new worksite never looks forgotten.
      dt = last && !(s.paused && arrive >= job.go) && !still_ ? Math.min(.12, Math.max(0, (now - last) / 1000)) * Math.min(2, s.speed || 1) : 0; last = now; R += dt;
      if (arrive < job.go) arrive = Math.min(job.go, arrive + dt * .5);
      if (forced !== null) T = forced; else if (doneAt !== null) T = job.total; else T = arrive < job.go ? arrive : job.go + (job.total - job.go) * G.buildProgress(prop);
      const cam = view.camera(), q = K.ground(prop.x, prop.y), x = q.x * cam.scale + cam.tx, y = q.y * cam.scale + cam.ty, m = (small ? 60 : 130) * cam.scale; seen = x > -m && x < view.width + m && y > -m && y < view.height + m;
      if (turn !== K.turn()) { turn = K.turn(); staff(); patch = null }
      if (!seen || job.bare || doneAt !== null) return;
      if (!patch || res !== (view.close ? 2 : 1)) prepare();
      if (painted < 0 || Math.abs(T - painted) > .05) { painted = T; for (const p of patch.px) patch.out[p.i] = T < p.on || T > p.off ? 0 : T > p.flat ? flat[p.n > .93 ? 1 : p.n < .06 ? 2 : 0] : T > p.pit ? deep[p.n > .8 ? 1 : p.n < .15 ? 2 : 0] : p.edge ? soil[3] : soil[p.n > .86 ? 2 : p.n > .5 ? 1 : p.n < .1 ? 3 : 0]; patch.x.putImageData(patch.data, 0, 0) }
      c.drawImage(patch.canvas, Math.round(q.x) - patch.ex, Math.round(q.y) - patch.ey, patch.ex * 2, patch.ey * 2);
      // Stakes and string mark the corners until the digging is under way.
      const end = job.go + .5; if (!small && T < end) { const at = (u, v) => ({ x: Math.round(q.x + (u - v) * HW), y: Math.round(q.y + (u + v) * HH) }), cs = [at(-hu, -hv), at(hu, -hv), at(hu, hv), at(-hu, hv)]; cs.forEach((a, i) => { const on = .1 + i * .15; if (T < on) return; const b = cs[(i + 1) % 4]; if (T > on + .15) { const n = Math.max(1, Math.abs(b.x - a.x)); c.fillStyle = '#fff6d8'; for (let j = 0; j <= n; j += 2) c.fillRect(Math.round(a.x + (b.x - a.x) * j / n), Math.round(a.y + (b.y - a.y) * j / n) - 5, 1, 1) } c.fillStyle = '#e8d6ad'; c.fillRect(a.x, a.y - 7, 1, 8); c.fillStyle = byHand ? '#fbf3d8' : '#ff7a1f'; c.fillRect(a.x, a.y - 8, 1, 2); c.fillRect(a.x + 1, a.y - 7 + Math.floor(R * 5 + i) % 2, 3, 2) }) }
    }

    // ---------- The building itself ----------
    const b = Art.bounds(kind, variant), low = b[1] - b[3];
    // The finished picture through a rough-edged window: rising from the ground, or following the crew across.
    function opening(c, k, mode, jag) {
      const foot = low, high = low + top + 6, x0 = -b[2], w = b[0]; c.beginPath();
      for (let i = 0; i < w; i += 3) { const n = Math.floor(hash(i, 5, 7) * jag); if (mode === 'up') { const h = Math.max(0, k * (high + jag) - n); c.rect(x0 + i, foot - h, 3, h) } else { const dx = x0 + i, front = -hu - .5 + k * (2 * hu + 1), y = (2 * front - dx / HW) * HH - n; c.rect(x0 + i, -high, 3, Math.max(0, y + high)) } } c.clip();
    }
    // Pictures are kept until they change, since a build can stand for days.
    const kept = {};
    function picture(id, stamp, paint) {
      const r = view.close ? 2 : 1, tag = r + ':' + stamp, had = kept[id]; if (had?.tag === tag) return had.canvas;
      const canvas = had?.canvas || document.createElement('canvas'); canvas.width = b[0] * r; canvas.height = b[1] * r; const x = canvas.getContext('2d', { willReadFrequently: id === 'bones' }); x.imageSmoothingEnabled = false; x.scale(r, r); x.translate(b[2], b[3]); paint(x, r); kept[id] = { tag, canvas }; return canvas;
    }
    const place = (c, q, img) => { const x = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(img, Math.round(q.x - b[2] * scale), Math.round(q.y - b[3] * scale), b[0] * scale, b[1] * scale); c.imageSmoothingEnabled = x };
    // Nobody is sitting at the bar yet, so the picture is painted without its customers.
    const finished = x => { Art.vacant(!adding); try { Art.draw(x, kind, 0, 0, 1, variant, 0) } finally { Art.vacant(false) } };
    // The bare frame: posts, beams and rafters cut to the building's own outline, so it's always the right shape.
    const skeleton = () => picture('bones', 0, (x, r) => {
      finished(x); const W = b[0] * r, H = b[1] * r, d = x.getImageData(0, 0, W, H), px = d.data, solid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) solid[i] = px[i * 4 + 3] > 200 ? 1 : 0;
      const metal = ['grandstand', 'simulator'].includes(kind), tone = metal ? [[198, 208, 204], [138, 152, 148], [96, 108, 105]] : [[226, 182, 118], [196, 146, 86], [140, 98, 56]], gap = small ? 5 : 8;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const at = j * W + i, o = at * 4, dx = i / r - b[2], dy = j / r - b[3], up = -dy - Math.abs(dx) * .5 + (small ? 6 : (hu + hv) * HH * .72); if (!solid[at] || up < 0) { px[o + 3] = 0; continue }
        const edge = [[2 * r, 0], [-2 * r, 0], [0, -2 * r]].some(([a, e]) => { const X = i + a, Y = j + e; return X < 0 || X >= W || Y < 0 || !solid[Y * W + X] }), post = ((dx % gap) + gap) % gap, beam = ((up % (gap * 1.6)) + gap * 1.6) % (gap * 1.6);
        const t = edge ? (up % 2 < 1 ? 1 : 0) : beam < 1.5 ? (beam < .75 ? 1 : 0) : post < 1.5 ? (post < .75 ? 0 : 1) : Math.abs(dx) < 1 ? 2 : -1; if (t < 0) { px[o + 3] = 0; continue } px[o] = tone[t][0]; px[o + 1] = tone[t][1]; px[o + 2] = tone[t][2]; px[o + 3] = 255;
      }
      x.putImageData(d, 0, 0);
    });
    // Scaffolding on the two sides facing us. Levels are the planks people stand on.
    const levels = Array.from({ length: clamp(Math.round((top - 14) / 17), 1, 3) }, (_, i) => 13 + i * 16), SU = hu + .02, SV = hv + .02;
    function scaffold(c, q, k, side) {
      const at = (t, z) => side ? { x: q.x + (SU - t) * HW, y: q.y + (SU + t) * HH - z } : { x: q.x + (t - SV) * HW, y: q.y + (t + SV) * HH - z }, half = side ? hv : hu, high = (levels.at(-1) + 11) * k, n = Math.max(2, Math.round(half * 2 / 1.5));
      const bar = (a, e, w, h, f) => { const m = Math.max(1, Math.ceil(Math.max(Math.abs(e.x - a.x), Math.abs(e.y - a.y)))); c.fillStyle = f; for (let i = 0; i <= m; i++) c.fillRect(Math.round(a.x + (e.x - a.x) * i / m), Math.round(a.y + (e.y - a.y) * i / m), w, h) };
      const post = i => -half + 2 * half * i / n;
      for (let i = 0; i < n; i++) for (const z of levels) if (high > z - 3 && (i + levels.indexOf(z)) % 2 === 0) bar(at(post(i), z - 13), at(post(i + 1), Math.min(z, high)), 1, 1, '#93a19c');
      for (const z of levels) if (high > z) { bar(at(-half - .1, z), at(half + .1, z), 1, 2, '#d3a264'); bar(at(-half - .1, z - 2), at(half + .1, z - 2), 1, 1, '#8a6238'); if (high > z + 8) bar(at(-half, z + 8), at(half, z + 8), 1, 1, '#aab6b1') }
      for (let i = 0; i <= n; i++) { const a = at(post(i), 0), h = Math.round(high); c.fillStyle = '#6f7d79'; c.fillRect(Math.round(a.x), Math.round(a.y) - h, 2, h + 1); c.fillStyle = '#c3cec9'; c.fillRect(Math.round(a.x), Math.round(a.y) - h, 1, h) }
    }

    // ---------- People and machines ----------
    // Everyone has two or three places of their own and moves between them every so often. Worked out again after a camera
    // turn, because which side is water changes with it.
    const F = hv + .42, E = hu + .42;
    function staff() {
      crew = []; plans = []; cars = {};
      const hire = (o, ...posts) => { posts = posts.filter(p => firm(p[0], p[1])).filter((p, i, l) => !i || open(l[0], p, false)); if (posts.length > (o.haul ? 1 : 0)) crew.push({ id: crew.length, v: (crew.length * 3 + 1) % 7, start: .3 + crew.length * .35, posts, ...o }) };
      if (small) {
        hire({ role: 'solo', v: Math.floor(hash(prop.x, prop.y, 5) * 7), start: 0, long: 6 }, [.1, .92, IN_V], [.92, .1, IN_U], [-.45, .95, IN_V + .4]);
        if (!crew.length) hire({ role: 'solo', start: 0 }, [-.1, -.92, -IN_V], [-.92, 0, 0]);
        if (!crew.length) hire({ role: 'solo', start: 0 }, [0, .4, IN_V]); // nowhere dry around it
        return;
      }
      hire({ role: 'happy' }, [-hu * .55, F, IN_V], [-hu * .2, F, IN_V], [-hu * .8, F + .1, IN_V]);
      hire({ role: 'grumpy' }, [E + .05, -hv * .35, IN_U], [E, -hv * .05, IN_U], [E, -hv * .7, IN_U]);
      hire({}, [hu * .35, F, IN_V], [hu * .6, F, IN_V]);
      hire({}, [E, hv * .5, IN_U], [E, hv * .85, IN_U]);
      hire({}, [-hu * .3, -F, -IN_V], [hu * .2, -F, -IN_V]);
      if (hu > 2) { hire({}, [hu * .88, F, IN_V], [hu * .75, F + .15, IN_V]); hire({}, [-E, hv * .2, 0], [-E, -hv * .4, 0]) }
      if (!crew.some(w => w.role === 'grumpy') && crew[1]) crew[1].role = 'grumpy'; if (!crew.some(w => w.role === 'happy') && crew[0]) crew[0].role = 'happy';
      // Someone who only ever carries planks past, and two or three up on the scaffold.
      if (job.frame || job.bare) hire({ haul: true, long: 6 }, [-hu - 1.3, F + .7, 0], [hu + .3, F + .7, 0]);
      if (job.scaffold) for (const [n, z] of levels.entries()) crew.push({ id: 20 + n, v: (n * 2 + 3) % 7, start: 0, up: z, long: 11, posts: n % 2 ? [[SU, -hv * .5, IN_U], [SU, hv * .4, IN_U]] : [[-hu * .55, SV, IN_V], [hu * .3, SV, IN_V]] });
      // The foreman walks the front with a clipboard and points at things.
      const fu = hu + .85, fv = hv + .7; hire({ role: 'boss', boss: true, v: 4, start: .1, long: 7 }, [fu, fv, -2.4], [hu * .1, fv + .4, IN_V], [fu, hv * .1, IN_U], [-hu * .6, fv + .3, IN_V]);
      if (job.bare) return;
      // Machines come in from whichever side is dry. The Irish Links does without them.
      const D = 3.4, gates = [[0, hv + D], [hu + D, 0], [-hu - D, 0], [0, -hv - D]], gate = p => { const g = gates.map(g => [g[0] || p[0], g[1] || p[1]]).find(e => open(e, p)); return g || null };
      const smoothing = job.flat, rows = hv > 2 ? [-1.15, 1.15] : [0];
      if (byHand) { for (const [n, v0] of [[0, F + .5], [1, F + .95]]) { const a = [-hu - .4, v0], z = [hu + .4, v0]; if (open(a, z)) plans.push({ id: 'barrow' + n, kind: 'barrow', from: 0, to: job.show[0], shuttle: [a, z], every: 9 + n * 2, v: 2 + n * 3 }) } return }
      if (type === 'slab' || type === 'course') {
        rows.forEach((v, n) => { plans.push({ id: 'dozer' + n, kind: 'dozer', from: job.dirt * .4, to: type === 'course' ? 5 : job.flat[0], shuttle: [[-hu + .35, v], [hu - .5, v]], every: 11 + n * 2, off: n * 4, back: true });
          plans.push({ id: 'roller' + n, kind: 'roller', from: smoothing[0], to: smoothing[1] + .1, shuttle: [[-hu + .3, v], [hu - .3, v]], every: 13 + n * 2, off: n * 5 }) });
        if (type === 'course') plans.push({ id: 'seeder', kind: 'seeder', from: job.show[0], to: job.show[1], front: true, every: 9 });
      }
      if (type !== 'slab') {
        const course = type === 'course', at = type === 'pool' ? (firm(-hu - .5, 0, true) ? [-hu - .5, 0] : [hu + .5, 0]) : course ? [hu * .5, 0] : [hu * .2, -hv * .1], bed = type === 'pool' ? [at[0], at[1] + 1.5] : course ? [hu * .5 - .3, 1.7] : [hu + 1.15, -hv * .1];
        const from = course ? 5 : job.dirt * .6, to = course ? 8.4 : type === 'pool' ? 7.2 : 5.4; plans.push({ id: 'digger', kind: 'digger', from, to, at, aim: type === 'pool' ? Math.atan2(-at[1], -at[0]) : -2.4, bed: Math.atan2(bed[1] - at[1], bed[0] - at[0]), tip: bed });
        const g = firm(...bed, true) && gate(bed); if (g) plans.push({ id: 'truck', kind: 'truck', from, to, run: [g, bed], every: 20 });
      }
    }
    // Trees and shrubs that were in the way tip over as the clearing starts.
    let trees = []; if (fresh && prior && !job.bare) { const now = new Set(A.props(s).map(p => p.kind + p.x + ',' + p.y)); trees = prior.objects.filter(p => !now.has(p.kind + p.x + ',' + p.y) && !A.amenities[p.kind] && p.kind !== 'worksite' && Math.hypot(p.x - prop.x, p.y - prop.y) < hu + hv + 1).map((p, n) => ({ ...p, at: .5 + hash(p.x, p.y, 3) * .5, dir: n % 2 ? 1 : -1 })) }

    function where(w, doing) {
      const P = w.posts, long = (w.long || 9) + w.id % 5 * 1.3, x = R + w.id * 2.7, n = Math.floor(x / long), f = x - n * long, z = P[n % P.length], a = R < w.start + 2 && w.id < 20 && n === Math.floor((w.start + w.id * 2.7) / long) ? z : P[(n + P.length - 1) % P.length];
      const far = Math.hypot(z[0] - a[0], z[1] - a[1]), need = far / (w.haul ? .75 : .85); if (doneAt === null && far > .05 && f < need) { const k = f / need; return { u: a[0] + (z[0] - a[0]) * k, v: a[1] + (z[1] - a[1]) * k, act: w.haul && n % 2 ? 'carry' : 'walk', h: Math.atan2(z[1] - a[1], z[0] - a[0]) } }
      const r = hash(w.id, n, 41); let act = doneAt !== null ? (w.boss ? 'point' : 'cheer') : w.boss ? (r < .4 ? 'point' : 'check') : w.haul ? 'stand' : w.up ? (r < .6 ? 'hammer' : 'paint') : w.role === 'grumpy' && r < .45 ? 'lean' : ACTS[doing][Math.floor(hash(w.id, n, 42) * 4)];
      return { u: z[0], v: z[1], act, h: z[2] };
    }
    const wave = (t, every) => { const k = ((t / every) % 1 + 1) % 1, out = k < .5, f = out ? k * 2 : 2 - k * 2; return { f: smooth(clamp((f - .04) / .92, 0, 1)), out, moving: f > .04 && f < .96 } }, along = ([a, z], f) => [a[0] + (z[0] - a[0]) * f, a[1] + (z[1] - a[1]) * f];

    function items(list, depth) {
      if (!seen) return; const q = K.ground(prop.x, prop.y), base = depth(prop.x, prop.y), add = (u, v, paint, lift = 0) => { const p = world(u, v); list.push({ x: p.x, y: p.y, kind: 'site', depth: base + u + v + lift, paint: c => paint(c, q.x + (u - v) * HW, q.y + (u + v) * HH) }) };
      for (const t of trees) { const k = (T - t.at) / .3; if (k >= 1.5) continue; list.push({ x: t.x, y: t.y, kind: 'site', depth: depth(t.x, t.y), paint: (c, p) => {
        if (k <= 0) { Art.draw(c, t.kind, p.x, p.y, t.scale || 1, t.variant || 0, 0); return } if (k < 1) { c.save(); c.translate(Math.round(p.x), Math.round(p.y)); c.rotate(t.dir * 1.45 * k * k); Art.draw(c, t.kind, 0, 0, t.scale || 1, t.variant || 0, 0); c.restore() }
        if (k > .6) for (let n = 0; n < 8; n++) { const a = n * .7, r = (k - .5) * (8 + n % 3 * 4); c.globalAlpha = clamp(1.5 - k, 0, 1); c.fillStyle = n % 3 ? '#6f9a48' : '#8a6040'; c.fillRect(Math.round(p.x + t.dir * 10 + Math.cos(a) * r), Math.round(p.y - 2 - Math.abs(Math.sin(a)) * r * .6), 2, 2) } c.globalAlpha = 1 } }) }
      const doing = stage()[2];
      if (job.over && doneAt === null) {
        const [s0, s1] = job.show, step = Math.round(clamp((T - s0) / (s1 - s0), 0, 1) * 120) / 120;
        if (T > s0) { const img = picture('rise', step, x => { if (step < 1) opening(x, step, 'up', 5); finished(x) }); add(0, 0, c => place(c, q, img), .3) }
        if (job.scaffold && T > job.scaffold[0] && T < job.scaffold[3]) { const [a, z, d, e] = job.scaffold, k = Math.min(clamp((T - a) / (z - a), 0, 1), 1 - clamp((T - d) / (e - d), 0, 1)); add(0, SV, c => scaffold(c, q, k, 0), .32); add(SU, 0, c => scaffold(c, q, k, 1), .32) }
      }
      if (!job.bare && doneAt === null) {
        const [s0, s1, mode] = job.show, shown = clamp((T - s0) / (s1 - s0), 0, 1), step = Math.round(shown * 120) / 120;
        if (job.frame && T > job.frame[0] && shown < 1) { const k = Math.round(clamp((T - job.frame[0]) / (job.frame[1] - job.frame[0]), 0, 1) * 60) / 60, bones = skeleton(), img = k >= 1 ? bones : picture('frame', k, x => { opening(x, k, 'up', 9); x.drawImage(bones, -b[2], -b[3], b[0], b[1]) }); add(0, 0, c => place(c, q, img)) }
        if (T > s0) { const img = picture('rise', step, x => { if (step < 1) opening(x, step, mode, 5); finished(x) }); add(0, 0, c => place(c, q, img), .001) }
        if (job.scaffold && T > job.scaffold[0] && T < job.scaffold[3]) { const [a, z, d, e] = job.scaffold, k = Math.min(clamp((T - a) / (z - a), 0, 1), 1 - clamp((T - d) / (e - d), 0, 1)); add(0, SV, c => scaffold(c, q, k, 0), -.1); add(SU, 0, c => scaffold(c, q, k, 1), -.1) }
        // A stack of planks and a heap of soil, both used up as the job goes on.
        const lumber = small ? [-.75, 1.1] : [-hu - .75, hv * .4], left = job.frame ? 1 - clamp((T - job.frame[0]) / (s1 - job.frame[0]), 0, 1) : 0;
        if (left > 0 && T > (small ? .5 : 2.4) && firm(...lumber)) add(...lumber, (c, x, y) => { const n = Math.ceil(left * (small ? 3 : 5)); for (let i = 0; i < n; i++) for (let j = 0; j < 12; j++) { c.fillStyle = i % 2 ? '#d9a867' : '#cc9a58'; c.fillRect(Math.round(x - 6 + j), Math.round(y - 2 - i * 2 + (j - 6) * .5), 1, 1); c.fillStyle = i % 2 ? '#a87a42' : '#9a6d39'; c.fillRect(Math.round(x - 6 + j), Math.round(y - 1 - i * 2 + (j - 6) * .5), 1, 1) } });
        const heapAt = small ? [.8, .75] : [-hu - .7, -hv * .5], heap = Math.min(clamp((T - job.dirt) / (small ? 1 : 3), 0, 1), 1 - clamp((T - s0 - (s1 - s0) * .5) / 3, 0, 1));
        if (heap > .06 && firm(...heapAt)) { const n = Math.ceil(heap * 6), r = n / 6 * (small ? .42 : .85); add(...heapAt, (c, x, y) => art.stamp(c, art.sprite('fheap' + n + small, SIZE, 0, m => { m.shadow(8 * r, 3.6 * r); m.jacket([0, 0, 0], [7.4 * r, 6 * r], 0, [0, 0, 4 * r], [4.2 * r, 3.2 * r], 0, '8a6040'); m.jacket([0, 0, 4 * r], [4.2 * r, 3.2 * r], 0, [.4, 0, 6.6 * r], [1.1 * r, .9 * r], 0, '97694a') }), x, y)) }
      }
      const fade = (id, want, rate = 2) => cars[id] = clamp((cars[id] || 0) + (want ? 1 : -1) * Math.max(dt, still_ ? 1 : 0) * rate, 0, 1);
      for (const v of plans) {
        const alpha = fade(v.id, !s.night && doneAt === null && T >= v.from && T < v.to, 1.5); if (!alpha) continue;
        const spin = Math.floor(R * 14) % 6 / 6; let p, h, img, moving = false, over = false;
        if (v.kind === 'digger') {
          p = v.at; const cyc = R / 3 % 1; let dz = v.bed - v.aim; dz = Math.atan2(Math.sin(dz), Math.cos(dz));
          const sw = cyc < .3 ? 0 : cyc < .52 ? smooth((cyc - .3) / .22) : cyc < .7 ? 1 : 1 - smooth((cyc - .7) / .25), reach = cyc < .12 ? 1 - smooth(cyc / .12) : cyc < .24 ? 0 : cyc < .42 ? smooth((cyc - .24) / .18) : 1, yaw = Math.round(dz * sw * 8) / 8, rr = Math.round(reach * 4) / 4, load = cyc > .2 && cyc < .6;
          img = art.sprite('dig' + rr + '/' + yaw.toFixed(2) + load, BIG, v.aim, (m, k) => S.digger(m, k, k, rr, yaw, load));
          if (cyc > .56 && cyc < .74) { const f = (cyc - .56) / .18; add(...v.tip, (c, x, y) => { c.globalAlpha = alpha; for (let n = 0; n < 8; n++) { c.fillStyle = n % 2 ? '#97694a' : '#75502f'; c.fillRect(Math.round(x - 3 + n % 4 * 2), Math.round(y - 20 + (f * 1.4 + n * .13) % 1 * 9), 2, 2) } c.globalAlpha = 1 }, .6) }
        } else if (v.kind === 'truck') {
          // In, loaded, out with it, and back for the next one.
          const k = R / v.every % 1, into = clamp(k / .12, 0, 1), away_ = clamp((k - .72) / .12, 0, 1), f = into - away_, load = Math.min(3, Math.max(0, Math.floor((k - .15) / .17))) / 3; if (k > .86) continue;
          p = along(v.run, k < .5 ? smooth(into) : 1 - away_ * away_); h = Math.atan2(v.run[1][1] - v.run[0][1], v.run[1][0] - v.run[0][0]) + (k < .5 ? 0 : Math.PI); moving = f > 0 && f < 1; if (k >= .12 && k <= .72) h -= Math.PI; if (k < .5) h = Math.atan2(v.run[0][1] - v.run[1][1], v.run[0][0] - v.run[1][0]);
          img = art.sprite('truck' + (moving ? spin : 0) + load.toFixed(1), SIZE, h, (m, c) => S.truck(m, c, moving ? spin / 2 : 0, load)); over = clamp(Math.min(k / .04, (.86 - k) / .04), 0, 1);
        } else {
          let line = v.shuttle; if (v.front) { const x = clamp(-hu + (T - v.from) / (v.to - v.from) * 2 * hu + .7, -hu + .4, hu + .5); line = [[x, -hv + .3], [x, hv - .3]] }
          const w = wave(R + (v.off || 0), v.every); p = along(line, w.f); moving = w.moving; h = Math.atan2(line[1][1] - line[0][1], line[1][0] - line[0][0]) + (w.out || v.back ? 0 : Math.PI); const fr = moving ? spin : 0;
          if (v.kind === 'barrow') { const ph = Math.floor(R * 1.5 % 1 * 12) / 12, wear = S.OLD[v.v % 4]; img = art.sprite('oldbarrow' + ph.toFixed(2) + v.v + w.out + moving, SIZE, h, (m, k) => S.hand(m, k, 'barrow', ph, v.v + (w.out ? 100 : 0), moving ? 1 : 0, wear), wear) }
          else if (v.kind === 'dozer') img = art.sprite('dozer' + fr + w.out, SIZE, h, m => S.dozer(m, fr / 7, w.out));
          else img = art.sprite(v.kind + fr, SIZE, h, (m, k) => (v.kind === 'roller' ? S.roller : S.seeder)(m, k, v.kind === 'roller' ? fr / 3 : fr / 2));
          if (v.kind === 'seeder' && moving) add(p[0] - .7, p[1], (c, x, y) => { for (let n = 0; n < 30; n++) { const k = (R * 1.9 + n * .137) % 1, sp = (hash(n, 3, 9) - .5) * 2; c.fillStyle = n % 4 === 0 ? '#dff0b0' : n % 2 ? '#6fae52' : '#8ec565'; c.fillRect(Math.round(x - 13 * k - sp * k * 16), Math.round(y - 15 * (1 - k * k) - 5 * Math.sin(k * 3.1) - 6 * k + sp * k * 8), 2, k > .7 ? 1 : 2) } }, .4);
        }
        const bob = moving ? Math.floor(R * 11) % 2 * .5 : 0, see = over === false ? alpha : alpha * over; add(...p, (c, x, y) => { c.globalAlpha = see; art.stamp(c, img, x, y - bob); c.globalAlpha = 1 }, .1);
        if (moving && !['seeder', 'barrow'].includes(v.kind)) for (let n = 0; n < 4; n++) { const k = (R * 1.5 + n / 4) % 1, w = 2 + Math.round(k * 3), i = Math.floor(R * 1.5 + n / 4); add(p[0] + (hash(n, i, 4) - .5) * .9, p[1] + (hash(n, i, 5) - .5) * .9, (c, x, y) => { c.globalAlpha = (1 - k) * .5 * see; c.fillStyle = '#c4a27c'; c.fillRect(Math.round(x - w / 2), Math.round(y - 2 - k * 7), w, w - 1); c.globalAlpha = 1 }, -.2) }
      }
      const gone = doneAt !== null && R - doneAt > CHEER - .6;
      for (const w of crew) {
        const on = !gone && !s.night && (doneAt !== null ? !w.up && !w.haul : (R >= w.start || !fresh) && !(w.up && !(T > job.scaffold[1] && T < job.scaffold[2])) && !(w.haul && !['frame', 'walls'].includes(doing))), alpha = !fresh && R < .1 ? (cars['w' + w.id] = on ? 1 : 0) : fade('w' + w.id, on, 3); w.at = null; if (!alpha) continue;
        const o = where(w, doing), act = o.act, t = act === 'stand' || act === 'lean' ? 0 : R * (SPEED[act] || 1) + w.v * .29, n = FRAMES[act] || 1, f = Math.floor(t % 1 * n) / n, wear = byHand ? w.boss ? S.MASTER : S.OLD[w.v % 4] : w.boss ? S.BOSS : S.SUIT, hop = act === 'cheer' ? Math.round(Math.abs(Math.sin(t * Math.PI)) * 3) : 0, lift = w.up || 0;
        const img = art.sprite((byHand ? 'fold' : 'fman') + act + f.toFixed(2) + w.v + (w.boss ? 'b' : ''), SIZE, o.h, (m, k) => MINE.includes(act) ? builder(m, k, act, f, w.v, wear) : act === 'rake' ? S.hand(m, k, 'rake', f, w.v, 0, wear) : S.worker(m, k, act, f, w.v, wear), wear);
        w.at = [q.x + (o.u - o.v) * HW, q.y + (o.u + o.v) * HH - lift];
        add(o.u, o.v, (c, x, y) => {
          c.globalAlpha = alpha; art.stamp(c, img, x, y - lift - hop);
          if (act === 'dig' && f > .66 && f < .96) { const k = (f - .66) / .3; for (let j = 0; j < 4; j++) { c.fillStyle = j % 2 ? '#97694a' : '#75502f'; c.fillRect(Math.round(x + 9 * k + j * 2 - 3), Math.round(y - 9 * (1 - k) - 7 * Math.sin(k * 3.1) - j % 2), 2, 1) } }
          if (act === 'hammer' && f > .65 && f < .85) { const tx = Math.cos(o.h) - Math.sin(o.h), ty = Math.cos(o.h) + Math.sin(o.h), X = Math.round(x + tx * 5), Y = Math.round(y - lift - 11 + ty * 2); c.fillStyle = '#fff3b0'; c.fillRect(X - 2, Y, 5, 1); c.fillRect(X, Y - 2, 1, 5) }
          if (act === 'saw') for (let j = 0; j < 4; j++) { const k = (R * 2 + j * .25) % 1; c.fillStyle = '#ecd09a'; c.fillRect(Math.round(x + (Math.cos(o.h) - Math.sin(o.h)) * 5 + j - 2), Math.round(y - 5 + k * 6), 1, 1) }
          c.globalAlpha = 1;
        }, w.up ? .05 : .02);
      }
      // A burst of confetti on opening day.
      const pop = doneAt === null ? -1 : R - doneAt - .2; if (pop > 0 && pop < 1.3) add(0, 0, c => { for (let n = 0; n < (small ? 14 : 34); n++) { const a = n * 2.399, g = 1 - (1 - pop / 1.3) ** 2, r = (small ? 16 : 24 + hu * 10) * (.4 + hash(n, 2, 5) * .6); c.globalAlpha = clamp((1.3 - pop) * 3, 0, 1); c.fillStyle = ['#ffd45c', '#ff7a1f', '#fff6d8', '#8ec565', '#6fb6c8'][n % 5]; c.fillRect(Math.round(q.x + Math.cos(a) * r * g), Math.round(q.y - top * scale * .7 + Math.sin(a) * r * g * .6 + g * g * 14), 2, 2) } c.globalAlpha = 1 }, hu + hv + 1);
    }

    // ---------- Chatter ----------
    // A few lines while they settle in, then one now and again for as long as the job lasts.
    const own = adding ? AGAIN[prop.to - 1] : LOCAL[kind] || [], first = hash(seed, s.day, 4) > .5; let said = null;
    function quote() {
      if (!seen || still_ || s.night) return null; let who, text;
      if (doneAt !== null) { if (R - doneAt < .7 || R - doneAt > CHEER - .8) return null; who = crew.find(w => w.role === 'boss' && w.at) || crew.find(w => w.at); if (said?.k !== 'done') said = { k: 'done', text: next('done', DONE, seed, s.day) }; text = said.text }
      else {
        const n = R < 24 ? Math.floor((R - 2.5) / 7) : 3 + Math.floor((R - 24) / 26), f = R < 24 ? (R - 2.5) - n * 7 : (R - 24) - (n - 3) * 26 - (n > 3 ? 0 : 6); if (n < 0 || f < 0 || f > 3.8) return null;
        if (said?.k !== n) { const role = small ? 'solo' : [first ? 'happy' : 'grumpy', first ? 'grumpy' : 'happy', 'boss'][n % 3];
          said = { k: n, role, text: small ? next(kind, own, seed, s.day) : n === 0 ? own[first ? 0 : 1] : n === 4 ? own[first ? 1 : 0] : role === 'boss' ? next('boss', FOREMAN, seed, s.day) : role === 'happy' ? next('happy', HAPPY, seed, s.day) : next('grumpy', GRUMPY, seed, s.day) } }
        who = crew.find(w => w.role === said.role && w.at) || crew.find(w => w.at); text = said.text;
      }
      return who && text ? { p: { x: who.at[0], y: who.at[1] }, text } : null;
    }
    // A small board under the site with how long is left.
    function board(c, cam) {
      if (!seen || doneAt !== null || cam.scale < .55) return; const q = K.ground(prop.x, prop.y), text = G.buildLeft(prop).short, wide = Math.max(44, text.length * 6.4 + 14), x = Math.round(q.x * cam.scale + cam.tx - wide / 2), y = Math.round((q.y + (hu + hv) * HH + (small ? 5 : 9)) * cam.scale + cam.ty), k = G.buildProgress(prop);
      c.save(); c.fillStyle = 'rgba(31,52,38,.25)'; c.fillRect(x + 2, y + 2, wide, 21); c.fillStyle = '#1f3d2a'; c.fillRect(x, y, wide, 21); c.fillStyle = '#3f6b45'; c.fillRect(x, y, wide, 1); c.fillRect(x, y, 1, 21); c.fillStyle = '#fff1cb'; c.font = '14px Tiny, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x + wide / 2, y + 8.5); c.fillStyle = '#10261a'; c.fillRect(x + 4, y + 15, wide - 8, 3); c.fillStyle = '#f5a12c'; c.fillRect(x + 4, y + 15, Math.round((wide - 8) * k), 3); c.restore();
    }
    return { prop, kind, small, ground, items, quote, board, get crew() { return crew }, get plans() { return plans }, get time() { return T }, set time(v) { forced = v; if (v !== null) { T = v; painted = -1 } }, set clock(v) { R = v }, get clock() { return R }, total: job.total, stage: () => stage()[1],
      finish() { if (doneAt === null) { doneAt = R; T = job.total } }, get done() { return doneAt !== null }, get over() { return doneAt !== null && R - doneAt > CHEER } };
  }
  window.FairFacilitySite = { create, builder };
})();
