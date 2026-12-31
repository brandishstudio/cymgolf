(window.FairBuild||={})['film.js']='sig9004';
/* The film club: camera and direction tools for making short movies. Only on the preview/film-club branch, never on main.
   Everything the panel does can also be called from the console as Film.*, listed by Film.help(). */
(() => {
  'use strict';
  const start = () => {
    const G = window.FairGame, view = window.__view, A = window.FairWorld; if (!G || !view || !view.width) return setTimeout(start, 150);
    const s = G.s, el = document.querySelector('#course-canvas'), wait = ms => new Promise(r => setTimeout(r, ms));
    const FRAMES = { full: null, '16:9': [16, 9, 1920, 1080], '9:16': [9, 16, 1080, 1920], '1:1': [1, 1, 1080, 1080], '4:5': [4, 5, 1080, 1350] };
    const TIMES = { morning: 510, noon: 720, afternoon: 900, evening: 1060, night: 'night' };
    const ACTS = { geese: 'geese', boars: 'boars', prank: 'prank', lightning: 'lightning', flood: 'flood', turf: 'turf', sinkhole: 'sinkhole' }, types = Object.keys(window.FairDisasters.types);
    const st = { frame: 'full', clean: false, held: null, moving: null, follow: null, line: null };
    // ---------- Money never runs out and nothing interrupts a shot ----------
    const keep = () => {
      if (s.cash < 9e6) s.cash = 9999999; if (s.away) s.away.seen = Date.now();
      s.celebrations = []; if (G.controversyPending()) s.controversy.pending = null; if (s.controversy) s.controversy.next = 1e9; if (G.visits?.book && !G.visits.book.visit) G.visits.book.next = 1e9;
      { const b = G.disasters.book; if (b.active && !b.active.film) { b.active = null; G.touch() } } if (s.weekly) s.weekly.next = 1e9;
      if (st.held === 'night') { if (s.night) s.night.left = Math.max(s.night.left, 34) } else if (st.held != null) { if (s.night) G.sunrise(); if (s.minutes > st.held + 45 || s.minutes < st.held - 5) { s.minutes = st.held; s.lastBookedTee = null; s.lastBookedSecond = null } }
      for (const d of document.querySelectorAll('#away-alert[open],#disaster-alert[open],#milestone-alert[open],#moment-card[open],#controversy-alert[open]')) d.close();
    };
    // The course as it was when the page opened. Whenever it has emptied out in daylight, those golfers come back.
    const crowd = s.guests.length > 20 ? JSON.stringify(s.guests) : null, first = { day: s.day, minutes: s.minutes };
    const refill = () => { if (!crowd || s.night || s.guests.filter(g => !g.star).length >= 25) return; const shift = (s.day - first.day) * 1440 + s.minutes - first.minutes, stars = s.guests.filter(g => g.star); s.guests = [...stars, ...JSON.parse(crowd).filter(g => !g.star)]; for (const g of s.guests) { delete g.chatMoment; for (const k of ['teeWaitingSince', 'marshalPaceUntil']) if (g[k] != null) g[k] += shift } s.lastBookedTee = null; s.lastBookedSecond = null };
    setInterval(() => { keep(); refill() }, 250); keep();
    // ---------- Places ----------
    const NAMES = { bar: 'Turn bar', drivingRange: 'Driving range', ballroom: 'Ballroom', spa: 'Spa', lodge: 'Golf lodge', pool: 'Pool', courts: 'Courts', simulator: 'Simulator', par3: 'Par-3 course', grandstand: 'Grandstand', helipad: 'Helipad', casino: 'Casino', windmill: 'Windmill', saucer: 'Flying saucer', beacon: 'Lighthouse', waterfall: 'Waterfall', flamingo: 'Flamingo fountain', gumball: 'Gumball machine', piggy: 'Piggy bank', duckling: 'Rubber duck' };
    const places = () => {
      const o = { clubhouse: { name: 'Clubhouse', x: A.HOUSE.x - 1, y: A.HOUSE.y - 1, z: 3 } };
      for (const p of Object.values(s.props)) if (p && NAMES[p.kind]) { const up = A.amenities[p.kind] ? 1.5 : .6; o[p.kind] = { name: NAMES[p.kind], x: p.x - up, y: p.y - up, z: A.amenities[p.kind] ? 3.4 : 4.5 } }
      for (const h of s.holes) { o['green' + h.id] = { name: 'Hole ' + h.id + ' green', x: h.pin.x, y: h.pin.y, z: 4 }; o['tee' + h.id] = { name: 'Hole ' + h.id + ' tee', x: h.tee.x, y: h.tee.y, z: 4 }; o['hole' + h.id] = { name: 'Hole ' + h.id + ', the whole hole', x: (h.tee.x + h.pin.x) / 2, y: (h.tee.y + h.pin.y) / 2, z: 1.6 } }
      const i = s.disasters?.active || G.disasters.book.active; if (i?.center) o.trouble = { name: 'The trouble', x: i.center.x, y: i.center.y, z: 4 };
      o.everything = { name: 'The whole property', x: (A.bounds.minX + A.bounds.maxX) / 2, y: (A.bounds.minY + A.bounds.maxY) / 2, z: 0 }; return o;
    };
    // Zoom is screen pixels per course pixel. 2 and 4 are the sharpest.
    const ground = p => { const c = view.camera(), v = view.forScreen(p); return { x: (v.x - c.tx) / c.scale, y: (v.y - c.ty) / c.scale } };
    const least = () => view.minimumZoom() * view.baseScale();
    const aim = (g, z) => { view.zoom = z / view.baseScale(); const k = view.camera().scale; view.pan = { x: (313 - g.x) * k, y: (184 - g.y) * k } };
    const now = () => { const c = view.camera(); return { g: { x: (view.width / 2 - c.tx) / c.scale, y: ((view.height + 10) / 2 - c.ty) / c.scale }, z: c.scale } };
    const spot = p => { if (typeof p === 'string') { const q = places()[p]; if (!q) throw Error('No place called ' + p + '. Try ' + Object.keys(places()).filter(k => !/\d/.test(k)).join(', ') + ', hole1 to hole36, tee1, green1.'); return q } return p };
    const stage = () => { if (view.overview) view.setOverview(false); view.flight = null };
    const F = window.Film = {
      places: () => Object.fromEntries(Object.entries(places()).map(([k, v]) => [k, v.name])),
      go(place, zoom) { stage(); F.stop(); const p = spot(place), z = zoom || p.z || 2; aim(ground(p), Math.max(z, least())); view.draw(performance.now()); return F.where() },
      where() { const n = now(); return { zoom: +n.z.toFixed(2), frame: st.frame, day: s.day, clock: G.formatTime?.() || s.minutes, night: !!s.night, size: [el.width, el.height] } },
      // Ease the camera from one place to another. Resolves when it gets there.
      move({ from, to, seconds = 6, zoomFrom, zoomTo, ease = true } = {}) {
        stage(); F.stop(); const a = from ? spot(from) : null, b = spot(to || from), n = now(), g0 = a ? ground(a) : n.g, z0 = Math.max(least(), zoomFrom || (a ? a.z : n.z) || 2), g1 = ground(b), z1 = Math.max(least(), zoomTo || b.z || z0), t0 = performance.now(); aim(g0, z0);
        return new Promise(done => { const me = st.moving = { done }; const step = t => { if (st.moving !== me) return; let k = Math.min(1, (t - t0) / (seconds * 1000)); const e = ease ? k * k * (3 - 2 * k) : k; aim({ x: g0.x + (g1.x - g0.x) * e, y: g0.y + (g1.y - g0.y) * e }, z0 * Math.pow(z1 / z0, e)); view.draw(t); if (k < 1) requestAnimationFrame(step); else { st.moving = null; done(true) } }; requestAnimationFrame(step) });
      },
      follow(who = 'golfer', zoom = 4) {
        stage(); F.stop(); const pick = who === 'helicopter' ? null : who === 'star' ? s.guests.find(g => g.star) : (l => l[Math.floor(Math.random() * l.length)])(s.guests.filter(g => ['walk', 'shot'].includes(g.phase) || g.phase === 'ready' && g.swings === 0 && !g.arriving)); if (!pick) return 'Nobody to follow yet.';
        st.follow = pick.id; const run = () => { if (st.follow !== pick.id) return; const g = s.guests.find(x => x.id === pick.id); if (!g) { st.follow = null; return } const p = window.FairMotion.guestAt(g, s, G.phaseProgress, view.worldTime) || g, t = ground(p), n = now(); aim({ x: n.g.x + (t.x - n.g.x) * .12, y: n.g.y + (t.y - 12 - n.g.y) * .12 }, zoom); requestAnimationFrame(run) }; const t = ground(pick); aim(t, zoom); run(); return 'Following ' + (pick.name || 'a golfer') + '.';
      },
      stop() { const m = st.moving; st.moving = null; st.follow = null; m?.done(false) },
      time(t) { const v = TIMES[t] ?? t; if (v === 'night') { st.held = 'night'; if (!s.night) { s.minutes = 1079; G.tick(2) } if (s.night) s.night.left = 40 } else { st.held = +v; if (s.night) G.sunrise(); s.minutes = +v; refill() } G.save(); return F.where() },
      freeTime() { st.held = null }, pause(on = true) { s.paused = on }, speed(n) { s.speed = n; s.paused = false },
      frame(f) { if (!(f in FRAMES)) return Object.keys(FRAMES); st.frame = f; fit(); return f },
      clean(on = !st.clean) { st.clean = on; document.body.classList.toggle('film-clean', on); fit(); return on },
      say(text, where) { const n = now(), mid = { x: n.g.x, y: n.g.y }, g = s.guests.find(x => x.id === st.follow) || s.guests.filter(x => !/Practice$/.test(x.phase)).map(x => [Math.hypot(ground(x).x - mid.x, ground(x).y - mid.y), x]).filter(([, x]) => { const p = view.forScreen(x); return p.x > 60 && p.x < view.width - 60 && p.y > 90 && p.y < view.height - 30 }).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!g) return 'No golfer in view. Try Follow a golfer first, or a green.'; const at = s.day * 1440 + s.minutes; g.chatMoment = { text: String(text), icon: 'heart', delay: at, until: at + 14, topic: 'film' }; view.quote = { id: g.id, text: String(text), start: performance.now() }; view.quoteNext = 0; st.line = [g.id, String(text), performance.now() + 7000]; return (g.name || 'A golfer') + ': ' + text },
      trouble(type) { const book = G.disasters.book; book.active = null; if (type && type !== 'none') { const i = G.disasters.previewIncident(type); if (!i) return 'No room for that one.'; delete i.preview; i.day = s.day; i.minute = s.minutes; i.announced = true; i.deferred = true; i.film = true; book.active = i } G.touch(); view.draw(performance.now()); return type && type !== 'none' ? F.go('trouble') : 'All clear.' },
      star(id = 'magnus', verdict) { const e = G.visits.force(id, verdict); return e || id + ' is landing. Follow the helipad, then Film.follow("star").' },
      still(name) { window.__filmFine = true; view.draw(performance.now()); window.__filmFine = false; const f = FRAMES[st.frame], c = document.createElement('canvas'); c.width = f ? f[2] : el.width; c.height = f ? f[3] : el.height; view.draw(performance.now()); const x = c.getContext('2d'); x.imageSmoothingEnabled = c.width % el.width !== 0; x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height); if (name === false) return c.toDataURL('image/png'); save(c.toDataURL('image/png'), (name || 'cymgolf-still') + '.png'); return [c.width, c.height] },
      // Record the picture, without the menus, for some seconds. Give it a move to film one: Film.record({from:'clubhouse',to:'hole18',seconds:8})
      async record(o = {}) {
        const secs = o.seconds || 6, f = FRAMES[st.frame], c = document.createElement('canvas'); c.width = f ? f[2] : el.width - el.width % 2; c.height = f ? f[3] : el.height - el.height % 2; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
        const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!type) return 'This browser can’t record video. Use Film.still().';
        let on = true; const copy = () => { if (!on) return; x.drawImage(el, 0, 0, c.width, c.height); requestAnimationFrame(copy) }; label('Getting ready'); warm(o); if (o.from) F.go(o.from, o.zoomFrom); await wait(700); copy();
        const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 14e6 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); const over = new Promise(r => rec.onstop = r); rec.start(500); label('● Recording');
        if (o.from || o.to) await F.move({ ...o, seconds: secs }); else await wait(secs * 1000); await wait(250); rec.stop(); await over; on = false; label('Record'); const file = new Blob(parts, { type }), url = URL.createObjectURL(file); F.last = url; save(url, (o.name || 'cymgolf-clip') + (type.includes('mp4') ? '.mp4' : '.webm')); return { size: [c.width, c.height], bytes: file.size, type, url };
      },
      help: () => ['Film.places()', 'Film.go("casino", 4)', 'Film.move({from:"clubhouse", to:"hole18", seconds:8, zoomFrom:3, zoomTo:2})', 'Film.follow("golfer")', 'Film.time("night")  morning, noon, afternoon, evening, night', 'Film.frame("9:16")  16:9, 9:16, 1:1, 4:5, full', 'Film.clean(true)', 'Film.say("We’re not counting that one.")', 'Film.trouble("' + types[0] + '")  ' + types.join(', ') + ', none', 'Film.star("magnus")  dot, magnus, odette', 'Film.pause(true)', 'Film.speed(2)', 'Film.still("name")', 'Film.record({from:"clubhouse", to:"hole18", seconds:8})'].join('\n')
    };
    // Paint the ground along the way first, so nothing sharpens up in the middle of a shot.
    function warm(o) { window.__filmFine = true; try { if (o.from || o.to) { const a = o.from ? spot(o.from) : null, b = spot(o.to || o.from), n = now(), g0 = a ? ground(a) : n.g, g1 = ground(b), z0 = Math.max(least(), o.zoomFrom || a?.z || n.z), z1 = Math.max(least(), o.zoomTo || b.z || z0); for (let i = 0; i <= 12; i++) { const k = i / 12; aim({ x: g0.x + (g1.x - g0.x) * k, y: g0.y + (g1.y - g0.y) * k }, z0 * Math.pow(z1 / z0, k)); view.draw(performance.now()) } } else view.draw(performance.now()) } finally { window.__filmFine = false } }
    // A line given to a golfer stays up for 7 seconds.
    setInterval(() => { if (!st.line) return; const [id, text, until] = st.line; if (performance.now() > until) { st.line = null; const g = s.guests.find(x => x.id === id); if (g?.chatMoment?.topic === 'film') delete g.chatMoment; return } view.quote = { id, text, start: performance.now() - 200 } }, 120);
    const save = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name; document.body.append(a); a.click(); a.remove() };
    // ---------- The frame ----------
    function fit() {
      const f = FRAMES[st.frame], W = innerWidth, H = innerHeight; document.body.classList.toggle('film-framed', !!f); if (!f) { el.style.cssText = ''; view.resize(); return }
      const room = st.clean ? 0 : 0, k = Math.min(W / f[0], (H - room) / f[1]), w = Math.floor(f[0] * k), h = Math.floor(f[1] * k); el.style.cssText = `position:fixed!important;width:${w}px!important;height:${h}px!important;left:${Math.round((W - w) / 2)}px!important;top:${Math.round((H - h) / 2)}px!important`; const n = now(); view.resize(); aim(n.g, n.z);
    }
    addEventListener('resize', () => setTimeout(fit, 60));
    // ---------- The panel ----------
    const opt = (v, t) => `<option value="${v}">${t}</option>`, list = () => Object.entries(places()).map(([k, p]) => opt(k, p.name)).join('');
    const box = document.createElement('aside'); box.id = 'film'; box.setAttribute('aria-label', 'Film tools');
    box.innerHTML = `<header><b>Film tools</b><button data-f="fold" aria-expanded="true">Fold</button></header><div class="film-body">
      <label>Place <select id="film-from">${list()}</select></label><label>Zoom <input id="film-z" type="range" min="0.5" max="8" step="0.5" value="4"><output>4</output></label><button data-f="go">Go there</button>
      <label>Then move to <select id="film-to">${opt('', 'Stay put')}${opt('in', 'Push in slowly')}${opt('out', 'Pull back slowly')}${list()}</select></label><label>Seconds <input id="film-s" type="number" min="2" max="30" value="6"></label>
      <div class="film-row"><button data-f="play">Preview move</button><button data-f="rec" class="film-main">Record</button><button data-f="still">Save a still</button></div>
      <div class="film-row" role="group" aria-label="Frame">${Object.keys(FRAMES).map(k => `<button data-frame="${k}">${k === 'full' ? 'Full' : k}</button>`).join('')}</div>
      <div class="film-row" role="group" aria-label="Time of day">${Object.keys(TIMES).map(k => `<button data-time="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
      <div class="film-row"><button data-f="pause">Pause</button><button data-speed="1">1x</button><button data-speed="2">2x</button><button data-speed="4">4x</button><button data-f="follow">Follow a golfer</button></div>
      <label>Trouble <select id="film-t">${opt('none', 'None')}${types.map(t => opt(t, window.FairDisasters.types[t].name || t)).join('')}</select></label>
      <label>Star lands and plays <select id="film-star">${opt('', 'Nobody')}${['dot', 'magnus', 'odette'].map(k => opt(k, window.FairStars[k].name)).join('')}</select></label>
      <label>Golfer says <input id="film-say" maxlength="90" placeholder="We’re not counting that one."></label><button data-f="say">Say it</button>
      <button data-f="clean" class="film-main">Hide all menus (H)</button><p role="status"></p></div>`;
    document.body.append(box); const q = x => box.querySelector(x), tell = r => { q('[role=status]').textContent = typeof r === 'string' ? r : '' }, label = t => { q('[data-f=rec]').textContent = t };
    const back = document.createElement('button'); back.id = 'film-back'; back.textContent = 'Menus'; back.title = 'Show the menus (H)'; back.onclick = () => F.clean(false); document.body.append(back);
    const shot = () => { const from = q('#film-from').value, to = q('#film-to').value, z = +q('#film-z').value, seconds = +q('#film-s').value || 6; return to === '' ? { from, to: from, zoomFrom: z, zoomTo: z, seconds } : to === 'in' ? { from, to: from, zoomFrom: z, zoomTo: z * 1.6, seconds } : to === 'out' ? { from, to: from, zoomFrom: z, zoomTo: z / 1.8, seconds } : { from, to, zoomFrom: z, zoomTo: to === 'everything' ? least() : z, seconds } };
    q('#film-z').oninput = e => { box.querySelector('output').textContent = e.target.value }; q('#film-from').onchange = () => { const p = places()[q('#film-from').value]; q('#film-z').value = p.z || .5; q('#film-z').oninput({ target: q('#film-z') }); F.go(q('#film-from').value, +q('#film-z').value) };
    q('#film-t').onchange = e => tell(F.trouble(e.target.value)); q('#film-star').onchange = e => { if (e.target.value) { tell(F.star(e.target.value)); F.go('helipad') } };
    box.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const f = b.dataset.f;
      if (b.dataset.frame) F.frame(b.dataset.frame); else if (b.dataset.time) F.time(b.dataset.time); else if (b.dataset.speed) F.speed(+b.dataset.speed);
      else if (f === 'go') F.go(q('#film-from').value, +q('#film-z').value); else if (f === 'play') F.move(shot()); else if (f === 'rec') { const r = await F.record(shot()); tell(typeof r === 'string' ? r : 'Saved a ' + r.size.join(' × ') + ' clip.') } else if (f === 'still') { const r = F.still(); tell('Saved a ' + r.join(' × ') + ' picture.') }
      else if (f === 'pause') { s.paused = !s.paused; b.textContent = s.paused ? 'Play' : 'Pause' } else if (f === 'follow') tell(F.follow()); else if (f === 'say') tell(F.say(q('#film-say').value || 'We’re not counting that one.')); else if (f === 'clean') F.clean(true); else if (f === 'fold') { const on = box.classList.toggle('folded'); b.textContent = on ? 'Open' : 'Fold'; b.setAttribute('aria-expanded', !on) }
    });
    for (const n of ['keydown', 'keyup', 'pointerdown', 'wheel']) box.addEventListener(n, e => e.stopPropagation());
    addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); F.clean() } }, true);
    const p = new URLSearchParams(sessionStorage.getItem('film') || ''); if (p.get('time')) F.time(p.get('time')); if (p.get('frame')) F.frame(p.get('frame')); F.go(p.get('go') || 'clubhouse'); if (p.get('clean')) F.clean(true);
    document.documentElement.dataset.film = 'ready';
  };
  addEventListener('load', () => setTimeout(start, 400));
})();
