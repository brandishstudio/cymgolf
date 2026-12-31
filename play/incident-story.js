(window.FairBuild||={})['incident-story.js']='sig163';
/* Disasters told in two moments. Gus announces the damage and the player picks a repair plan. At the next opening he comes
   back once, with a second choice that depends on where things stand. The words and the numbers under each button are here,
   the rules are in disasters.js (opening, answer) and engine.js (answerIncident). To give another disaster a story, add it
   to STORIES with its lines and branches. */
window.FairIncidentStory = (() => {
  'use strict';
  const cash = n => '$' + Math.round(n).toLocaleString('en-US'), PAR = { 3: 'three', 4: 'four', 5: 'five', 6: 'six' };
  const days = n => n + ' game day' + (n === 1 ? '' : 's');
  const STORIES = {
    sinkhole: {
      open: d => 'We’ve got a hole in the middle of No. ' + d.hole + '. Before you ask, it’s still a par ' + d.par + '.',
      ready: () => 'The hole’s filled. The sod’s fresh. I’d give it a day, but nobody asks the grass.',
      event: d => 'No. ' + d.hole + ' is still closed. The tournament starts at ' + d.time + '. I can shorten the course or move the date.',
      till: () => 'We’re a hole short again today. What are we telling folks at the till?'
    }
  };
  const FIRST = { emergency: 'Emergency repair', standard: 'Standard repair', defer: 'Defer repairs' };
  const BRANCH = { ready: ['reopen', 'rest'], event: ['shorten', 'postpone'], till: ['fee', 'pause'] };
  const LABEL = { reopen: 'Reopen the hole', rest: 'Rest it one more day', shorten: 'Shorten the tournament', postpone: 'Postpone the tournament', fee: 'Lower the green fee', pause: 'Pause new bookings' };
  // How each decision reads in the club journal and the disaster history.
  const RECORD = { emergency: 'emergency repair', standard: 'standard repair', defer: 'repairs deferred', reopen: 'reopened right away', rest: 'rested one more day', shorten: 'tournament shortened', postpone: 'tournament postponed', fee: 'green fee lowered', pause: 'new bookings paused' };
  const record = (id, priv) => id === 'fee' && priv ? 'dues credited' : RECORD[id] || id;
  // What golfers say about sod that was put straight back into play.
  const SOD = ['My ball is on a piece of grass that arrived this morning.', 'This patch still has corners.', 'I took a divot and it came up as a square.'];
  // Gus, when it's over.
  const closing = i => { const a = i.story?.answer, n = 'No. ' + i.hole; return a === 'reopen' ? n + ' is open. Tell folks to walk around the new grass like it’s asleep.' : a === 'rest' ? n + ' is open, and the sod took. Told you it wanted a day.' : n + ' is filled, sodded and open. The course is whole again.' };
  // What he says right after each answer.
  const after = (id, f, hole) => ({
    rest: 'Good. I’ll put a rope around it and tell it goodnight.',
    shorten: 'Shorter it is. I’ll walk the sponsor through the arithmetic.',
    postpone: 'I’ll move the date. The sandwiches are on their own.',
    fee: f.priv ? 'A credit it is. Members like money that comes back.' : 'Lower it is. I’ll fix the sign at the till.',
    pause: 'Quiet it is. The crew gets a lot more done when nobody’s yelling fore.'
  })[id] || '';

  function context(G, incident) {
    const h = G.s.holes.find(h => h.id === incident.hole);
    return { hole: incident.hole, par: PAR[h?.par] || h?.par || 'four' };
  }
  const row = (b, t) => '<li>' + (b ? '<b>' + b + '</b> ' : '') + t + '</li>';
  const option = (attr, id, label, cls, price, rows, o = {}) => '<div class="gs-opt"><button type="button" class="da-choice da-' + cls + '" ' + attr + '="' + id + '"' + (o.off ? ' disabled' : '') + '>' + label + '</button><div class="gs-price">' + price + '</div>' + (o.off ? '<p class="gs-short">' + o.off + '</p>' : '') + '<ul>' + rows.filter(Boolean).join('') + '</ul></div>';
  const fewer = f => f.priv ? '' : 'Some golfers will book somewhere else.';
  function shell(G, incident, o) {
    return '<div class="da-banner"><span class="da-flash">' + o.flash + '</span> Day ' + G.s.day + ' · ' + G.formatTime(o.minute) + (o.preview ? ' · Preview' : '') + '</div>' +
      '<canvas class="da-scene" role="img" aria-label="' + o.alt + '"></canvas>' +
      '<div class="da-body gs"><div class="da-tag">' + o.tag + '</div><p class="da-where">' + o.where + '</p>' +
      '<div class="gs-say"><canvas width="48" height="48" aria-hidden="true"></canvas><h2 id="da-heading" tabindex="-1">“' + o.line + '”</h2></div>' +
      '<p class="gs-why">' + o.why + '</p><div class="da-choices n' + o.count + '">' + o.options + '</div>' +
      '<p class="da-note">' + (o.preview ? 'This is a preview. Nothing changes in your game.' : 'The game is paused until you decide.') + '</p><p class="da-error" role="alert" hidden></p></div>';
  }
  // The announcement: three repair plans.
  function announce(G, incident, preview, details) {
    const f = G.incidentFacts() || fake(G, incident), { emergency, standard, where } = details, S = G.s, est = emergency.cost;
    const ev = f.event, late = ev && ev.day === S.day + 1 && f.event;
    const need = plan => !preview && S.cash < plan.cost ? 'You need ' + cash(plan.cost - S.cash) + ' more.' : '', ins = plan => plan.covered ? row('', 'Insurance pays another ' + cash(plan.covered) + '.') : '';
    const back = row('', 'Gus reports back at tomorrow’s opening.'), hit = late ? row('', 'Tomorrow’s ' + ev.name.toLowerCase().replace(/^high/, 'high') + ' would be a hole short.') : '';
    const opts = option('data-alert-choice', 'emergency', FIRST.emergency, 'emergency', cash(emergency.cost), [row('', 'Ready tomorrow, day ' + (S.day + 1) + ', at 8:00 AM.'), row('', 'Today groups play the other ' + f.open + ' holes.'), ins(emergency), back], { off: need(emergency) }) +
      option('data-alert-choice', 'standard', FIRST.standard, 'standard', cash(standard.cost), [row('', 'Reopens day ' + (S.day + standard.days) + ' at 8:00 AM, after ' + days(standard.days) + '.'), row('', 'Until then groups play ' + f.open + ' holes. ' + fewer(f)), hit, ins(standard), back], { off: need(standard) }) +
      option('data-alert-choice', 'defer', FIRST.defer, 'defer', '$0 now', [row('', 'No reopening day until you order a repair in the Clubhouse, under Disasters.'), row('', 'Until then groups play ' + f.open + ' holes. ' + fewer(f)), hit, back]);
    return shell(G, incident, { flash: 'Breaking', minute: incident.minute, preview, alt: 'The damage on the course', tag: incident.type, where, line: STORIES[incident.id].open(context(G, incident)),
      why: 'The ground gave way, so hole ' + incident.hole + ' is closed and groups skip to the next tee.', count: 3, options: opts });
  }
  function fake(G, incident) { const n = G.s.holes.length; return { total: n, open: n - 1, priv: G.s.charter.mode === 'private', event: null } }
  // The follow-up: two ways to go, with what each one really does.
  function followUp(G, incident) {
    const f = G.incidentFacts(), t = incident.story, S = G.s, D = window.FairDisasters, ctx = { ...context(G, incident), time: t.event ? G.formatTime(t.event.at) : '' }, ev = f.event?.today ? f.event : null, name = ev?.name.toLowerCase();
    const o = (id, price, rows) => option('data-story-answer', id, LABEL[id], 'answer', price, rows), about = n => 'About ' + cash(Math.round(n / 10) * 10);
    const part = f.share < 1 ? ' on holes ' + (f.start + 1) + ' to ' + (f.start + f.total) : '';
    let why, options, where = 'Hole ' + incident.hole + ' · ' + incident.holeName;
    if (t.branch === 'ready') {
      why = 'The ' + (incident.repair?.mode === 'emergency' ? 'emergency' : 'repair') + ' crew finished overnight. Hole ' + incident.hole + ' can take golfers this morning.';
      options = o('reopen', '$0', [row('', 'All ' + f.total + ' holes are open right now.'), ev ? row('', 'Today’s ' + name + ' plays all ' + (ev.holes + 1) + '.') : '', row('', 'The sod stays tender through day ' + (S.day + D.TENDER - 1) + '. Shots off it fly 12% shorter, and some golfers will say so in reviews.')]) +
        o('rest', '$0', [row('', 'Reopens tomorrow, day ' + (S.day + 1) + ', at 8:00 AM, and the sod plays like the rest of the fairway.'), row('', 'Today groups play ' + f.open + ' holes. ' + fewer(f)), ev ? row('', 'Today’s ' + name + ' plays ' + ev.holes + ' holes, and the sponsor pays the club ' + cash(ev.short.club) + ' instead of ' + cash(ev.full.club) + '.') : '']);
    } else if (t.branch === 'event' && ev) {
      const school = ev.id === 'school';
      why = 'Today’s ' + name + ' was booked for ' + (ev.holes + 1) + ' holes. ' + (f.ready ? 'The repair finishes on day ' + f.ready + '.' : 'No repair is ordered yet.');
      options = o('shorten', cash(ev.short.club) + ' today', [row('', 'Tees off at ' + ev.at + ' over the ' + ev.holes + ' open holes.'), row('', 'The sponsor pays by the hole: ' + cash(ev.short.club) + ' to the club instead of ' + cash(ev.full.club) + ', and ' + cash(ev.short.cause) + ' to the ' + (school ? 'school' : 'food bank') + ' instead of ' + cash(ev.full.cause) + '.'), school ? row('', 'The course stays reserved for the students all day.') : '']) +
        o('postpone', '$0 today', [row('', 'The sponsor still pays the full ' + cash(ev.full.club) + ' when it’s played.'), row('', f.ready ? 'New date: day ' + f.ready + ', the morning hole ' + incident.hole + ' reopens.' : 'It waits for hole ' + incident.hole + ' to reopen, and that needs a repair order.'), row('', school ? (f.priv ? 'Members get today’s tee times back.' : 'Regular golfers get today’s tee times, on ' + f.open + ' holes.') : 'Regular play goes on as usual, on ' + f.open + ' holes.')]);
    } else {
      why = 'Hole ' + incident.hole + ' is still closed. ' + (f.ready ? 'The repair finishes on day ' + f.ready + '.' : 'No repair is ordered yet.');
      const q = f.ready ? 'The crew works faster on an empty course. The repair finishes on day ' + (S.day + Math.max(1, incident.repair.daysLeft - D.QUIET)) + ' instead of day ' + f.ready + '.' : 'The crew works faster on an empty course. Order the standard repair today and it takes ' + days(D.QUIET) + ' less.';
      options = f.priv ?
        o('fee', cash(f.credit * f.members) + ' a day', [row('', 'Members pay dues here, not green fees. Each one gets ' + cash(f.credit) + ' back for every day hole ' + incident.hole + ' is closed, starting today.'), row('', 'They’ll remember it. Membership gets a small lift that fades over a couple of weeks.')]) +
        o('pause', '$0', [row('', 'Tee times up to ' + f.pauseAt + ' are honored. No new ones until tomorrow, so the shop and grill have a quiet day.'), row('', q)]) :
        o('fee', cash(f.cut) + ' a round', [row('', 'Down from ' + cash(f.fee) + part + ' until hole ' + incident.hole + ' reopens. Then it goes back by itself.'), row('', 'A short course at full price sends some golfers elsewhere. A fair price brings about half of them back.'), f.green ? row('', about(f.green * (1 - f.share + f.share * f.cut / f.fee)) + ' in green fees today, against ' + cash(Math.round(f.green / 10) * 10) + ' on a usual day.') : '']) +
        o('pause', '$0', [row('', 'Tee times up to ' + f.pauseAt + ' are honored at ' + cash(f.fee) + '. No new ones' + part + ' until tomorrow.'), row('', q), f.green ? row('', about(f.green * (1 - f.share + f.share * f.early)) + ' in green fees today, against ' + cash(Math.round(f.green / 10) * 10) + ' on a usual day.') : '']);
    }
    return shell(G, incident, { flash: 'Gus', minute: S.minutes, alt: 'Hole ' + incident.hole + ' this morning', tag: incident.type + ' · ' + (t.choice === 'defer' ? 'You deferred repairs' : 'You chose ' + record(t.choice)), where, line: STORIES[incident.id][t.branch](ctx), why, count: 2, options });
  }
  // One line for the Disasters tab about what the second choice is doing right now.
  function status(G, incident) {
    const t = incident.story, f = G.incidentFacts(); if (!t) return '';
    if (incident.filled) return t.answer === 'rest' ? 'The sod is resting. Hole ' + incident.hole + ' reopens on day ' + (t.answered + 1) + ' at 8:00 AM.' : '';
    if (t.answer === 'fee') return f.priv ? 'Members get ' + cash(f.credit) + ' of their dues back each day until it reopens.' : 'The green fee is ' + cash(f.cut) + ' instead of ' + cash(f.fee) + ' until it reopens.';
    if (t.answer === 'pause' && t.answered === G.s.day) return 'No new bookings today after ' + f.pauseAt + '.';
    if (t.answer === 'postpone' && f.event) return 'The ' + f.event.name.toLowerCase() + ' will be played the morning it reopens.';
    return t.answer || t.due != null ? '' : 'Gus reports back at tomorrow’s opening.';
  }
  const has = id => Object.hasOwn(STORIES, id);
  return Object.freeze({ has, answers: b => BRANCH[b] || [], announce, followUp, record, closing, after, status, SOD });
})();
