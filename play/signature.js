(window.FairBuild||={})['signature.js']='sig102';
/* Signature courses: real routings to play, never to build on. Opening /play/?signature=<id> loads one in place of
   the player's club. It has its own storage, so the club's save is never read into it or written from it.
   Loaded after analytics.js and before engine.js, which asks for state() instead of reading the club save.
   Everything about a course except its land is in COURSES below. The land is in signature/<id>.js, which index.html
   loads first when that course is being played, and which the list of courses fetches when it opens. */
window.FairSignature = (() => {
  'use strict';
  const FROM = document.currentScript?.src || '', LAND = window.FairSignatureLand ||= {};
  const A = window.FairWorld, KEY = 'cymgolf.signature', CLUB = 'fairway-club.pine-hollow.v1';
  const COURSES = {
    mourneview: {
      id: 'mourneview', name: 'Mourneview Links', place: 'The Irish coast', terrain: 'links', seed: 8128, logo: { seed: 12 }, heights: 'EU-DEM, Copernicus',
      ground: { base: 5, rise: 1.5, sea: -3, foot: -1.5, steep: 3.4, dunes: 11 }, beach: 2.2, wind: { to: -.785, lo: 7, hi: 9 }, wild: { x: 15, y: -31, sky: [46, -16] }, mountains: true, caddie: true, yards: 7149,
      blurb: 'Eighteen holes between the mountains and the sea. Gorse, big dunes and a few tee shots where you can’t see where you’re going.',
      parcel: { minX: -1, minY: -72, maxX: 62, maxY: 17, width: 63, height: 89 },
      // The town side of the property, north to south: [y, first x that belongs to the course].
      west: [[-72, 47], [-67.3, 45], [-63.4, 39.4], [-58.2, 32.2], [-51.6, 24.5], [-47, 19], [-40.9, 15.2], [-32, 10.4], [-26.8, 7.4], [-20.1, 5], [-15.6, 3.2], [-6, -1], [17, -1]],
      par: [5, 4, 4, 3, 4, 4, 3, 4, 4, 3, 4, 5, 4, 3, 4, 4, 4, 5], target: 80, shotHole: 4,
      names: ['Strand road', 'Over the top', 'Long shore', 'Gorse garden', 'The white stone', 'The saucer', 'The perch', 'High links', 'Down to the town',
        'Front step', 'Round the dune', 'The long middle', 'Two walls', 'North corner', 'Marker stone', 'Short and sharp', 'Into the wind', 'The road home'],
      notes: ['Beach on the right, dune on the left. There’s plenty of room in between, so take it.',
        'You can’t see the fairway from here. It’s straight over that rise.',
        'Follow the shore. Trouble starts where the fairway pinches.',
        'All carry, over all that gorse. Take one more club than you think.',
        'Blind again. The fairway turns right once you’re over the hill.',
        'Get it over the ridge. The green sheds anything lazy.',
        'It’s the short one. It isn’t the easy one.',
        'Long and narrow, and the wind finds you up here.',
        'Hit it over the big dune, then watch it drop. This is the one people remember.',
        'Right outside the clubhouse, so somebody’s watching. Sand on both sides.',
        'Blind off the tee, then it swings right around the dune.',
        'You get three shots to reach this one. There’s a wet patch on the left near the green.',
        'Dunes on both sides. Stay left and you’ll see the flag.',
        'Miss it right if you have to miss. Everything rolls left.',
        'Uphill to start. The green looks like a saucer somebody turned over.',
        'Short, but those bunkers on the right are deep.',
        'That’s a big patch of sand out there. Stop before it or fly it.',
        'Lots of bunkers and it gets narrower the closer you get. The clubhouse is straight ahead.'],
      goals: [
        { id: 'finish', text: 'Finish all 18', prize: 'plaque', prizeName: 'Mourneview plaque', where: 'It’s on your clubhouse wall.' },
        { id: 'target', text: 'Shoot 80 or better', prize: 'sigstone', prizeName: 'Standing stone', where: 'Place it from your Grounds kit.' },
        { id: 'shot', text: 'Hit the 4th green from the tee', prize: 'sigboat', prizeName: 'Old rowing boat', where: 'Place it from your Grounds kit.' }],
      mounds: [[23.2, -7.4, 3.1, 5, .78, 13], [32.2, -8.8, 2.8, 4.4, 1.0, 9], [43.1, -29.7, 2.4, 4, 1.8, 9], [35, -23, 2.6, 4.2, 1.11, 8],
        [53.4, -40.9, 3, 3, 0, 7], [40.6, -15.2, 2.2, 2.2, 0, 4], [33.6, -30.1, 2.2, 2.2, 0, 4], [17.5, -.2, 2.2, 6.5, .72, 5],
        [15.1, -5.1, 2.3, 3.4, 1.21, 8], [46.5, -51, 2.2, 2.2, 0, 5], [43.6, -61, 2.6, 4.6, 1.16, 7], [21.6, -45.9, 2, 2, 0, 3]],
    },
    abandon: {
      id: 'abandon', name: 'Abandon Dunes', place: 'The Oregon coast', terrain: 'links', seed: 4319, logo: { seed: 7, art: 'puffin' }, heights: 'the US Geological Survey',
      blurb: 'Eighteen holes on a bluff above the Pacific. Wide fairways, walls of gorse and seven holes where the ocean is trying to get in on it.',
      parcel: { minX: -52, minY: -48, maxX: 18, maxY: 32, width: 70, height: 80 }, side: -1, turn: 3,
      edge: [[18, -48], [18, -30], [16.3, -19], [15.8, -12.1], [14.3, -7.1], [12.8, -4.4], [12.6, 8.8], [9.3, 10.6], [7.3, 12.3], [1.4, 15], [-6.3, 22.2], [-14.9, 30.4], [-24, 30], [-29.5, 28.6], [-37, 27], [-52, 27], [-52, -48]],
      ground: { base: 26, rise: 1.15, sea: -30, foot: -28.5, steep: 5.2, dunes: 7 }, beach: 3, bluff: 7, lip: .12, scrub: 'gorse', heather: 0, wind: { to: 1.15, lo: 9, hi: 9 }, wild: { x: -18, y: -37, sky: [-30, -8] }, caddie: true, yards: 7044,
      par: [4, 3, 5, 4, 4, 3, 4, 4, 5, 4, 4, 3, 5, 4, 3, 4, 4, 5], target: 78, shotHole: 6,
      names: ['Porch light', 'The ledge', 'Gorse alley', 'There it is', 'Cliff walk', 'Puffin perch', 'Coat on', 'Coat off', 'Back to the porch',
        'Second breakfast', 'Pine straw', 'Edge of the map', 'Long way south', 'Elbow', 'Lookout', 'Mind the gap', 'The ravine', 'Last one in'],
      notes: ['Aim at the left side. It bends right and climbs to the green.',
        'The front of this green sends everything back to you. Take plenty of club.',
        'That’s gorse on both sides, all the way down. You get three shots, so use them.',
        'Go out to the corner, then turn right. You’ll see why everybody stops there.',
        'Ocean on the left the whole way. The fairway’s wider than it feels.',
        'It’s sitting up on that shelf. Left is Japan.',
        'Turning inland now. The right side gives you a better look.',
        'Those bunkers in the middle are the hole. Carry them or lay back.',
        'Long run home toward the lodge. Little deep bunkers all the way up.',
        'Go left for a longer shot you can see, or right for a short one you can’t.',
        'Slides left as it goes. The trees at the end tell you where the wind is.',
        'Next stop after that green is the beach.',
        'Longest walk on the back nine. Two good ones and you’ve got a wedge.',
        'Short, with a hard turn right. Driver runs out of fairway.',
        'Look at the flag, not the view. Then look at the view.',
        'There’s a gap between you and the fairway, and it goes all the way down. Get over it first.',
        'Ravine on the right from tee to green. Left is a perfectly good place to be.',
        'Uphill and home. Somebody on that porch is watching.'],
      goals: [
        { id: 'finish', text: 'Finish all 18', prize: 'plaque2', prizeName: 'Abandon Dunes plaque', where: 'It’s on your clubhouse wall.' },
        { id: 'target', text: 'Shoot 78 or better', prize: 'sigpuffin', prizeName: 'Carved puffin', where: 'Place it from your Grounds kit.' },
        { id: 'shot', text: 'Hit the 6th green from the tee', prize: 'sigbuoy', prizeName: 'Old bell buoy', where: 'Place it from your Grounds kit.' }],
      // The last one is the gap in front of the 16th tee.
      mounds: [[-26.6, -36.5, 1.8, 3, 0, 5], [-19.8, -29, 1.6, 3, .1, 6], [-25.8, -28.5, 1.5, 2.4, 0, 5], [-9, -31.2, 4, 1.4, 0, 6], [2, -15, 3, 1.8, .3, 6], [-20, -1.5, 1.6, 3, .4, 5], [-28, 13, 1.7, 3.5, 0, 6], [-33.4, 7.6, 4.2, 2, .25, -12]],
    },
    mutt: {
      id: 'mutt', name: 'Black Mutt Ranch', place: 'The Oregon mountains', terrain: 'mountain', seed: 5077, logo: { seed: 9, art: 'mutt' }, heights: 'the US Geological Survey',
      blurb: 'Eighteen holes cut through tall ponderosa pines, with a wide wet meadow out one side and snowy peaks out the other. The 14th tee is the best seat on the ranch.',
      parcel: { minX: -56, minY: -15, maxX: 23, maxY: 71, width: 79, height: 86 }, dry: true, forest: true,
      edge: [[-50, -15], [23, -15], [23, 19.3], [11, 27.7], [-1.3, 32.2], [-4.1, 38.4], [-10.3, 46.7], [-19.8, 51.8], [-22.6, 57.9], [-24.3, 63.5], [-27.1, 67.4], [-31.5, 70.9], [-37.7, 70.9], [-46.1, 66], [-53.2, 59.5], [-54.6, 50.7], [-54.6, 37.2], [-55.6, 33.9], [-55.6, 11.5], [-54.5, -10.3]],
      ground: { base: 19.8, rise: 2.2, steep: 4.2, dunes: 2.5, lift: 0 }, lip: 0, heather: 0, wind: { to: .5, lo: 3, hi: 7 }, wild: { x: -8, y: 8, sky: [-20, 25] }, peaks: true, yards: 6702,
      par: [4, 4, 5, 3, 4, 4, 5, 3, 4, 5, 4, 4, 3, 4, 4, 5, 3, 4], target: 75, shotHole: 13,
      names: ['Off the leash', 'Sit', 'Fetch', 'Up the stump', 'Stay', 'Squirrel', 'Long walk', 'Bark bark', 'Dinner bell',
        'Wet paws', 'Good boy', 'Wet nose', 'Doghouse', 'King of the hill', 'Roll over', 'Zigzag', 'Big stick', 'Home, boy'],
      notes: ['Sand on the left is the only thing in a hurry to meet you. Start easy.',
        'Short and straight. Bunker’s on the right, so favor the left.',
        'Three shots through the trees. Lay up short of the bunker on the left.',
        'Uphill all the way. Take one more than the number says.',
        'Trees on both sides now. The bunker you want to miss is on the right.',
        'It opens up a little past the trees. Sand on the right side of the fairway.',
        'Longest hole on the ranch. Go right around the corner and then it’s straight.',
        'That’s a long par 3 with sand all around it. Nobody’s mad at a four.',
        'Turns right and climbs to the green. The big bunker is sitting right in the corner.',
        'Meadow’s on your left the whole way, and it’s wet. Work your way around to the right.',
        'Ponds on the left, sand on the right. Straight would be nice.',
        'Past the pond, then uphill. This green’s a tricky one.',
        'Up the hill again. Short comes back to you.',
        'Look at that. Now hit it down there, and stay out of the three on the left.',
        'Short one, but there are three bunkers sitting right in front of the green.',
        'Bends one way and then the other. Two smart ones beat one brave one.',
        'Sand left, sand right. Hit the big stick at the middle.',
        'Pond on the left by the green. The clubhouse has already seen you.'],
      goals: [
        { id: 'finish', text: 'Finish all 18', prize: 'plaque3', prizeName: 'Black Mutt plaque', where: 'It’s on your clubhouse wall.' },
        { id: 'target', text: 'Shoot 75 or better', prize: 'sigdog', prizeName: 'Chainsaw-carved dog', where: 'Place it from your Grounds kit.' },
        { id: 'shot', text: 'Hit the 13th green from the tee', prize: 'sigwagon', prizeName: 'Old hay wagon', where: 'Place it from your Grounds kit.' }],
      mounds: [[-31.4, 66.6, 3, 3, 0, 5]],
    },
    moraga: {
      id: 'moraga', name: 'Moraga Country Club', place: 'The East Bay hills', terrain: 'countryside', seed: 9456, logo: { seed: 14, art: 'oakleaf' }, heights: 'the US Geological Survey',
      blurb: 'Eighteen holes that start by the creek and climb into golden hills full of oaks. It’s short, it’s steep and several people’s kitchens are in play.',
      parcel: { minX: -86, minY: -40, maxX: 25, maxY: 38, width: 111, height: 78 }, dry: true, hills: true, flow: true,
      edge: [[-87.3, -39.7], [-73.1, -39.7], [-63.9, -31.1], [-54.0, -26.2], [-49.0, -21.2], [-39.2, -15.0], [-29.3, -12.6], [-15.7, -15.7], [-12.0, -21.8], [-8.3, -20.5], [4.1, -11.5], [17.8, -1.9], [18.6, 2.9], [15.8, 8.4], [22.6, 17.1], [24.5, 30.7], [20.8, 37.1], [7.8, 37.1], [-6.4, 27.6], [-8.9, 19.5], [-15.7, 13.4], [-24.3, 9.0], [-36.1, 2.3], [-45.3, -2.1], [-58.9, -7.6], [-71.9, -15.0], [-86.1, -26.8]],
      ground: { base: 151.5, rise: 1.4, steep: 4.6, dunes: 1.6, lift: 0 }, lip: 0, heather: 0, wind: { to: .35, lo: 3, hi: 8 }, wild: { x: -20, y: -10, sky: [-30, 5], pond: [10.6, -3.6, 3.4, 2.4] }, yards: 5838, extras: [[3.2, 11.6, 'courts'], [-1.2, 8.8, 'pool']],
      par: [4, 4, 4, 4, 3, 4, 3, 4, 5, 3, 4, 4, 5, 5, 3, 4, 3, 5], target: 78, shotHole: 7,
      names: ['Match point', 'Up the drive', 'Down the street', 'Kitchen window', 'Off the deck', 'Cul-de-sac', 'Duck, duck', 'Dead end', 'Farmers market',
        'Creekside', 'Take the stairs', 'Fire road', 'The far corner', 'Coming back', 'Drop box', 'School’s out', 'Acorn', 'Two ponds'],
      notes: ['The tennis players can see you. Creek’s on the right, so favor the left and let it bend back.',
        'It’s all uphill from here, and that isn’t a figure of speech. Take an extra club.',
        'Downhill with oaks on both sides. The green’s off to the left at the bottom.',
        'Goes right at the corner. Sand’s waiting on the left, and so is somebody’s barbecue.',
        'Short and straight down. Big green, small swing.',
        'Bends left around the sand. Try not to cut the corner through a living room.',
        'Pond down the whole left side. The ducks have seen worse.',
        'Short but tight. The creek’s on the left, and then it goes around the back of the green too.',
        'Over the pond, past the other pond, then right and up to the green. Three good ones.',
        'Over the creek. There’s nothing in front but water, so don’t be short.',
        'Under 300 on the card and all of it’s uphill. It plays like the number’s lying.',
        'Still climbing. Turns right near the top, and the view’s worth it.',
        'Turns right and heads for the corner of the property. There’s a dry creek across it on the way.',
        'Same hill, other direction. It leans left all the way home.',
        'Straight down to a little green. Take one less club than you think.',
        'Downhill and then left at the bottom. That’s the high school on the other side of the fence.',
        'Way downhill, sand all around it. Watch it hang there.',
        'Off the hill, between two ponds and over the creek. They saved the good one.'],
      goals: [
        { id: 'finish', text: 'Finish all 18', prize: 'plaque4', prizeName: 'Moraga Country Club plaque', where: 'It’s on your clubhouse wall.' },
        { id: 'target', text: 'Shoot 78 or better', prize: 'sigacorn', prizeName: 'Golf ball acorn', where: 'Place it from your Grounds kit.' },
        { id: 'shot', text: 'Hit the 7th green from the tee', prize: 'sigbench', prizeName: 'Old oak bench', where: 'Place it from your Grounds kit.' }],
      mounds: [],
    }
  };
  const ready = cid => LAND[cid] && (COURSES[cid].data = LAND[cid]);
  // Fetches a course's land for the list, with the same version tag as this file.
  const load = cid => ready(cid) ? Promise.resolve() : new Promise((ok, no) => { const t = document.createElement('script'), v = FROM.match(/\?.*$/)?.[0] || ''; t.src = new URL('signature/' + cid + '.js' + v, FROM || location.href).href; t.onload = () => ready(cid) ? ok() : no(); t.onerror = no; document.head.append(t) });
  const CLASS = { fairway: 1, green: 2, bunker: 3, heath: 4, scrub: 5, wood: 6, beach: 7, path: 8, pond: 9, meadow: 10, open: 11, homes: 12, forest: 0 }, S = 16;
  const lerp = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) };
  const noise = (x, y, seed) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(A.hash(i, j, seed), A.hash(i + 1, j, seed), a), lerp(A.hash(i, j + 1, seed), A.hash(i + 1, j + 1, seed), a), b) };

  // ---- What's saved: best rounds and the prizes won. They belong to the player, so a new club keeps them.
  function book() { try { const b = JSON.parse(localStorage.getItem(KEY)); if (b && b.courses) return b } catch {} return { courses: {} } }
  function keep(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); return true } catch { return false } }
  const record = (id, b = book()) => b.courses[id] ||= { rounds: 0, best: null, holes: {}, goals: {}, live: null };
  function has(prize) { const b = book(); return Object.values(COURSES).some(c => c.goals.some(g => g.prize === prize && b.courses[c.id]?.goals?.[g.id])) }

  let id = null;
  try { const q = new URLSearchParams(location.search).get('signature'); if (q && Object.hasOwn(COURSES, q) && ready(q)) id = q } catch {}
  const course = id ? COURSES[id] : null;

  // ---- The ground, read from the traced outlines.
  function shape(c) {
    const P = c.parcel, W = P.width * S, H = P.height * S, cells = new Uint8Array(W * H), D = c.data;
    const fill = (deltas, v) => {
      const pts = []; let x = 0, y = 0;
      for (let i = 0; i < deltas.length; i += 2) { x += deltas[i]; y += deltas[i + 1]; pts.push([(x / 50 - P.minX) * S, (y / 50 - P.minY) * S]) }
      const lo = Math.max(0, Math.floor(Math.min(...pts.map(p => p[1])))), hi = Math.min(H - 1, Math.ceil(Math.max(...pts.map(p => p[1]))));
      for (let r = lo; r <= hi; r++) {
        const cy = r + .5, xs = [];
        for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= cy) !== (b[1] <= cy)) xs.push(a[0] + (cy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let q = Math.max(0, Math.ceil(xs[i] - .5)); q < Math.min(W, xs[i + 1] - .5); q++) cells[r * W + q] = v;
      }
    };
    for (const k of ['meadow', 'homes', 'open', 'forest', 'heath', 'scrub', 'wood', 'beach', 'fairway', 'bunker', 'green', 'pond']) for (const p of D[k] || []) fill(p, CLASS[k]);
    // Gravel paths through the dunes. Fairways, greens and sand keep their own ground where one crosses.
    for (const l of D.path || []) {
      let x = l[0] / 50, y = l[1] / 50;
      for (let i = 2; i < l.length; i += 2) {
        const dx = l[i] / 50, dy = l[i + 1] / 50, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * S * 2));
        for (let k = 0; k <= n; k++) { const px = (x + dx * k / n - P.minX) * S, py = (y + dy * k / n - P.minY) * S; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { if (a * a + b * b > 7) continue; const q = Math.floor(px + a), r = Math.floor(py + b), o = r * W + q; if (q >= 0 && r >= 0 && q < W && r < H && ![1, 2, 3, 7, 9].includes(cells[o])) cells[o] = 8 } }
        x += dx; y += dy;
      }
    }
    // Creeks through the meadow.
    for (const l of D.creek || []) {
      let x = l[0] / 50, y = l[1] / 50;
      for (let i = 2; i < l.length; i += 2) {
        const dx = l[i] / 50, dy = l[i + 1] / 50, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * S * 2));
        for (let k = 0; k <= n; k++) { const px = (x + dx * k / n - P.minX) * S + Math.sin((x + y + (dx + dy) * k / n) * 1.7) * 5, py = (y + dy * k / n - P.minY) * S; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { if (a * a + b * b > 22) continue; const q = Math.floor(px + a), r = Math.floor(py + b); if (q >= 0 && r >= 0 && q < W && r < H && ![1, 2, 3].includes(cells[r * W + q])) cells[r * W + q] = 9 } }
        x += dx; y += dy;
      }
    }
    // Hand edits (signature-edit.js): brush strokes as [ground, width, steps], laid over everything traced.
    for (const [v, r50, ...l] of D.paint || []) {
      let x = l[0] / 50, y = l[1] / 50; const R = r50 / 50 * S, dab = (px, py) => { const X = (px - P.minX) * S, Y = (py - P.minY) * S; for (let r = Math.max(0, Math.floor(Y - R)); r <= Math.min(H - 1, Y + R); r++) for (let q = Math.max(0, Math.floor(X - R)); q <= Math.min(W - 1, X + R); q++) if ((q + .5 - X) ** 2 + (r + .5 - Y) ** 2 <= R * R) cells[r * W + q] = v };
      dab(x, y); for (let i = 2; i < l.length; i += 2) { const dx = l[i] / 50, dy = l[i + 1] / 50, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * S / 2)); for (let k = 1; k <= n; k++) dab(x + dx * k / n, y + dy * k / n); x += dx; y += dy }
    }
    const at = (x, y) => { const q = Math.floor((x - P.minX) * S), r = Math.floor((y - P.minY) * S); return q < 0 || r < 0 || q >= W || r >= H ? 0 : cells[r * W + q] };
    // Where the water starts past the edge of the land, carry the shoreline on, so the map card has somewhere to go.
    const dry = !!c.dry, line = dry ? [0] : D.shore, sea0 = line.findIndex(v => v < 99); const shore = line.map((v, i) => v < 99 ? v : line[sea0] + (sea0 - i) * 1.25);
    const west = y => { const W = c.west; let i = 0; while (i < W.length - 2 && W[i + 1][0] < y) i++; const t = Math.max(0, Math.min(1, (y - W[i][0]) / (W[i + 1][0] - W[i][0]))); return lerp(W[i][1], W[i + 1][1], t) };
    const E = c.edge, within = (x, y) => { let on = false; for (let i = 0, k = E.length - 1; i < E.length; k = i++) if ((E[i][1] > y) !== (E[k][1] > y) && x < (E[k][0] - E[i][0]) * (y - E[i][1]) / (E[k][1] - E[i][1]) + E[i][0]) on = !on; return on };
    const side = c.side || 1;
    const inside = (i, j) => E ? within(i + .5, j + .5) : i + .5 >= west(j + .5);
    const shoreX = dry ? () => null : y => { const f = Math.max(0, Math.min(P.height - 1.001, y - P.minY)), j = Math.floor(f); return lerp(shore[j], shore[j + 1] ?? shore[j], f - j) };
    // How far out past the waterline a point is. Below zero is dry land.
    const out = dry ? () => -99 : (x, y) => (x - shoreX(y)) * side;
    // Distance in tiles to the nearest cell that passes, on a quarter-tile grid.
    const field = test => {
      const n = 4, w = P.width * n, h = P.height * n, d = new Float32Array(w * h).fill(99);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (test(at(P.minX + (i + .5) / n, P.minY + (j + .5) / n), P.minX + (i + .5) / n, P.minY + (j + .5) / n)) d[j * w + i] = 0;
      const e = 1 / n, g = e * Math.SQRT2, o = (i, j, a) => i < 0 || j < 0 || i >= w || j >= h ? 99 : d[j * w + i] + a;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = Math.min(d[j * w + i], o(i - 1, j, e), o(i, j - 1, e), o(i - 1, j - 1, g), o(i + 1, j - 1, g));
      for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) d[j * w + i] = Math.min(d[j * w + i], o(i + 1, j, e), o(i, j + 1, e), o(i + 1, j + 1, g), o(i - 1, j + 1, g));
      return (x, y) => { const u = Math.max(0, Math.min(w - 1.001, (x - P.minX) * n - .5)), v = Math.max(0, Math.min(h - 1.001, (y - P.minY) * n - .5)), i = Math.floor(u), j = Math.floor(v); return lerp(lerp(d[j * w + i], d[j * w + i + 1], u - i), lerp(d[j * w + w + i], d[j * w + w + i + 1], u - i), v - j) };
    };
    const play = field(k => k === 1 || k === 2), sea = field((k, x, y) => k === 7 || out(x, y) > 0);
    function material(x, y) {
      const past = out(x, y); if (past > 0) return 'water';
      const k = at(x, y); if (k === 9) return 'water';
      if (!k && past > -(side > 0 && x >= P.maxX ? 9 : c.beach + (side < 0 ? Math.sin(y * .9) * .3 + Math.sin(y * .37) * .5 : 0))) return 'bunker';
      if (k === 2) return 'green'; if (k === 3 || k === 7) return 'bunker';
      // The bunkers have shaggy lips, so long grass hangs around every rim.
      const lip = c.lip ?? .17; if (lip) if (at(x + lip, y) === 3 || at(x - lip, y) === 3 || at(x, y + lip) === 3 || at(x, y - lip) === 3) return 'fescue';
      if (k === 1) return 'fairway';
      // Woods and meadow. The floor of the woods is pine straw and thin grass, and the meadow is mostly long grass.
      // Hill country: green where it's watered, tall gold grass everywhere else, and lawns around the houses.
      if (c.hills) {
        const dx = x - 7.9, dy = y - 6.1; if (dx * dx / 8.4 + dy * dy / 3.4 < 1) return 'path';
        const d = play(x, y); if (d < .3) return 'fringe'; if (k === 8) return 'path';
        const n = noise(x / 3.1, y / 3.1, c.seed + 5) * .7 + noise(x / 1.1, y / 1.1, c.seed + 6) * .3;
        return k === 11 || k === 12 || d < 1.3 ? 'rough' : k === 6 ? n > .5 ? 'fescue' : 'rough' : n < .2 ? 'rough' : 'fescue';
      }
      if (c.forest) {
        const dx = x - 7.9, dy = y - 6.1; if (dx * dx / 8.4 + dy * dy / 3.4 < 1) return 'path';
        const n = noise(x / 3.1, y / 3.1, c.seed + 5) * .7 + noise(x / 1.1, y / 1.1, c.seed + 6) * .3, d = play(x, y);
        if (d < .3) return 'fringe';
        return k === 10 ? n < .36 ? 'rough' : 'fescue' : k === 11 || d < 1.4 ? 'rough' : n > .6 ? 'fescue' : 'rough';
      }
      if (k === 8) return 'path';
      const dx = x - 7.9, dy = y - 6.1; if (dx * dx / 8.4 + dy * dy / 3.4 < 1) return 'path';
      const d = play(x, y); if (d < .3) return 'fringe';
      const n = noise(x / 3.1, y / 3.1, c.seed + 5) * .7 + noise(x / 1.1, y / 1.1, c.seed + 6) * .3;
      // The face of the bluff: long grass, with bare sand showing where it's slipped.
      if (c.bluff && past > -c.bluff && k !== 5) return n > .66 && past < -c.beach - .8 ? 'bunker' : n < .3 ? 'rough' : 'fescue';
      if (c.heather === 0 && k !== 5) return d < .8 + n * .7 ? 'rough' : n > .47 ? 'fescue' : 'rough';
      if (c.scrub === 'gorse' && k === 5) return 'rough';
      // Mostly green ground under the gorse, with pale grass on the dunes and only a scrap of heather.
      if (k === 4) return n < .17 ? 'heather' : n > .7 ? 'fescue' : 'rough'; if (k === 5) return 'fescue';
      if (d < 1.05 + n * .7) return 'rough';
      return n < .2 ? 'heather' : n > .6 ? 'fescue' : 'rough';
    }
    // Measured heights on a square grid, drawn taller than life so they read, with dunes in the ground between holes.
    const g = c.ground, G = D.ground, [GX, GY, GS] = D.grid, measured = (x, y) => {
      const v = Math.max(0, Math.min(G.length - 1.001, (y - GY) / GS)), j = Math.floor(v), cell = (r, u) => { const row = G[r], q = Math.max(0, u), i = Math.min(row.length - 1, Math.floor(q)); return lerp(row[i], row[Math.min(row.length - 1, i + 1)], Math.min(1, q - i)) };
      return lerp(cell(j, (x - GX) / GS), cell(j + 1, (x - GX) / GS), v - j);
    };
    function rawHeight(x, y) {
      if (out(x, y) > .3) return g.sea;
      const shore = sea(x, y), inland = c.bluff ? step(c.beach - 1.4, c.beach + 1.4, shore) : step(0, 2.6, shore), a = (x - y) / 8, b = (x + y) / 3.1;
      let z = (measured(x, y) - g.base) * g.rise * inland + (g.foot || 0) * (1 - inland);
      const wild = step(.8, 3, play(x, y)) * step(...(c.bluff ? [c.bluff - 2, c.bluff + 1.5] : [.3, 2.2]), shore), home = step(4, 9, Math.hypot(x - 7.6, y - 5.65));
      const ridge = 1 - Math.abs(noise(b, a, c.seed + 11) * 2 - 1);
      z += wild * home * ((g.lift ?? 1.5) + g.dunes * ridge * ridge * (.5 + noise(x / 5, y / 5, c.seed + 12)));
      for (const [mx, my, along, across, turn, h] of c.mounds) { const ux = x - mx, uy = y - my, ca = Math.cos(turn), sa = Math.sin(turn), p = (ux * ca - uy * sa) / along, q = (ux * sa + uy * ca) / across, r = p * p + q * q; if (r < 1) z += h * (1 - r) * (1 - r) * Math.max(.25, inland) }
      return z * step(3, 6.5, Math.hypot(x - 7.6, y - 5.65));
    }
    let heights = null;
    function elevations() {
      if (heights) return { ...heights };
      const x0 = P.minX - 9, y0 = P.minY - 9, w = P.width + 19, h = P.height + 19, z = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) z[j * w + i] = rawHeight(x0 + i, y0 + j);
      // Greens sit on level ground, blended into what's around them.
      for (const l of D.lines) { const [px, py] = l[l.length - 1], m = rawHeight(px, py) + .8; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = 1 - step(1.7, 4, Math.hypot(x0 + i - px, y0 + j - py)); if (k > 0) z[j * w + i] = lerp(z[j * w + i], m, k * .85) } }
      for (let n = 0; n < 12; n++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i, lo = Math.min(z[q - 1], z[q + 1], z[q - w], z[q + w]), hi = Math.max(z[q - 1], z[q + 1], z[q - w], z[q + w]); z[q] = Math.max(hi - g.steep, Math.min(lo + g.steep, z[q])) }
      // Water painted by hand: flat where the ground nearly is, otherwise it runs down the slope like the creek.
      const painted = (x, y, more) => (D.paint || []).some(([v, r, ...l]) => { if (v !== 9) return false; let a = 0, b = 0; for (let i = 0; i < l.length; i += 2) { a += l[i]; b += l[i + 1]; if (Math.hypot(a / 50 - x, b / 50 - y) < r / 50 + more) return true } return false });
      // A pond is flat, at the lowest height of its own ground.
      if (D.pond) { let low = 99; const wet = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i, y = y0 + j; if ([[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].some(([a, b]) => at(x + a, y + b) === 9)) { wet.push(j * w + i); low = Math.min(low, z[j * w + i]) } } if (!c.flow) for (const q of wet) z[q] = low;
        // On a hill, each pond gets its own level and a creek follows the ground down.
        else { const on = new Set(wet), was = z.slice(); while (on.size) { const [first] = on, body = [first]; on.delete(first); for (let n = 0; n < body.length; n++) for (const q of [body[n] - 1, body[n] + 1, body[n] - w, body[n] + w]) if (on.delete(q)) body.push(q); const lo = Math.min(...body.map(q => was[q])), hi = Math.max(...body.map(q => was[q])), made = body.some(q => painted(x0 + q % w, y0 + Math.floor(q / w), .2)); for (const q of body) { let m = lo; if (made && hi - lo > 6) { z[q] = was[q] - 1; continue } if (body.length > 60 || hi - lo > 9) { m = was[q]; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) m = Math.min(m, was[q + b * w + a]) } z[q] = m } } } }
      // Water somebody painted on a slope gets gentle banks instead of a pit.
      if ((D.paint || []).some(p => p[0] === 9)) {
        const work = []; for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (painted(x0 + i, y0 + j, 1.2)) work.push(j * w + i);
        for (let n = 0; n < work.length && n < 60000; n++) { const q = work[n]; for (const o of [q - 1, q + 1, q - w, q + w]) if (z[o] > z[q] + g.steep) { z[o] = z[q] + g.steep; const i = o % w; if (i > 0 && i < w - 1 && o > w && o < w * (h - 1)) work.push(o) } }
      }
      heights = {}; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) heights[(x0 + i) + ',' + (y0 + j)] = Math.round(z[j * w + i] * 100) / 100;
      return { ...heights };
    }
    function scenery(put) {
      const cut = new Set(D.cut || []), add = (x, y, ...o) => { if (!cut.has(A.key(x, y))) put(x, y, ...o) };
      for (const [x, y, kind, size] of D.plant || []) put(x, y, kind, size, Math.floor(x) * 7 + Math.floor(y) * 3 + 900);
      for (const [x, y, kind] of c.extras || []) add(x, y, kind, 1, 0);
      for (let j = P.minY; j < P.maxY; j++) for (let i = P.minX; i < P.maxX; i++) {
        const x = i + .2 + A.hash(i, j, c.seed + 1) * .6, y = j + .2 + A.hash(i, j, c.seed + 2) * .6, k = at(x, y), d = play(x, y), r = A.hash(i, j, c.seed + 3), v = i * 7 + j * 3 + 900;
        if (!A.valid(x, y) || out(x, y) > -.3 || k === 7 || k === 9 || k === 3 || k === 8 || d < .75 || Math.hypot(x - 7.6, y - 5.65) < 4 || material(x, y) === 'bunker') continue;
        if ((c.extras || []).some(e => Math.hypot(e[0] - x, e[1] - y) < 3.2)) continue;
        if (c.data.lines.some(l => Math.hypot(l[0][0] - x, l[0][1] - y) < 1.6)) continue;
        if (c.hills) {
          let front = false; for (let q = .6; q < 3.4; q += .55) { const u = at(x - q, y - q); if (u === 1 || u === 2) front = true }
          const wet = at(x + 1.2, y) === 9 || at(x - 1.2, y) === 9 || at(x, y + 1.2) === 9 || at(x, y - 1.2) === 9, big = .8 + A.hash(i, j, c.seed + 9) * .38;
          if (wet && r < .3) { add(x, y, 'reeds', .85, v); continue }
          // One house every few tiles wherever there's a neighborhood, lined up a little, and never in the way of a shot.
          if (k === 12) {
            const row = Math.floor(j / 2.4), hx = i + .5, hy = j + .5, plot = Math.floor(row * 2.4 + .001) === j - 1 && ((i + row) % 2 + 2) % 2 === 0;
            if (plot && !front && play(hx, hy) > 1.7 && [[.9, 0], [-.9, 0], [0, .9], [0, -.9]].every(([a, b]) => at(hx + a, hy + b) === 12) && !c.data.lines.some(l => Math.hypot(l[0][0] - hx, l[0][1] - hy) < 2.4)) add(hx, hy, 'home', 1, v);
            else if (r < .07) add(x, y, front ? 'bush' : 'oak', big * .8, v);
            continue;
          }
          if (front) { if (r < .07) add(x, y, 'bush', .9, v); else if (r > .97) add(x, y, 'rock', .8, v) }
          else if (k === 6) { if (r < .55 && d > 1.3) add(x, y, 'oak', big * 1.1, v); else if (r > .93) add(x, y, 'bush', .9, v) }
          else if (k === 11) { if (d > 1.5 && r < .055) add(x, y, 'oak', big, v); else if (r > .985) add(x, y, 'flowers', .9, v) }
          else if (d > 1.4) { const grove = noise(i / 6, j / 6, c.seed + 4); if (r < (grove > .56 ? .26 : .035)) add(x, y, 'oak', big * 1.05, v); else if (r > .975) add(x, y, r > .988 ? 'rock' : 'bush', .85, v) }
          continue;
        }
        if (c.forest) {
          // Pines everywhere the course and the meadow aren't, with aspens along the wet edges.
          if (k === 9) continue;
          // Nothing tall right in front of a fairway or green, or it would hide the hole.
          let front = false; for (let q = .6; q < 3.4; q += .55) { const u = at(x - q, y - q); if (u === 1 || u === 2) front = true }
          const wet = at(x + 1.4, y) === 9 || at(x - 1.4, y) === 9 || at(x, y + 1.4) === 9 || at(x, y - 1.4) === 9, big = .84 + A.hash(i, j, c.seed + 9) * .3;
          if (wet) { if (r < .34) add(x, y, 'reeds', .9, v); else if (r > .9) add(x, y, 'birch', big, v) }
          else if (k === 10) { if (r < .05) add(x, y, 'flowers', .9, v); else if (r > .985) add(x, y, 'birch', big, v) }
          else if (k === 11) { if (d > 1.7 && !front && r < .05) add(x, y, 'ponderosa', big, v); else if (r > .985) add(x, y, 'rock', .8, v) }
          else if (front) { if (r < .1) add(x, y, 'bush', .9, v); else if (r > .95) add(x, y, 'rock', .8, v) }
          else if (d > 1.5) { const thick = noise(i / 5, j / 5, c.seed + 4); if (r < .3 + thick * .3) add(x, y, 'ponderosa', big, v); else if (r > .955) add(x, y, 'birch', big, v); else if (r > .92) add(x, y, r > .935 ? 'bush' : 'rock', .8, v) }
          continue;
        }
        const patch = noise(i / 4.5, j / 4.5, c.seed + 4), size = .72 + A.hash(i, j, c.seed + 9) * .4;
        if (k === 6) { if (r < .75) add(x, y, 'pine', size * .8, v) }
        else if (k === 5 && c.scrub === 'gorse') { if (r < .82) add(x, y, r < .1 ? 'bush' : 'gorse', size * 1.12, v) }
        else if (c.bluff && out(x, y) > -c.bluff) { if (r < .2) add(x, y, 'marram', size, v); else if (r > .8) add(x, y, 'gorse', size, v) }
        else if (k === 5) { if (r < .6) add(x, y, r < .34 ? 'bush' : 'gorse', size, v) }
        else if (k === 4) { if (r < .86) add(x, y, 'gorse', size * 1.18, v); else if (r > .93) add(x, y, 'marram', size, v) }
        else if (sea(x, y) < 2.4) { if (r < .3) add(x, y, 'marram', size, v); else if (r > .8) add(x, y, 'gorse', size, v) }
        else if (patch > .52 && d > 1.15 && r < .74) add(x, y, 'gorse', size * 1.1, v);
        else if (r > .955) add(x, y, r > .99 ? 'rock' : r > .975 ? 'flowers' : 'marram', size * .9, v);
      }
    }
    // The wind is set for the day, the same for everyone, and shifts a little from hole to hole.
    function wind(s) {
      const n = Math.floor(s.minutes / 8), from = (A.hash(s.day, 1, 71) - .5) * 2.2 + (A.hash(s.day, n, 72) - .5) * .5, angle = c.wind.to + from;
      const mph = Math.round(c.wind.lo + A.hash(s.day, 2, 73) * c.wind.hi + A.hash(s.day, n, 74) * 4), names = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
      return { x: Math.cos(angle), y: Math.sin(angle), mph, gust: false, direction: names[(Math.round(angle / (Math.PI / 4)) + 16) % 8] };
    }
    return { id: c.id, parcel: c.fixed ||= Object.freeze({ ...P }), cells, differs: (o, x, y) => { const q = (x - P.minX) * S, r = (y - P.minY) * S; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const n = (r + b) * W + q + a; if (cells[n] !== o.cells[n]) return true } return false }, lines: D.lines, inside, shoreX, material, elevations, scenery, wind, side, wild: c.wild, mountains: !!c.mountains, peaks: !!c.peaks, caddie: !!c.caddie };
  }

  const reshape = () => A.setOwn(shapes[course.id] = shape(course));
  if (course) A.setOwn(shape(course));

  // ---- The state engine.js runs on. Only the round in progress is remembered between visits.
  function state() {
    const c = course, R = record(c.id), D = c.data, tilesLong = l => l.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
    let prefs = {}; try { prefs = JSON.parse(localStorage.getItem(CLUB)) || {} } catch {}
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), live = R.live && R.live.round ? R.live : null, own = book().prefs || {};
    return { signature: c.id, version: 1, name: c.name, namePending: false, terrainPending: false, welcomePending: false, terrain: c.terrain, mapSeed: c.seed, dunes: true, landSize: 18,
      cash: 0, fee: 0, day: live?.day || day, minutes: live?.minutes || 930, speed: 1, paused: false, grid: false,
      sound: own.sound ?? !!prefs.sound, difficulty: own.difficulty || prefs.difficulty, swingMode: own.swingMode || prefs.swingMode, tourDone: true,
      charter: { mode: 'public', members: 0, dues: 20, paidDay: day }, cameraTurn: c.turn || 0, logo: { ...c.logo, kept: true }, guests: [], nextGuest: 0,
      holes: D.lines.map((l, i) => ({ id: i + 1, name: c.names[i], par: c.par[i], tee: { x: l[0][0], y: l[0][1] }, pin: { x: l[l.length - 1][0], y: l[l.length - 1][1] }, points: l.map(p => [...p]), yards: Math.round(tilesLong(l) * A.YARDS), rerouted: true })),
      tiles: {}, props: {}, undo: [], best: { ...R.holes }, history: [], round: live?.round || null, ratingSince: day, income: 0, expenses: 0, visits: 0, rounds: 0, totalVisits: 0, totalRounds: 0, revenue: 0, milestones: 7, soldSnacks: 0, finished: [], log: [] };
  }
  function save(s) {
    const b = book(), R = record(course.id, b);
    R.live = s.round ? { round: s.round, day: s.day, minutes: s.minutes } : null; R.holes = { ...s.best };
    b.prefs = { sound: s.sound, difficulty: s.difficulty, swingMode: s.swingMode };
    return keep(b);
  }
  // Called after every shot with where it finished. Returns the goal it just earned, if any.
  function shot(hole, strokes, lie, holed) {
    if (hole !== course.shotHole || strokes !== 1 || !(holed || lie === 'green')) return null;
    return earn('shot');
  }
  function earn(goal) {
    const b = book(), R = record(course.id, b); if (R.goals[goal]) return null;
    R.goals[goal] = Date.now(); keep(b); return course.goals.find(g => g.id === goal);
  }
  function finish(result) {
    const full = result.scores.length === course.par.length, won = [];
    if (full) {
      const b = book(), R = record(course.id, b); R.rounds++; R.best = R.best === null ? result.total : Math.min(R.best, result.total); keep(b);
      for (const g of ['finish', ...(result.total <= course.target ? ['target'] : [])]) { const w = earn(g); if (w) won.push(w) }
    }
    return { full, won };
  }

  // ---- Pictures: the course from above for the cards.
  const INK = { water: '#4f93a6', bunker: '#e8d5a0', green: '#b9dd7f', fairway: '#8cbb5c', fringe: '#7dab53', rough: '#6b9148', fescue: '#a59a55', heather: '#8f7391', path: '#cdbb93', tee: '#a9cf7a' };
  const shapes = {};
  function map(canvas, cid) {
    const c = COURSES[cid], g = shapes[cid] ||= (course?.id === cid && A.own?.()) || shape(c), w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d'), P = c.parcel, k = Math.min(w / P.width, h / P.height), ox = P.minX + (P.width - w / k) / 2, oy = P.minY + (P.height - h / k) / 2, im = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = ox + (x + .5) / k, Y = oy + (y + .5) / k, land = X > P.minX && X < P.maxX && Y > P.minY && Y < P.maxY && g.inside(Math.floor(X), Math.floor(Y)); const hex = parseInt((land ? INK[g.material(X, Y)] || INK.rough : '#22400f').slice(1), 16), n = (y * w + x) * 4; im.data[n] = hex >> 16; im.data[n + 1] = hex >> 8 & 255; im.data[n + 2] = hex & 255; im.data[n + 3] = 255 }
    ctx.putImageData(im, 0, 0);
    const pt = p => [(p[0] - ox) * k, (p[1] - oy) * k];
    if (canvas.dataset.plain) return;
    c.data.lines.forEach((l, i) => {
      ctx.strokeStyle = '#fffbe6'; ctx.lineWidth = Math.max(1, k * .16); ctx.setLineDash([k * .5, k * .4]); ctx.beginPath(); l.forEach((p, n) => n ? ctx.lineTo(...pt(p)) : ctx.moveTo(...pt(p))); ctx.stroke(); ctx.setLineDash([]);
      const [x, y] = pt(l[l.length - 1]), r = Math.max(9, k * 1.35); ctx.fillStyle = '#17494f'; ctx.fillRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2)); ctx.fillStyle = '#ffe88a'; ctx.font = Math.round(r * 1.8) + 'px Big,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, Math.round(x), Math.round(y) + 1);
    });
  }

  // ---- Dialogs. ui.js passes its own modal() so they match every other window.
  let ui = null;
  const safe = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const parOf = c => c.par.reduce((a, b) => a + b, 0);
  function goalsHtml(c, fresh = []) {
    const R = record(c.id);
    return '<ul class="sg-goals">' + c.goals.map(g => { const won = !!R.goals[g.id]; return '<li class="' + (won ? 'won' : '') + (fresh.includes(g.id) ? ' new' : '') + '"><canvas width="96" height="64" data-sig-prize="' + g.prize + '" aria-hidden="true"></canvas><div><b>' + safe(g.text) + '</b><small>' + (won ? 'Won: ' + safe(g.prizeName) + '. ' + g.where : 'Prize: ' + safe(g.prizeName)) + '</small></div><i aria-hidden="true">' + (won ? '✓' : '') + '</i></li>' }).join('') + '</ul>';
  }
  function cardHtml(c) {
    const R = record(c.id);
    return '<div class="sg-card"><canvas class="sg-map' + (c.parcel.width > c.parcel.height ? ' wide" width="440" height="340"' : '" width="440" height="622"') + ' data-sig-map="' + c.id + '" role="img" aria-label="' + safe(c.name) + ' from above"></canvas><div class="sg-copy"><p class="sg-place">' + c.place + '</p><p>' + c.blurb + '</p><dl class="sg-facts"><div><dt>Holes</dt><dd>' + c.par.length + '</dd></div><div><dt>Par</dt><dd>' + parOf(c) + '</dd></div><div><dt>Yards</dt><dd>' + c.yards.toLocaleString('en-US') + '</dd></div><div><dt>Your best</dt><dd>' + (R.best ?? '–') + '</dd></div></dl>' + goalsHtml(c) + '</div></div>';
  }
  const credit = (...cs) => '<p class="sg-credit">Course map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Ground heights from ' + [...new Set(cs.map(c => c.heights))].join(' and ') + '.</p>';
  function paint(root = document) {
    // Maps are worked out from the land, so each waits its turn and the window opens right away.
    const maps = [...root.querySelectorAll('canvas[data-sig-map]')];
    (async () => { for (const c of maps) { try { await load(c.dataset.sigMap) } catch { continue } await new Promise(f => setTimeout(f, 20)); if (c.isConnected) map(c, c.dataset.sigMap) } })();
    root.querySelectorAll('canvas[data-sig-crest]').forEach(c => { const k = COURSES[c.dataset.sigCrest]; window.FairLogo?.paint(c, { name: k.name, terrain: k.terrain, logo: k.logo }) });
    root.querySelectorAll('canvas[data-sig-prize]').forEach(c => prizeArt(c, c.dataset.sigPrize));
  }
  function prizeArt(canvas, kind) {
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (kind === 'plaque') { plaque(ctx, 18, 8, 60, 46); return }
    if (kind === 'plaque4') { plaque4(ctx, 18, 8, 60, 46); return }
    if (kind === 'plaque3') { plaque3(ctx, 18, 8, 60, 46); return }
    if (kind === 'plaque2') { plaque2(ctx, 18, 8, 60, 46); return }
    window.FairArt?.draw(ctx, kind, 48, 54, 2, 0, 0);
  }
  function plaque(ctx, x, y, w, h) {
    const r = (a, b, c, d, f) => { ctx.fillStyle = f; ctx.fillRect(x + a * w, y + b * h, c * w, d * h) };
    r(0, 0, 1, 1, '#7a4c2b'); r(.05, .06, .9, .88, '#a06a3d'); r(.1, .12, .8, .76, '#f4ecd2'); r(.14, .17, .72, .3, '#a8cbd6');
    ctx.fillStyle = '#6d7f96'; ctx.beginPath(); ctx.moveTo(x + .14 * w, y + .47 * h); ctx.lineTo(x + .34 * w, y + .22 * h); ctx.lineTo(x + .5 * w, y + .38 * h); ctx.lineTo(x + .64 * w, y + .28 * h); ctx.lineTo(x + .86 * w, y + .47 * h); ctx.fill();
    r(.14, .46, .72, .12, '#7fa65f'); r(.14, .56, .72, .09, '#4f93a6'); r(.25, .72, .5, .06, '#8a6844'); r(.34, .81, .32, .03, '#b9ae96');
  }
  // Moraga Country Club: one big oak on a gold hill.
  function plaque4(ctx, x, y, w, h) {
    const r = (a, b, c, d, f) => { ctx.fillStyle = f; ctx.fillRect(x + a * w, y + b * h, c * w, d * h) }, o = (a, b, c, d, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x + a * w, y + b * h, c * w, d * h, 0, 0, 7); ctx.fill() };
    r(0, 0, 1, 1, '#2f4a33'); r(.05, .06, .9, .88, '#4a6b4a'); r(.1, .12, .8, .76, '#f4f2ea'); r(.14, .17, .72, .48, '#b7d8e4');
    ctx.save(); ctx.beginPath(); ctx.rect(x + .14 * w, y + .17 * h, .72 * w, .48 * h); ctx.clip(); o(.3, .72, .34, .22, '#d9b95e'); o(.72, .76, .36, .3, '#c9a64c'); ctx.restore();
    r(.5, .42, .035, .12, '#5a3a22'); o(.45, .37, .1, .1, '#3d6b3a'); o(.58, .37, .1, .1, '#315a31'); o(.515, .31, .11, .11, '#4a7d43');
    r(.25, .72, .5, .06, '#4a6b4a'); r(.34, .81, .32, .03, '#a89f8c');
  }
  // Black Mutt Ranch: a snowy peak over the pines.
  function plaque3(ctx, x, y, w, h) {
    const r = (a, b, c, d, f) => { ctx.fillStyle = f; ctx.fillRect(x + a * w, y + b * h, c * w, d * h) }, t = (f, ...p) => { ctx.fillStyle = f; ctx.beginPath(); p.forEach(([a, b], i) => i ? ctx.lineTo(x + a * w, y + b * h) : ctx.moveTo(x + a * w, y + b * h)); ctx.fill() };
    r(0, 0, 1, 1, '#5a3a22'); r(.05, .06, .9, .88, '#8f6238'); r(.1, .12, .8, .76, '#f4ecd2'); r(.14, .17, .72, .48, '#a9d3df');
    t('#6f7f95', [.2, .55], [.46, .2], [.74, .55]); t('#fbfbf6', [.36, .34], [.46, .2], [.57, .34], [.5, .31], [.46, .37], [.42, .31]); r(.14, .52, .72, .13, '#7fa65f');
    for (const [a, b] of [[.17, .3], [.27, .38], [.66, .36], [.76, .28]]) { r(a + .04, .5, .02, .1, '#b0673a'); t('#2f6b45', [a, .55], [a + .05, b], [a + .1, .55]) }
    r(.25, .72, .5, .06, '#8f6238'); r(.34, .81, .32, .03, '#b9ae96');
  }
  // Abandon Dunes: the bluff, a low sun and the ocean.
  function plaque2(ctx, x, y, w, h) {
    const r = (a, b, c, d, f) => { ctx.fillStyle = f; ctx.fillRect(x + a * w, y + b * h, c * w, d * h) };
    r(0, 0, 1, 1, '#4c4238'); r(.05, .06, .9, .88, '#7d6a55'); r(.1, .12, .8, .76, '#f4ecd2'); r(.14, .17, .72, .48, '#f3c98a'); r(.14, .17, .72, .14, '#e7ddc0');
    r(.6, .28, .12, .16, '#fff3c4'); r(.14, .44, .72, .21, '#3f7f97'); r(.58, .48, .16, .03, '#fbe7b4'); r(.5, .56, .2, .02, '#cfe6e4');
    ctx.fillStyle = '#7fa65f'; ctx.beginPath(); ctx.moveTo(x + .14 * w, y + .34 * h); ctx.lineTo(x + .4 * w, y + .36 * h); ctx.lineTo(x + .48 * w, y + .65 * h); ctx.lineTo(x + .14 * w, y + .65 * h); ctx.fill();
    r(.27, .22, .02, .15, '#4c4238'); r(.29, .22, .08, .06, '#f5a12c'); r(.25, .72, .5, .06, '#7d6a55'); r(.34, .81, .32, .03, '#b9ae96');
  }
  // The list of courses, from the club or from another course. A round in progress is always one tap from here.
  const toPar = n => n < 0 ? Math.abs(n) + ' under' : n > 0 ? n + ' over' : 'even';
  function progress(c) {
    const R = record(c.id), r = R.live?.round;
    if (r) { const played = r.scores || [], rel = played.reduce((n, v) => n + v.strokes - v.par, 0); return 'On hole ' + (r.hole + 1) + (played.length ? ', ' + toPar(rel) : '') }
    return R.best ? 'Best round ' + R.best + ', ' + toPar(R.best - parOf(c)) : R.rounds ? 'Played' : 'Not played yet';
  }
  function lobby() {
    const all = Object.values(COURSES), won = all.reduce((n, c) => n + c.goals.filter(g => record(c.id).goals[g.id]).length, 0), of = all.reduce((n, c) => n + c.goals.length, 0);
    ui.open('signature', 'Signature courses', 'flag', '<p class="sg-lead">Leave your club for a round somewhere famous. Bring something back.<b>' + won + ' of ' + of + ' prizes won</b></p><ul class="sg-list">' + all.map(c => {
      const R = record(c.id);
      return '<li><button class="sg-pick' + (R.live ? ' live' : '') + '" data-sig="pick" data-course="' + c.id + '"><span class="sg-thumb"><canvas width="264" height="300" data-sig-map="' + c.id + '" data-plain="1" aria-hidden="true"></canvas><canvas class="sg-crest" data-sig-crest="' + c.id + '" aria-hidden="true"></canvas></span><span class="sg-about"><small>' + safe(c.place) + '</small><b>' + safe(c.name) + '</b><span>Par ' + parOf(c) + ', ' + c.yards.toLocaleString() + ' yards</span><em>' + progress(c) + '</em><span class="sg-pips" role="img" aria-label="' + c.goals.filter(g => R.goals[g.id]).length + ' of ' + c.goals.length + ' prizes won">' + c.goals.map(g => '<canvas width="96" height="64" class="' + (R.goals[g.id] ? 'won' : '') + '" data-sig-prize="' + g.prize + '"></canvas>').join('') + '</span></span></button></li>';
    }).join('') + '</ul><p class="sg-safe">' + (course ? 'Any round you’ve started is saved, so you can come back to it.' : 'Your club waits for you while you’re away.') + '</p>' + credit(...all));
    paint();
  }
  // One course from the list, before going there.
  function detail(c) {
    if (course === c) { intro(); return }
    const live = record(c.id).live;
    ui.open('signature', 'Signature courses', 'flag', '<h3 class="sg-name"><canvas data-sig-crest="' + c.id + '" aria-hidden="true"></canvas>' + safe(c.name) + '</h3>' + cardHtml(c) + '<div class="actions sg-actions"><button class="primary yellow" data-sig="go" data-course="' + c.id + '">' + (live ? 'Carry on at hole ' + (live.round.hole + 1) : 'Play ' + safe(c.name)) + '</button><button class="secondary" data-sig="open">All courses</button></div>' + credit(c));
    paint();
  }
  // On the course, before a round.
  function intro() {
    ui.open('signature', course.name, 'flag', cardHtml(course) + '<div class="actions sg-actions"><button class="primary yellow" data-sig="tee">Play all 18</button><button class="secondary" data-sig="tee" data-from="0" data-to="8">Front nine</button><button class="secondary" data-sig="tee" data-from="9" data-to="17">Back nine</button><button class="secondary" data-sig="open">Other courses</button><button class="secondary" data-sig="home">Back to my club</button></div><p class="sg-safe">Your round is saved after every shot, so you can stop and come back to it. Prizes for finishing and scoring need all 18.</p>' + credit(course));
    paint();
  }
  function results(r) {
    const { full, won } = finish(r), par = parOf(course), rel = r.total - r.par, R = record(course.id);
    track('signature_round_finished', { holes_played: r.scores.length, to_par: rel });
    const head = rel < 0 ? Math.abs(rel) + ' under par' : rel > 0 ? rel + ' over par' : 'Even par';
    ui.open('signature', full || r.scores.length === 9 ? 'Round complete' : 'Round ended', 'trophy', '<div class="sg-result"><b>' + r.total + '</b><span>' + head + (full && R.best === r.total && R.rounds > 1 ? ', your best yet' : '') + '</span></div>' +
      '<div class="sg-scores">' + [r.scores.slice(0, 9), r.scores.slice(9)].filter(l => l.length).map(l => '<table><tr><th>Hole</th>' + l.map(v => '<td>' + (v.index + 1) + '</td>').join('') + '</tr><tr><th>Par</th>' + l.map(v => '<td>' + v.par + '</td>').join('') + '</tr><tr class="sg-you"><th>You</th>' + l.map(v => '<td class="' + (v.strokes < v.par ? 'under' : v.strokes > v.par ? 'over' : '') + '">' + v.strokes + '</td>').join('') + '</tr></table>').join('') + '</div>' +
      (won.length ? '<p class="sg-won">You won something to take home.</p>' : '') + goalsHtml(course, won.map(g => g.id)) + '<div class="actions sg-actions"><button class="primary yellow" data-sig="home">Back to my club</button><button class="secondary" data-sig="card">Play again</button><button class="secondary" data-sig="open">Other courses</button></div>');
    paint(); if (won.length) ui.sound?.('award');
  }
  const track = (name, extra) => { try { tracker?.signature(name, { signature_course: course?.id || extra.signature_course, ...extra }) } catch {} };
  const tracker = window.FairTrack;
  // Rounds here must not count as holes finished or shots played on the player's own club.
  if (course) window.FairTrack = undefined;
  const leave = to => { const u = new URL(location.href); u.searchParams.delete('signature'); if (to) u.searchParams.set('signature', to); location.href = u.href };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sig]'); if (!b || !ui) return; const a = b.dataset.sig;
    if (a === 'open') lobby();
    else if (a === 'pick') detail(COURSES[b.dataset.course]);
    else if (a === 'card') intro();
    else if (a === 'go') { ui.G.save(); track('signature_course_opened', { signature_course: b.dataset.course }); leave(b.dataset.course) }
    else if (a === 'home') { ui.G.save(); leave() }
    else if (a === 'tee') { track('signature_round_started', {}); ui.tee(Number(b.dataset.from || 0), Number(b.dataset.to || course.par.length - 1)) }
  });
  function setup(o) {
    ui = o; const menu = document.querySelector('.crew-menu'); if (!menu) return;
    const add = (act, text) => { const b = document.createElement('button'); b.className = 'cm-tour cm-sig'; b.dataset.sig = act; b.textContent = text; menu.querySelector('.cm-tour').before(b) };
    if (course) { document.body.classList.add('signature'); document.title = course.name + ' | CymGolf'; add('open', 'Signature courses'); add('home', 'Back to my club'); const t = document.createElement('button'); t.className = 'primary yellow sg-tee'; t.dataset.sig = 'card'; t.textContent = 'Tee off'; document.body.append(t) } else add('open', 'Signature courses');
  }
  // Gus's line on each tee.
  const note = i => course?.notes[i] || '';
  return Object.freeze({ reshape, active: course ? course.id : null, course, COURSES, state, save, shot, earn, results, intro, lobby, setup, has, note, map, plaque, record, book });
})();
