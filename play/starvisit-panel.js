(window.FairBuild||={})['starvisit-panel.js']='sig200';
/* What a playing visit looks like on screen: the chip at the top of the course, the page for choosing a hole and the
   last verdicts. The rules are in starvisit.js and the verdict card is in moments.js. */
window.FairStarPanel = (() => {
  'use strict';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const V = window.FairStarVisit, cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  // A standing portrait on any canvas, in whole pixels.
  function portrait(canvas, star, scale = 4, anim = {}) {
    const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
    c.save(); c.translate(Math.round(canvas.width / 2), canvas.height - scale * 3); c.scale(scale, scale); window.FairGolfArt.draw(c, 'star', 0, 0, 1, 0, { action: 'walk', amp: 0, carry: false, heading: .5, phase: 0, ...anim, star }); c.restore();
  }
  function person(canvas, g) {
    const c = canvas.getContext('2d'), look = window.FairMotion.lookFor(g); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
    c.save(); c.translate(Math.round(canvas.width / 2), canvas.height - 12); c.scale(4, 4); window.FairGolfArt.draw(c, 'golfer', 0, 0, 1, g.variant, { action: 'walk', amp: 0, carry: false, heading: .5, phase: 0, ...look }); c.restore();
  }
  // A little television with the game on.
  function screen(canvas) {
    const c = canvas.getContext('2d'), box = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x * 4, y * 4, w * 4, h * 4) }; c.clearRect(0, 0, canvas.width, canvas.height);
    for (const [x, y, w, h, f] of [[5, 1, 1, 3, '#2b333d'], [6, 3, 1, 2, '#2b333d'], [11, 1, 1, 3, '#2b333d'], [10, 3, 1, 2, '#2b333d'], [1, 5, 15, 12, '#2b333d'], [2, 6, 13, 9, '#8cc4d6'], [2, 11, 13, 4, '#5f9a45'], [9, 7, 1, 6, '#f2f0e8'], [10, 7, 3, 2, '#f5a12c'], [3, 7, 3, 1, '#ffffff'], [7, 13, 1, 1, '#ffffff'], [13, 15, 2, 1, '#f5a12c'], [3, 17, 2, 2, '#2b333d'], [12, 17, 2, 2, '#2b333d']]) box(x, y, w, h, f);
  }
  let act = {}, el = null, shown = '', followed = false;
  // hide is true whenever something else owns the screen.
  function chip({ G, golfer, guest, live, hide, following, onOpen, onFollow, onClose }) {
    const star = G.visits.status(), v = golfer ? { stage: 'golfer', star: golfer.g.id, name: golfer.g.name, text: golfer.text } : guest ? { stage: 'playing', ...guest } : live && (!star || star.stage === 'booked') ? { stage: live.soon ? 'tvsoon' : 'tv', star: 'tv', name: 'Televised open', text: live.text } : star, show = v && !hide && !(v.stage === 'booked' && v.seen);
    act = { onOpen, onFollow, onClose };
    document.body.classList.toggle('star-chip', !!show); if (!show) { if (el) el.hidden = true; return }
    if (!el) {
      el = document.createElement('div'); el.id = 'star-chip'; el.className = 'guide-chip site-chip star-visit'; el.setAttribute('role', 'status');
      el.innerHTML = '<canvas width="68" height="84" aria-hidden="true"></canvas><span><b></b><small></small></span><button type="button" class="sv-go"></button><button type="button" class="sv-x" aria-label="Dismiss">×</button>'; document.body.append(el);
      el.querySelector('.sv-go').onclick = () => { ['booked', 'tvsoon'].includes(el.dataset.stage) ? act.onOpen() : act.onFollow() }; el.querySelector('.sv-x').onclick = () => act.onClose();
    }
    el.hidden = false; el.dataset.stage = v.stage; const key = [v.star, v.stage, v.text, following].join('|'); if (key === shown) return; shown = key;
    golfer ? person(el.querySelector('canvas'), golfer.g) : v.stage.startsWith('tv') ? screen(el.querySelector('canvas')) : portrait(el.querySelector('canvas'), v.star); el.querySelector('b').textContent = v.name; el.querySelector('small').textContent = v.text;
    const go = el.querySelector('.sv-go'); go.textContent = v.stage === 'booked' ? 'Pick a hole' : v.stage === 'tvsoon' ? 'Get ready' : v.stage === 'tv' ? following === 'tv' ? 'Stop watching' : 'Watch live' : golfer || following ? 'Stop following' : 'Follow'; el.querySelector('.sv-x').hidden = !['booked', 'tvsoon'].includes(v.stage);
  }
  // The page behind Pick a hole. Each hole shows what this star cares about.
  function html(G) {
    const v = G.visits.book.visit, s = G.s, log = G.visits.book.log; let out = '';
    if (v) {
      const p = V.PLAY[v.star], star = window.FairStars[v.star], open = v.status === 'booked';
      out += '<section class="sv-top"><canvas data-star="' + v.star + '" width="120" height="132" aria-hidden="true"></canvas><div><h3>' + esc(star.name) + '</h3><p class="sv-tag">' + esc(star.tag) + '.</p><p>' + (open ? 'Plays three holes ' + G.visits.when(v) + '. ' : '') + cap(p.they) + ' cares about ' + p.cares + '.</p></div></section>';
      if (open) {
        out += '<p class="sv-route">' + (v.pick && v.pick === v.again ? cap(p.they) + ' wants to see hole ' + v.pick + ' again. ' + cap(p.they) + '’ll play ' : v.pick ? 'You picked hole ' + v.pick + '. ' + cap(p.they) + '’ll play ' : 'If you don’t choose, ' + p.they + '’ll play ') + '<b>' + V.named(v.route) + '</b>.</p><div class="sv-holes">';
        for (const h of s.holes) {
          const hurt = G.disasters.condition(h.id) > 0, shut = G.disasters.closed(h.id), wild = G.away.left(h.id) > .1;
          const note = shut ? 'Closed' : hurt ? 'Damaged' : wild ? 'Overgrown' : G.visits.note(v.star, h);
          out += '<button type="button" data-star-hole="' + h.id + '" class="' + (v.pick === h.id ? 'on' : v.route.includes(h.id) ? 'in' : '') + '" aria-pressed="' + (v.pick === h.id) + '"' + (shut ? ' disabled' : '') + '><b>' + h.id + '</b><span>Par ' + h.par + '</span><small class="' + (hurt || wild || ['Weak', 'Messy', 'Dry', 'Flat'].includes(note) ? 'bad' : '') + '">' + note + '</small></button>';
        }
        out += '</div><div class="actions">' + (v.pick ? '<button class="secondary" data-star-hole="0">Let ' + p.them + ' choose</button>' : '') + '<button class="primary yellow" data-dialog="close">Done</button></div>';
      } else out += '<p>' + esc(G.visits.status()?.text || '') + '.</p>';
    }
    const photos = window.FairStarPhoto.list(G); if (photos.length) out += '<h3>Signed photos</h3><div class="sv-photos">' + photos.map(([id, p]) => '<figure><canvas data-photo="' + id + '" width="360" height="440" role="img" aria-label="Signed photo of ' + esc(window.FairStars[id].name) + '"></canvas><figcaption><b>' + esc(window.FairStars[id].name) + '</b><small>Hole ' + p.hole + ', day ' + p.day + '</small></figcaption></figure>').join('') + '</div>';
    if (log.length) out += '<h3>Verdicts so far</h3>' + log.slice(0, 8).map(e => '<article class="sv-past ' + e.result + '"><h4>' + esc(e.name) + ' <small>Day ' + e.day + ', ' + V.named(e.holes) + '</small></h4><p><b>' + V.WORD[e.result] + '.</b> “' + esc(e.quote) + '”</p>' + (e.result === 'loved' ? '' : '<p>' + esc(e.worst) + ' ' + esc(e.fix) + '</p>') + (e.again && G.visits.book.fix?.star === e.star && G.visits.book.fix.day === e.day ? '<p class="sv-again">' + (G.visits.book.fix.done ? 'You fixed it, so ' + V.PLAY[e.star].they + '’s coming back.' : 'Fix it by day ' + (e.day + V.RULES.again[1]) + ' and ' + V.PLAY[e.star].they + '’ll come back for another look.') + '</p>' : '') + (e.before ? '<p class="sv-again">Second look. It was ' + V.WORD[e.before].toLowerCase() + ' last time.</p>' : '') + '</article>').join('');
    return out || '<p>Nobody’s booked to play right now. Stars from the helicopter play three holes every so often once your course rating reaches ' + V.RULES.rating + '.</p>';
  }
  function paint(root) { for (const c of root.querySelectorAll('canvas[data-star]')) portrait(c, c.dataset.star, 6) }
  return Object.freeze({ chip, html, paint, portrait });
})();
