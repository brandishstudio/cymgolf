(window.FairBuild||={})['finale.js']='sig196';
/* How a televised open ends. When the last group is on its final green the clock stops and asks whether you want to watch;
   then the camera stays on the green until the last putt drops, and the clock stops again for the trophy. The rules for
   when it stops are in tvday.js and the people on the lawn are in broadcast.js (ceremony). Nothing here changes a score. */
window.FairFinale = (() => {
  'use strict';
  const LENGTH = 10.5, safe = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const B = () => window.FairBroadcast, last = n => String(n).trim().split(/\s+/).at(-1);
  const WORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const words = v => v === 0 ? 'Even par' : (() => { const n = WORD[Math.abs(v)] || String(Math.abs(v)); return n[0].toUpperCase() + n.slice(1) + (v < 0 ? ' under' : ' over') })();
  // What gets said while the trophy changes hands: on the way in, at the handover, and by the winner.
  const IN = [n => ['Bev', 'And here comes ' + n + '. Look at that walk!'], n => ['Bev', n + ', everybody! Make some room, please!'], n => ['Chip', 'There’s ' + n + '. Same walk as this morning. Better reason for it.']];
  const GUS = ['Here you go. I polished it twice.', 'Careful, it’s heavier than it looks. So is my heart.', 'Well played. You missed every one of my flower beds.', 'It comes with a stand. I’m still looking for the stand.'];
  const WON = ['I’d like to thank the driving range.', 'I’m going to eat cereal out of this.', 'Is this on television? Hi, Mom.', 'I honestly thought I was in fourth.', 'My knees would like to say a few words.'];
  const TIED = ['We’ll share it. I get weekends.', 'You take the lid. I’ll take the rest.', 'So whose car is it going in?'];
  const OWN = { rick: 'I told you all I was having an off year.', steve: 'Steve says thank you.', vincent: 'I knew the camera would find me eventually.' };
  let since = 0, H, dlg, strip, show = null, speed = null, sunk = new Map(), stamp = '';
  const S = () => H.G.s, event = () => S().business?.history?.[0];
  const champs = e => { const best = Math.min(...e.field.map(r => r.strokes)); return e.field.filter(r => r.strokes === best).sort((a, b) => a.guest - b.guest) };
  const names = (list, short) => { const n = list.map(r => short ? last(r.name) : r.name); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0] };

  function setup(host) {
    H = host; dlg = document.querySelector('#finale-card');
    dlg.addEventListener('cancel', e => { e.preventDefault(); if (dlg.dataset.is === 'result') close() });
    dlg.addEventListener('click', e => {
      const act = e.target.closest('[data-finale]')?.dataset.finale; if (!act) return; H.sound('click');
      if (act === 'watch' || act === 'skip') { dlg.close(); H.G.tv.answer(act === 'watch'); if (act === 'watch') watch(); H.update() }
      else if (act === 'again') { dlg.close(); present() }
      else close();
    });
  }
  function open(is, html) { dlg.dataset.is = is; dlg.innerHTML = html; dlg.showModal(); dlg.querySelector('.primary').focus({ preventScroll: true }) }
  const slow = () => { const s = S(); if (speed == null) speed = s.speed; s.speed = 1; s.paused = false };
  function watch() { slow(); since = performance.now(); H.clear(); H.follow() }
  // The last green plays slowly, after a moment to find the ball. The player only gets to see it once.
  const pace = () => S().business?.active?.finale !== 'watch' || S().round ? 1 : performance.now() - since < 1800 ? 0 : .42;
  function offer() {
    const f = H.G.tv.final(); if (!f) { H.G.tv.answer(false); return }
    open('offer', '<span class="mc-tag">Televised open</span><h2 id="fin-heading">' + (f.solo ? 'The last putt' : 'The last group is on the green') + '</h2><p>' + safe(f.text) + '</p><div class="op-actions"><button class="primary" data-finale="watch">Watch the finish</button><button class="secondary" data-finale="skip">Skip to the result</button></div>');
  }
  function present() {
    const at = B().podium(H.G); if (!at || !B().live(S())) { result(); return } slow(); H.clear();
    const e = event(), won = champs(e), n = e.id || 0, pick = (list, k) => list[(n * 7 + k) % list.length];
    show = { at: null, cheered: false, e, won, lines: [pick(IN, 1)(names(won, won.length > 1)), ['Gus', pick(GUS, 2)], [last(won[0].name), won.length > 1 ? pick(TIED, 3) : OWN[won[0].regular] || pick(WON, 3)]] };
    H.look(at);
  }
  function result() {
    stop(); const e = event(), won = champs(e), rest = B().leaders(e), v = B().score(won[0]), next = rest.find(r => !won.includes(r)), by = next ? B().score(next) - v : 0, net = Math.round(H.G.club.eventNet(e));
    open('result', '<span class="mc-tag">Final</span><h2 id="fin-heading">' + safe(names(won, won.length > 2)) + (won.length > 1 ? ' share the open!' : ' wins the open!') + '</h2><p>' + words(v) + (won.length > 1 ? ', and nobody could split them.' : by > 0 ? ', ' + (by === 1 ? 'one shot' : (WORD[by] || by) + ' shots') + ' clear of the field.' : '.') + '</p>' +
      '<ol class="fin-board">' + rest.slice(0, 5).map(r => '<li' + (won.includes(r) ? ' class="on"' : '') + '><span>' + safe(r.name) + '</span><b>' + B().par(B().score(r)) + '</b></li>').join('') + '</ol>' +
      '<p>The club ' + (net >= 0 ? 'made' : 'lost') + ' <b>' + H.G.money(Math.abs(net)) + '</b> on the tournament.</p>' +
      '<div class="op-actions"><button class="primary" data-finale="close">Back to the course</button>' + (B().live(S()) && !S().night ? '<button class="secondary" data-finale="again">' + (e.finale === 'skip' ? 'See the trophy' : 'See it again') + '</button>' : '') + '</div>');
  }
  function stop() { show = null; B().presenting(null); if (strip) strip.hidden = true; document.body.classList.remove('on-stage') }
  function close() { dlg.close(); stop(); if (speed != null) S().speed = speed; speed = null; H.G.tv.finish(); H.back(); H.update() }

  // The crowd, for whoever is on camera: clapping for par or better, a roar for an eagle or the putt that ends it.
  function crowd(watching) {
    const s = S(), e = s.business?.active; if (e?.kind !== 'televised') { sunk.clear(); return }
    for (const g of s.guests) {
      if (g.eventId !== e.id) continue; // The last moment of the roll, just as it reaches the cup.
      const down = !!g.sunk && g.phase === 'shot' && g.wait <= 1 && H.G.phaseProgress > .78, was = sunk.get(g.id); sunk.set(g.id, down); if (was !== false || !down || watching !== g.id && !(watching && e.finale === 'watch')) continue;
      const h = s.holes[g.hole], over = h ? g.swings + (g.fieldNotes?.penalties || 0) - h.par : 9, end = e.finale === 'watch' && !s.guests.some(x => x.eventId === e.id && !x.sunk && !(e.field.find(r => r.guest === x.id)?.cards.length >= e.holes));
      if (end || over <= -2) H.play('cheer'); else if (over <= 0 || e.finale === 'watch') H.play('clap');
    }
  }
  function draw(T) {
    if (!strip) {
      strip = document.createElement('div'); strip.id = 'tv-stage'; strip.className = 'tv-bar'; strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', 'Trophy presentation');
      strip.innerHTML = '<i>Live 19</i><div><p class="tv-who"><b></b><em></em><span>Champion</span></p><p class="tv-say" aria-live="polite"></p></div><button type="button">Skip</button>'; strip.querySelector('button').onclick = () => { H.sound('click'); result() }; document.body.append(strip);
    }
    const [who, text] = show.lines[T < 3.6 ? 0 : T < 6 ? 1 : 2], key = show.e.id + who + text; strip.hidden = false; document.body.classList.add('on-stage'); if (key === stamp) return; stamp = key;
    strip.querySelector('.tv-who b').textContent = names(show.won, show.won.length > 1); strip.querySelector('em').textContent = B().par(B().score(show.won[0])); strip.querySelector('.tv-who span').textContent = show.won.length > 1 ? 'Co-champions' : 'Champion'; strip.querySelector('.tv-say').innerHTML = '<b>' + safe(who) + ':</b> ' + safe(text);
  }
  // Trees in front of the trophy, or the last green, fade so they don't hide it.
  function onStage(view, ground) {
    if (!H || view.snapshotting) return null; const e = S().business?.active, spot = (show || dlg.open && dlg.dataset.is === 'result') && B().live(S()) && B().podium(H.G); if (spot) return [{ ...ground(spot.x, spot.y), wide: 34 }];
    const g = e?.finale === 'watch' && S().guests.find(g => g.eventId === e.id && !g.sunk); return g ? [{ ...ground(S().holes[g.hole].pin.x, S().holes[g.hole].pin.y), wide: 26 }] : null;
  }
  // Every frame. `free` is true when nothing else is on the screen; `watching` is the golfer on camera, if Watch live is on.
  function frame(now, free, watching) {
    const hold = H.G.tv?.hold(); crowd(watching);
    if (show) {
      if (hold !== 'trophy') { stop(); return } if (show.at == null) { if (!free) return; show.at = now; stamp = '' }
      const T = (now - show.at) / 1000; B().presenting(T); draw(T); if (!show.cheered && T > B().HANDOVER) { show.cheered = true; H.play('cheer') } if (T > LENGTH && free) result(); return;
    }
    if (!hold || !free || dlg.open) return;
    if (hold === 'offer') { if (watching) { H.G.tv.answer(true); since = performance.now() - 900; slow(); H.follow() } else offer() }
    else if (S().night || !B().live(S()) || event().finale === 'skip') result(); else present();
  }
  return Object.freeze({ setup, frame, pace, onStage, get showing() { return !!show } });
})();
