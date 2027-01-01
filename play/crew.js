(window.FairBuild||={})['crew.js']='sig172';
/* Grounds-crew interface shell: club plate with Menu, full-bleed course, grounds kit dock.
   Runs before ui.js so the first render already uses the new layout. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const body = document.body;
  body.classList.add('crew');

  // Club plate, upper left, same spot on every screen.
  const plate = document.createElement('div');
  plate.className = 'crew-plate';
  plate.innerHTML = '<div class="cp-crest"><img src="favicon.png?v=2" alt="" width="48" height="48"></div>' +
    '<div class="cp-id"><b id="cp-name">CymGolf</b><span id="cp-sub"></span></div>' +
    '<button class="cp-menu" id="cp-menu" aria-haspopup="true" aria-expanded="false" aria-controls="crew-menu">Menu <i aria-hidden="true">▾</i></button>';
  const logo = $('#club-logo');
  if (logo) plate.querySelector('.cp-crest').prepend(logo);

  const menu = document.createElement('div');
  menu.className = 'crew-menu';
  menu.id = 'crew-menu';
  menu.hidden = true;
  const dest = (id, label, icon) => '<button class="cm-dest" data-go="' + id + '" role="menuitemradio" aria-checked="false"><i class="ico" data-icon="' + icon + '" aria-hidden="true"></i><span>' + label + '</span><b class="cm-check" aria-hidden="true">✓</b></button>';
  menu.innerHTML = '<div class="cm-dests" role="menu" aria-label="Go to">' + dest('course', 'Course', 'course') + dest('club', 'Clubhouse', 'club') + dest('score', 'Scorecard', 'score') + '</div>' +
    '<button class="cm-tour" data-tour-start>Take the tour again</button>'+'<div class="cm-gus"><b>Gus says</b><p id="cm-tip"></p></div><div class="cm-goal" id="cm-goal"></div><div class="cm-more"></div>';
  const more = menu.querySelector('.cm-more');
  ['#messages', '#noticeboard', '#tell-gus', '#course-incident', '#help', '#sound'].forEach(sel => { const el = $(sel); if (el) more.append(el) });
  // Phones hide the golfer count, so the list of golfers is here too.
  if (!new URLSearchParams(location.search).get('signature')) { const b = document.createElement('button'); b.id = 'cm-golfers'; b.className = 'secondary full'; b.textContent = 'Golfers on the course'; more.prepend(b) }
  // CymFeed, with a count of new posts.
  if (!new URLSearchParams(location.search).get('signature')) { const b = document.createElement('button'); b.id = 'cm-feed'; b.className = 'cm-dest cm-feed'; b.innerHTML = '<i class="ico" data-icon="feed" aria-hidden="true"></i><span>CymFeed</span><b class="cf-new" hidden></b>'; menu.querySelector('.cm-dests').after(b) }
  plate.append(menu);
  body.append(plate);

  // Top-right status: funds, golfers, rating, clock and speed.
  const top = document.createElement('div');
  top.className = 'crew-top';
  const metrics = $('.course-heading .metrics'), transport = $('.transport');
  if (metrics) top.append(metrics);
  // CymFeed: a phone at the end of the club's numbers, with a count of new posts. On phones it hangs under the header.
  const feedBtn = new URLSearchParams(location.search).get('signature') ? null : document.createElement('button');
  if (feedBtn) { feedBtn.type = 'button'; feedBtn.id = 'open-feed'; feedBtn.className = 'metric rating-link'; feedBtn.title = 'Open CymFeed'; feedBtn.setAttribute('aria-label', 'Open CymFeed'); feedBtn.setAttribute('aria-haspopup', 'dialog'); feedBtn.innerHTML = '<i class="ico metric-icon" data-icon="phone" aria-hidden="true"></i><b class="cf-new" aria-hidden="true" hidden></b>'; metrics?.append(feedBtn) }
  if (transport) top.append(transport);
  // Play a round sits at the end of the status bar as a compact button (was a big dock button).
  const startBtn = $('#start-round');
  if (startBtn) top.append(startBtn);
  body.append(top);

  // Bottom dock: the grounds kit (or shot strip) plus the round button.
  const dock = document.createElement('div');
  dock.className = 'crew-dock';
  const panel = $('#main-panel'), start = $('#start-round');
  if (panel) dock.append(panel);
  body.append(dock);

  const btn = plate.querySelector('#cp-menu');
  function setMenu(open) {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('i').textContent = open ? '▴' : '▾';
    if (open) {
      $('#cm-tip').textContent = $('#tip')?.textContent || '';
      const goal = $('#objective');
      $('#cm-goal').innerHTML = goal ? goal.innerHTML : '';
      sync();
      menu.querySelector('.cm-dest[aria-checked="true"]')?.focus();
    }
  }
  btn.addEventListener('click', e => { e.stopPropagation(); setMenu(menu.hidden) });
  menu.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) {
      setMenu(false);
      const UI = window.FairUI; if (!UI) return;
      if (go.dataset.go === 'course') UI.course(); else if (go.dataset.go === 'club') UI.clubhouse(); else UI.scorecard();
      return;
    }
    if (e.target.closest('[data-tour-start]')) { setMenu(false); window.FairUI?.course(); setTimeout(() => window.FairTour?.start(), 150); return }
    // The goal here is a copy of the objective card, so pass its link on to the real one.
    if (e.target.closest('[data-objectives]')) { setMenu(false); $('#objective [data-objectives]')?.click(); return }
    if (e.target.closest('button')) setTimeout(() => setMenu(false), 0);
  });
  document.addEventListener('click', e => { if (!menu.hidden && !plate.contains(e.target)) setMenu(false) }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus() } });
  // Dialogs sit in the top layer; keep the plate usable above them by moving it into an open dialog.
  // Wider screens: status along the top in one row, camera tools down the right edge, and Play a round
  // in the dock beside the other things you can do. The measurements keep the pieces off each other.
  function placeWide() {
    if (phone.matches) { body.classList.remove('play-dock'); return }
    const d = dock.getBoundingClientRect(), p = plate.getBoundingClientRect();
    if (plate.parentElement === body && p.width) body.style.setProperty('--gus-left', Math.round(p.right + 8) + 'px');
    const t = top.getBoundingClientRect(), left = parseInt(body.style.getPropertyValue('--gus-left')) || 250, room = Math.round(t.left - left - 12);
    if (t.width) { body.style.setProperty('--gus-room', Math.max(46, room) + 'px'); body.classList.toggle('gus-tight', room < 330); body.classList.toggle('gus-face', room < 170) }
    body.style.setProperty('--cam-bottom', (innerWidth - d.right >= 62 ? 14 : Math.round(innerHeight - d.top) + 12) + 'px');
    const cats = panel?.querySelector('.kit-cats'), last = cats?.lastElementChild;
    const fits = !!last && !body.classList.contains('in-round') && panel.getBoundingClientRect().right - last.getBoundingClientRect().right > 160;
    body.classList.toggle('play-dock', fits);
    const want = fits ? dock : top;
    if (startBtn && startBtn.parentElement !== want) want.append(startBtn);
  }
  const home = () => { const want = body.classList.contains('m-layout') ? document.querySelector('.m-head') : body; if (want && plate.parentElement !== want) { if (want === body) body.append(plate); else want.prepend(plate) } };

  function sync() {
    const G = window.FairGame; if (!G || !G.s) return;
    const S = G.s, A = window.FairWorld;
    $('#cp-name').textContent = S.name || 'CymGolf';
    $('#cp-sub').textContent = S.signature ? 'Signature course · Par ' + S.holes.reduce((n, h) => n + h.par, 0) : (A?.terrains?.[S.terrain]?.name || '') + ' · Day ' + S.day;
    const here = window.FairUI ? window.FairUI.current() : 'course';
    menu.querySelectorAll('.cm-dest').forEach(b => { const on = b.dataset.go === here; b.setAttribute('aria-checked', String(on)); b.classList.toggle('current', on) });
    const wasRound = body.classList.contains('in-round');
    body.classList.toggle('in-round', !!S.round);
    body.classList.toggle('no-rating', S.holes.length < 5);
    body.classList.toggle('plan-view', !!window.FairUI?.overview?.());
    body.classList.toggle('routing', !!panel?.querySelector('.route-kit'));
    const dh = Math.round(dock.getBoundingClientRect().height) + 8;
    body.style.setProperty('--dock-space', dh + 'px');
    placeWide();
    const cur = parseInt(body.style.getPropertyValue('--dock-h')) || 0;
    if (S.round && (!wasRound || Math.abs(cur - dh) > 40)) { body.style.setProperty('--dock-h', dh + 'px'); setTimeout(() => window.FairUI?.center(), 80) }
    body.classList.toggle('kit-collapsed', panel?.querySelector('.kit')?.dataset.sheet === 'closed' || !!panel?.querySelector('.route-kit,.shot-strip'));
    const open = document.querySelector('dialog#dialog[open]');
    if (open && (open.dataset.crew === 'club' || open.dataset.crew === 'score')) { if (plate.parentElement !== open) open.append(plate) } else home();
  }
  // Phones: one compact icon header. The club plate (crest opens the Menu) and the funds and
  // clock sit in it, and icons open Gus and the camera tools only when they're wanted.
  const phone = window.matchMedia('(max-width:700px)');
  const mhead = document.createElement('div');
  mhead.className = 'm-head';
  mhead.innerHTML = '<span class="m-spacer"></span>' +
    '<button class="m-icon m-gus" aria-label="Gus and your next goal" aria-expanded="false" aria-controls="gb-panel"><i class="ico" data-icon="keeper" aria-hidden="true"></i><b class="m-dot" hidden></b></button>' +
    '<button class="m-icon m-cam" aria-label="Camera and property map" aria-expanded="false"><i class="ico" data-icon="view" aria-hidden="true"></i></button>';
  body.append(mhead);
  window.FairIcons?.paint?.(mhead);
  const camBtn = mhead.querySelector('.m-cam'), gusBtn = mhead.querySelector('.m-gus');
  function setCam(open) { body.classList.toggle('m-cam-open', open); camBtn.setAttribute('aria-expanded', String(open)) }
  camBtn.addEventListener('click', e => { e.stopPropagation(); setCam(!body.classList.contains('m-cam-open')) });
  document.addEventListener('click', e => { const mt = $('.map-top'); if (body.classList.contains('m-cam-open') && e.isTrusted && !camBtn.contains(e.target) && !(mt && mt.contains(e.target))) setCam(false) }, true);
  function placeHeader() {
    const on = phone.matches;
    body.classList.toggle('m-layout', on);
    const spacer = mhead.querySelector('.m-spacer');
    if (on) {
      if (plate.parentElement === body) mhead.insertBefore(plate, spacer);
      if (top.parentElement !== mhead) mhead.insertBefore(top, spacer);
      if (feedBtn) body.append(feedBtn);
      if (startBtn && startBtn.parentElement !== mhead) mhead.insertBefore(startBtn, gusBtn);
    } else {
      if (startBtn && startBtn.parentElement === mhead) top.append(startBtn);
      if (plate.parentElement === mhead) body.append(plate);
      if (top.parentElement === mhead) body.append(top);
      if (feedBtn && feedBtn.parentElement === body) metrics?.append(feedBtn);
      setCam(false);
    }
  }
  // Phones and narrow windows hide the other speeds; tapping the current one steps to the next.
  top.addEventListener('click', e => {
    const sp = e.target.closest('.speed'); if (!sp || !sp.classList.contains('active') || !e.isTrusted) return;
    const all = [...top.querySelectorAll('.speed')]; if (all.every(b => b.offsetParent)) return;
    const next = all[(all.indexOf(sp) + 1) % all.length];
    e.preventDefault(); e.stopPropagation(); setTimeout(() => next.click(), 0);
  }, true);
  phone.addEventListener?.('change', placeHeader);
  placeHeader();

  // Gus bar: one slim line under the club plate with the current objective. New tips pop out as a
  // speech bubble for a few seconds; tapping the bar opens his latest tip and the objectives link.
  const gus = document.createElement('div');
  gus.className = 'gus-bar';
  gus.innerHTML = '<button class="gb-line" aria-expanded="false" aria-controls="gb-panel" title="Gus and your next goal">' +
    '<span class="gb-face"><i class="ico" data-icon="keeper" aria-hidden="true"></i></span>' +
    '<span class="gb-goal"><b class="gb-title"></b><span class="gb-track" aria-hidden="true"><span></span></span><small class="gb-count"></small><small class="gb-reward"></small></span>' +
    '<i class="gb-chev" aria-hidden="true">▾</i></button>' +
    '<div class="gb-bubble" hidden role="status"></div>' +
    '<div class="gb-panel" id="gb-panel" hidden><p class="gb-goalcopy"></p><p class="gb-tip"></p><p class="gb-more" hidden></p><div class="gb-actions"><button class="gb-next">Next tip</button><button class="gb-all">All objectives</button></div></div>';
  body.append(gus);
  window.FairIcons?.paint?.(gus);
  const line = gus.querySelector('.gb-line'), bubble = gus.querySelector('.gb-bubble'), gpanel = gus.querySelector('.gb-panel');
  let bubbleTimer = 0, lastTip = '', goalOverride = null, goalBare = false, holdUntil = 0;
  const tipText = () => ($('#tip')?.textContent || '').trim();
  function setOpen(open) {
    gpanel.hidden = !open; line.setAttribute('aria-expanded', String(open)); gus.classList.toggle('open', open);
    gusBtn.setAttribute('aria-expanded', String(open)); gusBtn.classList.toggle('active', open); if (open) gusBtn.querySelector('.m-dot').hidden = true;
    if (open) { hideBubble(); gus.querySelector('.gb-tip').textContent = tipText() }
  }
  function hideBubble() { clearTimeout(bubbleTimer); bubble.hidden = true; gus.classList.remove('talking') }
  function showBubble(text) {
    if (!text || !gpanel.hidden || body.classList.contains('plan-view') || window.FairTour?.active?.() || performance.now() < holdUntil) return;
    if (body.classList.contains('m-layout')) gusBtn.querySelector('.m-dot').hidden = false;
    bubble.innerHTML = '<b>Gus:</b> '; bubble.append(text); bubble.hidden = false; gus.classList.add('talking');
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(hideBubble, Math.min(11000, 4000 + text.length * 45));
  }
  function readGoal() {
    const o = $('#objective'); if (!o || performance.now() < holdUntil) return;
    const small = s => goalBare ? '' : o.querySelector(s)?.textContent || '';
    const title = goalOverride || o.querySelector('h3')?.textContent || '', bar = goalBare ? null : o.querySelector('.progress-track>span');
    gus.querySelector('.gb-title').textContent = title;
    gus.querySelector('.gb-track').hidden = !bar;
    if (bar) gus.querySelector('.gb-track>span').style.width = bar.style.width;
    gus.querySelector('.gb-count').textContent = small('.progress-row small');
    gus.querySelector('.gb-reward').textContent = small('.reward');
    gus.querySelector('.gb-all').hidden = !o.querySelector('[data-objectives]');
    const cnt = small('.progress-row small'), rew = small('.reward');
    gus.querySelector('.gb-goalcopy').textContent = title ? 'Next goal: ' + title + (cnt ? ' (' + cnt + ')' : '') + (rew ? ', ' + rew : '') : '';
    line.setAttribute('aria-label', 'Gus. Next goal: ' + title + '. ' + cnt);
  }
  line.addEventListener('click', () => setOpen(gpanel.hidden));
  gusBtn.addEventListener('click', e => { e.stopPropagation(); setCam(false); setOpen(gpanel.hidden) });
  bubble.addEventListener('click', () => { hideBubble(); setOpen(true) });
  gus.querySelector('.gb-next').addEventListener('click', () => { $('#next-tip')?.click(); gus.querySelector('.gb-tip').textContent = tipText() });
  gus.querySelector('.gb-all').addEventListener('click', () => { setOpen(false); $('#objective [data-objectives]')?.click() });
  document.addEventListener('click', e => { if (e.isTrusted && !gpanel.hidden && !gus.contains(e.target) && !gusBtn.contains(e.target)) setOpen(false) }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !gpanel.hidden) { setOpen(false); line.focus() } });
  const watch = () => {
    const o = $('#objective'), t = $('#tip');
    if (o) new MutationObserver(readGoal).observe(o, { childList: true, subtree: true, attributes: true, characterData: true });
    if (t) new MutationObserver(() => { const x = tipText(); if (x && x !== lastTip) { lastTip = x; if (!gpanel.hidden) gus.querySelector('.gb-tip').textContent = x; else showBubble(x) } }).observe(t, { childList: true, characterData: true, subtree: true });
    readGoal(); lastTip = tipText();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  window.addEventListener('load', () => setTimeout(() => { if (window.FairGame?.s && !window.FairGame.s.terrainPending) showBubble(tipText()) }, 2500));

  setInterval(sync, 300);
  window.addEventListener('load', () => {
    sync();
    // Phones start a little closer in so the course reads at thumb size.
    if (window.matchMedia('(max-width:700px)').matches) setTimeout(() => { const z = $('#zoom-in'); if (z) { z.click(); z.click() } }, 400);
  });
  // bare: the goal has no count of its own yet, so don't show the next goal's.
  const gusGoal = (title, more, bare = false) => {
    if (goalOverride === title && goalBare === bare && (gus.querySelector('.gb-more').textContent || null) === (more || null)) return;
    goalOverride = title; goalBare = bare; const m = gus.querySelector('.gb-more'); m.textContent = more || ''; m.hidden = !more; readGoal();
  };
  const gusHold = ms => { holdUntil = performance.now() + ms; hideBubble(); setTimeout(readGoal, ms + 50) };
  window.FairCrew = Object.freeze({ sync, setMenu, gus: { open: setOpen, say: showBubble, goal: gusGoal, hold: gusHold } });
})();
