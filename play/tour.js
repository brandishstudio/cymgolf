(window.FairBuild||={})['tour.js']='sig200';
/* First-play tour: dims the screen and walks through one area at a time. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' };
  const mapRect = () => {
    const top = ($('.crew-plate')?.getBoundingClientRect().bottom || 80) + 60;
    const bottom = ($('.crew-dock')?.getBoundingClientRect().top || innerHeight - 160) - 20;
    const w = Math.min(innerWidth * .6, 720), h = Math.max(120, Math.min(bottom - top, 420));
    return { left: (innerWidth - w) / 2, top: top + (bottom - top - h) / 2, width: w, height: h };
  };
  const STEPS = [
    { el: '.crew-plate', title: 'This is your club', text: 'Tap your crest any time for the Clubhouse, your Scorecard and messages.' },
    { rect: mapRect, title: 'Your course', text: 'Drag to look around. Use + and − to zoom. Tap a golfer or a hole to see how it\u2019s going.' },
    { el: '.crew-dock #main-panel', title: 'The grounds kit', get text() { return 'Shape land, plant and place facilities. Pick a tool, then tap or drag on the map. ' + (innerWidth <= 700 ? 'Done' : 'Move around') + ' puts it away.' } },
    { el: '.kit-cat.route', title: 'Add holes here', text: 'Route a hole: tap a tee, then a green, then confirm. Golfers pay more to play a longer course.' },
    { el: '.crew-top .metrics', title: 'Money and golfers', text: 'Golfers pay a green fee when they arrive. Keep an eye on your funds before big builds.' },
    { el: '.crew-top .transport', title: 'The clock', text: 'Days run from 8 AM to 6 PM. Pause or speed up any time.' },
    { el: '.play-cta', title: 'Play it yourself', text: 'Take a swing on your own course whenever you like.' },
    { el: '.gus-bar', title: 'Gus and your next goal', text: 'Your next goal lives here. Gus pops up with tips now and then. Tap him any time for more.' }
  ];
  // The three stops a new club gets from Gus. The full tour is in the Menu.
  const SHORT = [
    { rect: mapRect, title: 'This is your course', text: 'Three holes to start. Drag to look around, and tap any golfer to see what they think.' },
    { el: '.crew-top .metrics', phone: '.m-head', title: 'This is your money', text: 'Everything you build comes out of it. Every golfer who plays puts some back.' },
    { el: '.add-hole', title: 'This is your first job', text: 'Golfers pay more to play a longer course. Let\u2019s build hole 4.' }
  ];
  // One stop at a time, for Gus's lessons: where a screen is, what it does, and a button that opens it.
  const phone = () => matchMedia('(max-width:700px)').matches;
  const SPOT = {
    feed: { el: '#open-feed', title: 'Golfers talk about you here', text: 'On CymFeed they post what happens at your club, good or bad, and you can post pictures too. I\u2019ve been told not to read the comments.', go: 'Open CymFeed' },
    goals: { get el() { return phone() ? '.m-gus' : '.gus-bar' }, title: 'Your goals live up here', text: 'Tap me any time for your Club objectives. Small ones pay as soon as you finish them, and the big ones pay out at nine holes.', go: 'See my objectives' }
  };
  let short = false, stopFace = null;
  let layer, hole, card, steps = [], i = 0, done = null;   // the clock waits while this is up (ui.js), without pausing the saved game
  function build() {
    layer = document.createElement('div');
    layer.className = 'tour';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-labelledby', 'tour-title');
    layer.innerHTML = '<div class="tour-hole"></div><div class="tour-card"><canvas class="tour-face" width="96" height="96" aria-hidden="true" hidden></canvas><small class="tour-count"></small><h2 id="tour-title"></h2><p class="tour-text"></p>' +
      '<div class="tour-actions"><button class="tour-skip" data-tour="skip">Skip tour</button><span></span><button class="tour-back" data-tour="back">Back</button><button class="tour-next primary" data-tour="next">Next</button></div></div>';
    document.body.append(layer);
    hole = layer.querySelector('.tour-hole'); card = layer.querySelector('.tour-card');
    layer.addEventListener('click', e => {
      const b = e.target.closest('[data-tour]'); if (!b) return;
      if (b.dataset.tour === 'skip') finish(); else if (b.dataset.tour === 'back') go(i - 1); else go(i + 1);
    });
    document.addEventListener('keydown', e => {
      if (!layer.classList.contains('on')) return;
      if (e.key === 'Escape') { e.preventDefault(); finish() }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(i + 1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1) }
    }, true);
    addEventListener('resize', () => { if (layer.classList.contains('on')) place() });
  }
  function rectOf(step) {
    if (step.rect) return step.rect();
    const el = $(step.el); return el && visible(el) ? el.getBoundingClientRect() : null;
  }
  function place() {
    const r = rectOf(steps[i]); if (!r) return;
    const pad = 6;
    Object.assign(hole.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    const cw = Math.min(340, innerWidth - 24); card.style.width = cw + 'px';
    const ch = card.offsetHeight || 170;
    let top = r.top + r.height + 16, left = r.left + r.width / 2 - cw / 2;
    if (top + ch > innerHeight - 12) top = r.top - ch - 16;
    if (top < 12) top = Math.min(innerHeight - ch - 12, Math.max(12, r.top + r.height / 2 - ch / 2));
    left = Math.max(12, Math.min(innerWidth - cw - 12, left));
    // If the card would sit on top of the spotlight (tall targets), put it beside or in the middle.
    const overlaps = top < r.top + r.height && top + ch > r.top && left < r.left + r.width && left + cw > r.left;
    if (overlaps) { top = Math.max(12, (innerHeight - ch) / 2); left = r.left > innerWidth / 2 ? 12 : Math.max(12, innerWidth - cw - 12) }
    Object.assign(card.style, { top: top + 'px', left: left + 'px' });
  }
  function go(n) {
    if (n < 0) return;
    if (n >= steps.length) { finish(true); return }
    i = n;
    const s = steps[i];
    card.querySelector('.tour-count').textContent = s.go ? 'Gus' : (i + 1) + ' of ' + steps.length;
    card.querySelector('.tour-skip').textContent = s.go ? 'Not now' : 'Skip tour';
    card.querySelector('#tour-title').textContent = s.title;
    card.querySelector('.tour-text').textContent = s.text;
    card.querySelector('.tour-back').hidden = i === 0;
    card.querySelector('.tour-next').textContent = i === steps.length - 1 ? (s.go || (short ? 'Pick a spot' : 'Let\u2019s build')) : 'Next';
    place(); requestAnimationFrame(place);
    card.querySelector('.tour-next').focus();
  }
  function start(onDone, brief = false) {
    if (!layer) build();
    done = onDone || null;
    short = brief; const face = layer.querySelector('.tour-face'); face.hidden = !brief; layer.classList.toggle('brief', !!brief);
    if (brief) { stopFace?.(); stopFace = window.FairStory?.live(face, 1200) }
    steps = (SPOT[brief] ? [SPOT[brief]] : brief ? SHORT : STEPS).filter(s => s.rect || visible($(s.el)));
    if (!steps.length) { finish(); return }
    document.body.classList.add('touring');
    layer.classList.add('on'); go(0);
  }
  function finish(completed = false) {
    if (!layer) return;
    layer.classList.remove('on'); document.body.classList.remove('touring');
    const G = window.FairGame; if (G?.s) { G.s.tourDone = true; G.save?.() }
    stopFace?.(); stopFace = null;
    const cb = done; done = null; if (cb) cb(completed === true);
  }
  window.FairTour = Object.freeze({ start, active: () => !!layer?.classList.contains('on') });
})();
