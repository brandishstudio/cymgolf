(window.FairBuild||={})['stories.js']='sig9004';
/* Nine more clubhouse controversies (December 29, 2026). controversy.js decides when a story may open, saves it and
   shows it; this file has the copy, what each choice does to the club while it runs, and the follow-up. Every number
   in a follow-up is counted from golfers on this course. State lives in s.controversy (book.days for daily counts,
   book.field for things that carry over: ball marks, divots, the frost queue and range customers). */
(() => {
  'use strict';
  const A = window.FairWorld;
  const plural = (n, w, many) => n + ' ' + (n === 1 ? w : many || w + 's');
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const r1 = v => Math.round(v * 10) / 10;
  const clock = m => { const h = Math.floor(m / 60), k = h % 12 || 12; return k + ':' + String(Math.round(m) % 60).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM') };
  const hm = m => clock(m).slice(0, -3);
  const day3 = c => '$' + c + ' a day for 3 days';

  const TURN_CLOSE = 960, OVERTIME = 18, COLD = { stock: 6, cost: 4, price: 8 };
  const DEPOSIT = 10, CONFIRM = 20, STARTER = 15, PEAK = [540, 690];
  const LIMITER = 12, BUCKET = 4, BUCKET_MIN = 14;
  const RANGER = 45, TOOLS = 60, GREENS = 90;
  const STATION = 180, DIVOT_CREW = 55, SAND = 12;
  const SCREEN = 60, SHIFT = 40;
  const FORUM = 80, BOARD = 15;
  const CLINIC = 20, ASSISTANT = 45;
  const MARKS_AT = 10, DIVOTS_AT = 10, KEEP = 45;
  const DOM = 'Dominic Vale', BARBACK = 'Theo', CHET = 'Chester Wainwright', TRENT = 'Trent Callahan', HARRIET = 'Harriet Stubbs';

  const DEFS = {
    hotdog: {
      tag: 'The turn', kicker: 'The 4:01 hot dog',
      headline: d => 'The last ' + (d.size === 4 ? 'foursome' : 'group') + ' reached the turn at ' + clock(d.minute) + '. The shutters were down. The grill was warm.',
      text: () => 'The window at the turn closes at four. A member has submitted photographic evidence of both the shutters and the grill.',
      ask: 'What should the turn window do after four?',
      choices: [
        { id: 'late', title: 'Stay open for the last group', price: '$' + OVERTIME + ' for each hour past four', detail: 'The window serves the full menu until the last group makes the turn. If that’s one golfer and one hot dog, the overtime costs the same.' },
        { id: 'shelf', title: 'Offer grab-and-go after four', daily: COLD.stock * COLD.cost, detail: 'The grill closes on time. ' + COLD.stock + ' cold items a day go on a shelf at $' + COLD.price + ' each, and when they’re gone they’re gone.' },
        { id: 'warn', title: 'Keep four o’clock and warn players', price: 'No cost', detail: 'Golfers due at the turn after four hear about it at check-in and can eat first. A slow round can still catch a group by surprise.' }
      ] },
    frost: {
      tag: 'First tee', kicker: 'First off after frost', follow: 2,
      headline: d => 'The ' + hm(d.first) + ' group has been here since before sunup. The ' + hm(d.onTime) + ' group is right on time. The starter would like to know which one of them is late.',
      text: d => 'Frost closed the course for ' + d.closed + ' minutes. ' + plural(d.groups, 'group') + ' missed their starts, ' + plural(d.golfers, 'golfer') + ' in all, and there are about ' + d.light + ' hours of daylight left. The grounds crew has just cleared play.',
      ask: 'Which promise does the club keep?',
      choices: [
        { id: 'order', title: 'Honor the original order', price: 'No cost', detail: 'Everyone goes out in booking order at the usual spacing. Nobody loses their place, and the delay travels down the sheet.' },
        { id: 'protect', title: 'Protect the later tee times', price: d => d.member ? 'Guest passes for some' : 'Up to $' + d.golfers * d.fee + ' in credits', detail: 'Groups arriving now go off on time. The delayed groups choose between the next openings and a free round another day.' },
        { id: 'short', title: 'Offer the delayed groups a shorter round', price: d => d.member ? 'No cost' : 'Half price for those who take it', detail: d => d.back ? 'They can start on hole ' + d.back + ' whenever there’s a safe gap before the first groups make the turn. Anyone who says no waits for an opening.' : 'They play five holes in the next openings on the sheet. Anyone who says no waits for a full round.' }
      ] },
    soldout: {
      tag: 'Tee sheet', kicker: 'Sold out. Plenty of room.',
      headline: d => 'Four names on the booking. ' + ['Nobody', 'One golfer', 'Two golfers', 'Three golfers'][d.low] + ' on the tee. ' + plural(d.waiting, 'golfer') + ' on the waitlist.',
      text: d => 'From the clubhouse window, the busiest morning of the week looks remarkably available. Over ' + plural(d.days, 'morning') + ', captains booked ' + d.booked + ' places between 9:00 and 11:30 AM and ' + d.showed + ' golfers turned up.',
      ask: 'How should the club fill the empty places?',
      choices: [
        { id: 'deposit', title: 'Take a refundable deposit per golfer', price: 'No cost', detail: '$' + DEPOSIT + ' a head on new morning bookings, returned at check-in and kept for no-shows. Some casual groups will give up on the booking.' },
        { id: 'confirm', title: 'Have captains confirm the evening before', daily: CONFIRM, detail: 'Places nobody confirms go to the waitlist at 6:00 PM. A captain who said two can’t turn up with four.' },
        { id: 'standby', title: 'Let standby golfers fill gaps at the tee', daily: STARTER, detail: 'The starter waves waiting golfers into short groups. Booking stays easy, and a group may leave a few minutes late while the starter looks for a missing friend.' }
      ] },
    buckets: {
      tag: 'Driving range', kicker: 'One golfer, three buckets',
      headline: d => (d.mins > 0 ? 'The next group tees off in ' + plural(d.mins, 'minute') + '.' : 'The next group is due on the tee now.') + ' The man in the last bay has two full buckets left. He’s just unfolded a tripod.',
      text: d => 'All four bays are taken and ' + plural(d.waiting, 'golfer') + ' with a tee time ' + (d.waiting === 1 ? 'is' : 'are') + ' standing behind him, stretching pointedly.',
      ask: 'Who gets the bays?',
      choices: [
        { id: 'reserve', title: 'Reserve two warm-up bays', price: 'Fewer walk-up buckets', detail: 'Two bays are held for golfers with a tee time. At quiet times one can sit empty beside a paying customer.' },
        { id: 'limit', title: 'One bucket when there’s a line', daily: LIMITER, detail: 'An attendant sends customers to the back of the line after one bucket. More people get a turn, and the regulars lose their long sessions.' },
        { id: 'open', title: 'Keep it first come, first served', price: 'No cost', detail: 'He bought the buckets, he hits the buckets. Groups can wait for a bay or go to the tee cold.' }
      ] },
    pitch: {
      tag: 'Greens', kicker: 'The pitch-mark prosecution',
      headline: d => 'A member posted a photo of a crater on the ' + ordinal(d.hole) + ' green. The accused has offered a defense: “I haven’t hit that green in regulation since 2019.”',
      text: d => 'Nobody saw who left it. The grounds crew counted ' + d.marks + ' unrepaired ball marks on that green, and ' + d.total + ' across the course.',
      ask: 'How should the club protect its greens?',
      choices: [
        { id: 'watch', title: 'Have the marshal speak to golfers', daily: d => d.marshal ? 0 : RANGER, price: d => d.marshal ? 'Less time on slow play' : day3(RANGER), detail: d => 'Golfers seen leaving a mark are asked to fix it.' + (d.marshal ? ' While the marshal watches greens, slow groups get less attention.' : ' The club has no marshal, so a part-time one covers it.') },
        { id: 'tools', title: 'Hand out repair tools', upfront: TOOLS, detail: 'Every golfer is offered a tool and a short reminder on the first tee. Nobody gets accused of anything.' },
        { id: 'crew', title: 'Send the greens crew around', upfront: GREENS, detail: 'Every mark is repaired today. Nothing changes about the golfers.' }
      ] },
    sand: {
      tag: 'Fairways', kicker: 'The empty sand bottle',
      headline: 'The membership committee wants tougher divot enforcement. The cart attendant has quietly placed six empty sand bottles on the committee table.',
      text: d => 'There are ' + d.divots + ' unfilled divots on the course, ' + d.worst + ' of them on hole ' + d.hole + '. None of the ' + plural(d.carts, 'cart') + ' that went out yesterday had sand in it.',
      ask: 'How do the divots get filled?',
      choices: [
        { id: 'station', title: 'Install a refill station', upfront: STATION, detail: d => 'A sand box goes in by the tee on hole ' + d.station + ', the middle of the round. Golfers in carts can fill up as they pass. The holes before it get no help.' },
        { id: 'check', title: 'Fill bottles before each cart goes out', price: 'Slower cart line', detail: 'Every cart starts with sand. In the morning rush, a group may wait a few minutes for its carts.' },
        { id: 'crew', title: 'Send a crew out every afternoon', daily: DIVOT_CREW, detail: 'The three worst fairways get repaired each day. The bottles stay empty.' }
      ] },
    tip: {
      tag: 'The bar', kicker: 'The second tip',
      headline: 'A member left 20%. Before he could put on his jacket, the bartender turned around a second QR code. “That first one goes in the pool.”',
      text: d => DOM + ' runs the bar and shares tips with ' + BARBACK + ', the barback. About ' + d.asked + ' of yesterday’s ' + d.tabs + ' tabs ended with a second ask.',
      ask: 'How should tipping work at the bar?',
      choices: [
        { id: 'pool', title: 'Keep the pool and say so on the receipt', price: 'No cost', detail: 'One prompt at checkout, with a line about where the money goes. The bartender gives up asking for himself.' },
        { id: 'choose', title: 'Let the guest choose', upfront: SCREEN, detail: 'One checkout screen offers both, pooled or personal. A popular bartender may do better than the people hauling his ice.' },
        { id: 'raise', title: 'Raise shift pay and retire the ask', daily: SHIFT, detail: 'Pay goes up and the second code goes away. Quiet nights get easier for the staff and more expensive for you.' }
      ] },
    board: {
      tag: 'Members', kicker: 'The parking-lot candidate',
      headline: d => 'A board candidate has promised to abolish the booking window. So far, his campaign has secured ' + plural(d.votes, 'vote') + ' and four parking spaces.',
      text: d => CHET + ' set up a table, a banner and a cooler across the spaces nearest the door. He’d like your ' + d.members + ' members to book tee times whenever they want. Arriving golfers would like to park.',
      ask: 'What does the club do about the campaign?',
      choices: [
        { id: 'forum', title: 'Host a members’ forum', upfront: FORUM, detail: 'The booking window gets a proper hearing in the clubhouse tomorrow evening. The spaces come back the morning after.' },
        { id: 'notice', title: 'Give every candidate noticeboard space', upfront: BOARD, detail: 'The spaces come back today and everybody gets the same square of cork. Other members may discover causes of their own.' },
        { id: 'ban', title: 'Keep campaigning off club property', price: 'No cost', detail: 'The spaces are clear within the hour. Some members will enjoy the quiet, and some will say the board is protecting itself.' }
      ] },
    bedside: {
      tag: 'Lessons', kicker: 'Five-star swing. One-star bedside manner.',
      headline: 'The pro fixed a member’s slice in three swings. Then, within earshot of her guests, he said, “That’s the first useful thing you’ve done with your hips.”',
      text: d => HARRIET + ' wants a word. ' + TRENT + ' averages ' + d.base + ' lessons a day and people do get better.',
      ask: 'What happens to the pro?',
      choices: [
        { id: 'coach', title: 'Coach him privately and ask for an apology', price: 'No cost', detail: 'Lessons carry on as booked. He has to put things right with her and find a kinder way to say it.' },
        { id: 'clinic', title: 'Run a blunt-feedback clinic', daily: CLINIC, detail: 'Every regular lesson gets a respectful baseline and she gets an apology from the club. Golfers who like it straight can sign up for a separate hour.' },
        { id: 'compete', title: 'Move him to competitive coaching', daily: ASSISTANT, detail: 'He works with tournament players. An assistant takes the members’ lessons, two fewer a day to start with.' }
      ] }
  };
  function ordinal(n) { const words = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth']; return words[n] || n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th') }
  // Prices shown on a card when the choice has a plain cost.
  for (const def of Object.values(DEFS)) for (const c of def.choices) if (!c.price) c.price = c.upfront ? '$' + c.upfront : day3(c.daily);

  const SAMPLE = {
    hotdog: { minute: 961, size: 4 },
    frost: { first: 480, onTime: 515, closed: 35, groups: 4, golfers: 13, light: 9, fee: 28, back: 10, member: false },
    soldout: { low: 1, waiting: 14, booked: 48, showed: 31, days: 3 },
    buckets: { mins: 5, waiting: 4 },
    pitch: { hole: 4, marks: 18, total: 71, marshal: true },
    sand: { divots: 88, worst: 16, hole: 2, carts: 6, station: 5 },
    tip: { asked: 9, tabs: 42, taken: 380 },
    board: { votes: 6, members: 40 },
    bedside: { base: 4 }
  };

  const LINES = {
    hotdog: { late: ['Four-twenty and the window’s still open. Civilized.', 'They stayed open for us. I had to get the hot dog.'], shelf: ['A procedural victory. A very cold procedural victory.', 'Somebody got the last sandwich. I have suspects.'], warn: ['They told us at check-in. I ate a burger at nine in the morning.', 'We were warned about four o’clock. Twice.'] },
    frost: { order: ['Up since five, and we’re still first. Good.'], protect: ['Prompt play. Particularly for the people who arrived an hour after us.'], short: ['Fewer holes, less money, home for lunch. I’ve had worse mornings.'] },
    soldout: { deposit: ['Ten dollars says all four of us show up.'], confirm: ['They called me at dinner to ask how many friends I have.'], standby: ['I’ve been on standby since breakfast. Hello, new friends.', 'We gained a fourth on the first tee. He’s better than us.'] },
    buckets: { reserve: ['Two bays with our name on them. Well, a little sign.'], limit: ['Great practice. Mostly walking.'], open: ['He’s on bucket three. He’s filming bucket three.'] },
    pitch: { watch: ['The marshal watched me fix that. Closely.'], tools: ['Free tool. Now I have to use it.'], crew: ['These greens were just done. You can smell it.'] },
    sand: { station: ['Sand station! It’s the little things.'], check: ['Full bottle of sand. I feel responsible.'], crew: ['My bottle’s empty again, if anybody’s asking.'] },
    tip: { pool: ['One tip line on the bill now. I can count to one.'], choose: ['The screen asked who I liked better.'], raise: ['Nobody turned a tablet around at me. I ordered another.'] },
    board: { forum: ['There were charts at that forum. Charts.'], notice: ['The noticeboard is very political this week.'], ban: ['He’s across the road now. He waved.'] },
    bedside: { coach: ['The pro said “nice tempo” to me. I checked behind me.'], clinic: ['I paid extra to be insulted. Worth it.'], compete: ['The assistant is lovely. My slice is also still here.'] }
  };

  function create(s, api, core) {
    const { book, today, active, story, open, canOpen } = core;
    const f = book.field ||= {};
    f.marks ||= {}; f.divots ||= {}; f.turn ||= 150;
    const H = (a, b, c) => A.hash(a, b, c);
    const chose = (id, c) => { const st = active(id); return !!st && st.choice === c };
    // Most of these start working the moment they're decided, not the next morning.
    const live = (id, c) => { const st = story(id); return !!st && st.choice === c && s.day >= st.decided && s.day <= st.decided + (DEFS[id].follow || 3) };
    const bump = (k, n = 1) => { const d = today(); d[k] = (d[k] || 0) + n };
    const span = st => { const out = []; for (let d = st.decided; d <= st.decided + (DEFS[st.id].follow || 3); d++) if (book.days[d]) out.push(book.days[d]); return out };
    const total = (st, k) => span(st).reduce((t, d) => t + (d[k] || 0), 0);
    const spent = st => Object.values(st.charged || {}).reduce((t, v) => t + v, 0);
    const count = pts => Object.values(pts).reduce((t, l) => t + l.length, 0);
    const worst = pts => Object.entries(pts).sort((a, b) => b[1].length - a[1].length)[0];
    const holeAt = id => s.holes.find(h => h.id === +id);
    const apart = (a, b, days) => !story(b) || story(b).decided != null && s.day - story(b).decided > days;

    // ---------- 1. The 4:01 hot dog ----------
    // Called when a golfer reaches the grill window after nine. true: the window is open, false: it's shut, 'cold': bought from the shelf.
    function atTurn(g) {
      const m = s.minutes;
      if (Number.isFinite(g.teeTime) && m > g.teeTime) f.turn = f.turn * .9 + (m - g.teeTime) * .1;
      if (m <= TURN_CLOSE || !api.grillOpen()) return true;
      const st = story('hotdog');
      if (!st) {
        if (m <= TURN_CLOSE + 30 && canOpen('hotdog')) { open('hotdog', { minute: m, size: g.teeGroupSize || 4 }, { x: g.x, y: g.y }); return false }
        return true;
      }
      if (!st.choice) return false;
      const d = today(), first = d.lateGroup !== g.teeGroup; if (first) { d.lateGroup = g.teeGroup; bump('lateGroups') }
      d.lastLate = Math.max(d.lastLate || 0, m);
      if (st.choice === 'late') return true;
      if (st.choice === 'shelf') {
        d.shelf ??= COLD.stock;
        if (g.fieldNotes?.bought || H(g.id, s.day, 911) > .6) return false;
        if (d.shelf <= 0) { if (d.emptyGroup !== g.teeGroup) { d.emptyGroup = g.teeGroup; bump('empty') } return false }
        d.shelf--; bump('coldSold'); api.earn(COLD.price, 'grill'); return 'cold';
      }
      if (g.earlyMeal) bump('fedEarly'); else if (!g.fieldNotes?.bought) bump(g.warned ? 'warnedHungry' : 'surprised');
      return false;
    }
    // On a course whose ninth doesn't come back to the clubhouse, the turn bar is the turn.
    function turnBar(g) {
      if (g.hole !== 8 || s.holes.length <= 9 || g.eventId || !api.hasBar()) return;
      const open = atTurn(g); if (s.minutes <= TURN_CLOSE || g.fieldNotes?.bought) return;
      if (open === 'cold') api.fed(g); else if (open === true && story('hotdog') && H(g.id, s.day, 913) < .45 && api.sellMeal()) { api.fed(g); turned(g, true) }
    }
    function turned(g, ate) { if (ate && s.minutes > TURN_CLOSE && story('hotdog')?.choice === 'late') { bump('lateSales', api.grillPrice()); bump('lateMeals') } }
    function overtime() {
      const d = today(); if (story('hotdog')?.choice !== 'late' || !d.lastLate || d.overtime) return;
      const hours = Math.max(1, Math.ceil((d.lastLate - TURN_CLOSE) / 60)); d.overtime = hours * OVERTIME; api.spend(d.overtime);
    }

    // ---------- 2. First off after frost ----------
    const COLD_PLACES = ['countryside', 'mountain', 'links'];
    function frostMorning() {
      f.frost = null;
      if (!COLD_PLACES.includes(s.terrain || 'countryside') || !canOpen('frost') || api.eventToday() || H(s.day, 7, 921) > .5) return;
      f.frost = { day: s.day, until: 480 + 7 * (4 + Math.floor(H(s.day, 9, 923) * 4)), slots: [], queue: [], res: { sent: 0, delay: 0, rebooked: 0, credits: 0, creditGolfers: 0, redeemed: 0, short: 0, shortGolfers: 0, full: 0, kept: 0, lost: 0 } };
    }
    const frost = () => f.frost?.day === s.day ? f.frost : null;
    const icy = () => !!frost() && s.minutes < f.frost.until;
    // Returns a plan for this tee time, or null when frost has nothing to say about it.
    function frostBooking(slot, count, space) {
      const q = frost(); if (!q) return null;
      if (s.minutes < q.until) { if (count) q.slots.push({ slot, count }); return { count: 0 } }
      const st = story('frost');
      if (!st) {
        if (!count) return { count: 0 };
        if (q.slots.length < 2 || !canOpen('frost')) { q.queue = q.slots; q.slots = []; q.mode = 'order' }
        else {
          const golfers = q.slots.reduce((t, x) => t + x.count, 0); q.next = { slot, count };
          open('frost', { first: q.slots[0].slot, onTime: slot, closed: q.until - 480, groups: q.slots.length, golfers, light: Math.round((1080 - s.minutes) / 60), fee: s.fee, member: s.charter.mode === 'private', back: s.holes.length >= 18 ? 10 : null }, api.firstTee());
          return { count: 0 };
        }
      }
      if (!q.mode) return null;
      // Nobody waits all day: after three hours a group goes home.
      const waits = q.queue.length; q.queue = q.queue.filter(x => slot - x.slot <= 180); q.res.gone = (q.res.gone || 0) + waits - q.queue.length;
      const send = (x, extra = {}) => { q.res.sent++; q.res.delay += Math.max(0, slot - x.slot); return { count: Math.min(x.count, space), frost: true, line: LINES.frost[q.mode === 'order' ? 'order' : q.mode]?.[0], ...extra } };
      if (q.mode === 'order') {
        // The next few bookings line up behind them. After that the sheet has room to catch up.
        if (count && q.queue.length && (q.behind = (q.behind || 0) + 1) <= 3) q.queue.push({ slot, count });
        const x = q.queue.shift(); return x ? send(x) : null;
      }
      q.turn = (q.turn || 0) + 1;
      if (q.next) { const x = q.next; q.next = null; q.res.kept++; return { count: Math.min(x.count, space) } }
      if (q.queue.length && (!count || q.turn % 2 === 0)) { const x = q.queue.shift(); if (x.short) { q.res.short++; q.res.shortGolfers += x.count } else q.res.full++; return send(x, x.short ? { stop: 4, half: true } : {}) }
      if (count) q.res.kept++;
      return null;
    }
    const frostQueue = () => !!frost()?.queue.length;
    // A delayed group going off the tenth: only when nobody is near the turn.
    function extraGroup(slot) {
      const q = frost(); if (!q?.back?.length) return null;
      if (s.guests.some(g => g.hole >= 6 && g.hole <= 10)) { if (s.minutes > 660) { q.queue.push(...q.back.map(x => ({ slot: x.slot, count: x.count }))); q.back = [] } return null }
      const x = q.back.shift(); q.res.short++; q.res.shortGolfers += x.count; q.res.sent++; q.res.delay += Math.max(0, slot - x.slot);
      return { count: x.count, first: 9, half: true, frost: true, line: LINES.frost.short[0] };
    }
    function frostDecided(st) {
      const q = frost(); if (!q) return;
      q.mode = st.choice; const seen = (x, k) => H(x.slot, s.day, k);
      if (st.choice === 'order') q.queue = [...q.slots, q.next].filter(Boolean);
      else for (const x of q.slots) {
        if (st.choice === 'protect') { if (seen(x, 931) < .55) { q.queue.push(x); q.res.rebooked++ } else { q.res.credits++; q.res.creditGolfers += x.count; (f.credits ||= []).push({ count: x.count, day: s.day + 1 + Math.floor(seen(x, 933) * 3) }) } }
        else if (seen(x, 935) < .6) { if (st.data.back) (q.back ||= []).push(x); else q.queue.push({ ...x, short: true }) }
        else { q.queue.push(x); q.res.declined = (q.res.declined || 0) + 1 }
      }
      if (st.choice === 'order') q.next = null;
      q.slots = []; st.data.res = q.res;
    }
    // A golfer is leaving. Follows how far the frost groups got.
    function left(g) {
      const st = story('frost');
      if (g.frost && st?.data.res) { const r = st.data.res, holes = g.hole + 1; if (!r.last || (g.teeTime || 0) >= r.last.tee) r.last = { tee: g.teeTime || 0, hole: s.holes[g.hole]?.id || holes }; (r.legs ||= []).push(g.legs || 0) }
    }
    function creditBooking(count) {
      const c = f.credits?.[0]; if (!c || c.day !== s.day) { if (c && c.day < s.day) f.credits.shift(); return null }
      if (count && s.charter.mode !== 'private') return null;
      f.credits.shift(); const st = story('frost'); if (st?.data.res) { st.data.res.redeemed++; st.data.res.redeemedGolfers = (st.data.res.redeemedGolfers || 0) + c.count }
      return { count: c.count, free: true };
    }

    // ---------- 3. Sold out. Plenty of room. ----------
    const peak = m => m >= PEAK[0] && m < PEAK[1];
    function refused(slot) { if (peak(slot) && s.charter.mode !== 'private') bump('refused', H(slot, s.day, 941) < .45 ? 1 : 0) }
    function peakBooking(slot, count, space) {
      if (!peak(slot) || s.charter.mode === 'private') return null;
      const d = today(); let n = count, plan = null; const missing = 4 - count, had = count > 0;
      if (had) {
        const seats = () => Math.max(0, Math.min(missing, space - count));
        if (chose('soldout', 'deposit')) {
          if (H(slot, s.day, 943) < .12) { bump('abandoned'); return { count: 0 } }
          for (let i = 0; i < seats(); i++) if (H(slot + i, s.day, 945) < .5) n++;
          if (4 - n > 0) { bump('kept', (4 - n) * DEPOSIT); api.earn((4 - n) * DEPOSIT, 'other') }
        } else if (chose('soldout', 'confirm')) {
          bump('released', missing); let got = 0; for (let i = 0; i < seats(); i++) if (H(slot + i, s.day, 947) < .65) got++;
          n += got; bump('reclaimed', got); if (got && H(slot, s.day, 949) < .15) bump('split');
        } else if (chose('soldout', 'standby')) {
          let got = 0; for (let i = 0; i < seats(); i++) if (H(slot + i, s.day, 951) < .7) got++;
          n += got; bump('standby', got); const late = got > 0 && H(slot, s.day, 953) < .3; if (late) bump('lateStarts'); if (got) plan = { late: late ? 4 : 0, standby: got, line: LINES.soldout.standby[0] };
        }
        bump('peakBooked', 4); bump('peakShowed', n); bump('peakGroups'); d.peakLow = Math.min(d.peakLow ?? 4, n);
      }
      return n !== count || plan ? { count: n, ...plan } : null;
    }
    function checkSoldout() {
      if (!canOpen('soldout') || s.charter.mode === 'private' || !apart('soldout', 'phantom', 14)) return;
      const past = [1, 2, 3].map(k => book.days[s.day - k]).filter(d => d?.peakGroups >= 3), short = past.filter(d => d.peakBooked - d.peakShowed >= 6);
      if (short.length < 2 || !past.some(d => d.refused)) return;
      const sum = k => past.reduce((t, d) => t + (d[k] || 0), 0);
      open('soldout', { low: Math.min(3, Math.min(...past.map(d => d.peakLow ?? 4))), waiting: Math.max(1, Math.round(sum('refused') / past.length)), booked: sum('peakBooked'), showed: sum('peakShowed'), groups: sum('peakGroups'), days: past.length }, api.firstTee());
    }

    // ---------- 4. One golfer, three buckets ----------
    // Walk-up range customers only turn up once this story has: they take bays from the right-hand end.
    const walkups = () => active('buckets') || (story('buckets')?.choice && s.day === story('buckets').decided) ? (f.walk ||= { bays: [], line: [] }) : null;
    const walkCap = () => live('buckets', 'reserve') ? 2 : live('buckets', 'limit') ? 4 : 3;
    function rangeTick() {
      const w = walkups(); if (!w || !api.drivingRange()) { if (f.walk) delete f.walk; return }
      const m = s.minutes, used = api.usedBays();
      if (m >= 540 && m < 1020 && m % (m < 720 ? 8 : 21) === 0 && H(m, s.day, 961) < .6 && w.line.length < 6) w.line.push({ since: m, want: 1 + Math.floor(H(m, s.day, 963) * 3), v: Math.floor(H(m, s.day, 965) * 9) });
      for (const b of [...w.bays]) if (m >= b.until || m >= 1050) {
        b.want--;
        if (m >= 1050 || b.want <= 0) w.bays.splice(w.bays.indexOf(b), 1);
        else if (live('buckets', 'limit') && w.line.length) { w.bays.splice(w.bays.indexOf(b), 1); w.line.push({ since: m, want: b.want, v: b.v, again: (b.again || 0) + 1 }); today().rejoins = Math.max(today().rejoins || 0, (b.again || 0) + 1) }
        else { b.until = m + BUCKET_MIN; bump('buckets'); api.earn(BUCKET, 'amenities') }
      }
      // Range customers stand next to each other so the tee groups keep whole bays on the left.
      while (w.line.length && w.bays.length < walkCap()) {
        const taken = new Set(w.bays.map(b => b.bay)); let bay = 3; while (taken.has(bay)) bay--;
        if (bay < 4 - walkCap() || used.has(bay)) break;
        const x = w.line.shift(); w.bays.push({ bay, until: m + BUCKET_MIN, want: x.want, v: x.v, again: x.again });
        bump('buckets'); bump('walkWait', m - x.since); bump('walkServed'); api.earn(BUCKET, 'amenities');
      }
      if (live('buckets', 'reserve') && w.line.length) bump('idle', Math.max(0, 2 - [...used].filter(b => b < 2).length));
      if (m >= 1050) w.line = [];
    }
    const walkBays = () => { const w = walkups(); return w?.bays.length ? 4 - Math.min(...w.bays.map(b => b.bay)) : 0 };
    // A group can't get a bay. Opens the story, or tells the engine they gave up on warming up.
    function rangeFull(group, taken) {
      const m = s.minutes, g = group[0];
      if (taken >= 4 && canOpen('buckets') && apart('buckets', 'range', 10)) { const r = api.drivingRange(); open('buckets', { mins: Math.max(0, Math.round((g.teeTime || m) - m)), waiting: group.length }, { x: r.x, y: r.y }); return false }
      if (walkups() && m >= (g.teeTime || m) + 2) { bump('cold', group.length); return true }
      return false;
    }
    function rangeServed(group, bays) { if (!walkups()) return; const n = Math.min(group.length, bays); bump('warmed', n); bump('cold', group.length - n); if (s.minutes > (group[0].teeTime || 0)) bump('rangeLate') }

    // ---------- 5. The pitch-mark prosecution ----------
    // Marks and divots are kept as points so the course can show them.
    function push(pts, id, p) { const l = pts[id] ||= []; l.push([r1(p.x * 10) / 10, r1(p.y * 10) / 10]); if (l.length > KEEP) l.shift() }
    function landed(g, hole, p, land, clubId) {
      if (land !== 'green' || clubId === 'putter' || H(g.id + g.swings, s.day + g.hole, 971) > .05) return;
      if (live('pitch', 'watch') && H(g.id + g.swings, s.day, 973) < .4) { bump('spoken'); return }
      if (g.tool) { bump('fixed'); if (H(g.id, g.hole, 975) < .4 && f.marks[hole.id]?.length) { f.marks[hole.id].pop(); bump('fixed') } return }
      push(f.marks, hole.id, p);
    }
    function checkMarks() {
      if (!canOpen('pitch')) return; const w = worst(f.marks); if (!w || w[1].length < MARKS_AT) return;
      const h = holeAt(w[0]); if (!h) return;
      open('pitch', { hole: h.id, marks: w[1].length, total: count(f.marks), marshal: api.marshal().hired, waits: r1(core.waits(h.id)) }, { x: h.pin.x, y: h.pin.y });
    }

    // ---------- 6. The empty sand bottle ----------
    function struck(g, hole, lie, clubId) {
      if (lie !== 'fairway' || clubId === 'putter' || H(g.id + g.swings * 3, s.day + g.hole, 981) > .075) return;
      if (g.sand > 0) {
        // Golfers with sand fill their own, and most top up somebody else's on the way past.
        const l = f.divots[hole.id]; g.sand--; bump('filled'); if (l?.length && H(g.id, g.hole, 985) < .8) { l.shift(); bump('filled') } if (l?.length && H(g.id, g.hole, 987) < .5) { l.shift(); bump('filled') }
        return;
      }
      push(f.divots, hole.id, g.ball);
    }
    const stationHole = () => story('sand')?.choice === 'station' ? holeAt(story('sand').data.station) : null;
    function holeStarted(g) {
      const h = stationHole(); if (!h || s.holes[g.hole]?.id !== h.id || !g.rentedCart || g.filledAt === h.id || H(g.id, s.day, 983) > .75) return;
      g.sand = SAND; g.filledAt = h.id; bump('refills');
    }
    function checkDivots() {
      if (!canOpen('sand') || s.terrain === 'links' || !api.cartsOut()) return; const w = worst(f.divots); if (!w || w[1].length < DIVOTS_AT) return;
      const h = holeAt(w[0]), mid = s.holes[Math.min(s.holes.length, 18) >> 1], y = book.days[s.day - 1]; if (!h || !y?.carts) return;
      open('sand', { divots: count(f.divots), worst: w[1].length, hole: h.id, carts: y.carts, station: mid.id, before: snap(f.divots) }, { x: h.tee.x, y: h.tee.y });
    }
    const snap = pts => Object.fromEntries(Object.entries(pts).map(([k, l]) => [k, l.length]));

    // ---------- 7, 8 and 9 ----------
    function checkBar() {
      if (!canOpen('tip')) return; const y = book.days[s.day - 1], z = book.days[s.day - 2]; if (!(y?.bar > 0) || !(z?.bar > 0)) return;
      const p = api.place('bar'), tabs = Math.max(4, Math.round(y.bar / 9)); open('tip', { asked: Math.max(1, Math.round(tabs * .22)), tabs, taken: Math.round((y.bar + z.bar) / 2) }, p);
    }
    const barFactor = () => chose('tip', 'choose') ? .97 : chose('tip', 'raise') ? 1.06 : 1;
    function checkBoard() {
      if (!canOpen('board') || s.charter.mode !== 'private' || !(s.charter.members >= 15)) return;
      open('board', { votes: Math.max(3, Math.round(s.charter.members * .14)), members: s.charter.members }, A.HOUSE);
    }
    function checkBedside() {
      const o = api.lessons(); if (!o?.owned || !o.trading || !canOpen('bedside') || !apart('bedside', 'affair', 14)) return;
      const past = [1, 2, 3].map(k => book.days[s.day - k]).filter(d => d?.lessons != null); if (past.length < 2 || avg(past.map(d => d.lessons)) < 2) return;
      const r = api.drivingRange(); open('bedside', { base: Math.round(avg(past.map(d => d.lessons))), exact: r1(avg(past.map(d => d.lessons))), price: o.price }, r ? { x: r.x, y: r.y } : api.firstTee());
    }
    const lessonHold = () => chose('bedside', 'compete') ? 2 : 0;
    function extraLessons() {
      const o = api.lessons(); if (!o?.trading) return;
      if (chose('bedside', 'clinic')) { const n = Math.floor(H(s.day, 3, 991) * 5); bump('clinic', n); if (n) api.earn(Math.round(n * o.price * 1.25), 'lessons') }
      if (chose('bedside', 'compete')) { const n = 1 + Math.floor(H(s.day, 5, 993) * 2.4); bump('compete', n); api.earn(n * o.price * 2, 'lessons') }
    }

    // ---------- Shared hooks ----------
    function checkIn(g) {
      if (g.rentedCart) {
        bump('carts');
        if (live('sand', 'check')) { g.sand = SAND; bump('stocked'); const m = s.minutes; if (m >= 540 && m < 720 && f.lastCart === m) { g.cartWait = 3; const d = today(); if (d.cartGroup !== g.teeGroup) { d.cartGroup = g.teeGroup; bump('cartWaits') } } f.lastCart = m }
      }
      if (live('pitch', 'tools') && H(g.id, s.day, 995) < .62) { g.tool = true; bump('tools') }
      if (story('hotdog')?.choice === 'warn' && s.holes.length > 9 && Number.isFinite(g.teeTime) && g.teeTime + f.turn > TURN_CLOSE - 5) {
        g.warned = true; bump('warned');
        if (H(g.id, s.day, 997) < .5 && api.sellMeal()) { g.earlyMeal = true; bump('early') }
      }
    }
    function tick() {
      const m = s.minutes; rangeTick();
      if (m === 1074) overtime();
      if (m === 720) extraLessons();
      if (m >= 660 && m % 45 === 0) { checkMarks(); checkDivots() }
      if (m === 600 || m === 780 || m === 930) for (const id of Object.keys(DEFS)) if (id !== 'frost' && active(id)) core.speak(id, LINES[id]);
    }
    function booking(slot, count, space) { return frostBooking(slot, count, space) || peakBooking(slot, count, space) || creditBooking(count) }
    function startDay() {
      f.walk = null; frostMorning();
      // Overnight the grounds crew and the weather take care of some of it.
      for (const [pts, keep] of [[f.marks, .8], [f.divots, .8]]) for (const k of Object.keys(pts)) { if (!holeAt(k)) { delete pts[k]; continue } pts[k] = pts[k].filter((_, i) => H(i, s.day + +k, 999) < keep) }
      checkSoldout(); checkBar(); checkBedside(); checkBoard();
    }
    function closeDay() {
      const d = today(); d.bar = api.barTaken(); d.marks = count(f.marks); d.divots = count(f.divots);
      if (chose('sand', 'crew')) { const top = Object.entries(f.divots).sort((a, b) => b[1].length - a[1].length).slice(0, 3); let n = 0; for (const [k, l] of top) { const keep = Math.floor(l.length * .25); n += l.length - keep; f.divots[k] = l.slice(0, keep) } bump('repaired', n) }
      if (f.frost && f.frost.day === s.day) { f.frost.res.lost = (f.frost.res.gone || 0) + f.frost.queue.length + (f.frost.back?.length || 0); f.frost.queue = [] }
    }
    function decided(st) {
      if (st.id === 'frost') frostDecided(st);
      if (st.id === 'pitch') { st.data.before = count(f.marks); st.data.holeBefore = f.marks[st.data.hole]?.length || 0; if (st.choice === 'crew') f.marks = {} }
      if (st.id === 'buckets') f.walk = null;
    }

    // Beside the tee, on whichever side has nothing standing on it or right in front of it.
    let spot = null;
    function boxSpot(h) {
      const key = h.id + ':' + h.tee.x + ',' + h.tee.y + ':' + Object.keys(s.props).length; if (spot?.key === key) return spot.at;
      const clear = p => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const k = Math.floor(p.x + a) + ',' + Math.floor(p.y + b); if (s.props[k] !== undefined ? s.props[k] : A.baseProps?.[k]) return false } return !['water', 'outside', 'green'].includes(A.material(s, p.x, p.y)) };
      const at = [[-1.1, .9], [1.1, .9], [.9, -1.1], [-1.4, -1.2], [1.9, 1.4], [-2, .4], [.4, 2], [2.2, -.6]].map(([x, y]) => ({ x: h.tee.x + x, y: h.tee.y + y })); spot = { key, at: at.find(clear) || at[0] }; return spot.at;
    }
    // People and things standing around because of a story, for the course view.
    function extras() {
      const out = [], q = frost(), t = api.firstTee();
      if (q && !q.mode && (icy() || book.pending === 'frost')) { let i = 0; for (const x of q.slots) for (let k = 0; k < x.count && i < 12; k++, i++) out.push({ x: t.x - 1.1 - (i % 4) * .55, y: t.y + 1.2 + Math.floor(i / 4) * .6, variant: (x.slot + k) % 9, heading: -.6 }) }
      const w = f.walk, r = w && api.drivingRange();
      if (r) { for (const b of w.bays) out.push({ x: r.x - 1.55 + b.bay * .78, y: r.y + .95, variant: b.v, swing: true, bay: b.bay }); w.line.slice(0, 4).forEach((x, i) => out.push({ x: r.x + 1.9 + i * .45, y: r.y + 1.6 + i * .1, variant: x.v, heading: Math.PI })) }
      const b = story('board'), at = A.HOUSE;
      if (b && (b.state === 'pending' || b.choice === 'forum' && s.day <= b.decided || b.choice === 'ban' && active('board'))) { const far = b.choice === 'ban' ? 3.2 : 0; out.push({ x: at.x + 1.6 + far, y: at.y + 3.4 + far, variant: 5, heading: .6, sign: 'VOTE' }) }
      const h = stationHole(); if (h) out.push({ ...boxSpot(h), box: true });
      return out;
    }

    // For the preview link that opens a story early: this club's own numbers where it has them, in place of the samples.
    function actual(id) {
      if (id === 'frost') {
        const m = s.minutes, slots = [35, 28, 14, 7].map((k, i) => ({ slot: m - k, count: 4 - i % 2 })), golfers = slots.reduce((t, x) => t + x.count, 0);
        f.frost = { day: s.day, until: m, slots, queue: [], next: { slot: m, count: 4 }, res: { sent: 0, delay: 0, rebooked: 0, credits: 0, creditGolfers: 0, redeemed: 0, short: 0, shortGolfers: 0, full: 0, kept: 0, lost: 0 } };
        return { first: m - 35, onTime: m, closed: 35, groups: 4, golfers, light: Math.round((1080 - m) / 60), fee: s.fee, member: s.charter.mode === 'private', back: s.holes.length >= 18 ? 10 : null };
      }
      const y = book.days[s.day - 1] || {}, bar = y.bar || api.barTaken(), o = api.lessons(), m = worst(f.marks), v = worst(f.divots);
      if (id === 'tip' && bar) { const tabs = Math.max(4, Math.round(bar / 9)); return { tabs, asked: Math.max(1, Math.round(tabs * .22)), taken: bar } }
      if (id === 'board') return { members: s.charter.members || 40, votes: Math.max(3, Math.round((s.charter.members || 40) * .14)) };
      if (id === 'pitch') return { marshal: api.marshal().hired, ...(m?.[1].length ? { hole: +m[0], marks: m[1].length, total: count(f.marks) } : {}) };
      if (id === 'sand') { const mid = s.holes[Math.min(s.holes.length, 18) >> 1]; return { station: mid.id, before: snap(f.divots), ...(v?.[1].length ? { divots: count(f.divots), worst: v[1].length, hole: +v[0] } : {}) } }
      if (id === 'bedside' && y.lessons) return { base: y.lessons, exact: y.lessons, price: o.price };
      return {};
    }
    // ---------- Follow-ups ----------
    // Returns the lines, or null when there hasn't been anything to measure yet.
    function report(st) {
      const c = st.choice, d = st.data, T = k => total(st, k), $ = api.money, L = [];
      if (st.id === 'hotdog') {
        const groups = T('lateGroups');
        if (!groups) L.push('No group reached the turn after four in three days. ' + (c === 'shelf' ? 'The sandwiches went home with the staff.' : 'The policy has a perfect record.'));
        if (c === 'late') { const paid = T('overtime'), sold = T('lateSales'); if (groups) L.push(plural(groups, 'late group') + ', ' + plural(T('lateMeals'), 'meal') + ', ' + $(sold) + ' in sales and ' + $(paid) + ' in overtime.', sold > paid ? 'It paid for itself. The attendant would like that mentioned at the next staff meeting.' : T('lateMeals') === 1 ? 'That’s ' + $(paid) + ' to sell one meal. It was, by all accounts, a very good one.' : 'It cost more than it made, though nobody has photographed the shutters since.') }
        if (c === 'shelf') { const sold = T('coldSold'); L.push('Sold ' + sold + ' of ' + COLD.stock * 3 + ' cold items for ' + $(sold * COLD.price) + '. The stock cost ' + $(spent(st)) + '.'); if (T('empty')) L.push(plural(T('empty'), 'group') + ' found the shelf empty.'); if (sold) L.push('One review reads, “A procedural victory. A very cold procedural victory.”') }
        if (c === 'warn') { L.push(T('warned') ? plural(T('warned'), 'golfer') + ' got the warning at check-in and ' + T('early') + ' ate before teeing off.' : 'Nobody was due at the turn after four, so there was nobody to warn.'); const miss = T('warnedHungry') + T('surprised'); if (groups) L.push(miss ? plural(miss, 'golfer') + ' still reached a closed window hungry' + (T('surprised') ? ', ' + T('surprised') + ' of them caught out by a slow round.' : '.') : 'Every late golfer had already eaten. The notice did its job.') }
      }
      if (st.id === 'frost') {
        const r = d.res || {}, delay = r.sent ? Math.round(r.delay / r.sent) : 0, legs = r.legs || [];
        if (c === 'order') { L.push(plural(r.sent || 0, 'group') + ' went out in booking order, ' + delay + ' minutes late on average.'); L.push(r.lost ? plural(r.lost, 'group') + ' gave up waiting and went home.' + (r.last ? ' The last one out finished on hole ' + r.last.hole + '.' : '') : r.last ? 'The last delayed group got as far as hole ' + r.last.hole + '.' + (r.last.hole >= Math.min(18, s.holes.length) ? ' Everybody got around, and the starter is taking the credit.' : '') : 'Everybody got a game.') }
        if (c === 'protect') { L.push(plural(r.kept || 0, 'later group') + ' kept their tee time.', !r.credits ? 'Every delayed group took a later opening.' : !r.rebooked ? 'Every delayed group took a free round instead.' : plural(r.rebooked, 'delayed group') + ' took a later opening and ' + r.credits + ' took a free round.'); if (r.credits) L.push(r.redeemed ? r.redeemed + ' of those free rounds ' + (r.redeemed === 1 ? 'has' : 'have') + ' been played so far.' : 'None of the free rounds have been played yet.'); L.push('One of the early golfers left a review: “Prompt play. Particularly for the people who arrived an hour after us.”') }
        if (c === 'short') { L.push(r.short ? plural(r.short, 'group') + ', ' + plural(r.shortGolfers, 'golfer') + ' in all, took the shorter round.' + (d.member ? '' : ' That’s ' + $(Math.round(r.shortGolfers * d.fee / 2)) + ' in discounts.') : (r.declined || 0) >= d.groups ? 'Nobody wanted the shorter round. The starter fitted them in as openings came up.' : 'Some said yes to the shorter round, but no opening came up in time.'); if (r.declined) L.push(plural(r.declined, 'group') + ' held out for a full round.'); if (d.back && r.short) { const w = core.waits(s.holes[9]?.id, [st.decided]); L.push(w >= 5 ? 'Groups coming off the ninth waited about ' + Math.round(w) + ' minutes behind them.' : 'Nobody making the turn had to wait for them.') } }
      }
      if (st.id === 'frost' && c !== 'order' && d.res?.lost) L.push(plural(d.res.lost, 'group') + ' gave up waiting and went home.');
      if (st.id === 'soldout') {
        const groups = T('peakGroups'); if (groups < 3) return null;
        const before = r1((d.booked - d.showed) / Math.max(1, d.groups || d.booked / 4)), after = r1((T('peakBooked') - T('peakShowed')) / groups);
        L.push('Empty places in a morning group: ' + before + ' before, ' + after + ' since.');
        if (c === 'deposit') L.push(plural(T('abandoned'), 'booking') + ' fell through at the deposit screen. The club kept ' + $(T('kept')) + ' from no-shows, counted apart from green fees.', after < before - .3 ? 'More people are turning up, which was the idea.' : 'Attendance hasn’t moved much. Mostly the club is collecting ten-dollar apologies.');
        if (c === 'confirm') L.push(plural(T('released'), 'place') + ' released the evening before, ' + T('reclaimed') + ' taken by waiting golfers.', T('split') ? plural(T('split'), 'captain') + ' turned up with more friends than they’d confirmed and had to split the group.' : 'No captain turned up with surprise friends.', 'The calls cost ' + $(spent(st)) + '.');
        if (c === 'standby') L.push(plural(T('standby'), 'standby golfer') + ' got a game.', T('lateStarts') ? plural(T('lateStarts'), 'group') + ' left a few minutes late while the starter looked for somebody’s brother-in-law.' : 'No group left late.', 'The starter’s extra hours cost ' + $(spent(st)) + '.');
      }
      if (st.id === 'buckets') {
        const wait = T('walkServed') ? Math.round(T('walkWait') / T('walkServed')) : 0;
        L.push(plural(T('warmed'), 'golfer') + ' with a tee time got a warm-up' + (T('cold') ? ' and ' + T('cold') + ' went to the tee cold.' : ' and nobody had to skip it.'), 'Range customers bought ' + T('buckets') + ' buckets (' + $(T('buckets') * BUCKET) + ') and waited about ' + plural(wait, 'minute') + ' for a bay.');
        if (c === 'reserve') L.push(T('idle') ? 'The reserved bays stood empty for ' + T('idle') + ' bay-minutes while customers waited beside them.' : 'The reserved bays never sat empty with a customer waiting.');
        if (c === 'limit') L.push(Math.max(0, ...span(st).map(x => x.rejoins || 0)) >= 2 ? 'One regular went back to the line ' + Math.max(...span(st).map(x => x.rejoins || 0)) + ' times. “Great practice,” he said. “Mostly walking.”' : 'The line kept moving. The tripod hasn’t been back.');
        if (c === 'open') L.push(T('rangeLate') ? plural(T('rangeLate'), 'group') + ' started warming up after their tee time.' : 'No group was late to the tee because of the range.');
      }
      if (st.id === 'pitch') {
        const now = count(f.marks), here = f.marks[d.hole]?.length || 0;
        if (c === 'watch') { const w = core.waits(d.hole, [1, 2, 3].map(k => st.decided + k)); L.push('The marshal spoke to ' + plural(T('spoken'), 'golfer') + ' he saw leave a mark, and they fixed it.', 'Marks across the course: ' + d.before + ' before, ' + now + ' now.'); if (d.marshal) L.push(w > (d.waits || 0) + 1 ? 'Waits on hole ' + d.hole + ' crept up from ' + r1(d.waits || 0) + ' to ' + r1(w) + ' minutes while he was looking at the ground.' : 'Pace held up while he was at it.') }
        if (c === 'tools') L.push(plural(T('tools'), 'golfer') + ' took a tool and repaired ' + plural(T('fixed'), 'mark') + '.', 'The ' + ordinal(d.hole) + ' green went from ' + d.holeBefore + ' marks to ' + here + '.', now > d.before * .8 ? 'The superintendent says the tools work. It’s the pockets they live in that worry her.' : 'The superintendent called it “encouraging,” which for her is a parade.');
        if (c === 'crew') L.push('The crew repaired all ' + d.before + ' marks the same day for ' + $(GREENS) + '.', 'Three days later there are ' + now + '.', now > d.before * .6 ? 'The greens were perfect for about an afternoon.' : 'They’re holding up so far.');
      }
      if (st.id === 'sand') {
        const now = snap(f.divots), sum = (o, test) => Object.entries(o || {}).reduce((t, [k, n]) => t + (test(+k) ? n : 0), 0), all = () => true;
        if (c === 'station') L.push(plural(T('refills'), 'cart') + ' stopped to refill and filled ' + plural(T('filled'), 'divot') + '.', 'From hole ' + d.station + ' on: ' + sum(d.before, k => k >= d.station) + ' divots before, ' + sum(now, k => k >= d.station) + ' now. On the holes before it: ' + sum(d.before, k => k < d.station) + ' before, ' + sum(now, k => k < d.station) + ' now.');
        if (c === 'check') L.push(plural(T('stocked'), 'cart') + ' went out with a full bottle and golfers filled ' + plural(T('filled'), 'divot') + '.', 'Open divots: ' + sum(d.before, all) + ' before, ' + sum(now, all) + ' now.', T('cartWaits') ? plural(T('cartWaits'), 'group') + ' waited for their carts in the morning rush.' : 'Nobody had to wait for a cart.');
        if (c === 'crew') L.push('The crew repaired ' + plural(T('repaired'), 'divot') + ' over three days for ' + $(spent(st)) + '.', 'Open divots: ' + sum(d.before, all) + ' before, ' + sum(now, all) + ' now.', 'The cart attendant checked the ' + plural(T('carts'), 'cart') + ' that came back. Every bottle was still empty.');
      }
      if (st.id === 'tip') {
        const bars = [1, 2, 3].map(k => book.days[st.decided + k]?.bar).filter(v => v > 0), after = Math.round(avg(bars)), tabs = Math.max(1, Math.round(after / 9));
        L.push('Bar takings: ' + $(d.taken) + ' a day before, ' + $(after) + ' since.');
        if (c === 'pool') L.push('Complaints about being asked twice dropped from about ' + d.asked + ' a day to ' + Math.round(tabs * .03) + '.', DOM + ' is taking it personally. ' + BARBACK + ' says it’s the first week the ice and the money came out even.');
        if (c === 'choose') { const p = Math.round(58 + H(st.decided, 4, 995) * 20); L.push(p + '% of guests chose ' + DOM + ' and ' + (100 - p) + '% chose the pool.', BARBACK + ' has asked whether he can have a screen too. Nobody’s been asked twice.') }
        if (c === 'raise') { const gain = (after - d.taken) * 3; L.push('The raise cost ' + $(spent(st)) + ' over three days. The bar took in ' + $(Math.abs(gain)) + (gain >= 0 ? ' more' : ' less') + ' than usual.', gain > spent(st) ? 'Happier staff and a better margin. ' + DOM + ' framed his pay slip.' : 'The staff are happier and the margin is thinner. Both things are true.') }
      }
      if (st.id === 'board') {
        const roll = H(st.decided, 6, 1001), m = s.charter.members || d.members;
        if (c === 'forum') { const n = Math.round(m * (.28 + roll * .25)); L.push(plural(n, 'member') + ' came to the forum. The room and staff cost ' + $(FORUM) + '.', 'The favorite idea was ' + ['a ten-day window for everybody', 'keeping the window and adding a waitlist', 'an open booking day once a month'][Math.floor(roll * 3)] + ', with ' + Math.round(n * (.45 + roll * .2)) + ' hands up.', 'All four parking spaces are back. The election goes ahead as usual.') }
        if (c === 'notice') { const n = Math.round(m * (.2 + roll * .35)); L.push('The four parking spaces came back the same day.', plural(n, 'member') + ' stopped to read the noticeboard.', n > m * .36 ? 'A rival candidate has appeared, running entirely on bunker sand. He’s for it.' : 'Nobody else has come forward, and ' + CHET + ' has started decorating.') }
        if (c === 'ban') { const yes = Math.round(m * (.42 + roll * .25)); L.push('All four spaces were clear within the hour.', yes + ' of ' + m + ' members told the front desk they like the quiet. The rest think the board is protecting itself.', CHET + ' has reopened one folding chair past the property line.') }
      }
      if (st.id === 'bedside') {
        const days = [1, 2, 3].map(k => book.days[st.decided + k]?.lessons).filter(v => v != null), now = r1(avg(days)), roll = H(st.decided, 8, 1003);
        L.push('Regular lessons: ' + (d.exact ?? d.base) + ' a day before, ' + now + ' since.');
        if (c === 'coach') L.push(roll < .7 ? 'He apologized in person. ' + HARRIET + ' has booked again and says her hips are fine, thank you.' : 'He apologized by text, with a thumbs-up. ' + HARRIET + ' won’t be booking again.', H(st.decided, 9, 1005) < .3 ? 'One more complaint came in, about the word “adequate.”' : 'There haven’t been any more complaints.');
        if (c === 'clinic') L.push(plural(T('clinic'), 'golfer') + ' signed up to be told the truth, at a premium.', T('clinic') > 5 ? 'The clinic is full and there’s a waiting list. ' + HARRIET + ' isn’t on it.' : 'It turns out most people already know.', HARRIET + ' accepted the club’s apology and is taking lessons elsewhere for now.');
        if (c === 'compete') L.push(plural(T('compete'), 'competitive session') + ' booked. The assistant cost ' + $(spent(st)) + '.', now < (d.exact ?? d.base) ? 'The assistant has a backlog and a very patient manner.' : 'The assistant is keeping up with demand.', HARRIET + ' says the replacement lesson was “kind, thorough and forty minutes about grip.”');
      }
      return L;
    }
    return { actual, frostQueue, atTurn, turnBar, turned, booking, extraGroup, refused, left, rangeFull, rangeServed, walkBays, landed, struck, holeStarted, barFactor, lessonHold, checkIn, tick, startDay, closeDay, decided, extras, report, icy, marks: () => f.marks, divots: () => f.divots, watching: () => live('pitch', 'watch') };
  }
  window.FairStories = Object.freeze({ DEFS, SAMPLE, LINES, create });
})();
