# CymGolf project notes

CymGolf is Brent Bamberger's golf course building and club management game. Brent built the first versions with ChatGPT and moved development to Claude on December 19, 2026. Write anything meant for Brent in plain, conversational English with no em dashes.

## How we work

Brent tests and approves changes himself. When he says go, test the change in a headless browser (new game, reload, an older save, phone width), push straight to main, wait for the Cloudflare build to pass, then tell him it's live and what you checked. Don't push anything he hasn't asked for.

Cloudflare's preview builds for non-main branches fail, and Brent decided on December 19, 2026 that he doesn't need them. Don't spend time fixing them unless he asks.

## Hosting and deploys

The repo is brandishstudio/cymgolf on GitHub (public). Cloudflare Workers Builds deploys every push to main to the Worker named `cymgolf`. The name in `wrangler.jsonc` has to stay `cymgolf` or the build fails. The Worker (`worker.js`) serves static files from the repo root and answers `/api/chatter`, and `.assetsignore` keeps the config, the README and this file off the public site.

The site is live at cymgolf.com. A Cloudflare redirect rule sends www.cymgolf.com to cymgolf.com, so every player gets the same browser save. The domain is registered at GoDaddy and its DNS is managed in Cloudflare.

The README.txt describes the old zip upload workflow and is out of date.

## Site layout

`index.html` at the root is the marketing homepage (about 64 KB). Its images, animations and fonts live in `assets/home/`. The animated clips are lossless animated WebP (converted from the original GIFs with identical frames and timing), and each one starts only when it scrolls into view. The headline sits over the hero image (`section.hero.hero-overlay`), with a dark green gradient behind the text. Its old guest setup dialog is no longer used; Play free goes straight to the game.

`play/` is the game: plain JavaScript and CSS with no build step and nothing to install. Start with `engine.js` (simulation and saves), `ui.js` (dialogs and controls), `world.js` and `view.js` (terrain and rendering), `club.js` and `clubhouse.js` (club operations) and `regulars.js` (the recurring characters). The game saves to localStorage under `fairway-club.pine-hollow.v1`. Saves are tied to the browser and the exact domain.

## Analytics

Both pages load the GA4 Google tag directly with measurement ID `G-3N49TP8F8H` (property "CymGolf"). Tag Manager container GTM-P93JNSV3 exists somewhere, but it isn't in the Google account Brent uses for Tag Manager (brent@brandishstudio.com), so we don't use it.

## Decisions

Players choose public course or private club once nine holes are open, right after the nine-hole celebration (`charterPending()` needs 9+ holes and no pending celebration; the frame loop opens `charterDialog`). Until then `charter.mode` is null, which plays as public everywhere. The choose goal only shows from nine holes. This moved twice: at nine holes originally, at the start from December 19, back to nine holes on December 20, 2026.

Players name their club in the game, right after the landscape and before public or private. If the homepage's old setup dialog saved a name in this browser, it's prefilled. Saves still on the old default name, "Chime Country Club", get asked once.

Start a new club lives in the How to play (?) dialog. It asks for confirmation, then `G.startOver()` blocks autosave, deletes the game save and the old homepage setup, and reloads. The homepage's Play free buttons go straight to /play/, so the homepage setup dialog is no longer reachable (its code is still in index.html).

The clubhouse ATM (a nod to Chime) is an optional club business, `atm` in `club.js` outlets, unlocked at nine holes. It's drawn on the map only once installed. Withdrawals pay the ATM fee, and golfers who withdrew that day (`g.atmDay`) get a +0.10 boost to every other `trySale`. Snack huts don't use `trySale`, so they get no boost.

Painted bunkers, fairways, greens, water and rough get rounded outside corners and filled inside corners (`SMOOTH`, `paintedMaterial` and `filletMaterial` in `world.js`). Bunkers keep their tighter 0.38 radius; the others use about 0.47. The renderer re-samples painted cells and their neighbors (`this.near` in `view.js`), and painting refreshes a one-tile border around each edit.

