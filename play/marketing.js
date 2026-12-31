(window.FairBuild||={})['marketing.js']='sig9004';
/* Marketing: what decides how many members or golfers a club draws, and campaigns that bring in more for a while.
   State is in s.marketing. engine.js calls morning(), closeDay() and the booking hooks (crowd, fee, free, guests).
   Everything a campaign reports is measured from the club's own days, never made up. */
(() => {
  'use strict';
  const A = window.FairWorld;
  const RULES = { fade: .9, most: .45, evening: 900, twilight: { fee: .8, crowd: 2.2 }, loyalty: { from: 1.1, to: 1.4, free: .04 }, ad: 1.35, referral: { pull: .16, bonus: 120 }, guestFee: 28 };
  const CAMPAIGNS = {
    ad: { mode: 'public', name: 'Local ad', days: 5, rest: 7, cost: h => h * 22, text: 'Your course in the paper and on the radio. About a third more golfers look for a tee time.', best: 'Best when your tee sheet has gaps, or when you’re ready to try a higher green fee.' },
    twilight: { mode: 'public', name: 'Twilight rate', days: 7, rest: 7, cost: () => 100, text: 'Golfers pay 80% of the green fee from 3 PM, and far more of them show up.', best: 'Best when afternoons are quiet and your grill and pro shop are open.' },
    loyalty: { mode: 'public', name: 'Loyalty card', days: 14, rest: 10, cost: h => 100 + h * 12, text: 'Regulars get every tenth round free. It starts slowly and builds for two weeks as regulars come back.', best: 'Best for a course golfers already like.' },
    guestday: { mode: 'private', name: 'Member-guest day', days: 1, rest: 10, watch: 5, cost: h => 400 + h * 20, text: 'For one day, half of every group is a guest who pays $' + RULES.guestFee + '. The ones who like the course may join.', best: 'Best when your reviews are above 4 stars.' },
    referral: { mode: 'private', name: 'Referral bonus', days: 7, rest: 10, watch: 2, cost: () => 200, text: 'Members bring in friends. You pay a $' + RULES.referral.bonus + ' bonus for each new member they bring in that week.', best: 'You mostly pay for results.' },
    openhouse: { mode: 'private', name: 'Open house', days: 3, rest: 14, watch: 3, cost: h => h * 80, text: 'Three days of tours for people thinking about joining. The better your course rating, the more of them sign up.', best: 'Best once your course rating is above 70.' }
  };
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  function create(s, api) {
    const m = s.marketing ||= {}; m.ready ||= {}; m.past ||= []; m.boost ||= 0; m.log ||= [];
    const priv = () => s.charter.mode === 'private', holes = () => s.holes.length, open = () => holes() >= 9 && !!s.charter.mode;
    const running = id => m.now && m.now.id === id && s.day >= m.now.start && s.day <= m.now.end;
    const recent = () => (s.finished || []).slice(0, 4).filter(d => Number.isFinite(d.operatingIncome));
    const mean = (l, f) => l.length ? l.reduce((n, d) => n + f(d), 0) / l.length : 0;
    // The course rating as of the last close, so dragging the dues slider stays cheap.
    const score = () => s.ratingLog?.[0]?.total ?? 60;
    const quality = () => A.clamp((api.rating() - 3.3) * .15, 0, .22);

    // Membership: how many people want in at $20 dues, then what the dues do to that number.
    function factors(dues, boost = m.boost) {
      const has = k => Object.values(s.props).some(p => p?.kind === k), h = holes(), stars = api.rating(), rating = score();
      const built = ['bar', 'drivingRange', 'ballroom', 'spa', 'lodge', 'simulator', 'par3', 'grandstand', 'helipad'].filter(has).length;
      const list = [
        { key: 'base', label: 'A golf club in town', n: 30 },
        { key: 'stars', label: 'Golfer reviews, ' + stars.toFixed(1) + ' stars', n: (stars - 4) * 20 },
        { key: 'holes', label: h + ' holes', n: A.clamp(h - 9, 0, 9) * 1.5 + Math.max(0, h - 18) * .8 },
        { key: 'rating', label: 'Course rating, ' + rating, n: A.clamp((rating - 65) * .25, -6, 8) },
        { key: 'places', label: 'Facilities', n: built * 2 + api.venueMembers() },
        { key: 'awards', label: 'Awards from The Back Nine Review', n: api.awardMembers() },
        { key: 'casino', label: 'The casino', n: api.casinoMembers() }
      ];
      let want = list.reduce((n, f) => n + f.n, 0);
      if (boost > .01) { const n = want * boost; list.push({ key: 'campaign', label: m.liftBy && m.liftDay + 14 > s.day ? m.liftBy : 'Your last campaign', n }); want += n }
      const price = want * A.clamp(1 - (dues - 20) / 50, .12, 1.2) - want;
      list.push({ key: 'dues', label: 'Dues of ' + api.money(dues), n: price });
      return { list, want, total: want + price };
    }
    function members(dues, boost) { const floor = dues <= 20 ? 10 : Math.max(3, 10 - (dues - 20) * .35); return Math.round(A.clamp(factors(dues, boost).total, floor, 160)) }
    // One morning's change: a fifth of the way there, and always at least one person until it's reached.
    function settle(now, target) { const gap = target - now; return gap ? now + Math.sign(gap) * Math.max(1, Math.round(Math.abs(gap) * .2)) : now }
    function morning() {
      const c = s.charter, was = c.members || 0, to = settle(was, members(c.dues)), f = Object.fromEntries(factors(c.dues).list.map(x => [x.key, Math.round(x.n * 10) / 10]));
      const joined = Math.max(0, to - was), left = Math.max(0, was - to), up = to > was; c.members = to;
      // Name what moved the most since the last time the club was measured, if anything did.
      let why = '';
      if (m.factors && to !== was) {
        const move = Object.keys({ ...f, ...m.factors }).map(k => [k, (f[k] || 0) - (m.factors[k] || 0)]).filter(x => up ? x[1] > .9 : x[1] < -.9).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
        if (move) m.why = { key: move[0], up }; if (m.why?.up === up) why = { stars: up ? 'better reviews' : 'weaker reviews', holes: 'more holes to play', rating: up ? 'a better course rating' : 'a lower course rating', places: up ? 'the new facilities' : 'fewer facilities', campaign: up ? 'your campaign' : 'the campaign wearing off', dues: up ? 'lower dues' : 'higher dues', casino: 'the casino' }[m.why.key] || '';
      }
      m.factors = f; m.log.unshift({ day: s.day, members: to, joined, left, why }); m.log = m.log.slice(0, 14);
      if (joined + left >= 2) api.note('Membership', joined ? joined + ' new members joined' + (why ? ', mostly because of ' + why : '') + '.' : left + ' members left' + (why ? ', mostly because of ' + why : '') + '.');
      const g = m.now;
      if (g && s.day >= g.start) { // `alone` is where membership would be without the campaign, so nobody pays for people who were joining anyway.
        g.alone = settle(g.alone ?? was, members(c.dues, g.fade || 0)); g.fade = (g.fade || 0) * RULES.fade;
        const extra = Math.max(0, to - g.alone), fresh = extra - (g.extra || 0); g.joined += joined; g.left += left;
        if (fresh > 0) { g.extra = extra; if (running('referral')) { const pay = fresh * RULES.referral.bonus; api.spend(pay); g.bonus = (g.bonus || 0) + pay } } }
    }

    // Public golfers: what helps or hurts bookings right now, as a share of a plain nine-hole course.
    function room() { const h = holes(); return Math.round(h <= 18 ? 72 + (h - 9) * .9 : 80 + (h - 18) * 4) }
    const golfers = () => Math.round(mean(recent(), d => d.visits)) || s.visits || 0;
    function publicFactors() {
      const pct = n => Math.round(n / .31 * 100), list = [
        { label: 'Golfer reviews, ' + api.rating().toFixed(1) + ' stars', n: pct((api.rating() - 4) * .18) },
        { label: 'Green fee of ' + api.money(s.fee), n: pct((28 - s.fee) * .008) },
        { label: holes() + ' holes', n: pct((Math.min(18, holes()) - 9) * .014) }];
      const c = Math.round((crowd() - 1) * 100); if (c) list.push({ label: CAMPAIGNS[m.now.id].name, n: c });
      const L = window.FairGame?.visits?.lifting(); if (L) { const all = api.pull(), n = Math.round((window.FairGame.visits.crowd(all) - 1) * 100); list.push({ label: L.name.split(' ')[0] + ' loved it, through day ' + L.to, n }); if (all > 1.005) list.push({ label: 'Everything drawing extra golfers, together', n: Math.round((all * window.FairGame.visits.crowd(all) - 1) * 100), sum: true }) }
      const wear = Math.round(api.wear() * -30); if (wear) list.push({ label: 'Overgrown holes', n: wear });
      return list;
    }

    // A star who loved a private club (starvisit.js): enough extra pull for about n people to join, fading like a campaign.
    function lift(n, label) {
      const was = members(s.charter.dues), total = Math.max(5, factors(s.charter.dues, 0).total); m.boost = Math.min(RULES.most, m.boost + (n + .6) / total / RULES.fade); m.liftBy = label; m.liftDay = s.day;
      return { n: Math.max(0, Math.min(n, members(s.charter.dues, m.boost * RULES.fade) - was)), capped: m.boost >= RULES.most };
    }
    // Booking hooks.
    const evening = () => s.minutes >= RULES.evening;
    function crowd() {
      if (running('ad')) return RULES.ad;
      if (running('twilight')) return evening() ? RULES.twilight.crowd : 1;
      if (running('loyalty')) { const L = RULES.loyalty; return L.from + (L.to - L.from) * (s.day - m.now.start) / (CAMPAIGNS.loyalty.days - 1) }
      return 1;
    }
    const fee = f => running('twilight') && evening() ? Math.round(f * RULES.twilight.fee) : f;
    function free(id) { if (!running('loyalty') || A.hash(id, s.day, 877) >= RULES.loyalty.free) return false; m.now.free = (m.now.free || 0) + 1; return true }
    function guest(seat) { if (!running('guestday') || seat < 2) return false; m.now.guests = (m.now.guests || 0) + 1; return true }

    function pull(id) { return id === 'referral' ? RULES.referral.pull : id === 'openhouse' ? A.clamp((score() - 50) * .009, 0, .36) : id === 'guestday' ? quality() : 0 }
    function status(id) {
      const c = CAMPAIGNS[id], cost = Math.round(c.cost(holes()) / 10) * 10; let why = '';
      if (!open()) why = 'Opens at nine holes.'; else if ((c.mode === 'private') !== priv()) why = 'Not for this kind of club.';
      else if (m.now) why = m.now.id === id ? 'On now.' : 'One campaign at a time.';
      else if (s.day < (m.ready[id] || 0)) why = 'Ready again on day ' + m.ready[id] + '.'; else if (s.cash < cost) why = 'You need ' + api.money(cost) + '.';
      let expect;
      if (c.mode === 'private') { const n = members(s.charter.dues, Math.min(RULES.most, m.boost + pull(id))) - members(s.charter.dues); expect = n > 0 ? 'Could bring in up to ' + n + (n === 1 ? ' new member.' : ' new members.') : 'It wouldn’t win anyone over right now. Raise your ' + (id === 'guestday' ? 'reviews' : 'course rating') + ' first.' }
      else expect = golfers() >= room() * .86 && id !== 'twilight' ? 'Your tee sheet is nearly full, so most of the extra demand would be turned away. Raise your green fee while it runs.' : c.best;
      return { id, ...c, cost, why, expect };
    }
    function launch(id) {
      const c = CAMPAIGNS[id]; if (!c) return { error: 'Choose a campaign.' }; const q = status(id); if (q.why) return { error: q.why };
      const days = recent(); api.spend(q.cost);
      m.now = { id, fade: m.boost, start: s.day + 1, end: s.day + c.days, cost: q.cost, joined: 0, left: 0, days: [], from: { members: s.charter.members, visits: mean(days, d => d.visits), profit: mean(days, d => d.operatingIncome - d.operatingCost), days: days.length } };
      m.now.report = m.now.end + (c.watch || 0); m.ready[id] = m.now.end + c.rest + 1; api.save();
      return { ok: true, name: c.name, cost: q.cost };
    }
    // At the end of each day, after the day is in s.finished.
    function closeDay() {
      const g = m.now, d = s.finished?.[0], c = g && CAMPAIGNS[g.id];
      const holding = g && c.mode === 'private' && s.day >= g.start && s.day < g.end;
      if (!holding) m.boost = m.boost > .01 ? m.boost * RULES.fade : 0;
      // Members can only be won over once people have seen the place: guests after their day, the rest from the first morning.
      if (g && c.mode === 'private' && s.day === (g.id === 'guestday' ? g.start : g.start - 1)) m.boost = Math.min(RULES.most, m.boost + pull(g.id));
      if (!g) return;
      if (s.day >= g.start && s.day <= g.end && d?.day === s.day) g.days.push({ visits: d.visits, profit: Math.round(d.operatingIncome - d.operatingCost) });
      if (s.day >= g.report) finish(g, c);
    }
    function finish(g, c) {
      const money = api.money, avg = f => mean(g.days, f), total = g.cost + (g.bonus || 0), lines = []; let ahead = null;
      if (c.mode === 'private') {
        if (g.guests) lines.push(g.guests + ' guests played and paid ' + money(g.guests * RULES.guestFee) + '.');
        lines.push(g.extra ? 'It brought in ' + g.extra + (g.extra === 1 ? ' member' : ' members') + ' who wouldn’t have joined otherwise.' : 'It didn’t bring in any new members.');
        lines.push('Membership went from ' + g.from.members + ' to ' + s.charter.members + (g.extra && s.charter.members < g.from.members ? '. Without it, you’d have lost more.' : '.'));
        lines.push('It cost ' + money(total) + (g.bonus ? ', with ' + money(g.bonus) + ' of that in bonuses' : '') + '.' + (g.extra ? ' Each new member pays ' + money(s.charter.dues) + ' a day.' : ''));
      } else {
        const v0 = Math.round(g.from.visits), v1 = Math.round(avg(d => d.visits)), more = Math.round(avg(d => d.profit) - g.from.profit);
        if (g.from.days) {
          lines.push('Golfers went from ' + v0 + ' to ' + v1 + ' a day.');
          if (g.free) lines.push(g.free + ' rounds were free.');
          ahead = Math.round((more * g.days.length - total) / 10) * 10;
          lines.push('The club cleared about ' + money(Math.abs(more)) + (more < 0 ? ' less' : ' more') + ' a day. After the ' + money(total) + ' cost, you’re about ' + money(Math.abs(ahead)) + (ahead < 0 ? ' behind.' : ' ahead.'));
        } else lines.push('It brought ' + v1 + ' golfers a day. There were no earlier days to compare it with.');
      }
      m.past.unshift({ id: g.id, name: c.name, day: s.day, lines, good: c.mode === 'private' ? !!g.extra : ahead === null || ahead >= 0 }); m.past = m.past.slice(0, 5); m.now = null;
      api.message('Marketing', c.name + ' is done. ' + lines.join(' '), 'marketing', false); api.celebrate('campaign', { name: c.name, line: lines[c.mode === 'private' && g.guests ? 1 : 0] });
    }
    // The one change that would help most, from the same numbers the club runs on.
    function advice() {
      if (priv()) {
        const f = Object.fromEntries(factors(s.charter.dues).list.map(x => [x.key, x.n])), now = members(s.charter.dues);
        if (f.dues < -8) { const d = Math.max(20, s.charter.dues - 10); return 'Your dues are holding you back the most. At ' + api.money(d) + ' you’d have about ' + members(d) + ' members instead of ' + now + '.' }
        if (f.stars < 0) return 'Your reviews are holding you back the most. Golfer feedback shows which hole they like least.';
        if (holes() < 18) return 'More holes would help the most. Each one up to 18 adds one or two members.';
        if (f.places < 10) return 'New facilities would help the most. The pool is worth six members, the tennis courts four and the others two each.';
        return holes() < 36 ? 'You’re doing most things right. Better reviews and more holes are the way up from here.' : 'You’re doing most things right. Better reviews are the way up from here.';
      }
      if (golfers() >= room() * .86) return 'Your tee sheet is nearly full. Raise the green fee a little, or build more holes.';
      if (s.fee > 34) return 'Your green fee is turning people away. The going rate is about ' + api.money(28) + '.';
      if (api.rating() < 4) return 'Better reviews would help the most. Golfer feedback shows which hole they like least.';
      return holes() < 18 ? 'More holes would help the most, since a longer course draws more golfers.' : 'You have open tee times. This is a good moment for a campaign.';
    }
    function html(safe) {
      const money = api.money; if (!open()) return '<p>Marketing opens at nine holes, once you’ve picked public or private.</p>';
      const row = f => { const n = Math.round(f.n); return '<li><span>' + safe(f.label) + '</span><b class="' + (n < 0 ? 'down' : 'up') + '">' + (f.key === 'base' ? n : !n ? 'Fair' : signed(n) + (priv() ? '' : '%')) + '</b></li>' };
      let head, list;
      if (priv()) {
        const now = s.charter.members, to = members(s.charter.dues), d = m.log[0];
        head = '<div class="mk-num"><b>' + now + '</b><span>members</span></div><p>' + (to === now ? 'Holding steady.' : 'Heading for about <b>' + to + '</b>.') + (d && d.joined + d.left ? ' This morning ' + (d.joined ? d.joined + ' joined' : d.left + ' left') + (d.why ? ', mostly because of ' + d.why : '') + '.' : '') + '</p>';
        list = factors(s.charter.dues).list.filter(f => f.key === 'base' || Math.round(f.n));
      } else {
        const g = golfers(); head = '<div class="mk-num"><b>' + g + '</b><span>golfers a day</span></div><p>Your ' + holes() + ' holes can take about <b>' + room() + '</b> a day.</p>'; list = publicFactors();
      }
      const on = m.now, C = on && CAMPAIGNS[on.id];
      const strip = on ? '<div class="mk-on"><b>' + C.name + '</b><span>' + (s.day < on.start ? 'Starts tomorrow' : s.day <= on.end ? (on.end === s.day ? 'Last day' : on.end - s.day + 1 + ' days left') : 'Finished') + (s.day <= on.report ? '. Results at the end of day ' + on.report + '.' : '') + '</span></div>' : '';
      const cards = Object.keys(CAMPAIGNS).map(status).filter(c => (c.mode === 'private') === priv()).map(c => '<article class="facility mk-card"><h4>' + c.name + '</h4><p class="facility-cost">' + money(c.cost) + ' · ' + (c.days === 1 ? 'one day' : c.days + ' days') + '</p><p>' + c.text + '</p><p class="mk-expect">' + c.expect + '</p><button class="secondary" data-campaign="' + c.id + '"' + (c.why ? ' disabled' : '') + '>' + (c.why || 'Start tomorrow · ' + money(c.cost)) + '</button></article>').join('');
      return '<section class="mk-top"><div class="mk-who">' + head + '<p class="mk-tip">' + advice() + '</p></div><div><h3>' + (priv() ? 'Why people join' : 'What brings golfers in') + '</h3><ul class="mk-why">' + list.map(row).join('') + '</ul></div></section>' +
        '<section><h3>Campaigns</h3>' + strip + '<p id="campaign-response" role="status"></p><div class="mk-cards">' + cards + '</div></section>' +
        (m.past.length ? '<section class="mk-past"><h3>How they did</h3>' + m.past.map(p => '<article><h4>' + p.name + ' <small>Day ' + p.day + '</small></h4><p>' + p.lines.map(safe).join(' ') + '</p></article>').join('') + '</section>' : '');
    }
    const stamp = () => [s.day, s.charter.members, s.charter.dues, s.fee, s.holes.length, m.now?.id, m.past.length, Object.keys(CAMPAIGNS).map(k => s.cash >= CAMPAIGNS[k].cost(holes())).join(), s.finished?.length].join('|');
    return { book: m, lift, members, factors, settle, morning, crowd, fee, free, guest, status, launch, closeDay, html, stamp, room, RULES };
  }
  window.FairMarketing = Object.freeze({ create, RULES, CAMPAIGNS });
})();
