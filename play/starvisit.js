(window.FairBuild||={})['starvisit.js']='sig164';
/* A playing visit: now and then a star from the helicopter plays three holes and says what they think of the course.
   They join the course as a real golfer (g.star in s.guests), so every shot, wait and splash comes from the same
   simulation as everyone else's, but they stay out of the reviews, the scores and the books. State is in s.starVisit:
   next (day the next one can come), last (who played lately), visit (the one that's booked or under way), lift (what a
   Loved it is doing) and log (every verdict). venues.js flies the helicopter and asks claim() when it books a flight. */
window.FairStarVisit = (() => {
  'use strict';
  const A = window.FairWorld, HASH = A.hash, clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
  const RULES = { rating: 70, first: 3, gap: [8, 12], notice: 2, rest: 6, land: [570, 630], loved: 80, mixed: 60, days: 5, crowd: .08, cap: 1.6, luck: 3, back: 3, again: [4, 25],
    weights: { course: 35, holes: 30, shape: 15, pace: 10, taste: 10 }, home: 1050, gone: 1062, keep: 40 };
  // Only stars with a row here play. Lines are what they say when it really happens.
  const PLAY = {
    dot: { they: 'she', them: 'her', their: 'her', cares: 'short walks between holes', skill: { range: 1.02, spread: .7 }, warm: 0,
      say: { hello: ['Three holes. Keep up.'], water: ['I’ve outlived better golf balls than that one.', 'That pond’s had its lunch.'], sand: ['I should have brought a bucket.'], clip: ['Who put a tree there? Fire him.'], wait: ['I’m seventy-four. Let’s move it along.'],
        putt: ['Right in the heart. Write that down.', 'I could do that in slippers.'], drive: ['Still got it. Never lost it.'], close: ['That’ll do nicely.'], mess: ['My lawn looks better, and I’ve given up on my lawn.'], good: ['The tee’s right there. I like a course with manners.'], bad: ['I’d have packed a sandwich for this walk.'], skip: ['Skipping one? At my age that’s a gift.'], early: ['That’s enough for me. The light’s going.'] },
      loved: ['My knees want to buy a house here.', 'Sixty years of golf, and this goes near the top.'], mixed: ['It’s nice. My sister’s nice, too.', 'I’d come back if somebody else drove.'], not: ['I’ve had better mornings at the dentist.', 'I was promised golf. I’ll wait.'],
      bye: { loved: ['Save me a tee time. A morning one.', 'Tell the pilot to circle once. I want another look.'], mixed: ['I’ll send you a postcard. It’ll have notes.', 'Not bad. I’ve married worse.'], not: ['At least the helicopter has a seat.', 'I’ll be home by lunch. That’s something.'] }, back: 'They told me you fixed it. I’m old, so I came quickly.', fixed: 'Well, look at that. Somebody listened to an old woman.' },
    // Magnus is Scottish, and it should sound like it.
    magnus: { they: 'he', them: 'him', their: 'his', cares: 'long holes', skill: { range: 1.4, spread: 1.05 }, warm: 0,
      say: { hello: ['Right. Point me at somethin’ far away.'], water: ['The loch takes what it wants.', 'Och. That’s me started a reef.'], sand: ['Fine. I’ll dig, then.'], clip: ['Yon tree started it.'], wait: ['I could’ve walked tae the green and back by now.'],
        putt: ['Wee hole. Big day.', 'I can be gentle. Dinnae tell a soul.'], drive: ['That’s gone a wee bit far, methinks.', 'Away ye go! Somebody warn the next village.'], close: ['I meant tae go past it.'], mess: ['I’ve seen battlefields in better nick.'], good: ['Now that’s a hole. I cannae see the end of it.'], bad: ['Och, I could throw it there.'], skip: ['Closed? I’d have gone straight through.'], early: ['It’s gettin’ dark. I only lose tae the dark.'] },
      loved: ['I gave it everythin’ and it stayed on the property. Magnificent.', 'My mother’s goin’ tae hear about this place.'], mixed: ['Aye, it’s good. I’d have liked it louder.', 'I’ve broken clubs over less. I’ve broken them over more, mind.'], not: ['Tell the pilot tae keep her runnin’.', 'I came a long way tae be this calm.'],
      bye: { loved: ['Haste ye back, they say. Aye, I will.', 'I’d stay, but I’m oot o’ golf balls.'], mixed: ['No’ bad. That’s high praise where I’m from.', 'I left a wee dent in your ball washer.'], not: ['The helicopter’s grand, I’ll say that.', 'Dinnae fash. I’ve seen worse. Once.'] }, back: 'They tell me ye’ve sorted it. Show me, then.', fixed: 'Aye. Ye fixed it. I’m no’ cryin’, it’s the wind.' },
    odette: { they: 'she', them: 'her', their: 'her', cares: 'your weakest hole, because that’s the one she’ll remember', skill: { range: 1.15, spread: .45 }, warm: -5, worth: 2,
      say: { hello: ['Let’s get this over with.'], water: ['Wet.', 'The pond may keep it.'], sand: ['Beige.'], clip: ['The tree was in the way. So was the course.'], wait: ['I’m aging.'],
        putt: ['Obviously.', 'It had no choice.'], drive: ['Yes.'], close: ['Adequate.'], mess: ['No.'], good: ['This one may stay.'], bad: ['I’ve noticed this hole.'], skip: ['A mercy.'], early: ['The sun is leaving. I understand why.'] },
      loved: ['I smiled. Nobody saw it, and nobody can prove it.', 'It was good. Don’t make a fuss.'], mixed: ['It has grass. I’ll give it that.', 'I’ve forgotten worse.'], not: ['No.', 'I’d rather not discuss it.'],
      bye: { loved: ['If anyone asks, I hated it.', 'You may tell people I was here.'], mixed: ['The helicopter was the right length.', 'We needn’t make this a habit.'], not: ['Fly faster.', 'Don’t wave.'] }, back: 'You changed something. I noticed.', fixed: 'Better. I won’t say it twice.' },
    otis: { they: 'he', them: 'him', their: 'his', cares: 'par fives, because his back foot needs the room', skill: { range: 1.1, spread: 1 }, warm: 0,
      say: { hello: ['Morning. Mind the foot.'], water: ['Foot slid. Ball swam.', 'That pond came out of nowhere. So did the foot.'], sand: ['Well, now the shoe’s full.'], clip: ['The foot was aiming at that tree. I wasn’t.'], wait: ['I’ll just stand here on both feet. It’s nice.'], putt: ['Kept both feet down for that one.', 'The foot had no part in it.'], drive: ['Went forty yards farther than the foot did.', 'That’s the sound of a man nearly falling over.'], close: ['Close enough to shuffle to.'], mess: ['I’d slip on this if I hadn’t already.'], good: ['Now that’s a long one. Plenty of room to fall over.'], bad: ['Short hole. The foot barely woke up.'], skip: ['Saves the shoes.'], early: ['Can’t see my feet anymore. That’s when it gets dangerous.'] },
      loved: ['The foot and I agree on something for once.', 'I fell over twice and didn’t mind either time.'], mixed: ['Pleasant. A little short of runway.', 'I’d call it a fair walk with some golf in it.'], not: ['I’ve had better footing on a boat.', 'The foot wants to leave, and I’m inclined to let it.'],
      bye: { loved: ['Put me down for next year. Put the foot down, too.', 'Best three holes I ever slid through.'], mixed: ['I’ll be back when the shoes dry.', 'Tell the grass no hard feelings.'], not: ['Mind the step. I won’t.', 'I’ve left a shoe out there. Keep it.'] }, back: 'Heard you fixed it. The foot was curious.', fixed: 'You fixed it. The foot stood still out of respect.' },
    quill: { they: 'he', them: 'him', their: 'his', cares: 'three different kinds of hole, with a safe way and a brave way', skill: { range: 1, spread: 0.85 }, warm: 0,
      say: { hello: ['I’ve prepared a chart.'], water: ['I failed to account for the pond being there.', 'A splash of eleven inches. Interesting.'], sand: ['Sand. Several million variables.'], clip: ['The tree was not in the model.'], wait: ['Eight minutes a hole, by my measurement. This is not that.'], putt: ['As calculated. The calculations are not available.', 'The numbers were nervous, but they held.'], drive: ['The slide rule is smoking.', 'A small round of applause for physics.'], close: ['Within the margin of error.'], mess: ['The grass here has reached a conclusion of its own.'], good: ['Two answers to one question. I like this hole.'], bad: ['I’ve already solved this one. Twice.'], skip: ['An incomplete sample. How irritating.'], early: ['Insufficient light. I must round up.'] },
      loved: ['I came for data and left with a feeling.', 'I’ve checked it three times. It’s wonderful.'], mixed: ['A strong hypothesis. Weak middle section.', 'Promising. Show your work.'], not: ['I’ve graded this in pencil, out of kindness.', 'The conclusion doesn’t follow from the bunkers.'],
      bye: { loved: ['I’ll be citing this course.', 'My findings are cheerful. That’s rare.'], mixed: ['Revise and resubmit.', 'I’ve left some notes. Forty pages.'], not: ['I’d like those three data points back.', 'We’ll call it a control group.'] }, back: 'I see you’ve read my notes.', fixed: 'You corrected it. Nobody ever corrects it.' },
    bernie: { they: 'he', them: 'him', their: 'his', cares: 'no waiting on the tee and a grill that’s open', skill: { range: 0.98, spread: 0.9 }, warm: 0,
      say: { hello: ['Let’s go, let’s go. I’ve got a table at noon.'], water: ['That’s one way to rinse it.', 'Boil it, it’s a dumpling.'], sand: ['Beach day. I didn’t bring a towel.'], clip: ['Who parks a tree there?'], wait: ['I’ve waited less for a brisket.'], putt: ['Quick and clean. Like a good lunch.', 'In the hole. Next!'], drive: ['Half a swing, whole lot of ball.', 'And I didn’t even go back all the way.'], close: ['Right by the plate.'], mess: ['I’d send this back.'], good: ['Nobody in front of us. I could cry.'], bad: ['There’s a line. I didn’t come out here to stand in a line.'], skip: ['Good. Closer to lunch.'], early: ['It’s dark. That’s dinner.'] },
      loved: ['In, out, delicious.', 'Five stars. I’d have given six, but I had to go.'], mixed: ['Good food, slow kitchen. You know what I mean.', 'It’s fine. My cousin has a place like this.'], not: ['I’ve had faster soup.', 'I came hungry and I’m leaving hungry.'],
      bye: { loved: ['Same time next week. Save my stool.', 'If you’re ever in town, you eat free.'], mixed: ['I’ll give it another shot. After lunch.', 'Work on the wait. The rest’ll come.'], not: ['Start the thing. I can still make noon.', 'No tip. Fine, small tip.'] }, back: 'All right, I hear there’s no line now.', fixed: 'Now that’s service. In and out.' },
    sunny: { they: 'she', them: 'her', their: 'her', cares: 'water and sand, and lots of it', skill: { range: 1.12, spread: 1.1 }, warm: 5,
      say: { hello: ['Three holes! That’s almost four!'], water: ['Splash! Did you see how high it went?', 'It wanted to swim! Good for it!'], sand: ['Sand! My favorite of all the dirts!'], clip: ['I hugged a tree with a golf ball!'], wait: ['More time to look at everything!'], putt: ['It went in! It actually lives there now!', 'Oh, I love when they do that!'], drive: ['Bye, ball! Write to us!', 'I hit it and it just kept going!'], close: ['Look how close! We’re neighbors!'], mess: ['It’s so natural out here! Extremely natural!'], good: ['A pond and a bunker! You shouldn’t have!'], bad: ['It’s very green! Just green! All of it!'], skip: ['A surprise! I love a surprise!'], early: ['The stars are coming out! Other ones!'] },
      loved: ['I’m moving in! I’ll live in the bunker!', 'This is the best day! I say that a lot, but look at it!'], mixed: ['I liked all of it! Some parts I liked faster!', 'So nice! Could it be wetter?'], not: ['I had fun! I had to bring most of it!', 'It has so much room to get better! So much!'],
      bye: { loved: ['I took some sand home! You can have it back!', 'I waved at every hole! They’re all my friends!'], mixed: ['Bye! Add a pond! Bye!', 'See you soon! I’ll bring a towel anyway!'], not: ['Everybody has a day like this! Even golf courses!', 'Chin up! It’s only grass!'] }, back: 'You fixed it! I told everybody you would!', fixed: 'I cried a little! The good kind!' },
    kip: { they: 'he', them: 'him', their: 'his', cares: 'tidy holes, with nothing out of place', skill: { range: 0.97, spread: 0.75 }, warm: 0,
      say: { hello: ['Nobody touch the trousers.'], water: ['A crease in an otherwise flat pond.', 'I’ll need that ball pressed.'], sand: ['Sand gets in the pleats. Everybody knows this.'], clip: ['That tree wants trimming.'], wait: ['I’m using the time to fold a towel.'], putt: ['Crisp.', 'No wrinkles in that one.'], drive: ['Straight as a seam.', 'Hold the finish. Thank you.'], close: ['A neat little shot.'], mess: ['I’ve seen laundry in better order.'], good: ['Not a blade out of line. I may need a moment.'], bad: ['Somebody left this one in the dryer.'], skip: ['Skip it. We’ll come back when it’s pressed.'], early: ['I can’t see my creases. We’re done.'] },
      loved: ['I would wear this course.', 'Spotless. I checked behind the bunkers.'], mixed: ['Presentable from the front.', 'It needs one more pass with the iron.'], not: ['I’ve sent back shirts for less.', 'I’d like to speak to whoever hung this up wet.'],
      bye: { loved: ['Keep it on a hanger.', 'I’ll recommend you to my tailor.'], mixed: ['Steam it and call me.', 'A little starch. That’s all it wants.'], not: ['I’ll be burning the socks.', 'Cold wash. Start again.'] }, back: 'I’m told it’s been pressed.', fixed: 'There. Doesn’t that hang better?' },
    juniper: { they: 'she', them: 'her', their: 'her', cares: 'something to look at and tees nobody else is standing near', skill: { range: 1.12, spread: 0.6 }, warm: 0,
      say: { hello: ['No hurry. I brought tea.'], water: ['Listen to that. Lovely little plop.', 'It’ll be calmer in there.'], sand: ['Mm. Warm.'], clip: ['Hello, tree.'], wait: ['This is my favorite part, honestly.'], putt: ['It knew the way.', 'Didn’t even wake the hole up.'], drive: ['Just let it go. There it goes.', 'I barely remember swinging.'], close: ['It’s resting. Good idea.'], mess: ['It’s a bit loud, this grass.'], good: ['Oh, I could sit here all afternoon.'], bad: ['Not much to daydream about.'], skip: ['Then we’ll sit a minute.'], early: ['Bedtime for golf.'] },
      loved: ['I dozed off on the tee. Highest compliment I have.', 'I’d like to be left here, please.'], mixed: ['Nice. It nearly got quiet.', 'I almost relaxed. We were close.'], not: ['I’ve been to calmer airports.', 'My shoulders went up and stayed up.'],
      bye: { loved: ['Wake me when we’re back again.', 'I’ve never been so sorry to hear a helicopter.'], mixed: ['Plant something. Then leave it alone.', 'I’ll think about it. Slowly.'], not: ['Shh. It’s over.', 'I’m going to go look at a wall for a while.'] }, back: 'Somebody whispered that it’s nicer now.', fixed: 'There it is. Now nobody say anything.' },
    rex: { they: 'he', them: 'him', their: 'his', cares: 'a view with some height, some wind or some ocean in it', skill: { range: 1.18, spread: 0.95 }, warm: 0,
      say: { hello: ['Three holes. Seats upright, please.'], water: ['Water landing. Everybody stay calm.', 'We’ll be sending divers.'], sand: ['Rough strip. I’ve landed on worse.'], clip: ['Clipped the tower.'], wait: ['Holding pattern. Sit tight.'], putt: ['Touchdown.', 'Right down the center line.'], drive: ['Climbing to ten thousand feet.', 'Somebody check that for ice.'], close: ['Smooth approach.'], mess: ['I’ve seen jungle strips kept better.'], good: ['Would you look at that. I’d fly over it twice.'], bad: ['Flat as a hangar floor.'], skip: ['Diverting. Happens to the best of us.'], early: ['No runway lights. We’re turning back.'] },
      loved: ['I’d have paid to fly over it. You let me walk.', 'Finest stopover I’ve had since the divorce.'], mixed: ['Decent field. Low ceiling.', 'Good visibility, not much to see.'], not: ['I’ve had better views from inside a cloud.', 'I kept looking for the emergency exits.'],
      bye: { loved: ['I’ll buzz the clubhouse on the way out. Wave.', 'Keep my slot open.'], mixed: ['We’ll circle back sometime.', 'Cloudy with a chance of golf.'], not: ['Wheels up. Don’t wait for the bags.', 'I’m logging this as weather.'] }, back: 'Tower says you’ve made repairs.', fixed: 'Now that’s a clean approach. Well done, ground crew.' },
    priya: { they: 'she', them: 'her', their: 'her', cares: 'greens in good shape, because she plans on making everything', skill: { range: 0.95, spread: 0.4 }, warm: 0,
      say: { hello: ['Leave the flag out. I won’t need it.'], water: ['It’ll be fine. The next one’s going in.', 'That doesn’t count. I wasn’t putting.'], sand: ['I can putt out of this.'], clip: ['The tree moved.'], wait: ['I’ve already made this putt. I’m waiting to watch it.'], putt: ['Yes.', 'You can pick that up now.'], drive: ['Fine. Now for the good part.', 'I only hit it far so I can putt sooner.'], close: ['That’s in from there. I’m only being polite.'], mess: ['You could lose a putter in this.'], good: ['Whoever cuts this green, I’d like to meet them.'], bad: ['Somebody’s been landing planes on this green.'], skip: ['I made it anyway. In my head.'], early: ['I can putt in the dark. You can’t watch in it.'] },
      loved: ['The greens told the truth. All three of them.', 'I missed one on purpose so it’d feel real.'], mixed: ['The putts were good. I supplied those.', 'I made everything. The greens only helped a little.'], not: ['I made it anyway. I shouldn’t have had to.', 'I’ve putted on better carpets. In motels.'],
      bye: { loved: ['Frame the hole. Any of them.', 'I’ll be thinking about that second green.'], mixed: ['Roll them once more. Then call me.', 'I’m still undefeated. You’re working on it.'], not: ['The greens owe me an apology.', 'I’ll remember this one, and it won’t be nice.'] }, back: 'I hear somebody fixed the greens. Let’s see.', fixed: 'It rolled like it wanted to go home.' }
  };
  const WORD = { loved: 'Loved it', mixed: 'Mixed', not: 'Not impressed' };
  const WATCH = { any: ['Is that {name}?', 'Don’t stare. Stare a little.', 'I’m going to act like I didn’t notice.', 'My wife is never going to believe this.', '{first} just nodded at me. I think.'] };
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1), S = n => n === 1 ? '' : 's';
  const named = ids => ids.length < 2 ? 'hole ' + ids[0] : 'holes ' + ids.slice(0, -1).join(', ') + ' and ' + ids.at(-1);

  function create(s, api) {
    const book = s.starVisit ||= {}; book.log ||= []; book.last ||= [];
    const star = id => window.FairStars[id], now = () => s.day * 1440 + s.minutes, roll = (a, b) => HASH(a, (s.mapSeed || 1) + b, 1171);
    const pad = () => Object.values(s.props).find(p => p?.kind === 'helipad'), golfer = () => s.guests.find(g => g.star) || null;
    // A line that fits, never the same one twice in a visit.
    const pick = (id, topic, seed) => { const used = book.visit ? book.visit.used ||= [] : [], l = PLAY[id].say[topic].filter(x => !used.includes(x)), t = l[Math.floor(HASH(seed, s.day, 1181) * l.length)]; if (t && book.visit) used.push(t); return t };
    const plans = () => api.plans(), links = () => s.terrain === 'links';
    const gap = (a, b) => A.distance(a, b);

    // ---------- Who comes, and when ----------
    function choose() { const all = Object.keys(PLAY), rest = book.last.slice(-Math.min(RULES.rest, all.length - 1)), pool = all.filter(id => !rest.includes(id)); return pool[Math.floor(roll(s.day, 3) * pool.length)] }
    // ---------- Coming back ----------
    // After a Mixed or Not impressed, the one thing they named is worth fixing: put it right and they come back once.
    // `was` is what it measured then. Ball marks heal by themselves, so those don't earn a second visit.
    const gauge = f => { const h = s.holes.find(h => h.id === f.hole), kept = f.holes.map(id => s.holes.find(h => h.id === id)).filter(Boolean); return f.k === 'course' ? api.courseRating() : f.k === 'pace' ? -(api.wait(f.hole) ?? f.was * -1) : f.k === 'shape' ? h ? 100 * (1 - Math.max(api.wear(h.id), api.damage(h.id))) : 0 : f.k === 'holes' ? h ? quality(h).value : 0 : kept.length ? taste(f.star, kept).value : 0 };
    const NEED = { course: 3, pace: 2, shape: 100, holes: 5, taste: 10 };
    const promise = (v, r) => { const w = r.worst, k = w.k; if (v.back || k === 'shape' && !w.rough || k === 'taste' && ['kip', 'priya'].includes(v.star) || k === 'pace' && !w.hole) return null; const f = { star: v.star, day: s.day, k, hole: w.hole || null, holes: v.played.map(x => x.hole), result: v.result }; f.was = k === 'pace' ? -(w.wait || 0) : gauge(f); if (k === 'holes') f.plan = api.quality(s.holes.find(h => h.id === f.hole)).design; return f };
    const mended = f => { if (f.k === 'shape') return gauge(f) >= 95; if (f.k === 'pace') { const w = api.wait(f.hole); return s.day >= f.day + 2 && w != null && w <= Math.max(3, -f.was * .5) } if (f.k === 'holes') { const h = s.holes.find(h => h.id === f.hole); if (!h) return true; return api.quality(h).design >= Math.min(96, f.plan + 4) } return gauge(f) >= Math.min(f.k === 'course' ? 99 : 96, f.was + NEED[f.k]) };
    function checkFix() {
      const f = book.fix; if (!f || book.visit) return; if (s.day > f.day + RULES.again[1]) { book.fix = null; return }
      if (f.done || !pad() || !ready() || !mended(f)) return; f.done = s.day; const p = PLAY[f.star];
      api.message('Helipad', star(f.star).name + ' heard you put things right' + (f.hole ? ' on hole ' + f.hole : '') + '. ' + cap(p.they) + '’s coming back for another look.', 'starvisit', false); book.next = Math.max(s.day + RULES.notice, f.day + RULES.again[0]);
    }
    const ready = () => s.holes.length >= 9 && !!s.charter.mode && s.holes.filter(h => !api.closed(h.id)).length >= 3;
    // Asked when the helicopter books its next flight for `day`. Returns a playing visit in its place, or null.
    // every is how many days apart the helicopter comes: a daily pad keeps its ordinary visits until the day itself.
    function claim(day, every = 2) {
      const due = v => every < 2 && day < v.day ? null : { star: v.star, day: v.day, start: v.start };
      if (book.visit) return book.visit.status === 'booked' && book.visit.day >= s.day ? due(book.visit) : null;
      if (!ready()) return null; book.next ??= s.day + RULES.first;
      const when = Math.max(s.day + RULES.notice, book.next); if (when > day + 1 || !book.fix?.done && api.courseRating() < RULES.rating) return null;
      const f = book.fix?.done ? book.fix : null; reserve(f ? f.star : choose(), when, f); return due(book.visit);
    }
    function reserve(id, day, f) {
      const start = RULES.land[0] + Math.floor(roll(day, 5) * (RULES.land[1] - RULES.land[0]));
      const v = book.visit = { star: id, day, start, status: 'booked', pick: null, route: [], played: [], skipped: [], waits: 0, told: s.day }; if (f) { v.back = f.result; v.again = v.pick = s.holes.some(h => h.id === f.hole) ? f.hole : null; book.fix = null } plan();
      const p = PLAY[id], n = star(id).name;
      api.message('Helipad', n + (v.back ? ' is coming back to play three holes ' : ' is coming to play three holes ') + when(v) + '. ' + cap(p.they) + ' cares about ' + p.cares + '. You can choose one of the holes. If you don’t, ' + p.they + '’ll play ' + named(v.route) + '.', 'starvisit', false);
      api.celebrate('starcoming', { star: id, name: n, when: when(v), cares: p.cares, back: !!v.back }); api.save(); return { star: id, day, start };
    }
    const when = v => v.day <= s.day ? 'today' : v.day === s.day + 1 ? 'tomorrow' : 'on day ' + v.day;
    // Three holes in a row on one course, so they walk green to tee like anybody else. route holds hole ids.
    function plan() {
      const v = book.visit, list = plans(), split = api.split(), P = pad(), runs = []; if (!v) return;
      const open = i => i < s.holes.length && !api.closed(s.holes[i].id);
      for (let i = 0; i < s.holes.length; i++) { const run = [i, i + 1, i + 2]; if (!run.every(open) || split && i < 18 && i + 2 >= 18) continue; runs.push(run) }
      let from = runs; if (v.pick) { const own = runs.filter(r => r.some(i => s.holes[i].id === v.pick)); if (own.length) from = own }
      // Opening tees are where the tee sheet queues, so nobody starts there unless it's asked for.
      else { const calm = runs.filter(r => !r.some(i => i === 0 || split && i === 18)); if (calm.length) from = calm }
      if (!from.length) { v.route = s.holes.filter(h => !api.closed(h.id)).slice(0, 3).map(h => h.id); return }
      const far = r => P ? gap(P, s.holes[r[0]].tee) + gap(P, s.holes[r[2]].pin) : 0;
      const like = r => !['dot', 'magnus'].includes(v.star) ? taste(v.star, r.map(i => s.holes[i])).value * .45 : v.star === 'magnus' ? r.reduce((n, i) => n + s.holes[i].yards, 0) / 14 : v.star === 'dot' ? -r.reduce((n, i) => n + list[i].walk, 0) * 2 : 0;
      v.route = from.map(r => [like(r) - far(r) * .7, r]).sort((a, b) => b[0] - a[0])[0][1].map(i => s.holes[i].id);
    }
    // What each hole offers this star, for the page where one is picked: [words, whether it's a worry].
    function note(id, h) {
      const word = x => x >= 82 ? 'Strong' : x >= 68 ? 'Fine' : 'Weak', p = plans()[h.id - 1];
      if (id === 'dot') return Math.round(p.walk * A.YARDS / 5) * 5 + ' yd walk'; if (id === 'magnus') return h.yards + ' yd'; if (id === 'otis') return h.par === 5 ? 'Par five!' : h.yards + ' yd';
      if (id === 'bernie') { const w = api.wait(h.id); return w == null ? 'No wait' : w < 1 ? 'No wait' : Math.round(w) + ' min wait' }
      if (id === 'sunny') { const n = splash(h); return n > .3 ? 'Lots' : n > .1 ? 'Some' : 'Dry' } if (id === 'rex') { const r = rise(h); return seaside(h) ? 'Ocean' : r > 4 ? 'Hilly' : r > 1.5 ? 'Rolling' : 'Flat' }
      if (id === 'quill') return p.choices > .2 ? 'Two ways' : 'One way'; if (id === 'kip') return shape(h) >= 95 ? 'Spotless' : shape(h) >= 80 ? 'Tidy' : 'Messy'; if (id === 'priya') { const n = api.marks(h.id); return n < 3 ? 'Smooth' : n + ' ball marks' }
      if (id === 'juniper') return word(taste(id, [h]).value); return word(quality(h).value);
    }
    function setPick(id) { const v = book.visit; if (!v || v.status !== 'booked') return false; v.pick = id || null; v.seen = true; plan(); api.save(); return true }

    // ---------- The visit ----------
    const spot = () => { const P = pad(); return P ? A.padSpot(s, P) : { ...A.HOUSE_DOOR } };
    function say(g, text, delay = 0, last = 9) { if (text) { g.chatMoment = { text, icon: 'heart', delay: now() + delay, until: now() + delay + last, topic: 'star' }; g.spoke = now() + delay } }
    const quiet = g => now() - (g.spoke ?? -99) < 11;
    function land(v) {
      v.route = v.route.filter(id => s.holes.some(h => h.id === id)); if (v.route.length < 3 || v.route.some(id => api.closed(id))) plan();
      if (!v.route.length) return false;
      const at = spot(), i = s.holes.findIndex(h => h.id === v.route[0]), g = api.guest(s.nextGuest++, i, at.x, at.y, 0), h = s.holes[i];
      Object.assign(g, { star: v.star, name: star(v.star).name, ball: { ...h.tee }, phase: 'transfer', teeGroup: g.id, teeGroupSize: 1, wait: 1, firstHole: i, priorX: at.x, priorY: at.y, arriving: true }); if (links()) g.caddie = true;
      s.guests.push(g); v.status = 'playing'; v.out = now(); say(g, v.back ? PLAY[v.star].back : pick(v.star, 'hello', 1)); return true;
    }
    const blocked = () => api.event();
    // Every game minute, after the helicopter.
    function tick() {
      if (s.minutes % 30 === 0) checkFix(); const v = book.visit; if (!v) return; const heli = api.heli(), P = pad();
      if (v.status === 'booked') {
        if (!P || s.day > v.day) { book.visit = null; return }
        if (s.day !== v.day || !heli?.play) return;
        // Never on a tournament day: they come the day after instead.
        if (s.minutes < heli.start && blocked()) { v.day++; heli.day++; if (!v.moved) api.message('Helipad', star(v.star).name + ' doesn’t like a crowd. With an event on today, ' + PLAY[v.star].they + '’ll come tomorrow.', 'starvisit', false); v.moved = (v.moved || 0) + 1; return }
        if (s.minutes >= heli.start + 14) { if (land(v)) heli.away = true; else { delete heli.play; book.visit = null; book.next = s.day + 3 } }
        return;
      }
      const g = golfer(); if (!g) { if (v.status === 'playing') close(v, null); return }
      if (!g.homeward) {
        if (g.phase === 'ready' && g.teeHold === 'clearance' && g.clearanceMinutes === 5) say(g, pick(v.star, 'wait', g.hole));
        // Leave time to get back before the club closes.
        const speed = links() ? 2 : 3.2, late = RULES.home - gap(g, spot()) / speed; if (s.minutes >= late && g.phase !== 'shot') { v.early = true; say(g, pick(v.star, 'early', 2)); goHome(g) }
        else if (blocked() && g.swings === 0 && g.phase !== 'shot') { v.early = true; goHome(g) }
      }
      watchers(g);
      if (s.minutes >= RULES.gone) { s.guests = s.guests.filter(o => o !== g); back() }
    }
    // Join the line at the tee behind whoever is already there or has teed off. Groups still warming up or on their way go after.
    function queue(g) {
      const v = book.visit, h = s.holes[g.hole]; if (!v || !h) return; g.teeOrder = Math.max(g.teeGroup - 1e6, ...s.guests.filter(o => o !== g && o.hole === g.hole && ['ready', 'shot', 'walk', 'regroup'].includes(o.phase)).map(o => (o.teeOrder ?? o.teeGroup ?? o.id) + .5)); delete g.arriving;
      if (quiet(g)) return; const c = shape(h), t = taste(v.star, [h]); if (c < 70) say(g, pick(v.star, 'mess', g.hole)); else if (t.value >= 85) say(g, pick(v.star, 'good', g.hole)); else if (t.value < 50) say(g, pick(v.star, 'bad', g.hole));
    }
    // After each stroke, before the ball lands.
    function struck(g, h, o) {
      const v = book.visit; if (!v) return; const yards = o.far * A.YARDS, club = g.shotClub;
      const what = o.wet ? 'water' : o.clipped ? 'clip' : g.sunk && club === 'putter' && o.from > .22 ? 'putt' : g.sunk ? '' : o.land === 'bunker' ? 'sand' : g.swings === 1 && o.land === 'fairway' && yards > 190 ? 'drive' : club !== 'putter' && o.land === 'green' && o.left < .22 ? 'close' : '';
      if (!what) return; (v.saw ||= []).push([h.id, what]); if (what === 'water' || what === 'putt' || !quiet(g)) say(g, pick(v.star, what, g.hole + g.swings), club === 'putter' ? 2 : 3);
    }
    // The ball is in. Keep the hole and let them enjoy it.
    function holed(g, h) {
      const v = book.visit, strokes = g.swings + (g.fieldNotes?.penalties || 0), wait = g.clearanceMinutes || 0; if (v) { v.played.push({ hole: h.id, par: h.par, strokes, wait, shape: Math.round(shape(h)) }); v.waits += wait }
      const good = strokes <= h.par || v?.saw?.some(x => x[0] === h.id && x[1] === 'putt'); if (good && star(g.star).cheer !== 'none') g.cheer = { from: now(), until: now() + 3 }; g.after = now() + (good ? 3 : 1);
    }
    // Where to after a hole, or after one closes under them.
    function next(g) {
      const v = book.visit; if (!v) { goHome(g); return true } if (g.homeward) return true;
      const done = new Set(v.played.map(p => p.hole));
      for (const id of v.route) {
        if (done.has(id) || v.skipped.includes(id)) continue; const i = s.holes.findIndex(h => h.id === id);
        if (i < 0 || api.closed(id)) { v.skipped.push(id); say(g, pick(v.star, 'skip', id)); continue }
        Object.assign(g, { hole: i, phase: 'transfer', swings: 0, teeHold: '', travel: null, arriving: true, sunk: false, pickedUp: false }); delete g.clearanceMinutes; delete g.teeWaitingSince; delete g.teeOrder; delete g.cheer; return true;
      }
      goHome(g); return true;
    }
    function goHome(g) {
      const at = spot(); Object.assign(g, { homeward: true, phase: 'transfer', swings: 0, teeHold: '', travel: null, sunk: false, pickedUp: false, toGrill: at, fieldNotes: null }); delete g.cheer; delete g.teeWaitingSince; delete g.clearanceMinutes;
      const v = book.visit; if (v && !v.result) judge(v);
    }
    // They've reached the helicopter.
    function back() { const v = book.visit; if (v) close(v, api.heli()) }
    function close(v, heli) {
      if (!v.result) judge(v); heli ||= api.heli();
      if (heli?.play) { heli.away = false; heli.leave = Math.max(s.minutes + 7, heli.start + 20); heli.quote = v.bye }
      book.last.push(v.star); if (book.last.length > 8) book.last.shift();
      const r = clamp((api.courseRating() - RULES.rating) / 30, 0, 1); book.next = v.result ? v.day + clamp(RULES.gap[1] - Math.floor(r * 2.5 + roll(v.day, 7) * 2), ...RULES.gap) : s.day + 3; book.visit = null; api.save();
    }

    // Golfers nearby turn to look, and a few hold up a minute if nobody is waiting on them.
    function watchers(g) {
      if (g.homeward || g.phase === 'transfer' || s.minutes % 4) return; const v = book.visit, near = s.guests.filter(o => !o.star && !o.eventId && ['ready', 'regroup', 'walk'].includes(o.phase) && gap(o, g) < 8).sort((a, b) => gap(a, g) - gap(b, g)).slice(0, 4);
      for (const o of near) { o.react = { kind: 'watch', target: { x: g.x, y: g.y }, until: now() + 4 }; if (o.phase === 'ready' && o.starPause !== v.day && !api.behind(o)) { o.wait = (o.wait || 0) + 1; o.starPause = v.day; v.watched = (v.watched || 0) + 1 } }
      const o = near[0]; if (o && now() - (v.talk || 0) > 25 && !(o.chatMoment?.until >= now())) { v.talk = now(); const l = WATCH.any, n = star(v.star).name; o.chatMoment = { text: l[(v.lines = (v.lines || 0) + 1) % l.length].replace('{name}', n).replace('{first}', n.split(' ')[0]), icon: 'heart', delay: now(), until: now() + 8, topic: 'star' } }
    }

    // ---------- The verdict ----------
    // Shape of one hole: damage, overgrowth, then unrepaired divots and ball marks.
    function shape(h) { const d = api.damage(h.id), w = api.wear(h.id), n = api.scrapes(h.id); return clamp(100 - d * 55 - w * 130 - Math.min(24, Math.max(0, n - 4) * 2)) }
    function taste(id, holes) {
      const list = plans(), of = h => list[h.id - 1]; if (!holes.length) return { value: 60 };
      if (id === 'dot') { const w = holes.map(h => [of(h).walk, h]).sort((a, b) => a[0] - b[0]), m = w.reduce((n, x) => n + x[0], 0) / w.length, yd = x => Math.round(x * A.YARDS / 5) * 5; return { value: clamp(108 - m * 9), good: 'Short walks. It’s ' + yd(w[0][0]) + ' yards to hole ' + w[0][1].id + '.', bad: 'The walk to hole ' + w.at(-1)[1].id + ' is ' + yd(w.at(-1)[0]) + ' yards.', fix: 'Move the tee closer to the green before it.', hole: w.at(-1)[1].id } }
      if (id === 'magnus') { const y = holes.map(h => [h.yards, h]).sort((a, b) => b[0] - a[0]), m = y.reduce((n, x) => n + x[0], 0) / y.length; return { value: clamp((m - 120) / 3.1), good: 'Hole ' + y[0][1].id + ' runs ' + y[0][0] + ' yards.', bad: 'Hole ' + y.at(-1)[1].id + ' is only ' + y.at(-1)[0] + ' yards.', fix: 'Reroute it longer, or point him at a longer stretch next time.', hole: y.at(-1)[1].id } }
      const n = holes.length, mean = f => holes.reduce((t, h) => t + f(h), 0) / n, by = f => holes.map(h => [f(h), h]).sort((a, b) => b[0] - a[0]);
      if (id === 'otis') { const five = holes.filter(h => h.par === 5), long = by(h => h.yards); return { value: clamp(five.length * 30 + (long[0][0] - 120) / 5 + 6), good: five.length > 1 ? five.length + ' par fives in three holes.' : 'Hole ' + long[0][1].id + ' is a proper par five.', bad: five.length ? 'Only one par five in the three.' : 'Not a par five in the three.', fix: s.holes.some(h => h.par === 5) ? 'Point him at hole ' + s.holes.find(h => h.par === 5).id + ' next time.' : 'Build one. 440 yards or longer does it.', hole: null } }
      if (id === 'quill') { const kinds = new Set(holes.map(h => h.par)).size, two = holes.filter(h => of(h).choices > .2).length, plain = by(h => -of(h).choices)[0][1]; return { value: clamp(16 + kinds * 20 + two / n * 34), good: kinds > 2 ? 'A par three, a four and a five in a row.' : two > 1 ? two + ' holes with a safe way and a brave way.' : 'Hole ' + by(h => of(h).choices)[0][1].id + ' has a safe way and a brave way.', bad: kinds < 2 && n > 1 ? 'Three par ' + ['', '', '', 'threes', 'fours', 'fives'][holes[0].par] + ' in a row.' : 'There’s only one way to play hole ' + plain.id + '.', fix: kinds < 2 && n > 1 ? 'Reroute one of them shorter or longer.' : 'Put sand or water beside the short way and leave a clear way round.', hole: plain.id } }
      if (id === 'bernie') { const v = book.visit, w = v?.played.length ? v.waits / v.played.length : mean(h => api.wait(h.id) || 0), top = by(h => v?.played.find(p => p.hole === h.id)?.wait ?? (api.wait(h.id) || 0))[0]; return { value: clamp((api.grill() ? 100 : 62) - Math.max(0, w - 1) * 11), good: api.grill() ? 'No line, and the grill was open.' : 'Nobody made him wait.', bad: w > 3 || api.grill() ? 'He stood in line at hole ' + top[1].id + '.' : 'There’s nowhere to get lunch.', fix: w > 3 || api.grill() ? 'A marshal helps, and so does a shorter hole before it.' : 'Open the grill in the clubhouse.', hole: w > 3 ? top[1].id : null } }
      if (id === 'sunny') { const w = by(splash); return { value: clamp(28 + mean(splash) * 125), good: 'Hole ' + w[0][1].id + ' has everything to fall into.', bad: 'Hole ' + w.at(-1)[1].id + (splash(w.at(-1)[1]) < .1 ? ' has hardly any water or sand.' : ' could use more water or sand.'), fix: 'Dig a pond or a bunker beside it.', hole: w.at(-1)[1].id } }
      if (id === 'kip') { const w = by(shape); return { value: clamp(mean(shape) * 1.6 - 62), good: 'Hole ' + w[0][1].id + ' didn’t have a blade out of place.', bad: 'Hole ' + w.at(-1)[1].id + ' was untidy.', fix: 'Repairs, mowing and a quieter day all help.', hole: w.at(-1)[1].id, rough: rough(w.at(-1)[1]) } }
      if (id === 'juniper') { const f = h => clamp(34 + of(h).framed * 26 + (of(h).dressed || 0) * 46 + Math.min(4, crowding(h)) * 5), w = by(f), near = crowding(w.at(-1)[1]) < 2.6; return { value: mean(f), good: 'Hole ' + w[0][1].id + ' is worth sitting down for.', bad: 'Hole ' + w.at(-1)[1].id + (near ? ' has a tee right beside somebody else’s green.' : ' doesn’t have much to look at.'), fix: near ? 'Move that tee somewhere quieter.' : 'Plant along it or put something worth seeing beside it.', hole: w.at(-1)[1].id } }
      if (id === 'rex') { const mph = A.windAt(s)?.mph || 0, sea = holes.filter(seaside), w = by(h => rise(h) + (seaside(h) ? 9 : 0)); return { value: clamp(40 + sea.length / n * 45 + Math.min(40, mean(rise) * 7) + Math.min(22, mph)), good: sea.length ? 'You can see the ocean from hole ' + sea[0].id + '.' : w[0][0] > 2.5 ? 'Hole ' + w[0][1].id + ' has some height to it.' : mph + ' mph of wind, and he loved it.', bad: 'Hole ' + w.at(-1)[1].id + (rise(w.at(-1)[1]) < 1.5 ? ' is flat as a runway.' : ' doesn’t have much of a view.'), fix: 'Raise a hill beside it or carve a valley through it.', hole: w.at(-1)[1].id } }
      if (id === 'priya') { const f = h => clamp(100 - Math.max(0, api.marks(h.id) - 1) * 7 - api.wear(h.id) * 90 - api.damage(h.id) * 60), w = by(f), bad = w.at(-1)[1]; return { value: mean(f), good: 'The green on hole ' + w[0][1].id + ' rolled perfectly.', bad: 'The green on hole ' + bad.id + (api.marks(bad.id) > 7 ? ' is covered in ball marks.' : ' has a few ball marks.'), fix: 'About a fifth heal every night. Fewer golfers on it helps.', hole: bad.id, rough: rough(bad) } }
      const q = holes.map(h => [quality(h).value, h]).sort((a, b) => a[0] - b[0])[0]; return { value: clamp((q[0] - 40) * 1.7), good: 'Even the weakest of the three, hole ' + q[1].id + ', held up.', bad: 'Hole ' + q[1].id + ' was the weakest of the three.', fix: quality(q[1]).fix, hole: q[1].id, rough: api.damage(q[1].id) > .05 || api.wear(q[1].id) > .05 };
    }
    const rough = h => api.damage(h.id) > .05 || api.wear(h.id) > .05;
    // Points down a hole, and how much sand or water lies beside it (0 to 1), how much it rises and falls, and the sea.
    const down = h => { const l = h.points ? h.points.map(([x, y]) => ({ x, y })) : [h.tee, h.pin], o = []; for (let i = 1; i < l.length; i++) { const n = Math.max(2, Math.ceil(gap(l[i - 1], l[i]))), a = l[i - 1], b = l[i], d = gap(a, b) || 1; for (let k = 0; k <= n; k++) o.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, u: -(b.y - a.y) / d, v: (b.x - a.x) / d }) } return o };
    const splash = h => { const l = down(h); return l.filter(p => [-3, -2, -1, 0, 1, 2, 3].some(k => ['water', 'bunker'].includes(A.material(s, p.x + p.u * k, p.y + p.v * k)))).length / l.length };
    const rise = h => { const z = down(h).flatMap(p => [-4, 0, 4].map(k => A.elevation(s, p.x + p.u * k, p.y + p.v * k))); return Math.max(...z) - Math.min(...z) };
    const seaside = h => A.shoreX(h.tee.y) != null && down(h).some(p => Math.abs(p.x - A.shoreX(p.y)) < 10);
    const crowding = h => Math.min(9, ...s.holes.filter(o => o !== h).map(o => Math.min(o === s.holes[s.holes.indexOf(h) - 1] ? 9 : gap(o.pin, h.tee), gap(o.tee, h.tee))));
    // A good hole under knee-high grass isn't a good hole today.
    const quality = h => { const q = api.quality(h); return { ...q, value: q.value * clamp(1 - .8 * api.wear(h.id) - .35 * api.damage(h.id), 0, 1) } };
    function score(v) {
      const holes = v.played.map(p => s.holes.find(h => h.id === p.hole)).filter(Boolean), W = RULES.weights, p = PLAY[v.star], n = holes.length || 1;
      const mean = f => holes.reduce((t, h) => t + f(h), 0) / n, waits = v.played.map(x => [x.wait, x.hole]).sort((a, b) => b[0] - a[0]), q = holes.map(h => ({ h, ...quality(h) })).sort((a, b) => b.value - a.value), sh = holes.map(h => [v.played.find(x => x.hole === h.id).shape, h]).sort((a, b) => a[0] - b[0]);
      const parts = { course: api.courseRating(), holes: mean(h => quality(h).value), shape: mean(h => v.played.find(x => x.hole === h.id).shape), pace: clamp(100 - Math.max(0, v.waits / n - 2) * 8), taste: taste(v.star, holes).value };
      const luck = Math.round((roll(v.day, 11) * 2 - 1) * RULES.luck), total = clamp(Object.keys(W).reduce((t, k) => t + W[k] * parts[k] / 100, 0) + p.warm + luck + (v.back ? RULES.back : 0));
      // What moved it most, measured from a decent 75. Each played hole answers for its own share, and damage or long grass owns everything it cost that hole.
      const pts = (k, value, share = 1) => W[k] * share * (value - 75) / 100, t = taste(v.star, holes), why = [];
      for (const x of q) if (!rough(x.h)) why.push({ k: 'holes', v: x.value, n: pts('holes', x.value, 1 / n), hole: x.h.id, good: 'Hole ' + x.h.id + '. ' + x.good, bad: 'Hole ' + x.h.id + '. ' + x.bad, fix: x.fix });
      for (const [c, h] of sh) { const d = api.damage(h.id) > .05, w = api.wear(h.id) > .05; why.push({ k: 'shape', v: c, n: pts('shape', c, 1 / n) + (rough(h) ? pts('holes', quality(h).value, 1 / n) : 0), hole: h.id, rough: rough(h), good: 'Hole ' + h.id + ' was in perfect shape.', bad: 'Hole ' + h.id + (d ? ' is still damaged.' : w ? ' is overgrown.' : ' is covered in divots and ball marks.'), fix: d ? 'Finish the repairs.' : w ? 'Mow it or send in the crew.' : 'They grow back at night. A quieter day helps.' }) }
      if (waits[0]) why.push({ k: 'pace', v: parts.pace, n: pts('pace', parts.pace), hole: waits[0][1], wait: waits[0][0], good: 'Hardly any waiting on the tees.', bad: (/^(8|11|18|8\d)$/.test(waits[0][0]) ? 'An ' : 'A ') + waits[0][0] + ' minute wait on the tee at hole ' + waits[0][1] + '.', fix: 'Groups back up there. A marshal helps, and so does a shorter hole before it.' });
      if (!t.rough) why.push({ k: 'taste', v: t.value, n: pts('taste', t.value), hole: t.hole, good: t.good, bad: t.bad, fix: t.fix });
      const c = api.weak(), course = { k: 'course', n: pts('course', parts.course), hole: c.hole, good: 'A course rated ' + Math.round(parts.course) + '.', bad: 'The course is rated ' + Math.round(parts.course) + ', held back most by ' + c.name.toLowerCase() + '.', fix: c.fix };
      // What they came for gets the credit over something as good that anybody would say.
      const best = why.slice().sort((a, b) => b.n + (b.k === 'taste') * .7 - a.n - (a.k === 'taste') * .7)[0], worst = [...why.filter(x => x.v < 92), course].filter(x => x !== best && !(x.k === best.k && x.hole === best.hole)).sort((a, b) => a.n - b.n)[0];
      return { total: Math.round(total * 10) / 10, parts: Object.fromEntries(Object.entries(parts).map(([k, x]) => [k, Math.round(x)])), luck, best: (best.n > 0 ? best : course).good, worst };
    }
    function judge(v) {
      if (!v.played.length) { v.quote = ''; api.message('Helipad', star(v.star).name + ' couldn’t get a hole in today. ' + cap(PLAY[v.star].they) + '’ll try again in a few days.', 'starvisit'); return }
      const r = score(v), p = PLAY[v.star], result = v.force || (r.total >= RULES.loved ? 'loved' : r.total >= RULES.mixed ? 'mixed' : 'not'), l = p[result], used = book.log.filter(x => x.star === v.star).map(x => x.quote);
      const fresh = l.filter(q => !used.includes(q)), pool = fresh.length ? fresh : l; v.result = result; v.quote = pool[Math.floor(roll(v.day, 13) * pool.length)];
      const up = v.back && ['not', 'mixed', 'loved'].indexOf(result) > ['not', 'mixed', 'loved'].indexOf(v.back); if (up) v.quote = p.fixed;
      // Something else to say at the helicopter, so the card and the goodbye never match.
      v.bye = p.bye[result][Math.floor(roll(v.day, 17) * p.bye[result].length)];
      const entry = { day: s.day, star: v.star, name: star(v.star).name, result, quote: v.quote, holes: v.played.map(x => x.hole), scores: v.played.map(x => x.strokes), score: r.total, parts: r.parts, best: r.best, worst: r.worst.bad, hole: r.worst.hole || null, fix: r.worst.fix, early: !!v.early, forced: !!v.force, before: v.back || null, better: !!up };
      // One thing to fix, and a second visit if it's fixed. A newer verdict takes the place of an older one.
      if (result !== 'loved') { const f = promise(v, r); if (f) { book.fix = f; entry.again = true } }
      // Loved it: a signed photo for the clubhouse, taken on the best of the holes. A second one replaces the first.
      if (result === 'loved') { const had = (book.photos ||= {})[v.star], best = v.played.map(x => s.holes.find(h => h.id === x.hole)).filter(Boolean).sort((a, b) => quality(b).value - quality(a).value)[0]; book.photos[v.star] = { day: s.day, hole: best?.id || entry.holes[0], n: (had?.n || 0) + 1 }; entry.photo = had ? 'again' : 'new' }
      entry.gain = result === 'loved' ? reward(v, r.total) : null; book.log.unshift(entry); book.log.length = Math.min(book.log.length, RULES.keep);
      api.note('Helipad', entry.name + ' played ' + named(entry.holes) + '. ' + WORD[result] + '.'); api.celebrate('verdict', entry);
    }
    // Loved it: more golfers for five days at a public course, or a few people wanting to join a private club.
    function reward(v, total) {
      const worth = PLAY[v.star].worth || 1, name = star(v.star).name;
      if (s.charter.mode === 'private') { const n = (total >= 92 ? 3 : total >= 86 ? 2 : 1) * worth, got = api.members(n, name.split(' ')[0] + ' loved it'); return { members: got } }
      book.lift = { star: v.star, name, from: s.day + 1, to: s.day + RULES.days, n: RULES.crowd * worth };
      const all = api.pull(); return { crowd: Math.round((crowd(all, true) - 1) * 100), to: book.lift.to, all: Math.round((all * crowd(all, true) - 1) * 100), others: all > 1.005 };
    }
    // The lift on top of everything else that's drawing golfers, held so it all stays under the cap.
    function crowd(others = 1, ahead = false) { const l = book.lift; return !l || s.charter.mode === 'private' || !ahead && (s.day < l.from || s.day > l.to) ? 1 : clamp(RULES.cap / others, 1, 1 + l.n) }
    const lifting = () => book.lift && s.day >= book.lift.from && s.day <= book.lift.to && s.charter.mode !== 'private' ? book.lift : null;

    // For the screen: what the chip should say, or null.
    function status() {
      const v = book.visit; if (!v) return null; const n = star(v.star).name, g = golfer();
      if (v.status === 'booked') return v.day === s.day && s.minutes >= v.start - 2 ? { stage: 'landing', star: v.star, name: n, text: 'Landing at the helipad' } : { stage: 'booked', star: v.star, name: n, text: 'Plays here ' + when(v), seen: v.seen };
      if (!g) return null; const i = v.played.length + v.skipped.length + 1; return { stage: 'playing', star: v.star, name: n, text: g.homeward ? 'Heading back to the helicopter' : g.phase === 'transfer' ? 'On the way to hole ' + s.holes[g.hole].id : 'Hole ' + s.holes[g.hole].id + ', ' + Math.min(3, i) + ' of ' + v.route.length };
    }
    function thought(g) { const m = g.chatMoment; return { icon: 'heart', text: m && m.until >= now() ? m.text : g.homeward ? book.visit?.bye || '' : star(g.star).tag + '.' } }
    // Local and preview hosts: a visit right now, or with the two days' notice.
    function force(id, verdict, ahead, back) {
      if (!PLAY[id]) return 'That star doesn’t play yet. Try ' + Object.keys(PLAY).join(', ') + '.'; if (!pad()) return 'Build a helipad first.'; if (s.holes.length < 9) return 'Open nine holes first.';
      s.guests = s.guests.filter(g => !g.star); book.visit = null; if (!ahead && (s.minutes > 720 || s.night)) { s.night = null; s.minutes = 600 }
      const r = reserve(id, ahead ? s.day + 2 : s.day, WORD[back] ? { result: back, hole: null } : null), v = book.visit; if (!ahead) { v.start = s.minutes + 2; s.celebrations = s.celebrations.filter(c => c.id !== 'starcoming') } if (WORD[verdict]) v.force = verdict;
      api.fly({ ...r, start: v.start }); return '';
    }
    return { book, claim, setPick, plan, tick, queue, struck, holed, next, back, score, judge, crowd, lifting, status, thought, force, golfer, shape, quality, taste, note, checkFix, when, profile: g => ({ name: 'Visiting star', target: 60, hunger: 999, weights: [24, 8, 10, 13, 36, 9], ...PLAY[g.star]?.skill }), RULES };
  }
  return Object.freeze({ create, RULES, PLAY, WORD, named });
})();
