(window.FairBuild||={})['facilities.js']='sig9004';
/* Club facilities: tap one on the course and the clubhouse opens on what it earns and costs.
   The daily books are kept in venues.js (books, closeDay); this file finds the tapped building and draws the page. */
(() => {
  'use strict';
  const A = window.FairWorld, SMALL = ['kiosk', 'restroom'];
  // How each building's day works, in one line.
  const HOW = {
    bar: 'Golfers stop for a drink after the round. It settles up when the day closes.',
    drivingRange: 'Golfers and members buy buckets. It settles up when the day closes.',
    ballroom: 'Receptions and private parties. It settles up when the day closes.',
    spa: 'Treatments, saunas and quiet afternoons. It settles up when the day closes.',
    lodge: 'Overnight guests, and a second place to start and finish a round. It settles up when the day closes.',
    pool: 'Open from noon to 5 PM. A busy course fills it.',
    courts: 'Open from 9 AM to 5 PM. It earns the same on a slow golf day.',
    simulator: 'Opens in the evening, so it settles up when the day closes. It earns 50% more while a hole is closed.',
    par3: 'Families play it from 9 AM to 5 PM, plus groups your first tee has no room for.',
    grandstand: 'Earns only on tournament days. The televised open pays the most.',
    helipad: 'A visiting star lands every two or three days and leaves a tip. Once your course is rated 70, some of them stay to play three holes.',
    kiosk: 'Golfers get hungry from the ninth hole on, so huts sell on the back nine.',
    restroom: 'Free to use, so it never earns. Golfers are glad it’s there.'
  };
  // Two pixels of slack, so thin flags and poles are easy to hit.
  const touched = (o, x, y) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([i, j]) => window.FairArt.solid(o.makes || o.kind, x + i, y + j, o.variant));
  // The building under a tap, going by its painted pixels, so walls and roofs count and the grass around them doesn't.
  function at(view, s, p) {
    if (view.overview) return null;
    const q = view.forScreen(p), k = view.camera().scale;
    let hit = null, low = -Infinity;
    for (const o of [...A.props(s), { ...A.HOUSE, kind: 'clubhouse', scale: 1.18, variant: 0 }]) {
      if (o.kind !== 'worksite' && !A.amenities[o.kind] && !SMALL.includes(o.kind) && o.kind !== 'clubhouse') continue;
      const v = view.forScreen(o), sc = (o.scale || 1) * k;
      if (v.y > low && touched(o, (q.x - v.x) / sc, (q.y - v.y) / sc)) { hit = o; low = v.y }
    }
    if (hit?.kind === 'clubhouse') return null; // the clubhouse stands in front
    return hit || A.amenityAt(s, p.x, p.y) || null;
  }
  const built = G => { const own = Object.values(G.s.props).filter(Boolean).map(p => p.kind); return [...Object.keys(A.amenities).filter(k => k !== 'casino' && own.includes(k)), ...SMALL.filter(k => own.includes(k))] };

  // Which rounds use the lodge right now, or what it would take.
  function rounds(s, G) {
    const by = i => s.holes[i] && A.startBase(s.holes[i].tee).kind === 'lodge', one = by(0), two = G.splitCourses() && by(18);
    const home = s.holes.filter(h => A.comesHome(h) && A.homeBase(h.pin).kind === 'lodge').map(h => h.id), many = home.length > 1;
    return (one && two ? 'Both courses start here.' : two ? 'The second course starts here.' : one ? 'Rounds start here.' : 'No round starts here yet. Put a first tee closer to it than to the clubhouse.') + (home.length ? ' Hole' + (many ? 's ' : ' ') + (many ? home.slice(0, -1).join(', ') + ' and ' : '') + home.at(-1) + (many ? ' finish' : ' finishes') + ' here.' : '');
  }

  const any = G => built(G).length > 0 || Object.values(G.s.props).some(p => p?.kind === 'worksite') || G.upgrades.open('grill');

  function html(G, focus) {
    const s = G.s, cash = n => G.money(n), signed = n => n > 0 ? '+' + cash(n) : n < 0 ? '−' + cash(-n) : cash(0);
    const kinds = built(G), list = kinds.map(k => ({ kind: k, ...G.venues.books(k) }));
    // Anything the crew is still building, soonest first.
    const U = G.upgrades, sites = [...Object.values(s.props).filter(p => p?.kind === 'worksite'), ...U.jobs()].sort((a, b) => a.startDay + a.days - b.startDay - b.days || G.buildProgress(b) - G.buildProgress(a));
    const named = k => A.amenities[k]?.name || (k === 'kiosk' ? 'Snack hut' : 'Restroom');
    const going = sites.length ? '<h3 class="fc-head">Under construction</h3><div class="fc-sites">' + sites.map(p => { const left = G.buildLeft(p), k = Math.floor(G.buildProgress(p) * 100); return '<article class="fc-site' + (focus === 'site:' + p.makes ? ' on' : '') + '"><canvas data-art="' + (p.makes === 'grill' ? 'clubhouse' : p.makes + (p.to ? ':' + p.to : '')) + '" width="92" height="72" aria-hidden="true"></canvas><div><b>' + (p.to ? U.LIST[p.makes].steps[p.to - 1].name + ', ' + U.name(p.makes).toLowerCase() : named(p.makes)) + '</b><small>' + left.long + '. ' + (p.days === 1 ? 'A one-day job.' : 'A ' + p.days + '-day job.') + '' + (p.to ? ' It stays open while they work.' : p.makes === 'restroom' ? '' : ' It starts earning when it opens.') + '</small><span class="fc-bar" role="img" aria-label="' + k + '% built"><i style="width:' + k + '%"></i></span></div></article>' }).join('') + '</div>' : '';
    if (!list.length && !U.open('grill')) return sites.length ? going : '<p>You haven’t built any facilities yet. They’re in the grounds kit under Place facilities.</p>';
    const art = k => k + (U.LIST[k] && U.level(k) ? ':' + U.level(k) : '');
    // One star for each upgrade, filled in as they're built.
    const pips = k => { if (!U.LIST[k]) return ''; const n = U.level(k), of = U.LIST[k].steps.length; return ' <i class="fc-pips" role="img" aria-label="' + n + ' of ' + of + ' upgrades">' + Array.from({ length: of }, (_, i) => i < n ? '★' : '☆').join('') + '</i>' };
    // What to build next, how it looks, and where it stands with the critic.
    const improve = k => {
      const i = U.info(k), g = U.gain(k), poor = i.step && s.cash < i.price;
      const step = i.job ? '<p class="fc-busy">The crew is building the ' + U.LIST[k].steps[i.job.to - 1].name.toLowerCase() + '. ' + G.buildLeft(i.job).long + '.</p>'
        : i.step ? '<div class="fc-next">' + (k === 'grill' ? '' : '<canvas data-art="' + k + ':' + (i.level + 1) + '" width="184" height="144" aria-hidden="true"></canvas>') + '<div><b>' + i.step.name + '</b><p>' + i.step.line + '</p><p class="fc-gain">' + g.text + '. ' + (g.day ? 'About +' + cash(g.day) + ' a day at a club this busy, ' : g.day === 0 ? 'Your club isn’t busy enough to fill it yet, ' : '') + (g.day == null ? 'Upkeep +' : 'for ') + cash(g.more) + (g.day == null ? ' a day.' : ' more upkeep.') + '</p><button class="' + (poor ? 'secondary' : 'primary') + '" data-upgrade="' + k + '"' + (poor ? ' disabled' : '') + '>Build it for ' + cash(i.price) + '</button><small>' + (poor ? 'You have ' + cash(Math.floor(s.cash)) + '. ' : '') + (i.step.days === 1 ? 'Takes a day' : 'Takes ' + i.step.days + ' days') + ', and stays open meanwhile.</small></div></div>'
        : '<p class="fc-busy">Fully upgraded: ' + i.owned.map(x => x.name.toLowerCase()).join(' and ') + '.</p>';
      const last = i.last, judged = last ? '<p class="fc-said">Day ' + last.day + ': ' + last.mine + (last.club ? ' to ' + last.theirs + ' against ' + last.club : ', and it takes about ' + last.theirs) + '. “' + last.says + '”</p>' : '';
      return '<section class="fc-up"><h4>' + (i.step || i.job ? 'Next upgrade' : 'Upgrades') + '</h4>' + step + '</section><section class="fc-up fc-aw' + (i.held ? ' on' : '') + '"><h4>' + i.award + '</h4><p>' + (i.held ? 'Yours since day ' + i.held.day + '. It earns 15% more here and brings in more ' + (s.charter.mode === 'private' ? 'members' : 'golfers') + '.' : (i.rival ? 'Held by ' + i.rival + '. ' : 'Nobody has ever won this one. ') + 'Win it and this earns 15% more.') + (k === 'grill' && !i.level ? ' It takes a chef’s table to be considered.' : '') + '</p>' + judged + (k === 'grill' && !i.level ? '' : '<dl>' + row('The critic would score it', i.score + ' today') + row(i.held ? 'To keep it' : 'To win it', 'about ' + i.mark) + row('How fresh it looks', i.shine + '%') + '</dl>' + (i.score < 100 ? '<p>' + i.advice + '</p>' : '')) + (i.shine < 100 ? '<button class="secondary" data-polish="' + k + '"' + (s.cash < i.polish ? ' disabled' : '') + '>Refresh it for ' + cash(i.polish) + '</button>' : '') + '</section>';
    };
    // Every award in one list: yours, and the ones a rival is sitting on.
    const awards = () => {
      const all = window.FairUpgrades.KINDS.filter(k => U.open(k)), n = U.held().length; if (!all.length) return '';
      return '<h3 class="fc-head fc-gap">Awards from The Back Nine Review</h3><p class="fc-intro">' + window.FairUpgrades.CRITIC + ' turns up unannounced every few days and judges up to three places. ' + (n ? 'You hold ' + n + ' of ' + all.length + ', which brings in ' + (s.charter.mode === 'private' ? n + (n === 1 ? ' more member.' : ' more members.') : (n * 1.5) + '% more golfers.') : 'You haven’t won one yet.') + '</p><div class="fc-list">' + all.map(k => { const i = U.info(k); return '<button class="fc-line fc-award' + (i.held ? ' on' : '') + '" data-facility-pick="' + k + '" aria-pressed="' + (focus === k) + '"><i class="fc-star" aria-hidden="true">★</i><b>' + i.award + '<small>' + i.name + '</small></b><span><small>' + (i.held ? 'Yours' : i.rival ? 'Held by' : 'Never won') + '</small>' + (i.held ? 'Since day ' + i.held.day : i.rival || 'Nobody yet') + '</span></button>' }).join('') + '</div>';
    };
    const row = (k, v, cls = '') => '<div class="fc-row' + (cls ? ' ' + cls : '') + '"><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    const title = x => A.amenities[x.kind]?.name || (x.kind === 'kiosk' ? 'Snack hut' : 'Restroom') + (x.count > 1 ? 's' : ''), net = x => x.kind === 'restroom' ? -x.upkeep : x.yesterday == null ? null : x.yesterday - x.upkeep;
    const tone = n => n == null ? '' : n < 0 ? 'down' : 'up';
    const plural = (n, w) => n.toLocaleString('en-US') + ' ' + w + (n === 1 ? '' : 's'), percent = y => y.paid ? 100 : Math.min(99, Math.floor(y.share * 100));
    const bar = y => '<span class="fc-bar' + (y.paid ? ' done' : '') + '" role="img" aria-label="' + percent(y) + '% earned back"><i style="width:' + percent(y) + '%"></i></span>';
    // How much of the price it has earned back and, once that's done, what it has made since.
    const payback = x => {
      const y = x.pay, them = x.kind === 'kiosk';
      const head = y.paid ? 'Paid off ' + (y.paid.about ? 'around' : 'on') + ' day ' + y.paid.day : percent(y) + '% paid off';
      const line = y.paid ? (y.profit >= 0 ? cash(y.profit) + ' in profit since then.' : 'It has slipped ' + cash(-y.profit) + ' behind since then.')
        : y.wait > 0 ? 'Counted from day ' + y.since + '. After ' + plural(y.wait, 'more day') + ' of records, the club can estimate what it earned before that.'
        : y.net <= 0 ? 'It costs more to run than it has brought in so far.'
        : cash(y.net) + ' of ' + cash(y.price) + ' earned back. About ' + plural(y.left, 'more day') + ' at this pace.';
      return '<section class="fc-pay"><h4>' + head + '</h4>' + bar(y) + '<p>' + line + '</p><dl>' + row(y.since ? 'Took in since day ' + y.since : 'Took in, all time', (y.guess ? 'about ' : '') + cash(y.took)) + row('Upkeep paid', '−' + cash(y.ran)) + row(U.LIST[x.kind] && U.invested(x.kind) ? 'Cost to build and upgrade' : 'Cost to build' + (them && x.count > 1 ? ', all ' + x.count : ''), '−' + cash(y.price)) +
        row(y.profit >= 0 ? 'Total profit' : 'Still to earn back', y.profit >= 0 ? signed(y.profit) : cash(-y.profit), y.profit >= 0 ? 'up' : '') + '</dl>' +
        (y.guess ? '<p class="fc-note">Daily records start on day ' + y.guess + '. The days before that are estimated from its average since.</p>' : '') + '</section>';
    };
    const mini = x => { const y = x.pay; return !y ? '' : '<small class="fc-mini">' + bar(y) + (y.paid ? 'Paid off' + (y.profit > 0 ? ', ' + signed(y.profit) + ' profit' : '') : percent(y) + '% paid off') + '</small>' };
    const card = x => {
      const a = A.amenities[x.kind], free = x.kind === 'restroom', n = net(x);
      return '<article class="facility fc" data-facility="' + x.kind + '"><canvas data-art="' + art(x.kind) + '" width="184" height="144" aria-hidden="true"></canvas><div class="fc-body"><h3>' + title(x) + pips(x.kind) + (x.count > 1 ? ' <small>' + x.count + ' built</small>' : '') + '</h3><p>' + HOW[x.kind] + (x.kind === 'lodge' ? ' ' + rounds(s, G) : '') + '</p><dl>' +
        // The original five and the simulator are paid when the day closes, so show what they have coming.
        (free ? '' : x.tonight != null ? row(x.guests ? 'Earned so far today' : 'Expected tonight', cash(x.tonight)) : row('Taken today', cash(x.today))) +
        (x.guests ? row('Guests today', x.guests[0] + ' of ' + x.guests[1]) : '') +
        row('Upkeep a day', cash(x.upkeep)) +
        (free ? '' : row('Yesterday', n == null ? 'Not recorded yet' : cash(x.yesterday) + ' in, ' + signed(n) + ' net', tone(n))) +
        (x.lessons == null ? '' : row('Lessons today', cash(x.lessons))) +
        (a && !x.pay ? row('Cost to build', cash(x.cost)) : '') + '</dl>' + (a && a.cost ? improve(x.kind) : '') + (x.pay ? payback(x) : '') +
        (x.kind === 'helipad' ? '<button class="secondary" data-star-open>Visiting stars</button> ' : '') + '<button class="secondary" data-facility-show="' + x.kind + '">Show on the course</button></div></article>';
    };
    const grill = U.open('grill') && focus === 'grill' ? '<article class="facility fc" data-facility="grill"><canvas data-art="clubhouse" width="184" height="144" aria-hidden="true"></canvas><div class="fc-body"><h3>Clubhouse grill' + pips('grill') + '</h3><p>Prices and meals are in Operations. The chef’s table is paid when the day closes.</p>' + (U.level('grill') ? '<dl>' + row('Chef’s table last night', U.book && s.upgrades.grill.last ? cash(s.upgrades.grill.last) : 'Not open yet') + row('Upkeep a day', cash(U.upkeep('grill'))) + '</dl>' : '') + improve('grill') + '</div></article>' : '';
    const picked = list.find(x => x.kind === focus), known = list.every(x => net(x) != null);
    // Every building in one list. Tapping a row puts that building at the top.
    const line = x => { const n = net(x); return '<button class="fc-line" data-facility-pick="' + x.kind + '" aria-pressed="' + (x === picked) + '"><canvas data-art="' + art(x.kind) + '" width="92" height="72" aria-hidden="true"></canvas><b>' + title(x) + pips(x.kind) + mini(x) + '</b><span><small>Took in</small>' + (x.kind === 'restroom' ? cash(0) : x.yesterday == null ? '·' : cash(x.yesterday)) + '</span><span><small>Upkeep</small>' + cash(x.upkeep) + '</span><span class="' + tone(n) + '"><small>Net</small>' + (n == null ? '·' : signed(n)) + '</span></button>' };
    const paying = list.filter(x => x.pay), done = paying.filter(x => x.pay.paid).length;
    const sum = f => list.reduce((n, x) => n + (f(x) || 0), 0), total = sum(net);
    const books = !list.length ? '' : '<h3 class="fc-head">All facilities, yesterday</h3><div class="fc-list">' + list.map(line).join('') +
      '<div class="fc-line fc-total"><b>Total' + (paying.length ? '<small>' + done + ' of ' + paying.length + ' paid off</small>' : '') + '</b><span><small>Took in</small>' + (known ? cash(sum(x => x.yesterday)) : '·') + '</span><span><small>Upkeep</small>' + cash(sum(x => x.upkeep)) + '</span><span class="' + (known ? tone(total) : '') + '"><small>Net</small>' + (known ? signed(total) : '·') + '</span></div></div>';
    return (picked ? card(picked) : grill) + going + books + awards();
  }
  window.FairFacilities = Object.freeze({ at, built, any, html });
})();