Landscapes each have their own flora and fauna, defined once in `flora` in `world.js`: which natural props the build menu offers (`toolAllowed`), local names and hints (`toolName`, `toolHint`), ambient wildlife (`wildlifeAt`) and which wildlife incidents can happen (`incidentAllowed`, used by `disasters.js`). Generated scenery uses `generatedTree` and `generatedAccent`, plus special cases for desert palms near the oasis and links gorse and marram. Club facilities and novelty scenery are shared by every landscape. New plant sprites (hawthorn, cypress, palm, cactus, creosote, gorse, marram) are in `assets/sprites.js`; fox and jackrabbit are drawn in `view.js`.

Irish Links has tall dunes (`rawDune`, `buildDunes`, `duneHeight` in `world.js`): ridges about 16 tiles apart running parallel to the shore, carved away from the starter holes, paths and clubhouse. On the links, tees, greens and fairways can't go where `slopeAt` exceeds 1.7. Links saves from before dunes have no `s.dunes` flag and keep their original ground.

Holes can be doglegs. In the hole editor, "Make it a dogleg" adds a bend step between tee and flag. A bent hole stores `points` (tee, bend, pin), the same format the curvy starter holes use, plus `dogleg` ("left" or "right"). Yardage and par come from the full line. Rules: bend at least 100 yd from the tee, flag at least 60 yd past it, a turn between 20 and 110 degrees. Golfers (and the player's default aim) use `holeTarget` in `engine.js`: aim at the pin if the straight shot stays within 1.7 tiles of the hole's line, otherwise at the farthest clear point down the line.

Golfer reactions live in `play/chatter.js` (`FairChatter`, exposed as `G.chatter`). Each game minute `chatter.tick()` looks for moments per group: ocean views (dune or bluff top, or within 9 tiles of the shore, at most twice a round on the shore), animal crossings the game spawns near a group (`s.chatter.sightings`, drawn in `view.js`; the ambient animals run on the screen clock, so golfers don't react to those), gusts (one per hole per group, the putter first) and returning geese. `react()` decides who glances, gestures (`g.react`: watch, point, cap, wary) or speaks (`g.chatMoment`, shown through the normal speech bubble above regular remarks). Personas: regulars use `regularStyle`; ordinary golfers are chatty, dry or focused (hash of id, or `g.persona`). Mood comes from the last hole and last shot (`chatter.shot`, `chatter.holeDone`). Group memory in `s.chatter.groups`: no line for the same topic on the next hole, callbacks two or more holes later, no repeated lines. The only effect on play is a one-minute pause, at most once per golfer per hole, and never while another group waits behind. Lines are authored in `chatter.js`; when one is spoken the client also asks `/api/chatter` (in `worker.js`, Workers AI `@cf/meta/llama-3.2-3b-instruct`, only from cymgolf.com origins) and swaps in the model line if it arrives within 1.6 seconds and passes `filterLine`. Budget: 60 calls a session, one per 3.5 seconds, off after 3 failures. Locally the model is off unless `window.__chatterEndpoint` is set. `wrangler.jsonc` now has `main: worker.js`, an `AI` binding and `run_worker_first` for `/api/*`.

The designer starts in Move around mode (`editor.armed` false in `ui.js`). Left-drag pans, and a tap still opens the clubhouse, an amenity, a hole or a golfer, but `onMapPoint` stops before placing anything. Picking a terrain or scenery tile arms it; tapping the same tile again, the Move around button, Esc, the hand button or `resetBuild()` disarms it. Switching the Terrain/Scenery tabs doesn't arm a tool. Hover previews in `view.js` show only when armed.

Golfers eat at the clubhouse before the round: `FED_HOLES=8` in `feedback.js`. Hunger (`g.sinceSnack`, measured in tiles walked) stays at 0 until a golfer has finished eight holes, so food complaints, hut sales, the beverage cart and drone deliveries all start on hole 9. Courses under nine holes never get hungry golfers.

The 0 to 100 course rating (`course-score.js`, display only; the star `rating()` that drives demand is separate) opens at nine holes. Below nine the header reads "At 9 holes". `s.ratingSince` records the day the ninth hole opened (set in `checkGoals`). The shown total is the lower of the raw score and a ceiling of 50 + 4 per hole past nine + 2 per day since `ratingSince`, up to 100. The UI recalculates on course changes, new days and hole count changes.

Club operations charts live in `play/ops-charts.js` (`FairOpsCharts.render` and `.update`, called from `clubhouse.js`). Plain SVG: money in and out (last 7 entries of `s.finished`), golfers per day, club funds at close (`cash` on each `s.finished` entry, added December 19, 2026, so older days have none), today's takings by source (live) and lifetime net per owned business (live, diverging from zero). Colors are #3e7a3a for in/profit and #c2801a for out/loss, chosen to pass a colorblind check on the dialog background. Each mark has a `data-tip` tooltip, and each chart has a screen-reader summary.

Animal animation: `gaitAt` in `world.js` sets how each ground animal moves during its 20-second appearance (deer walk, graze, walk; rabbits and hares hop in bursts and sit; lizards dash and freeze; foxes trot). `wildlifeAt` and `chatter.sightingsAt` return `vx`, `vy`, `moving`, `dist` (tiles covered) and a stable `key`. `view.js` faces each animal by projecting its heading onto the screen (so rotation works), remembers the last facing per key, and mirrors the sprite. Leg cycles use `dist / STRIDE[animal]`, so feet don't slide; birds flap on a timer.

Club logos: `play/logo.js` (`FairLogo`) draws an original 64 × 64 pixel logo from `s.logo.seed`, the club name and the landscape, so only the seed is saved (`s.logo = {seed, kept}`). Parts: 16 hand-drawn 16 × 16 emblems weighted by landscape (`POOLS`), five layouts (badge, shield, pennant, roundel, free), six palettes, an optional one-color silhouette style, initials in a 3 × 5 pixel font, and goofy touches (sunglasses, golf cap, smiley ball) on emblems that define `eyes`, `cap` or `face`. `setName` makes a fresh seed, and the logo reveal (`logoDialog` in `ui.js`) comes between naming and public/private (`G.logoPending()`). Older named saves get the reveal once. The header shows the logo (`#club-logo`), and clicking it reopens the dialog. Real club logos are inspiration only; don't copy any.

Animal hours: `ACTIVE` curves in `world.js` (game minutes 480 to 1080) give each animal's chance of appearing by time of day, read with `activityAt(animal, minutes)`. Deer: 8 to about 10:30 AM and 3:30 to 6 PM, none midday. Foxes similar. Rabbits and hares mostly early and late, 25% midday. Jackrabbits mostly early and late. Lizards 9:30 AM to 5:30 PM. Hawks peak midday. Ducks and gulls all day. `wildlifeAt` decides each appearance once at its start (`appears`, cached), and the crossings in `chatter.js` only pick animals that are active, weighted by activity.

Disaster announcement: `play/disaster-alert.js` (`FairDisasterAlert.html` builds the alert). The picture is not separate art: `view.snapshot(center,{scale,width})` in `view.js` renders one frame of the real course centered on the damage at a fixed magnification (same framing on any screen), copies it, and restores the camera. Previews use `disasters.previewIncident(type)`, which lays out the damage like `begin()` would; `ui.js` swaps it into `book.active` only for the snapshot and puts the real value back. When an incident starts it has no `announced` flag, so `G.disasterAlertPending()` is true and `tick()` holds the clock. `ui.js` opens `#disaster-alert` (a full-screen `<dialog>`, Esc does nothing) from the frame loop. Choosing emergency, standard or defer calls `disasters.repair(mode)`, then `G.announceDisaster()`, then `showIncident()` flies to the damage. Choices the club can't afford are disabled; defer is always available. Older saves whose incident already has a repair or deferral are marked announced. `/play/?disaster-preview=<type>` shows the alert for any type with estimated costs and changes nothing; the release notes page links all seven. Test scripts that tick through many days need to call `G.announceDisaster()` when a disaster starts, or the clock stays held.

Disaster damage outlines (`disaster-view.js`): damaged tiles are drawn as one soft patch per color, not as tile squares. `blob()` samples a 5 × 5 grid per tile, sums a metaball field from the damaged tile centers, adds smooth value noise and a pull toward a rounded shape around the patch's middle, and splits the result into a solid core and a 50% rim. Results are cached per incident and tile set. The prank's tire ruts clip to the same patch, and sinkhole cracks are scattered on about half the tiles with random offsets.

Nine-hole celebration: `unlockBusiness()` in `engine.js` runs once when nine holes first open and sets `s.nineCelebration = {pending, day, award}`. `checkGoals` adds any awards it pays out at that moment. While `G.celebrationPending()` is true, `tick()` holds the clock. `ui.js` opens `#milestone-alert` (same full-screen layout as the disaster alert, gold and green) from the frame loop, after any disaster alert. `play/milestone.js` (`FairMilestone`) has the unlock list (`UNLOCKS`, keep it in sync when nine-hole unlocks change) and the pixel confetti. The picture is `view.snapshot` of the course's middle. Closing calls `G.closeCelebration()`; "Open club operations" also opens that tab. Saves already past nine holes never see it. `/play/?milestone-preview=nine` previews it. Snapshots hide golfer speech bubbles (`view.snapshotting`).

Scenery refunds: clearing a prop the club bought (any tool with `prop`, on the Scenery tab, or an amenity building; not the erase tool; found in `s.props` rather than `A.baseProps`) is free and pays back `SCENERY_REFUND` (30%) of the tool's cost via `earn(...,'other')`. This is how players "move" scenery. Generated props cost the normal $15 to clear with no refund. The edit group tracks `refund`, and `undo()` takes it back. `ui.js` shows a message with the amount.

New games open with a story screen (`storyScreen()` in `ui.js`, `data-story="start"`) before the landscape choice: owner pitch, the loop delightful holes → golfers → money → upgrades → rating, and the 100/100 goal. Keep it short; Brent wants the first 30 seconds to be hands-on with few words. After the story comes the practice hole (`play/practice.js`, `FairPractice.open(cb)`): a standalone full-screen canvas, not the real engine, drawn with the game's own sprites and golfer art. Swing with the two-tap meter, land in the rough, paint the dashed fairway (60% painted fills the rest), swing again, the ball runs to the green and the golfer says "This course has promise." Then "Build my course" (or Skip) opens the landscape picker. Nothing is saved; a reload mid-practice shows the story again. About 20 seconds after the welcome closes on a new game, one golfer says a praise line (`firstPraiseLater()`, flag `s.firstPraise`).

Script and style URLs in `play/index.html` carry a `?v=` tag. Bump it whenever game files change so browsers don't mix old and new files.

Land comes in three sizes (`estates` in `world.js`, `LAND_TIERS` in `engine.js`): 58 × 52 for 9 holes at the start, 72 × 65 for 13 holes ($5,000), and 87 × 78 for 18 holes ($10,000). `s.landSize` is the hole capacity (9, 13 or 18) and `nextLand()` returns the next parcel. Generated scenery, heights and dunes always cover the full 87 × 78 estate.

## Next up

Nothing queued. Open QA: finishing a full round, reloading a save mid-game, and each disaster's on-course effects.

## Release notes page

Brent's private release notes live at /release-notes-97a6d105/ (unlisted, noindex, not linked anywhere, no analytics). Only game-facing changes go there, newest first, in plain player-friendly language. Add an entry whenever a game change ships.
