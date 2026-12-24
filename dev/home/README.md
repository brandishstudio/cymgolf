# Homepage clips

Films the four homepage clips (`hero`, `design`, `run`, `play`) from the real game, using the vignette stage. Development only.

From the repo root, with a current copy of `play/` in place, run `python3 -m http.server 8795`, then for example:

    python3 dev/home/enc.py hero 25 hero-anim.webp hero.webp 0

The arguments are the scene, frames per second, the clip, the still, and the still's time in ms. The published settings are hero 25 fps with the still at 0, design 25 at 7400, run 20 at 3200 and play 25 at 2300 (saved on the site as `swing`). Copy the results to `assets/home/` and bump `?v=` in `index.html`. Needs Google Chrome, Playwright and Pillow.

`scenes.js` holds the scenes, `stage.js` the stage and the looping golfer, and `clubhouse.js` steadies the clubhouse glows so that clip stays small. `gestures.js` and `clubhouse.js` patch copies of game files and stop with an error if those files no longer match.
