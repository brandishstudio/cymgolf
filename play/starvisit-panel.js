(window.FairBuild||={})['starvisit-panel.js']='sig9003';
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
  let el = null, shown = '', followed = false;
  // hide is true whenever something else owns the screen.
  function chip({ G, hide, following, onOpen, onFollow, onClose }) {
    const v = G.visits.status(), show = v && !hide && !(v.stage === 'booked' && v.seen);
    document.body.classList.toggle('star-chip', !!show); if (!show) { if (el) el.hidden = true; return }
    if (!el) {
      el = document.createElement('div'); el.id = 'star-chip'; el.className = 'guide-chip site-chip star-visit'; el.setAttribute('role', 'status');
      el.innerHTML = '<canvas width="68" height="84" aria-hidden="true"></canvas><span><b></b><small></small></span><button type="button" class="sv-go"></button><button type="button" class="sv-x" aria-label="Dismiss">×</button>'; document.body.append(el);
      el.querySelector('.sv-go').onclick = () => { G.visits.status()?.stage === 'booked' ? onOpen() : onFollow() }; el.querySelector('.sv-x').onclick = onClose;
    }
    el.hidden = false; const key = [v.star, v.stage, v.text, following].join('|'); if (key === shown) return; shown = key;
    portrait(el.querySelector('canvas'), v.star); el.querySelector('b').textContent = v.name; el.querySelector('small').textContent = v.text;
    const go = el.querySelector('.sv-go'); go.textContent = v.stage === 'booked' ? 'Pick a hole' : following ? 'Stop following' : 'Follow'; el.querySelector('.sv-x').hidden = v.stage !== 'booked';
  }
  // The page behind Pick a hole. Each hole shows what this star cares about.
  function html(G) {
    const v = G.visits.book.visit, s = G.s, log = G.visits.book.log; let out = '';
    if (v) {
      const p = V.PLAY[v.star], star = window.FairStars[v.star], plans = G.feedback.survey.holes(), open = v.status === 'booked';
      out += '<section class="sv-top"><canvas data-star="' + v.star + '" width="120" height="132" aria-hidden="true"></canvas><div><h3>' + esc(star.name) + '</h3><p class="sv-tag">' + esc(star.tag) + '.</p><p>' + (open ? 'Plays three holes ' + G.visits.when(v) + '. ' : '') + cap(p.they) + ' cares about ' + p.cares + '.</p></div></section>';
      if (open) {
        out += '<p class="sv-route">' + (v.pick ? 'You picked hole ' + v.pick + '. ' + cap(p.they) + '’ll play ' : 'If you don’t choose, ' + p.they + '’ll play ') + '<b>' + V.named(v.route) + '</b>.</p><div class="sv-holes">';
        for (const h of s.holes) {
          const hurt = G.disasters.condition(h.id) > 0, shut = G.disasters.closed(h.id), wild = G.away.left(h.id) > .1;
          const note = shut ? 'Closed' : hurt ? 'Damaged' : wild ? 'Overgrown' : v.star === 'dot' ? Math.round(plans[h.id - 1].walk * G.YARDS / 5) * 5 + ' yd walk' : v.star === 'magnus' ? h.yards + ' yd' : (x => x >= 82 ? 'Strong' : x >= 68 ? 'Fine' : 'Weak')(G.visits.quality(h).value);
          out += '<button type="button" data-star-hole="' + h.id + '" class="' + (v.pick === h.id ? 'on' : v.route.includes(h.id) ? 'in' : '') + '" aria-pressed="' + (v.pick === h.id) + '"' + (shut ? ' disabled' : '') + '><b>' + h.id + '</b><span>Par ' + h.par + '</span><small class="' + (hurt || wild || note === 'Weak' ? 'bad' : '') + '">' + note + '</small></button>';
        }
        out += '</div><div class="actions">' + (v.pick ? '<button class="secondary" data-star-hole="0">Let ' + p.them + ' choose</button>' : '') + '<button class="primary yellow" data-dialog="close">Done</button></div>';
      } else out += '<p>' + esc(G.visits.status()?.text || '') + '.</p>';
    }
    const photos = window.FairStarPhoto.list(G); if (photos.length) out += '<h3>Signed photos</h3><div class="sv-photos">' + photos.map(([id, p]) => '<figure><canvas data-photo="' + id + '" width="360" height="440" role="img" aria-label="Signed photo of ' + esc(window.FairStars[id].name) + '"></canvas><figcaption><b>' + esc(window.FairStars[id].name) + '</b><small>Hole ' + p.hole + ', day ' + p.day + '</small></figcaption></figure>').join('') + '</div>';
    if (log.length) out += '<h3>Verdicts so far</h3>' + log.slice(0, 8).map(e => '<article class="sv-past ' + e.result + '"><h4>' + esc(e.name) + ' <small>Day ' + e.day + ', ' + V.named(e.holes) + '</small></h4><p><b>' + V.WORD[e.result] + '.</b> “' + esc(e.quote) + '”</p>' + (e.result === 'loved' ? '' : '<p>' + esc(e.worst) + ' ' + esc(e.fix) + '</p>') + '</article>').join('');
    return out || '<p>Nobody’s booked to play right now. Stars from the helicopter play three holes every so often once your course rating reaches ' + V.RULES.rating + '.</p>';
  }
  function paint(root) { for (const c of root.querySelectorAll('canvas[data-star]')) portrait(c, c.dataset.star, 6) }
  return Object.freeze({ chip, html, paint, portrait });
})();
