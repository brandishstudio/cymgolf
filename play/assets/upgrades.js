(window.FairBuild||={})['assets/upgrades.js']='sig9004';
/* Facility upgrades, painted over the finished building (upgrades.js has their names, prices and what they do).
   Each facility has two: level 1 is laid over the building and level 2 goes on top of that. Same helpers and coordinates
   as buildings.js. under() draws first, for anything that stands behind the building. */
window.FairUpgradeArt = kit => {
  'use strict';
  const { q, quad, edge, block, slab, person, hash, mix, at3, P3, E, T, wall, masonry, boards, slats, shingles, pane, LIT, DAY, pavers, planks, GREEN, shrub, hedge, topiary, lamp, rail, puffs, table, lights, words, parasol, helicopter } = kit;
  const NAVY = '#2a363d', GOLD = '#e8c668', CROWD = ['#e2705a', '#f1c14f', '#5d9bb8', '#f4efe0', '#6f9d5a', '#a56a8c'];
  // Paint something as if its anchor were moved, in whole course pixels.
  const shift = (p, dx, dy, fn) => { const a = Math.round(dx * p.R), b = Math.round(dy * p.R); p.x += a; p.y += b; fn(); p.x -= a; p.y -= b };
  const shade = (p, u, v, z, a, b) => shift(p, 0, 2 - z, () => parasol(p, u, v, a, b));
  // A tall mast with a bank of lamps, and the pool of light it throws.
  function flood(p, u, v, h, n = 3, rows = 2, z = 2) {
    const [x, y] = q(u, v, z); p.box(x - .5, y - h, 1.5, h, '#8d9aa0'); p.box(x + .5, y - h, .5, h, '#5f6c73'); p.box(x - 1.5, y - 1, 3.5, 1.5, '#6d7a80');
    const w = n * 2.5 + 1, H = rows * 2.5 + 1; p.box(x - w / 2, y - h - H, w, H, '#3d4a51'); p.box(x - w / 2, y - h - H, w, .5, '#6f7d84');
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { p.box(x - w / 2 + 1 + i * 2.5, y - h - H + 1 + j * 2.5, 2, 1.5, '#ffe9a0'); p.box(x - w / 2 + 1 + i * 2.5, y - h - H + 1 + j * 2.5, 1, 1, '#fffdf0') }
  }
  const glow = (p, u, v, z, r, c = '#fff2b030') => { if (p.R < 2) return; const [x, y] = q(u, v, z); p.oval(x, y, r, r * .5, c); p.oval(x, y, r * .6, r * .3, c) };
  function flames(p, x, y, f, k = 1) { const h = [6, 7.5, 6.5, 8][f] * k; p.poly([[x - 2.4 * k, y], [x - 1 + f % 2, y - h * .7], [x, y - h], [x + 1.3, y - h * .6], [x + 2.4 * k, y]], '#e8842f'); p.poly([[x - 1.3, y], [x + (f % 2 ? .5 : -.5), y - h * .6], [x + 1.3, y]], '#f9c94f'); p.box(x - .5, y - 1.5, 1.5, 1.5, '#fff3b8') }
  function chair(p, u, v, c, z = 2, back = 1) { const [x, y] = q(u, v, z); p.box(x - 1.5, y - 2.5, 3.5, 2, c); p.box(back > 0 ? x + 1 : x - 1.5, y - 5.5, 1, 3.5, c); p.box(x - 1.5, y - .5, .5, 1, '#5d4a36'); p.box(x + 1.5, y - .5, .5, 1, '#5d4a36') }
  // A pyramid roof seen from the front corner.
  function hip(p, a, c, b, d, z, h, L, R, o = .1) { const m = (a + b) / 2, n = (c + d) / 2; shingles(p, [a - o, d + o, z], [b + o, d + o, z], [m, n, z + h], [m, n, z + h], L, Math.round(h / 1.6), 201, .13); shingles(p, [b + o, d + o, z], [b + o, c - o, z], [m, n, z + h], [m, n, z + h], R, Math.round(h / 1.6), 202, .13); T(p, [a - o, d + o, z - .5], [b + o, d + o, z - .5], '#e0b985'); T(p, [b + o, d + o, z - .5], [b + o, c - o, z - .5], '#a9875a') }
  function ring(p, cx, cy, rx, ry, c) { for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; p.box(cx + Math.cos(a) * rx - 1, cy + Math.sin(a) * ry - 1, 2.5, 1.5, c[i % c.length]) } }

  const one = {
    // Fire pit patio: a stone circle with chairs pulled up to it.
    bar(p, f) {
      const [x, y] = q(1.02, 1.08, 2); p.oval(x, y, 12, 5.6, '#a49d8c'); p.oval(x, y, 11, 5, '#c4bba6'); if (p.R > 1) for (let i = 0; i < 26; i++) { const a = hash(i, 1, 211) * 6.3, r = Math.sqrt(hash(i, 2, 211)); p.box(x + Math.cos(a) * r * 10, y + Math.sin(a) * r * 4.4, 2, .5, i % 2 ? '#aba28c' : '#d6cdb8') }
      chair(p, .72, .84, '#2f7a5e'); chair(p, 1.3, .72, '#e07a45', 2, -1); person(p, .8, .8, '#f1c14f');
      p.oval(x, y - .5, 5, 2.4, '#6f695d'); p.oval(x, y - 2, 5, 2.4, '#a49d8c'); p.oval(x, y - 2, 3.6, 1.6, '#3a312c'); flames(p, x, y - 1.5, f, 1.1);
      chair(p, 1.36, 1.24, '#2f7a5e', 2, -1); person(p, 1.36, 1.06, '#5d9bb8'); chair(p, .84, 1.42, '#e07a45');
    },
    // Covered bays: a long roof over the tee line, high enough to swing under.
    drivingRange(p) {
      for (let i = 0; i <= 4; i++) T(p, [-2.3 + i * .88, .6, 2], [-2.3 + i * .88, .6, 30], '#7d5f3c');
      const a = -2.5, b = 1.28, W = ['#2c5344', '#3b6a57', '#4a7d68', '#6a9c85']; P3(p, [[a, 1.42, 27], [b, 1.42, 27], [b, .5, 33], [a, .5, 33]], W[1]);
      if (p.R > 1) for (let i = 0; i < 38; i++) E(p, [mix(a, b, i / 38), 1.42, 27.5], [mix(a, b, i / 38), .5, 33], i % 3 ? '#335f4e' : '#5b8d77'); else for (let i = 0; i < 12; i++) E(p, [mix(a, b, i / 12), 1.42, 27.5], [mix(a, b, i / 12), .5, 33], '#335f4e');
      wall(p, 'v', 1.43, a, b, 25, 27, '#f0dfb7'); P3(p, [[b, 1.42, 25], [b, 1.42, 27], [b, .5, 33], [b, .5, 31]], '#c4ab7c'); T(p, [a, .5, 33.5], [b, .5, 33.5], '#a9ceb4');
      for (let i = 0; i < 4; i++) { const n = -1.55 + i * .78, [x, y] = q(n, 1.44, 27.5); p.box(x - 1.5, y - .5, 4, 3, '#24423a'); p.box(x, y, 1, 2, '#fff3c4'); const [X, Y] = q(n + .39, 1.38, 24.5); p.box(X, Y, 1.5, 1, '#fff2b8') }
      for (let i = 0; i <= 4; i++) { const n = -2.44 + i * .92, [x, y] = q(n, 1.4, 2); p.box(x - .5, y - 23.5, 1.5, 23.5, '#a9834f'); p.box(x + .5, y - 23.5, .5, 23.5, '#7d5f3c') }
    },
    // Garden terrace: a pergola down the side, roses and a fountain out front.
    ballroom(p, f) {
      for (let i = 0; i < 6; i++) for (const u of [1.08, 1.42]) { const [x, y] = q(u, -1.36 + i * .4, 2); p.box(x - .5, y - 15, 1.5, 15, '#fffaf0'); p.box(x + .5, y - 15, .5, 15, '#cfc3a2') }
      P3(p, [[1.04, .72, 17], [1.46, .72, 17], [1.46, -1.42, 17], [1.04, -1.42, 17]], '#e9f0d8'); for (let i = 0; i < 15; i++) { const n = -1.42 + i * .152; T(p, [1.02, n, 17.5], [1.48, n, 17.5], '#fffaf0') } T(p, [1.46, .72, 16], [1.46, -1.42, 16], '#cfc3a2');
      for (let i = 0; i < (p.R > 1 ? 120 : 30); i++) { const [x, y] = q(1.04 + hash(i, 1, 221) * .44, -1.4 + hash(i, 2, 221) * 2.1, 18), h = hash(i, 3, 221); p.box(x, y - 1 + h * 6, 1.5, 1, h > .55 ? ['#c9a2dd', '#a981c4', '#e4c9ef'][i % 3] : GREEN[1 + i % 3]) }
      const [x, y] = q(1.18, 1.18, 2); p.oval(x, y + .5, 8, 3.8, '#a99d7e'); p.oval(x, y - 1.5, 8, 3.8, '#fbf4e0'); p.oval(x, y - 1.5, 6.6, 3, '#6cc0d2'); p.oval(x, y - 1.8, 4.4, 1.8, '#9be0e6'); p.box(x - 1, y - 7, 2.5, 5.5, '#efe3c6'); p.oval(x, y - 7, 4, 1.7, '#d9ccab'); p.oval(x, y - 7.5, 4, 1.7, '#fbf4e0'); p.oval(x, y - 7.6, 3, 1.1, '#9be0e6'); p.box(x - .5, y - 10, 1.5, 3, '#efe3c6');
      for (let i = 0; i < 10; i++) { const a = i * .63, k = ((i * .37 + f / 4) % 1), r = k * 5; p.box(x + Math.cos(a) * r, y - 10 - Math.sin(k * 3.1) * 3 + k * 7, .5, 1.5, i % 2 ? '#e8fbfb' : '#bdeef2') }
      hedge(p, -1.46, 1.16, -1.24, 1.46, 2, 3, ['#e88cab', '#fff2f4']); shrub(p, .62, 1.4, 2, 2.6, ['#e88cab', '#fff2f4']);
    },
    // Hot springs: a rocky cascade tumbling into the pool, and a maple.
    spa(p, f) {
      const rock = (u, v, z, r, c = 0) => { const [x, y] = q(u, v, z); p.oval(x, y, r, r * .72, ['#6f6a5d', '#7a7466'][c]); p.oval(x - .4, y - 1, r * .86, r * .6, ['#a09a88', '#8f8a7a'][c]); p.oval(x - .9, y - 1.8, r * .5, r * .3, '#c6c1b0') };
      for (const [u, v, z, r, c] of [[-1.36, .34, 3, 5, 1], [-1.05, .34, 3, 4.6], [-1.38, .62, 3, 4.6], [-1.32, .4, 9, 4.6], [-1.1, .44, 8, 3.6, 1], [-1.34, .44, 14, 3.4]]) rock(u, v, z, r, c);
      { const [x, y] = q(-1.2, .5, 14); p.poly([[x - 1.5, y], [x + 1.5, y + .5], [x + 3, y + 14], [x - 1.5, y + 14.5]], '#8fd8d8'); for (let i = 0; i < 6; i++) { const k = (i / 6 + f / 8) % 1; p.box(x - 1 + i % 3 * 1.4 + k, y + k * 13, .5, 2, '#f2fffc') } p.oval(x + 1, y + 14.5, 4.4, 1.6, '#e4f7f3'); puffs(p, x + 3, y + 8, f, ['#e4f1ec', '#d3e6e0'], 4, 4.2, 1.4) }
      { const [x, y] = q(-1.42, 1.28, 2); p.line(x, y, x + 1, y - 9, '#5d4030'); for (const [a, b, r, c] of [[0, -11, 5.4, '#b3582f'], [-3, -9, 3.6, '#cf7438'], [3, -13, 4, '#e09a48'], [0, -14, 3, '#efb863']]) p.oval(x + a, y + b, r, r * .72, c); if (p.R > 1) for (let i = 0; i < 24; i++) p.box(x - 5 + hash(i, 1, 231) * 11, y - 16 + hash(i, 2, 231) * 9, 1, .5, i % 2 ? '#f6cf86' : '#a34c28') }
      for (const [u, v] of [[.42, .5], [.42, 1.02]]) { const [x, y] = q(u, v, 2); p.line(x, y, x, y - 7, '#5d4030'); p.box(x - 1.5, y - 10, 3.5, 3.5, '#ffe2a0'); p.box(x - 1.5, y - 10.5, 3.5, .5, '#5d4030') }
    },
    // Private cabins: two little log ones, each with its own porch light.
    lodge(p, f) {
      const RF = ['#3f5a4a', '#507060', '#628573', '#82a591'], RD = ['#2f4639', '#3d594b', '#4b6a5a', '#628573'];
      const cabin = (a, c, b, d) => { boards(p, 'v', d, a, b, 2, 12, '#c28c57', '#8a5a33', '#d8a873', 2); boards(p, 'u', b, c, d, 2, 12, '#99683c', '#6f4726', '#ab784a', 2); const m = (a + b) / 2; P3(p, [[a, d, 12], [b, d, 12], [m, d, 19]], '#c28c57'); wall(p, 'v', d + .01, m - .1, m + .08, 2, 9, '#5c3a1f'); pane(p, 'v', d + .01, m + .14, m + .27, 5, 9, { ...LIT, frame: '#6b4527', cols: 1, rows: 2, sill: '' }); pane(p, 'u', b + .01, (c + d) / 2 - .1, (c + d) / 2 + .1, 5, 9.5, { ...LIT, frame: '#503218', cols: 2, rows: 1, sill: '' }); shingles(p, [b + .1, d + .08, 11], [b + .1, c - .06, 11], [m, c - .06, 20], [m, d + .08, 20], RD, 5, 241, .12); P3(p, [[a - .1, d + .09, 11], [m, d + .09, 20], [b + .1, d + .09, 11], [b + .1, d + .09, 9.6], [m, d + .09, 18.4], [a - .1, d + .09, 9.6]], RF[3]); const [x, y] = q(m - .16, d + .02, 9); p.box(x, y, 1, 1.5, '#fff2b8') };
      cabin(1.06, -1.4, 1.48, -.86); cabin(-1.46, .84, -.84, 1.4); { const [x, y] = q(-1.3, .96, 20); puffs(p, x, y, f, undefined, 2, 3, .8) }
      for (let i = 0; i < 5; i++) { const [x, y] = q(-.7 + i * .16, 1.42, 2); p.oval(x, y, 1.6, .7, '#d6cbae') } shrub(p, -.72, 1.12, 2, 2.4, ['#f1c14f', '#fff2d8']);
    },
    // Swim-up bar: a thatched hut standing in the pool with stools in the water.
    pool(p, f) {
      const a = .56, b = 1.04, c = -.56, d = -.16; { const [x, y] = q(.8, -.3, 2); p.oval(x, y + 3, 11, 4.6, '#3f9fb4') }
      block(p, a, c, b, d, 6, '#e6bd84', '#a06f45', '#7d5230', 2); if (p.R > 1) { for (let n = a + .05; n < b; n += .07) E(p, [n, d + .01, 2.5], [n, d + .01, 7.5], '#855631'); for (let n = c + .05; n < d; n += .07) E(p, [b + .01, n, 2.5], [b + .01, n, 7.5], '#64401f') } T(p, [a - .03, d + .02, 8.5], [b + .03, d + .02, 8.5], '#fbe0b0'); T(p, [b + .03, d + .02, 8.5], [b + .03, c, 8.5], '#d3ab74');
      person(p, .78, -.34, '#fffaf0', 6); for (const [n, col] of [[.62, '#7fb04f'], [.74, '#d98a3c'], [.94, '#e8c668']]) { const [x, y] = q(n, d, 8.5); p.box(x, y - 2.5, 1, 2.5, col) }
      for (const [u, v] of [[a, d], [b, d], [b, c]]) T(p, [u, v, 8], [u, v, 17], '#8a5c38'); hip(p, a, c, b, d, 17, 9, ['#a9823f', '#c79c52', '#dcb469', '#efcf8c'], ['#8a6a33', '#a88243', '#bd9654', '#d3af6e'], .16); lights(p, [a - .16, d + .16, 16.5], [b + .16, d + .16, 16.5], f, 6, 1.5);
      if (!window.FairArt.nobody()) for (const [u, v, s, h] of [[.6, .06, '#d9a57c', '#6b4a30'], [.98, .02, '#8c5f45', '#2e2622']]) { const [x, y] = q(u, v, 2); p.oval(x, y + .5, 3, 1.2, '#c9f0f0'); p.box(x - 1, y - 3, 2.5, 3, s); p.box(x - .5, y - 5, 1.5, 2, s); p.box(x - .5, y - 5.5, 1.5, 1, h) }
      { const [x, y] = q(1.3, .9, 2); p.line(x, y, x + 1, y - 13, '#8a6844'); for (const [i, j] of [[-6, -1], [-4, -4], [6, -1], [5, -4], [0, -6]]) p.line(x + 1, y - 13, x + 1 + i, y - 13 + j * .7 + 1, '#5e8f45'); for (const [i, j] of [[-5, 1], [6, 1]]) p.line(x + 1, y - 13, x + 1 + i, y - 12 + j, '#7fb05a') }
    },
    // Lights: tall floods on every corner, so nobody has to stop at dusk.
    courts(p) {
      for (const [u, v, r] of [[-1.05, 0, 27], [1.37, -.66, 17], [1.37, .7, 17]]) glow(p, u, v, 2, r, '#fff6c02c');
      flood(p, -2.42, -1.42, 36, 4, 2); flood(p, .5, -1.42, 34, 4, 2); flood(p, 2.42, -1.42, 34, 4, 2); flood(p, -2.42, 1.42, 32, 4, 2); flood(p, 2.44, 1.42, 30, 4, 2);
    },
    // More bays: a second floor with its own screen, playing somewhere sunnier.
    simulator(p, f) {
      const a = -1.27, b = .52, c = -1.1, d = .7, z = 28; block(p, a, c, b, d, 16, '#45535c', '#ded3ba', '#b8ab90', z); masonry(p, 'v', d + .01, a, b, z, z + 14, ['#cdbfa6', '#e8dfca', '#ded3ba', '#f0e8d6'], 2, .18, 251); masonry(p, 'u', b + .01, c, d, z, z + 14, ['#a3977f', '#c4b89e', '#b8ab90', '#cdc2a9'], 2, .18, 252);
      const w = (n, h) => [n, d + .03, h]; for (const [s, sky, low, sea] of [[-1.16, '#f4b56a', '#f7d592', '#3f7f9c'], [-.3, '#7fb8dc', '#bfe0ee', '#5f9f4e']]) { const e = s + .74; P3(p, [w(s - .05, z + 2), w(e + .05, z + 2), w(e + .05, z + 13), w(s - .05, z + 13)], NAVY); P3(p, [w(s, z + 3), w(e, z + 3), w(e, z + 12), w(s, z + 12)], sky); P3(p, [w(s, z + 6.5), w(e, z + 6.5), w(e, z + 9), w(s, z + 9)], low); P3(p, [w(s, z + 3), w(e, z + 3), w(e, z + 6.5), w(s, z + 6.5)], sea); P3(p, [w(s + .2, z + 3), w(s + .56, z + 3), w(s + .44, z + 6.8), w(s + .32, z + 6.8)], '#9ccf6e'); const [x, y] = q(...w(s + .38, z + 6.8)); p.line(x, y, x, y - 3, '#fdf8e6'); p.box(x + .5, y - 3, 1.5, 1, '#e6784f'); const t = ((f + (s < -1 ? 2 : 0)) % 4) / 3, [X, Y] = q(...w(s + .5 - t * .1, z + 4 + Math.sin(t * 2.7) * 6)); p.box(X, Y, 1, 1, '#ffffff') }
      pane(p, 'u', b + .02, -.9, -.2, z + 4, z + 11, { ...LIT, frame: NAVY, cols: 3, rows: 1, sill: '#a89d80' }); wall(p, 'v', d + .06, a - .05, b + .05, z + 14, z + 16.5, '#36454f'); wall(p, 'u', b + .05, c, d + .06, z + 14, z + 16.5, '#283540'); quad(p, a - .05, c - .03, b + .05, d + .06, '#56666f', z + 16.5); quad(p, a + .05, c + .07, b - .05, d - .04, '#45535c', z + 16); T(p, [a - .05, d + .06, z + 14], [b + .05, d + .06, z + 14], '#c98f5b');
      // Outside stair up to it.
      for (let i = 0; i < 9; i++) block(p, .62, .66 - i * .17, .98, .82 - i * .17, 1, '#8d9da6', '#66767f', '#4d5b63', 27 + (i > 5 ? 0 : 0) + i * .4); rail(p, [.55, .7], [1.16, .7], 28.5, 4.5, '#8d9da6', '#c4d0d4', 5); rail(p, [1.16, .7], [1.16, -1.2], 28.5, 4.5, '#66767f', '#9fb0b6', 9); table(p, .86, .24, 28); person(p, .74, .4, '#f1c14f', 28);
    },
    // Lights: lanterns on strings from pole to pole, and floods at the corners.
    par3(p, f) {
      for (const [u, v] of [[-2, -1.35], [1.35, -1.5], [2.15, 1.4], [-1.15, 1.15]]) glow(p, u, v, 1, 17, '#fff6c038');
      const at = [[-3.3, -2.3], [.2, -2.36], [3.3, -2.3], [3.3, .6], [3.3, 2.3], [.4, 2.36], [-3.3, 2.3], [-3.3, .4]]; const post = ([u, v]) => { const [x, y] = q(u, v, 1); p.box(x - .5, y - 21, 1.5, 21, '#6d4a30'); p.box(x - 1.5, y - 22, 3.5, 1, '#8a5c38') };
      at.slice(0, 3).forEach(post); lights(p, [...at[0], 22], [...at[1], 22], f, 15, 6); lights(p, [...at[1], 22], [...at[2], 22], f + 1, 14, 6); lights(p, [...at[7], 22], [...at[0], 22], f + 2, 11, 5); lights(p, [...at[2], 22], [...at[3], 22], f, 11, 5); at.slice(3).forEach(post); lights(p, [...at[3], 22], [...at[4], 22], f + 2, 8, 4); lights(p, [...at[4], 22], [...at[5], 22], f + 3, 13, 6); lights(p, [...at[5], 22], [...at[6], 22], f, 15, 6); lights(p, [...at[6], 22], [...at[7], 22], f + 1, 8, 4);
    },
    // Luxury boxes: a glass level above the canopy, with waiters.
    grandstand(p, f) {
      const a = -2.3, b = 2.3, c = -1.4, d = -.8, z = 46; block(p, a, c, b, d, 16, '#dfe5e2', '#f4efe0', '#b9c2c0', z); wall(p, 'v', d + .01, a + .06, b - .06, z + 3, z + 13, '#3a4a55');
      for (let i = 0; i < 6; i++) { const n = a + .12 + i * .74; wall(p, 'v', d + .02, n, n + .66, z + 3.5, z + 12.5, i % 2 ? '#f3d696' : '#f7cf7f'); if (p.R > 1) P3(p, [[n, d + .03, z + 8], [n + .3, d + .03, z + 12.5], [n, d + .03, z + 12.5]], '#fff0c4'); if (!window.FairArt.nobody()) for (const [k, h] of [[.14, 5], [.36, 6], [.54, 5]]) { const [x, y] = q(n + k, d + .03, z + 3.5); if (hash(i, k * 100 | 0, 261) > .2) { p.box(x - 1, y - h, 2.5, h, CROWD[(i * 3 + k * 50 | 0) % 6]); p.box(x - .5, y - h - 1.5, 1.5, 1.5, '#7a5238') } } }
      pane(p, 'u', b + .01, c + .14, d - .1, z + 4, z + 12, { ...LIT, frame: '#3a4a55', cols: 2, rows: 1, sill: '' }); wall(p, 'v', d + .06, a - .06, b + .06, z + 14, z + 17, '#2c5a4b'); wall(p, 'u', b + .06, c, d + .06, z + 14, z + 17, '#1f4539'); quad(p, a - .06, c - .05, b + .06, d + .06, '#4a7d68', z + 17); T(p, [a - .06, d + .06, z + 17.5], [b + .06, d + .06, z + 17.5], GOLD); for (let i = 0; i < 14; i++) { const [x, y] = q(a + .1 + i * .34, d + .07, z + 16); p.box(x, y, 1, 1, (i + f) % 4 ? '#ffe39a' : '#fffbe6') }
      for (const [u, col] of [[-2.2, '#f1c14f'], [2.2, '#4d8fae']]) { const [x, y] = q(u, -1.2, z + 17); p.line(x, y, x, y - 10, '#e9eef0'); p.poly([[x + 1, y - 10], [x + 7, y - 8 + f % 2], [x + 1, y - 6]], col) }
    },
    // VIP lounge: glass, a plum carpet and somebody holding a tray.
    helipad(p, f) {
      const a = .52, b = 1.48, c = -1.48, d = -.98; quad(p, a + .3, d, a + .56, -.62, '#7d5a8c', 2.2); E(p, [a + .3, d, 2.3], [a + .3, -.62, 2.3], GOLD); E(p, [a + .56, d, 2.3], [a + .56, -.62, 2.3], GOLD);
      block(p, a, c, b, d, 14, '#dfe5e2', '#f4f6f2', '#c9d0cd', 2); wall(p, 'v', d + .01, a + .05, b - .05, 3, 14, '#3a4a55'); for (let i = 0; i < 4; i++) { const n = a + .08 + i * .21; wall(p, 'v', d + .02, n, n + .17, 3.5, 13.5, i === 1 ? '#fbe3a6' : '#a9d3da'); if (p.R > 1) P3(p, [[n, d + .03, 8], [n + .1, d + .03, 13.5], [n, d + .03, 13.5]], '#dff2f4') } pane(p, 'u', b + .01, c + .1, d - .08, 5, 13, { ...LIT, frame: '#3a4a55', cols: 3, rows: 1, sill: '' });
      block(p, a - .08, c - .02, b + .02, d + .14, 2, '#7d5a8c', '#6a4a78', '#543a61', 16); T(p, [a - .08, d + .14, 18.5], [b + .02, d + .14, 18.5], GOLD); words(p, 'v', d + .15, a + .2, 24, 'VIP', '#f7dc8a', 1); for (const u of [a - .04, a + .3, a + .6]) topiary(p, u + .02, d + .16, 2, 6); person(p, 1.36, -.78, '#2d3646'); { const [x, y] = q(1.36, -.78, 2); p.box(x + 1.5, y - 6, 3, .5, '#dfe5e2'); p.box(x + 2, y - 7.5, .5, 1.5, '#f1c14f'); p.box(x + 3.5, y - 7.5, .5, 1.5, '#f1c14f') }
    }
  };

  const two = {
    // Rooftop deck: the roof comes off and the party goes up.
    bar(p, f) {
      const a = -1.34, b = .92, c = -1.42, d = -.04, z = 20, h = 13; boards(p, 'v', d, a, b, z, z + h, '#8a5c38', '#6f482b', '#a57247', 2); boards(p, 'u', b, c, d, z, z + h, '#6f482b', '#553620', '#855a38', 2); quad(p, a, c, b, d, '#c39a69', z + h);
      planks(p, a, c, b, d, z + h, '#c39a69', '#a57c4e', '#d8b280'); for (const [n, w] of [[-1.18, .32], [.6, .22]]) pane(p, 'v', d + .01, n, n + w, z + 3, z + 10, { ...LIT, frame: '#f0dfb7', cols: 2, rows: 2, sill: '' }); for (const n of [-1.16, -.64]) pane(p, 'u', b + .01, n, n + .3, z + 3, z + 10, { ...LIT, glass: '#e9b75f', frame: '#d9c593', cols: 2, rows: 2, sill: '' });
      wall(p, 'v', d + .03, -.74, .5, z + 2, z + 12, GOLD); wall(p, 'v', d + .04, -.7, .46, z + 3, z + 11, '#24503f'); words(p, 'v', d + .05, -.58, z + 10, 'BAR', '#fff3c4', 1);
      const Z = z + h; T(p, [a, d, Z], [b, d, Z], '#fbe0b0'); T(p, [b, d, Z], [b, c, Z], '#d3ab74'); rail(p, [a, c], [a, d], Z, 5, '#6d4a30', '#a57c4e', 6);
      table(p, -.9, -.95, Z); shade(p, -.9, -.95, Z, '#e07a45', '#fbf3dd'); person(p, -.6, -1.05, '#5d9bb8', Z); table(p, .32, -.75, Z); shade(p, .32, -.75, Z, '#2f7a5e', '#fbf3dd'); person(p, .62, -.72, '#f1c14f', Z); person(p, .1, -.5, '#e2705a', Z); person(p, -.42, -.4, '#f4efe0', Z); shrub(p, -1.16, -.24, Z, 2.6, ['#e2705a', '#fff2d8']); shrub(p, .74, -.2, Z, 2.6, ['#f1c14f', '#fff2d8']);
      rail(p, [a, d], [b, d], Z, 5, '#8a5c38', '#c39a69', 11); rail(p, [b, d], [b, c], Z, 5, '#6d4a30', '#a57c4e', 7);
      for (const [u, v] of [[a, d], [b, d], [b, c]]) { const [x, y] = q(u, v, Z); p.box(x - .5, y - 15, 1.5, 15, '#6d4a30') } lights(p, [a, d, Z + 15], [b, d, Z + 15], f, 13, 4); lights(p, [b, d, Z + 15], [b, c, Z + 15], f + 1, 8, 3);
      // Stairs up the side.
      for (let i = 0; i < 11; i++) { const n = .2 - i * .13; block(p, b + .02, n - .12, b + .3, n, 1, '#d8b280', '#a57c4e', '#7d5835', 3 + i * 2.8) } T(p, [b + .3, .2, 9], [b + .3, -1.22, 38], '#c39a69');
    },
    drivingRange(p, f) {
      // Night lights, a leaderboard on the shed and targets that glow.
      for (const [u, v, r, c] of [[-1.5, -1.02, 8, '#ffd27a66'], [.95, -.95, 9, '#8fe0c066'], [-.35, -.35, 7, '#9fd0ff66']]) { const [x, y] = q(u, v, 1); if (p.R > 1) p.oval(x, y, r, r * .5, c); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.box(x + Math.cos(a) * r, y + Math.sin(a) * r * .5, 1, 1, (i + f) % 3 ? '#fff2b8' : '#ffffff') } }
      flood(p, -2.45, -1.45, 40, 4, 3, 1); flood(p, 0, -1.45, 40, 4, 3, 1); flood(p, 2.45, -1.45, 40, 4, 3, 1); flood(p, -2.45, .5, 38, 3, 3, 1);
      const [x, y] = q(1.9, .8, 20); p.box(x - 4, y - 5, 1, 6, '#5f6c73'); p.box(x + 4, y - 4, 1, 6, '#5f6c73'); p.box(x - 9, y - 17, 19, 12.5, NAVY); p.box(x - 8, y - 16, 17, 10.5, '#16384a'); for (let i = 0; i < 4; i++) { p.box(x - 7, y - 15 + i * 2.5, 7 - i, 1, i ? '#9fd8c4' : '#ffe39a'); p.box(x + 4 + (i + f) % 2, y - 15 + i * 2.5, 3, 1, '#fff7d6') }
    },
    // Glass dome in place of the copper one, all lit up.
    ballroom(p, f) {
      const [x, y] = q(-.13, -.42, 39), K = 1 / p.R; p.oval(x, y, 13.4, 6.2, '#66798a'); for (let i = 0; i <= 6; i += K) p.oval(x, y - i, 12.6, 5.8, i > 5 ? '#fbf4e0' : '#e9ddbd'); for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; p.box(x - Math.cos(a) * 12.2 - .5, y + Math.sin(a) * 5.6 - 5.2, 1.2, 3.8, i % 2 ? '#f7cf7f' : '#fbf4e0') }
      const H = 17; for (let h = 0; h < H; h += K) { const r = Math.sqrt(1 - (h / H) ** 2), Y = y - 6.5 - h; for (let i = 0; i < 44; i++) { const a = Math.PI * (i + .5) / 44, X = x - Math.cos(a) * 12.4 * r, rib = i % 6 === 2 || Math.abs(h % 5.5) < K * .9, warm = h < 8 && Math.abs(X - x) < 7 - h * .4; p.box(X - .4, Y + Math.sin(a) * 5.7 * r - .5, 1, K + .5, rib ? '#e8c668' : warm ? (i + f) % 9 ? '#fbe6ae' : '#fffbe6' : a < 1 ? '#e2f4f6' : a < 1.7 ? '#bfe3ea' : a < 2.5 ? '#94c8d6' : '#74aabb') } }
      if (p.R > 1) { p.line(x - 7, y - 10, x - 4.5, y - 18, '#ffffff', true); p.line(x - 6, y - 10, x - 3.5, y - 18, '#ffffff', true) } p.oval(x, y - 24, 2.6, 1.3, '#c49d3f'); p.oval(x, y - 25, 2, 1.4, '#efcf73'); p.line(x, y - 25, x, y - 33, '#efcf73'); p.box(x - 1, y - 34.5, 2.5, 2.5, '#fff0b8');
      for (const u of [-1.24, 1.02]) for (const v of u < 0 ? [.58] : [.58, -1.34]) { const [X, Y] = q(u, v, 29); p.box(X - 1, Y - 4, 2.5, 4, '#fbf4e0'); p.oval(X, Y - 5, 2, 1.8, '#ffe9a6') }
    },
    // Lake pavilion: a tea house on its own water at the front corner.
    spa(p, f) {
      quad(p, .34, .4, 1.5, 1.5, '#a7a08c', 2.1); quad(p, .42, .48, 1.5, 1.5, '#3f9a9c', 2.1); quad(p, .5, .56, 1.5, 1.5, '#55b4b2', 2.1); for (let i = 0; i < 9; i++) { const [x, y] = q(.6 + hash(i, 1, 271) * .85, .62 + hash(i, 2, 271) * .82, 2.1); p.line(x + (f + i) % 3 * .5, y, x + 2.5 + (f + i) % 3 * .5, y, (i + f) % 2 ? '#d9f3ec' : '#8ed6cf', true) }
      block(p, 1.42, .4, 1.5, 1.5, 1.5, '#c8c4b2', '#a9a492', '#7f7a6b', 2); block(p, .34, 1.42, 1.5, 1.5, 1.5, '#c8c4b2', '#a9a492', '#7f7a6b', 2); for (const [u, v] of [[.56, 1.28], [1.34, .56]]) { const [x, y] = q(u, v, 2.2); p.oval(x, y, 2.6, 1.2, '#4f8f57'); p.oval(x - .5, y - .5, 1.6, .8, '#7ab56e'); p.box(x, y - 1.5, 1.5, 1.5, '#f7b8cf') }
      const a = .66, b = 1.3, c = .66, d = 1.3; for (const [u, v] of [[a, c], [b, c], [a, d]]) T(p, [u, v, 1], [u, v, 20], '#5d4030'); block(p, a - .04, c - .04, b + .04, d + .04, 3, '#c39a69', '#94683f', '#6d4a30', 2.5); table(p, .96, .96, 5.5, '#b98a5c', '#8a5c38'); person(p, .78, 1, '#fffdf6', 5.5); person(p, 1.14, .92, '#9adbd3', 5.5); { const [x, y] = q(b, d, 5.5); p.box(x - .5, y - 14, 1.5, 14, '#6d4a30') } rail(p, [a, d + .03], [b, d + .03], 5.5, 3.5, '#6d4a30', '#a9743f', 6);
      const G = ['#5d7d70', '#729384', '#86a797', '#a9c5b3'], R = ['#46645a', '#5a7a6d', '#6b8b7d', '#86a595']; hip(p, a, c, b, d, 19, 7, G, R, .22); block(p, .84, .84, 1.12, 1.12, 4, '#cfc6ae', '#f7cf7f', '#e3b45f', 23); hip(p, .84, .84, 1.12, 1.12, 27, 8, G, R, .16); { const [x, y] = q(.98, .98, 35); p.box(x - .5, y - 3, 1.5, 3, GOLD) }
      for (const [u, v] of [[a - .2, d + .2], [b + .2, d + .2], [b + .2, c - .2]]) { const [x, y] = q(u, v, 18.5); p.line(x, y, x, y + 2, '#5d4030', true); p.box(x - 1, y + 2, 2.5, 3, '#ffe2a0'); p.box(x - 1, y + 1.5, 2.5, .5, '#8a5c38') }
    },
    // Penthouse wing: a stone tower with a view and its own balcony.
    lodge(p, f) {
      const a = -1.2, b = -.42, c = -1.06, d = -.3, z = 40, h = 25, ST = ['#7d776a', '#a49d8c', '#938c7c', '#b5ae9c', '#8a8069'], SD = ['#5f5a50', '#817b6d', '#736d60', '#8d8778', '#6c6453']; block(p, a, c, b, d, h, '#a49d8c', '#a49d8c', '#736d60', z); masonry(p, 'v', d + .01, a, b, z, z + 9, ST, 2.5, .15, 281); masonry(p, 'u', b + .01, c, d, z, z + 9, SD, 2.5, .15, 282); boards(p, 'v', d + .01, a, b, z + 9, z + h, '#c28c57', '#8a5a33', '#d8a873', 2); boards(p, 'u', b + .01, c, d, z + 9, z + h, '#99683c', '#6f4726', '#ab784a', 2);
      pane(p, 'v', d + .03, a + .12, b - .12, z + 12, z + 21, { ...LIT, frame: '#6b4527', cols: 4, rows: 2, sill: '' }); pane(p, 'u', b + .03, c + .12, d - .12, z + 12, z + 21, { ...LIT, glass: '#e9b75f', shine: '#ffdc92', frame: '#503218', cols: 4, rows: 2, sill: '' });
      block(p, a - .04, d, b + .2, d + .22, 1.5, '#b98350', '#8a5a33', '#5c3a1f', z + 9); block(p, b, c, b + .2, d + .22, 1.5, '#b98350', '#8a5a33', '#5c3a1f', z + 9); person(p, -.9, d + .12, '#fffdf6', z + 10.5); person(p, -.66, d + .13, '#8f6a9e', z + 10.5); rail(p, [a - .04, d + .22], [b + .2, d + .22], z + 10.5, 4.5, '#6b4527', '#d8a873', 7); rail(p, [b + .2, d + .22], [b + .2, c], z + 10.5, 4.5, '#503218', '#b98350', 7);
      hip(p, a, c, b, d, z + h, 17, ['#4a372f', '#5e473b', '#6f5546', '#8a6c58'], ['#3b2b25', '#4c392f', '#594438', '#6d5445'], .16); { const [x, y] = q((a + b) / 2, (c + d) / 2, z + h + 17); p.line(x, y + 1, x, y - 9, '#dfe5e2'); p.poly([[x + 1, y - 9], [x + 8, y - 7 + f % 2], [x + 1, y - 4.5]], GOLD) }
    },
    // Waterslide: a tower at the back corner and a long yellow chute.
    pool(p, f) {
      const a = -1.46, b = -1.08, c = -.78, d = -.4; for (const [u, v] of [[a, c], [b, c], [a, d], [b, d]]) T(p, [u, v, 2], [u, v, 31], '#7c98a5'); for (const z of [11, 20]) { T(p, [a, d, z], [b, d, z + 6], '#a9bfc9'); T(p, [b, d, z], [b, c, z + 6], '#7c98a5') } for (let i = 0; i < 12; i++) { const [x, y] = q(b + .06, mix(d + .1, d - .02, i / 12), 3 + i * 2.4); p.box(x, y, 4, .5, '#fbf6e6') }
      block(p, a - .03, c - .03, b + .03, d + .03, 2, '#5d9bb8', '#4d87a3', '#3b6c85', 30); person(p, -1.28, -.6, '#e2705a', 32); rail(p, [a, d], [b, d], 32, 4, '#fbf6e6', '#fbf6e6', 4);
      // The chute: out over the deck, round a bend and into the deep end.
      const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([mix(-1.1, .36, t) + Math.sin(t * Math.PI) * -.1, mix(-.48, .62, t) + Math.sin(t * Math.PI * 1.5) * .34, mix(32, 3, Math.pow(t, .82))]) } for (const i of [12, 22, 31]) { const [u, v, z] = pts[i]; T(p, [u, v, 2], [u, v, z], '#a9bfc9') }
      for (let i = 0; i < 40; i++) { const [A, B] = [pts[i], pts[i + 1]], n = .13; P3(p, [[A[0] - n, A[1] + n, A[2]], [A[0] + n, A[1] - n, A[2]], [B[0] + n, B[1] - n, B[2]], [B[0] - n, B[1] + n, B[2]]], i % 4 < 2 ? '#f1c14f' : '#f7d272') } for (let i = 0; i < 40; i++) { const [A, B] = [pts[i], pts[i + 1]]; const m = [0, 0, .6]; T(p, [A[0] - .05, A[1] + .05, A[2] + .5], [B[0] - .05, B[1] + .05, B[2] + .5], '#a8e4ea'); T(p, [A[0] - .13, A[1] + .13, A[2] - .5], [B[0] - .13, B[1] + .13, B[2] - .5], '#c9922c') }
      const [u, v, z] = pts[[8, 17, 26, 34][f]], [x, y] = q(u, v, z + 1); if (!window.FairArt.nobody()) { p.box(x - 1, y - 3, 2.5, 3, '#d9a57c'); p.box(x - .5, y - 5, 1.5, 2, '#d9a57c'); p.box(x - .5, y - 5.5, 1.5, 1, '#4a3426'); p.box(x - 2.5, y - 5.5, 1.5, .5, '#d9a57c'); p.box(x + 1.5, y - 5.5, 1.5, .5, '#d9a57c') }
      { const [X, Y] = q(.4, .66, 2); p.oval(X, Y, 5, 2.2, '#e6f8f5'); for (let i = 0; i < 9; i++) { const k = (i * .31 + f / 4) % 1; p.box(X + (i - 4) * 1.4 * (.5 + k), Y - 5 * Math.sin(k * 3.1) - 1, 1, 1, i % 2 ? '#ffffff' : '#bdeef2') } }
    },
    // Center court: the stands are in under(); here's the umpire's canopy, the trophy and a banner.
    courts(p, f) {
      for (const u of [-1.98, -.24]) T(p, [u, -1.4, 2], [u, -1.4, 30], '#5f6c73'); wall(p, 'v', -1.38, -2.06, -.12, 29, 38, NAVY); wall(p, 'v', -1.37, -2, -.18, 30, 37, '#24503f'); words(p, 'v', -1.36, -1.9, 35.5, 'CENTER', '#fff3c4', .8); T(p, [-2.06, -1.38, 38.5], [-.12, -1.38, 38.5], GOLD);
      { const [x, y] = q(-2.2, 1.36, 2); block(p, -2.3, 1.26, -2.06, 1.46, 5, '#fbf4e0', '#d9ccab', '#b0a37f', 2); const Y = y - 5; p.box(x - 2.5, Y - 7, 5.5, 4, GOLD); p.box(x - 3.5, Y - 6.5, 1, 2, '#c49d3f'); p.box(x + 3, Y - 6.5, 1, 2, '#c49d3f'); p.box(x - .5, Y - 3, 1.5, 2, '#c49d3f'); p.box(x - 1.5, Y - 1, 3.5, 1, GOLD); p.box(x - 1.5, Y - 6.5, 1, 2.5, '#fff0b8') }
      for (let i = 0; i < 9; i++) { const [x, y] = q(-1.98 + i * .23, 1.42, 6); p.box(x, y - 1, 1.5, 1.5, CROWD[i % 6]) }
    },
    // Late-night lounge on the very top, with a sign you can read from the 14th.
    simulator(p, f) {
      const Z = 44.5; planks(p, -1.22, -1.02, .48, .66, Z, '#8a6a4c', '#6d5237', '#a98660'); block(p, -1.22, -1.02, -.3, -.42, 11, '#36454f', '#5d4a6b', '#463752', Z); pane(p, 'v', -.41, -1.12, -.4, Z + 2, Z + 9, { ...LIT, frame: '#2a2036', cols: 4, rows: 1, sill: '' }); pane(p, 'u', -.29, -.96, -.5, Z + 2, Z + 9, { ...LIT, frame: '#2a2036', cols: 2, rows: 1, sill: '' }); block(p, -1.28, -1.06, -.22, -.34, 1.5, '#4a5a64', '#e88cab', '#b4658a', Z + 11);
      table(p, .1, -.6, Z, '#8f6a9e', '#6a4a78'); person(p, .3, -.5, '#f1c14f', Z); person(p, -.08, -.4, '#7fe3c0', Z); table(p, -.7, .16, Z, '#8f6a9e', '#6a4a78'); person(p, -.94, .2, '#e2705a', Z); person(p, -.46, .3, '#f4efe0', Z); shrub(p, .3, .46, Z, 2.6, ['#e88cab', '#fff2f4']); rail(p, [-1.24, .68], [.5, .68], Z, 5, '#8d9da6', '#c4d0d4', 10); rail(p, [.5, .68], [.5, -1.04], Z, 5, '#66767f', '#9fb0b6', 9); lights(p, [-1.24, .68, Z + 13], [.5, .68, Z + 13], f, 11, 3); lights(p, [.5, .68, Z + 13], [.5, -1.04, Z + 13], f + 1, 10, 3); for (const [u, v] of [[-1.24, .68], [.5, .68], [.5, -1.04]]) { const [x, y] = q(u, v, Z); p.box(x, y - 13, 1, 13, '#5f6c73') }
      { const n = f === 3 ? '#f3a9c4' : '#ff8fbe', [x, y] = q(-.75, -.7, Z + 12.5); p.box(x - 7, y - 4, 1, 4, '#5f6c73'); p.box(x + 7, y - 1, 1, 4, '#5f6c73'); wall(p, 'v', -.7, -1.42, -.08, Z + 15, Z + 24, '#2a2036'); words(p, 'v', -.69, -1.32, Z + 22, 'LATE', n, 1) }
    },
    // Island green: the pond grows, and there's a bridge.
    par3(p, f) {
      const X = 6, Y = 7; p.oval(X, Y, 30, 12, '#5f9aa0'); p.oval(X, Y - .5, 28, 11, '#7fc3c6'); for (let i = 0; i < 14; i++) { const a = hash(i, 1, 291) * 6.283, x = X + Math.cos(a) * 22, y = Y + Math.sin(a) * 8.4; p.line(x + (f + i) % 3, y, x + 4 + (f + i) % 3, y, i % 2 ? '#d5f0ea' : '#a6dcd8') }
      ring(p, X + 6, Y + 1.5, 12, 5.6, ['#a9a492', '#8f8a7a', '#c8c4b2']); p.oval(X + 6, Y + .5, 12, 5.4, '#8cbf60'); p.oval(X + 6, Y, 9.6, 4.2, '#b6dd86'); p.oval(X + 5, Y - .5, 5, 2, '#cdeb9f'); p.box(X + 8, Y, 2, 1, '#3c5733'); p.line(X + 8, Y, X + 8, Y - 14, '#fdf8e6'); p.poly([[X + 9, Y - 14], [X + 15, Y - 12 + f % 2], [X + 9, Y - 9]], '#f1c14f');
      // The windmill again, now standing on its own little island.
      p.oval(-1, -.5, 9, 4, '#7fae57'); block(p, -.42, -.42, .02, .02, 11, '#d8c49a', '#e9d9b4', '#c5ab7c', 1); { const [x, y] = q(-.2, -.2, 13); p.poly([[x - 7, y], [x, y - 7], [x + 7, y], [x, y + 4]], '#b0573f'); for (let i = 0; i < 4; i++) { const a = (i + f / 4) * Math.PI / 2 + .3; p.line(x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, '#fbf6e6') } p.box(x - 1, y - 1, 2, 2, '#6d4a37') }
      for (let i = 0; i <= 12; i++) { const t = i / 12, x = mix(X + 17, X + 31, t), y = mix(Y + 1, Y + 4, t) - Math.sin(t * Math.PI) * 4; p.box(x, y, 1.5, 2.5, i % 2 ? '#b98a5c' : '#94683f'); p.box(x, y - 3.5, 1, .5, '#d8b280'); if (i % 3 === 0) p.box(x, y - 3.5, .5, 4, '#8a5c38') }
      { const x = X - 14, y = Y + 2; for (let i = 0; i < 12; i++) { const k = (i / 12 + f / 4) % 1, s = i % 3 - 1; p.box(x + s * k * 4, y - Math.sin(k * 3.1) * 12, 1, 1.5, i % 2 ? '#ffffff' : '#c9f0f0') } p.oval(x, y, 4, 1.4, '#c9f0f0') } person(p, .72, 1, '#e2705a', 1); { const [x, y] = q(-.75, 1.2, 1); p.oval(x, y, 11, 5, '#8cbf60'); p.oval(x, y, 9, 4, '#b6dd86'); p.box(x, y, 2, 1, '#3c5733'); p.line(x, y, x, y - 13, '#fdf8e6'); p.poly([[x + 1, y - 13], [x + 7, y - 11 + f % 2], [x + 1, y - 8]], '#df5b48') }
    },
    // Giant scoreboard, standing on the boxes.
    grandstand(p, f) {
      const v = -1.1, z = 66, a = -1.55, b = 1.55; for (const u of [-1.2, 0, 1.2]) { T(p, [u, v, 62], [u, v, z], '#5f6c73'); T(p, [u + .08, v, 62], [u + .08, v, z], '#3d4a51') } P3(p, [[b, v, z], [b, v - .16, z], [b, v - .16, z + 27], [b, v, z + 27]], '#12302a'); wall(p, 'v', v, a, b, z, z + 27, '#1f4539'); wall(p, 'v', v + .01, a + .08, b - .08, z + 2, z + 25, '#0f2a24'); wall(p, 'v', v + .02, a + .08, b - .08, z + 19.5, z + 25, '#2c5a4b'); words(p, 'v', v + .03, a + .22, z + 24, 'LEADERS', '#fff3c4', .9);
      for (let i = 0; i < 5; i++) { const h = z + 17 - i * 3.2; P3(p, [[a + .16, v + .03, h - 1.2], [a + .16 + 1 - i * .1, v + .03, h - 1.2], [a + .16 + 1 - i * .1, v + .03, h], [a + .16, v + .03, h]], i ? '#9fd8c4' : '#ffe39a'); for (let k = 0; k < 4; k++) { const n = a + 1.4 + k * .2; wall(p, 'v', v + .03, n, n + .12, h - 1.4, h + .4, (i + k + f) % 5 ? '#fffbe6' : '#f1c14f') } }
      { const [x, y] = q(b - .5, v + .04, z + 9.5); p.oval(x, y, 5.6, 5.8, '#16384a'); p.oval(x, y, 4.4, 4.6, '#fffdf6'); if (p.R > 1) for (let i = 0; i < 16; i++) p.box(x - 3 + hash(i, 1, 295) * 6, y - 3 + hash(i, 2, 295) * 6, 1, .5, '#d3dcd6') } T(p, [a, v, z + 27.5], [b, v, z + 27.5], GOLD); for (let i = 0; i < 16; i++) { const [x, y] = q(a + .06 + i * .2, v + .02, z + 27); p.box(x, y, 1, 1, (i + f) % 3 ? '#ffe39a' : '#ffffff') } for (const u of [a, b]) { const [x, y] = q(u, v, z + 27); p.line(x, y, x, y - 7, '#e9eef0'); p.poly([[x + 1, y - 7], [x + 6, y - 5.5 + f % 2], [x + 1, y - 4]], '#f1c14f') }
    },
    // Second pad: up on legs behind the first, with someone already on it.
    helipad(p, f) {
      const [x, y] = q(-.78, -1.02, 26); for (const [a, b] of [[-11, 3], [11, 3], [0, 6]]) { p.box(x + a - .5, y + b, 2, 22 - b * .6, '#7a868c'); p.box(x + a + 1, y + b, .5, 22 - b * .6, '#55616a') } p.line(x - 11, y + 8, x, y + 19, '#93a0a6'); p.line(x + 11, y + 8, x, y + 19, '#6d7a80');
      p.oval(x, y + 2, 19, 9, '#6d757a'); p.oval(x, y, 19, 9, '#c3c6bf'); p.oval(x, y, 17.4, 8.2, '#5f676a'); p.oval(x, y, 15.4, 7.2, '#f1c14f'); p.oval(x, y, 14, 6.5, '#5f676a'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; p.box(x + Math.cos(a) * 18, y + Math.sin(a) * 8.4, 1, 1, (i + f) % 3 ? '#7fc7a4' : '#d6ffe6') }
      shift(p, x + 1, y - 2, () => mini(p, f)); for (let i = 0; i < 8; i++) { const [X, Y] = q(-1.4 + i * .02, -.4 + i * .09, 24 - i * 3); p.box(X, Y, 4, .5, '#dfe5e2') }
    }
  };
  // A small blue helicopter, parked.
  function mini(p, f) { p.line(-6, 2, 6, 3, '#3b4658'); p.line(-3, -1, -4, 2, '#59646b'); p.line(3, -1, 4, 2, '#59646b'); p.poly([[5, -7], [19, -10], [19, -8], [6, -3]], '#2f6d8c'); p.poly([[17, -9], [20, -15], [22, -15], [20, -7]], '#4d8fae'); p.oval(0, -5, 8.6, 5, '#2f6d8c'); p.oval(-.5, -5.6, 8.6, 4.8, '#4d8fae'); p.poly([[-9, -5], [-6, -9], [-2, -10], [-2, -4.5]], '#c9edf4'); p.box(0, -9, 3.5, 4, '#a9dbe6'); p.line(-8, -4, 7, -3.5, '#fbf1da'); p.box(-1, -12, 2, 2.5, '#3b4658'); const w = [19, 13, 6, 13][f]; p.line(-w, -12.5, w, -12.5, '#3b4658') }

  const under = {
    // Stands for center court, behind the fence.
    courts(p, f) {
      for (const [u0, u1, long] of [[-2.5, .3, 1]]) for (let r = 3; r >= 0; r--) { const v = -1.2 - r * .2, h = 12 + r * 6; block(p, u0, v - .2, u1, v, h, '#d2d8d6', r % 2 ? '#8a959b' : '#7f8b92', '#69757d', 2); if (!window.FairArt.nobody()) for (let i = 0; i < 14; i++) { if (hash(i, r, 296) < .16) continue; const [x, y] = q(u0 + .1 + i * .2, v - .08, 2 + h), up = (i * 3 + r + f) % 4 === 0 ? 1 : 0; p.box(x - 1, y - 3 - up, 2.5, 3, CROWD[(i * 5 + r) % 6]); p.box(x - .5, y - 5 - up, 1.5, 2, i % 3 ? '#d9a57c' : '#8c5f45') } }
    }
  };
  // Extra room above the building for each level, in course pixels.
  const room = { bar: [2, 20], drivingRange: [4, 24], ballroom: [0, 8], spa: [0, 6], lodge: [0, 16], pool: [4, 18], courts: [22, 24], simulator: [16, 44], par3: [4, 6], grandstand: [6, 40], helipad: [10, 26] };
  function paint(kind, p, v, f) { if (v > 0) one[kind]?.(p, f); if (v > 1) two[kind]?.(p, f) }
  return { paint, under: (kind, p, v, f) => { if (v > 1) under[kind]?.(p, f) }, room, kinds: Object.keys(one) };
};
