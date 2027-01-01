(window.FairBuild||={})['eggs.js']='sig195';
// Scenery easter eggs. In Move around mode, tapping a novelty item or a tree does something small
// and silly. Discoveries are listed as Club curiosities on the noticeboard. Effects are drawn over
// the course in the view's world space (one unit is one sprite pixel at camera scale 1).
(() => {
  const TREES = ['oak', 'pine', 'birch', 'hawthorn', 'cypress', 'palm'];
  const KINDS = ['piggy', 'gumball', 'duckling', 'saucer', 'windmill', 'flamingo', 'waterfall', 'beacon', 'cactus', 'rock', ...TREES];
  const FINDS = [
    ['coin', 'Piggy bank payday'], ['oink', 'Piggy is tapped out'], ['gumball', 'A gumball'], ['gumSet', 'All eight gumball colors'], ['golden', 'The golden gumball'],
    ['squeak', 'Squeaky duck'], ['parade', 'Duckling parade'], ['beam', 'Tractor beam'], ['alien', 'A friendly visitor'], ['liftoff', 'Saucer liftoff'],
    ['spin', 'Windmill whirl'], ['miniGolf', 'Through the windmill'], ['fountain', 'Flamingo splash'], ['fish', 'Leaping fish'], ['rainbow', 'Waterfall rainbow'],
    ['lamp', 'Lighthouse sweep'], ['gull', 'A gull on the lighthouse'], ['lostBall', 'A lost ball in a tree'], ['squirrel', 'Oak squirrel'], ['bloom', 'Cactus bloom'], ['critter', 'Something under the rocks']
  ];
  const GUM = ['#d9534a', '#e8b93f', '#3e7a3a', '#2f5a86', '#8e5aa8', '#e07a2a', '#f4efdc', '#e88cb4'];
  const SAUCER_LINES = ['Did anyone else see that?', 'I am not putting that on my scorecard.', 'Was that the saucer? It moved.', 'Nobody tell the marshal.'];
  let G, view, notify, A = window.FairWorld;
  const fx = [], taps = {}, hidden = new Set(), lasting = { rev: -1, list: [] };
  const now = () => performance.now();
  const rnd = Math.random;
  const st = () => (G.s.eggs ||= { found: {}, day: {}, gum: {}, lostBalls: 0, blooms: {}, gulls: {} });
  const key = p => A.key(p.x, p.y);
  function find(id) {
    const e = st(); if (e.found[id]) return;
    e.found[id] = G.s.day; G.save(); G.goalsNow?.();
    const name = FINDS.find(f => f[0] === id)?.[1] || id, n = Object.keys(e.found).length;
    notify('★ Curiosity found: ' + name + ' (' + n + ' of ' + FINDS.length + ')');
  }
  const topOf = o => o.kind && window.FairArt?.top ? window.FairArt.top(o.kind, o.variant || 0) * (o.scale || 1) : 24;
  function add(kind, p, dur, data = {}) { fx.push({ kind, x: p.x, y: p.y, t0: now(), dur, h0: topOf(p), ...data }) }
  function tone(freqs, type = 'sine') {
    if (!G.s.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; const ctx = tone.ctx ||= new AC(); ctx.resume?.();
      freqs.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .06; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + .15) });
    } catch { }
  }
  // Recorded sounds for scenery (assets/sounds, volume beside each): once when it goes in, and every time it's tapped.
  // They're fetched when the game's sound is on and decoded at the first click. Until one is ready the old beep plays.
  const VOICES = { coin: .45, gumball: .75, duck: .35, saucer: .38, foghorn: .16, leaves: .8, windmill: .28, flamingo: .38, waterfall: .37 };
  const VOICE = { piggy: 'coin', gumball: 'gumball', duckling: 'duck', saucer: 'saucer', beacon: 'foghorn', windmill: 'windmill', flamingo: 'flamingo', waterfall: 'waterfall' };
  // Buildings play theirs when they're tapped, in place of the click. Each is fetched once the club has that building.
  const HOUSE = { clubhouse: 'clubhouse', kiosk: 'snackhut', restroom: 'restroom', bar: 'turnbar', drivingRange: 'drivingrange', ballroom: 'ballroom', spa: 'spa', pool: 'pool', courts: 'tennis', helipad: 'helicopter' };
  Object.assign(VOICES, { clubhouse: .58, snackhut: .57, restroom: .59, turnbar: .75, drivingrange: .71, ballroom: .35, spa: .18, pool: .75, tennis: .75, helicopter: .6 });
  // The televised open's crowd, fetched once there's one to hear.
  const CROWD = { clap: .9, cheer: .33 }; Object.assign(VOICES, CROWD);
  const houses = new Set([...Object.values(HOUSE), ...Object.keys(CROWD)]), asking = new Set();
  for (const k of [...TREES, 'bush', 'creosote', 'gorse', 'marram', 'reeds']) VOICE[k] = 'leaves';
  const clips = {}, playing = {}; let asked = false, planted = 0;
  function loadVoices() {
    if (asked || !G?.s.sound) return; asked = true;
    for (const id of Object.keys(VOICES)) if (!houses.has(id)) fetchClip(id);
    houseClips();
  }
  function houseClips() {
    for (const kind of new Set(['clubhouse', ...Object.values(G.s.props).map(p => p?.kind)])) if (HOUSE[kind]) fetchClip(HOUSE[kind]);
  }
  function fetchClip(id) {
    if (asking.has(id)) return; asking.add(id);
    fetch('assets/sounds/' + id + '.mp3?v=' + (window.FairBuild?.['eggs.js'] || '')).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { clips[id] = { raw: b } }).catch(() => asking.delete(id));
  }
  function context() { const AC = window.AudioContext || window.webkitAudioContext; const ctx = tone.ctx ||= new AC(); ctx.resume?.(); return ctx }
  function decode(id) { const c = clips[id]; return c.ready ||= new Promise((yes, no) => context().decodeAudioData(c.raw, yes, no)).then(b => { c.raw = null; return c.buffer = b }) }
  // Only one of each plays at a time, so quick taps start it over instead of piling up.
  function start(id) {
    const ctx = context(), was = playing[id], t = ctx.currentTime;
    if (was) try { was.gain.gain.setValueAtTime(VOICES[id], t); was.gain.gain.linearRampToValueAtTime(.0001, t + .03); was.source.stop(t + .04) } catch { }
    const source = ctx.createBufferSource(), gain = ctx.createGain(); source.buffer = clips[id].buffer; gain.gain.value = VOICES[id]; source.connect(gain); gain.connect(ctx.destination); source.start(t); playing[id] = { source, gain };
  }
  function voice(kind, freqs, type) {
    if (!G.s.sound) return; const id = VOICE[kind]; loadVoices();
    if (!id || !clips[id]) { if (freqs) tone(freqs, type); return }
    try { if (clips[id].buffer) start(id); else { const from = now(); decode(id).then(() => { if (now() - from < 500) start(id) }).catch(() => { }) } } catch { }
  }
  // True when the building's own sound plays; false means the caller should click as usual (no clip, or it isn't here yet).
  const crowd = id => { if (G?.s.sound) for (const k in CROWD) fetchClip(k); return !!id && building('', id) };
  function building(kind, id = HOUSE[kind]) {
    if (!id || !G?.s.sound) return false; loadVoices(); fetchClip(id); const c = clips[id]; if (!c) return false;
    try { if (c.buffer) start(id); else { const from = now(); decode(id).then(() => { if (now() - from < 500) start(id) }).catch(() => { }) } } catch { return false }
    return true;
  }
  // A new item makes its own sound in place of the building beep. Dragging out a row of plants rustles now and then.
  function placed(kind) {
    if (!VOICE[kind] || !G?.s.sound || !clips[VOICE[kind]]) return false;
    if (now() - planted > 450) { planted = now(); voice(kind) }
    return true;
  }
  const burst = (p, n) => { const t = taps[key(p)] ||= []; const ms = now(); t.push(ms); while (t.length && ms - t[0] > 1600) t.shift(); return t.length >= n ? (t.length = 0, true) : false };
  function nearestGolfer(p, range = 8) {
    let best = null, bd = range;
    for (const g of G.s.guests || []) { if (g.hole == null || !g.x && g.x !== 0) continue; const d = A.distance(g, p); if (d < bd) { bd = d; best = g } }
    return best;
  }
  function nearestWater(p) {
    let best = null;
    for (let r = 1; r <= 10 && !best; r++) for (let a = 0; a < 24; a++) { const x = Math.floor(p.x + Math.cos(a / 24 * 6.283) * r) + .5, y = Math.floor(p.y + Math.sin(a / 24 * 6.283) * r) + .5; if (A.valid(x, y) && A.material(G.s, x, y) === 'water') { best = { x, y }; break } }
    return best || { x: p.x - 4, y: p.y + 2 };
  }
  // What each item does when tapped.
  const ACT = {
    piggy(p) {
      const e = st(), d = e.day.piggy?.day === G.s.day ? e.day.piggy : (e.day.piggy = { day: G.s.day, taps: 0, paid: false });
      d.taps++; voice('piggy', [988, 1318]);
      if (d.taps > 6) { add('text', p, 1600, { text: 'Oink!' }); find('oink'); return 'Piggy is tapped out for today.' }
      if (d.paid) { add('wobble', p, 500); return }
      d.paid = true; const jackpot = rnd() < .06, amount = jackpot ? 25 : 1 + Math.floor(rnd() * 5);
      add('coin', p, 1300, { amount, jackpot }); if (jackpot) tone([988, 1318, 1568, 2093]); G.eggEarn(amount, 'The giant piggy bank coughed up $' + amount + '.'); find('coin');
    },
    gumball(p) {
      const e = st(), golden = rnd() < .05, c = golden ? 'gold' : Math.floor(rnd() * GUM.length);
      add('gum', p, 1400, { color: golden ? '#f5d06b' : GUM[c], golden }); voice('gumball', [660, 880]); find('gumball');
      if (golden) {
        find('golden'); const g = nearestGolfer(p, 14);
        if (g) { const t = G.s.day * 1440 + G.s.minutes; g.chatMoment = { text: 'A golden gumball! Today is my day.', icon: 'heart', delay: t, until: t + 10, topic: 'egg' }; add('heart', g, 2400) }
      } else { e.gum[c] = true; if (Object.keys(e.gum).length >= GUM.length) find('gumSet') }
    },
    duckling(p) {
      add('bob', p, 600); voice('duckling', [1200, 900], 'triangle'); find('squeak');
      if (burst(p, 3)) { add('parade', p, 9000, { from: nearestWater(p) }); find('parade') }
    },
    saucer(p) {
      add('beam', p, 1800); voice('saucer', [300, 420, 560], 'sawtooth'); find('beam');
      if (rnd() < .18) { add('alien', p, 2200); find('alien') }
      if (burst(p, 5)) {
        for (let tries = 0; tries < 30; tries++) {
          const a = rnd() * 6.283, r = 3 + rnd() * 4, to = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
          if (G.moveProp(p, to)) {
            const dest = { x: Math.floor(to.x) + .5, y: Math.floor(to.y) + .5 }; hidden.add(key(dest));
            add('flight', p, 2600, { to: dest, done: () => hidden.delete(key(dest)) }); find('liftoff');
            const g = nearestGolfer(p, 12); if (g) { const t = G.s.day * 1440 + G.s.minutes; g.chatMoment = { text: SAUCER_LINES[Math.floor(rnd() * SAUCER_LINES.length)], icon: 'flag', delay: t, until: t + 10, topic: 'egg' } }
            return;
          }
        }
      }
    },
    windmill(p) { add('spin', p, 2500); voice('windmill', [500, 560, 620]); find('spin'); if (rnd() < .3) { add('roll', p, 1600); find('miniGolf') } },
    flamingo(p) { add('arc', p, 1800); add('turn', p, 2200); voice('flamingo', [700, 950]); find('fountain') },
    waterfall(p) { add('fish', p, 1300); voice('waterfall', [880, 660]); find('fish'); if (rnd() < .14) { add('rainbow', p, 5000); find('rainbow') } },
    beacon(p) {
      add('sweep', p, 4000); voice('beacon', [392, 523]); find('lamp');
      const e = st(); if (rnd() < .35 && e.gulls[key(p)] !== G.s.day) { e.gulls[key(p)] = G.s.day; find('gull') }
    },
    cactus(p) { const e = st(); if (e.blooms[key(p)] === G.s.day) { add('wobble', p, 400); return } e.blooms[key(p)] = G.s.day; add('petals', p, 1400); tone([784, 988, 1175]); find('bloom'); G.save() },
    rock(p) { add('critter', p, 1800, { lizard: G.s.terrain === 'desert' }); tone([1400, 1700]); find('critter') },
    tree(p) {
      add('shake', p, 700); voice(p.kind, [300]);
      const e = st(), k = key(p);
      if (p.kind === 'oak' && rnd() < .22) { add('squirrel', p, 2200); find('squirrel') }
      if (rnd() < .14 && e.day['ball' + k] !== G.s.day) {
        e.day['ball' + k] = G.s.day; e.lostBalls++; add('drop', p, 1300); tone([1046, 784]); find('lostBall'); G.goalsNow?.();
        const shop = G.club?.book?.outlets?.shop?.owned;
        if (shop) G.eggEarn(2, 'A lost ball shaken out of a tree sold in the pro shop for $2.');
        return 'You found a lost ball' + (shop ? ' and the pro shop sold it for $2.' : '. ' + e.lostBalls + ' found so far.');
      }
    }
  };
  // In Move around mode: did this tap land on a tappable item? Taps are tested against each sprite's drawn box.
  // front is the screen height of a building under the same tap: things standing behind it don't count,
  // and things in front have to be hit on their painted pixels.
  function tap(p, front = -Infinity) {
    if (!G || !view || view.overview) return false;
    const q = view.forScreen(p), k = view.camera().scale, art = window.FairArt;
    let hit = null;
    for (const o of A.props(G.s)) {
      if (!KINDS.includes(o.kind) || Math.abs(o.x - p.x) > 6 || Math.abs(o.y - p.y) > 6 || hidden.has(key(o))) continue;
      const b = art.bounds(o.kind); if (!b) continue;
      const s = view.forScreen(o), sc = (o.scale || 1) * k;
      if (q.x >= s.x - b[2] * sc && q.x <= s.x + (b[0] - b[2]) * sc && q.y >= s.y - b[3] * sc && q.y <= s.y + (b[1] - b[3]) * sc && (front === -Infinity || art.solid(o.kind, (q.x - s.x) / sc, (q.y - s.y) / sc, o.variant)))
        if (!hit || o.x + o.y > hit.x + hit.y) hit = o;
    }
    if (!hit || view.forScreen(hit).y < front) return false;
    const msg = (ACT[hit.kind] || ACT.tree)(hit);
    if (msg) notify(msg);
    return true;
  }
  // How a scenery item should be drawn right now (shaking, spinning, hidden while it flies).
  function adjust(o, worldTime) {
    if (!G) return o;
    if (hidden.has(key(o))) return false;
    const t = now(); let out = null;
    for (const f of fx) {
      if (Math.abs(f.x - o.x) > .01 || Math.abs(f.y - o.y) > .01) continue;
      const u = (t - f.t0) / f.dur; if (u < 0 || u > 1) continue;
      if (f.kind === 'flight') return false;
      out ||= { ...o };
      if (f.kind === 'shake') out.dx = Math.round(Math.sin(u * 40) * 2 * (1 - u));
      if (f.kind === 'wobble' || f.kind === 'bob') out.dy = -Math.round(Math.abs(Math.sin(u * Math.PI * 2)) * 2);
      if (f.kind === 'spin') out.anim = Math.floor(worldTime / 30 + u * 40);
      if (f.kind === 'turn') out.mirror = true;
    }
    return out || o;
  }
  // Effects and lasting touches, drawn over the course.
  function render(c, ground, worldTime) {
    if (!G) return;
    const t = now(), s = G.s, e = s.eggs, px = (x, y, col, w = 1, h = w) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h) };
    // Lasting: bloomed cacti, gulls on lighthouses, and lighthouse lamps lit on early mornings.
    const morning = s.minutes >= 480 && s.minutes < 540;
    // Only cacti and lighthouses have lasting touches; their list is rebuilt when the course changes.
    if (lasting.rev !== G.revision) { lasting.rev = G.revision; lasting.list = A.props(s).filter(o => o.kind === 'cactus' || o.kind === 'beacon') }
    if (e || morning) for (const o of lasting.list) {
      if (o.kind === 'cactus' && e?.blooms?.[key(o)] === s.day) { const p = ground(o.x, o.y), h = topOf(o); px(p.x - 1, p.y - h - 2, '#e88cb4', 3, 2); px(p.x, p.y - h - 3, '#f7c6dc'); px(p.x - 4, p.y - h * .6, '#f5d06b', 2, 2); px(p.x + 3, p.y - h * .7, '#e88cb4', 2, 2) }
      if (o.kind === 'beacon') {
        const p = ground(o.x, o.y), h = topOf(o);
        if (e?.gulls?.[key(o)] === s.day) { window.FairAnimals.draw(c, p.x, p.y - h + 1, { animal: 'gull', pose: 'perch', moving: false, phase: worldTime / 125, heading: -.5 }) }
        if (morning) { c.save(); c.globalAlpha = .28; c.fillStyle = '#fff3c4'; const a = worldTime / 900; const ly = p.y - h * .85; c.beginPath(); c.moveTo(p.x, ly); c.lineTo(p.x + Math.cos(a) * 46, ly + Math.sin(a) * 14 - 5); c.lineTo(p.x + Math.cos(a) * 46, ly + Math.sin(a) * 14 + 5); c.closePath(); c.fill(); c.restore() }
      }
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i], u = (t - f.t0) / f.dur;
      if (u > 1) { f.done?.(); fx.splice(i, 1); continue }
      const p = ground(f.x, f.y);
      if (f.kind === 'coin') { const y = p.y - f.h0 - 4 - Math.sin(u * Math.PI) * 18; c.globalAlpha = Math.min(1, (1 - u) * 3); px(p.x - 3, y, '#a8761c', 6, 6); px(p.x - 2, y + 1, '#e8b93f', 4, 4); px(p.x - 1, y + 1, '#fbe39a', 1, 3); c.fillStyle = f.jackpot ? '#f1d48a' : '#ffffff'; c.font = 'bold 8px monospace'; c.textAlign = 'center'; c.fillText('+$' + f.amount, p.x, y - 4); c.globalAlpha = 1 }
      if (f.kind === 'text') { c.globalAlpha = 1 - u; c.fillStyle = '#fff1cb'; c.fillRect(p.x - 13, p.y - f.h0 - 14 - u * 6, 26, 10); c.fillStyle = '#1d2a20'; c.font = 'bold 7px monospace'; c.textAlign = 'center'; c.fillText(f.text, p.x, p.y - f.h0 - 6 - u * 6); c.globalAlpha = 1 }
      if (f.kind === 'gum') { const x = p.x + 4 + u * 12, y = p.y - 6 - Math.abs(Math.sin(u * Math.PI * 3)) * 6 * (1 - u); px(x - 2, y - 2, f.color, 4, 4); px(x - 1, y - 2, '#ffffff'); if (f.golden) for (let k = 0; k < 4; k++) px(x + Math.cos(t / 90 + k * 1.6) * 6, y + Math.sin(t / 90 + k * 1.6) * 4, '#fff3c4') }
      if (f.kind === 'heart') { const y = p.y - f.h0 - 4 - u * 10; c.globalAlpha = 1 - u; px(p.x - 2, y, '#d9534a', 2, 2); px(p.x + 1, y, '#d9534a', 2, 2); px(p.x - 2, y + 2, '#d9534a', 5, 1); px(p.x - 1, y + 3, '#d9534a', 3, 1); px(p.x, y + 4, '#d9534a'); c.globalAlpha = 1 }
      if (f.kind === 'parade') {
        const from = ground(f.from.x, f.from.y), walk = Math.min(1, u / .55), back = u > .7 ? (u - .7) / .3 : 0, k = walk - back;
        const way = back ? -1 : 1, h = window.FairAnimals.toward((p.x - 10 - from.x) * way || 1, (p.y + 3 - from.y) * way);
        for (let d = 0; d < 4; d++) { const kk = Math.max(0, Math.min(1, k - d * .06)), x = from.x + (p.x - 10 - from.x) * kk + d * 6, y = from.y + (p.y + 3 - from.y) * kk + d * 3, going = u < .6 || back > 0; window.FairAnimals.draw(c, x, y, { animal: 'duck', kin: 2, pose: 'waddle', heading: h, moving: going, cycle: t / 420 + d * .3, look: going ? 0 : Math.sin(t / 300 + d) * .8, flick: 0 }) }
      }
      if (f.kind === 'beam') { c.save(); c.globalAlpha = .35 * Math.sin(u * Math.PI); c.fillStyle = '#c6f7a8'; c.beginPath(); c.moveTo(p.x - 4, p.y - f.h0 * .45); c.lineTo(p.x + 4, p.y - f.h0 * .45); c.lineTo(p.x + 12, p.y + 4); c.lineTo(p.x - 12, p.y + 4); c.closePath(); c.fill(); c.restore(); for (let k = 0; k < 5; k++) px(p.x - 8 + ((k * 7 + t / 40) % 16), p.y + 2 - ((t / 20 + k * 9) % 16), '#e9ffd8') }
      if (f.kind === 'alien') { const up = Math.min(1, u * 4) * (u > .8 ? (1 - u) * 5 : 1), y = p.y - f.h0 - 2 - up * 5, wave = Math.floor(t / 150) % 2; px(p.x - 2, y, '#7cd36b', 5, 4); px(p.x - 1, y + 1, '#1d2a20'); px(p.x + 1, y + 1, '#1d2a20'); px(p.x + 4 + wave, y - 2, '#7cd36b', 1, 3) }
      if (f.kind === 'flight') {
        const to = ground(f.to.x, f.to.y), x = p.x + (to.x - p.x) * u, y = p.y + (to.y - p.y) * u - Math.sin(u * Math.PI) * 40;
        window.FairArt.draw(c, 'saucer', x, y, 1, 0, Math.floor(t / 80)); if (u < .2) { c.globalAlpha = .3; px(p.x - 8, p.y, '#c6f7a8', 16, 2); c.globalAlpha = 1 }
      }
      if (f.kind === 'roll') { const x = p.x - 18 + u * 36, y = p.y + 4 - u * 2; px(x - 1, y - 1, '#22331f', 3, 3); px(x, y - 1, '#ffffff', 2, 2) }
      if (f.kind === 'arc') for (let k = 0; k < 10; k++) { const v = (u * 1.2 - k * .05); if (v < 0 || v > 1) continue; px(p.x + 6 + v * 14, p.y - f.h0 * .8 - Math.sin(v * Math.PI) * 22, '#bfe6f2', 2, 2) }
      if (f.kind === 'fish') { const x = p.x - 6 + u * 12, y = p.y - 6 - Math.sin(u * Math.PI) * 18; window.FairAnimals.draw(c, x, y + 6, { animal: 'fish', heading: -Math.PI / 4, pitch: Math.cos(u * Math.PI) * 1.1, cycle: t / 260, flick: 0, look: 0 }); if (u > .85) for (let k = 0; k < 4; k++) px(p.x + 6 + k * 2 - 3, p.y - 3 - (u - .85) * 30 * (k % 2 + 1), '#bfe6f2') }
      if (f.kind === 'rainbow') { c.save(); c.globalAlpha = .45 * Math.sin(Math.min(1, u * 1.4) * Math.PI); ['#d9534a', '#e8b93f', '#86c46a', '#6fb6c8', '#8e5aa8'].forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.arc(p.x, p.y - 4, 20 - k * 1.5, Math.PI * 1.05, Math.PI * 1.95); c.stroke() }); c.restore() }
      if (f.kind === 'sweep') { c.save(); c.globalAlpha = .4 * Math.sin(u * Math.PI); c.fillStyle = '#fff3c4'; const a = u * Math.PI * 4; c.beginPath(); const ly = p.y - f.h0 * .85; c.moveTo(p.x, ly); c.lineTo(p.x + Math.cos(a) * 60, ly + Math.sin(a) * 18 - 6); c.lineTo(p.x + Math.cos(a) * 60, ly + Math.sin(a) * 18 + 6); c.closePath(); c.fill(); c.restore() }
      if (f.kind === 'petals') for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, r = u * 10; c.globalAlpha = 1 - u; px(p.x + Math.cos(a) * r, p.y - f.h0 + Math.sin(a) * r * .6, k % 2 ? '#e88cb4' : '#f7c6dc', 2, 2); c.globalAlpha = 1 }
      if (f.kind === 'critter') { const run = Math.max(0, (u - .25) / .75), x = p.x + 4 + run * 22, y = p.y + 2 + run * 6, peek = u < .25; const hop = peek ? 0 : Math.abs(Math.sin(run * Math.PI * 4)); window.FairAnimals.draw(c, x, y, f.lizard ? { animal: 'lizard', heading: -.25, moving: !peek, cycle: t / 260, flick: 0 } : { animal: 'frog', heading: -.25, moving: false, air: hop, flick: 0, look: 0 }) }
      if (f.kind === 'squirrel') { const run = u < .25 ? 0 : Math.min(1, (u - .25) / .5), down = run >= 1; window.FairAnimals.draw(c, p.x + 3 + run * 4, p.y - f.h0 * .6 * (1 - run) + (down ? 2 : 0), { animal: 'squirrel', pose: down ? '' : 'climb', heading: down ? .2 : -.1, moving: run > 0 && !down, cycle: t / 240, flick: Math.floor(t / 180) % 2 * 2 - 1, look: 0 }) }
      if (f.kind === 'drop') { const y = p.y - f.h0 * .7 + Math.min(1, u / .5) * f.h0 * .7 - (u > .5 ? Math.abs(Math.sin((u - .5) * Math.PI * 3)) * 5 * (1 - u) : 0); px(p.x + 3, y - 1, '#22331f', 4, 4); px(p.x + 4, y, '#ffffff', 2, 2) }
    }
  }
  function curiosities() {
    const e = st();
    return { found: FINDS.filter(f => e.found[f[0]]).length, total: FINDS.length, lostBalls: e.lostBalls || 0,
      list: FINDS.map(([id, name]) => ({ id, name: e.found[id] ? name : '???', found: !!e.found[id] })) };
  }
  window.FairEggs = {
    building, crowd,
    init(opts) {
      ({ G, view, notify } = opts); A = window.FairWorld; setTimeout(loadVoices, 1500);
      // Browsers only allow sound after a click, so that's when the clips get decoded.
      document.addEventListener('pointerdown', () => { if (G.s.sound) { loadVoices(); houseClips(); for (const id in clips) if (clips[id].raw) decode(id).catch(() => { }) } }, true);
    },
    placed, tap, adjust, render, curiosities, active: () => fx.length > 0, FINDS: FINDS.map(f => f[0])
  };
})();
