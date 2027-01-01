(window.FairBuild||={})['feed-panel.js']='sig198';
/* CymFeed on screen: the page in the clubhouse, the pictures, Snap a moment and the card a player can share.
   Pictures live in this browser's IndexedDB, not in the save, so they never crowd it out. Nothing leaves the game until
   the player taps Share. */
window.FairFeedPanel = (() => {
  'use strict';
  const A = window.FairWorld, esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const W = 800, H = 600; // every picture is 4:3
  let G, view, ui, filter = '', snapping = null, draft = null, shownStamp = '', busy = false;

  /* ---------- Pictures ---------- */
  const mem = new Map(); let base = null;
  const key = id => (window.FairClubs?.key?.() || 'club') + ':' + (G.s.mapSeed || 1) + ':' + id;
  const db = () => base ||= new Promise((ok, no) => { try { const r = indexedDB.open('cymfeed', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'key' }).createIndex('t', 't'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) } catch (e) { no(e) } });
  const run = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const x = d.transaction('pics', mode), r = f(x.objectStore('pics')); x.oncomplete = () => ok(r?.result); x.onerror = () => no(x.error) }) };
  const blobOf = c => new Promise(ok => c.toBlob(b => ok(b), 'image/webp', .88));
  async function keep(id, canvas) {
    const k = key(id); mem.set(k, canvas); if (mem.size > 24) mem.delete(mem.keys().next().value);
    try {
      const blob = await blobOf(canvas); await run('readwrite', s => s.put({ key: k, t: Date.now(), blob }));
      // The oldest go first, across every club in this browser.
      const all = await run('readonly', s => s.index('t').getAllKeys()); const extra = all.slice(0, Math.max(0, all.length - 60)); if (extra.length) await run('readwrite', s => { for (const x of extra) s.delete(x) });
    } catch {}
  }
  async function picture(id) {
    const k = key(id); if (mem.has(k)) return mem.get(k);
    try { const r = await run('readonly', s => s.get(k)); if (!r) return null; const i = await createImageBitmap(r.blob), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); mem.set(k, c); return c } catch { return null }
  }
  const blank = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').imageSmoothingEnabled = false; return c };
  // Posts about a place get their picture from the course itself, the next time the view is free.
  function develop(free, following) {
    // While the view is following somebody, only the pictures that can't wait are taken.
    if (!free || following && !G.feed?.urgent || !G.feed?.waiting || busy) return; const q = G.feed.takeShot(); if (!q) return;
    try {
      const out = blank(), c = out.getContext('2d');
      if (q.signed) {
        // The signed photo, pinned to the clubhouse wall.
        const i = window.FairStarPhoto.image(G, view, q.signed); if (!i) return; c.fillStyle = '#7a5a3a'; c.fillRect(0, 0, W, H); c.fillStyle = '#6c4e31'; for (let x = 0; x < W; x += 80) c.fillRect(x, 0, 4, H); c.fillStyle = '#8a6846'; for (let x = 4; x < W; x += 80) c.fillRect(x, 0, 4, H);
        const k = Math.min(1, (H - 44) / i.height), w = Math.round(i.width * k), h = Math.round(i.height * k), x = (W - w) >> 1, y = (H - h) >> 1; c.fillStyle = '#2b1a0c66'; c.fillRect(x + 10, y + 12, w, h); c.imageSmoothingEnabled = true; c.drawImage(i, x, y, w, h); c.fillStyle = '#f5a12c'; c.fillRect((W >> 1) - 9, y - 7, 18, 18); c.fillStyle = '#ffcf83'; c.fillRect((W >> 1) - 9, y - 7, 8, 8);
      } else if (q.penny) window.FairClubScene.closeup(out, { ...ui.club(), night: true });
      else { const p = view.snapshot(q.at, { scale: q.zoom, width: W, ratio: .75, quick: true }), k = Math.min(p.width / W, p.height / H), w = W * k, h = H * k; c.drawImage(p, (p.width - w) / 2, (p.height - h) / 2, w, h, 0, 0, W, H) }
      keep(q.id, out);
    } catch (e) { console.error(e) }
  }

  /* ---------- Faces ---------- */
  // People are drawn on their own sheet first and cut from the top of the hat down, so tall and short ones both fit.
  function figure(c, w) {
    if (w.s === 'star') window.FairGolfArt.draw(c, 'star', 0, 0, 1, 0, { action: 'walk', amp: 0, carry: false, heading: .785, phase: 0, star: w.star });
    else if (w.s === 'crew' || w.s === 'guard') { const K = window.FairSite.kit, o = w.s === 'crew' ? K.SUIT : { shirt: '2f4566', pants: '27303c', cap: '27395a' }; window.FairGolfArt.stamp(c, window.FairGolfArt.sprite('feed' + w.s, K.SIZE, .785, (m, k) => K.worker(m, k, 'stand', 0, 4, o), o), 0, 0) }
    else window.FairGolfArt.draw(c, 'golfer', 0, 0, 1, w.v || 0, { action: 'walk', amp: 0, carry: false, heading: .785, phase: 0, ...window.FairMotion.lookFor({ id: w.id, regular: w.r }) });
  }
  const heads = new Map();
  function head(w) {
    const k = [w.s, w.star, w.id, w.v, w.r].join(); if (heads.has(k)) return heads.get(k); const out = document.createElement('canvas'), c = out.getContext('2d', { willReadFrequently: true }), H = 420; out.width = 96; out.height = H; c.imageSmoothingEnabled = false; c.save(); c.translate(48, H - 20); c.scale(12, 12); figure(c, w); c.restore();
    const d = c.getImageData(0, 0, 96, H).data; let top = 0; while (top < H - 100 && !d.subarray(top * 384, top * 384 + 384).some((v, i) => i % 4 === 3 && v > 200)) top++; const cut = document.createElement('canvas'); cut.width = cut.height = 96; cut.getContext('2d').drawImage(out, 0, -top + 10); heads.set(k, cut); return cut;
  }
  function face(canvas, w) {
    const N = 96, c = canvas.getContext('2d'); canvas.width = canvas.height = N; c.imageSmoothingEnabled = false; const paint = f => { c.fillStyle = f; c.fillRect(0, 0, N, N) };
    if (w.s === 'gus') { paint('#8fb46a'); window.FairStory.portrait(c, true); return }
    if (w.s === 'penny') { paint('#5b86b0'); c.save(); c.translate(18, 78); c.scale(6, 6); window.FairAnimals.draw(c, 0, 0, { animal: 'retriever', moving: false, heading: -.45, dip: 0, breath: 0, look: .35, flick: 0 }); c.restore(); return }
    if (w.s === 'tv') { paint('#24406a'); c.fillStyle = '#f5a12c'; c.fillRect(0, 62, N, 34); c.save(); c.scale(8, 8); window.FairBroadcast.letters(c, '19', 2.5, 1.5, '#ffffff'); c.restore(); c.save(); c.scale(5, 5); window.FairBroadcast.letters(c, 'LIVE', 2, 13.5, '#2b1500'); c.restore(); return }
    if (w.s === 'club' || w.s === 'owner') { paint('#f3f5f7'); const l = document.createElement('canvas'); l.width = l.height = 64; if (G.s.logo) window.FairLogo.paint(l, G.s); c.drawImage(l, 8, 8, 80, 80); if (w.s === 'owner') { c.fillStyle = '#f5a12c'; c.fillRect(66, 66, 30, 30); c.fillStyle = '#2b1500'; c.fillRect(74, 72, 4, 18); c.fillRect(78, 72, 12, 8) } return }
    const bg = ['#7fae5a', '#6aa0b8', '#c99a4a', '#8d78b5', '#5c9c8a']; paint(bg[(w.id || w.n.length) % bg.length]); c.drawImage(head(w), 0, 0);
  }


  /* ---------- The page ---------- */
  const tagRow = p => [p.tag, p.extra].filter(Boolean).map(t => '<button class="cf-tag" data-feed-tag="' + esc(t) + '">#' + esc(t) + '</button>').join(' ');
  const heart = '<svg viewBox="0 0 9 8" aria-hidden="true" shape-rendering="crispEdges"><path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>';
  const list = () => G.feed.book.posts.filter(p => !filter || p.tag === filter || p.extra === filter);
  const count = n => Math.round(n).toLocaleString('en-US');
  function postHtml(p, fresh) {
    const F = G.feed, c = F.comments(p), n = F.likes(p);
    return '<article class="cf-post' + (p.id > fresh ? ' new' : '') + '" data-post="' + p.id + '"><header><canvas class="cf-face" data-face="' + p.id + '" aria-hidden="true"></canvas><div><b>' + esc(p.who.n) + '</b><small>' + esc(F.when(p)) + '</small></div></header><p class="cf-text' + (p.text.length <= 24 ? ' big huge' : p.text.length < 70 ? ' big' : '') + '">' + (p.quote ? '“' + esc(p.text) + '”' : esc(p.text)) + '</p>' +
      '<div class="cf-pic" data-pic="' + p.id + '" hidden></div><div class="cf-tags">' + tagRow(p) + '</div><div class="cf-acts"><button class="cf-like" data-feed-like="' + p.id + '" aria-pressed="' + !!p.me + '" aria-label="' + (p.me ? 'Unlike' : 'Like') + ', ' + count(n) + ' likes">' + heart + '<span>' + count(n) + '</span></button>' + (F.vipHere(p) ? '<button class="cf-follow" data-feed-follow="' + p.vip + '">Follow ' + esc(window.FairStars[p.vip].name.replace(/^(Captain|Professor) /, '').split(' ')[0]) + '</button>' : '') + '<button data-feed-share="' + p.id + '">Share IRL</button></div>' +
      (c.length ? '<ul class="cf-says">' + c.map(x => '<li><b>' + esc(x.who.n) + '</b> ' + esc(x.x) + '</li>').join('') + '</ul>' : '') + '</article>';
  }
  const stamp = () => [G.feed.book.seq, filter, G.s.day, Math.floor(G.s.minutes / 10), !!G.s.night, G.venues.starHere()].join();
  function html() {
    const F = G.feed, tags = F.tags(); if (filter && !tags.includes(filter)) tags.unshift(filter); const posts = list(), info = window.FairFeed.TAGS[filter]; shownStamp = stamp();
    return '<div class="cf"><div class="cf-top"><div><h3>CymFeed</h3><p>' + esc(info || 'What’s going on at ' + (G.s.name || 'the club') + '. Every post really happened.') + '</p></div><button class="primary yellow" data-feed-snap>Snap a moment</button></div>' +
      '<div class="cf-filter" role="group" aria-label="Filter by hashtag"><button data-feed-tag="" aria-pressed="' + !filter + '">All</button>' + tags.map(t => '<button data-feed-tag="' + esc(t) + '" aria-pressed="' + (filter === t) + '">#' + esc(t) + '</button>').join('') + '</div>' +
      (posts.length ? '<div class="cf-list">' + posts.slice(0, 40).map(p => postHtml(p, html.fresh || 0)).join('') + '</div>' : '<p>Nothing here yet. Posts show up as things happen on the course.</p>') + '</div>';
  }
  function paint(root) {
    for (const c of root.querySelectorAll('canvas[data-face]')) { const p = c.dataset.who ? JSON.parse(c.dataset.who) : G.feed.book.posts.find(p => p.id === +c.dataset.face)?.who; if (p) try { face(c, p) } catch (e) { console.error(e) } }
    for (const d of root.querySelectorAll('[data-pic]')) if (!d.firstChild) picture(+d.dataset.pic).then(i => { if (!i || !d.isConnected || d.firstChild) return; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Picture from the course'); d.append(c); d.hidden = false });
  }
  function open(mount, first) { if (first) { try { window.FairTrack?.feedOpened() } catch {} html.fresh = G.feed.book.seen; G.feed.read(); G.save?.() } mount.innerHTML = html(); paint(mount) }
  // Likes and comments creep up while it's open. The page only rebuilds when there's something new to show.
  function refresh(mount) {
    if (stamp() === shownStamp) return; const focus = document.activeElement?.closest?.('[data-post]')?.dataset.post, act = document.activeElement?.className; G.feed.read(); const pics = new Map([...mount.querySelectorAll('[data-pic]')].map(d => [d.dataset.pic, d.firstChild]));
    const tall = mount.offsetHeight, box = mount.closest('.dialog-body,dialog'), row = mount.querySelector('.cf-filter')?.scrollLeft; mount.innerHTML = html(); for (const d of mount.querySelectorAll('[data-pic]')) { const c = pics.get(d.dataset.pic); if (c) { d.append(c); d.hidden = false } } paint(mount); const r = mount.querySelector('.cf-filter'); if (r) r.scrollLeft = row || 0;
    if (focus && act) mount.querySelector('[data-post="' + focus + '"] .' + act.split(' ')[0])?.focus({ preventScroll: true }); return tall;
  }
  function click(e, mount) {
    const t = e.target.closest('button'); if (!t) return false; const d = t.dataset;
    if ('feedTag' in d) { filter = d.feedTag; ui.sound('click'); mount.innerHTML = html(); paint(mount); mount.closest('dialog')?.scrollTo?.(0, 0); mount.querySelector('.cf-filter [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true }
    if (d.feedLike) { const p = G.feed.like(+d.feedLike), was = +t.querySelector('span').textContent.replace(/\D/g, ''); ui.sound('click'); // Only this tap counts now. Likes from everyone else show at the next refresh.
      const n = count(was + (p.me ? 1 : -1)); t.setAttribute('aria-pressed', !!p.me); t.setAttribute('aria-label', (p.me ? 'Unlike, ' : 'Like, ') + n + ' likes'); t.querySelector('span').textContent = n; return true }
    if (d.feedFollow) { ui.followStar(d.feedFollow); return true }
    if (d.feedShare) { share(+d.feedShare, t); return true }
    if ('feedSnap' in d) { ui.sound('click'); snap(); return true }
    return false;
  }

  /* ---------- Snap a moment: a viewfinder over the course, with golfers holding still ---------- */
  let finder = null;
  function frame() {
    const m = innerWidth <= 700, w = Math.min(innerWidth - 24, m ? 520 : 760, (innerHeight - (m ? 190 : 170)) * 4 / 3), h = w * .75; return { x: (innerWidth - w) / 2, y: Math.max(54, (innerHeight - h - 90) / 2), w, h };
  }
  function place() { if (!finder) return; const f = frame(), e = finder.querySelector('.sn-frame'); Object.assign(e.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' }) }
  function snap(ctx = {}) {
    if (snapping || !G.feed) return; ui.clear(); snapping = ctx; document.body.classList.add('snapping');
    finder = document.createElement('div'); finder.className = 'snapper'; finder.innerHTML = '<div class="sn-frame"><i></i><i></i><i></i><i></i></div><div class="sn-bar"><p>Everyone’s holding still. Drag and zoom to line it up.</p><div><button class="secondary" data-sn="close">Cancel</button><button class="sn-zoom" data-sn="out" aria-label="Zoom out">−</button><button class="primary yellow sn-shoot" data-sn="shoot">Take the picture</button><button class="sn-zoom" data-sn="in" aria-label="Zoom in">+</button></div></div>';
    document.body.append(finder); place(); finder.addEventListener('click', e => { const b = e.target.closest('[data-sn]')?.dataset.sn; if (b === 'close') stop(); else if (b === 'shoot') shoot(); else if (b) document.querySelector(b === 'in' ? '#zoom-in' : '#zoom-out')?.click() });
    if (ctx.at) view.focusOn({ x: ctx.at.x, y: ctx.at.y }, Math.max(view.zoom, 1.7)); finder.querySelector('.sn-shoot').focus({ preventScroll: true });
  }
  function stop() { snapping = null; finder?.remove(); finder = null; document.body.classList.remove('snapping'); ui.done?.() }
  addEventListener('resize', place);
  document.addEventListener('keydown', e => { if (!snapping || draft) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop() } else if (e.key === 'Enter' && !e.target.closest?.('[data-sn]')) { e.preventDefault(); e.stopPropagation(); shoot() } }, true);
  function shoot() {
    const f = frame(), b = view.el.getBoundingClientRect(), k = view.el.width / b.width, out = blank(), c = out.getContext('2d'); view.draw(performance.now());
    c.imageSmoothingEnabled = f.w * k > W; c.imageSmoothingQuality = 'high'; c.drawImage(view.el, (f.x - b.left) * k, (f.y - b.top) * k, f.w * k, f.h * k, 0, 0, W, H);
    // Who and what is in the frame.
    const inside = (p, m = 0) => { const q = p && view.forScreen(p); return !!q && q.x + b.left > f.x - m && q.x + b.left < f.x + f.w + m && q.y + b.top > f.y - m && q.y + b.top < f.y + f.h + m }, s = G.s, mid = p => { const q = view.forScreen(p); return Math.hypot(q.x + b.left - f.x - f.w / 2, q.y + b.top - f.y - f.h / 2) };
    const by = a => a.map(x => [mid(x.p), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), ctx = { ...snapping };
    const people = by(s.night ? [] : s.guests.filter(g => !g.star && inside(g)).map(g => ({ p: g, g }))).map(x => x.g), h = by(s.holes.filter(h => inside(h.pin) || inside(h.tee)).map(h => ({ p: inside(h.pin) ? h.pin : h.tee, h })))[0]?.h;
    const house = by(Object.values(s.props).filter(p => A.amenities[p?.kind] && inside(p)).map(p => ({ p, q: p })))[0], star = G.visits?.golfer?.(), d = s.disasters?.active;
    ctx.hole ||= h; if (house && (!h || mid(house.p) < f.w * .28)) ctx.building = { bar: 'bar', drivingRange: 'range', spa: 'spa', pool: 'pool', courts: 'courts', simulator: 'simulator', ballroom: 'ballroom', lodge: 'lodge', par3: 'par-3 course', grandstand: 'grandstand', helipad: 'helipad', casino: 'casino' }[house.q.kind] || 'clubhouse'; if (star && inside(star)) ctx.star = star.name; if (d?.center && inside(d.center)) ctx.disaster = true; ctx.night = !!s.night;
    const at = ctx.at || (h && (inside(h.pin) ? h.pin : h.tee)) || house?.p || people[0], posters = []; for (const g of [...people, ...(s.night ? [] : s.guests.filter(g => !g.star))]) { if (posters.length < 3 && !posters.some(w => w.n === g.name)) posters.push(G.feed.who(g)) }
    posters.push({ ...G.feed.OWNER }); if (!people.length && !s.guests.length || s.night) posters.unshift({ n: 'Gus', s: 'gus' });
    draft = { out, ctx, at, posters, by: 0, lines: G.feed.captions(ctx), from: 0, pick: 0, own: '' }; ui.sound('snap');
    finder.classList.add('flash'); setTimeout(() => { const back = snapping; stop(); if (draft) draft.back = back; compose() }, 260);
  }

  /* ---------- Writing the post ---------- */
  const three = () => { const L = draft.lines; return [0, 1, 2].map(i => L[(draft.from + i) % L.length]).filter((x, i, a) => a.indexOf(x) === i) };
  function compose() {
    if (!draft) return; const d = draft, max = window.FairFeed.RULES.caption;
    ui.modal('snap', 'Snap a moment', '<div class="cf-compose"><canvas class="cf-shot" width="' + W + '" height="' + H + '" role="img" aria-label="Your picture"></canvas><div><h3>Who’s posting it?</h3><div class="cf-who" role="group" aria-label="Who’s posting it">' + d.posters.map((w, i) => '<button data-snap-by="' + i + '" aria-pressed="' + (i === d.by) + '"><canvas data-face="0" data-who="' + esc(JSON.stringify(w)) + '" aria-hidden="true"></canvas><span' + (w.n.split(' ').some(x => x.length > 7) ? ' class="long"' : '') + '>' + esc(w.n) + '</span></button>').join('') + '</div>' +
      '<h3>Caption</h3><div class="cf-lines" role="group" aria-label="Pick a caption">' + three().map((x, i) => '<button data-snap-line="' + i + '" aria-pressed="' + (!d.own && i === d.pick) + '">' + esc(x) + '</button>').join('') + '</div><button class="secondary cf-more" data-snap-more>Show me others</button>' +
      '<label for="cf-own">Or write your own</label><input id="cf-own" maxlength="' + max + '" autocomplete="off" enterkeyhint="done" value="' + esc(d.own) + '"><p class="cf-tags"><span class="cf-tag">#SnapAMoment</span>' + (d.ctx.ace ? ' <span class="cf-tag">#HoleInOne</span>' : '') + '</p></div></div><div class="actions"><button class="secondary" data-snap-again>Take another</button><button class="primary yellow" data-snap-post>Post to CymFeed</button></div>', root => {
        root.querySelector('.cf-shot').getContext('2d').drawImage(d.out, 0, 0); paint(root); const own = root.querySelector('#cf-own'); own.oninput = () => { d.own = own.value; root.querySelectorAll('[data-snap-line]').forEach((b, i) => b.setAttribute('aria-pressed', !d.own.trim() && i === d.pick)) }; own.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); post() } };
      });
  }
  function post() {
    const d = draft; if (!d) return; const text = d.own.trim() || three()[d.pick]; draft = null; const p = G.feed.snap({ who: d.posters[d.by], text, at: d.at, ace: d.ctx.ace }); keep(p.id, d.out); ui.sound('award'); G.tally('snaps'); try { window.FairTrack?.did('cymfeed_snapped') } catch {} filter = ''; ui.posted(p);
  }
  function composeClick(e) {
    const t = e.target.closest('button'); if (!t || !draft) return; const d = t.dataset;
    if (d.snapBy) { draft.by = +d.snapBy; ui.sound('click'); t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)) }
    else if (d.snapLine) { draft.pick = +d.snapLine; draft.own = ''; ui.sound('click'); t.closest('.cf-compose').querySelector('#cf-own').value = ''; t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)) }
    else if ('snapMore' in d) { draft.from = (draft.from + 3) % draft.lines.length; draft.pick = 0; draft.own = ''; ui.sound('click'); const box = t.closest('.cf-compose'); box.querySelector('.cf-lines').innerHTML = three().map((x, i) => '<button data-snap-line="' + i + '" aria-pressed="' + (i === 0) + '">' + esc(x) + '</button>').join(''); box.querySelector('#cf-own').value = '' }
    else if ('snapAgain' in d) { const back = draft.back || {}; draft = null; ui.close(); snap({ ...back, at: null, ace: back.ace, hole: back.hole }) }
    else if ('snapPost' in d) post();
  }

  /* ---------- Sharing: a 4:5 card, and the phone's own share menu ---------- */
  function wrap(c, text, w) { const out = []; let line = ''; for (const x of text.split(' ')) { const t = line ? line + ' ' + x : x; if (c.measureText(t).width > w && line) { out.push(line); line = x } else line = t } out.push(line); return out }
  async function card(p) {
    const CW = 1080, CH = 1350, out = document.createElement('canvas'), c = out.getContext('2d'); out.width = CW; out.height = CH; c.imageSmoothingEnabled = false; c.textBaseline = 'alphabetic'; try { await Promise.all([document.fonts.load('60px Big'), document.fonts.load('40px Tiny')]) } catch {}
    const pic = await picture(p.id), top = pic ? 810 : 0; c.fillStyle = '#2b4f86'; c.fillRect(0, 0, CW, CH); if (pic) c.drawImage(pic, 0, 0, CW, 810);
    else { c.fillStyle = '#27467a'; for (let y = 0; y < CH; y += 60) for (let x = y / 60 % 2 * 60; x < CW; x += 120) c.fillRect(x, y, 60, 60) }
    c.fillStyle = '#8fb2e2'; c.fillRect(0, top, CW, 6); c.fillStyle = '#142a50'; c.fillRect(0, CH - 126, CW, 126); c.fillStyle = '#8fb2e2'; c.fillRect(0, CH - 126, CW, 4);
    const f = document.createElement('canvas'); face(f, p.who); const fy = top + (pic ? 34 : 150), fs = pic ? 104 : 168; c.fillStyle = '#122446'; c.fillRect(44, fy - 4, fs + 8, fs + 8); c.drawImage(f, 48, fy, fs, fs);
    c.fillStyle = '#ffe88a'; let ns = pic ? 48 : 60; do c.font = ns + 'px Big'; while (c.measureText(p.who.n).width > CW - fs - 130 && (ns -= 2) > 24); c.fillText(p.who.n, fs + 76, fy + fs * .45); c.fillStyle = '#d3e1f7'; c.font = (pic ? 34 : 42) + 'px Tiny'; c.fillText('Day ' + Math.floor(p.t / 1440) + ' at ' + (G.s.name || 'the club'), fs + 76, fy + fs * .88);
    const text = p.quote ? '“' + p.text + '”' : p.text, y0 = fy + fs + (pic ? 24 : 70), y1 = CH - 126 - 74; let size = pic ? 58 : 92, lines; do { c.font = size + 'px Big'; lines = wrap(c, text, CW - 96) } while (lines.length * size * 1.1 > y1 - y0 && (size -= 2) > 26); c.fillStyle = '#fff'; lines.forEach((l, i) => c.fillText(l, 48, y0 + size * .86 + i * size * 1.1));
    c.font = '36px Tiny'; c.fillStyle = '#f5b95c'; c.fillText([p.tag, p.extra].filter(Boolean).map(t => '#' + t).join('  '), 48, CH - 126 - 28);
    if (G.s.logo) { const l = document.createElement('canvas'); l.width = l.height = 64; window.FairLogo.paint(l, G.s); c.fillStyle = '#f3f5f7'; c.fillRect(44, CH - 107, 88, 88); c.drawImage(l, 50, CH - 101, 76, 76) } c.fillStyle = '#fff'; c.font = '42px Big'; c.fillText('CymFeed', 160, CH - 48); c.textAlign = 'right'; c.fillStyle = '#ffe88a'; c.fillText('cymgolf.com', CW - 48, CH - 48); c.textAlign = 'left'; return out;
  }
  const caption = p => (p.quote ? '“' + p.text + '” ' + p.who.n : p.text) + '\n\n' + [p.tag, p.extra].filter(Boolean).map(t => '#' + t).join(' ') + ' #CymGolf\ncymgolf.com';
  // Something like cymfeed-the-mulligan-club-day-18-lou-quinn-47.png. The number at the end is the post's own, so no two match.
  const slug = t => String(t).normalize('NFD').replace(/[\u0300-\u036f'’“”"]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32).replace(/-+$/, '');
  const fileName = p => ['cymfeed', slug(G.s.name || 'club'), 'day-' + Math.floor(p.t / 1440), slug(p.who.n), p.id].filter(Boolean).join('-') + '.png';
  const track = how => { try { window.FairTrack?.did('cymfeed_shared', null, how) } catch {} };
  async function share(id, button) {
    const p = G.feed.book.posts.find(p => p.id === id); if (!p || busy) return; busy = true; button?.setAttribute('aria-busy', 'true'); const name = fileName(p);
    try {
      const c = await card(p), blob = await new Promise(ok => c.toBlob(ok, 'image/png')), file = new File([blob], name, { type: 'image/png' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: caption(p) }); track('phone'); return } catch (e) { if (e.name === 'AbortError') return } }
      track('download'); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      let copied = false; try { await navigator.clipboard.writeText(caption(p)); copied = true } catch {} ui.told('The picture’s saved' + (copied ? ' and the caption’s copied' : '') + '. It’s ready to post anywhere.', button);
    } catch (e) { console.error(e); ui.told('That picture didn’t come out. Try again in a moment.', button) } finally { busy = false; button?.removeAttribute('aria-busy') }
  }
  return Object.freeze({ paintFaces: paint, setup(o) { ({ G, view } = o); ui = o }, open, refresh, click, composeClick, develop, snap, stop, card, picture, get snapping() { return !!snapping }, get writing() { return !!draft }, drop() { draft = null }, all() { filter = '' } });
})();
