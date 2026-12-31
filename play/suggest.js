(window.FairBuild||={})['suggest.js']='sig9003';
/* Tell Gus: the suggestion box, and one question after a player's first finished round.
   Notes go to /api/suggest (worker.js). No name, email, club name or save data is sent. */
window.FairSuggest = (() => {
  'use strict';
  const VERSION = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [])[1] || 'dev';
  const KEY = 'cymgolf.asked', MAX = 500;
  const FEEL = [['easy', 'Too easy'], ['right', 'About right'], ['hard', 'Too hard']];
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { return {} } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }
  };
  let G = null, open = null, draft = '', about = null, busy = false;
  const face = '<canvas class="tg-face" width="48" height="48" aria-hidden="true"></canvas>';
  const paint = root => root.querySelectorAll('.tg-face').forEach(c => window.FairStory?.portrait(c.getContext('2d'), true));
  const device = () => matchMedia('(pointer:coarse)').matches ? (Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet') : 'computer';

  function context() {
    const s = G.s;
    return { version: VERSION, terrain: s.terrain, mode: s.charter?.mode || 'undecided', holes: s.holes.length, day: s.day, difficulty: s.difficulty || 'club', device: device() };
  }
  // Resolves to 'saved', 'preview' (this copy of the site has no storage), 'slow' or 'failed'.
  async function post(body) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
    try {
      const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, ...context() }), signal: stop.signal });
      if (r.status === 429) return 'slow';
      const out = await r.json();
      return out.saved ? 'saved' : out.preview ? 'preview' : 'failed';
    } catch { return 'failed' } finally { clearTimeout(timer) }
  }

  // The box itself.
  function box(from) {
    about = from || null;
    open('suggest', 'Tell Gus', 'keeper', '<div class="tg-ask">' + face + '<p>What should we fix or build next?</p></div>' +
      '<label class="sr-only" for="tg-text">Your note to Gus</label><textarea id="tg-text" rows="5" maxlength="' + MAX + '" placeholder="The more specific, the better."></textarea>' +
      '<div class="tg-under"><small id="tg-count"></small></div>' +
      '<p class="tg-status" id="tg-status" role="status"></p>' +
      '<div class="actions"><button class="primary yellow" id="tg-send" data-suggest="send">Send to Gus</button></div>' +
      '<p class="tg-note">We also get your game version, landscape, hole count, day, difficulty and whether you’re on a phone or computer. Nothing that says who you are, so please leave out names and emails.</p>');
    const root = document.querySelector('#dialog'), t = root.querySelector('#tg-text');
    paint(root); t.value = draft; count();
    t.addEventListener('input', () => { draft = t.value; count() });
    // Phones would open the keyboard over the question, so only focus with a mouse or trackpad.
    if (device() === 'computer') t.focus();
  }
  function count() {
    const left = MAX - draft.length, c = document.querySelector('#tg-count'), b = document.querySelector('#tg-send');
    if (c) c.textContent = left <= 100 ? left + ' characters left' : '';
    if (b) b.disabled = busy || draft.trim().length < 3;
  }
  async function send() {
    if (busy || draft.trim().length < 3) return;
    const b = document.querySelector('#tg-send'), text = draft.trim();
    busy = true; b.textContent = 'Sending'; count();
    const got = await post({ kind: 'idea', text, about });
    busy = false;
    const here = document.querySelector('#tg-send'), status = document.querySelector('#tg-status');
    if (got === 'saved' || got === 'preview') {
      draft = '';
      if (here) {
        open('suggest', 'Tell Gus', 'keeper', '<div class="tg-ask">' + face + '<p>' + (got === 'saved' ? 'Got it. I wrote it on the clipboard.' : 'Got it. This is a preview copy though, so your note wasn’t kept.') + '</p></div><div class="actions"><button class="primary yellow" data-dialog="close">Back to the course</button><button class="secondary" data-suggest="open">Tell him something else</button></div>');
        paint(document.querySelector('#dialog'));
      }
      return;
    }
    if (here) {
      here.textContent = 'Try again';
      status.textContent = got === 'slow' ? 'That’s a lot of notes at once. Give it a minute, then try again.' : 'That didn’t send. Your note is still here, so check your connection and try again.';
    }
    count();
  }

  // One question on the first Round complete screen, once per browser.
  let round = null;
  function roundHtml(r) {
    const asked = store.get();
    if (asked.round) return '';
    asked.round = 1; store.set(asked);
    round = { toPar: r.total - r.par, played: r.scores.length };
    return '<section class="tg-round" aria-label="A question from Gus"><div class="tg-ask">' + face + '<p>First round done. How did that feel?</p></div><div class="tg-feel">' +
      FEEL.map(([id, label]) => '<button class="secondary" data-suggest="feel" data-feel="' + id + '">' + label + '</button>').join('') + '</div></section>';
  }
  function feel(id) {
    const el = document.querySelector('.tg-round');
    if (!el || !round || !FEEL.some(f => f[0] === id)) return;
    post({ kind: 'round', answer: id, ...round });
    const level = G.s.difficulty || 'club';
    const change = (id === 'hard' && level !== 'casual') || (id === 'easy' && level !== 'tour');
    const line = id === 'right' ? 'Good. That’s what we were going for.' : change ? 'Noted. You can make it ' + (id === 'hard' ? 'easier' : 'tougher') + ' any time in How to play.' : id === 'hard' ? 'Noted. Golf does that to people.' : 'Noted. Show-off.';
    el.innerHTML = '<div class="tg-ask">' + face + '<p role="status">' + line + '</p></div><div class="tg-feel">' + (change ? '<button class="secondary" data-dialog="help">Change difficulty</button>' : '') + '<button class="secondary" data-suggest="open" data-about="round-' + id + '">Tell Gus more</button></div>';
    paint(el); el.querySelector('button').focus({ preventScroll: true });
  }

  function click(b) {
    if (b.dataset.suggest === 'open') box(b.dataset.about);
    else if (b.dataset.suggest === 'send') send();
    else if (b.dataset.suggest === 'feel') feel(b.dataset.feel);
  }
  return Object.freeze({ setup(o) { G = o.G; open = o.open }, box, roundHtml, paint, click });
})();
