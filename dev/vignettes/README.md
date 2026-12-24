# CymGolf vignettes

Short, scripted scenes for Instagram, drawn by the real game: its terrain, sprites, golfer motion, ball flight and speech bubble. Development only.

**Preview:** serve the repo root (`python3 -m http.server 8790`) and open `/dev/vignettes/`. Pick a scene, replay, pause, step a frame, or move the camera.

**Export:** `python3 dev/vignettes/capture.py posting --out exports` writes a 1080 x 1920, 60 fps H.264 MP4 and a 540 x 960 GIF. It needs ffmpeg, Google Chrome and Playwright for Python. Scenes are `posting`, `drone`, `double`, `caddy` and `nature`. Then `python3 dev/vignettes/sheet.py --out exports` makes the contact sheet of key frames. Add `--hash-only` to `capture.py` to print a fingerprint of every frame; two runs should match.

**How it stays separate**
- No game file is changed. The page loads the game's scripts as they are, and `motion.js` answers the course view's question "what pose is this golfer in?" from the script.
- `boot.js` swaps in throwaway storage before anything loads, so a player's club on the same address is never read or written. No analytics are loaded.
- `boot.js` also refuses to run on cymgolf.com. Before merging this folder to main, add `dev` to `.assetsignore` so it isn't deployed at all.

**Files**
- `scenes.js`: the scenes. Place, camera, cast, timing and dialogue.
- `stage.js`: the 1080 x 1920 stage, fixed 1/60 second steps, camera and the scripted golfer.
- `controls.js`, `index.html`: the preview page.
- `gestures.js`: the vignette-only poses, added to this page's own copy of `golfers.js`.
- `capture.py`: the exporter.
- `sheet.py`: the contact sheet, made from the exported MP4s.

**Vignette-only touches in scene 1:** the follow-through plays backward to waist height so the golfer can stand easy, the bag stays on the ground afterward (cut from the game's own golfer frames), and the small thought icon behind the quote is hidden. No new sprite art.

**New art for scenes 2 to 4,** all in this folder and drawn with the game's own shading:
- Scene 2: the drone's parcel by itself (the same pixels the game paints under a loaded drone), its drop, a small bounce and a puff of sand. The drone is the game's own, flown by the script.
- Scene 3: a cup, the driver's outstretched arm, and the golfer's reach, hold and sip. A few fescue blades stand in front of the ball.
- Scene 4: the caddie's offered ball, and the golf bag standing by itself.
- Scene 5 (`nature`, on the desert): trousers that drop to the ankles, polka dot boxers, a squat, a head turn to the camera, and whistled notes. `motion.js` lists which scenes load the desert, so open it with `?scene=nature`.
