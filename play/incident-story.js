(window.FairBuild||={})['incident-story.js']='sig171';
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
  const closing = i => { if (i.id !== 'sinkhole') return DONE[i.story.answer]?.('No. ' + i.hole) || 'No. ' + i.hole + ' is back to normal.'; const a = i.story?.answer, n = 'No. ' + i.hole; return a === 'reopen' ? n + ' is open. Tell folks to walk around the new grass like it’s asleep.' : a === 'rest' ? n + ' is open, and the sod took. Told you it wanted a day.' : n + ' is filled, sodded and open. The course is whole again.' };
  // What he says right after each answer.
  const after = (id, f, hole) => ({
    rest: 'Good. I’ll put a rope around it and tell it goodnight.',
    shorten: 'Shorter it is. I’ll walk the sponsor through the arithmetic.',
    postpone: 'I’ll move the date. The sandwiches are on their own.',
    fee: f.priv ? 'A credit it is. Members like money that comes back.' : 'Lower it is. I’ll fix the sign at the till.',
    pause: 'Quiet it is. The crew gets a lot more done when nobody’s yelling fore.'
  })[id] || AFTER[id] || '';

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
    if (incident.id !== 'sinkhole') return announceMore(G, incident, preview, details.where);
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
    if (incident.id !== 'sinkhole') return followMore(G, incident);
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
    if (incident.id !== 'sinkhole') return statusMore(G, incident);
    if (incident.filled) return t.answer === 'rest' ? 'The sod is resting. Hole ' + incident.hole + ' reopens on day ' + (t.answered + 1) + ' at 8:00 AM.' : '';
    if (t.answer === 'fee') return f.priv ? 'Members get ' + cash(f.credit) + ' of their dues back each day until it reopens.' : 'The green fee is ' + cash(f.cut) + ' instead of ' + cash(f.fee) + ' until it reopens.';
    if (t.answer === 'pause' && t.answered === G.s.day) return 'No new bookings today after ' + f.pauseAt + '.';
    if (t.answer === 'postpone' && f.event) return 'The ' + f.event.name.toLowerCase() + ' will be played the morning it reopens.';
    return t.answer || t.due != null ? '' : 'Gus reports back at tomorrow’s opening.';
  }

  // ---------- The other six (rules in incident-plans.js) ----------
  const P = window.FairIncidentPlans, plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), at8 = d => 'day ' + d + ' at 8:00 AM';
  Object.assign(STORIES, {
    boar: {
      open: d => 'Boars dug up the fairway on No. ' + d.hole + '. On the bright side, they found my sprinkler line.',
      sod: () => 'The new turf’s taking. First group’s already asking if they can hit off it. Golfers are how we lose nice things.',
      drops: () => 'First groups made it around the boar patch. I’ve walked it. There’s a better spot to drop.'
    },
    prank: {
      open: () => 'Somebody did donuts on the first green. Two perfect circles. Couldn’t park straight on the way out.',
      short: () => 'The short opener’s still in play. We can keep it another day or pay the crew to finish early.',
      corner: () => 'The crew rolled out the tire tracks. The back-left corner’s ready for a cup. The rest deserves a nap.'
    },
    lightning: {
      open: d => 'Storm’s passed. That tree on No. ' + d.hole + ' is about forty feet shorter and forty feet wider.',
      cleared: () => 'Tree’s gone. You can see the green from the tee now. Some of us paid good money for that dogleg.',
      route: () => 'I walked the detour. There’s a decent golf hole over there. Want to keep it?'
    },
    flood: {
      open: d => 'The low side of No. ' + d.hole + ' is underwater. Found the cart path by remembering where we put it.',
      pumped: () => 'Pump did its job. Next time it rains, the water knows the address.',
      detour: d => d.extra ? 'I timed the detour. Adds ' + d.extra + ' minutes a group. Lovely drive if you’re not behind one.' : 'The detour’s still doing its job. Want the shortcut back, or shall I spread out the tee times?'
    },
    irrigation: {
      open: d => 'A pipe burst on No. ' + d.hole + '. Half the fairway’s getting everybody’s water.',
      held: () => 'Patch held through morning watering. I’ve penciled in ‘look at pipe’ for the rest of my career.',
      newpipe: () => 'New pipe’s ready. The dry turf could use a long drink before the first group gets one.'
    },
    goose: {
      open: d => 'Geese have taken the green on No. ' + d.hole + '. One’s standing over the cup. Hasn’t conceded a putt yet.',
      clean: () => 'Green’s clean. Geese are on the pond, watching me put my keys away.',
      newpin: () => 'Golfers can finish at the new pin. The original cup still falls under goose management.'
    }
  });
  Object.assign(FIRST, { sod: 'Lay fresh sod', drop: 'Mark a drop area', tempgreen: 'Use a temporary green', close1: 'Close No. 1 for repairs', clear: 'Clear the fallen tree', around: 'Reroute around it', pump: 'Pump out the water', detour: 'Open a detour', patch: 'Patch the pipe', section: 'Replace the section', shoo: 'Send the grounds crew', cup: 'Move the cup' });
  Object.assign(BRANCH, { sod: ['open', 'restsod'], drops: ['fix', 'movedrop'], short: ['keepshort', 'expedite'], corner: ['backleft', 'restgreen'], cleared: ['wide', 'plant'], route: ['adopt', 'restore'], pumped: ['dry', 'drain'], detour: ['shortcut', 'space'], held: ['monitor', 'replace'], newpipe: ['late', 'gradual'], clean: ['patrol', 'endpatrol'], newpin: ['keeppin', 'briefly'] });
  Object.assign(LABEL, { open: 'Reopen the fairway', restsod: 'Rest the sod today', fix: 'Repair the fairway', movedrop: 'Move the drop area', keepshort: 'Keep the temporary green', expedite: 'Expedite repairs', backleft: 'Open with a back-left pin', restgreen: 'Rest the green today', wide: 'Keep the wider fairway', plant: 'Plant a replacement', adopt: 'Keep the new route', restore: 'Clear and restore old route', dry: 'Reopen as usual', drain: 'Install drainage', shortcut: 'Restore the shortcut', space: 'Space out tee times', monitor: 'Monitor the patch', replace: 'Schedule replacement', late: 'Water now, open late', gradual: 'Open on time, water gradually', patrol: 'Fund morning patrols', endpatrol: 'End patrols', keeppin: 'Keep pin, clean old spot', briefly: 'Close briefly for cleanup' });
  Object.assign(RECORD, { sod: 'fresh sod laid', drop: 'drop area marked', tempgreen: 'temporary green', close1: 'No. 1 closed for repairs', clear: 'fallen tree cleared', around: 'rerouted around it', pump: 'water pumped out', detour: 'detour opened', patch: 'pipe patched', section: 'pipe section replaced', shoo: 'grounds crew sent', cup: 'cup moved',
    open: 'fairway reopened', restsod: 'sod rested a day', fix: 'fairway repaired', movedrop: 'drop area moved', keepshort: 'temporary green kept', expedite: 'repairs expedited', backleft: 'opened with a back-left pin', restgreen: 'green rested a day', wide: 'wider fairway kept', plant: 'replacement planted', adopt: 'new route kept', restore: 'old route restored', dry: 'reopened as usual', drain: 'drainage installed', shortcut: 'shortcut restored', space: 'tee times spaced out', monitor: 'patch monitored', replace: 'replacement scheduled', late: 'watered first, opened late', gradual: 'opened on time', patrol: 'morning patrols funded', endpatrol: 'patrols ended', keeppin: 'pin kept, old spot cleaned', briefly: 'closed briefly for cleanup' });
  // What he says as he goes off to do the first thing.
  const GOING = {
    emergency: 'Crew’s on the way. I’ve told them which hole. The big one.', standard: 'Crew’s booked. I’ll keep people from peeking in.', defer: 'All right. I’ll put a rope around it and act natural.',
    sod: 'Sod’s on the truck. The boars have been billed.', drop: 'I’ve painted a box. Put the ball in the box.', tempgreen: 'I’ve mowed a little green up front. Nobody tell the big one.', close1: 'No. 1’s shut. I’ll find my roller.',
    clear: 'Saws are out. Keep back, and mind the leaves.', around: 'Cones are out. Follow the orange.', pump: 'Pump’s running. It sounds like me getting up in the morning.', detour: 'Signs are up. It’s the long way, but it’s dry.',
    patch: 'Patched. I’m not proud, but I’m dry.', section: 'I’m digging. See you in the morning.', shoo: 'I’m going over there to be reasonable with them.', cup: 'Cup’s moved. I didn’t make eye contact.'
  };
  const going = id => GOING[id] || '';
  const AFTER = {
    open: 'Open it is. I’ve asked it to be brave.', restsod: 'One quiet day. I’ll stand near it and look unfriendly.', fix: 'Good. I’ll tell the boars it’s been handled.', movedrop: 'New spot’s painted. Same price as the old one.',
    keepshort: 'Short opener it is. Everybody loves an easy one.', expedite: 'The crew’s staying late. They’d like it noted.', backleft: 'Back-left it is. Aim away from the donuts.', restgreen: 'Lights out on No. 1. See you in the morning.',
    wide: 'Wide open. My old job got a little easier and a little sadder.', plant: 'One tree, on order. Give it forty years.', adopt: 'It’s the hole now. I’ll tell the scorecards.', restore: 'Old route’s back tomorrow. The detour was starting to believe in itself.',
    dry: 'Back to normal. I’ll keep the pump where I can see it.', drain: 'Pipe’s in. Let it rain. Politely.', shortcut: 'Shortcut’s back tomorrow. I’ll leave the sign up for sentiment.', space: 'Done. Folks can take the scenic way without company.',
    monitor: 'I’ll check on it. That’s the job now, apparently.', replace: 'New pipe goes in tonight. I’ll miss the patch. No I won’t.', late: 'Sprinklers are on. First group can read the paper.', gradual: 'Doors open. The grass will catch up.',
    patrol: 'I’ve got the morning shift. The geese know my truck.', endpatrol: 'All right. I’ll wave at them on my way in.', keeppin: 'I’ll clean around the golfers. They won’t clean around me.', briefly: 'Two hours. I’ve cleaned up after worse.'
  };
  const DONE = {
    open: n => n + ' is open again. Mind the new grass.', restsod: n => n + ' is open, and the sod took.', fix: n => n + ' has its fairway back. The drop area’s retired.', movedrop: n => n + ' grew back by itself. Grass is more patient than I am.',
    keepshort: n => 'The real green’s open on ' + n + '. The short one had a good run.', expedite: n => 'The real green’s open on ' + n + '. You can hardly see the donuts.', backleft: n => 'The whole green’s back on ' + n + '. Put the cup wherever you like.', restgreen: n => n + ' is open and rolling true.',
    wide: n => n + ' is open, with more fairway than it had last week.', plant: n => n + ' is open, tree and all.', adopt: n => 'The old tree’s cleared off ' + n + '. The new route stays.', restore: n => n + ' is back on its old line.',
    dry: n => n + ' is dry and open.', drain: n => n + ' is dry and open, with somewhere for the water to go.', shortcut: n => 'The shortcut’s open on ' + n + '. Tee times are back to normal.', space: n => 'The water’s gone from ' + n + '. Tee times are back to normal.',
    monitor: n => n + ' has greened up. The patch is still holding.', replace: n => n + ' has new pipe. I’ve crossed it off the list.', late: n => n + ' got its drink. The course is open.', gradual: n => n + ' has greened up nicely.',
    patrol: n => 'Green’s clear on ' + n + '. I’ll be out there every morning this week.', endpatrol: n => 'Green’s clear on ' + n + '. For now.', keeppin: n => 'The cup’s back where it belongs on ' + n + '.', briefly: n => n + ' is open. The cup’s back, and so is my appetite.'
  };
  const gusTomorrow = 'Gus reports back at tomorrow’s opening.', gusUsed = 'Gus reports back in the morning, once groups have played it.';
  function firstRows(G, incident, id, p, f) {
    const S = G.s, h = S.holes.find(h => h.id === incident.hole), N = 'hole ' + incident.hole, end = S.day + p.days, short = f.open + ' holes', closedToday = 'Closed today. Groups play the other ' + short + '. ' + fewer(f);
    return ({
      sod: ['The patch is ruts and mud for the rest of today. Shots off it fly about a quarter shorter.', 'The new sod is down by tomorrow, ' + at8(S.day + 1) + '.', gusTomorrow],
      drop: [cap(N) + ' stays open. A ball that ends in the patch gets a free drop behind it.', 'The grass grows back by itself by day ' + end + '.', gusUsed],
      tempgreen: ['The first stays open with a short green on the fairway. The hole plays shorter until then.', 'Our own crew fixes the real green around play, by day ' + end + '.', gusTomorrow],
      close1: [closedToday, 'A repair crew has the green to itself and finishes by day ' + end + '.', p.wait > 1 ? 'Gus reports back on day ' + (S.day + p.wait) + ', when the first corner is ready.' : gusTomorrow],
      clear: [closedToday, 'The tree is gone by tomorrow, ' + at8(S.day + 1) + '.', gusTomorrow],
      around: [cap(N) + ' stays open on a marked route around the tree.', 'The tree stays where it fell until you decide. Low shots can still hit it.', gusUsed],
      pump: [(p.closed ? closedToday : cap(N) + ' stays open today, and the water plays as a penalty area.'), 'Dry by tomorrow, ' + at8(S.day + 1) + '.', gusTomorrow],
      detour: [cap(N) + ' stays open by the long way around. It slows every group down, and a busy course can back up behind it.', 'Balls in the water get a free drop. It drains by itself by day ' + end + '.', gusUsed],
      patch: [cap(N) + ' stays open. The wet stretch plays as a penalty area today.', p.short ? 'That’s everything in the till, and the supplier will take it.' : 'Water’s back to the dry turf tonight.', 'A patch is a patch. Gus checks it at tomorrow’s watering.'],
      section: [closedToday, 'New pipe in the ground tonight, good for at least ' + P.PIPE + ' days.', gusTomorrow],
      shoo: ['The green stays open today, geese and all. Putts run a little slow.', 'Shooed off kindly and cleaned up by tomorrow, ' + at8(S.day + 1) + '.', gusTomorrow],
      cup: ['Golfers putt to a clean corner of the green. The geese keep the middle.', 'Left alone, they move on by day ' + end + '.', gusTomorrow]
    })[id].concat(p.covered ? ['Insurance pays another ' + cash(p.covered) + '.'] : []).map(t => row('', t));
  }
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const WHY = {
    boar: i => 'The fairway on hole ' + i.hole + ' is torn up right where drives land.',
    prank: i => 'Tire tracks cross the whole first green' + (i.severity === 'Major' ? ', and some of them are deep.' : ', so putts slow down in the ruts.'),
    lightning: i => 'A fallen ' + (window.FairWorld.toolName?.(window.FairGame.s.terrain, i.fallen.kind) || i.fallen.kind).toLowerCase() + ' lies across play on hole ' + i.hole + '.',
    flood: i => (i.bunker ? 'The bunkers' : 'The low ground') + (i.bridge ? ' and the bridge' : '') + ' on hole ' + i.hole + (i.bunker || i.bridge ? ' are' : ' is') + ' under water.',
    irrigation: i => 'One stretch of hole ' + i.hole + ' is flooded and another isn’t getting any water.',
    goose: i => 'Geese are on the green at hole ' + i.hole + ', and golfers don’t like the mess.'
  };
  function announceMore(G, incident, preview, where) {
    const f = G.incidentFacts() || fake(G, incident), S = G.s, list = G.disasters.plans(incident), ev = f.event, tomorrow = ev && ev.day === S.day + 1, ids = Object.keys(list);
    const opts = ids.map(id => { const p = list[id], off = !preview && S.cash < p.cost ? 'You need ' + cash(p.cost - S.cash) + ' more.' : '', rows = firstRows(G, incident, id, p, f);
      if (tomorrow && p.closed && p.wait > 1) rows.splice(1, 0, row('', 'Tomorrow’s ' + ev.name.toLowerCase() + ' would play ' + ev.holes + ' holes.'));
      return option('data-alert-choice', id, FIRST[id], 'story', p.cost ? cash(p.cost) : '$0', rows, { off }) }).join('');
    return shell(G, incident, { flash: 'Breaking', minute: incident.minute, preview, alt: 'The damage on the course', tag: incident.type, where, line: STORIES[incident.id].open(context(G, incident)), why: WHY[incident.id](incident), count: 2, options: opts });
  }
  const WORD = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
  // What the first groups did, in numbers the game kept.
  function evidence(G, incident, balls) {
    const t = incident.story, h = G.s.holes.find(h => h.id === incident.hole), n = t.groups?.length || 0; if (!n) return '';
    const avg = Math.round((h.par + t.over / t.scores) * 10) / 10;
    return cap(WORD(n)) + (n === 1 ? ' group has' : ' groups have') + ' played it since, averaging ' + avg + ' on the par ' + (PAR[h.par] || h.par) + '.' + (balls ? ' ' + (t.drops ? cap(WORD(t.drops)) + (t.drops === 1 ? ' ball' : ' balls') + ' needed the drop area.' : 'Nobody has needed the drop area yet.') : '');
  }
  function followMore(G, incident) {
    const f = G.incidentFacts(), t = incident.story, S = G.s, D = window.FairDisasters, D2 = G.disasters, h = S.holes.find(h => h.id === incident.hole), H = 'hole ' + incident.hole, Hc = 'Hole ' + incident.hole, left = incident.repair.daysLeft, end = S.day + left, tom = 'tomorrow, ' + at8(S.day + 1), ev = f.event?.today ? f.event : null, extra = D2.extraMinutes();
    const closedToday = 'Closed today. Groups play the other ' + f.open + ' holes. ' + fewer(f), evShort = ev ? 'Today’s ' + ev.name.toLowerCase() + ' plays ' + ev.holes + ' holes, and the sponsor pays the club ' + cash(ev.short.club) + ' instead of ' + cash(ev.full.club) + '.' : '';
    const drained = D2.book.protection.drainage !== undefined, back = Math.round(P.FLOCK.chance * 100), was = h.temp?.yards || h.yards, plays = h.points && !h.temp?.points ? h.yards : h.yards;
    const R = {
      open: ['Golfers play straight through it from this morning.', 'The sod stays tender through day ' + (S.day + D.TENDER - 1) + '. Shots off it fly 12% shorter, and some golfers will say so in reviews.'],
      restsod: ['The sod is marked off today. A ball that ends on it gets a free drop beside it, and the hole stays open.', 'Tomorrow it plays like the rest of the fairway.'],
      fix: ['Fresh turf over the whole patch, finished by day ' + (S.day + incident.days) + '.', 'The drop area stays until then.'],
      movedrop: ['The new spot is level with the patch, so golfers lose less distance.', 'The grass grows back by itself by day ' + end + '.'],
      keepshort: ['The first plays ' + h.yards + ' yards instead of ' + was + '.', 'Our own crew finishes the real green on day ' + end + '.'],
      expedite: ['The real green reopens ' + tom + ', instead of day ' + end + '.', 'The temporary green stays in play today.'],
      backleft: ['The first reopens this morning with the cup in the clean corner. Putts across the old tracks still run slow.', 'The cup goes back to the middle on day ' + Math.max(end, S.day + 1) + '.'],
      restgreen: [closedToday, evShort, 'The whole green opens ' + tom + ', with no tracks left.'],
      wide: ['The ground where the tree stood is mowed into fairway for good. There’s more room for drives.', Hc + ' reopens this morning.'],
      plant: ['The same kind of tree goes back in the same spot, so the hole plays the way it used to.', Hc + ' reopens this morning.'],
      adopt: ['The detour becomes the hole for good: ' + Math.round(yardsOf(G, h)) + ' yards, mowed and on the scorecard.', 'The crew clears the old tree on its regular rounds, by day ' + (S.day + 2) + '.'],
      restore: ['The tree is cleared and the old ' + was + '-yard route is back ' + tom + '.', 'Golfers use the detour today.'],
      dry: [Hc + ' plays normally from this morning.', 'It floods as easily as it did before.'],
      drain: drained ? ['The club’s drains already help everywhere. This adds a line here, and ' + H + ' won’t flood again.', Hc + ' plays normally from this morning.'] : ['Drains across the whole club. Floods become about half as likely, and burst pipes and sinkholes less likely too.', Hc + ' plays normally from this morning.'],
      shortcut: ['The water is pumped off and the short way is open ' + tom + '.', 'The detour stays in use today.'],
      space: ['One tee time in three comes off the sheet until the water’s gone on day ' + end + '.', 'Fewer golfers, and shorter waits behind the detour.'],
      monitor: ['The dry turf greens up by day ' + end + '.', 'For the next ' + P.WATCH + ' days a burst pipe is twice as likely, and it would probably be this one.'],
      replace: ['New pipe goes in tonight, while the course is closed.', 'It’s good for at least ' + P.PIPE + ' days, and the dry turf is green again tomorrow.'],
      late: ['The first tee opens at ' + G.formatTime(P.LATE) + ' instead of 8:00 AM, so the earliest groups are lost.', ev ? 'Today’s ' + ev.name.toLowerCase() + ' tees off at ' + G.formatTime(P.LATE) + ' too.' : '', 'The dry turf gets a full soak and plays normally today.'],
      gradual: ['Golfers tee off at 8:00 AM as usual.', 'The dry stretch comes back over the next ' + days(left) + '. Shots off it fly 5% shorter, and some golfers will mention it.'],
      patrol: ['Charged with daily upkeep for ' + P.PATROL.days + ' days.', 'No geese will settle on any green while it runs.'],
      endpatrol: ['Gus goes back to his other mornings.', 'There’s about a ' + (drainedFence(D2) ? '1 in 4' : '1 in 3') + ' chance they’re back on this green within ' + P.FLOCK.to + ' days.'],
      keeppin: [Hc + ' stays open and golfers finish at the new pin today.', 'The crew cleans the middle around them, and the cup moves back ' + tom + '.'],
      briefly: [Hc + ' is closed until ' + G.formatTime(P.BRIEF) + '. The first groups play the other ' + f.open + ' holes.', evShort, 'Our own crew cleans the whole green, and the cup goes back to the middle.']
    };
    const why = {
      sod: () => 'The crew laid it yesterday and it’s rooting.', drops: () => evidence(G, incident, true), short: () => 'The real green has ' + days(left) + ' of repairs left.',
      corner: () => 'The rest of the green has ' + days(Math.max(1, left)) + ' of repairs left.', cleared: () => 'The crew finished clearing overnight. ' + Hc + ' is safe to play again.', route: () => evidence(G, incident) + (incident.story.groups.length ? ' It plays ' + h.yards + ' yards instead of ' + was + '.' : ''),
      pumped: () => 'The crew finished overnight. ' + Hc + ' is dry.', detour: () => evidence(G, incident) + ' The water will be gone by day ' + end + '.', held: () => 'The wet stretch has drained, and the dry one is getting water again.',
      newpipe: () => 'The new section passed its test this morning.', clean: () => 'The crew finished overnight and nobody got pecked.', newpin: () => 'Geese are still in the middle of the green, and golfers are putting around them.'
    }[t.branch]();
    const opts = BRANCH[t.branch].map(id => { const rule = P.ANSWERS[id], p = D2.priced(rule), rows = R[id].filter(Boolean).concat(p.covered ? ['Insurance pays another ' + cash(p.covered) + '.'] : []).map(x => row('', x)); return option('data-story-answer', id, LABEL[id], 'answer', id === 'patrol' ? cash(p.cost) + ' a day' : cash(p.cost), rows, { off: S.cash < p.cost ? 'You need ' + cash(p.cost - S.cash) + ' more.' : '' }) }).join('');
    return shell(G, incident, { flash: 'Gus', minute: S.minutes, alt: Hc + ' this morning', tag: incident.type + ' · ' + cap(RECORD[t.choice]), where: Hc + ' · ' + incident.holeName, line: STORIES[incident.id][t.branch]({ ...context(G, incident), extra }), why, count: 2, options: opts });
  }
  const drainedFence = d => d.book.protection.fence !== undefined;
  const yardsOf = (G, h) => { const l = P.lineOf(h); let n = 0; for (let i = 1; i < l.length; i++) n += Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y); return n * G.YARDS };
  function statusMore(G, i) {
    const t = i.story, end = G.s.day + i.repair.daysLeft; if (!t.answer) return t.due == null ? cap(RECORD[t.choice]) + '. Gus will report back.' : '';
    return ({ restsod: 'The sod is marked off today. Balls on it get a free drop.', fix: 'New turf by day ' + end + '. The drop area is in use until then.', movedrop: 'The drop area is in use until day ' + end + '.', keepshort: 'The temporary green is in use until day ' + end + '.', expedite: 'The real green reopens tomorrow.', backleft: 'The cup is back-left until day ' + end + '.', restgreen: 'The green reopens tomorrow.', adopt: 'The new route is permanent. The old tree is cleared by day ' + end + '.', restore: 'The old route is back tomorrow.', shortcut: 'The short way is open again tomorrow.', space: 'Tee times are spaced out until day ' + end + '.', monitor: 'The dry turf greens up by day ' + end + '.', replace: 'New pipe goes in tonight.', late: 'The course opens at ' + G.formatTime(P.LATE) + ' today.', gradual: 'The dry turf greens up by day ' + end + '.', keeppin: 'The cup moves back tomorrow.', briefly: 'The green reopens at ' + G.formatTime(P.BRIEF) + '.' })[t.answer] || '';
  }
  // Lightning needs a tree to tell its story about; without one it keeps the older announcement.
  const has = (id, incident) => id === 'sinkhole' || P.has(id, incident);
  return Object.freeze({ has, answers: b => BRANCH[b] || [], announce, followUp, record, closing, after, going, status, SOD });
})();
