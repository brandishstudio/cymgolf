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
    '<button class="cm-tour" data-tour-start>Take the tour again</button><button class="cm-tour cm-ai" data-ai-toggle hidden></button>'+'<div class="cm-gus"><b>Gus says</b><p id="cm-tip"></p></div><div class="cm-goal" id="cm-goal"></div><div class="cm-more"></div>';
  const more = menu.querySelector('.cm-more');
  ['#messages', '#noticeboard', '#course-incident', '#help', '#sound'].forEach(sel => { const el = $(sel); if (el) more.append(el) });
  plate.append(menu);
  body.append(plate);

  // Top-right status: funds, golfers, rating, clock and speed.
  const top = document.createElement('div');
  top.className = 'crew-top';
  const metrics = $('.course-heading .metrics'), transport = $('.transport');
  if (metrics) top.append(metrics);
  if (transport) top.append(transport);
  body.append(top);

  // Bottom dock: the grounds kit (or shot strip) plus the round button.
  const dock = document.createElement('div');
  dock.className = 'crew-dock';
  const panel = $('#main-panel'), start = $('#start-round');
  if (panel) dock.append(panel);
  if (start) dock.append(start);
  body.append(dock);

  const btn = plate.querySelector('#cp-menu');
  function setMenu(open) {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('i').textContent = open ? '▴' : '▾';
    if (open) {
      $('#cm-tip').textContent = $('#tip')?.textContent || '';
      aiLabel();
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
    if (e.target.closest('[data-ai-toggle]')) { const m = window.FairGame?.chatter?.model; if (m) { m.enabled = !m.enabled; try { localStorage.setItem('cymgolf.aiChatter', m.enabled ? 'on' : 'off') } catch {} } aiLabel(); return }
    if (e.target.closest('[data-tour-start]')) { setMenu(false); window.FairUI?.course(); setTimeout(() => window.FairTour?.start(), 150); return }
    if (e.target.closest('button')) setTimeout(() => setMenu(false), 0);
  });
  document.addEventListener('click', e => { if (!menu.hidden && !plate.contains(e.target)) setMenu(false) }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus() } });
  // Dialogs sit in the top layer; keep the plate usable above them by moving it into an open dialog.
  const home = () => { if (plate.parentElement !== body) body.append(plate) };

  // Playtest switch between AI-written and scripted golfer lines.
  function aiLabel() {
    const b = menu.querySelector('[data-ai-toggle]'), m = window.FairGame?.chatter?.model;
    if (!b) return;
    b.hidden = !m?.fetch;
    if (m) b.textContent = 'Golfer lines: ' + (m.enabled ? 'AI on' : 'scripted only');
  }
  // ?ai-debug=1 shows live playtest numbers for AI lines.
  if (new URLSearchParams(location.search).has('ai-debug')) {
    const box = document.createElement('pre');
    box.className = 'ai-debug';
    body.append(box);
    setInterval(() => { const r = window.FairGame?.chatter?.report?.(); if (r) box.textContent = 'AI lines ' + (r.enabled ? 'on' : 'off') + '\nasked ' + r.asked + ' · shown ' + r.shown + ' · fallback ' + (r.fallbackRate ?? '–') + '%\navg reply ' + (r.avgMs ?? '–') + ' ms · calls ' + r.calls + '/' + r.budget + '\nfallbacks ' + JSON.stringify(r.fallback) + '\nskipped ' + JSON.stringify(r.skipped) }, 1000);
  }
  function sync() {
    const G = window.FairGame; if (!G || !G.s) return;
    const S = G.s, A = window.FairWorld;
    $('#cp-name').textContent = S.name || 'CymGolf';
    $('#cp-sub').textContent = (A?.terrains?.[S.terrain]?.name || '') + ' · Day ' + S.day;
    const here = window.FairUI ? window.FairUI.current() : 'course';
    menu.querySelectorAll('.cm-dest').forEach(b => { const on = b.dataset.go === here; b.setAttribute('aria-checked', String(on)); b.classList.toggle('current', on) });
    const wasRound = body.classList.contains('in-round');
    body.classList.toggle('in-round', !!S.round);
    body.classList.toggle('routing', !!panel?.querySelector('.route-kit'));
    const dh = Math.round(dock.getBoundingClientRect().height) + 8;
    const cur = parseInt(body.style.getPropertyValue('--dock-h')) || 0;
    if (S.round && (!wasRound || Math.abs(cur - dh) > 40)) { body.style.setProperty('--dock-h', dh + 'px'); setTimeout(() => window.FairUI?.center(), 80) }
    body.classList.toggle('kit-collapsed', panel?.querySelector('.kit')?.dataset.sheet === 'closed' || !!panel?.querySelector('.route-kit,.shot-strip'));
    const open = document.querySelector('dialog#dialog[open]');
    if (open && (open.dataset.crew === 'club' || open.dataset.crew === 'score')) { if (plate.parentElement !== open) open.append(plate) } else home();
  }
  setInterval(sync, 300);
  window.addEventListener('load', () => {
    sync();
    // Phones start a little closer in so the course reads at thumb size.
    if (window.matchMedia('(max-width:700px)').matches) setTimeout(() => { const z = $('#zoom-in'); if (z) { z.click(); z.click() } }, 400);
  });
  window.FairCrew = Object.freeze({ sync, setMenu });
})();
