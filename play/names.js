(window.FairBuild||={})['names.js']='sig9003';
/* Club name ideas for the Random button. Mixes hand-written puns with names built from parts
   that suit the landscape. Famous real clubs are filtered out so we never suggest one. */
(() => {
  'use strict';
  const PUNS = ['Bogey Pines', 'The Divot Ranch', 'Shady Acres', 'Pine Hollow', 'Fore Seasons', 'The Mulligan Club', 'Fairway to Heaven', 'The Sand Trap',
    'Tee Time Terrace', 'The Back Nine Barn', 'Gimme Gardens', 'Shank-a-Lot Links', 'Par for the Course', 'The Slice Is Right', 'Chip Happens Country Club',
    'Hole in Fun', 'The Lost Ball Lodge', 'Putter Around Park', 'Whiff & Wiggle Golf Club', 'Sandy Wedge Hollow', 'The Fringe Benefit', 'Yips Meadow',
    'The Nineteenth Hole Club', 'Double Bogey Downs', 'Grip It & Sip It', 'Club Sandwich Golf Club', 'The Duffer Dunes', 'Hook Line & Sinker',
    'The Lip Out Lodge', 'Birdie Bath Golf Club', 'Eagle Eye Acres', 'The Snowman Club', 'Worm Burner Woods', 'Shanks a Million', 'The Rake & Rattle',
    'Ball Washer Bluffs', 'Wedge Issue Golf Club', 'Pin High Ranch', 'The Albatross Arms', 'Tin Cup Terrace', 'Out of Bounds Orchard', 'Fore Leaf Clover',
    'Tee-riffic Pines', 'The Sweet Spot', 'Dogleg Diner & Golf Club', 'The Bunker Mentality', 'Lucky Bounce Links', 'Breakfast Ball Golf Club',
    'The Gopher Hole', 'Sir Putts-a-Lot', 'The Ball Marker', 'Flagstick Flats', 'Second Shot Springs', 'The Practice Swing', 'Caddy Shack Acres'];
  const PARTS = {
    countryside: { a: ['Willow', 'Clover', 'Maple', 'Honey', 'Meadow', 'Harvest', 'Bramble', 'Oak', 'Barley', 'Apple', 'Foxglove', 'Hayfield', 'Thistle', 'Cricket', 'Bluebell', 'Old Mill', 'Red Barn', 'Hedgerow', 'Buttercup', 'Lantern'],
      b: ['Hollow', 'Meadows', 'Farm', 'Creek', 'Brook', 'Glen', 'Fields', 'Green', 'Orchard', 'Grove', 'Bend', 'Crossing', 'Dell', 'Hill', 'Pond'] },
    mountain: { a: ['Granite', 'Timber', 'Elk', 'Eagle', 'Summit', 'Aspen', 'Silver', 'Cloud', 'Bear', 'Juniper', 'Snowcap', 'Falcon', 'Cedar', 'Lone Pine', 'Thunder', 'High Pass', 'Moose', 'Copper', 'Frost', 'Wolf'],
      b: ['Ridge', 'Peak', 'Pass', 'Hollow', 'Lodge', 'Basin', 'Canyon', 'Falls', 'Crest', 'Bluff', 'Summit', 'Trail', 'Meadow', 'Gulch', 'Overlook'] },
    coast: { a: ['Seagull', 'Driftwood', 'Saltwater', 'Coral', 'Lighthouse', 'Tidewater', 'Sandpiper', 'Pelican', 'Harbor', 'Seashell', 'Breakwater', 'Sea Breeze', 'Starfish', 'Anchor', 'Blue Heron', 'Moonbeam', 'Kelp', 'Sunset', 'Marlin', 'Wave'],
      b: ['Bay', 'Point', 'Cove', 'Shores', 'Harbor', 'Bluffs', 'Landing', 'Beach', 'Inlet', 'Lagoon', 'Sound', 'Pier', 'Strand', 'Cliffs', 'Reef'] },
    desert: { a: ['Saguaro', 'Coyote', 'Sunstone', 'Mesa', 'Dust Devil', 'Roadrunner', 'Red Rock', 'Agave', 'Mirage', 'Sidewinder', 'Tumbleweed', 'Sandstone', 'Scorpion', 'Prickly Pear', 'Sun Dog', 'Painted', 'Turquoise', 'Gila', 'Yucca', 'Cactus Wren'],
      b: ['Springs', 'Wells', 'Mesa', 'Canyon', 'Oasis', 'Flats', 'Ranch', 'Butte', 'Wash', 'Arroyo', 'Gulch', 'Dunes', 'Rock', 'Trail', 'Hills'] },
    links: { a: ['Gorse', 'Heather', 'Curlew', 'Kestrel', 'Windy', 'Marram', 'Stoneywall', 'Puffin', 'Old Tom', 'Peat Fire', 'Gannet', 'Shamrock', 'Saltmarsh', 'Lark', 'Thrift', 'Selkie', 'Misty', 'Blackthorn', 'Corncrake', 'Skylark'],
      b: ['Links', 'Strand', 'Head', 'Machair', 'Dunes', 'Bay', 'Point', 'Knowe', 'Brae', 'Inch', 'Ness', 'Burn', 'Sands', 'Cross', 'Haven'] }
  };
  const ENDS = ['Golf Club', 'Country Club', 'Golf Links', 'Golf & Social', 'Golf Course', 'Club', 'Golf Society', 'Golf Resort', ''];
  const FAMOUS = /augusta|pebble beach|pine valley|cypress point|shinnecock|oakmont|merion|winged foot|baltusrol|whistling straits|bandon|sand hills|pinehurst|muirfield|st andrews|carnoustie|turnberry|ballybunion|royal |troon|sawgrass|torrey pines|kiawah|shadow creek|riviera|medinah|olympic club|bethpage|chambers bay|harbour town|east lake|valhalla|quail hollow|congressional|seminole|national golf links|los angeles country/i;
  const recent = [];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function build(terrain) {
    const p = PARTS[terrain] || PARTS[pick(Object.keys(PARTS))];
    const r = Math.random();
    if (r < .3) return pick(PUNS);
    if (r < .5) return 'The ' + pick(p.a) + ' ' + pick(['Club', 'Golf Club', 'Links', 'Society']);
    const a = pick(p.a), b = pick(p.b.filter(x => !a.includes(x)));
    return (a + ' ' + b + ' ' + pick(ENDS)).trim();
  }
  function random(terrain, current = '') {
    for (let i = 0; i < 40; i++) {
      const n = build(terrain);
      if (n === current || recent.includes(n) || FAMOUS.test(n) || n.length > 50) continue;
      recent.push(n); if (recent.length > 30) recent.shift();
      return n;
    }
    return pick(PUNS);
  }
  window.FairNames = Object.freeze({ random, PUNS });
})();
