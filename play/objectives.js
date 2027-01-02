(window.FairBuild||={})['objectives.js']='sig200';
/* The smaller club objectives: things to go and do on the course, with the club or with a golf club in hand.
   Each row is id, group, text, hint, target, award and how to read it. engine.js adds them to its own list, pays the
   award the moment one is met (they don't wait for nine holes) and keeps the finished ones in s.clubHonors by id,
   so never reuse or rename an id. fits() hides a row this club's landscape can't do. */
(() => {
  'use strict';
  const A = window.FairWorld;
  const GROUPS = [['explore', 'Explore'], ['play', 'Play'], ['build', 'Build'], ['run', 'Run the club']];
  const LANDMARKS = ['duckling', 'windmill', 'gumball', 'flamingo', 'waterfall', 'beacon', 'piggy', 'saucer'];
  const TREES = ['oak', 'pine', 'birch', 'hawthorn', 'cypress', 'palm'], TAP = 'Use Move around, then tap it.';
  function create(s, api) {
    const found = id => s.eggs?.found?.[id] ? 1 : 0, finds = () => Object.keys(s.eggs?.found || {}).length, balls = () => s.eggs?.lostBalls || 0;
    const T = id => s.tally?.[id] || 0, grows = id => A.toolAllowed(s.terrain, id), best = f => s.holes.filter(h => s.best?.[h.id] && f(s.best[h.id] - h.par, h)).length;
    // One look over the scenery serves every row that counts it, until the course changes.
    let seen = null, at = -1;
    const props = () => {
      if (seen && at === api.revision()) return seen; at = api.revision(); const o = { plants: 0, kinds: new Set(), huts: 0, restrooms: 0 };
      for (const p of Object.values(s.props)) { if (!p) continue; if (p.kind === 'kiosk') o.huts++; else if (p.kind === 'restroom') o.restrooms++; else if (A.NATURAL.has(p.kind)) o.plants++; else if (LANDMARKS.includes(p.kind)) o.kinds.add(p.kind) }
      return seen = o;
    };
    const days = () => { let n = 0; for (const d of s.finished || []) { if ((d.operatingIncome || 0) <= (d.operatingCost || 0)) break; n++ } return n };
    const units = id => api.outlets()[id]?.units || 0, trees = () => TREES.some(grows), links = s.terrain === 'links';
    const L = [
      ['ball1', 'explore', 'Shake a lost golf ball out of a tree', 'Use Move around and tap the trees. Each one is worth a try once a day.', 1, 200, balls, trees],
      ['ball10', 'explore', 'Shake loose 10 lost golf balls', 'Different trees, different luck. With a pro shop, every ball sells for $2.', 10, 750, balls, trees],
      ['ball50', 'explore', 'Shake loose 50 lost golf balls', 'The trees on your course are holding more than you’d think.', 50, 3000, balls, trees],
      ['squirrel', 'explore', 'Meet the squirrel', 'It lives in an oak, and it doesn’t come to the door every time.', 1, 300, () => found('squirrel'), () => grows('oak')],
      ['critter', 'explore', 'See what’s living under a boulder', TAP, 1, 200, () => found('critter')],
      ['bloom', 'explore', 'Make a cactus bloom', TAP, 1, 200, () => found('bloom'), () => grows('cactus')],
      ['oink', 'explore', 'Empty the piggy bank in one day', 'Place one, then keep tapping until it says so.', 1, 400, () => found('oink')],
      ['gumSet', 'explore', 'Collect all eight gumball colors', 'One tap, one gumball. Choosing isn’t allowed.', 8, 800, () => Object.keys(s.eggs?.gum || {}).length],
      ['parade', 'explore', 'Start a duckling parade', 'Three quick taps on the giant rubber duck.', 1, 400, () => found('parade')],
      ['liftoff', 'explore', 'Get the flying saucer off the ground', 'Tap it five times, fast.', 1, 500, () => found('liftoff')],
      ['rainbow', 'explore', 'Catch a rainbow at the waterfall', 'Keep tapping the waterfall. It can’t be rushed.', 1, 600, () => found('rainbow')],
      ['finds5', 'explore', 'Find 5 club curiosities', 'The noticeboard keeps the list. Most of them start with a tap.', 5, 600, finds],
      ['finds12', 'explore', 'Find 12 club curiosities', 'Landmarks hide the good ones.', 12, 2000, finds],
      ['snap1', 'explore', 'Snap a moment for CymFeed', 'The camera button, whenever something’s worth it.', 1, 200, () => T('snaps')],
      ['snap10', 'explore', 'Snap 10 moments for CymFeed', 'Golfers, buildings, geese. All of it counts.', 10, 1000, () => T('snaps')],
      ['follow', 'explore', 'Follow one of your regulars around', 'Menu, Golfers on the course, then Follow.', 1, 200, () => T('follows')],

      ['birdie1', 'play', 'Make your first birdie', 'One under par on any hole of your own.', 1, 300, () => best(d => d <= -1)],
      ['par5', 'play', 'Make par or better on five different holes', 'Your best score on each hole is the one that counts.', 5, 500, () => best(d => d <= 0)],
      ['parNine', 'play', 'Make par or better on nine different holes', 'Your best score on each hole is the one that counts.', 9, 1500, () => best(d => d <= 0)],
      ['longPutt', 'play', 'Hole a putt from 20 feet or more', 'A gimme doesn’t count. It has to go in.', 1, 500, () => T('longPutt')],
      ['chipIn', 'play', 'Hole out from off the green', 'Fairway, rough, sand. Anywhere but the green.', 1, 1000, () => T('chipIn')],
      ['drive', 'play', 'Hit a drive 275 yards', 'Full power, a clean strike and some wind behind you.', 275, 400, () => T('drive')],
      ['sandSave', 'play', 'Make par after a visit to the sand', 'Any bunker on the way, par or better on the card.', 1, 750, () => T('sandSave')],
      ['eagle', 'play', 'Make an eagle', 'Two under par on one hole.', 1, 1500, () => best(d => d <= -2)],
      ['ace', 'play', 'Make a hole in one', 'Keep hitting at the par threes.', 1, 5000, () => best((d, h) => s.best[h.id] === 1)],
      ['rounds5', 'play', 'Finish five rounds at your club', 'Nine holes or 18, either counts.', 5, 1000, () => s.personalRounds || 0],
      ['rounds20', 'play', 'Finish 20 rounds at your club', 'Nine holes or 18, either counts.', 20, 4000, () => s.personalRounds || 0],
      ['sig4', 'play', 'Win four signature course prizes', 'Signature courses are in the Menu.', 4, 5000, api.prizes],

      ['plants25', 'build', 'Plant 25 trees, bushes or flowers', 'Beside a hole, they help your Scenery score too.', 25, 500, () => props().plants],
      ['plants100', 'build', 'Plant 100 trees, bushes or flowers', 'Beside a hole, they help your Scenery score too.', 100, 2500, () => props().plants],
      ['dogleg', 'build', 'Build a dogleg', 'Choose Dogleg while you’re routing a hole.', 1, 400, () => s.holes.filter(h => h.dogleg).length],
      ['parMix', 'build', 'Have a par 3, a par 4 and a par 5', 'A par 5 takes some room, so look at the property map first.', 3, 800, () => new Set(s.holes.map(h => h.par)).size],
      ['landmark1', 'build', 'Put up your first landmark', 'The big scenery in Plant. Close to a hole, it adds to your rating.', 1, 400, () => props().kinds.size],
      ['landmark4', 'build', 'Put up four different landmarks', 'Each new kind is worth a visit and a tap.', 4, 2000, () => props().kinds.size],
      ['landmark8', 'build', 'Put up all eight landmarks', 'Each new kind is worth a visit and a tap.', 8, 6000, () => props().kinds.size],
      ['restroom', 'build', 'Open a restroom', 'It’s in Place facilities. Golfers will thank you, briefly.', 1, 300, () => props().restrooms],
      ['bridge', 'build', 'Build a bridge', 'Lay cart path across water.', 1, 300, () => Object.values(s.bridges || {}).filter(Boolean).length],
      ['upgrade1', 'build', 'Upgrade a facility', 'Tap one of your buildings to see what it could be.', 1, 2000, () => api.upgraded()],

      ['week1', 'run', 'Finish a weekly goal', 'The committee sets a new one every seven days from nine holes.', 1, 500, () => s.weekly?.done || 0],
      ['week5', 'run', 'Finish five weekly goals', 'The committee sets a new one every seven days from nine holes.', 5, 3000, () => s.weekly?.done || 0],
      ['streak', 'run', 'Turn a profit five days in a row', 'What the club takes in against wages and upkeep.', 5, 1000, days],
      ['big5', 'run', 'Clear $5,000 from operations in one day', 'Facilities, a full tee sheet and a fair fee.', 5000, 5000, () => Math.max(0, ...(s.finished || []).map(d => Math.round((d.operatingIncome || 0) - (d.operatingCost || 0)))), null, true],
      ['campaign', 'run', 'Run a marketing campaign', 'Clubhouse, Marketing.', 1, 400, () => s.marketing?.now || s.marketing?.past?.length ? 1 : 0],
      ['rulings3', 'run', 'Settle three clubhouse controversies', 'Somebody has to decide. It’s you.', 3, 1000, () => Object.values(s.controversy?.stories || {}).filter(x => x.decided != null).length + (s.controversy?.past || []).length],
      ['repairs1', 'run', 'See a disaster through to the end', 'Gus will tell you when there’s one.', 1, 750, () => s.disasters?.history?.length || 0],
      ['repairs5', 'run', 'See five disasters through to the end', 'Gus hopes you never finish this one.', 5, 3000, () => s.disasters?.history?.length || 0],
      ['grill100', 'run', 'Serve 100 grill meals', 'Once the grill’s open.', 100, 2000, () => units('grill')],
      ['shop100', 'run', 'Sell 100 items in the pro shop', 'Once the shop’s open.', 100, 2000, () => units('shop')],
      ['visits1000', 'run', 'Welcome 1,000 golfers', 'Every golfer since opening day.', 1000, 3000, () => s.totalVisits || 0],
      ['visits5000', 'run', 'Welcome 5,000 golfers', 'Every golfer since opening day.', 5000, 12000, () => s.totalVisits || 0],
      ['starLoved', 'run', 'Impress a visiting star', 'They fly in once you have a helipad and a rating of 70.', 1, 3000, () => Object.keys(s.starVisit?.photos || {}).length],
      ['starPhotos', 'run', 'Collect four signed photos', 'One from each star who loves the course.', 4, 8000, () => Object.keys(s.starVisit?.photos || {}).length]
    ].filter(r => !r[7] || r[7]()).map(([id, group, text, how, target, reward, read, , money]) => ({ id, group, text, how, target, reward, read, money: !!money }));
    return Object.freeze({ list: L });
  }
  // Where engine.js's own objectives belong, by id.
  const GROUP = { birdie: 'play', sigPrize: 'play', underPar: 'play', snackRoute: 'build', cartPath: 'build', landmarks: 'build', challenge: 'build', nearHome: 'build', allFive: 'build', threeTop: 'build', secondCourse: 'build', thirtySix: 'build', casino: 'build', rated70: 'build', rated85: 'build' };
  window.FairObjectives = Object.freeze({ create, GROUPS, groupOf: id => GROUP[id] || 'run' });
})();
