(window.FairBuild||={})['analytics.js']='sig197';
/* Gameplay events for GA4. Reuses the Google tag already on the page; never blocks play or saves.

   Play session: activity in this browser with no gap longer than 30 minutes (GA's own session timeout).
   The marker lives in localStorage, so a refresh inside 30 minutes continues the same session and sends
   nothing new. A later visit after a longer gap is a new session.

   Events (all also carry game_version, landscape and, once chosen, course_mode):
     game_play_started        once per play session, on the first successful shot, course edit or new hole
     course_created           once per new course, when setup finishes (landscape chosen and club named)
     hole4_opened, hole4_play_chosen, hole4_build_chosen, hole4_first_shot   once per course each
     first_hole_completed     once per course, when the player holes out (or picks up) on their own round
     hole_milestone_reached   once per course at 4, 9, 18, 27 and 36 holes (hole_count)
     course_resumed           once per session, on the first meaningful action on a course made in an earlier session
     hole_built               every new hole, not reroutes (hole_count is the hole's number)
     facility_built           a building, snack hut, restroom or clubhouse business is ordered (item)
     facility_upgraded        an upgrade is ordered (item, choice is the level)
     club_choice              public or private, a disaster plan or its follow-up, a controversy (item, choice)
     objective_finished       each club objective once per course (item)
     cymfeed_opened           once per play session
     cymfeed_snapped, cymfeed_shared   each time (choice: phone or download for a share)
     The nine above also carry club_day and hole_count. Only ids from the game's own code are sent, never typed text.
     rating_milestone_reached once per course when the displayed rating first reaches 60, 80, 90, 100 (rating_threshold)

   Per-course markers live in the save (s.analytics). Older saves are marked from their current state on load,
   without sending past events. Only cymgolf.com sends; local and preview hosts send nothing unless
   ?ga_debug=1 is set, which flags this browser as QA traffic (debug_mode for DebugView, traffic_type=internal). */
