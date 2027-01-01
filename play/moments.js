(window.FairBuild||={})['moments.js']='sig197';
// Smaller celebrations. Cards pause the game in a compact centered panel; toasts slide in at the
// top and go away by themselves. Each has a little animated pixel picture drawn here.
(() => {
  const esc = t => String(t ?? '').replace(/[&<>"]/g, '');
  const yd = n => Math.round(n || 0).toLocaleString('en-US');
  const scoreWord = (strokes, par) => ({ '-3': 'Albatross', '-2': 'Eagle' })[strokes - par] || (strokes - par < -3 ? 'Condor' : 'Eagle');
  const DEFS = {
    firstBusiness: { tag: 'Five holes open', title: () => 'Open your first business',
      line: d => d.both ? 'Pick one to start with. The other can open any time, in Club operations.' : 'You have room for one now. The other can open at seven holes.', button: 'Decide later' },
    firstSponsor: { tag: 'Six holes open', title: d => esc(d.sponsor || 'A local business') + ' wants a sign',
      line: d => 'They’ll pay ' + esc(d.fee || '$300') + ' to put their name on hole ' + (d.hole || 1) + '’s tee for seven days.', button: 'Not now' },
    secondBusiness: { title: () => 'Room for more business', line: d => d.both ? 'The pro shop and the grill can both open now, in Club operations.' : (d.first === 'grill' ? 'The pro shop' : 'The clubhouse grill') + ' can open now, in Club operations.' },
    eightHoles: { tag: 'Eight holes open', title: () => 'One more hole to go',
      line: () => 'Nine holes brings your course rating, tournaments, a sponsor for every tee and the choice between a public course and a private club.', button: 'Let’s finish it' },
    thirteen: { tag: 'Thirteen holes', title: () => 'Thirteen holes and growing',
      line: d => 'Your course now runs ' + yd(d.yards) + ' yards. Five more and you have a full 18.', button: 'Keep building' },
    twentyseven: { tag: 'Second course', title: () => 'Your second course is open!',
      line: () => 'Holes 19 to 27 have their own tee sheet now, so two groups can start at once. Nine more holes make it a full 36.', button: 'Keep building' },
    rating60: { tag: 'Course rating', title: () => 'Your course is rated 60',
      line: () => 'Golfers are starting to talk. Keep an eye on the Next move in your rating panel to climb toward 80.', button: 'Nice' },
    rating80: { tag: 'Course rating', title: () => 'Rated 80 and climbing',
      line: () => 'This is a course people drive across town for. The last stretch to 100 is about polish.', button: 'Nice' },
    rating90: { tag: 'Course rating', title: () => 'A 90-rated course!',
      line: () => 'Only the details stand between you and a perfect 100. Gus is already polishing the flagsticks.', button: 'Almost there' },
    tournament: { tag: 'Tournament', title: () => 'Your first tournament is in the books',
      line: d => (d.winners?.length ? esc(d.winners.join(' and ')) + (d.winners.length > 1 ? ' tied for first' : ' took the trophy') : 'A winner is crowned') + ' at the ' + esc(d.name || 'tournament') + '. The scorecards are already framed in the clubhouse.', button: 'Great' },
    vote: { tag: 'Member vote', title: d => 'The vote ' + (d.passed ? 'passed' : 'failed') + ', ' + d.yes + ' to ' + d.no,
      line: d => (d.passed ? 'Your members put up $' + yd(d.amount) + ' for ' + esc(d.name) + '. The money’s in your club funds, ' + (d.short ? 'and you need $' + yd(d.short) + ' more to pay for it.' : 'so it’s time to spend it.')
        : 'Your members turned down $' + yd(d.amount) + ' for ' + esc(d.name) + '. Happier members say yes more often.') + ' The next vote can open on day ' + d.next + '.', button: d => d.accept ? 'Later' : d.passed ? 'Great' : 'Got it' },
    ace: { tag: 'Hole in one', title: d => 'Hole in one on hole ' + d.hole + '!',
      line: d => (d.yards ? yd(d.yards) + ' yards, ' : '') + 'one swing, straight in the cup. Drinks are on you at the clubhouse.', button: 'Unbelievable' },
    firstHole: { title: () => 'First hole played', line: d => 'You holed out on hole ' + d.hole + ' in ' + d.strokes + '.' },
    eagle: { title: d => scoreWord(d.strokes, d.par) + ' on hole ' + d.hole + '!', line: d => d.strokes + ' on a par ' + d.par + '. That one goes on the wall.' },
    profit: { title: () => 'Your first profitable day', line: d => 'Day ' + d.day + ' closed ' + (d.net > 0 ? '$' + yd(d.net) + ' ' : '') + 'in the black.' },
    visits100: { title: () => '100 golfers welcomed', line: () => 'Word is getting around. Keep the tee sheet moving.' },
    visits1000: { title: () => '1,000 golfers welcomed', line: () => 'A thousand rounds started at your club.' },
    firstRepair: { title: () => 'Back in business', line: d => 'Your first disaster is fully repaired' + (d.hole ? ' on hole ' + d.hole : '') + '. The crew earned a long lunch.' },
    unlocked: { title: d => 'New: ' + esc(d.names), line: d => (d.many ? 'You can build them' : 'You can build it') + ' now, under Place facilities.' },
    repaired: { title: d => 'Hole ' + d.hole + ' is repaired', line: d => (d.cost ? 'The bill came to $' + yd(d.cost) + '. ' : '') + 'It’s open for play again.' },
    weekly: { title: () => 'This week’s goal', line: d => esc(d.text.replace(/ this week$/, '')) + ' in ' + d.days + ' days for $' + yd(d.amount) + '.' },
    rescueJob: { title: d => 'Rescue plan: ' + esc(d.job), line: d => 'That’s ' + d.points + ' points back on the course rating. ' + d.left + (d.left === 1 ? ' job' : ' jobs') + ' to go.' },
    weeklyDone: { title: d => 'Weekly goal done: $' + yd(d.amount), line: d => 'It’s in club funds. The committee sets the next one on day ' + d.next + '.' },
    opened: { title: d => esc(d.name) + ' is open', line: d => d.small ? 'The crew has packed up. That was quick.' : 'The crew has packed up and the doors are open.' + (d.points ? ' It’s worth ' + d.points + (d.points === 1 ? ' point' : ' points') + ' in your course rating.' : '') + (d.kind === 'lodge' ? ' Golfers can start and finish rounds there.' : '') },
    upgraded: { title: d => esc(d.name) + ' is finished', line: d => esc(d.at) + (d.top ? ' has everything now. Nobody can say you held back.' : ' has one more upgrade to go.') },
    critic: { tag: 'The Back Nine Review', title: d => d.gained && !d.lost ? (d.gained === 1 ? 'You won ' + esc(d.results.find(r => r.won && !r.had)?.award) : 'You won ' + d.gained + ' awards') : d.gained ? 'You won some and lost some' : d.lost === 1 ? 'You lost ' + esc(d.results.find(r => !r.won && r.had)?.award) : 'You lost ' + d.lost + ' awards',
      line: d => '<span class="mc-critic">' + d.results.map(r => '<span class="' + (r.won ? 'won' : r.had ? 'lost' : '') + '"><b>' + esc(r.award) + '</b><em>' + r.mine + ' to ' + r.theirs + '</em><small>' + (!r.club ? r.won ? 'The first club ever to win it' : 'Nobody has ever won it' : (r.won ? r.had ? 'Kept it from ' : 'Beat ' : r.had ? 'Lost it to ' : 'Stays with ') + esc(r.club)) + '. “' + esc(r.says) + '”</small></span>').join('') + '</span>', button: 'See you next time' },
    criticPass: { title: () => 'The critic came by', line: d => { const w = d.results.filter(r => r.won).length; return w === d.results.length ? 'You kept ' + (w === 1 ? 'your award.' : 'all ' + w + ' awards he checked.') : w ? 'You kept ' + w + ' and missed ' + (d.results.length - w) + '. See Facilities for his notes.' : 'No awards this time. See Facilities for his notes.' } },
    starcoming: { title: d => esc(d.name) + (d.back ? ' is coming back' : ' is coming to play'), line: d => (d.back ? 'You fixed it. ' : '') + 'Three holes, ' + esc(d.when) + '. You can pick one of them.' },
    tvsoon: { title: d => d.stage === 'booked' ? 'We’re going to be on television' : d.stage === 'eve' ? 'The trucks are here' : 'TV day', line: d => d.stage === 'booked' ? 'Channel 19 shows the open on day ' + d.day + '. You have two days to get the place ready.' : d.stage === 'eve' ? 'Channel 19 is setting up. ' + (d.ready >= 4 ? 'The club is ready.' : d.ready + ' of 4 jobs on your list are done.') : 'The open tees off at 9:00 AM, and the course is theirs until it’s over.' },
    verdict: { tag: d => esc(d.name) + '’s verdict', title: d => (d.before ? 'Second look: ' : '') + window.FairStarVisit.WORD[d.result],
      line: d => '<q class="mc-quote">' + esc(d.quote) + '</q><span class="mc-critic mc-verdict"><span class="won"><b>Best thing</b><small>' + esc(d.best) + '</small></span><span class="lost"><b>' + (d.result === 'loved' ? 'One small thing' : 'What hurt most') + '</b><small>' + esc(d.worst) + (d.result === 'loved' ? '' : ' ' + esc(d.fix)) + '</small></span></span>' +
        '<span class="mc-gain">' + (d.photo === 'new' ? 'A signed photo is going up in the clubhouse. ' : d.photo ? 'The photo in the clubhouse gets a new signature. ' : '') + (d.gain ? d.gain.members != null ? d.gain.members.n > 0 ? 'Word gets around. ' + (['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][d.gain.members.n] || d.gain.members.n) + (d.gain.members.n === 1 ? ' person wants' : ' people want') + ' to join the club.' : 'Word gets around, but your club is already drawing everyone it can.'
          : d.gain.crowd > 0 ? 'About ' + d.gain.crowd + '% more golfers want to play here through day ' + d.gain.to + '.' + (d.gain.others ? ' With everything else you have going, that’s ' + d.gain.all + '% in all.' : '') : 'You’re already drawing as many extra golfers as word of mouth can bring.'
          : (d.result === 'mixed' ? 'No harm done, and the tip’s the same.' : 'It costs you nothing, and the tip’s the same.') + (d.again ? ' Fix that and ' + window.FairStarVisit.PLAY[d.star].they + '’ll come back for another look.' : '')) + '</span>', button: d => d.result === 'loved' ? 'Told you' : d.result === 'mixed' ? 'Fair enough' : 'Noted' },
    paidoff: { title: d => (d.many ? 'The snack huts have' : esc(d.name) + ' has') + ' paid for ' + (d.many ? 'themselves' : 'itself'), line: d => 'It took ' + d.days + (d.days === 1 ? ' day' : ' days') + ' to earn back $' + yd(d.price) + '. From here on it’s profit.' },
    campaign: { title: d => esc(d.name) + ' results', line: d => esc(d.line) + ' The rest is on the Marketing page.' },
    award: { title: d => '$' + yd(d.amount) + ' from the club committee', line: d => d.names.length > 1 ? 'You finished ' + d.names.length + ' objectives.' : 'Objective complete: ' + esc(d.names[0]) + '.' },
    results: { title: d => esc(d.name) + ' is over', line: d => esc(d.winners.join(' and ')) + (d.winners.length > 1 ? ' tied for first. ' : ' won. ') + 'The club ' + (d.net >= 0 ? 'made' : 'lost') + ' $' + yd(Math.abs(d.net)) + '.' },
    members50: { title: () => '50 members strong', line: () => 'Your private club just signed its 50th member.' }
  };
  const ICON = { firstBusiness: 'coins', firstSponsor: 'land', secondBusiness: 'coins', eightHoles: 'land', thirteen: 'land', twentyseven: 'land', rating60: 'badge', rating80: 'badge', rating90: 'badge', tournament: 'trophy', vote: 'card', unlocked: 'coins', repaired: 'wrench', results: 'trophy', award: 'coins', weekly: 'trophy', rescueJob: 'trophy', upgraded: 'wrench', verdict: 'star', starcoming: 'star', tvsoon: 'star', critic: 'trophy', criticPass: 'trophy', weeklyDone: 'coins', paidoff: 'coins', opened: 'wrench', campaign: 'crowd', ace: 'ace',
    firstHole: 'cup', eagle: 'bird', profit: 'coins', visits100: 'crowd', visits1000: 'crowd', firstRepair: 'wrench', members50: 'card' };

  // Tiny pixel pictures, drawn each frame at logical size w × h.
  function art(c, kind, t, w, h, d) {
    const px = (x, y, col, s = 1, s2 = s) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), s, s2) };
    const cx = w / 2, cy = h / 2;
    const sparkle = (x, y, p) => { const a = (Math.sin(t * .15 + p) + 1) / 2; if (a > .6) { px(x, y, '#fff3c4'); px(x - 1, y, '#f5d06b'); px(x + 1, y, '#f5d06b'); px(x, y - 1, '#f5d06b'); px(x, y + 1, '#f5d06b') } };
    const flag = (x, y) => { px(x, y - 14, '#f4efdc', 1, 14); for (let i = 0; i < 6; i++) { const wv = Math.round(Math.sin(t * .25 + i * .8) * (i / 6) * 1.6); px(x + 1 + i, y - 14 + wv, i % 2 ? '#c0392b' : '#d9534a', 1, 4 - Math.floor(i / 3)) } };
    const green = (x, y, rw = 14, rh = 5) => { c.fillStyle = '#7cc35a'; c.beginPath(); c.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#9ad672'; c.beginPath(); c.ellipse(x - 2, y - 1, rw * .6, rh * .5, 0, 0, Math.PI * 2); c.fill() };
    if (kind === 'cup' || kind === 'ace') {
      green(cx, cy + 9, kind === 'ace' ? 22 : 15, kind === 'ace' ? 7 : 5);
      px(cx - 1, cy + 8, '#1d2a20', 3, 2); flag(cx + 1, cy + 8);
      const loop = 90, u = t % loop;
      if (u < 46) { const f = u / 46, sx = kind === 'ace' ? -w * .45 : -16, x = cx + sx * (1 - f), y = cy + 8 - Math.sin(f * Math.PI) * (kind === 'ace' ? 22 : 12); px(x - 1, y - 1, '#22331f', 4, 4); px(x, y, '#ffffff', 2, 2) }
      else if (u < 60) { const b = (u - 46) / 14; px(cx - 1, cy + 6 + b * 2, '#ffffff', 2, 2) }
      else for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = (u - 60) * .5; px(cx + Math.cos(a) * r, cy + 6 + Math.sin(a) * r * .6, i % 2 ? '#f5d06b' : '#fff3c4') }
      if (kind === 'ace') { const p = (Math.sin(t * .12) + 1) / 2; c.fillStyle = '#f1d48a'; c.font = 'bold 10px monospace'; c.textAlign = 'center'; c.fillText('ACE', cx, 11 + p * 2) }
    } else if (kind === 'bird') {
      const y = cy - 2 + Math.sin(t * .08) * 3, x = cx + Math.sin(t * .03) * 6;
      c.fillStyle = '#9fd0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(Math.round(w * .15 + Math.sin(t * .01) * 4), Math.round(h * .7), 10, 2); c.fillRect(Math.round(w * .7), Math.round(h * .25), 8, 2);
      c.save(); c.translate(Math.round(x), Math.round(y + 7)); c.scale(2, 2); window.FairAnimals.draw(c, 0, 0, { animal: 'eagle', heading: .35, moving: true, cycle: t / 40, look: 0, flick: 0 }); c.restore();
      sparkle(cx - 14, cy - 8, 0); sparkle(cx + 15, cy + 6, 2);
    } else if (kind === 'coins') {
      for (let i = 0; i < 4; i++) { px(cx - 10, cy + 8 - i * 3, '#a8761c', 9, 3); px(cx - 10, cy + 8 - i * 3, '#e8b93f', 9, 2) }
      for (let i = 0; i < 2; i++) { px(cx + 1, cy + 8 - i * 3, '#a8761c', 9, 3); px(cx + 1, cy + 8 - i * 3, '#e8b93f', 9, 2) }
      const f = Math.abs(Math.sin(t * .1)), y = cy - 8 - Math.abs(Math.sin(t * .05)) * 4, wd = Math.max(1, Math.round(8 * f));
      px(cx + 6 - wd / 2, y, '#e8b93f', wd, 8); if (wd > 3) px(cx + 6 - wd / 2 + 1, y + 1, '#fbe39a', 1, 6);
      const a = (t * .5) % 10; px(cx - 14, cy - 2 - a, '#3e7a3a', 1, 6); px(cx - 15, cy - 1 - a, '#3e7a3a', 3, 1); px(cx - 16, cy - a, '#3e7a3a', 5, 1);
    } else if (kind === 'crowd') {
      const cols = ['#c0392b', '#2f5a86', '#3e7a3a', '#e8b93f', '#8e5aa8'];
      for (let i = 0; i < 5; i++) { const x = cx - 16 + i * 8, hop = Math.max(0, Math.sin(t * .15 + i * 1.3)) * 3, y = cy + 6 - hop;
        px(x, y - 9, '#f0c8a0', 3, 3); px(x - 1, y - 6, cols[i], 5, 5); px(x, y - 1, '#2a2a2a', 1, 3); px(x + 2, y - 1, '#2a2a2a', 1, 3);
        if (Math.sin(t * .15 + i * 1.3) > .5) px(x + 4, y - 9, '#f0c8a0', 1, 3) }
      sparkle(cx - 18, cy - 10, 1); sparkle(cx + 18, cy - 8, 3);
    } else if (kind === 'wrench') {
      c.save(); c.translate(cx, cy); c.rotate(Math.sin(t * .1) * .5);
      c.fillStyle = '#9aa7ad'; c.fillRect(-2, -10, 4, 16); c.fillRect(-5, -13, 10, 4); c.fillStyle = '#d7dee2'; c.fillRect(-1, -9, 1, 14); c.fillStyle = '#1d2a20'; c.fillRect(-1, -13, 2, 2); c.restore();
      sparkle(cx - 10, cy - 8, 0); sparkle(cx + 11, cy - 4, 1.5); sparkle(cx + 6, cy + 9, 3);
    } else if (kind === 'card') {
      const y = cy - 7 + Math.sin(t * .07) * 1.5; px(cx - 13, y, '#1f3d2c', 26, 16); px(cx - 12, y + 1, '#2c5a3e', 24, 14); px(cx - 9, y + 4, '#e8b93f', 5, 5);
      px(cx - 2, y + 4, '#c9d3bf', 10, 1); px(cx - 2, y + 7, '#c9d3bf', 7, 1); const g = (t * .6) % 40 - 8; if (g > -2 && g < 26) px(cx - 12 + g, y + 1, 'rgba(255,255,255,.45)', 2, 14);
      sparkle(cx + 15, cy - 9, 0); sparkle(cx - 16, cy + 8, 2);
    } else if (kind === 'trophy') {
      for (let i = 0; i < 10; i++) { const x = 6 + i * (w - 12) / 9, y = 6 + Math.sin(i / 9 * Math.PI) * 6 + Math.sin(t * .12 + i) * 1; px(x - 2, y, ['#d9534a', '#f4efdc', '#2f5a86'][i % 3], 4, 4); px(x - 1, y + 4, ['#d9534a', '#f4efdc', '#2f5a86'][i % 3], 2, 2) }
      const y = cy + 2 + Math.round(Math.sin(t * .07) * 1.5);
      px(cx - 6, y + 9, '#a8761c', 13, 3); px(cx - 4, y + 7, '#e8b93f', 9, 2); px(cx - 1, y + 3, '#e8b93f', 3, 4); px(cx - 7, y - 9, '#e8b93f', 15, 9); px(cx - 6, y, '#e8b93f', 13, 2);
      px(cx - 10, y - 8, '#a8761c', 3, 1); px(cx - 10, y - 8, '#a8761c', 1, 5); px(cx + 8, y - 8, '#a8761c', 3, 1); px(cx + 10, y - 8, '#a8761c', 1, 5); px(cx - 5, y - 8, '#fbe39a', 2, 7);
      sparkle(cx - 16, cy + 6, 0); sparkle(cx + 17, cy + 2, 2);
    } else if (kind === 'land') {
      const grow = Math.min(1, (t % 160) / 60), gw = 30 + grow * 26, gh = 14 + grow * 10;
      c.fillStyle = '#7cc35a'; c.beginPath(); c.moveTo(cx, cy - gh / 2); c.lineTo(cx + gw / 2, cy); c.lineTo(cx, cy + gh / 2); c.lineTo(cx - gw / 2, cy); c.closePath(); c.fill();
      c.fillStyle = '#9ad672'; c.beginPath(); c.moveTo(cx, cy - 7); c.lineTo(cx + 15, cy); c.lineTo(cx, cy + 7); c.lineTo(cx - 15, cy); c.closePath(); c.fill();
      for (const [sx, sy] of [[0, -gh / 2], [gw / 2, 0], [0, gh / 2], [-gw / 2, 0]]) { px(cx + sx, cy + sy - 6, '#f4efdc', 1, 6); px(cx + sx + 1, cy + sy - 6, '#e07a2a', 2, 2) }
      flag(cx + 3, cy + 2);
    } else if (kind === 'star') {
      // The visitor on a strip of grass, taking it the way they'd take it.
      c.fillStyle = '#4f8a3c'; c.fillRect(0, h - 12, w, 12); c.fillStyle = '#66a34b'; for (let i = -1; i < w / 12; i += 2) c.fillRect(i * 12 + 4, h - 12, 12, 12);
      const cheer = d.result === 'loved' && window.FairStars[d.star].cheer !== 'none', big = h > 40 ? 2 : 1; c.save(); c.translate(cx, h - 6); c.scale(big, big);
      window.FairGolfArt.draw(c, 'star', 0, 0, 1, 0, cheer ? { action: 'cheer', heading: .5, phase: (t % 130) / 130, star: d.star } : { action: 'walk', amp: 0, carry: false, heading: d.result === 'not' ? 2.6 + Math.sin(t * .03) * .2 : .5 + Math.sin(t * .03) * .4, phase: 0, star: d.star }); c.restore();
      if (d.result === 'loved') { sparkle(cx - 26, 14, 0); sparkle(cx + 27, 10, 2) }
    } else if (kind === 'badge') {
      const r = 15 + Math.sin(t * .08) * .8; c.fillStyle = '#a8761c'; c.beginPath(); c.arc(cx, cy, r + 2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1f3d2c'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f1d48a'; c.font = 'bold 13px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(d?.rating || 80), cx, cy + 1);
      const stars = { 60: 3, 80: 4, 90: 5 }[d?.rating] || 3;
      for (let i = 0; i < stars; i++) { const a = -Math.PI / 2 + (i - (stars - 1) / 2) * .42, x = cx + Math.cos(a) * (r + 7), y = cy + Math.sin(a) * (r + 7), on = (t / 12) % (stars + 4) > i; px(x - 1, y, on ? '#f5d06b' : '#55613f', 3, 1); px(x, y - 1, on ? '#f5d06b' : '#55613f', 1, 3) }
      sparkle(cx - 22, cy + 8, 1); sparkle(cx + 22, cy + 10, 3);
    }
  }
  function run(canvas, kind, w, h, d) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    canvas.width = w; canvas.height = h; const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false;
    let t = 0, alive = true;
    const next = window.FairMilestone.pacer(() => loop());
    const loop = () => { if (!alive || !canvas.isConnected) return; c.clearRect(0, 0, w, h); art(c, kind, t, w, h, d); t++; if (!reduce) next() };
    if (reduce) t = 40; loop(); return () => { alive = false };
  }
  // Centered card. The game stays paused until it's closed.
  function card(dialog, data, onClose) {
    const def = DEFS[data.id]; if (!def) return onClose();
    dialog.innerHTML = '<div class="mc-art"><canvas aria-hidden="true"></canvas></div><div class="mc-body"><div class="mc-tag">' + (typeof def.tag === 'function' ? def.tag(data) : def.tag) + (data.preview ? ' · Preview' : '') + '</div>' +
      '<h2 id="mc-heading">' + def.title(data) + '</h2><p>' + def.line(data) + '</p>' +
      (data.choices ? '<div class="mc-choices">' + data.choices.map(o => '<button class="mc-choice" data-pick="' + o.id + '"' + (o.off ? ' disabled' : '') + '><b>' + esc(o.label) + '</b><span>' + esc(o.price) + '</span><small>' + esc(o.note) + '</small></button>').join('') + '</div>' : '') +
      '<button class="' + (data.choices || data.accept ? 'secondary' : 'primary') + '" data-moment="close">' + (typeof def.button === 'function' ? def.button(data) : def.button) + '</button>' + (data.accept ? '<button class="primary" data-pick="yes">' + esc(data.accept) + '</button>' : '') + '</div>';
    const stop = run(dialog.querySelector('canvas'), ICON[data.id], 96, 48, data);
    dialog.querySelector('[data-moment="close"]').onclick = () => { stop(); dialog.close(); onClose() };
    for (const b of dialog.querySelectorAll('[data-pick]')) b.onclick = () => { stop(); dialog.close(); onClose(b.dataset.pick) };
    dialog.oncancel = e => { e.preventDefault(); stop(); dialog.close(); onClose() };
    if (!dialog.open) dialog.showModal();
  }
  // Toast at the top of the screen. It leaves after a few seconds or when tapped.
  let toastEl = null;
  function toast(data, onClose) {
    const def = DEFS[data.id]; if (!def) return onClose();
    toastEl?.remove();
    const el = document.createElement('div'); el.className = 'moment-toast'; el.setAttribute('role', 'status');
    el.innerHTML = '<canvas aria-hidden="true"></canvas><div><b>' + def.title(data) + '</b><span>' + def.line(data) + '</span></div><button aria-label="Dismiss">×</button>';
    document.body.append(el); toastEl = el;
    const stop = run(el.querySelector('canvas'), ICON[data.id], 48, 32, data);
    let done = false;
    const close = () => { if (done) return; done = true; stop(); el.classList.add('out'); setTimeout(() => el.remove(), 300); if (toastEl === el) toastEl = null; onClose() };
    el.querySelector('button').onclick = close; el.onclick = close;
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(close, 7000);
    return close;
  }
  const showing = () => !!toastEl;
  window.FairMoments = Object.freeze({ card, toast, showing, DEFS: Object.keys(DEFS), tierOf: id => ({ firstBusiness: 1, firstSponsor: 1, eightHoles: 1, thirteen: 1, rating60: 1, rating80: 1, rating90: 1, tournament: 1, vote: 1, critic: 1, verdict: 1, ace: 1 })[id] ? 'card' : 'toast' });
})();
