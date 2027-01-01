(window.FairBuild||={})['feed.js']='sig197';
/* CymFeed: the club's own social feed. Every post reports something that really happened in the simulation, and nothing
   on it changes how the club plays. This file decides what gets posted, by whom, and how likes and comments come in.
   feed-panel.js draws it, takes the snaps and makes the share cards. State: s.feed. */
window.FairFeed = (() => {
  'use strict';
  const A = window.FairWorld;
  // One everyday post a day. Only big news (a hole, a building, a disaster, an ace and the largest milestones) goes up on top of it.
  const RULES = { keep: 70, perDay: 1, from: 690, span: 330, hold: 130, news: 1900, pics: 30, caption: 90 };
  // The hashtags. The first ones are always offered as filters once they have a post.
  const TAGS = {
    TheFringe: 'Odd things seen just off the fairway', TeaTimeTea: 'Gossip, all of it true', The19thHole: 'Feelings after a round',
    SnapAMoment: 'Pictures from around the course', BreakingGround: 'New holes and new buildings', MotionCarried: 'Votes, dues and rulings', ClubNews: 'The big days', LiveOn19: 'The televised open, before, during and after'
  };
  const STORY = { goose: 'GooseWatch', sinkhole: 'SinkholeSaga', boar: 'HogWild', prank: 'DonutGate', lightning: 'TimberTimes', flood: 'HighTide', irrigation: 'SprinklerGate' };
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], word = n => WORDS[n] || String(n), Word = n => word(n).replace(/^./, c => c.toUpperCase());
  const an = n => ([8, 11, 18].includes(n) || (n >= 80 && n < 90) ? 'an ' : 'a ') + n, yd = n => Math.round(n).toLocaleString('en-US');
  const CREW = { n: 'The crew', s: 'crew' }, GUS = { n: 'Gus', s: 'gus' }, PENNY = { n: 'Penny', s: 'penny' }, TV = { n: 'Channel 19', s: 'tv' }, CLUB = { n: 'Club committee', s: 'club' }, OWNER = { n: 'The owner', s: 'owner' };

  // ---------- Lines. Each group runs through all of its lines before one comes back. ----------
  const WILD = {
    deer: ['A deer walked across and didn’t rake anything.', 'Deer on the {h}. It had the right of way and it knew it.', 'We let a deer play through. No clubs, lovely manners.'],
    fox: ['A fox crossed the {h} like it had a tee time.', 'Fox sighting. It looked at my lie and kept walking.', 'Saw a fox near the {h}. It looked like it was meeting somebody.'],
    rabbit: ['Rabbit on the {h}. It looked busy.', 'There’s a rabbit by the {h} who has clearly read the pace of play policy.', 'A rabbit watched me putt. I’ve had worse galleries.'],
    hare: ['A hare went by at a pace the marshal would like.', 'Hare on the {h}. Gone before I found my glasses.'],
    jackrabbit: ['A jackrabbit covered the {h} in about four seconds. Take notes, everyone.', 'Jackrabbit. Then no jackrabbit.'],
    lizard: ['There’s a lizard on the {h} doing push-ups. That’s more than I’ve done.', 'A lizard and I have reached an understanding about this shade.']
  };
  const DISASTER = {
    boar: [['The boars brought the kids to work today. The fairway shows it.'], ['Day {n}. The boars left. Their work remains.', 'Day {n}. The {h} is still more of a garden than a fairway.']],
    prank: [['Someone has done donuts on the {h} green. The putting line is now a spiral.'], ['Day {n}. The tire tracks on the {h} still break left.']],
    lightning: [['Lightning took out a tree on the {h}. It had been in my way for years. I’d like it back.'], ['Day {n}. The tree on the {h} is lying down, but it isn’t resting.']],
    flood: [['The bunkers on the {h} have gone to sea.'], ['Day {n}. The {h} is still taking on water. So are my shoes.']],
    irrigation: [['The sprinklers on the {h} went off and never came back.'], ['Day {n}. The {h} is very well watered.']],
    sinkhole: [['The {h} has a new hole. It isn’t the one we’re aiming at.', 'There’s a sinkhole on the {h}. I’ve already lost a ball to it, just to be neighborly.'], ['Day {n}. The sinkhole has been promoted to a hazard. It has seniority now.', 'Day {n}. It’s still there. We looked in. It looked back.']],
    goose: [['The geese have taken the {h} green. They have demands.'], ['Day {n} of the goose occupation. Negotiations are ongoing. They have snacks.', 'Day {n}. Morale is high. Theirs.']]
  };
  // What a choice about a controversy looks like from the bar. One line for each.
  const RULING = {
    range: { split: 'Half the range goes to the high school team after three. They’re very polite, and they outdrive all of us.', offpeak: 'The high school team gets a later slot and the club is chipping in for their buckets. I’d like to be adopted.' },
    phantom: { roster: 'Every name on the booking now has to belong to a person. Vincent has reserved his right to appeal.', release: 'Empty spots get released the night before. Two golfers nobody ever met have lost their tee time.' },
    marshal: { standard: 'One pace standard for everybody. The marshal’s oldest friends are taking it hard.', starter: 'The marshal has moved to the first tee. He knows everybody, so it’s going slowly.' },
    sponsor: { verify: 'The scramble cards are being checked before anybody gets a trophy. Gordon brought his own pencil.', separate: 'The trophy goes to the best golf. The sponsor gets a plaque. It’s a nice plaque.' },
    affair: { policy: 'The manager had a quiet word with the pro. I’ve heard about it from four people.', leave: 'The pro is off for three days. Yoga is still on. That’s all I’m saying.' },
    hotdog: { late: 'The window at the turn now stays open for the last group. Democracy works, and it comes with mustard.', shelf: 'Cold food at the turn after four. It’s not a hot dog, but it’s near where one was.', warn: 'The window still closes at four. Now they tell you first, so it can hurt all round.' },
    frost: { order: 'Frost delay, original order. Everybody’s late, and everybody’s late in the right order.', protect: 'The frost delay didn’t move the later groups. The early risers have opinions and nowhere to be.', short: 'The frosted-out groups were offered a short round. Fewer holes, same socks.' },
    soldout: { deposit: 'There’s a deposit on morning bookings now. My imaginary friends have stopped golfing.', confirm: 'Captains have to confirm the night before. I’ve never known my friends’ plans in such detail.', standby: 'Standby golfers can fill the gaps now. I met three strangers and one of them owes me lunch.' },
    buckets: { reserve: 'Two range bays are being held for people with tee times. The rest of us are stretching.', limit: 'Ruling: one bucket when there’s a line. The tripod man has accepted this with dignity.', open: 'The range stays first come, first served. The tripod man is now a landmark.' },
    pitch: { watch: 'Somebody’s watching for ball marks now. I fixed one that wasn’t mine, just to be seen.', tools: 'Everyone gets a repair tool on the first tee. Nobody’s been accused of anything. It was still quiet.', crew: 'The greens crew went around and fixed every ball mark. Nobody has confessed.' },
    sand: { station: 'There’s a sand refill station now. We’ve got a bottle and no excuse.', check: 'The carts go out with full sand bottles now. Mine’s the heaviest thing I’ve ever ignored.', crew: 'A crew fills the divots every afternoon. The bottles are still empty. It’s about balance.' },
    tip: { pool: 'The bar tips go in the pool, and now the receipt says so. One tip, no plot.', choose: 'You can pick where your tip goes now. I’ve never felt so much pressure over a lemonade.', raise: 'The bar staff got a raise and the second tip screen is gone. Everyone’s smiling at a normal rate.' },
    board: { forum: 'There’s going to be a members’ forum. Please keep remarks under one campaign.', notice: 'Every candidate gets the same square of noticeboard. It’s all pins and promises over there.', ban: 'No campaigning on the property. We got four parking spaces back.' },
    bedside: { coach: 'The pro has been asked to apologize. He’s good with a slice. We’ll see about sorry.', clinic: 'There’s a blunt-feedback clinic now. People are signing up to be insulted at a set time.', compete: 'The pro’s working with tournament players now. They asked for it.' }
  };
  const ROUND = {
    under: ['{U} today. I’m telling strangers.', '{U} today. I’d like the course to stay exactly like this.', 'Finished {u}. My phone has been out since the last green.', '{U}. I’d like to thank the wind, the bounces and nobody else.', 'I came in {u} and I’ve told everyone in the parking lot.', '{U} today. I didn’t know the pencil went that way.'],
    even: ['Even par. I don’t know who that was, but I hope they come back.', 'Level par. I’m going to sit in the car for a minute.', 'Even par. I’m going home before it changes.', 'Even par. I kept checking the card like it was somebody else’s.'],
    good: ['{O} over. I’d have taken that at breakfast.', '{O} over, and one of those was the wind.', 'Only {o} over. The rest of the week can do what it likes.', '{O} over. I’ve told people it was less, so let’s keep this here.', '{O} over today. The swing showed up late but it showed up.', '{O} over. A respectable number. I’ve met worse numbers.', '{O} over and home in time for dinner.'],
    rough: ['{O} over. The company was under.', '{O} over par and I’m still not ready to go home.', '{O} over. I counted twice, hoping.', '{O} over. The sandwich was good, though I’m still here for the golf. Mostly.', '{O} over. In my defense, I was there for all of it.', '{O} over. The scenery had a good day.', '{O} over. I’ve decided the course won and we’re both happy.', '{O} over. The practice swings were excellent.'],
    birdie: ['Birdie on the {b}. The rest of the round is just what happened around it.', 'I made a birdie on the {b}. I may never need to do anything else.', 'Remember the {b}. I will.', 'One birdie, on the {b}. I’ve been smiling at strangers since.', 'The {b} gave me a birdie. I didn’t ask any questions.', 'Birdied the {b}. I’d like that hole’s number.', 'If anyone asks how today went, it was a birdie on the {b}.'],
    blowup: ['I made {a} on the {w}. We shook hands afterward.', 'The {w} took {s} shots off me. No hard feelings. Some feelings.', '{S} on the {w}. I’d play it again tomorrow. That’s the problem.', '{S} on the {w}. It’s only a number. It’s a big number.', 'I had a plan for the {w}. The {w} had one too.', '{S} on the {w}, and I still said good hole out loud.', 'Everything was going fine until the {w}. Then it was going fine again.'],
    evening: ['Last putt dropped with the sun right behind it. I stood there longer than I needed to.', 'Walked in with long shadows and a short pencil. Good day.', 'Late finish. Nobody in a hurry. That’s the whole review.', 'Shadows were longer than my drives by the end. No complaints.', 'Everybody went quiet on the last green. It wasn’t about the putt.', 'Same people, same last hole, same light. I hope we’re doing this when we’re ninety.'],
    first: ['We played all {t}. My feet know it. My heart doesn’t mind.', 'All {t}, start to finish. I’d forgotten how good the last one feels.', 'Walked off the last green like I’d been somewhere.', 'All {t} holes. I’d do it again, but sitting down first.', 'A full {t} with good people. That’s most of what I wanted from today.'],
    dusk: ['Ran out of daylight after {l}. Still undefeated on {r}.', 'It got dark after {l}. I’m calling {r} a tie.', 'We lost the light after {l}. I had a really good feeling about {r}.', 'Couldn’t see the flag after {l}. I’d like to say that’s why.', 'Called it at {l}. The sun left before we did.']
  };
  const REGULAR = {
    walter: ['Done by {time}. Rest of the day’s wide open, same as it was in ’94.', 'Walked in at {time}. I had some thoughts on that last pin and I’ve shared them with everyone.', 'In at {time}. I’d have been in sooner, but they let other people play.'],
    bob: ['Made it around. I won’t say which trees helped.', 'Three things I love: golf, trees, and a short walk between them.'], mortimer: ['Read every putt four times. Enjoyed most of them twice.', 'Took my time out there. It was my time.', 'Found my towel. It says MMP. It’s always going to say MMP.'],
    dave: ['Good round. I looked up for nearly all of it.', 'Played the whole round with one eye on my phone. The other eye had a nice time.'], johnny: ['Life’s like today’s round. You don’t get to pick the lies.', 'I learned something about myself out there. I’ve since forgotten it.'],
    vincent: ['The defense rests. The defense shot {o} over.', '{O} over. My client is disappointed. I am my client.'], rick: ['Not my day. Put that in writing, please.', '{O} over. See? This is what I keep telling people.'], gordon: ['All bets settled. Page two was very clear.', 'The final numbers are in. I’ll be by the door with the card.'],
    nigel: ['Lovely walk. The seven-iron and I are speaking again.', '{O} over, and every one of them was shapely.'], steve: ['I was there today. There’s a photo.', 'Played today. In daylight. Tell the others.']
  };
  // More lines for the groups above and below, in other shapes: a word or two, a question, a plain remark and now and then
  // somebody who needs to get it all out. pick() keeps two posts in a row from having the same shape (see shape()).
  const MORE = {
    'round-under': ['{U}.', 'Framing this.', '{U} today and I need you all to understand how unlikely that is. I have been playing this game for most of my life. I have bought the clubs. I have watched the videos, including the one with the broom. None of it ever did anything. Then today I stopped for a banana before the round and I went {u}. So that’s it. It’s bananas now. I’m going to the store.'],
    'round-even': ['Even.', 'Level par!', 'Has anyone else here ever shot even par and then had no idea what to do with the rest of the day?'],
    'round-good': ['{O} over.', 'I’ll take it.', 'Decent.', 'Does {o} over count as playing well? Asking before I call my brother.', 'I’d like to talk about the greens here, because nobody does. They’re good. They’re really good. I missed plenty of putts today and not once could I blame the green, and believe me I looked into it. I got down on one knee. I checked from the other side. It was me. It was me every time. Anyway, {o} over, and my compliments to whoever does the mowing.'],
    'round-rough': ['No comment.', 'Next question.', 'We move.', 'Ouch.', '{O} over.', 'Who do I speak to about my short game?', 'Right, I’ve sat in the car long enough to write this. {O} over. I’m not upset. People keep asking if I’m upset. I hit one good shot today, on a hole I’d already lost, and it was so good that I booked again before I’d even finished. That’s how they get you. It’s one shot. It’s always one shot, and it’s always late, and I’ll see everybody tomorrow.', 'To the group behind us: thank you for your patience. To the group in front: sorry about the yelling. To my own group: I said some things about the wind that I’d like to take back. {O} over. Everyone here was very kind about it.'],
    'round-birdie': ['Birdie.', 'The {b}!', 'BIRDIE. {b}. ME.', 'Anybody want to hear about the {b}?', 'I want to walk you through my birdie on the {b}. First of all, the tee shot. I’m not going to rush this. The tee shot was fine. It was the next one. I had a feeling about the next one, the way you get a feeling about weather. And then the putt, which I read from both sides, and which went in, and which I have now described to my group, the bar and a man who was only here to fix the ice machine.'],
    'round-blowup': ['{S}.', 'The {w}.', 'Let’s not.', 'What is anyone else making on the {w}? Be honest.', 'I’d like a word about the {w}. I’ve got no problem with a hard hole. I like a hard hole. But I was doing so well. I’d told people I was doing so well. Then I walked onto that tee with a plan and a clean ball, and I walked off it with {a}. Nobody spoke until the next tee. Somebody offered me a mint. It was a very good mint and it didn’t help at all.'],
    evening: ['Golden hour.', 'That light.', 'Stay a while.', 'I nearly didn’t come out today. I had a list. The gutters are on it, and so is a phone call I’ve been putting off since spring. Then I thought, just nine, and nine turned into walking in with the sun going down and everybody’s shadow about forty feet long. The gutters are still there. I checked when I got home. They looked fine from the driveway.'],
    'round-first': ['All {t}.', 'Sore feet.', 'Who’s got two good knees I can borrow?'],
    dusk: ['Too dark.', 'So close.', 'One more hole. That’s all I wanted. I could see it. I could see the flag, or I could see something the same shape as a flag, and I had the right club in my hand. Then somebody in my group said the word “sensible.” So we stopped after {l}. I’m at home now and it turns out I’m still holding my glove.'],
    drone: ['Delivered.', 'Lunch!', 'We need to discuss the drone. It found me behind a tree. I was behind that tree on purpose, because of the shot I’d just hit, and I had told nobody where I was going. It came down very slowly with a hot dog, in front of my whole group, and then it waited, like it wanted to see me eat it. The hot dog was excellent. I have some questions.'],
    blow: ['{g}. {s}. Yikes.', 'Thoughts and prayers for {g}.', 'I’d never talk about another person’s golf. I think it’s rude. What I will say is that I was standing near the {h}, minding my own business, and I ran out of fingers. I had to start using my group’s fingers. We got to {s}. {g} tipped their cap at the end like it was a normal thing to have done, and honestly that’s the kind of person I’d like to be.'],
    wait: ['Still here.', 'Any minute now.', 'Has somebody checked on the group ahead?', 'Update from the {h} tee. It’s been {w} minutes. We’ve done the stretching. We’ve done the weather. We’ve gone around the circle and everybody has said what they do for a living, and it turns out two of us have the same dentist. The fairway’s still full. I’ve cleaned a club I don’t even use. If this goes on much longer we’re going to have to talk about our feelings, and nobody here brought a sweater.'],
    'owner-bad': ['Oh dear.', 'We saw that.'], 'owner-birdie': ['Show-off.'],
    'owner-round': ['The owner played.', 'Anybody else get stuck behind the owner today? {t} shots. We waved. We were very encouraging.'],
    hole: ['Hole {id}.', 'Fresh grass.', 'It’s open.', 'Hole {id} is open and I have a few requests. Fix your ball marks. Rake the sand. If you take a divot, put it back, and if it won’t go back, at least look sorry. That’s {y} yards of new turf out there. I know some of those blades personally. I was up before the birds with a hose and a flashlight and I’m not saying that for the credit. I’m saying it so you’ll think of me when you’re holding a wedge.', 'Who wants to go first? Hole {id}, par {p}, {y} yards.'],
    reroute: ['Wait, what?', 'Left is right now.'],
    'dis-boar': ['Pigs.', 'So that’s a family of boars on the {h}. A whole family. They’ve got the little striped ones with them, and I’d like to be angry about the fairway, but one of them fell asleep in a divot I made on Tuesday. It fit perfectly. I’ve never felt so useful out there.'],
    'dis-prank': ['Donuts.', 'Real mature.', 'Whoever did this to the {h}, I hope you know there’s a man named Gus who mows that in the dark. He’s standing beside it now with his hat off. He hasn’t said anything for a while. I was going to make a joke about the steering and then I saw his face. That said, it’s a very tight circle. That’s not easy on a slope.'],
    'dis-lightning': ['Timber.', 'Is everyone okay? The tree on the {h} isn’t.'],
    'dis-flood': ['Bring fins.', 'So much water.', 'Does anyone have a boat I could borrow for the {h}?'],
    'dis-irrigation': ['Sprinklers!', 'Soggy.', 'I was lining one up on the {h} when the ground started to hiss. I’ve been hissed at on a golf course before, but that was a goose and we both knew what it was about. This time it was a pipe. One side of the fairway is a pond. The other side’s as dry as my uncle. I played it as it lay and then I had to go and change my socks.'],
    'dis-sinkhole': ['Uh oh.', 'Mind the gap.', 'There’s a hole on the {h} and I don’t mean the one with the flag in it. It wasn’t there yesterday. I walked right over that spot yesterday with a pull cart and a sandwich. Gus has put a rope around it, and now four of us are standing at the rope, looking in, and nobody can say why we’re still here. Somebody dropped a tee in to see how deep it goes. We’re still listening.'],
    'dis-goose': ['Honk.', 'They’re back.', 'Let me explain what’s going on with the geese. They’re on the {h} green. Not near it. On it. One of them is standing exactly where I needed to putt, and when I said excuse me it looked at me as if I’d asked to borrow its car. I have a job. I pay my taxes. I waited eleven seconds for a bird to finish what it was doing and then I said sorry to it and picked up.'],
    'day-boar': ['Still muddy.'], 'day-prank': ['Still dizzy.'], 'day-lightning': ['Still down.'], 'day-flood': ['Still wet.', 'Day {n}.'], 'day-irrigation': ['Squelch.'], 'day-sinkhole': ['Still there.', 'Day {n}.'], 'day-goose': ['Honk again.', 'Day {n}.'],
    'wild-deer': ['Deer!', 'New member.'], 'wild-fox': ['Fox!', 'Who invited him?'], 'wild-rabbit': ['Bunny.', 'Is the rabbit by the {h} always there or is it just there when I’m putting?'], 'wild-hare': ['Zoom.'], 'wild-jackrabbit': ['Zoom.'], 'wild-lizard': ['Lizard.'],
    lostball: ['Found one.', 'Is this yours?'],
    site: ['Day {n}.', 'Hard hats on.', 'People keep walking up to the fence and asking how it’s going. It’s going great. It’s day {n} of {d}. Yes, that’s the {b}. Yes, it’s supposed to look like that. No, you can’t come in. No, we don’t have a restroom. I’ve got a level, a thermos and nine people leaning on things, and every one of them knows exactly which thing to lean on. That’s called planning.'],
    upgraded: ['Shiny.', 'Ta-da.'], starcoming: ['{n}!', 'Act normal.'],
    opened: ['Finally.', 'Open!', 'I’m inside.'],
    'vote-yes': ['Motion carried.'], 'vote-no': ['Nope.'],
    repaired: ['Fixed.', 'The {h}’s fixed and I don’t want a parade. I want everybody to walk past it slowly and say “that looks nice,” in a normal voice, like you hadn’t noticed anything was ever wrong. That’s all a groundskeeper ever wants. You do the job right and nobody can tell you were there. Then you go home and tell the dog about it, and the dog’s very proud, and that’s the parade.'],
    results: ['Well played, all.', 'Good tournament.'], steve: ['Steve?', 'Is that Steve?'], gordon: ['Hide your wallet.'],
    'reg-walter': ['Done by {time}.', 'Morning people win.', 'I’m going to say this once, because I said it at breakfast and nobody was up. When I started here you were on the first tee with the dew still on it or you didn’t bother. No music. No group chat. You had a pencil and you had manners. Now I’m finished at {time} and there are people in the lot still putting on sunscreen. I’m not complaining. I’ve got the whole afternoon to not complain.'],
    'reg-bob': ['Nature called.', 'All good out there.'], 'reg-mortimer': ['No rush.', 'I don’t see why everybody’s always looking at their watch. I read a putt. I read it from behind the ball, from behind the hole, from the low side and then once more from behind the ball, in case it had changed. That isn’t slow. That’s respect. Three groups went through us today and every one of them missed the good light on the last green. I didn’t. I was there for all of it.'],
    'reg-dave': ['Wait, what?', 'Who won?'], 'reg-johnny': ['Be the ball.', 'Breathe.'], 'reg-vincent': ['No further questions.', 'Objection.', 'Let the record show that my client struck the ball well. Let it also show a gust of wind on the back side, a bird that spoke during the backswing and a lie that any reasonable person would call hostile. We do not dispute the number, which is {o} over. We dispute the circumstances. We’ll be reviewing them at the bar, at length, with anybody who sits down.'],
    'reg-rick': ['Terrible day.', 'Just lucky.'], 'reg-gordon': ['Pay up.', 'See page two.'], 'reg-nigel': ['Pure.', 'I’d like to speak about the seven-iron. Everyone looks at the driver. Of course they do. It’s loud. But the seven is where a person lives. I hit one today that started left, thought about it and came home, and I held the finish so long that my group walked on without me. The card says {o} over. The card wasn’t there. I was there.'], 'reg-steve': ['Out and about.', 'I’m real.'],
    heli: ['Helicopter!'], guard: ['Clocking in.', 'All quiet.']
  };
  const shape = t => t.length <= 24 ? 'short' : t.length > 170 ? 'long' : 'mid';

  const SAY = {
    round: ['Ha.', 'Legend.', 'Hero.', 'Oof.', 'Same.', 'Nice playing.', 'Which tees?', 'Is that counting the one in the water?', 'Put it on the fridge.', 'See you tomorrow, then.', 'I’ll buy. You talk.', 'Did you count that one?', 'This is the content I came for.', 'I’d frame it.', 'Tell it again at dinner.'],
    mate: ['I was there. It was better than that.', 'I was there. I kept the card.', 'I saw it. I’ve been asked not to say.', 'I was there. I’d sign that card.', 'I was in the group. No further comment.'],
    tea: ['No.', 'Stop.', 'WHO?', 'Screaming.', 'I wasn’t going to say anything.', 'I heard this from two people, and one was you.', 'Keep going.', 'Saving this.', 'I’m only here for the comments.', 'You didn’t hear it from me. You did, though.', 'I’m telling everyone.', 'Who else knows?'],
    odd: ['Nope.', 'Cute.', 'Again?', 'I’m moving.', 'Did anybody get its handicap?', 'Still better pace than my group.', 'I’ve stopped asking.', 'It has more followers than me.', 'Is that a member?', 'Is it still there?', 'We should give it a locker.'],
    build: ['Yes!', 'Nice.', 'About time.', 'Can’t wait.', 'I’ll be first in line. I’m always first in line.', 'Does it have a bench?', 'My ball’s already been there.'],
    vote: ['Boo.', 'Hooray.', 'Fine.', 'I’d like it on record that I was at lunch.', 'So that’s that.', 'Who counted?', 'I’m fine with it. I’ll be fine with it.'],
    news: ['Wow.', 'Yes!', 'Cheers, everyone.', 'Proud of this place.', 'I remember when it was three holes and an idea.', 'Somebody ring a bell.', 'Good for us.'],
    penny: ['Good girl.', 'Best post on here.', 'Same.', 'She works so hard.', 'Living the dream.', 'Give her a raise.'],
    snap: ['Gorgeous.', 'Frame it.', 'Oh, I like that.', 'Send me this.', 'That’s going on the wall.', 'I’m in the background, probably.', 'You had to be there. I was nearly there.'], owner: ['Discuss what?', 'We’re behind them all the way. Well behind.', 'It’s their course. They can hit it how they like.', 'I saw nothing. I heard it, though.']
  };

  // What the club says once they've gone and {m} is in the till.
  const TIPS = ['{f} left {m}. We’re keeping the note and the money.', '{m} tip. Thank you, {f}.', 'That’s {m} in the tip jar. We need a bigger jar.', '{f} tipped {m}. Come back any time. Come back tomorrow.', '{m}! Gus counted it twice.'];
  // A star stepping off the helicopter: a short visit by the pad, or three holes starting at {h}.
  const LANDS = ['{n}!', '{f} is HERE.', '{n} just landed. I’ve never stood so casually in my life.', 'That’s {n} by the helipad. I waved. I’m going to say it was returned.', 'The helicopter’s down and {n} got out. Everybody is suddenly very interested in the helipad.', '{n} is standing in our grass. Our actual grass.', 'If you’re anywhere near the helipad, that’s {n}. Walk slowly. Look at a tree.', 'I told my group I had to tie my shoe. I don’t have laces. I wanted another look at {n}, who just got off a helicopter like it was a bus. I’ve now been tying this shoe for some time and nobody has said a word, because they’re all doing it too.'];
  const PLAYS = ['{n}. Three holes. Now.', '{f} brought clubs!', '{n} just landed and is headed for the {h}. I’m also headed for the {h}. Total coincidence.', '{n} is here to play three holes, starting at the {h}. If you’ve ever wanted to rake a bunker, today’s the day.', 'Clubs are coming off the helicopter. So is {n}. First tee shot’s on the {h}.', '{n} is about to play our {h}. I lost a ball there this morning. If it turns up, it isn’t mine.'];

  // A visiting star who loved the place leaves a signed photo, taken on {h}.
  const SIGNED = ['Signed!', 'It’s going on the wall.', '{f} signed a photo for the clubhouse. It’s by the window, and nobody’s allowed to touch it.', 'Signed by {n}, taken on our {h}. Please stop asking if it’s real. We watched the pen.', '{n} left us a signed photo from the {h}. We had a frame ready. We’ve had a frame ready for weeks.', 'We asked {f} for a signature and got a whole photo. It’s hanging by the clubhouse window, a little crooked, because three people wanted to be the one to hang it and none of them would let go. We’re leaving it like that.'];
  const AGAIN = ['{f} signed another one.', 'A second signed photo from {n}, this time on the {h}. The old one’s in a drawer. A nice drawer.', '{n} came back, loved it again and signed again. We’ve moved the first photo out of the good light.'];
  function create(s, api) {
    const f = s.feed ||= { posts: [], seq: 0, seen: 0, used: {}, last: {}, day: { n: s.day, posts: 0 }, at: 0, first: true };
    f.used ||= {}; f.last ||= {}; const day0 = (d, m) => d * 1440 + m, now = () => day0(s.day, s.minutes);
    let queue = [], shots = [], salt = 0; const DAILY = new Set(['snap', 'hello', 'penny', 'guard', 'arrival', 'photo']);
    const roll = n => A.hash(s.mapSeed || 1, (f.seq * 31 + s.day * 7 + s.minutes + n + salt++) & 65535, 977);
    const fill = (t, d) => t.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
    function pick(group, lines, d = {}) {
      const own = MORE[group]; if (own) lines = [...lines, ...own];
      const u = f.used[group] ||= []; let open = lines.map((_, i) => i).filter(i => !u.includes(i)); if (!open.length) { u.length = 0; open = lines.map((_, i) => i) }
      if (own) {
        // About a third of posts are a word or two and one in six is a rant. Never the same shape as the last one, if there's a choice.
        const was = f.posts.slice(0, 5).map(p => shape(p.text)), by = k => open.filter(i => shape(lines[i]) === k), x = roll(61), want = x < .34 ? 'short' : x < .5 && !was.includes('long') ? 'long' : 'mid';
        for (const k of [want, 'mid', 'short', 'long']) { if (k === was[0] || k === 'long' && was.includes('long')) continue; const l = by(k); if (l.length) { open = l; break } }
      }
      const i = open[Math.floor(roll(3) * open.length)]; u.push(i); return fill(lines[i], d);
    }
    const who = g => ({ n: g.name, id: g.id, v: g.variant, ...(g.regular ? { r: g.regular } : {}) });
    const here = (not = []) => s.guests.filter(g => !g.star && !not.some(w => w && (w.n || w.name) === g.name));
    const near = (p, not) => here(not).map(g => [p ? A.distance(g, p) : roll(g.id), g]).sort((a, b) => a[0] - b[0])[0]?.[1];
    const anyone = (not, p) => { const g = near(p, not); return g ? who(g) : null };
    // Who could see a post: the members, or roughly how many golfers come through in a day.
    const crowd = () => s.charter?.mode === 'private' ? Math.max(8, s.charter.members || 0) : Math.min(600, Math.max(8, Math.round((s.finished || []).slice(0, 4).reduce((a, d) => a + (d.visits || 0), 0) / Math.max(1, Math.min(4, (s.finished || []).length)) || s.visits || 8)));

    /* ---------- Posting ---------- */
    // Text can wait until the post really goes up, so the lines that never get posted aren't used up.
    function add(p) {
      if (typeof p.text === 'function') p = { ...p, text: p.text() }; if (!DAILY.has(p.kind)) { if (f.day.n !== s.day) f.day = { n: s.day, posts: 0 }; f.day.posts++ }
      const post = { id: ++f.seq, t: now(), who: p.who, text: p.text, tag: p.tag, kind: p.kind, like: Math.max(1, Math.round(crowd() * (p.love ?? .25 + roll(5) * .35))) };
      if (p.extra) post.extra = p.extra; if (p.at) post.at = { x: +p.at.x.toFixed(2), y: +p.at.y.toFixed(2) }; if (p.snap) post.snap = true; if (p.quote) post.quote = true; if (p.vip) Object.assign(post, { vip: p.vip, day: s.day });
      const c = [], names = [p.who], say = p.say && SAY[p.say];
      for (const m of p.mates || []) if (c.length < 1 && roll(m.id) < .5) { c.push({ who: who(m), x: pick('mate', SAY.mate), d: 8 + Math.round(roll(7) * 25) }); names.push(m) }
      if (say) for (let i = 0, n = Math.floor(roll(11) * 2.6); i < n && c.length < 2; i++) { const g = here([...names, ...c.map(x => x.who)])[Math.floor(roll(13 + i) * 9)]; if (g) c.push({ who: who(g), x: pick(p.say, say), d: 6 + Math.round(roll(17 + i) * 70) }) }
      if (c.length) post.c = c; f.posts.unshift(post); f.posts.length = Math.min(f.posts.length, RULES.keep); f.last[p.kind] = s.day; f.at = now(); api.touch?.();
      // A picture for the posts that have a place, taken as soon as the view is free (feed-panel.js).
      if (p.signed) shots.push({ id: post.id, t: now(), until: Infinity, signed: p.signed });
      if (p.at && p.pic) shots.push({ id: post.id, at: p.pic === true ? post.at : p.pic, t: now() + (p.wait || 0), until: p.wait ? now() + p.wait + 30 : Infinity, zoom: p.zoom || 3.4, penny: p.who === PENNY }); return post;
    }
    // Everyday posts wait their turn and compete. The big ones always go up.
    function offer(p) {
      const last = f.last[p.kind]; if (last != null && s.day - last < (p.cool ?? 3)) return; if (queue.some(q => q.kind === p.kind)) return;
      queue.push({ ...p, ...(p.news && { hold: RULES.news }), due: now() + (p.hold || RULES.hold), w: (p.w || 1) * (.6 + roll(19) * .8) });
    }
    function flush(last) {
      if (f.day.n !== s.day) f.day = { n: s.day, posts: 0 }; queue = queue.filter(q => q.due >= now()); if (!queue.length || f.day.posts >= RULES.perDay) return;
      // Once a day, at a different time each day. Penny has every third night to herself, unless there's news waiting.
      const at = RULES.from + Math.floor(A.hash(s.mapSeed || 1, s.day, 979) * RULES.span); if (!last && s.minutes < at || (f.last.penny ?? -9) <= s.day - 3 && !queue.some(q => q.news)) return;
      const recent = f.posts.slice(0, 3).map(p => p.tag), best = queue.map(q => [q.w * (recent[0] === q.tag ? .35 : recent.includes(q.tag) ? .7 : 1), q]).sort((a, b) => b[0] - a[0])[0][1];
      queue.splice(queue.indexOf(best), 1); add(best);
    }
    // News that can wait for the day's post: it beats the everyday ones and keeps for a day if there's more than one.
    const later = p => offer({ cool: 0, w: 9, news: true, ...p });
    const holeAt = p => p && s.holes.map(h => [Math.min(A.distance(h.pin, p), A.distance(h.tee, p)), h]).sort((a, b) => a[0] - b[0])[0]?.[1];

    // Some pictures wait for their subject: a visitor takes a few minutes to step down from the helicopter.
    const ripe = x => x.t <= now(), first = n => n.replace(/^(Captain|Professor) /, '').split(' ')[0];

    /* ---------- A visitor lands ---------- */
    // Every arrival goes up, on top of the day's post. The post can follow them for as long as they're here (feed-panel.js).
    function arrival(h) {
      const star = window.FairStars[h.star]; if (!star) return; const pad = Object.values(s.props).find(p => p?.kind === 'helipad'), at = pad && A.padSpot(s, pad), tee = h.play && s.starVisit?.visit?.route?.[0], d = { n: star.name, f: first(star.name), h: tee ? nth(tee) : '' };
      add({ kind: 'arrival', who: anyone([], at) || CLUB, tag: 'TeaTimeTea', extra: 'StarWatch', love: .7, say: 'tea', vip: h.star, at, pic: !!at, wait: 7, zoom: 3.8, text: tee ? pick('arrival-play', PLAYS, d) : pick('arrival', LANDS, d) });
    }
    // On the way out they tip and say what they thought, under the post about them landing.
    function departure(h, tip) {
      const star = window.FairStars[h.star], p = f.posts.find(p => p.vip === h.star && p.day === s.day), said = h.play ? h.quote : h.gripe; if (!star || !p) return; const d = Math.max(1, now() - p.t), who = { n: star.name, s: 'star', star: h.star };
      p.c = [...(p.c || []).slice(0, 1), ...(said ? [{ who, x: said, d }] : []), { who: { ...CLUB }, x: pick('tip', TIPS, { f: first(star.name), m: '$' + tip.toLocaleString('en-US') }), d: d + 1 }]; api.touch?.();
    }
    const vipHere = p => !!p.vip && p.day === s.day && api.starHere?.() === p.vip;

    /* ---------- What happened: golfers ---------- */
    function holed(g, h) {
      if (g.star || g.eventId) return; const strokes = g.swings + (g.fieldNotes?.penalties || 0), diff = strokes - h.par, c = g.card ||= { n: 0, o: 0 };
      c.n++; c.o += diff; if (!c.b || diff < c.b[1]) c.b = [h.id, diff]; if (!c.w || diff > c.w[1]) c.w = [h.id, diff, strokes];
      if (strokes === 1 && !g.pickedUp) add({ kind: 'ace', who: who(g), tag: 'The19thHole', extra: 'HoleInOne', love: .85, say: 'round', mates: mates(g), at: h.pin, pic: true, text: pick('ace', ['Hole in one. I have witnesses and no idea how.', 'One swing on the ' + nth(h.id) + '. One. I’m going to need everyone to sit down.', 'Hole in one on the ' + nth(h.id) + '. I’ve called my mother and she’s called hers.']) });
      else if (diff >= 5 && !g.pickedUp) { const w = anyone([g], g); if (w) offer({ kind: 'blow', w: 1.6, who: w, tag: 'TeaTimeTea', say: 'tea', at: h.pin, text: () => pick('blow', ['Not naming names, but somebody just made ' + an(strokes) + ' on the ' + nth(h.id) + '. It was ' + g.name + '.', g.name + ' made ' + an(strokes) + ' on the ' + nth(h.id) + '. I’m telling you as a friend.', 'If ' + g.name + ' asks, nobody saw the ' + nth(h.id) + '. It took ' + strokes + ' shots and there wasn’t anywhere else to look.', 'I’m not saying who made ' + an(strokes) + ' on the ' + nth(h.id) + '. ' + g.name + ' might.', '' + g.name + ', the ' + nth(h.id) + ', ' + strokes + ' shots. I’ve said too much.'], { g: g.name, h: nth(h.id), s: strokes }) }) }
      if (g.regular === 'rick' && c.n >= 9 && c.o <= 1) { const w = anyone([g], g); if (w) offer({ kind: 'rick', cool: 6, w: 2.4, who: w, tag: 'TeaTimeTea', say: 'tea', text: 'Rick was “just hoping to break a hundred” today. He’s ' + (c.o < 0 ? -c.o + ' under' : c.o ? '1 over' : 'even') + ' through ' + c.n + '.' }) }
    }
    const mates = g => g.teeGroup == null ? [] : s.guests.filter(o => o !== g && o.teeGroup === g.teeGroup && o.name !== g.name);
    function left(g, more) {
      const c = g.card; if (!c || g.star || g.eventId || c.n < Math.min(6, s.holes.length)) return; const last = s.holes[g.hole], late = s.minutes > 990 && s.minutes < 1080, over = c.o, base = { who: who(g), tag: 'The19thHole', say: 'round', mates: mates(g) };
      const d = { O: Word(over), o: word(over), U: Word(-over) + ' under', u: word(-over) + ' under', b: nth(c.b?.[0] || 1), w: nth(c.w?.[0] || 1), a: an(c.w?.[2] || 0), s: word(c.w?.[2] || 0), S: Word(c.w?.[2] || 0), t: word(c.n), l: last?.id, time: api.time() };
      if (more && s.minutes > 990 && last) { const rest = more.slice(0, 3); d.r = more.length > 3 ? 'the last ' + word(more.length) : rest.length > 1 ? rest.slice(0, -1).join(', ') + ' and ' + rest.at(-1) : 'hole ' + rest[0]; offer({ ...base, kind: 'dusk', w: 1.5, cool: 4, text: () => pick('dusk', ROUND.dusk, d) }); return }
      if (g.regular && REGULAR[g.regular] && !(['vincent', 'nigel'].includes(g.regular) && over < 1) && !(g.regular === 'rick' && over < 8) && roll(23) < .6) { offer({ ...base, kind: 'reg-' + g.regular, w: 1.7, cool: 5, text: () => pick('reg-' + g.regular, REGULAR[g.regular], d) }); return }
      if (late && !more && roll(29) < .5) { offer({ ...base, kind: 'evening', w: 1.5, cool: 3, text: () => pick('evening', ROUND.evening, d) }); return }
      const key = over < 0 ? 'under' : over === 0 ? 'even' : c.w?.[1] >= 4 && roll(31) < .5 ? 'blowup' : c.b?.[1] < 0 && roll(37) < .55 ? 'birdie' : c.n >= 18 && !more && roll(41) < .3 ? 'first' : over <= c.n * .7 ? 'good' : 'rough';
      offer({ ...base, kind: 'round-' + key, w: key === 'under' ? 1.5 : 1, cool: 2, text: () => pick('round-' + key, ROUND[key], d) });
    }
    function drone(g) { offer({ kind: 'drone', cool: 5, w: 1.6, who: who(g), tag: 'TheFringe', extra: 'SnackDrop', say: 'odd', mates: mates(g), text: () => pick('drone', ['My hot dog arrived by drone. I have never felt more known.', 'Lunch came out of the sky and landed closer than my wedge did.', 'The drone found me before my group did.']) }) }

    /* ---------- What happened: the owner's own golf ---------- */
    function mine(h, strokes) {
      const w = anyone([], h.pin), diff = strokes - h.par; if (!w || strokes === 1) return;
      if (diff >= 4) offer({ kind: 'owner-bad', cool: 2, w: 3, hold: 200, who: w, tag: 'TeaTimeTea', say: 'owner', at: h.pin, pic: true, text: () => pick('owner-bad', ['The owner made ' + an(strokes) + ' on the ' + nth(h.id) + '. We’ve agreed not to discuss it.', 'The owner just made ' + an(strokes) + ' on the ' + nth(h.id) + '. The ' + nth(h.id) + ' is their own design.', Word(strokes) + ' shots on the ' + nth(h.id) + ' for the owner. We all found something to look at.']) });
      else if (diff === -1) offer({ kind: 'owner-birdie', cool: 3, w: 1.6, hold: 200, who: w, tag: 'TeaTimeTea', say: 'owner', at: h.pin, text: () => pick('owner-birdie', ['The owner birdied the ' + nth(h.id) + '. We’ll be hearing about it.', 'Birdie for the owner on the ' + nth(h.id) + '. Everybody clapped at the correct volume.']) });
    }
    function round(r) {
      if (!r || r.single || r.scores.length < 9) return; const o = r.total - r.par, w = anyone([]) || CLUB;
      offer({ kind: 'owner-round', cool: 1, w: 2, hold: 200, who: w, tag: 'The19thHole', say: 'owner', text: () => pick('owner-round', ['The owner went around in ' + r.total + ', ' + (o > 0 ? o + ' over par' : o ? -o + ' under par' : 'even par') + '. ' + (o > 0 ? 'These rounds are good for morale. Ours.' : 'Fine. We’ll allow it.')], { t: r.total }) });
    }

    /* ---------- What happened: the club ---------- */
    function built(h, redo) {
      if (redo) { const w = anyone([], h.pin); if (w) offer({ kind: 'reroute', cool: 2, w: 2, hold: 200, who: w, tag: 'BreakingGround', say: 'build', at: h.pin, pic: true, text: () => pick('reroute', ['They moved the ' + nth(h.id) + '. I had just learned the old one.', 'The ' + nth(h.id) + ' goes a different way now. So will my ball, but not that way.']) }); return }
      if ([18, 27, 36].includes(s.holes.length)) return; // the milestone has its own post
      add({ kind: 'hole', who: GUS, tag: 'BreakingGround', love: .5, say: 'build', at: h.pin, pic: true, text: pick('hole', ['Hole ' + h.id + ' is open. ' + h.yards + ' yards, par ' + h.par + '. Be nice to it, it’s new.', 'Hole ' + h.id + ', ' + h.yards + ' yards, par ' + h.par + '. I’d like the first divot to be somebody I know.', 'The ' + nth(h.id) + ' is open. ' + h.yards + ' yards of grass that hasn’t done anything wrong yet.', 'New hole. The ' + nth(h.id) + ', par ' + h.par + '. I walked it twice and only got lost once.'], { id: h.id, y: h.yards, p: h.par }) });
    }
    const lower = n => n.replace(/^(The )?/, '').replace(/^./, c => c.toLowerCase());
    function event(id, d) {
      if (id === 'tvsoon') return tvDay(d.stage, d); if (['tournament', 'results'].includes(id) && d.name === 'Televised open' && d.winners?.length) return tvWon(d);
      const prop = k => Object.values(s.props).find(p => p?.kind === k), news = (text, more = {}) => (['rating100', 'eighteen', 'twentyseven', 'thirtysix', 'casino', 'rescued'].includes(id) ? add : later)({ kind: id, who: CLUB, tag: 'ClubNews', love: .6, say: 'news', text, ...more });
      if (id === 'ace' && d.hole) { const h = s.holes.find(h => h.id === d.hole); return add({ kind: 'owner-ace', who: anyone([], h?.pin) || CLUB, tag: 'ClubNews', extra: 'HoleInOne', love: .85, say: 'news', at: h?.pin, pic: true, text: 'The owner made a hole in one on the ' + nth(d.hole) + '. We checked. We checked again.' }) }
      if (id === 'eagle') { const h = s.holes.find(h => h.id === d.hole); return later({ kind: 'eagle', who: anyone([], h?.pin) || CLUB, tag: 'ClubNews', love: .6, say: 'owner', at: h?.pin, pic: true, text: 'The owner made ' + an(d.strokes) + ' on the ' + nth(d.hole) + ', a par ' + d.par + '. Nobody knows what to say, so we said well done.' }) }
      if (/^rating\d+$/.test(id)) { const n = id.slice(6), geese = s.disasters?.history?.some(h => h.id === 'goose'); return news(n === '100' ? 'A perfect 100. Gus is standing on the first tee pretending he has something in his eye.' : 'We hit ' + n + ' today. ' + (geese ? 'The geese are acting like they did it.' : 'Nobody has told the bunkers, and we’d like to keep it that way.')) }
      if (id === 'eighteen') return news('Eighteen holes, ' + yd(d.yards) + ' yards. A full round, finally, and nowhere left to hide on the back nine.');
      if (id === 'thirteen') return news('Thirteen holes. We know that’s not a number of holes. We’re working on it.');
      if (id === 'twentyseven') return news('Twenty-seven holes. The second course has its own tee sheet and its own opinions.');
      if (id === 'thirtysix') return news('Thirty-six holes. If you play them all in one day, please tell someone first.');
      if (id === 'visits100') return news('One hundred golfers through the gate. Most of them found their way back out.');
      if (id === 'visits1000') return news('One thousand golfers. We haven’t counted the balls.');
      if (id === 'members50') return news('Fifty members. We’re going to need a longer noticeboard.');
      if (id === 'casino') return news('The casino is open. Please don’t bet the cart.', { at: prop('casino'), pic: true, zoom: 2.6 });
      if (id === 'rescued') return news('The rescue plan is done. Every hole’s mowed and every bill’s paid. Mind the paint.');
      if (id === 'vote') {
        const swim = d.project === 'pool';
        return later({ kind: 'vote', who: anyone([]) || CLUB, tag: 'MotionCarried', love: .5, say: 'vote', text: () => d.passed ? pick('vote-yes', ['It passed, ' + d.yes + ' to ' + d.no + '. We’re paying for ' + d.name + ' and we did it to ourselves.', d.yes + ' to ' + d.no + ' for ' + d.name + '. Hands are down. Wallets are out.']) : swim ? 'The pool lost, ' + d.no + ' to ' + d.yes + '. ' + Word(d.yes) + ' of us own swimsuits.' : pick('vote-no', ['The money for ' + d.name + ' lost, ' + d.no + ' to ' + d.yes + '. We’ll be talking about it until the next one.', d.no + ' to ' + d.yes + ' against. Nobody’s against ' + d.name + '. We’re against the envelope.']) });
      }
      if (id === 'opened') {
        const p = prop(d.kind), at = p && { at: p, pic: true, zoom: d.small ? 5 : 3.4 };
        const line = { restroom: 'Opening day at the restroom. I kept my speech short.', kiosk: 'The snack hut is open. The staff of one is taking a bow.', spa: 'The spa is open. I’ve been told to relax, which is making me nervous.', pool: 'The pool is open. I have a towel and no shame.', bar: 'The bar is open. It turns out the 19th hole is my best one.', lodge: 'The lodge is open. I live eleven minutes away and I’ve booked a room.', drivingRange: 'The driving range is open. Now I can hit it badly on purpose.', courts: 'The courts are open. That sound is pickleball. That sound is always going to be pickleball.', simulator: 'The simulator is open. I’ve already hit it out of bounds indoors.', par3: 'The par-3 course is open. At last, a course my length.', grandstand: 'The grandstand is up. I sat in it and watched nobody. Wonderful seats.', helipad: 'We have a helipad. I’ll keep driving, thanks.', ballroom: 'The ballroom is open. I’m told these shoes won’t do.' }[d.kind] || d.name + ' is open. I was here first and I’d like that written down.';
        return add({ kind: 'opened', who: d.kind === 'kiosk' ? { n: 'The one-man crew', s: 'crew' } : d.kind === 'restroom' ? GUS : anyone([], p) || GUS, tag: 'BreakingGround', extra: 'OpeningDay', love: .55, say: 'build', text: pick('opened', [line]), ...at });
      }
      if (id === 'upgraded') { const p = prop(d.kind); return offer({ kind: 'upgraded', cool: 1, w: 2.4, hold: 300, who: CREW, tag: 'BreakingGround', say: 'build', text: () => pick('upgraded', [d.name + ' is finished at ' + d.at.replace(/^The /, 'the ') + '. We measured once and it worked.', d.name + ' is done. Please don’t lean on it until tomorrow.']), ...(p && { at: p, pic: true, zoom: 3.4 }) }) }
      if (id === 'paidoff') return offer({ kind: 'paidoff', cool: 1, w: 2.4, hold: 300, who: CLUB, tag: 'ClubNews', say: 'news', text: d.many ? 'The snack huts have paid for themselves. In small bills.' : d.kind === 'spa' ? 'The spa has paid for itself. It seems very relaxed about it.' : d.name.replace(/^the /, 'The ') + ' has paid for itself after ' + d.days + ' days. It would like the weekend off.' });
      if (id === 'critic' || id === 'criticPass') { const won = (d.results || []).filter(r => r.won && !r.had)[0], lost = (d.results || []).filter(r => !r.won && r.had)[0]; return later({ kind: 'critic', who: anyone([]) || CLUB, tag: 'TeaTimeTea', extra: 'TheBackNineReview', love: .5, say: 'tea', text: won ? 'Barnaby Crisp was here with his notebook. We won ' + won.award + '. He looked almost pleased.' : lost ? 'Barnaby Crisp came back and took ' + lost.award + ' off us. He finished his plate first.' : 'The man with the notebook was Barnaby Crisp. I told him everything.' }) }
      if (id === 'tournament' || id === 'results') return news((d.winners?.length ? d.winners.join(' and ') + (d.winners.length > 1 ? ' tied for' : ' won') + ' the ' + d.name.replace(/^The /, '') : 'The ' + d.name.replace(/^The /, '') + ' is in the books') + '. Everyone else came close, in their own telling.', { kind: 'results', extra: 'TournamentDay', say: 'news' });
      if (id === 'repaired' || id === 'firstRepair') { const h = s.holes.find(h => h.id === d.hole); return later({ kind: 'repaired', who: GUS, tag: 'TheFringe', extra: STORY[s.disasters?.history?.[0]?.id], love: .45, say: 'news', at: h?.pin, pic: !!h, text: () => pick('repaired', ['The ' + nth(d.hole) + ' is fixed. Please act like nothing happened. I’m going to.'], { h: nth(d.hole) }) }) }
      if (id === 'starcoming') return offer({ kind: 'starcoming', cool: 1, w: 3, hold: 300, who: anyone([]) || CLUB, tag: 'TeaTimeTea', extra: 'StarWatch', say: 'tea', text: d.back ? d.name + ' is coming back for another look. We fixed the thing. Nobody mention the thing.' : pick('starcoming', [d.name + ' is coming to play three holes. I’m not going to be weird about it. I’ve bought a hat.', 'Word is ' + d.name + ' is playing here ' + d.when + '. I’ll be nearby, by accident.', d.name + ' is coming. Everyone be normal. I’m asking myself too.'], { n: d.name }) });
      // Loved it: the signed photo goes up with what they said under it, in place of the usual quote.
      if (id === 'verdict' && d.photo) {
        const o = { n: d.name, f: first(d.name), h: nth(s.starVisit?.photos?.[d.star]?.hole || d.holes[0]) }, p = add({ kind: 'photo', who: CLUB, tag: 'ClubNews', extra: 'StarWatch', love: .85, signed: d.star, text: d.photo === 'again' ? pick('photo-again', AGAIN, o) : pick('photo', SIGNED, o) });
        p.c = [{ who: { n: d.name, s: 'star', star: d.star }, x: d.quote, d: 3 }, ...(p.c || [])].slice(0, 2); return p;
      }
      if (id === 'verdict') { const h = s.holes.find(h => h.id === (d.holes || [])[0]); return later({ kind: 'verdict', who: { n: d.name, s: 'star', star: d.star }, tag: 'The19thHole', extra: 'StarWatch', love: d.result === 'loved' ? .8 : .55, say: 'news', quote: true, text: d.quote, at: h?.pin, pic: !!h }) }
    }
    function dues(was, to) { const w = anyone([]); offer({ kind: 'dues', cool: 1, w: 3, hold: 300, who: w || CLUB, tag: 'MotionCarried', say: 'vote', text: to > was ? 'Dues are $' + to + ' now. I’ve decided I love it here $' + (to - was) + ' more.' : 'Dues came down to $' + to + '. I’ve told my wallet and it cried a little.' }) }

    /* ---------- The televised open (tvday.js and broadcast.js) ---------- */
    // The one time the feed gets busy: a few posts on the day it's booked and the day before, and up to seven while it's on.
    const TVTAG = 'LiveOn19', B = () => window.FairBroadcast, hole18 = () => s.holes[17] || s.holes.at(-1);
    const fans = at => { const g = s.guests.filter(g => !g.star && !g.eventId); if (g.length) return who(g.slice().sort((a, b) => at ? A.distance(a, at) - A.distance(b, at) : roll(a.id) - roll(b.id))[0]); const old = f.posts.find(p => p.who.id != null && !p.who.s); return old ? old.who : CLUB };
    const tvPost = p => add({ tag: 'ClubNews', extra: TVTAG, love: .6, say: 'news', kind: 'tv', ...p });
    function tvDay(stage, d) {
      if (stage === 'booked') { tvPost({ who: CLUB, love: .8, text: 'It’s official. The televised open is coming here on day ' + d.day + '. Channel 19 is bringing a blimp. Please start behaving now so it looks natural by then.' }); f.tv = { soon: d.day, n: 0, at: now() } }
      if (stage === 'eve') { f.tv = { soon: d.day, n: 0, at: now() }; tvPost({ who: GUS, tag: 'TheFringe', say: 'odd', text: 'Two trucks came through the gate at sunrise. One of them asked me where the grass could take some weight. I said the parking lot.' }) }
      if (stage === 'day') { f.tv = { soon: d.day, n: 0, at: now() }; tvPost({ who: TV, love: .8, text: 'Good morning from ' + (s.name || 'the club') + '. We’re live at nine. Bev’s already crying and nobody’s hit a ball yet.' }) }
    }
    const SOON = [
      () => ({ who: fans(), tag: 'TeaTimeTea', say: 'tea', text: pick('tv-far', ['Two days until we’re on TV and my barber’s on vacation.', 'I’ve told everyone at work I’ll be on television. I didn’t say why. It’s because I’ll be standing behind a rope.', 'Does anyone know if the camera adds ten pounds or ten strokes?', 'TELEVISION.']) }),
      () => ({ who: fans(), tag: 'TeaTimeTea', say: 'tea', text: pick('tv-far2', ['My mother has called four times to ask what time I’m on. I’m not on. I’m not in it. She’s setting the recorder anyway, and she’s invited the neighbors, and now I think I have to do something.', 'The pro shop has sold out of hats. We’ll be the best-dressed crowd in golf from the eyebrows up.', 'Somebody’s already put a towel on a good spot by the last green. It’s two days away.']) })
    ];
    const EVE = [
      () => { const t = B()?.setup(window.FairGame)?.towers[0]; return { who: fans(t), tag: 'TheFringe', say: 'odd', at: t, pic: !!t, zoom: 4, text: pick('tv-eve', ['They’re building a tower next to the ' + nth(t?.hole.id || 18) + ' green. I asked if I could go up. I was told no before I’d finished asking.', 'There’s scaffolding on the ' + nth(t?.hole.id || 18) + '. My ball hit it. The ball’s fine. We’re all fine.']) } },
      () => ({ who: fans(), tag: 'TeaTimeTea', say: 'tea', text: pick('tv-eve2', ['A woman with a clipboard asked me to walk past again “but more like a golfer.” I’ve been a golfer for thirty-one years.', 'They’ve mowed everything twice. I’ve never seen Gus comb a bunker before.', 'Lights, camera, divots.']) })
    ];
    // What's on the air right now. Scores, names and holes all come from the leaderboard.
    function tvLive() {
      const L = B()?.live(s), day = s.business?.tv; if (!f.tv && !L) return;
      if (day) { const list = day.day - s.day >= 2 ? SOON : day.day - s.day === 1 ? EVE : []; if (f.tv && f.tv.n < list.length && now() - f.tv.at > 130) { f.tv.at = now(); tvPost(list[f.tv.n++]()) } return }
      if (!L) return; const e = L.event; if (L.over) return;
      if (f.tv?.id !== e.id) { f.tv = { id: e.id, n: 0, at: now(), day: s.day, lead: null, cards: {}, done: [] }; tvPost({ who: TV, at: B().setup(window.FairGame)?.boards[0], pic: true, zoom: 2.6, text: 'And they’re off. ' + Word(e.field.length) + ' golfers, one trophy and a gallery that won’t stop waving at us.' }); return }
      const t = f.tv; if (t.day !== s.day) { t.day = s.day; t.n = 0; tvPost({ who: TV, text: 'Day two. ' + B().leadLine(s) + '. Everybody slept in their hats.' }); return }
      const order = B().leaders(e), top = order[0], score = B().score, tied = order.filter(r => r.cards.length && score(r) === score(top)).length, out = r => s.guests.find(g => g.id === r.guest);
      let news = null; for (const r of e.field) { for (const c of r.cards.slice(t.cards[r.guest] || 0)) { const d = c.strokes - c.par, w = c.strokes === 1 ? 10 : d <= -2 ? (t.eagles || 0) < 2 ? 9 : 0 : d >= 4 ? 5 : d === -1 && r.regular ? 4 : 0; if (w > (news?.w || 0)) news = { w, r, c, d } } t.cards[r.guest] = r.cards.length }
      const gap = now() - t.at, room = t.n < 7; if (!room) return; const go = p => { t.at = now(); t.n++; tvPost(p) }, at = c => s.holes.find(h => h.id === c.hole)?.pin;
      if (news && (gap > 20 && news.w > 8 || gap > 45)) { const { r, c, d } = news, h = nth(c.hole), n = r.name; if (d <= -2 && c.strokes > 1) t.eagles = (t.eagles || 0) + 1; return go(d <= -2 ? { who: TV, love: .9, at: at(c), pic: true, text: c.strokes === 1 ? 'A HOLE IN ONE. ' + n + ' on the ' + h + '. Bev has left the booth and we can’t find her.' : pick('tv-eagle', ['Eagle for ' + n + ' on the ' + h + '. You could hear it from the parking lot.', 'EAGLE. ' + n + '. The ' + h + '. Somebody threw a sandwich.', n + ' just made eagle on the ' + h + '. Bev is standing on her chair. Chip is holding the chair.']) } : d >= 4 ? { who: fans(at(c)), tag: 'TeaTimeTea', say: 'tea', at: at(c), text: pick('tv-blow', [n + ' just made ' + an(c.strokes) + ' on the ' + h + ' on live television. I have never felt closer to a professional.', Word(c.strokes) + ' shots on the ' + h + ' for ' + n + '. The whole gallery took its hats off.']) } : { who: TV, at: at(c), pic: true, text: pick('tv-birdie', ['Birdie for ' + n + ' on the ' + h + ', and the locals are losing their minds.', 'Hometown birdie on the ' + h + '. ' + n + ' waved at everyone by name.']) }) }
      if (top?.cards.length >= 3 && tied === 1 && t.lead !== top.guest && gap > 50) { const was = t.lead; t.lead = top.guest; const g = out(top); return go({ who: TV, at: g && { x: g.x, y: g.y }, pic: !!g, zoom: 4, text: pick('tv-lead', was ? ['New leader. ' + top.name + ' is at ' + B().par(score(top)) + ' through ' + top.cards.length + '.', top.name + ' takes the lead at ' + B().par(score(top)) + '. The gallery just moved over like one big animal.'] : [top.name + ' leads at ' + B().par(score(top)) + ' through ' + top.cards.length + '. Chip says it’s early. Chip always says it’s early.']) }) }
      const spot = [...(B().memory?.groups?.values() || [])].sort((a, b) => a.rank - b.rank)[0]?.pose, color = [
        () => ({ who: fans(spot), tag: 'TeaTimeTea', say: 'tea', at: spot, pic: !!spot, zoom: 4, text: pick('tv-fan', ['If you see somebody in a hat behind ' + (top?.name || 'the leader') + ', that’s me. We’re all in hats. I’m the one waving.', 'I’ve followed ' + (top?.name || 'the leader') + ' for an hour. I don’t know the rules. I’m having the best day.']) }),
        () => ({ who: GUS, tag: 'TheFringe', say: 'odd', text: pick('tv-gus', ['The blimp’s been over my greens all day. I waved it off twice. It doesn’t have a good sense of when it’s not wanted.', 'They asked me for an interview. I said the grass speaks for itself. They held the microphone down to it.']) }),
        () => ({ who: fans(), tag: 'The19thHole', say: 'odd', text: pick('tv-fan2', ['A man with a paddle told me to be quiet and I’d only breathed.', 'Shouted “mashed potatoes” on television. I don’t know why. Nobody knows why. It’s just what comes out.', 'I’M ON TV.']) }),
        () => ({ who: TV, say: 'news', text: pick('tv-booth', ['Chip has now described eleven shots as “a golf shot.” He’s right every time.', 'A reminder that the goose on the broadcast is not a member of our crew.'].slice(0, s.disasters?.active?.id === 'goose' ? 2 : 1)) })
      ];
      const next = color.findIndex((_, i) => !t.done.includes(i)); if (next >= 0 && gap > 70) { t.done.push(next); go(color[next]()) }
    }
    function tvWon(d) { const h = hole18(), p = add({ kind: 'results', who: TV, tag: 'ClubNews', extra: TVTAG, love: .92, say: 'news', at: B()?.setup(window.FairGame)?.boards[0] || h?.pin, pic: true, zoom: 3, text: d.winners.length > 1 ? d.winners.slice(0, -1).join(', ') + ' and ' + d.winners.at(-1) + ' share the televised open. There’s one trophy. We’ll let them sort it out.' : d.winners[0] + ' wins the televised open! Bev’s crying again. Chip has something in his eye and says it’s grass.' }); if (d.net > 0) p.c = [{ who: { ...CLUB }, x: 'The club cleared $' + d.net.toLocaleString('en-US') + '. We’re sending Bev tissues.', d: 2 }, ...(p.c || [])].slice(0, 2) }

    /* ---------- Things the feed notices by itself ---------- */
    const eggs = () => Object.keys(s.eggs?.found || {}).length, decided = () => Object.values(s.controversy?.stories || {}).filter(x => x.choice).map(x => x.id);
    f.mark ||= { balls: s.eggs?.lostBalls || 0, ruled: decided(), dis: s.disasters?.active ? 'x' : '', disDay: 0, tip: '', sight: 0, finds: Object.keys(s.eggs?.found || {}), night: 0, members: 0, away: s.away?.seen || 0 };
    const FIND = { squirrel: ['Shook the oak and got a squirrel. He’d like a word.', 'SquirrelNews'], rainbow: ['There was a rainbow in the waterfall. I’m not a poet, so that’s all you get.', ''], alien: ['Something waved at me from the flying saucer. I waved back. You would too.', 'WeAreNotAlone'], liftoff: ['The flying saucer isn’t where it was. I’m not putting that on my scorecard.', 'WeAreNotAlone'], parade: ['Four ducklings are following the rubber duck. Nobody has told them.', 'DuckParade'], golden: ['The gumball machine gave out a golden one. I’ve been asked to stop crying.', ''], fish: ['A fish jumped out of the waterfall, looked at my swing and went back in.', ''], miniGolf: ['A ball just rolled through the windmill. Nobody’s claimed it. We’re all claiming it.', ''], oink: ['The piggy bank’s empty. We should have a talk about that.', ''] };
    function notice() {
      const m = f.mark;
      // Animals crossing in front of a group.
      for (const x of s.chatter?.sightings || []) if (x.start > m.sight) {
        m.sight = x.start; const p = { x: (x.from.x + x.to.x) / 2, y: (x.from.y + x.to.y) / 2 }, h = holeAt(p), g = near(p), L = WILD[x.animal]; if (L && g && h) offer({ kind: 'wild', cool: 2, w: 1.3, who: who(g), tag: 'TheFringe', say: 'odd', at: p, text: () => pick('wild-' + x.animal, L, { h: nth(h.id) }) });
      }
      // Curiosities the player finds by tapping scenery.
      for (const id of Object.keys(s.eggs?.found || {})) if (!m.finds.includes(id)) { m.finds.push(id); const L = FIND[id], g = near(); if (L && g) offer({ kind: 'find-' + id, w: 2.2, hold: 200, who: who(g), tag: 'TheFringe', extra: L[1], say: 'odd', text: L[0] }) }
      if ((s.eggs?.lostBalls || 0) > m.balls) { m.balls = s.eggs.lostBalls; const g = near(); if (g) offer({ kind: 'lostball', cool: 5, w: 1.7, hold: 200, who: who(g), tag: 'TheFringe', say: 'odd', text: () => pick('lostball', ['Found in a tree: one ball. Please describe it to claim it.', 'A ball fell out of a tree. It had been up there a while. It seemed fine.']) }) }
      // Disasters: the first post, then a short update each morning.
      const a = s.disasters?.active, D = a && DISASTER[a.id], key = a ? a.id + a.day : ''; if (!a) m.dis = '';
      if (D && a.announced !== false && (a.announced || a.repair)) {
        const d = { h: nth(a.hole), n: s.day - a.day + 1 }, w = anyone([], a.center) || GUS, base = { who: w, tag: 'TheFringe', extra: STORY[a.id], say: 'odd', at: a.center };
        if (m.dis !== key) { const old = m.dis === 'x'; m.dis = key; m.disDay = s.day; if (!old) add({ ...base, kind: 'disaster', love: .6, pic: true, zoom: 4, text: pick('dis-' + a.id, D[0], d) }) }
        else if (m.disDay !== s.day && s.minutes > 600) { m.disDay = s.day; if (d.n > 1 && (a.id === 'sinkhole' || a.story?.due == null)) offer({ ...base, kind: 'disaster-day', cool: 1, w: 2.2, hold: 300, text: () => pick('day-' + a.id, D[1], d) }) }
      }
      // Rulings on the club's controversies.
      // A story that has lapsed can be ruled on, and posted about, again.
      { const now = decided(); if (m.ruled.some(id => !now.includes(id))) m.ruled = m.ruled.filter(id => now.includes(id)) }
      for (const id of decided()) if (!m.ruled.includes(id)) { m.ruled.push(id); const t = RULING[id]?.[s.controversy.stories[id].choice]; if (t) later({ kind: 'ruling', who: anyone([]) || CLUB, tag: id === 'affair' ? 'TeaTimeTea' : 'MotionCarried', love: .55, say: id === 'affair' ? 'tea' : 'vote', text: t }) }
      // A visitor from the helicopter, on the way out.
      // A long wait on a tee.
      for (const g of s.guests) { const w = g.teeWaitingSince != null && g.teeHold === 'clearance' ? now() - g.teeWaitingSince : 0, h = s.holes[g.hole]; if (w >= 11 && w < 90 && h) { offer({ kind: 'wait', cool: 4, w: 1.4, hold: 20, who: who(g), tag: 'TeaTimeTea', say: 'tea', mates: mates(g), at: h.tee, pic: true, zoom: 4, text: () => pick('wait', [Word(w) + ' minutes on the ' + nth(h.id) + ' tee. I’ve now met everyone.', 'We’ve been on the ' + nth(h.id) + ' tee for ' + word(w) + ' minutes. I know everyone’s middle name.', 'The view from the ' + nth(h.id) + ' tee is lovely. I’ve had ' + word(w) + ' minutes with it.', 'Still on the ' + nth(h.id) + ' tee. ' + Word(w) + ' minutes. Someone’s started stretching again.'], { h: nth(h.id), w: word(w) }) }); break } }
      // A regular who has just arrived.
      if (s.guests.some(g => g.regular === 'gordon' && g.legs < 3)) { const w = anyone([{ n: 'Gordon “The Bookie” Feldman' }]); if (w) offer({ kind: 'gordon', cool: 9, w: 1.3, who: w, tag: 'TeaTimeTea', say: 'tea', text: () => pick('gordon', ['Gordon’s here and he brought the laminated card. Check your pockets.']) }) }
      const steve = s.guests.find(g => g.regular === 'steve'); if (steve) { const w = anyone([steve], steve); if (w) offer({ kind: 'steve', cool: 5, w: 3, who: w, tag: 'TeaTimeTea', extra: 'SasquatchSighting', say: 'tea', text: () => pick('steve', ['Steve’s here. In person. I took a picture and it’s just a blur in a golf shirt.']) }) }
      const cold = s.guests.find(g => g.frost && s.minutes < 600); if (cold) offer({ kind: 'frost', cool: 6, w: 2, who: who(cold), tag: 'TheFringe', say: 'odd', text: 'First tee was closed for frost. The putting green was full of people pretending that was the plan.' });
      // Long building jobs, partway through.
      if (s.minutes > 660 && s.minutes < 900) for (const p of Object.values(s.props)) if (p?.kind === 'worksite' && p.days >= 4) { const n = s.day - p.startDay + 1, name = lower(A.tools[p.makes]?.name || 'building'); if (n >= 2 && n < p.days) offer({ kind: 'site-' + p.makes, cool: 2, w: 1.7, who: CREW, tag: 'BreakingGround', say: 'build', at: p, pic: true, zoom: 3.4, text: () => pick('site', ['Day ' + n + ' of ' + p.days + '. Still ' + (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name + '.', 'Day ' + n + ' on the ' + name + '. It’s starting to look like the drawing. Which drawing, I couldn’t say.', 'Day ' + n + ' of ' + p.days + '. Nobody’s asked how long it’ll take in almost an hour.'], { n, d: p.days, b: name }) }) }
    }
    function tick() {
      if (f.first) { f.first = false; f.mark.sight = now(); add({ kind: 'hello', who: CLUB, tag: 'ClubNews', love: .3, say: 'news', text: 'CymFeed is live. If it happened at the club, it’s on here. Gus reads these, so be kind about the bunkers.' }) }
      if (s.minutes % 5 === 0) { try { tvLive() } catch (e) { console.error(e) } notice(); flush() }
    }
    function morning() {
      const m = s.marketing?.log?.[0]; queue = queue.filter(q => q.hold >= 200).map(q => q.news ? q : { ...q, due: now() + 400 });
      if (m && m.day === s.day && s.charter?.mode === 'private' && m.left >= 2) offer({ kind: 'left', cool: 4, w: 1.8, hold: 240, who: CLUB, tag: 'TeaTimeTea', say: 'tea', text: Word(m.left) + ' members left this morning' + (m.why ? ', mostly because of ' + m.why : '') + '. Their lockers were very tidy.' });
      else if (m && m.day === s.day && s.charter?.mode === 'private' && m.joined >= 3) offer({ kind: 'joined', cool: 4, w: 1.6, hold: 240, who: CLUB, tag: 'ClubNews', say: 'news', text: Word(m.joined) + ' new members joined this morning' + (m.why ? ', mostly because of ' + m.why : '') + '. Please learn their names before their handicaps.' });
      const worst = s.away && Object.values(s.away.wear || {}).filter(w => w > .5).length; if (worst && s.guests.length) { const g = near(); offer({ kind: 'wild-course', cool: 5, w: 1.8, hold: 240, who: who(g), tag: 'TheFringe', say: 'odd', text: 'It’s gotten a little wild out here. ' + Word(worst) + (worst === 1 ? ' hole is' : ' holes are') + ' mostly meadow. Nobody’s mad. We’re just wading.' }) }
    }
    function closing() {
      flush(true); queue = queue.filter(q => q.hold >= 200);
      // Always the same post, always true, always the favorite.
      if ((f.last.penny ?? -9) <= s.day - 3) add({ kind: 'penny', who: PENNY, tag: 'TheFringe', extra: 'PennyUpdate', love: .97, say: 'penny', text: 'Slept by the fire.', at: { x: A.HOUSE.x, y: A.HOUSE.y }, pic: true });
      else if (s.disasters?.protection?.patrol && (f.last.guard ?? -9) <= s.day - 6) add({ kind: 'guard', who: { n: 'Night guard', s: 'guard' }, tag: 'TheFringe', love: .4, say: 'odd', text: pick('guard', ['Starting my rounds. ' + s.holes.length + ' flags at last count. I count them again at the end, in case.', 'On the clock. If you hear humming, that’s me. If you hear honking, it isn’t.']) });
    }

    /* ---------- Snap a moment: the player's own pictures ---------- */
    // Three people from the picture who could post it, with something each might say. what: ace, hole, building, night, disaster, star.
    function captions(ctx) {
      const h = ctx.hole ? nth(ctx.hole.id) : '', out = [];
      if (ctx.ace) out.push('Hole in one on the ' + h + '. I was looking right at it. For once.', 'That’s the ball. That’s the hole. That’s one shot.', 'One swing. The rest of us have several to go.');
      if (ctx.disaster) out.push('We were told it would be a normal day.', 'I’ve played worse lies. Not many.', 'Nobody touch anything. It might be load-bearing.');
      if (ctx.star) out.push('That’s ' + ctx.star + '. I said hello. I think I said hello.', 'Front row. Didn’t even buy a ticket.');
      if (ctx.building) out.push('Meet me at the ' + ctx.building + '.', 'I came for the golf. I stayed for the ' + ctx.building + '.', 'Good day for the ' + ctx.building + '. Better day than my scorecard had.');
      if (ctx.night) out.push('Lights out. Same time tomorrow.', 'The course looks peaceful when we’re not on it.');
      if (h) out.push('The ' + h + ', on one of its better days.', 'Everyone looks good from up here.', 'The ' + h + '. It knows what it did.', 'Took this so I’d remember the view and not the score.');
      out.push('No notes.', 'Look at that.', 'Worth it.', 'No filter. We don’t have one.', 'This is why I don’t answer my phone.', 'Wish you were here. Actually, the tee sheet’s full enough.'); return out;
    }
    function snap({ who: w, text, at, ace }) {
      // The player's own picture of an ace takes the place of the club's post about it.
      if (ace) f.posts = f.posts.filter(p => p.kind !== 'owner-ace' || now() - p.t > 30);
      const p = add({ kind: 'snap', who: w || OWNER, tag: 'SnapAMoment', extra: ace ? 'HoleInOne' : '', love: ace ? .85 : .45 + roll(47) * .3, say: 'snap', at, snap: true, text: text.trim().slice(0, RULES.caption) }); f.seen = Math.max(f.seen, p.id); api.save?.(); return p }

    /* ---------- Reading it ---------- */
    const age = p => Math.max(0, day0(s.day, s.night ? 1080 + (1 - s.night.left / A.NIGHT) * 600 : s.minutes) - p.t);
    const likes = p => Math.round(p.like * (1 - Math.exp(-age(p) / 130))) + (p.me ? 1 : 0);
    const comments = p => (p.c || []).filter(c => age(p) >= c.d);
    const when = p => { const d = Math.floor(p.t / 1440), a = age(p); return d === s.day ? a < 2 ? 'Just now' : a < 60 ? Math.round(a) + ' min ago' : Math.floor(a / 60) + (a < 120 ? ' hour ago' : ' hours ago') : d === s.day - 1 ? 'Yesterday, ' + api.time(p.t % 1440) : 'Day ' + d + ', ' + api.time(p.t % 1440) };
    const like = id => { const p = f.posts.find(p => p.id === id); if (p) { p.me = !p.me; api.save?.() } return p };
    const read = () => { f.seen = f.seq }, unread = () => f.posts.filter(p => p.id > f.seen).length;
    const tags = () => { const n = {}; for (const p of f.posts) for (const t of [p.tag, p.extra]) if (t) n[t] = (n[t] || 0) + 1; return [...Object.keys(TAGS).filter(t => n[t]), ...Object.keys(n).filter(t => !TAGS[t] && n[t] > 1).sort((a, b) => n[b] - n[a])] };
    return { get book() { return f }, tick, holed, left, drone, mine, round, built, event, dues, morning, closing, captions, snap, likes, comments, when, like, read, unread, tags, who, near, holeAt, OWNER, arrival, departure, vipHere, takeShot: () => { const i = shots.findIndex(x => ripe(x) && (x.signed || x.until < Infinity)), j = i < 0 ? shots.findIndex(ripe) : i; return j < 0 ? undefined : shots.splice(j, 1)[0] }, get urgent() { return shots.some(x => ripe(x) && (x.signed || x.until < Infinity)) }, get waiting() { shots = shots.filter(x => x.until >= now()); return shots.filter(ripe).length }, add, offer };
  }
  return Object.freeze({ create, RULES, TAGS });
})();