window.FairTrack = (() => {
  'use strict';
  const PROD = location.hostname === 'cymgolf.com';
  const IDLE = 30 * 60 * 1000, KEY = 'cymgolf.playSession', QA_KEY = 'cymgolf.gaQA';
  const HOLES = [4, 9, 18, 27, 36], RATINGS = [60, 80, 90, 100];
  const log = (window.__cymTrackLog = window.__cymTrackLog || []);
  const VERSION = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [])[1] || 'dev';
  const store = {
    get(k) { try { return localStorage.getItem(k) } catch { return null } },
    set(k, v) { try { localStorage.setItem(k, v) } catch {} }
  };
  let qa = false;
  try {
    const q = new URLSearchParams(location.search).get('ga_debug');
    if (q !== null) store.set(QA_KEY, q === '0' ? '0' : '1');
    qa = store.get(QA_KEY) === '1';
  } catch {}
  const live = PROD || qa;
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  // Session marker: {id, start, last, played, resumed:[courseIds]}
  function session(touch) {
    let m = null;
    try { m = JSON.parse(store.get(KEY) || 'null') } catch {}
    const now = Date.now();
    if (!m || !m.id || now - (m.last || 0) > IDLE) m = { id: rid(), start: now, last: now, played: false, resumed: [] };
    if (touch) m.last = now;
    store.set(KEY, JSON.stringify(m));
    return m;
  }
  let lastTouch = 0;
  const keepAlive = () => { const n = Date.now(); if (n - lastTouch > 60000) { lastTouch = n; session(true) } };
  try { ['pointerdown', 'keydown'].forEach(e => addEventListener(e, keepAlive, { passive: true, capture: true })) } catch {}

  let S = null, save = null;
  function base() {
    const p = { game_version: VERSION };
    if (S && S.terrain) p.landscape = S.terrain;
    if (S && S.charter && S.charter.mode) p.course_mode = S.charter.mode;
    return p;
  }
  function send(name, extra) {
    const params = Object.assign(base(), extra || {});
    log.push({ name, params, sent: live, at: Date.now() });
    if (!live) return;
    try {
      if (qa) { params.debug_mode = true; params.traffic_type = 'internal' }
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
    } catch {}
  }
  const persist = () => { try { save && save() } catch {} };

  // Called once the save is loaded. New games start unmarked; older saves get markers for what
  // they've already done, so nothing past is sent.
  function init(state, saveFn) {
    S = state; save = saveFn || null;
    try {
      if (S.analytics && S.analytics.courseId) return;
      const fresh = !!S.terrainPending;
      S.analytics = {
        courseId: rid(), created: !fresh, createdSession: null,
        firstHole: !fresh && Object.keys(S.best || {}).length > 0,
        holes: fresh ? [] : HOLES.filter(n => S.holes.length >= n),
        ratings: [], ratingsReady: fresh, goalsReady: fresh
      };
    } catch {}
  }
  const marks = () => (S && S.analytics) || null;

  function courseCreated() {
    try {
      const a = marks(); if (!a || a.created) return;
      a.created = true; a.createdSession = session(true).id;
      send('course_created'); persist();
    } catch {}
  }
  // A successful shot, course edit or new hole.
  function active(kind) {
    try {
      const a = marks(); if (!a || !a.created) return;
      const m = session(true);
      if (!m.played) { m.played = true; store.set(KEY, JSON.stringify(m)); send('game_play_started', { first_action: kind }) }
      if (a.createdSession !== m.id && !m.resumed.includes(a.courseId)) {
        m.resumed.push(a.courseId); store.set(KEY, JSON.stringify(m)); send('course_resumed', { first_action: kind });
      }
    } catch {}
  }
  function firstHole() {
    try { const a = marks(); if (!a || a.firstHole) return; a.firstHole = true; send('first_hole_completed'); persist() } catch {}
  }
  function holes(count) {
    try {
      const a = marks(); if (!a) return;
      for (const n of HOLES) if (count >= n && !a.holes.includes(n)) { a.holes.push(n); send('hole_milestone_reached', { hole_count: n }) }
      persist();
    } catch {}
  }
  // Hole 4's opening card, what the player picked, and their first real shot on it. Each once per course, and
  // the shot only counts for courses that saw the card, so shots divided by openings is a true share.
  function hole4(what) {
    try {
      const a = marks(); if (!a) return;
      const m = a.hole4 || (a.hole4 = {});
      if (m[what] || (what !== 'opened' && !m.opened)) return;
      m[what] = true; send('hole4_' + what); persist();
    } catch {}
  }
  // Displayed (ceiling-limited) rating. The first reading on an older save only records what's already reached.
  function rating(total) {
    try {
      const a = marks(); if (!a || !Number.isFinite(total)) return;
      const reached = RATINGS.filter(n => total >= n && !a.ratings.includes(n));
      if (!a.ratingsReady) { a.ratings.push(...reached); a.ratingsReady = true; persist(); return }
      for (const n of reached) { a.ratings.push(n); send('rating_milestone_reached', { rating_threshold: n }) }
      if (reached.length) persist();
    } catch {}
  }
  // Everything a club does after that: what was built, chosen, finished or shared.
  function did(name, item, choice) {
    try {
      if (!marks()) return;
      const p = { club_day: S.day, hole_count: S.holes.length };
      if (item != null) p.item = String(item);
      if (choice != null) p.choice = String(choice);
      send(name, p);
    } catch {}
  }
  // Objectives just finished. The first check on an older save pays for things done long ago, so that one sends nothing.
  function objectives(ids) {
    try {
      const a = marks(); if (!a) return;
      if (!a.goalsReady) { a.goalsReady = true; return }
      for (const id of ids) did('objective_finished', id);
    } catch {}
  }
  function feedOpened() {
    try { const m = session(true); if (m.feed) return; m.feed = true; store.set(KEY, JSON.stringify(m)); did('cymfeed_opened') } catch {}
  }
  // Signature courses: signature_course_opened, signature_round_started and signature_round_finished.
  const signature = (name, extra) => { session(true); send(name, extra) };
  return Object.freeze({ signature, init, courseCreated, active, firstHole, holes, hole4, rating, did, objectives, feedOpened, live, qa, VERSION, session });
})();
