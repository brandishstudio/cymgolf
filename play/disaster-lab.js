/* Preview controls for the disaster stories. Loaded by ui.js on preview and local hosts only, with ?lab=1 (it stays on for
   the browser tab). Start one, skip to Gus's follow-up, put the club back, book a tournament or empty the till. */
(() => {
  'use strict';
  const G = window.FairGame, KEY = 'cymgolf.lab', SAVE = 'fairway-club.pine-hollow.v1', wait = ms => new Promise(r => setTimeout(r, ms));
  let lab; try { lab = JSON.parse(sessionStorage.getItem(KEY)) || {} } catch { lab = {} }
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(lab)) } catch {} };
  if (!lab.start) { G.save(); lab.start = localStorage.getItem(SAVE); keep() }
  const css = document.createElement('style');
  css.textContent = '#lab{position:fixed;z-index:99;right:8px;top:50%;transform:translateY(-50%);width:212px;background:#4a3a78;border:1px solid #14100c;box-shadow:inset 2px 2px #7d6bb3,inset -2px -2px #2c2150,4px 4px 0 #0006;padding:8px;font:17px/1.2 Tiny,system-ui,sans-serif;color:#fff;box-sizing:border-box}#lab button{display:block;width:100%;margin:5px 0 0;padding:8px;font:400 18px/1.05 Big,sans-serif;background:#66549c;color:#fff;border:1px solid #14100c;box-shadow:inset 2px 2px #8f7dc6,inset -2px -2px #3a2c66;cursor:pointer}#lab select{width:100%;margin:6px 0 0;padding:7px 6px;font:400 18px/1 Big,sans-serif;background:#2c2150;color:#fff;border:1px solid #14100c}#lab button:disabled{opacity:.45;cursor:default}#lab .hd{margin:0;background:none;border:0;box-shadow:none;text-align:left;padding:2px;color:#ffe88a}#lab p{margin:6px 2px 0}#lab.shut{width:auto}#lab.shut>:not(.hd){display:none}@media(max-width:700px){#lab{width:190px;top:auto;bottom:8px;right:8px;transform:none}}';
  document.head.append(css);
  const el = document.createElement('div'); el.id = 'lab';
  el.innerHTML = '<button class="hd" type="button"></button><select data-l="kind" aria-label="Which disaster"></select><button data-l="go">Start it</button><button data-l="skip">Skip to the follow-up</button><button data-l="book"></button><button data-l="cash"></button><button data-l="reset">Reset the club</button><p role="status"></p>';
  document.body.append(el);
  const KINDS = { sinkhole: 'Sinkhole', boar: 'Wild boars', prank: 'Senior prank', lightning: 'Lightning', flood: 'Flash flood', irrigation: 'Burst pipe', goose: 'Geese' };
  { const q = el.querySelector('select'); q.innerHTML = Object.entries(KINDS).filter(([k]) => window.FairWorld.incidentAllowed(G.s.terrain, k)).map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join(''); q.value = lab.kind || 'sinkhole'; q.onchange = () => { lab.kind = q.value; keep(); sync() } }
  const b = id => el.querySelector('[data-l="' + id + '"]'), say = el.querySelector('p'); let busy = false;
  if (lab.shut ?? innerWidth <= 700) el.classList.add('shut');
  function sync() {
    // A modal window makes everything outside it untouchable, so the box moves into whichever one is on top.
    const top = [...document.querySelectorAll('dialog[open]')].at(-1), home = top || document.body; if (el.parentNode !== home) { home.append(el); if (top && innerWidth < 1240) el.classList.add('shut') }
    const s = G.s, a = s.disasters.active, t = a?.story, booked = !!s.requests.booking && !s.requests.booking.postponed;
    el.querySelector('.hd').textContent = (el.classList.contains('shut') ? '▸' : '▾') + ' Preview controls';
    b('kind').disabled = busy || !!a; b('go').disabled = busy || !!a || !!s.night; b('skip').disabled = busy || !t || t.due != null;
    b('book').disabled = busy || s.holes.length < 9 || !!s.requests.booking || !!t; b('book').textContent = booked ? 'Fundraiser booked, day ' + s.requests.booking.day : s.holes.length < 9 ? 'Tournaments need 9 holes' : 'Book a tournament for tomorrow';
    b('cash').textContent = s.cash < 200 ? 'Club funds: nearly empty' : 'Empty the till (low cash)'; b('cash').disabled = busy || s.cash < 200; b('reset').disabled = busy;
    if (!busy) say.textContent = !a ? (s.disasters.history.some(h => h.story) ? 'Story over. Reset to try another path.' : 'Set it up, then start.') : !a.announced ? 'Make the first choice.' : t?.due == null ? 'Gus is back at tomorrow’s opening.' : !t.answer ? 'Make the second choice.' : 'Decided. Play on, or reset.';
  }
  // Plays the rest of the day at full speed, with the real golfers and the real books, then the night, to the next opening.
  async function skip() {
    busy = true; const s = G.s, day = s.day; s.paused = false;
    for (let n = 0; !G.disasters.followPending() && s.disasters.active && s.day < day + 4 && n < 9000; n++) {
      while (G.celebrationPending()) G.closeCelebration();
      if (s.night) { G.sunrise(); continue }
      const was = s.minutes; G.tick(3); if (s.minutes === was && !s.night) { if (G.charterPending() || G.controversyPending()) break }
      if (n % 12 === 0) { say.textContent = 'Playing out the day… ' + G.formatTime(); await wait(0) }
    }
    busy = false; sync();
  }
  el.addEventListener('click', e => {
    const h = e.target.closest('.hd'); e.stopPropagation(); if (h) { lab.shut = el.classList.toggle('shut'); keep(); sync(); return }
    const id = e.target.closest('[data-l]')?.dataset.l, s = G.s; if (!id) return;
    if (id === 'go') { s.paused = false; G.disasters.force(lab.kind || 'sinkhole', +lab.hole || undefined) }
    else if (id === 'skip') skip();
    else if (id === 'book') { const q = s.requests; q.offer = null; q.booking = { id: 'school', day: s.day + 1 }; G.save() }
    else if (id === 'cash') { s.cash = 150; G.save() }
    else if (id === 'reset') { busy = true; const back = JSON.parse(lab.start); back.away = { ...(back.away || {}), seen: Date.now() }; window.addEventListener('visibilitychange', e => e.stopImmediatePropagation(), true); window.addEventListener('pagehide', () => localStorage.setItem(SAVE, JSON.stringify(back))); localStorage.setItem(SAVE, JSON.stringify(back)); location.reload() }
    sync();
  });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) el.addEventListener(type, e => e.stopPropagation());
  setInterval(sync, 200); sync();
})();
