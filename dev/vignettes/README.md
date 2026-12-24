# CymGolf vignettes

Short, scripted scenes for Instagram, drawn by the real game: its terrain, sprites, golfer motion, ball flight and speech bubble. Development only.

**Preview:** serve the repo root (`python3 -m http.server 8790`) and open `/dev/vignettes/`. Pick a scene, replay, pause, step a frame, or move the camera.

**Export:** `python3 dev/vignettes/capture.py posting --out exports` writes a 1080 x 1920, 60 fps H.264 MP4 and a 540 x 960 GIF. It needs ffmpeg, Google Chrome and Playwright for Python. Add `--hash-only` to print a fingerprint of every frame; two runs should match.

**How it stays separate**
- No game file is changed. The page loads the game's scripts as they are, and `motion.js` answers the course view's question "what pose is this golfer in?" from the script.
- `boot.js` swaps in throwaway storage before anything loads, so a player's club on the same address is never read or written. No analytics are loaded.
- `boot.js` also refuses to run on cymgolf.com. Before merging this folder to main, add `dev` to `.assetsignore` so it isn't deployed at all.

**Files**
- `scenes.js`: the scenes. Place, camera, cast, timing and dialogue.
- `stage.js`: the 1080 x 1920 stage, fixed 1/60 second steps, camera and the scripted golfer.
- `controls.js`, `index.html`: the preview page.
- `capture.py`: the exporter.

**Vignette-only touches in scene 1:** the follow-through plays backward to waist height so the golfer can stand easy, the bag stays on the ground afterward (cut from the game's own golfer frames), and the small thought icon behind the quote is hidden. No new sprite art.
