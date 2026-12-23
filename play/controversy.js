/* Clubhouse controversies. Each one interrupts play with a decision about how to run the club, then
   reports what happened after three completed game days. Everything lives in s.controversy so a reload
   keeps the decision, its dates and whether its costs were already charged. One appearance per story
   per course, one unresolved announcement at a time, disasters first, and a gap between stories. */
(() => {
  'use strict';
  const A = window.FairWorld;
  const SCHOOL = [900, 960], LATE = [990, 1050];          // 3:00 to 4:00 PM, and the later 4:30 to 5:30 PM slot
  const PRIME = 540, LATER = 900;                          // the 9:00 AM block, and the 3:00 PM block it can move to
  const SPONSOR = 'Bramble Lane Motors', CHARITY = 'the county food bank';
  const SUBSIDY = 36, CREDIT = 6, RANGER = 45, PLAQUE = 120, GAP = 1, FOLLOW = 3;
  const PRO = 'Trent Callahan', YOGI = 'Willow Park';
  const VINCENT = 'Vincent “The Closer” Marcello', WALTER = 'Walter “Sunup” Brannigan', RICK = 'Rick “The Ringer” Halloran', GORDON = 'Gordon “The Bookie” Feldman';
  const inWin = (m, w) => m >= w[0] && m < w[1];
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const r1 = v => v == null ? null : Math.round(v * 10) / 10;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const mins = v => v == null ? 'not enough groups to measure' : v + ' minutes';

  // The four stories. Copy for the announcement and each choice lives here; effects are in create().
  const STORIES = {
    range: {
      tag: 'Driving range', kicker: 'The 3:15 range takeover',
      headline: 'The high school team has discovered your driving range. So have the golfers who used to get a bay at 3:15.',
      text: d => 'Coach Alvarez wants a regular after-school practice slot for the team. Your range has been busy between 3:00 and 4:00 PM, with ' + plural(d.buckets, 'walk-in bucket') + ' a day lately' + (d.queue ? ' and golfers waiting about ' + d.queue + ' minutes for a bay' : '') + '.',
      ask: 'How should the range handle the team?',
      choices: [
        { id: 'split', title: 'Reserve half the bays for the team', cost: () => 0, price: 'No cost',
          detail: 'The team gets two bays from 3:00 to 4:00 PM every day. Paying golfers keep the other two, so the club gives up some walk-in capacity in a busy hour.' },
        { id: 'offpeak', title: 'Offer a later slot and subsidize buckets', cost: () => SUBSIDY * FOLLOW, price: '$' + SUBSIDY + ' a day for 3 days',
          detail: 'The busiest hour stays open. For three days the team gets two bays from 4:30 to 5:30 PM and the club pays part of their ball costs. The later slot may be hard for some students to make.' },
        { id: 'full', title: 'Give the team the full hour', cost: () => 0, price: '$' + CREDIT + ' per credit',
          detail: 'The team gets all four bays from 3:00 to 4:00 PM. Walk-ins in that hour skip the range and get a free bucket on their next visit, which the club pays for.' }
      ] },
    phantom: {
      tag: 'Tee sheet', kicker: 'The phantom foursome',
      headline: 'A morning regular books four spots every day. So far, the other two golfers have had an excellent season of staying home.',
      text: d => VINCENT + ' holds the 9:00 AM tee time for a foursome. Only two golfers have shown up ' + plural(d.days, 'day') + ' running, so ' + plural(d.lost, 'spot') + ' went unused while other golfers were trying to get on.',
      ask: 'What should the tee sheet do?',
      choices: [
        { id: 'roster', title: 'Require every player to be named at booking', cost: () => 0, price: 'No cost',
          detail: 'Every group confirms who’s playing, so held spots open up earlier. Groups whose plans change will find it fussier.' },
        { id: 'release', title: 'Release unclaimed spots the night before', cost: () => 0, price: 'No cost',
          detail: 'Groups have until the night before to confirm, and other golfers can take the gaps. The regular may end up paired with strangers.' },
        { id: 'later', title: 'Keep the standing booking and move it later', cost: () => 0, price: 'No cost',
          detail: 'The regular keeps a daily slot at 3:00 PM and the 9:00 AM time opens to everyone. Any unused spots move to a quieter part of the day.' }
      ] },
    marshal: {
      tag: 'Pace of play', kicker: 'The marshal knows everybody',
      headline: 'The marshal has a firm policy on slow play. It appears to apply to everyone he hasn’t known since 1998.',
      text: d => 'Golfers say the marshal hurries strangers and waves his old friends along. Meanwhile groups are waiting about ' + d.wait + ' minutes on the tee at hole ' + d.hole + ', the slowest spot on the course.',
      ask: 'What should the club do about the marshal?',
      choices: [
        { id: 'standard', title: 'Publish one pace standard for every group', cost: () => 0, price: 'No cost',
          detail: 'The marshal gets a clear rule and steps in sooner, for everyone. Some longtime regulars may resent losing their informal exceptions.' },
        { id: 'starter', title: 'Move the marshal to starter duty', cost: () => RANGER * FOLLOW, price: '$' + RANGER + ' a day for 3 days',
          detail: 'For three days his people skills go to the first tee, where he spaces out the starts. A part-time ranger covers the course for $' + RANGER + ' a day ($' + RANGER * FOLLOW + ' in all).' },
        { id: 'trial', title: 'Give the marshal a measured trial', cost: () => 0, price: 'No cost',
          detail: d => 'He stays on the course with one target: bring the average wait at hole ' + d.hole + ' below 4 minutes. You’ll see whether the coaching works in three days.' }
      ] },
    sponsor: {
      tag: 'Charity scramble', kicker: 'The sponsor wants a mulligan',
      headline: d => 'The charity scramble sponsor has turned in a ' + d.claimed + '. Their closest competitors would like to see the card. So would the laws of arithmetic.',
      text: d => 'The ' + SPONSOR + ' team, with ' + RICK + ' in the lineup, posted a ' + d.claimed + ', ' + plural(d.margin, 'stroke') + ' clear of ' + d.rival + '. ' + GORDON + ' has asked to see the card before the prizes go out. A low score isn’t proof of anything. It does need checking.',
      ask: 'How should the tournament desk handle it?',
      choices: [
        { id: 'verify', title: 'Verify the leading scorecards first', cost: () => 0, price: 'No cost',
          detail: 'Every team in contention gets the same check. The announcement waits, and the sponsor may be annoyed in front of its guests.' },
        { id: 'separate', title: 'Award the golf result, thank the sponsor separately', cost: () => PLAQUE, price: '$' + PLAQUE,
          detail: 'The card is settled under the posted rules and the sponsor gets its own moment onstage with a thank-you plaque. The standings stay tied to the verified result.' },
        { id: 'rule', title: 'Make the ruling now', cost: () => 0, price: 'No cost',
          detail: 'The posted rule for disputed cards applies, using what the desk already has. The event finishes on time and the club accepts the risk to next year’s sponsorship.' }
      ] },
    affair: {
      tag: 'Staff', kicker: 'The pro and the yoga instructor',
      headline: 'The resident pro’s lesson book says “private session” four times this week. So does the yoga instructor’s.',
      text: d => 'Golfers have noticed ' + PRO + ', your resident pro, slipping away between lessons to the ' + (d.spa ? 'spa' : 'clubhouse deck') + ', where ' + YOGI + ' teaches sunrise yoga. He’s averaged ' + plural(d.base, 'lesson') + ' a day, and the grill staff have started a pool on how long it lasts.',
      ask: 'How should the club handle it?',
      choices: [
        { id: 'policy', title: 'Have a quiet word about staff conduct', cost: () => 0, price: 'No cost',
          detail: 'Remind them both of the club’s workplace policy and keep lessons on the schedule. The gossip may take a while to die down.' },
        { id: 'leave', title: 'Put the pro on leave for three days', cost: d => d.lost, price: d => 'About $' + d.lost + ' in lessons',
          detail: 'No lessons for three days while things cool off. The club gives up that lesson income and keeps paying his wages.' },
        { id: 'ignore', title: 'Stay out of it', cost: () => 0, price: 'No cost',
          detail: 'They’re adults and it’s their business. He stays on the schedule, though his attention may wander between lessons.' }
      ] }
  };

  function create(s, api) {
    const book = s.controversy ||= { stories: {}, pending: null, next: 0, days: {} };
    book.days ||= {};
    const now = () => s.day * 1440 + s.minutes;
    const story = id => book.stories[id];
    const today = () => (book.days[s.day] ||= { rangeBuckets: 0, rangeQueue: 0, lateBuckets: 0, displaced: 0, redeemed: 0, team: 0, prime: null, later: null });
    const active = id => { const st = story(id); return st && st.choice && s.day > st.decided && s.day <= st.decided + FOLLOW ? st : null };
    // A decided story keeps its policy after the follow-up too; only the reporting window ends.
    // Most decisions stand after the follow-up. The paid ones (the bucket subsidy, the part-time ranger) run for the three days.
    const TRIAL = { offpeak: true, starter: true };
    const policy = id => { const st = story(id); if (!st || !st.choice) return null; return TRIAL[st.choice] && s.day > st.decided + FOLLOW ? null : st.choice };

    function pendingStory() { return book.pending ? story(book.pending) : null }
    function blocked() { return api.disasterPending() || api.celebrationPending() || api.charterPending() || !!book.pending }
    function canOpen(id) {
      if (story(id) || blocked() || s.day < (book.next || 0)) return false;
      return !Object.values(book.stories).some(st => st.state !== 'reported');
    }
    function open(id, data, where) {
      book.stories[id] = { id, state: 'pending', day: s.day, minute: s.minutes, data, where, choice: null, decided: null, report: null, charged: {} };
      book.pending = id;
      api.note('Club noticeboard', STORIES[id].kicker + '. A decision is waiting.');
      api.save();
      return true;
    }

    // ---------- Daily measurements ----------
    function rangeOpen() { return !!api.drivingRange() }
    function tick() {
      const d = today(), m = s.minutes;
      // Minutes golfers spend waiting for a bay, beyond the minute it takes to be shown to one.
      for (const g of s.guests) { if (g.phase === 'rangeQueue') { g.rqSince ??= now(); if (inWin(m, SCHOOL) && now() - g.rqSince >= 1) d.rangeQueue++ } else if (g.rqSince != null) delete g.rqSince }
      if (m === 905 && rangeOpen()) checkRange();
      // Team on the range: count students and give the regulars something to say about it.
      const team = teamNow();
      if (team.length && m % 30 === 0) storyLine('range');
      if (active('marshal') && m % 45 === 0) storyLine('marshal');
      if (active('affair') && m % 50 === 0) storyLine('affair');
    }
    function storyLine(id) {
      const st = story(id); if (!st || !st.choice) return;
      const lines = LINES[id]?.[st.choice]; if (!lines) return;
      const g = s.guests.find(g => g.hole != null && !g.eventId && (!g.chatMoment || g.chatMoment.until < now()));
      if (!g) return;
      const t = now(), text = lines[(s.day + s.minutes) % lines.length];
      g.chatMoment = { text, icon: 'flag', delay: t, until: t + 10, topic: 'story' };
    }

    // ---------- 1. The 3:15 range takeover ----------
    function rangeHistory() {
      return [1, 2, 3].map(k => book.days[s.day - k]).filter(Boolean);
    }
    function checkRange() {
      if (!canOpen('range')) return;
      const past = rangeHistory(), busy = past.filter(d => d.rangeBuckets >= 5 || d.rangeQueue >= 6);
      if (busy.length < 2) return;
      const r = api.drivingRange();
      open('range', { buckets: Math.round(avg(past.map(d => d.rangeBuckets))), queue: Math.round(avg(past.map(d => d.rangeQueue)) || 0),
        baseBuckets: r1(avg(past.map(d => d.rangeBuckets))), baseQueue: r1(avg(past.map(d => d.rangeQueue))), baseLate: r1(avg(past.map(d => d.lateBuckets || 0))) }, { x: r.x, y: r.y });
    }
    // Bays the team is using right now, counted from the right-hand end of the range.
    function reservedBays(m = s.minutes) {
      const c = policy('range');
      if (c === 'split' && inWin(m, SCHOOL)) return 2;
      if (c === 'full' && inWin(m, SCHOOL)) return 4;
      if (c === 'offpeak' && inWin(m, LATE)) return turnout(s.day) >= 3 ? 2 : 1;
      return 0;
    }
    function turnout(day) {
      const c = policy('range'); if (!c) return 0;
      const roster = 10;
      if (c === 'offpeak') return Math.round(roster * (.45 + A.hash(day, 41, 707) * .4));
      return Math.round(roster * (.75 + A.hash(day, 43, 709) * .25));
    }
    function teamNow() {
      const n = reservedBays(); if (!n) return [];
      const r = api.drivingRange(); if (!r) return [];
      const out = [];
      for (let i = 0; i < n; i++) { const bay = 3 - i; out.push({ bay, x: r.x - 1.55 + bay * .78, y: r.y }) }
      return out;
    }
    // Called when a group reaches the range. Returns how many of them can have a bay.
    function rangeStart(group, free) {
      const d = today(), m = s.minutes, c = policy('range');
      if (inWin(m, SCHOOL)) {
        const n = Math.min(group.length, free);
        d.rangeBuckets += n;
        if (n < group.length) { d.displaced += group.length - n; if (c === 'full') { d.credits = (d.credits || 0) + group.length - n } }
      } else {
        if (inWin(m, LATE)) d.lateBuckets += Math.min(group.length, free);
        // Free-bucket credits get used on the next visit, outside the team's hour.
        const owed = Object.values(book.days).reduce((t, x) => t + (x.credits || 0) - (x.redeemed || 0), 0);
        if (c === 'full' && owed > 0) {
          const use = Math.min(owed, group.filter(g => g.returning && A.hash(g.id, s.day, 717) < .5).length);
          if (use) { d.redeemed += use; api.spend(use * CREDIT); }
        }
      }
      return Math.min(group.length, free);
    }

    // ---------- 2. The phantom foursome ----------
    function phantomActive() {
      return s.charter.mode !== 'private' && s.holes.length >= 9 && api.unlocked();
    }
    // The standing booking starts once nine holes are open on a public course.
    function bookingFor(slot, count, demand, space) {
      if (!phantomActive()) return { count };
      const ph = book.phantom ||= { start: null, days: 0 };
      const d = today(), c = policy('phantom');
      const prime = slot >= PRIME && d.prime == null, later = slot >= LATER && d.later == null;
      if (!c) {
        if (story('phantom') || !prime) return { count };
        if (ph.start == null) ph.start = s.day;
        d.prime = { slot, held: 4, showed: 2, extra: 0 };
        return { count: Math.min(2, space), vincent: true, line: LINES.phantom.before };
      }
      if (prime) {
        // The 9:00 AM block under the new policy. Count how many open spots other golfers took.
        const seats = Math.min(4, space);
        let filled = 0;
        for (let i = 0; i < 2; i++) if (A.hash(slot, s.day, 611 + i) < Math.max(.35, demand)) filled++;
        if (c === 'roster') {
          const full = A.hash(s.day, 17, 613) < .5;
          const n = full ? seats : Math.min(seats, 2 + filled);
          d.prime = { slot, held: n, showed: n, extra: Math.max(0, n - 2), full };
          return { count: n, vincent: true, line: full ? LINES.phantom.rosterFull : LINES.phantom.rosterGrumble };
        }
        if (c === 'release') {
          const n = Math.min(seats, 2 + filled);
          d.prime = { slot, held: n, showed: n, extra: n - 2, mixed: n > 2 };
          return { count: n, vincent: true, line: n > 2 ? LINES.phantom.mixed : LINES.phantom.empty };
        }
        if (c === 'later') {
          d.prime = { slot, held: count, showed: count, extra: count };
          return { count };
        }
      }
      if (c === 'later' && later) {
        d.later = { slot, held: 4, showed: 2 };
        return { count: Math.min(2, space), vincent: true, line: LINES.phantom.moved };
      }
      return { count };
    }
    function booked(group, plan) {
      if (!plan?.vincent || !group.length) return;
      const g = group[0];
      api.regulars.assign(s, g, 'vincent');
      if (plan.line) { const t = now(); g.chatMoment = { text: plan.line, icon: 'flag', delay: t + 6, until: t + 18, topic: 'story' } }
    }
    function checkPhantom() {
      const ph = book.phantom;
      if (!ph || ph.start == null || !canOpen('phantom')) return;
      const past = [1, 2, 3].map(k => book.days[s.day - k]).filter(d => d?.prime);
      if (past.length < 2) return;
      const first = api.firstTee();
      open('phantom', { days: past.length, lost: past.reduce((t, d) => t + d.prime.held - d.prime.showed, 0) }, first);
    }

    // ---------- 3. The marshal knows everybody ----------
    function worstHole(logs) {
      const tally = {};
      for (const log of logs) for (const [id, h] of Object.entries(log.holes || {})) {
        if (+id <= 1 || h.dayWait == null || (h.dayGroups || 0) < 2) continue;
        (tally[id] ||= []).push(h.dayWait);
      }
      let best = null;
      for (const [id, w] of Object.entries(tally)) { const a = avg(w); if (!best || a > best.wait) best = { hole: +id, wait: a, days: w.length } }
      return best;
    }
    function holeWait(hole, days) {
      const waits = api.reviews().filter(r => r.hole === hole && days.includes(r.day) && Number.isFinite(r.notes?.teeWait)).map(r => r.notes.teeWait);
      return { avg: r1(avg(waits)), n: waits.length, slow: waits.filter(w => w >= 5).length };
    }
    function checkMarshal() {
      if (!api.marshal().hired || !canOpen('marshal')) return;
      const logs = (s.ratingLog || []).filter(l => !l.opening && l.day < s.day).slice(0, 3);
      if (logs.length < 2) return;
      const worst = worstHole(logs);
      if (!worst || worst.wait < 5 || worst.days < 2) return;
      const days = logs.map(l => l.day), base = holeWait(worst.hole, days);
      const h = s.holes.find(x => x.id === worst.hole);
      open('marshal', { hole: worst.hole, wait: Math.round(worst.wait), baseWait: r1(worst.wait), baseSlow: base.slow, baseN: base.n, baseDays: days }, h ? h.tee : api.firstTee());
    }
    function marshalRules() {
      const c = policy('marshal'), st = story('marshal');
      if (c === 'standard') return { threshold: 4, interval: 4, retry: 14, focus: null };
      if (c === 'trial') return { threshold: 5, interval: 5, retry: 16, focus: st.data.hole };
      return { threshold: 7, interval: 6, retry: 20, focus: null };
    }
    function startGroups() { return policy('marshal') === 'starter' ? 1 : 2 }

    // ---------- 4. The sponsor wants a mulligan ----------
    const TEAM_NAMES = [SPONSOR, 'Gordon’s group', 'The Pro Shop Irregulars', 'Fairway Friends'];
    function teams(event) {
      const out = TEAM_NAMES.map((name, i) => ({ name, rows: event.field.filter((_, k) => k % 4 === i) }));
      for (const t of out) {
        let score = 0;
        for (let h = 0; h < event.holes; h++) {
          const best = Math.min(...t.rows.map(r => r.cards[h]?.strokes ?? 9));
          score += best;
        }
        t.score = score;
      }
      return out;
    }
    function eventDone(event) {
      if (event.kind !== 'charity') return;
      const t = teams(event), sponsor = t[0], rivals = t.slice(1).sort((a, b) => a.score - b.score), rival = rivals[0];
      event.teams = t.map(x => ({ name: x.name, score: x.score }));
      if (story('sponsor') || book.queued) return;
      // The sponsor's card comes in lower than any verified team. Whether that's a mistake is what the check finds.
      const claimed = Math.min(sponsor.score, rival.score) - 2 - Math.floor(A.hash(event.id, s.day, 801) * 3);
      const slip = A.hash(event.id, s.day, 803) < .5;
      const data = { claimed, verified: sponsor.score, rival: rival.name, rivalScore: rival.score, margin: rival.score - claimed, slip, event: event.id };
      // If another story or a disaster is in the way, the dispute waits at the desk until it can be raised.
      if (canOpen('sponsor')) open('sponsor', data, api.firstTee()); else book.queued = { id: 'sponsor', data, where: api.firstTee() };
    }

    // ---------- 5. The pro and the yoga instructor ----------
    function checkAffair() {
      const o = api.lessons();
      if (!o?.owned || !o.trading || !canOpen('affair')) return;
      const past = [1, 2, 3].map(k => book.days[s.day - k]).filter(d => d && d.lessons != null);
      if (past.length < 2) return;
      const base = Math.max(1, Math.round(avg(past.map(d => d.lessons))));
      const r = api.drivingRange();
      open('affair', { base, baseExact: r1(avg(past.map(d => d.lessons))), price: o.price, lost: base * o.price * FOLLOW, spa: api.hasSpa() }, r ? { x: r.x, y: r.y } : api.firstTee());
    }
    // Lessons the pro can't give right now: all of them on leave, a couple when his mind is elsewhere.
    function lessonHold() {
      const st = active('affair'); if (!st) return 0;
      return st.choice === 'leave' ? 99 : st.choice === 'ignore' ? 2 : 0;
    }

    // ---------- Morning checks, decisions and follow-ups ----------
    function startDay() {
      // Daily costs for the days a policy is in its three-day window, charged once per day.
      for (const st of Object.values(book.stories)) {
        if (!st.choice || s.day <= st.decided || s.day > st.decided + FOLLOW || st.charged[s.day]) continue;
        let cost = 0;
        if (st.id === 'range' && st.choice === 'offpeak') cost = SUBSIDY;
        if (st.id === 'marshal' && st.choice === 'starter') cost = RANGER;
        if (cost) { api.spend(cost); st.charged[s.day] = cost }
      }
      if (book.queued && canOpen(book.queued.id)) { const q = book.queued; book.queued = null; open(q.id, q.data, q.where) }
      checkPhantom();
      checkMarshal();
      checkAffair();
      prune();
      api.save();
    }
    function closeDay() {
      const o = api.lessons();
      if (o?.owned) today().lessons = o.todayUnits || 0;
      for (const st of Object.values(book.stories)) {
        if (st.state === 'decided' && s.day >= st.decided + FOLLOW) report(st);
      }
    }
    function prune() {
      const keep = s.day - 12;
      for (const k of Object.keys(book.days)) if (+k < keep) delete book.days[k];
    }
    function decide(choiceId) {
      const st = pendingStory(); if (!st) return 'There is no decision waiting.';
      const def = STORIES[st.id], choice = def.choices.find(c => c.id === choiceId);
      if (!choice) return 'Choose one of the options.';
      const upfront = st.id === 'sponsor' && choiceId === 'separate' ? PLAQUE : 0;
      if (upfront && s.cash < upfront) return 'The club needs ' + api.money(upfront) + ' for the plaque.';
      st.choice = choiceId; st.decided = s.day; st.decidedMinute = s.minutes; st.state = 'decided';
      if (upfront && !st.charged.upfront) { api.spend(upfront); st.charged.upfront = upfront }
      if (st.id === 'sponsor') settleSponsor(st);
      book.pending = null;
      book.next = st.decided + FOLLOW + 1 + GAP;
      api.note('Club noticeboard', def.kicker + ': ' + choice.title.toLowerCase() + '. Results on day ' + (st.decided + FOLLOW + 1) + '.');
      api.save();
      return '';
    }
    function settleSponsor(st) {
      const d = st.data, roll = A.hash(d.event, st.decided, 805);
      if (st.choice === 'verify') {
        d.official = d.verified; d.sponsorReply = d.slip ? (roll < .65 ? 'returning' : 'terms') : (roll < .4 ? 'terms' : 'walked');
      } else if (st.choice === 'separate') {
        d.official = d.verified; d.sponsorReply = roll < .7 ? 'returning' : 'logo';
      } else {
        // Posted rule: an unverified card counts each disputed hole at the team's highest score.
        d.official = d.verified + 2; d.sponsorReply = roll < .3 ? 'returning' : roll < .65 ? 'terms' : 'walked';
      }
      d.winner = d.official < d.rivalScore ? SPONSOR : d.official === d.rivalScore ? 'tie' : d.rival;
    }

    function report(st) {
      const def = STORIES[st.id], days = [1, 2, 3].map(k => st.decided + k), win = days.map(k => book.days[k]).filter(Boolean);
      const lines = [];let title = def.kicker;
      const choice = def.choices.find(c => c.id === st.choice);
      if (st.id === 'range') {
        const d = st.data, buckets = r1(avg(win.map(x => x.rangeBuckets))) ?? 0, queue = r1(avg(win.map(x => x.rangeQueue))) ?? 0;
        if (st.choice === 'split') {
          lines.push('Walk-in buckets between 3:00 and 4:00 PM: ' + d.baseBuckets + ' a day before, ' + buckets + ' a day since the team took two bays.');
          lines.push(queue <= (d.baseQueue || 0) ? 'Waits for a bay eased, from about ' + Math.round(d.baseQueue || 0) + ' to ' + Math.round(queue) + ' queue minutes a day. The split is working.'
            : 'Waits for a bay went up, from about ' + Math.round(d.baseQueue || 0) + ' to ' + Math.round(queue) + ' queue minutes a day. ' + WALTER + ' says the walk-in line now has its own regulars.');
          lines.push('The team practiced all three days, ' + Math.round(avg(days.map(turnout))) + ' players on average.');
        } else if (st.choice === 'offpeak') {
          const spent = Object.entries(st.charged).filter(([k]) => k !== 'upfront').reduce((t, [, v]) => t + v, 0), att = Math.round(avg(days.map(turnout)));
          const late = r1(avg(win.map(x => x.lateBuckets || 0))) ?? 0;
          lines.push('Bucket subsidy: ' + api.money(spent) + ' over three days. Average turnout: ' + att + ' of 10 players.');
          lines.push(att < 7 ? 'Turnout was light. Coach Alvarez says a few players can’t make the later ride home.'
            : late > (d.baseLate ?? 0) ? 'The 4:30 hour picked up: ' + (d.baseLate ?? 0) + ' walk-in buckets a day before, ' + late + ' since, plus the team.'
            : 'The 4:30 hour got busier with the team there. Walk-in buckets held at about ' + late + ' a day.');
          lines.push('The 3:00 hour stayed open to walk-ins: ' + buckets + ' buckets a day.');
        } else {
          const credits = win.reduce((t, x) => t + (x.credits || 0), 0), used = win.reduce((t, x) => t + (x.redeemed || 0), 0);
          lines.push(plural(credits, 'golfer') + ' lost their 3:00 PM bay and got a free-bucket credit.');
          lines.push(used ? plural(used, 'credit') + ' redeemed so far by golfers who came back, costing ' + api.money(used * CREDIT) + '.' : 'Nobody has come back to redeem a credit yet.');
          lines.push('Coach Alvarez thanks the club and asks whether the JV team can come too.');
        }
      } else if (st.id === 'phantom') {
        const prime = win.map(x => x.prime).filter(Boolean), later = win.map(x => x.later).filter(Boolean);
        const freed = prime.length * 2, extra = prime.reduce((t, p) => t + (p.extra || 0), 0);
        if (st.choice === 'roster') {
          const full = prime.filter(p => p.full).length;
          lines.push(plural(freed, 'held spot') + ' went back into circulation at 9:00 AM, and golfers filled ' + Math.min(freed, extra) + ' of them.');
          lines.push(full >= 2 ? VINCENT + ' started turning up with a full group.' : VINCENT + ' complains that morning golf now requires a roster. He has filed a motion.');
        } else if (st.choice === 'release') {
          const mixed = prime.filter(p => p.mixed).length;
          lines.push(plural(freed, 'unclaimed spot') + ' were released the night before. Golfers took ' + Math.min(freed, extra) + ' of them.');
          lines.push(mixed ? 'The first mixed group got on fine. ' + VINCENT + ' bought the strangers a round at the turn.' : 'The released spots stayed empty. Late availability only helps if someone takes it.');
        } else {
          const showed = later.reduce((t, p) => t + p.showed, 0), held = later.reduce((t, p) => t + p.held, 0);
          lines.push('The 9:00 AM time opened to everyone, and golfers booked ' + plural(extra, 'spot') + ' there over three days.');
          lines.push('At the new 3:00 PM slot, ' + showed + ' of ' + held + ' held spots were used. ' + VINCENT + ' says he’s become an afternoon person, under protest.');
        }
      } else if (st.id === 'marshal') {
        const d = st.data, after = holeWait(d.hole, days), target = 4;
        if (st.choice === 'standard') {
          lines.push('Average tee wait at hole ' + d.hole + ': ' + mins(d.baseWait) + ' before, ' + mins(after.avg) + ' since the standard went up.');
          lines.push('Slow-wait reports there: ' + d.baseSlow + ' before, ' + after.slow + ' after.');
          if (after.avg != null && after.avg >= 5) lines.push('Waits are still high. The routing or tee spacing near hole ' + d.hole + ' may be part of it.');
        } else if (st.choice === 'starter') {
          const early = [2, 3].map(h => holeWait(h, days).avg).filter(v => v != null), before = [2, 3].map(h => holeWait(h, d.baseDays).avg).filter(v => v != null);
          lines.push('Starts are spaced out at the first tee. Average wait on holes 2 and 3: ' + mins(r1(avg(before))) + ' before, ' + mins(r1(avg(early))) + ' since.');
          lines.push('At hole ' + d.hole + ': ' + mins(d.baseWait) + ' before, ' + mins(after.avg) + ' since.');
          lines.push('Part-time ranger: ' + api.money(Object.values(st.charged).reduce((t, v) => t + v, 0)) + ' over three days.');
        } else {
          lines.push('Baseline at hole ' + d.hole + ': ' + d.baseWait + ' minutes. Target: under ' + target + '. Actual: ' + (after.avg ?? 'not enough groups to measure') + (after.avg != null ? ' minutes.' : '.'));
          if (after.avg != null && after.avg < target) lines.push('He hit the target. Golfers say he’s even hurrying people he’s known since 1998.');
          else {
            const worst = worstHole((s.ratingLog || []).filter(l => days.includes(l.day)));
            lines.push('He missed the target.' + (worst ? ' Groups are still waiting longest at hole ' + worst.hole + ', about ' + Math.round(worst.wait) + ' minutes.' : '') + ' Rerouting a hole or spacing the tee times may help more than coaching.');
          }
        }
      } else if (st.id === 'affair') {
        const d = st.data, after = r1(avg(win.map(x => x.lessons ?? 0))) ?? 0;
        if (st.choice === 'policy') {
          lines.push('Lessons: ' + d.baseExact + ' a day before, ' + after + ' a day since the quiet word.');
          lines.push(after >= d.baseExact ? PRO + ' has been on time for every lesson. The gossip has moved on to who keeps leaving the cart barn open.' : 'He’s been on time, but a few golfers booked elsewhere while the gossip ran its course.');
        } else if (st.choice === 'leave') {
          lines.push('No lessons for three days. At ' + d.baseExact + ' a day, that was about ' + api.money(Math.round(d.baseExact * d.price * FOLLOW)) + ' in lesson income.');
          lines.push(PRO + ' is back on the schedule. ' + YOGI + ' says sunrise yoga is half the size without the golfers who came to watch.');
        } else {
          lines.push('Lessons: ' + d.baseExact + ' a day before, ' + after + ' a day since.');
          lines.push(after < d.baseExact ? 'Golfers say he’s been checking his phone between swings. The two of them were last seen splitting a bucket on the range at sunset.' : 'Lessons held up. The two of them were last seen splitting a bucket on the range at sunset, and nobody seems to mind.');
        }
      } else if (st.id === 'sponsor') {
        const d = st.data, won = d.winner === SPONSOR ? 'The ' + SPONSOR + ' team still won' : d.winner === 'tie' ? SPONSOR + ' and ' + d.rival + ' finished tied' : d.rival + ' won';
        if (st.choice === 'verify') lines.push('The review found ' + (d.slip ? 'an addition slip: the hole scores add up to ' + d.verified + ', not ' + d.claimed + '.' : 'two holes where the card didn’t match the group’s scores. The verified total is ' + d.verified + '.') + ' ' + won + ', with a ' + d.official + '.');
        else if (st.choice === 'separate') lines.push('Under the posted rules the card counts as ' + d.official + '. ' + won + '. ' + SPONSOR + ' got its plaque and a moment onstage.');
        else lines.push('The desk applied the rule for unverified cards: the disputed holes count at the team’s highest score, for a ' + d.official + '. ' + won + '.');
        lines.push({ returning: SPONSOR + ' has confirmed it will sponsor next year’s scramble.', terms: SPONSOR + ' will come back next year, but wants to talk about different terms.', walked: SPONSOR + ' won’t be back next year.', logo: SPONSOR + ' appreciated the plaque and has opinions about how small its logo was on the banner.' }[d.sponsorReply]);
        lines.push('The money already raised for ' + CHARITY + ' is unaffected.');
      }
      st.report = { title, choice: choice.title, lines: lines.filter(Boolean), day: s.day };
      st.state = 'reported';
      api.message('Club manager', title + ' · three days later. ' + st.report.lines.join(' '), 'operations');
      api.save();
    }

    // For the announcement screen.
    function view(id, preview) {
      const st = preview ? { id, state: 'pending', day: s.day, minute: s.minutes, data: SAMPLE[id] } : story(id);
      const def = STORIES[id], d = st.data, txt = v => typeof v === 'function' ? v(d) : v;
      return { id, day: st.day, minute: st.minute, tag: def.tag, kicker: def.kicker, headline: txt(def.headline), text: def.text(d), ask: def.ask,
        choices: def.choices.map(c => ({ id: c.id, title: c.title, detail: txt(c.detail), price: txt(c.price), cost: c.cost(d), short: !preview && id === 'sponsor' && c.id === 'separate' && s.cash < PLAQUE })), where: st.where };
    }
    function log() {
      return Object.values(book.stories).filter(st => st.state !== 'pending').sort((a, b) => b.day - a.day).map(st => {
        const def = STORIES[st.id], choice = def.choices.find(c => c.id === st.choice);
        return { kicker: def.kicker, choice: choice?.title, day: st.decided, due: st.decided + FOLLOW + 1, report: st.report };
      });
    }
    // Test hook for preview hosts: open a story now with whatever the club has.
    function force(id) {
      if (!STORIES[id] || story(id)) return false;
      book.pending = null; book.next = 0;
      const where = id === 'range' && api.drivingRange() ? { x: api.drivingRange().x, y: api.drivingRange().y } : api.firstTee();
      const data = { ...SAMPLE[id] };
      if (id === 'marshal') { const h = s.holes[Math.min(4, s.holes.length - 1)]; data.hole = h?.id || 5; data.baseDays = [s.day - 1, s.day - 2] }
      return open(id, data, where);
    }

    return { book, lessonHold, tick, startDay, closeDay, decide, pending: pendingStory, view, log, reservedBays, rangeStart, teamNow, bookingFor, booked, marshalRules, startGroups, eventDone, force, stories: STORIES };
  }

  // Golfer comments tied to a decision, spoken on the course while the policy runs.
  const LINES = {
    range: {
      split: ['Two bays for the kids, two for us. Fair enough.', 'That sophomore hits it farther than me.', 'The 3:15 line is shorter than I expected.'],
      offpeak: ['The range is ours again at 3. Good.', 'The team’s coming at 4:30 now, I hear.'],
      full: ['No bay at 3? At least the bucket’s free next time.', 'The whole range is the high school team’s for an hour.']
    },
    phantom: {
      before: 'My other two are on their way. Probably.',
      rosterFull: 'Four names, four golfers. Satisfied?',
      rosterGrumble: 'A roster? For a tee time? I object.',
      mixed: 'So you two are our foursome today. Welcome.',
      empty: 'They released the spots and nobody came. I could have told them.',
      moved: 'Three o’clock. I used to be a morning person.'
    },
    affair: {
      policy: ['The pro was right on time today. Suspiciously on time.', 'I hear there’s a staff policy memo now.'],
      leave: ['No lessons this week? Where’s the pro?', 'Sunrise yoga was very quiet today.'],
      ignore: ['Is the pro giving a lesson or texting?', 'I saw the pro at sunrise yoga. In the front row.']
    },
    marshal: {
      standard: ['Same rule for everyone now. Even Walter.', 'The marshal just hurried his own golf buddy.'],
      starter: ['The starter’s keeping the first tee moving.', 'New ranger out here today.'],
      trial: ['The marshal has a stopwatch now.', 'He’s timing the group ahead. Finally.']
    }
  };
  // Sample numbers for ?controversy-preview=<id>. Nothing is saved.
  const SAMPLE = {
    range: { buckets: 9, queue: 14, baseBuckets: 9, baseQueue: 14, baseLate: 3 },
    phantom: { days: 2, lost: 4 },
    marshal: { hole: 5, wait: 6, baseWait: 6.2, baseSlow: 4, baseN: 9, baseDays: [] },
    affair: { base: 3, baseExact: 3, price: 32, lost: 288, spa: false },
    sponsor: { claimed: 27, verified: 31, rival: 'Gordon’s group', rivalScore: 30, margin: 3, slip: true, event: 1 }
  };

  // Announcement markup, in the disaster alert's layout.
  function html(G, v, preview) {
    const card = c => '<button class="da-choice" data-contro-choice="' + c.id + '"' + (c.short ? ' disabled' : '') + '><b>' + c.title + '</b><span class="da-price">' + c.price + '</span><small>' + c.detail + '</small>' + (c.short ? '<em>Not enough club funds</em>' : '') + '</button>';
    return '<div class="da-banner ct-banner"><span class="da-flash">Clubhouse</span> Day ' + v.day + ' · ' + G.formatTime(v.minute) + (preview ? ' · Preview' : '') + '</div>' +
      '<canvas class="da-scene" role="img" aria-label="Where it happened on the course"></canvas>' +
      '<div class="da-body"><div class="da-tag ct-tag">' + v.tag + ' · ' + v.kicker + '</div>' +
      '<h2 id="ct-heading">' + v.headline + '</h2><p>' + v.text + '</p>' +
      '<h3 class="da-ask">' + v.ask + '</h3><div class="da-choices">' + v.choices.map(card).join('') + '</div>' +
      '<p class="da-note">' + (preview ? 'This is a preview. Nothing changes in your game.' : 'The game is paused until you decide. You’ll see how it went three game days later.') + '</p><p class="da-error" role="alert" hidden></p></div>';
  }

  window.FairControversy = Object.freeze({ create, html, ids: Object.keys(STORIES) });
})();
