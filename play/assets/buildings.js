(window.FairBuild||={})['assets/buildings.js']='sig9003';
/* Club buildings in full detail: real materials (stone, logs, shingles, columns), lit windows and people outside.
   Loaded before sprites.js, which passes in its isometric helpers and adds these painters to its own.
   Coordinates are tiles across (u runs down to the right, v down to the left) and course pixels up (z). A wall at a fixed v
   faces the viewer's left and is lit; a wall at a fixed u faces right and is in shade. p.R is 2 on the fine grid.
   Pixels don't blend, so shadows and steam use solid colors wherever they fall on a building. */
window.FairBuildings = kit => {
  'use strict';
  const { q, quad, edge, block, slab, person, parasol, hash } = kit;
  const mix = (a, b, t) => a + (b - a) * t, at3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const P3 = (p, pts, c) => p.poly(pts.map(a => q(...a)), c), E = (p, a, b, c) => p.line(...q(...a), ...q(...b), c, true), T = (p, a, b, c) => p.line(...q(...a), ...q(...b), c);
  // A wall is 'v' (faces left) or 'u' (faces right) at a fixed distance; n runs along it.
  const on = (side, at) => (n, z) => side === 'v' ? [n, at, z] : [at, n, z];
  const wall = (p, side, at, a, b, z0, z1, c) => { const w = on(side, at); P3(p, [w(a, z0), w(b, z0), w(b, z1), w(a, z1)], c) };
  // Rows of blocks, each its own shade: fieldstone, brick, limestone.
  function masonry(p, side, at, a, b, z0, z1, pal, h = 2.5, len = .2, seed = 1) {
    wall(p, side, at, a, b, z0, z1, pal[0]); if (p.R < 2) return;
    const w = on(side, at);
    for (let z = z0, r = 0; z < z1 - .6; z += h, r++) {
      const top = Math.min(z1, z + h - .5);
      for (let n = a - (r % 2 ? len / 2 : 0), i = 0; n < b - .01; i++) { const l = len * (.75 + hash(i, r, seed) * .5), s = Math.max(a, n), e = Math.min(b, n + l - .045); if (e - s > .03) P3(p, [w(s, z), w(e, z), w(e, top), w(s, top)], pal[1 + Math.floor(hash(i, r, seed + 7) * (pal.length - 1))]); n += l }
    }
  }
  // Boards or logs running along a wall.
  function boards(p, side, at, a, b, z0, z1, c, dark, light, h = 2) {
    wall(p, side, at, a, b, z0, z1, c); const w = on(side, at);
    for (let z = z0 + h; z < z1; z += p.R > 1 ? h : h * 2) { E(p, w(a, z), w(b, z), dark); if (p.R > 1 && light) E(p, w(a, z - .5), w(b, z - .5), light) }
  }
  // Upright slats.
  function slats(p, side, at, a, b, z0, z1, c, dark, step = .09) { wall(p, side, at, a, b, z0, z1, c); const w = on(side, at); if (p.R > 1) for (let n = a + step; n < b; n += step) E(p, w(n, z0), w(n, z1), dark) }
  // A roof plane from its eave (a to b) up to its ridge (d to c), in courses of shingles.
  function shingles(p, a, b, c, d, pal, rows, seed = 3, len = .17) {
    P3(p, [a, b, c, d], pal[1]); if (p.R < 2) { for (let r = 2; r < rows; r += 3) E(p, at3(a, d, r / rows), at3(b, c, r / rows), pal[0]); E(p, a, b, pal[0]); return }
    for (let r = 0; r < rows; r++) {
      const s = at3(a, d, r / rows), e = at3(b, c, r / rows), s2 = at3(a, d, (r + .55) / rows), e2 = at3(b, c, (r + .55) / rows), n = Math.max(1, Math.round(Math.hypot(e[0] - s[0], e[1] - s[1]) / len)), o = r % 2 ? .5 : 0;
      E(p, s, e, pal[0]);
      for (let i = -1; i < n + 1; i++) { const t0 = Math.max(0, (i + o) / n), t1 = Math.min(1, (i + o + .8) / n); if (t1 <= t0) continue; const k = hash(i, r, seed); if (k > .34) E(p, at3(s2, e2, t0), at3(s2, e2, t1), pal[k > .82 ? 3 : k > .56 ? 2 : 1]) }
    }
    E(p, a, b, pal[0]); E(p, d, c, pal[3]);
  }
  // A framed window with a glare and bars. o: frame, glass, lit, cols, rows, arch (height of the round top), sill.
  function pane(p, side, at, a, b, z0, z1, o = {}) {
    const w = on(side, at), F = o.frame || '#f6ecd2', G = o.glass || '#6f97a3', H = o.shine || '#a9cbd0', m = .055, up = o.arch || 0, hood = (n0, n1, z, k) => [w(n0, z), w(mix(n0, n1, .14), z + k * .62), w(mix(n0, n1, .34), z + k * .94), w(mix(n0, n1, .66), z + k * .94), w(mix(n0, n1, .86), z + k * .62), w(n1, z)];
    wall(p, side, at, a - m, b + m, z0 - .5, z1 + .5, F); if (up) P3(p, hood(a - m, b + m, z1, up + 1), F);
    wall(p, side, at, a, b, z0, z1, G); if (up) P3(p, hood(a, b, z1, up), G);
    if (p.R > 1) {
      const wd = b - a, hh = z1 - z0; P3(p, [w(a, z0 + hh * .55), w(a + wd * .5, z1), w(a, z1)], H); if (o.deep) wall(p, side, at, a, b, z0, z0 + hh * .22, o.deep);
      for (let i = 1; i < (o.cols || 2); i++) E(p, w(a + wd * i / (o.cols || 2), z0), w(a + wd * i / (o.cols || 2), z1 + up * .9), F);
      for (let i = 1; i < (o.rows || 2); i++) E(p, w(a, z0 + hh * i / (o.rows || 2)), w(b, z0 + hh * i / (o.rows || 2)), F); if (up) E(p, w(a, z1), w(b, z1), F);
      if (o.sill !== '') { T(p, w(a - .09, z0 - 1), w(b + .09, z0 - 1), o.sill || '#fff8e4'); E(p, w(a - .07, z0 - 1.5), w(b + .07, z0 - 1.5), o.under || '#a99d7e') }
    }
  }
  const LIT = { glass: '#f7cf7f', shine: '#ffeab4', deep: '#dda456' }, DAY = { glass: '#5f8894', shine: '#a5cdd2', deep: '#486f7c' };
  function pavers(p, u0, v0, u1, v1, z, step, c, seed = 5, pal) {
    for (let v = v0, r = 0; v < v1 - .01; v += step, r++) { E(p, [u0, v, z], [u1, v, z], c); if (p.R > 1) for (let u = u0 + (r % 2 ? step * .8 : 0), i = 0; u < u1; u += step * 1.6, i++) { if (u > u0) E(p, [u, v, z], [u, Math.min(v1, v + step), z], c); if (pal && hash(i, r, seed) > .62 && u + step * 1.5 < u1) quad(p, u + .02, v + .02, u + step * 1.52, Math.min(v1, v + step) - .03, pal[Math.floor(hash(i, r, seed + 3) * pal.length)], z) } }
  }
  function planks(p, u0, v0, u1, v1, z, c, dark, light, along = 'u', step = .12) {
    quad(p, u0, v0, u1, v1, c, z); if (p.R < 2) return;
    if (along === 'u') for (let v = v0 + step, r = 0; v < v1; v += step, r++) { E(p, [u0, v, z], [u1, v, z], dark); if (hash(r, 3, 8) > .5) E(p, [mix(u0, u1, hash(r, 1, 8) * .5), v - .05, z], [mix(u0, u1, .5 + hash(r, 2, 8) * .5), v - .05, z], light) }
    else for (let u = u0 + step, r = 0; u < u1; u += step, r++) { E(p, [u, v0, z], [u, v1, z], dark); if (hash(r, 3, 9) > .5) E(p, [u - .05, mix(v0, v1, hash(r, 1, 9) * .5), z], [u - .05, mix(v0, v1, .5 + hash(r, 2, 9) * .5), z], light) }
  }
  const GREEN = ['#3f6b3a', '#578a46', '#7aad57', '#a3cc70'];
  function shrub(p, u, v, z, r = 3, bloom, pal = GREEN) {
    const [x, y] = q(u, v, z); p.oval(x, y - r * .55, r * 1.1, r * .8, pal[0]); p.oval(x - .3, y - r * .85, r, r * .75, pal[1]); if (p.R < 2) { p.oval(x - 1, y - r * 1.1, r * .5, r * .35, pal[2]); if (bloom) p.dot(x, y - r, Array.isArray(bloom) ? bloom[0] : bloom); return }
    for (let i = 0; i < r * 9; i++) { const a = hash(i, u * 40 | 0, 21) * 6.283, d = Math.sqrt(hash(i, v * 40 | 0, 22)), X = x + Math.cos(a) * d * r * .95, Y = y - r * .8 + Math.sin(a) * d * r * .68, k = (y - Y) / r - (X - x) / r * .5; p.box(X, Y, .5 + (i % 3 ? .5 : 0), .5, pal[k > 1.1 ? 3 : k > .7 ? 2 : i % 2 ? 1 : 0]) }
    if (bloom) for (let i = 0; i < r * 2.2; i++) { const a = hash(i, u * 50 | 0, 31) * 6.283, d = Math.sqrt(hash(i, v * 50 | 0, 32)) * .85; p.box(x + Math.cos(a) * d * r, y - r * .85 + Math.sin(a) * d * r * .62, 1, 1, Array.isArray(bloom) ? bloom[i % bloom.length] : bloom) }
  }
  // A clipped cone in a pot.
  function topiary(p, u, v, z, h = 9, pot = '#c9835a') { block(p, u - .09, v - .09, u + .09, v + .09, 2.5, '#5d4a36', pot, '#9a5f3f', z); const [x, y] = q(u, v, z + 2.5); for (let i = 0; i < h * p.R; i++) { const k = i / p.R, w = 2.8 * (1 - k / h) + .3; p.box(x - w, y - k - 1 / p.R, w * 2, 1 / p.R, GREEN[1]); p.box(x - w, y - k - 1 / p.R, w * .7, 1 / p.R, GREEN[2]); p.box(x + w * .4, y - k - 1 / p.R, w * .6, 1 / p.R, GREEN[0]) } }
  function hedge(p, u0, v0, u1, v1, z, h, bloom) { block(p, u0, v0, u1, v1, h, GREEN[2], GREEN[1], GREEN[0], z); if (p.R < 2) return; const n = Math.round((u1 - u0 + v1 - v0) * 26); for (let i = 0; i < n; i++) { const [x, y] = q(mix(u0, u1, hash(i, 1, 41)), mix(v0, v1, hash(i, 2, 41)), z + h); p.box(x, y, .5, .5, i % 3 ? GREEN[3] : GREEN[1]); if (bloom && i % 5 === 0) p.box(x, y - .5, 1, 1, Array.isArray(bloom) ? bloom[i % bloom.length] : bloom) } }
  function lamp(p, u, v, z, h = 9, c = '#3f4a4a', on = true) { const [x, y] = q(u, v, z); p.line(x, y, x, y - h, c); p.box(x - 1, y - h - 2.5, 2.5, 2.5, on ? '#ffe9a6' : '#cfd8d2'); p.box(x - 1.5, y - h - 3, 3.5, .5, c); p.box(x - .5, y - h - 3.5, 1.5, .5, c) }
  function rail(p, a, b, z, h, post, bar, n = 5) { for (let i = 0; i <= n; i++) { const [u, v] = [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]; T(p, [u, v, z], [u, v, z + h], post) } T(p, [...a, z + h], [...b, z + h], bar); if (p.R > 1) E(p, [...a, z + h * .5], [...b, z + h * .5], bar) }
  // Smoke or steam that drifts up over four frames, in solid colors.
  function puffs(p, x, y, f, c = ['#eef1ec', '#dfe6e2', '#f7f9f5'], n = 4, rise = 4.5, r0 = 1) { for (let i = 0; i < n; i++) { const k = i + f / 4; p.oval(x + Math.sin(k * 1.5) * 1.6 + k * .9, y - k * rise, r0 + k * .55, r0 * .7 + k * .4, c[i % c.length]) } }
  function table(p, u, v, z, cloth = '#f7f1df', edgeC = '#cdbf9c') { const [x, y] = q(u, v, z); p.line(x, y, x, y - 4, '#6d5a45'); p.oval(x, y - 4, 3.4, 1.7, edgeC); p.oval(x, y - 4.5, 3.4, 1.7, cloth); if (p.R > 1) { p.box(x - 1.5, y - 6, .5, 1.5, '#dff0ee'); p.box(x + 1, y - 5.5, .5, 1, '#e9b64c'); p.box(x, y - 6.5, 1, 1, '#d9718a'); p.box(x, y - 5.5, .5, 1, GREEN[1]) } }
  function lights(p, a, b, f, n = 9, sag = 4) { let last = null; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = q(...at3(a, b, t)), Y = y + Math.sin(t * Math.PI) * sag; if (last && p.R > 1) p.line(...last, x, Y, '#5a5346', true); last = [x, Y]; if (i && i < n) p.box(x - .5, Y, 1, 1.5, (i + f) % 4 ? '#ffe39a' : '#fffbe6') } }
  // Small capitals that sit flat on a wall.
  const LETTERS = { A: '75755', B: '75757', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', R: '75765', S: '34216', T: '72222', U: '55557', V: '55522', W: '55775', ' ': '00000', 1: '26227', 0: '75557', 5: '74617', 2: '61247' };
  function words(p, side, at, n, z, text, c, s = 1) { const w = on(side, at), [x0, y0] = q(...w(n, z)), dir = side === 'v' ? .5 : -.5; let x = 0; for (const ch of text) { const g = LETTERS[ch] || LETTERS[' ']; for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) if (+g[r] >> (2 - i) & 1) p.box(x0 + (x + i) * s, y0 + r * s + Math.floor((x + i) * s * dir * p.R) / p.R, s, s, c); x += ch === ' ' ? 2 : 4 } }

  /* ---- Grand ballroom: limestone, a columned porch, a slate mansard and a copper dome. ---- */
  function ballroom(p, v, f) {
    slab(p, 1.5, 1.5, '#e6dcc2', '#bbad8a', '#9f9272'); pavers(p, -1.5, -1.5, 1.5, 1.5, 2, .25, '#d5c9a9', 5, ['#ece4cd', '#dcd0b1']);
    const U0 = -1.22, U1 = .95, V0 = -1.3, V1 = .5, S = ['#e2d5b5', '#f3e9d0', '#efe3c6', '#f7efdb'], D = ['#bfb08a', '#d2c4a0', '#cabb95', '#d9ccab'];
    hedge(p, 1.12, -1.38, 1.38, .72, 2, 3.5, ['#e88cab', '#f7c2d0']);
    block(p, U0 - .05, V0, U1 + .05, V1 + .05, 3, '#cfc2a0', '#d8ccab', '#b0a37f', 2);
    masonry(p, 'v', V1, U0, U1, 5, 27, S, 3, .3, 3); masonry(p, 'u', U1, V0, V1, 5, 27, D, 3, .3, 4);
    // Pilasters and tall arched windows, warm from the chandeliers inside.
    for (const n of [-1.18, -.76, .5, .86]) { wall(p, 'v', V1 + .02, n, n + .09, 5, 26, '#fdf7e6'); E(p, [n + .09, V1 + .02, 5], [n + .09, V1 + .02, 26], '#cbbd98') }
    for (const n of [-1.26, -.82, -.38, .06, .41]) { wall(p, 'u', U1 + .02, n, n + .08, 5, 26, '#e2d6b6'); E(p, [U1 + .02, n, 5], [U1 + .02, n, 26], '#a99b75') }
    const warm = i => ({ ...LIT, glass: (i + f) % 4 ? '#f7cf7f' : '#fbd98f', cols: 2, rows: 4, arch: 3 });
    pane(p, 'v', V1 + .02, -1.03, -.82, 8, 19, warm(0)); pane(p, 'v', V1 + .02, .64, .82, 8, 19, warm(1));
    for (let i = 0; i < 4; i++) pane(p, 'u', U1 + .02, -1.1 + i * .43, -.89 + i * .43, 8, 19, { ...warm(i + 2), frame: '#e9ddbd', sill: '#eee3c5' });
    // Cornice, dentils and a balustrade.
    const C0 = U0 - .1, C1 = U1 + .1, B1 = V1 + .1;
    wall(p, 'v', B1, C0, C1, 26, 29, '#fbf4e0'); wall(p, 'u', C1, V0, B1, 26, 29, '#d8caa6'); quad(p, C0, V0, C1, B1, '#cfc2a0', 29);
    if (p.R > 1) { for (let n = C0 + .05; n < C1; n += .09) { const [x, y] = q(n, B1, 27); p.box(x, y, .5, 1, '#c3b48d') } for (let n = V0 + .05; n < B1; n += .09) { const [x, y] = q(C1, n, 27); p.box(x, y, .5, 1, '#ab9c74') } }
    E(p, [C0, B1, 25.5], [C1, B1, 25.5], '#b5a680'); E(p, [C1, V0, 25.5], [C1, B1, 25.5], '#968860');
    // Slate mansard with round windows, then the flat top.
    const N = ['#3d5268', '#4d647b', '#5c748b', '#7990a4'], I = .3, Z = 39;
    shingles(p, [C0 + .06, B1 - .06, 29], [C1 - .06, B1 - .06, 29], [C1 - I - .06, B1 - I - .06, Z], [C0 + I, B1 - I - .06, Z], N, 6, 3, .14);
    shingles(p, [C1 - .06, B1 - .06, 29], [C1 - .06, V0, 29], [C1 - I - .06, V0 + I, Z], [C1 - I - .06, B1 - I - .06, Z], ['#2f4256', '#3e5367', '#4a6076', '#5f768b'], 6, 4, .14);
    quad(p, C0 + I, V0 + I, C1 - I - .06, B1 - I - .06, '#7b8f9d', Z); T(p, [C0 + I, B1 - I - .06, Z + .5], [C1 - I - .06, B1 - I - .06, Z + .5], '#e8c668'); T(p, [C1 - I - .06, B1 - I - .06, Z + .5], [C1 - I - .06, V0 + I, Z + .5], '#c49d3f');
    for (const n of [-.98, .62]) { const [x, y] = q(n, B1 - .16, 32.5); p.oval(x, y, 2, 2.5, '#f6ecd2'); p.oval(x, y, 1.2, 1.7, '#f7cf7f') } for (const n of [-.85, -.4, .05]) { const [x, y] = q(C1 - .16, n, 32.5); p.oval(x, y, 2, 2.5, '#d9ccab'); p.oval(x, y, 1.2, 1.7, '#e9bb67') }
    { // The dome: a lit drum, copper ribs and a gold lantern.
      const [x, y] = q(-.13, -.42, Z), K = 1 / p.R; p.oval(x, y, 10.6, 5.1, '#66798a'); for (let i = 0; i <= 5.5; i += K) p.oval(x, y - i, 9.2, 4.4, i > 4.6 ? '#fbf4e0' : '#e9ddbd');
      for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14); p.box(x - Math.cos(a) * 8.8 - .5, y + Math.sin(a) * 4.2 - 4.8, 1.2, 3.6, i % 2 ? '#f7cf7f' : '#fbf4e0') } p.oval(x, y - 6, 10, 4.8, '#c4b58d'); p.oval(x, y - 6.5, 9.7, 4.6, '#fbf4e0');
      const M = ['#3f7f72', '#57998a', '#79b8a7', '#b4decf'], H = 9.5; for (let h = 0; h < H; h += K) { const r = Math.sqrt(1 - (h / H) ** 2), Y = y - 7 - h; p.oval(x, Y, 8.8 * r, 4.1 * r, M[1]); for (let i = 0; i < 26; i++) { const a = Math.PI * (i + .5) / 26, X = x - Math.cos(a) * 8.8 * r, rib = i % 4 === 1; p.box(X - .3, Y + Math.sin(a) * 4.1 * r - .4, .8, K + .4, rib ? M[0] : a < .55 ? M[1] : a < 1.05 ? M[a < .8 ? 2 : 3] : a < 1.5 ? M[2] : a > 2.3 ? M[0] : M[1]) } }
      p.oval(x, y - 16.3, 2.6, 1.3, '#c49d3f'); p.box(x - 1.2, y - 20.5, 3, 4, '#fbf4e0'); p.box(x - .3, y - 20, 1.2, 3.2, '#f7cf7f'); p.oval(x + .2, y - 21, 2.2, 1.4, '#c49d3f'); p.oval(x, y - 21.5, 1.7, 1.2, '#efcf73'); p.line(x, y - 21.5, x, y - 25.5, '#efcf73'); p.box(x - .5, y - 26.5, 1.5, 1.5, '#fff0b8');
    }
    // The porch: steps, doors, four columns and a pediment.
    for (let i = 0; i < 3; i++) block(p, -.66, V1, .44, 1.32 - i * .1, 1.2, '#f3ead3', '#dccfac', '#b9ab86', 2 + i * 1.2);
    wall(p, 'v', V1 + .03, -.62, .4, 5, 20, '#d9ccab'); pane(p, 'v', V1 + .04, -.24, .04, 6, 16.5, { ...LIT, cols: 2, rows: 3, arch: 2.5, frame: '#8a6040', sill: '' }); for (const n of [-.55, .2]) pane(p, 'v', V1 + .04, n, n + .14, 7, 15, { ...LIT, cols: 1, rows: 3, sill: '' });
    P3(p, [[-.22, V1 + .1, 5.7], [.02, V1 + .1, 5.7], [.02, 1.12, 5.7], [-.22, 1.12, 5.7]], '#7d5a8c'); P3(p, [[-.22, 1.12, 5.7], [.02, 1.12, 5.7], [.02, 1.42, 2.1], [-.22, 1.42, 2.1]], '#8f6a9e'); E(p, [-.22, V1 + .1, 5.8], [-.22, 1.12, 5.8], '#e8c668'); E(p, [.02, V1 + .1, 5.8], [.02, 1.12, 5.8], '#e8c668');
    shingles(p, [-.74, 1.06, 21.5], [-.11, 1.06, 28], [-.11, V1 - .1, 28], [-.74, V1 - .1, 21.5], N, 3, 6); shingles(p, [.52, 1.06, 21.5], [.52, V1 - .1, 21.5], [-.11, V1 - .1, 28], [-.11, 1.06, 28], ['#2f4256', '#3e5367', '#4a6076', '#5f768b'], 4, 7);
    for (const n of [-.62, -.32, .02, .34]) { const [x, y] = q(n, 1, 5.6); p.box(x - 1, y - 13.5, 2.5, 13.5, '#fdf7e6'); p.box(x + .5, y - 13.5, 1, 13.5, '#d3c6a2'); p.box(x - 1.5, y - 1, 3.5, 1.5, '#efe3c6'); p.box(x - 1.5, y - 14, 3.5, 1, '#fffaf0') }
    wall(p, 'v', 1.06, -.72, .5, 18.5, 21.5, '#fbf4e0'); wall(p, 'u', .5, V1, 1.06, 18.5, 21.5, '#cdbf99'); E(p, [-.72, 1.07, 19], [.5, 1.07, 19], '#c3b48d');
    P3(p, [[-.76, 1.07, 21.5], [.54, 1.07, 21.5], [-.11, 1.07, 28.5]], '#fffaf0'); P3(p, [[-.56, 1.08, 22.4], [.34, 1.08, 22.4], [-.11, 1.08, 26.8]], '#d9ccab'); { const [x, y] = q(-.11, 1.08, 24); p.oval(x, y, 1.6, 1.3, '#e8c668') }
    // Out front: clipped trees, roses, cocktail tables and a couple having the best day of their lives.
    topiary(p, -.86, .98, 2, 10, '#d8cba8'); topiary(p, .68, .98, 2, 10, '#d8cba8'); hedge(p, -1.42, .66, -.98, .84, 2, 3, ['#e88cab', '#fff2f4']); hedge(p, .78, .66, 1.06, .84, 2, 3, ['#e88cab', '#fff2f4']);
    lamp(p, -1.4, 1.38, 2, 10, '#3d4f5c'); lamp(p, 1.42, .98, 2, 10, '#3d4f5c'); table(p, .95, 1.22, 2, '#fffaf0'); table(p, -1.2, 1.12, 2, '#fffaf0'); person(p, 1.2, 1.12, '#8f6a9e'); person(p, .74, 1.34, '#e6a04c'); person(p, -1.36, .98, '#4d7f93');
    person(p, .05, 1.36, '#2b303a'); if (!window.FairArt.nobody()) { const [x, y] = q(-.12, 1.38, 2); p.poly([[x - 1, y - 6], [x + 1, y - 6], [x + 3, y], [x - 3, y]], '#fffdf6'); p.box(x + 1, y - 4, 1, 4, '#e3dccb'); p.box(x - .5, y - 9, 1.5, 2.5, '#d9a57c'); p.box(x - 1, y - 9.5, 2.5, 1, '#6b4a30'); p.box(x - 1.5, y - 9, 1, 4, '#fffdf6'); p.box(x + 1, y - 5, 1.5, 1.5, '#e88cab') }
  }

  /* ---- Lakeside spa: cedar slats, a tiered roof, a steaming stone pool and a barrel sauna. ---- */
  function spa(p, v, f) {
    slab(p, 1.5, 1.5, '#dcd3bc', '#aea285', '#93886c'); pavers(p, -1.5, -1.5, 1.5, 1.5, 2, .3, '#cbc0a4', 7, ['#e4dcc7', '#d2c7ac']); planks(p, -1.46, .06, 1.44, .36, 2.2, '#b98a5c', '#94683f', '#d0a273');
    const U0 = -1.3, U1 = .95, V0 = -1.35, V1 = -.02;
    block(p, U0, V0, U1, V1, 15, '#cfc6ae', '#f5f0e3', '#d6cdb7', 2);
    slats(p, 'v', V1 + .01, U0, -.86, 3, 17, '#c08d5a', '#9a6a3f'); slats(p, 'v', V1 + .01, .5, U1, 3, 17, '#c08d5a', '#9a6a3f'); slats(p, 'u', U1 + .01, -.42, V1, 3, 17, '#a47447', '#7f5531');
    // Sliding glass along the pool, with plants and warm lamps behind it.
    for (let i = 0; i < 4; i++) pane(p, 'v', V1 + .02, -.8 + i * .32, -.53 + i * .32, 4, 15, { frame: '#6d5237', glass: i === 1 ? '#f3d696' : '#8fb9b4', shine: i === 1 ? '#fff0c4' : '#c9e3dc', deep: i === 1 ? '#d9b068' : '#5f8f7e', cols: 1, rows: 1, sill: '' });
    for (const n of [-1.18, -.8]) pane(p, 'u', U1 + .02, n, n + .26, 6, 14, { frame: '#6d5237', glass: '#f0cd86', shine: '#ffe9b4', cols: 2, rows: 2, sill: '#cdb58c' });
    wall(p, 'v', V1 + .02, -1.16, -.98, 3, 13, '#5a4431'); { const [x, y] = q(-1.01, V1 + .03, 8); p.box(x, y, .5, 1.5, '#e8c668') }
    // Two tiers of roof with a row of clerestory windows between them.
    const G = ['#5d7d70', '#729384', '#86a797', '#a9c5b3'], K = ['#46645a', '#5a7a6d', '#6b8b7d', '#86a595'], R0 = U0 - .17, R1 = U1 + .17, S1 = V1 + .2, B0 = V0 - .08;
    wall(p, 'v', V1 + .02, U0, U1, 16, 17.5, '#a89a7c'); wall(p, 'u', U1 + .02, V0, V1, 16, 17.5, '#8b7f64');
    shingles(p, [R0, S1, 17], [R1, S1, 17], [R1 - .55, S1 - .5, 24], [R0 + .55, S1 - .5, 24], G, 6, 11); shingles(p, [R1, S1, 17], [R1, B0, 17], [R1 - .55, B0 + .45, 24], [R1 - .55, S1 - .5, 24], K, 6, 12);
    T(p, [R0, S1, 16.5], [R1, S1, 16.5], '#c49a68'); T(p, [R1, S1, 16.5], [R1, B0, 16.5], '#94683f'); T(p, [R1, S1, 17], [R1 - .55, S1 - .5, 24], '#a9c5b3');
    const a = R0 + .62, b = R1 - .62, c = B0 + .5, d = S1 - .57; block(p, a, c, b, d, 4, '#cfc6ae', '#e9dfc8', '#c0b597', 23.5);
    if (p.R > 1) { for (let n = a + .06; n < b - .1; n += .16) wall(p, 'v', d + .01, n, n + .1, 24.6, 26.8, '#f7cf7f'); for (let n = c + .06; n < d - .1; n += .16) wall(p, 'u', b + .01, n, n + .1, 24.6, 26.8, '#e3b45f') }
    const m = (c + d) / 2 - .02; shingles(p, [a - .16, d + .16, 27], [b + .16, d + .16, 27], [b - .18, m, 34], [a + .18, m, 34], G, 5, 13); shingles(p, [b + .16, d + .16, 27], [b + .16, c - .12, 27], [b - .18, m, 34], [b - .18, m, 34], K, 5, 14); T(p, [a + .18, m, 34.5], [b - .18, m, 34.5], '#d8c08c'); T(p, [b + .16, d + .16, 27], [b - .18, m, 34], '#a9c5b3');
    person(p, -.95, .2, '#fffdf6');
    // The stone pool, with bathers up to their shoulders and steam coming off it.
    quad(p, -1.32, .46, .3, 1.36, '#a7a08c', 2.2); quad(p, -1.2, .55, .19, 1.26, '#3f9a9c', 2.2); quad(p, -1.12, .68, .19, 1.26, '#55b4b2', 2.2); if (p.R > 1) { quad(p, -1.02, .84, .13, 1.22, '#6cc6c0', 2.2); for (let i = 0; i < 11; i++) { const [x, y] = q(-1.05 + hash(i, 1, 61) * 1.05, .66 + hash(i, 2, 61) * .5, 2.2); p.line(x + (f + i) % 3 * .5, y, x + 2 + (f + i) % 3 * .5, y, (i + f) % 2 ? '#d9f3ec' : '#9adbd3', true) } }
    const stone = (u, w, r) => { const [x, y] = q(u, w, 2.2); p.oval(x, y, r, r * .6, '#7f7a6b'); p.oval(x - .3, y - .6, r * .85, r * .5, '#a9a492'); p.oval(x - .7, y - 1, r * .4, r * .22, '#c8c4b2') };
    for (let i = 0; i < 11; i++) stone(-1.3 + i * .158, .48 + (i % 2) * .03, 1.7 + hash(i, 1, 62) * .9); for (let i = 0; i < 6; i++) stone(-1.31, .6 + i * .145, 1.7 + hash(i, 2, 62) * .8); for (let i = 0; i < 6; i++) stone(.27, .6 + i * .145, 1.6 + hash(i, 3, 62) * .9);
    if (!window.FairArt.nobody()) for (const [u, w, h, sk] of [[-.72, .86, '#6b4a30', '#d9a57c'], [-.2, .98, '#c49a5a', '#e8ba89']]) { const [x, y] = q(u, w, 2.2); p.oval(x + .3, y + .3, 2.4, 1, '#d9f3ec'); p.box(x - 1, y - 1.5, 2.5, 1.5, sk); p.box(x - .5, y - 3.5, 1.5, 2, sk); p.box(x - .5, y - 4.5, 1.5, 1, h) }
    for (let i = 0; i < 11; i++) stone(-1.3 + i * .158, 1.33 + (i % 2) * .03, 1.8 + hash(i, 4, 62) * .9);
    { const [x, y] = q(-.98, .8, 6); puffs(p, x, y, f, ['#e4f1ec', '#d3e6e0'], 2, 2.6, .5); const [X, Y] = q(-.05, .74, 5); puffs(p, X, Y, (f + 2) % 4, ['#e4f1ec', '#d3e6e0'], 2, 2.6, .5) }
    // Barrel sauna, end on, with iron hoops and a stovepipe.
    { const cx = .88, r = .29, zc = 8.6, hz = 6.2, ring = (w, k = 1) => Array.from({ length: 16 }, (_, i) => { const t = i / 16 * Math.PI * 2; return [cx + Math.cos(t) * r * k, w, zc + Math.sin(t) * hz * k] });
      for (const w of [.5, 1.05]) block(p, cx - .2, w - .05, cx + .2, w + .05, 2, '#6d5237', '#6d5237', '#4f3a26', 2);
      for (let w = .42; w <= 1.16; w += .02) { const hoop = Math.abs(w - .54) < .025 || Math.abs(w - 1.04) < .025; P3(p, ring(w), hoop ? '#4d5557' : Math.round(w * 50) % 5 ? '#a9713f' : '#8f5c30') } 
      if (p.R > 1) for (let i = 0; i < 7; i++) { const t = -.35 + i * .36; E(p, [cx + Math.cos(t) * r, .42, zc + Math.sin(t) * hz], [cx + Math.cos(t) * r, 1.16, zc + Math.sin(t) * hz], i > 4 ? '#c48d55' : '#865428') }
      P3(p, ring(1.18), '#8f5c30'); P3(p, ring(1.18, .88), '#c9965d'); wall(p, 'v', 1.19, cx - .1, cx + .1, 3.4, 12.4, '#8a5a33'); wall(p, 'v', 1.2, cx - .06, cx + .06, 8, 11.4, '#f7cf7f'); if (p.R > 1) for (const n of [-.2, -.15, .15, .2]) E(p, [cx + n, 1.19, 5], [cx + n, 1.19, 12], '#a9743f');
      const [x, y] = q(cx - .05, .6, 14); p.line(x, y, x, y - 5, '#4d5557'); p.box(x - 1.5, y - 6, 3, 1, '#3a4142'); puffs(p, x, y - 8, f, ['#d9dfda', '#c5cec9'], 2, 3, .5) }
    // Bamboo, a stone lantern, a towel rack and somebody in a robe with nowhere to be.
    for (const [u, w] of [[1.28, -1.3], [1.36, -1.1], [1.24, -.98], [1.38, -.86]]) { const [x, y] = q(u, w, 2), h = 17 + hash(u * 10 | 0, 2, 63) * 6; p.line(x, y, x, y - h, '#8fa84e'); for (let k = 4; k < h; k += 3) { p.box(x - .5, y - k, 1.5, .5, '#6f8a3a'); if (k > 6) { p.line(x, y - k, x + (k % 2 ? 3 : -3), y - k - 1, '#7fb04f', true); p.line(x, y - k, x + (k % 2 ? -2 : 3), y - k + 1, '#a3cc70', true) } } }
    shrub(p, 1.28, .22, 2, 2.8); shrub(p, -1.4, .2, 2, 2.6, '#f3f0e2'); { const [x, y] = q(.42, 1.28, 2); p.box(x - 1.5, y - 1, 3.5, 1, '#8b867a'); p.box(x - .5, y - 4, 1.5, 3, '#a9a492'); p.box(x - 1.5, y - 6.5, 3.5, 2.5, '#ffe9a6'); p.box(x - 2.5, y - 7.5, 5.5, 1, '#8b867a'); p.box(x - .5, y - 8.5, 1.5, 1, '#8b867a') }
    { const [x, y] = q(1.36, .58, 2); p.box(x - 2, y - 7, .5, 7, '#6d5237'); p.box(x + 2, y - 7, .5, 7, '#6d5237'); p.box(x - 2, y - 7, 4.5, .5, '#6d5237'); p.box(x - 1.5, y - 6.5, 1.5, 4, '#fffdf6'); p.box(x + .5, y - 6.5, 1.5, 3.5, '#9adbd3') }
    person(p, 1.24, 1.32, '#fffdf6');
  }

  /* ---- Golf lodge: fieldstone and logs under a steep shingle roof, with a fire going outside. ---- */
  function lodge(p, v, f) {
    slab(p, 1.5, 1.5, '#cbbf9f', '#9d9172', '#847858'); pavers(p, -1.5, -1.5, 1.5, 1.5, 2, .27, '#b5a986', 9, ['#d6cbae', '#bdb190', '#c4b898']);
    const U0 = -1.2, U1 = .95, V0 = -1.3, V1 = .38, ST = ['#7d776a', '#a49d8c', '#938c7c', '#b5ae9c', '#8a8069'], SD = ['#5f5a50', '#817b6d', '#736d60', '#8d8778', '#6c6453'], RF = ['#4a372f', '#5e473b', '#6f5546', '#8a6c58'], RD = ['#3b2b25', '#4c392f', '#594438', '#6d5445'];
    masonry(p, 'v', V1, U0, U1, 2, 14, ST, 2.5, .17, 21); masonry(p, 'u', U1, V0, V1, 2, 14, SD, 2.5, .17, 22);
    // Logs upstairs, with the ends crossing at the corner.
    boards(p, 'v', V1, U0, U1, 14, 27, '#b98350', '#8a5a33', '#cf9c66', 2); boards(p, 'u', U1, V0, V1, 14, 27, '#99683c', '#6f4726', '#ab784a', 2);
    const VM = -.46, ZR = 45; P3(p, [[U1, V0, 27], [U1, V1, 27], [U1, VM, ZR]], '#99683c'); if (p.R > 1) for (let z = 29; z < ZR - 1; z += 2) { const k = (z - 27) / (ZR - 27); E(p, [U1, mix(V0, VM, k), z], [U1, mix(V1, VM, k), z], '#6f4726') }
    if (p.R > 1) for (let z = 15; z < 27; z += 2) { const [x, y] = q(U1 + .03, V1 + .03, z); p.oval(x, y, 1, .8, '#d9ad78'); p.dot(x, y, '#a9743f') }
    T(p, [U0, V1 + .01, 14], [U1, V1 + .01, 14], '#6b4527'); T(p, [U1 + .01, V0, 14], [U1 + .01, V1, 14], '#503218');
    for (const n of [-1.08, -.78, .5]) pane(p, 'v', V1 + .02, n, n + .2, 5, 11, { ...LIT, frame: '#6b4527', sill: '#c9c2ae' }); for (const n of [-1.08, .46]) pane(p, 'v', V1 + .02, n, n + .28, 17, 23.5, { ...LIT, frame: '#6b4527', cols: 2, rows: 2, sill: '#8a5a33' });
    // Shaded side: suites with a balcony each, and an attic window.
    for (const n of [-1.12, -.62, -.12]) { pane(p, 'u', U1 + .02, n, n + .26, 5, 11, { ...DAY, frame: '#503218', sill: '#9c9584' }); pane(p, 'u', U1 + .02, n, n + .26, 16, 24, { ...LIT, glass: '#e9b75f', shine: '#ffdc92', frame: '#503218', rows: 1, sill: '' }) }
    pane(p, 'u', U1 + .02, -.58, -.34, 30, 35, { ...LIT, glass: '#e9b75f', frame: '#503218', arch: 2, sill: '' });
    P3(p, [[U1, V0 + .02, 14.5], [U1, V1 - .02, 14.5], [U1 + .24, V1 - .02, 14.5], [U1 + .24, V0 + .02, 14.5]], '#8a5a33'); wall(p, 'u', U1 + .24, V0 + .02, V1 - .02, 13, 14.5, '#5c3a1f'); rail(p, [U1 + .24, V0 + .02], [U1 + .24, V1 - .02], 14.5, 5, '#6b4527', '#b98350', 14);
    for (const n of [V0 + .04, -.46, V1 - .04]) T(p, [U1 + .22, n, 2], [U1 + .22, n, 13], '#5c3a1f'); for (const n of [-1, -.2]) { const [x, y] = q(U1 + .24, n, 15); p.box(x - 1, y - 4, 2.5, 1.5, GREEN[1]); p.box(x - .5, y - 4.5, 1, 1, '#e6784f'); p.box(x + 1, y - 4, 1, 1, '#f1c14f') }
    // The big roof, a pair of dormers and the entrance gable.
    const O = .16; P3(p, [[U1, V0, 26], [U1, VM, ZR], [U1 + O, VM, ZR + 1], [U1 + O, V0 - .1, 24]], '#3d2a1e'); shingles(p, [U0 - O, V1 + O, 24], [U1 + O, V1 + O, 24], [U1 + O, VM, ZR + 1], [U0 - O, VM, ZR + 1], RF, 11, 23, .15);
    P3(p, [[U1 + O, V1 + O, 24], [U1 + O, V1 + O, 22.4], [U1 + O, VM, ZR - .6], [U1 + O, V0 - .1, 24], [U1 + O, V0 - .1, 25.6], [U1 + O, VM, ZR + 1]], '#c49a68'); T(p, [U0 - O, V1 + O, 23.5], [U1 + O, V1 + O, 23.5], '#c49a68');
    for (const n of [-1, .5]) { const w = .15, z0 = 28, z1 = 34, D = .2; shingles(p, [n + w + .07, D + .05, z0 + 5], [n + w + .07, D - .42, z0 + 5], [n, D - .42, z0 + 9.5], [n, D + .05, z0 + 9.5], RD, 3, 24); wall(p, 'v', D, n - w, n + w, z0 - 1, z1, '#b98350'); P3(p, [[n - w, D, z1], [n + w, D, z1], [n, D, z1 + 3.5]], '#b98350'); pane(p, 'v', D + .01, n - .09, n + .09, z0 + .5, z1 - .8, { ...LIT, frame: '#f0dfb7', rows: 2, sill: '' }) }
    const GV = .74, g0 = -.52, g1 = .3, gm = -.11; masonry(p, 'v', GV, g0, g1, 2, 7, ST, 2.5, .17, 26); wall(p, 'u', g1, V1, GV, 2, 24, '#99683c'); masonry(p, 'u', g1, V1, GV, 2, 7, SD, 2.5, .17, 27);
    boards(p, 'v', GV, g0, g1, 7, 24, '#c28c57', '#8a5a33', '#d8a873', 2); P3(p, [[g0, GV, 24], [g1, GV, 24], [gm, GV, 37]], '#c28c57');
    P3(p, [[g0 + .13, GV + .01, 18], [g1 - .13, GV + .01, 18], [g1 - .13, GV + .01, 24], [gm, GV + .01, 32.5], [g0 + .13, GV + .01, 24]], '#f7cf7f'); if (p.R > 1) { P3(p, [[g0 + .13, GV + .01, 21], [gm - .06, GV + .01, 30.5], [g0 + .13, GV + .01, 24]], '#ffeab4'); for (const n of [gm - .13, gm, gm + .13]) E(p, [n, GV + .02, 18], [n, GV + .02, n === gm ? 32 : 28], '#6b4527'); E(p, [g0 + .13, GV + .02, 23.5], [g1 - .13, GV + .02, 23.5], '#6b4527') }
    wall(p, 'v', GV + .01, -.27, .05, 2.5, 15, '#5c3a1f'); wall(p, 'v', GV + .02, -.24, .02, 3, 14.2, '#8a5a33'); E(p, [-.11, GV + .02, 3], [-.11, GV + .02, 14], '#503218'); for (const n of [-.21, -.08]) wall(p, 'v', GV + .03, n, n + .07, 9, 13, '#f7cf7f'); 
    shingles(p, [g1 + .13, GV + .14, 21.5], [g1 + .13, V1 - .1, 21.5], [gm, V1 - .46, 39], [gm, GV + .14, 39], RD, 8, 28);
    P3(p, [[g0 - .13, GV + .15, 21.5], [g0 - .13, GV + .15, 19.8], [gm, GV + .15, 37.2], [g1 + .13, GV + .15, 19.8], [g1 + .13, GV + .15, 21.5], [gm, GV + .15, 39]], '#e0b985'); T(p, [gm, GV + .15, 35], [gm, GV + .15, 38], '#8a5a33'); T(p, [g0 + .06, GV + .15, 25.5], [g1 - .06, GV + .15, 25.5], '#8a5a33');
    // Chimney, with a real fire under it.
    block(p, .45, -.72, .75, -.44, 21, '#b5ae9c', '#a49d8c', '#736d60', 36); if (p.R > 1) { masonry(p, 'v', -.44, .45, .75, 36, 57, ST, 2.5, .13, 30); masonry(p, 'u', .75, -.72, -.44, 36, 57, SD, 2.5, .13, 31) } block(p, .41, -.76, .79, -.4, 1.5, '#d0c9b8', '#c0b9a7', '#8d8778', 57); { const [x, y] = q(.6, -.58, 60); puffs(p, x, y, f, undefined, 3, 4, 1.1) }
    // Terrace: lanterns, two deck chairs, a bag stand and the fire pit.
    lamp(p, -.66, .98, 2, 8, '#503218'); lamp(p, .44, .98, 2, 8, '#503218'); shrub(p, -1.36, .5, 2, 3, ['#e6784f', '#f1c14f']); shrub(p, -1.1, .56, 2, 2.6); shrub(p, .62, .56, 2, 2.6, ['#e6784f', '#f1c14f']);
    const chair = (u, w, c) => { block(p, u, w, u + .2, w + .22, 1.5, c, '#8a5a33', '#6b4527', 3.5); block(p, u, w - .04, u + .2, w, 4, c, '#b9713a', '#8a5a33', 4.5); if (p.R > 1) for (const n of [.06, .13]) E(p, [u + n, w + .01, 5], [u + n, w + .01, 8.5], '#8a5a33') }; chair(-1.4, .92, '#e6a262'); chair(-1.06, .92, '#e6a262'); 
    { const [x, y] = q(-.78, 1.38, 2); p.box(x - 2.5, y - 1, 6, 1, '#6b4527'); for (const [d, c] of [[-2, '#4d7f93'], [.5, '#c8653f'], [2.5, '#4d6b46']]) { p.box(x + d, y - 6, 1.5, 5, c); p.box(x + d + 1, y - 6, .5, 5, '#2b303a'); p.box(x + d, y - 8, .5, 2, '#dfe5e2'); p.box(x + d + 1, y - 7.5, .5, 1.5, '#dfe5e2') } }
    { const [x, y] = q(.98, 1.02, 2); p.oval(x, y, 6, 3, '#7d776a'); p.oval(x, y - .7, 6, 3, '#a49d8c'); p.oval(x, y - .7, 4.4, 2.1, '#3a312c'); p.line(x - 3, y, x + 3, y - 1.5, '#8a5a33'); p.line(x - 2.5, y - 1.8, x + 2.5, y, '#6b4527'); const h = [6, 7.5, 6.5, 8][f]; p.poly([[x - 2.2, y - 1], [x - 1 + f % 2, y - h * .7], [x, y - h], [x + 1.2, y - h * .6], [x + 2.2, y - 1]], '#e8842f'); p.poly([[x - 1.2, y - 1], [x + (f % 2 ? .5 : -.5), y - h * .6], [x + 1.2, y - 1]], '#f9c94f'); p.box(x - .5, y - 2.5, 1.5, 1.5, '#fff3b8') }
    block(p, .72, 1.3, 1.22, 1.4, 2, '#b98350', '#8a5a33', '#6b4527', 2); person(p, 1.36, .82, '#c8653f'); person(p, .66, 1.12, '#4d7f93'); person(p, -.1, 1.2, '#e8d9b4');
  }

  /* ---- The turn bar: a shingled pavilion with a proper back bar, stools and string lights. ---- */
  function bar(p, v, f) {
    slab(p, 1.5, 1.5, '#c39a69', '#8f6a43', '#765536'); planks(p, -1.5, -1.5, 1.5, 1.5, 2, '#c39a69', '#a57c4e', '#d8b280');
    const U0 = -1.22, U1 = .8, V0 = -1.32, V1 = -.18;
    block(p, U0, V0, U1, V1, 17, '#7a5a3e', '#5a4130', '#c7a878', 2); boards(p, 'u', U1 + .01, V0, V1, 2, 19, '#c9a877', '#a18254', '#dabb8b', 2);
    // The open front: shelves of bottles over the counter, and whoever is pouring.
    wall(p, 'v', V1 + .01, U0 + .1, U1 - .1, 8, 17, '#3a2a20'); if (p.R > 1) wall(p, 'v', V1 + .01, U0 + .14, U1 - .14, 14, 17, '#6b4a2f');
    const drinks = ['#7fb04f', '#d98a3c', '#c8d8dc', '#8a4f2a', '#e8c668', '#5d9bb8', '#c65f7a']; for (const z of [11, 14.5]) { T(p, [U0 + .16, V1 + .02, z], [U1 - .16, V1 + .02, z], '#a57c4e'); for (let i = 0; i < 21; i++) { const [x, y] = q(U0 + .2 + i * .08, V1 + .02, z), h = 1.5 + hash(i, z, 71); if (hash(i, z, 72) < .88) { p.box(x, y - h - .5, .5, h, drinks[(i * 3 + z | 0) % 7]); if (p.R > 1) p.box(x, y - h - 1, .5, .5, '#f0e2c0') } } }
    person(p, -.55, -.02, '#fffaf0', 5.5); person(p, .22, -.02, '#3e7f6c', 5.5);
    for (const n of [U0, U1 - .1]) wall(p, 'v', V1 + .03, n, n + .1, 2, 19, '#e8cfa0');
    block(p, U0 + .02, -.05, U1 - .02, .16, 6.5, '#e6bd84', '#8a5c38', '#6f482b', 2); T(p, [U0 + .02, .16, 8.5], [U1 - .02, .16, 8.5], '#fbe0b0'); if (p.R > 1) { for (let n = U0 + .2; n < U1; n += .24) wall(p, 'v', .165, n - .08, n + .08, 3.5, 7, '#a06f45'); E(p, [U0, .2, 3.4], [U1, .2, 3.4], '#e8c668') }
    { const [x, y] = q(-.16, .06, 8.5); p.box(x - 1, y - 4, 2.5, 3, '#dfe5e2'); p.box(x - 1.5, y - 4.5, 3.5, 1, '#e8c668'); p.box(x + 1, y - 3, .5, 3, '#8d989d') } for (const n of [-.95, -.62, .3, .6]) { const [x, y] = q(n, .08, 8.5); p.box(x, y - 2.5, 1.5, 2.5, '#eab04a'); p.box(x, y - 3, 1.5, .5, '#fffaf0') }
    // Stools, two of them taken.
    for (const [n, c] of [[-.98, '#5d9bb8'], [-.66, 0], [-.34, '#e2705a'], [.1, 0], [.42, 0]]) { const [x, y] = q(n, .36, 2); if (c && !window.FairArt.nobody()) { p.line(x - .5, y, x - .5, y - 3, '#4d3a2a'); p.box(x - 1.5, y - 5, 1, 3, '#3b4658'); p.box(x + .5, y - 5, 1, 3, '#3b4658'); p.box(x - 1.5, y - 8.5, 3, 3.5, c); p.box(x + 1, y - 8.5, .5, 3.5, '#37475a'); p.box(x - .5, y - 11, 1.5, 2.5, '#6b4a30') } else { p.line(x - 1, y, x - 1, y - 4, '#4d3a2a'); p.line(x + 1, y, x + 1, y - 4, '#4d3a2a'); p.oval(x, y - 4.5, 2, 1, '#8a4f36'); p.oval(x, y - 5, 2, 1, '#c2785a') } }
    // Chalkboard and window on the side.
    pane(p, 'u', U1 + .02, -1.08, -.76, 8, 14, { ...LIT, frame: '#f0dfb7' }); wall(p, 'u', U1 + .03, -.6, -.26, 5, 15, '#8a5c38'); wall(p, 'u', U1 + .04, -.57, -.29, 6, 14, '#26332f'); if (p.R > 1) for (let i = 0; i < 5; i++) E(p, [U1 + .05, -.33, 13 - i * 1.6], [U1 + .05, -.33 - .1 - hash(i, 1, 73) * .12, 13 - i * 1.6], i ? '#cfdcd2' : '#f5d06b');
    // Striped awning, terracotta roof and the sign.
    const n = 12; for (let i = 0; i < n; i++) { const a = mix(U0 - .1, U1 + .1, i / n), b = mix(U0 - .1, U1 + .1, (i + 1) / n), c = i % 2 ? '#fbf3dd' : '#2f7a5e', d = i % 2 ? '#d9ceb0' : '#235c47'; P3(p, [[a, V1 + .02, 20], [b, V1 + .02, 20], [b, .1, 17.5], [a, .1, 17.5]], c); P3(p, [[a, .1, 17.5], [b, .1, 17.5], [b, .1, 16.4], [(a + b) / 2, .1, 15.6], [a, .1, 16.4]], d) }
    const R = ['#7f3f2c', '#a45539', '#b76548', '#d58a66'], Q = ['#66311f', '#86432d', '#985037', '#b56b4c'], a = U0 - .16, b = U1 + .16, c = V0 - .1, d = V1 + .1, m = (c + d) / 2; shingles(p, [a, d, 20], [b, d, 20], [b - .52, m, 30], [a + .52, m, 30], R, 8, 74, .15); shingles(p, [b, d, 20], [b, c, 20], [b - .52, m, 30], [b - .52, m, 30], Q, 8, 75, .15); T(p, [a, d, 19.5], [b, d, 19.5], '#f0d9a5'); T(p, [b, d, 19.5], [b, c, 19.5], '#bfa676'); T(p, [b, d, 20], [b - .52, m, 30], '#d58a66'); T(p, [a + .52, m, 30.5], [b - .52, m, 30.5], '#e7a477');
    for (const k of [-.8, .34]) T(p, [k, V1 - .1, 21], [k, V1 - .1, 25], '#4d3a2a'); wall(p, 'v', V1 - .08, -1.02, .56, 24, 34, '#e8c668'); wall(p, 'v', V1 - .07, -.98, .52, 25, 33, '#24503f'); words(p, 'v', V1 - .06, -.9, 32, 'BAR', '#fff3c4', 1); { const [x, y] = q(.3, V1 - .06, 26); p.box(x - 1, y - 4.5, 2.5, 4, '#eab04a'); p.box(x - 1, y - 5.5, 2.5, 1, '#fffaf0'); p.box(x + 1.5, y - 3.5, .5, 2, '#eab04a') } for (let i = 0; i < 9; i++) { const [x, y] = q(-.98 + i * .185, V1 - .06, 34); p.box(x, y, 1, 1, (i + f) % 3 ? '#e8a93f' : '#fff7d6') }
    // Terrace tables under umbrellas, and lights strung across to the posts.
    for (const [u, w, s, t] of [[-1.05, 1.18, '#2f7a5e', '#fbf3dd'], [1.14, .52, '#e07a45', '#fbf3dd']]) { person(p, u - .24, w - .08, '#f1c14f'); table(p, u, w, 2, '#f0d49a', '#a57c4e'); parasol(p, u, w, s, t); person(p, u + .2, w + .18, u < 0 ? '#e2705a' : '#5d9bb8') }
    for (const [u, w] of [[-1.42, .5], [1.42, -.3]]) { const [x, y] = q(u, w, 2); p.line(x, y, x, y - 19, '#6d4a30'); p.box(x - 1, y - 20, 2.5, 1, '#8a5c38') } lights(p, [-1.42, .5, 21], [U1 + .16, V1 + .1, 21], f, 14, 5); lights(p, [U1 + .16, V1 + .1, 21], [1.42, -.3, 21], f + 1, 6, 2.5);
    { const [x, y] = q(.42, 1.28, 2); p.oval(x, y - .5, 3, 1.4, '#6f482b'); p.box(x - 3, y - 5, 6.5, 4.5, '#a06f45'); p.box(x + 1.5, y - 5, 2, 4.5, '#7d5230'); p.box(x - 3, y - 4, 6.5, .5, '#4d5557'); p.box(x - 3, y - 1.5, 6.5, .5, '#4d5557') } shrub(p, .42, 1.28, 7, 3, ['#e2705a', '#fff2d8', '#f1c14f']);
  }

  /* ---- Driving range: four open bays (engine.js puts golfers at u -1.55 + .78 each, v .95), targets, nets and a ball shed. ---- */
  function drivingRange(p, v, f) {
    slab(p, 2.5, 1.5, '#82b259', '#7b8a4e', '#66743f', 1);
    for (let i = 0; i < 10; i++) quad(p, -2.5 + i * .5, -1.5, -2 + i * .5, .55, i % 2 ? '#8dbd62' : '#80b057', 1); if (p.R > 1) for (let i = 0; i < 130; i++) { const [x, y] = q(-2.4 + hash(i, 1, 81) * 4.8, -1.4 + hash(i, 2, 81) * 1.9, 1); p.box(x, y, 1, .5, i % 3 ? '#9ccb70' : '#73a24d') }
    // Target greens with flags, yardage boards, and a scatter of balls nobody has picked up.
    const target = (u, w, r, c, k) => { const [x, y] = q(u, w, 1); p.oval(x, y + .5, r + 1.5, (r + 1.5) * .5, '#6f9f4c'); p.oval(x, y, r, r * .5, '#b6dd86'); p.oval(x, y, r * .55, r * .28, '#cdeb9f'); p.line(x, y, x, y - 11, '#fdf8e6'); p.poly([[x + 1, y - 11], [x + 6, y - 9.5 + (f + k) % 2 * .5], [x + 1, y - 7.5]], c) };
    const board = (u, w, t) => { const [x, y] = q(u, w, 1); p.box(x - 5, y - 4, .5, 4, '#6d5237'); p.box(x + 5, y - 1, .5, 3, '#6d5237'); wall(p, 'v', w, u - .3, u + .34, 5, 12, '#24423a'); words(p, 'v', w + .01, u - .21, 10, t, '#fff3c4', .5) };
    target(-1.5, -1.02, 6, '#e6784f', 1); target(.95, -.95, 7, '#f1c14f', 2); target(-.35, -.35, 5, '#4d8fae', 3); board(-.55, -1.08, '150'); board(1.86, -.52, '100');
    { const [x, y] = q(.1, -.98, 1); for (let r = 3; r > 0; r--) p.oval(x, y - r, r * 2, r, ['#e6784f', '#fbf6e6', '#e6784f'][r - 1]); p.box(x - .5, y - 5, 1.5, 2, '#fbf6e6') }
    for (let i = 0; i < (p.R > 1 ? 46 : 14); i++) { const [x, y] = q(-2.3 + hash(i, 3, 82) * 4.3, -1.3 + hash(i, 4, 82) * 1.7, 1); p.box(x, y - .5, p.R > 1 ? .5 : 1, p.R > 1 ? .5 : 1, '#ffffff') }
    // The picker cart, caged, doing slow laps.
    { const [x, y] = q(-1 + f * .07, -.72, 1); p.oval(x, y + .5, 5, 1.6, '#6f9f4c'); p.box(x - 4, y - 5, 7, 4.5, '#e8b93f'); p.box(x - 4, y - 5, 7, 1, '#f7d672'); p.box(x - 3.5, y - 9, 5.5, 4, '#3f4a4a'); for (let i = 0; i < 3; i++) p.box(x - 3 + i * 2, y - 8.5, 1, 3.5, '#9fc3c4'); p.box(x - 3, y - 1, 2, 2, '#2d3436'); p.box(x + 1, y - 1, 2, 2, '#2d3436'); p.box(x + 3, y - 2, 4, 2, '#8d989d') }
    // Netting on the two far sides.
    const net = (a, b, n) => { for (let i = 0; i <= n; i++) { const t = i / n, u = mix(a[0], b[0], t), w = mix(a[1], b[1], t); T(p, [u, w, 1], [u, w, 29], '#5f7a6a') } for (let z = 5; z < 29; z += p.R > 1 ? 3 : 8) E(p, [...a, z], [...b, z], '#8fae96'); if (p.R > 1) for (let i = 0; i < n * 4; i++) { const t = i / (n * 4); E(p, [mix(a[0], b[0], t), mix(a[1], b[1], t), 1], [mix(a[0], b[0], t), mix(a[1], b[1], t), 28], '#8fae96') } T(p, [...a, 29], [...b, 29], '#dfe8dc') }; net([-2.45, -1.45], [2.45, -1.45], 6); net([-2.45, -1.45], [-2.45, .5], 3);
    // The tee line: a deck with a mat, a rubber tee, a ball tray and a divider for each bay.
    block(p, -2.5, .55, 1.32, 1.5, 1, '#c3a273', '#94744b', '#7a5e3b', 1); planks(p, -2.5, .55, 1.32, 1.5, 2, '#c8a777', '#a98757', '#dcbd8e');
    for (let i = 0; i < 4; i++) { const u = -1.55 + i * .78; block(p, u - .27, .66, u + .27, 1.24, .5, '#4f8f57', '#3c7044', '#305b37', 2); if (p.R > 1) { quad(p, u - .22, .7, u + .22, .9, '#62a468', 2.6); E(p, [u - .27, 1.06, 2.6], [u + .27, 1.06, 2.6], '#d9ecc9') } block(p, u + .1, .62, u + .26, .74, 1.5, '#2f3a3a', '#46524f', '#36413f', 2.5); { const [x, y] = q(u + .18, .67, 4); for (let k = 0; k < 4; k++) p.box(x - 1.5 + k, y - (k % 2) * .5, 1, 1, '#fffdf2') } }
    for (let i = 0; i <= 4; i++) { const u = -1.94 + i * .78; block(p, u - .02, .62, u + .02, .98, 5, '#fbf3dd', '#e6d8b4', '#c3b48d', 2); const [x, y] = q(u, 1.3, 2); p.line(x, y, x, y - 7, '#6d5237'); p.box(x - .5, y - 6, 1, 4, '#5d8fa6'); p.box(x - .5, y - 8, .5, 2, '#dfe5e2') }
    // Ball shed: shingled, with a dispenser and a stack of buckets.
    const s0 = 1.42, s1 = 2.36, t0 = .42, t1 = 1.18; quad(p, 1.32, .3, 2.5, 1.5, '#d5c9a9', 1.2); pavers(p, 1.32, .3, 2.5, 1.5, 1.2, .24, '#bfb28f'); block(p, s0, t0, s1, t1, 13, '#7a5a3e', '#e6cfa0', '#c4ab7c', 1.2); boards(p, 'v', t1 + .01, s0, s1, 1.2, 14, '#e6cfa0', '#c4a873', '#f4e2bb', 2); boards(p, 'u', s1 + .01, t0, t1, 1.2, 14, '#c4ab7c', '#a08656', '#d3bc8f', 2);
    wall(p, 'v', t1 + .02, 1.5, 1.86, 5.5, 11.5, '#5a4130'); wall(p, 'v', t1 + .03, 1.53, 1.83, 6, 11, '#f7cf7f'); block(p, 1.47, t1, 1.9, t1 + .1, 1, '#f4e2bb', '#8a5c38', '#6f482b', 5); wall(p, 'v', t1 + .02, 2.02, 2.26, 1.6, 11.5, '#3e7a62'); { const [x, y] = q(2.21, t1 + .03, 6); p.box(x, y, .5, 1, '#e8c668') } pane(p, 'u', s1 + .02, .62, .94, 6, 11, { ...DAY, frame: '#f0dfb7' });
    const RG = ['#2c5344', '#3b6a57', '#4a7d68', '#6a9c85'], RK = ['#22443a', '#2f5748', '#3b6756', '#50806c'], sm = (t0 + t1) / 2; shingles(p, [s0 - .1, t1 + .14, 13.5], [s1 + .1, t1 + .14, 13.5], [s1 - .2, sm, 20], [s0 + .2, sm, 20], RG, 5, 84, .13); shingles(p, [s1 + .1, t1 + .14, 13.5], [s1 + .1, t0 - .1, 13.5], [s1 - .2, sm, 20], [s1 - .2, sm, 20], RK, 5, 85, .13); T(p, [s0 + .2, sm, 20.5], [s1 - .2, sm, 20.5], '#a9ceb4');
    for (const [u, w, n] of [[1.56, 1.36, 3], [1.74, 1.4, 2]]) { const [x, y] = q(u, w, 1.2); for (let k = 0; k < n; k++) { p.box(x - 1.5, y - 2 - k * 1.5, 3, 2, '#d98a3c'); p.box(x - 1.5, y - 2 - k * 1.5, 3, .5, '#f5bd72') } p.box(x - 1, y - 1.5 - n * 1.5, 2, 1, '#fffdf2') } shrub(p, 2.36, 1.36, 1.2, 2.6, ['#f1c14f', '#fff2d8']);
  }

  /* ---- Indoor simulator: dark metal and brick, a lit hitting bay and people watching from the lounge. ---- */
  function simulator(p, v, f) {
    slab(p, 1.5, 1.5, '#cfc7b0', '#a89d80', '#8d8268'); pavers(p, -1.5, .75, 1.5, 1.5, 2, .25, '#b9af93', 91, ['#dad3bf', '#c3baa0']);
    const U0 = -1.25, U1 = 1.12, V0 = -1.28, V1 = .72, BR = ['#cdbfa6', '#e8dfca', '#ded3ba', '#f0e8d6'], BD = ['#a3977f', '#c4b89e', '#b8ab90', '#cdc2a9'];
    masonry(p, 'v', V1, U0, U1, 2, 26, BR, 2, .18, 92); masonry(p, 'u', U1, V0, V1, 2, 26, BD, 2, .18, 93); block(p, U0 - .03, V0, U1 + .03, V1 + .03, 1.5, '#6a6f70', '#6f7677', '#565d5f', 2);
    slats(p, 'v', V1 + .02, .42, U1, 14, 25, '#b98552', '#8f6138'); slats(p, 'u', U1 + .02, .2, V1, 14, 25, '#9a6a3f', '#74492a');
    // The bay: a screen with a hole on it, seen through the big window, and the ball on its way.
    const w = (a, b) => [a, V1 + .04, b], X = (a, b) => q(a, V1 + .05, b); P3(p, [w(-1.12, 4), w(.3, 4), w(.3, 22), w(-1.12, 22)], '#2a363d'); P3(p, [w(-1.06, 5), w(.24, 5), w(.24, 21), w(-1.06, 21)], '#8fcbe4');
    if (p.R > 1) { P3(p, [w(-1.06, 16), w(.24, 16), w(.24, 21), w(-1.06, 21)], '#74b6dc'); for (const [a, b] of [[-.8, 18.5], [-.1, 19]]) { const [x, y] = X(a, b); p.oval(x, y, 2.6, .8, '#eaf6fa') } P3(p, [w(-1.06, 12), w(-.8, 15), w(-.5, 13), w(-.2, 15.6), w(.24, 13), w(.24, 11), w(-1.06, 11)], '#5b8f7e') }
    P3(p, [w(-1.06, 5), w(.24, 5), w(.24, 12.6), w(-.36, 13.4), w(-1.06, 12)], '#5f9f4e'); P3(p, [w(-.62, 5), w(-.02, 5), w(-.28, 12.6), w(-.42, 12.8)], '#93c96a'); if (p.R > 1) { for (let i = 0; i < 9; i++) { const [x, y] = X(-1.02 + i * .05 + (i > 4 ? .86 : 0), 11.5 + hash(i, 1, 94) * 1.5); p.oval(x, y, 1, 1.4, '#3f7a45') } const [x, y] = X(-.06, 9); p.oval(x, y, 2, .8, '#f0dca4') }
    { const [x, y] = X(-.35, 12.8); p.line(x, y, x, y - 4, '#fdf8e6'); p.box(x + 1, y - 4, 2.5, 1.5, '#e6784f'); const t = [0, .34, .67, 1][f], [bx, by] = X(-.42 + t * .1, 7 + Math.sin(t * 2.6) * 8); p.box(bx, by, 1.5 - t * .5, 1.5 - t * .5, '#ffffff'); if (p.R > 1) p.line(bx, by, ...X(-.42, 6), '#f7e89a', true) }
    if (p.R > 1) { const [x, y] = X(-1, 20); p.box(x, y, 6, 3, '#1f2a30'); p.box(x + .5, y + .5, 3, .5, '#9fe0a0'); p.box(x + .5, y + 1.5, 4.5, .5, '#e7efe9'); E(p, w(-.62, 21), w(-.88, 5), '#d3eef7'); E(p, w(-.58, 21), w(-.84, 5), '#d3eef7') } for (const n of [-.41]) T(p, w(n, 21), w(n, 22), '#2a363d');
    // Doors, a lit sign, and the lounge window round the side.
    pane(p, 'v', V1 + .04, .5, .72, 3.5, 12.5, { ...LIT, frame: '#2a363d', cols: 1, rows: 1, sill: '' }); pane(p, 'v', V1 + .04, .78, 1, 3.5, 12.5, { ...LIT, frame: '#2a363d', cols: 1, rows: 1, sill: '' }); for (const n of [.7, .8]) T(p, w(n, 6), w(n, 9), '#dfe5e2'); block(p, .4, V1, 1.1, V1 + .22, 1, '#3a4a55', '#2a363d', '#1f2a30', 14); wall(p, 'v', V1 + .05, .46, 1.06, 16.5, 23.5, '#1f2a30'); words(p, 'v', V1 + .06, .53, 21.5, 'SIM', f % 4 === 3 ? '#b8f0d8' : '#7fe3c0', .5); if (p.R > 1) E(p, [.52, V1 + .06, 18], [1, V1 + .06, 18], '#f1c14f');
    pane(p, 'u', U1 + .03, -1.12, .06, 7, 18, { ...LIT, glass: '#f3c878', frame: '#2a363d', cols: 4, rows: 1, sill: '#a89d80' }); if (p.R > 1) for (const [n, c, h] of [[-.98, '#4d7f93', 6], [-.66, '#c8653f', 5], [-.3, '#5a7a4f', 6]]) { const [x, y] = q(U1 + .04, n, 7.5); p.box(x - 1, y - h, 2.5, h, c); p.box(x - .5, y - h - 2, 1.5, 2, '#7a5238') } if (p.R > 1) for (const n of [-.85, -.45, -.1]) { const [x, y] = q(U1 + .04, n, 16.5); p.box(x, y - 1, .5, 1, '#2a363d'); p.box(x - .5, y, 1.5, 1, '#fff7d6') }
    // Flat roof with a parapet, solar panels, a vent and a dish.
    const a = U0 - .08, b = U1 + .08, d = V1 + .08; quad(p, a, V0 - .05, b, d, '#56666f', 28); quad(p, a + .1, V0 + .05, b - .1, d - .1, '#45535c', 27); if (p.R > 1) for (let n = V0 + .3; n < d - .2; n += .34) E(p, [a + .1, n, 27], [b - .1, n, 27], '#3b4851'); wall(p, 'v', d, a, b, 25, 28, '#36454f'); wall(p, 'u', b, V0 - .05, d, 25, 28, '#283540'); T(p, [a, d, 28.5], [b, d, 28.5], '#8d9da6'); T(p, [b, d, 28.5], [b, V0 - .05, 28.5], '#66767f'); T(p, [a, d, 25], [b, d, 25], '#c98f5b');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const u = -1.02 + i * .56, n = -1.06 + j * .62; block(p, u, n, u + .46, n + .46, 2, '#27496f', '#7d8a94', '#5c6870', 27); if (p.R > 1) { P3(p, [[u + .03, n + .03, 29], [u + .2, n + .03, 29], [u + .03, n + .28, 29]], '#4a7bab'); E(p, [u + .23, n, 29], [u + .23, n + .46, 29], '#8fb0cc'); E(p, [u, n + .23, 29], [u + .46, n + .23, 29], '#8fb0cc') } }
    block(p, .7, -.98, 1, -.66, 5, '#b9c3c6', '#97a2a6', '#7b868b', 27); if (p.R > 1) for (let z = 28; z < 32; z++) E(p, [.72, -.66, z], [.98, -.66, z], '#6f7a7f'); { const [x, y] = q(.85, -.82, 32); p.oval(x, y, 2.6, 1.3, '#4a565b'); p.line(x - 2 + f % 2, y, x + 2 - f % 2, y, '#b9c3c6', true) } { const [x, y] = q(.88, .16, 27); p.line(x, y, x, y - 4, '#8d989d'); p.oval(x - 1, y - 6, 3, 2.4, '#dfe5e2'); p.oval(x - 1.5, y - 6.2, 2, 1.6, '#b4c0c2'); p.dot(x - 3, y - 7, '#e6784f') }
    // Out front: a player warming up, club rack, bench and planters.
    person(p, -.5, 1.14, '#e2705a'); { const [x, y] = q(-.5, 1.14, 2); p.line(x + 2, y - 5, x + 6, y - (f < 2 ? 9 : 1), '#e9eef0', true) } person(p, 1.3, .3, '#5d9bb8');
    block(p, -.05, 1.2, .5, 1.34, 2.5, '#b98552', '#8f6138', '#74492a', 2); for (const u of [-1.28, 1.02]) { block(p, u, 1.08, u + .34, 1.36, 3.5, '#5d4a36', '#7f8b90', '#667277', 2); shrub(p, u + .17, 1.22, 5, 3.2, u < 0 ? ['#fff2d8', '#e2705a'] : ['#f1c14f', '#fff2d8']) } { const [x, y] = q(-.92, 1.2, 2); p.box(x - 2, y - 5, 5, .5, '#3a4a55'); p.box(x - 2, y - 5, .5, 5, '#3a4a55'); p.box(x + 2.5, y - 5, .5, 5, '#3a4a55'); for (let i = 0; i < 4; i++) p.box(x - 1 + i, y - 7 + i % 2 * .5, .5, 6, i % 2 ? '#c4d0ca' : '#8d989d') } lamp(p, 1.42, .86, 2, 9, '#2a363d');
  }

  /* ---- Snack hut and restroom: one tile each, set on the same spot as before (the front corner is the anchor). ---- */
  const small = paint => (p, v, f) => { const y = p.y; p.y -= 4 * p.R; paint(p, v, f); p.y = y };
  const kiosk = small((p, v, f) => {
    p.oval(1, 2, 11, 4.5, '#294f4530'); const a = -.38, b = .36, c = -.36, d = .3; block(p, a, c, b, d, 11, '#8a6844', '#ecd3a5', '#c6b083', 0); boards(p, 'v', d + .01, a, b, 0, 11, '#ecd3a5', '#c9ac79', '#f8e6c1', 1.5); boards(p, 'u', b + .01, c, d, 0, 11, '#c6b083', '#a18a5d', '#d6c296', 1.5);
    wall(p, 'v', d + .02, a + .07, b - .07, 4.5, 9.5, '#4a3728'); wall(p, 'u', b + .02, c + .12, d - .12, 5, 9.5, '#4a3728'); if (p.R > 1) { wall(p, 'v', d + .03, a + .1, b - .1, 7.5, 9.5, '#f7cf7f'); const K = ['#e2705a', '#7fb04f', '#e8c668', '#5d9bb8', '#d98a3c']; for (let i = 0; i < 7; i++) { const [x, y] = q(a + .13 + i * .075, d + .03, 5); p.box(x, y - 1.5, .5, 1.5, K[i % 5]) } wall(p, 'u', b + .03, c + .15, d - .15, 6, 8.5, '#f3c878') }
    block(p, a + .02, d, b - .02, d + .1, .8, '#f8e6c1', '#a57c4e', '#8a6240', 4); { const [x, y] = q(-.12, d + .05, 5); p.box(x, y - 1.5, 1, 1.5, '#fffaf0'); p.box(x + 3, y - 1, 2, 1, '#e8a93f') }
    const R = ['#8f4a33', '#b8603f', '#cc7552', '#e59a72'], Q = ['#74392a', '#964b34', '#a95b3f', '#c17652'], m = (c + d) / 2; for (let i = 0; i < 8; i++) { const s = mix(a - .08, b + .08, i / 8), e = mix(a - .08, b + .08, (i + 1) / 8); P3(p, [[s, d, 12], [e, d, 12], [e, d + .2, 9], [s, d + .2, 9]], i % 2 ? '#fbf3dd' : '#d9694a') }
    shingles(p, [a - .1, d + .08, 11.5], [b + .1, d + .08, 11.5], [b - .16, m, 17.5], [a + .16, m, 17.5], R, 4, 101, .11); shingles(p, [b + .1, d + .08, 11.5], [b + .1, c - .06, 11.5], [b - .16, m, 17.5], [b - .16, m, 17.5], Q, 4, 102, .11); { const [x, y] = q(-.02, m, 18); p.line(x, y, x, y - 4.5, '#67796a'); p.poly([[x + 1, y - 5], [x + 6, y - 3.8], [x + 1, y - 2.2]], '#f1c14f') }
    { const [x, y] = q(b + .1, d + .1, 0); p.box(x - 1, y - 4, 2.5, 3.5, '#26332f'); p.box(x - .5, y - 3.5, 1.5, .5, '#f5d06b'); p.box(x - .5, y - 2.5, 1.5, .5, '#cfdcd2') } if (p.R > 1) shrub(p, a - .04, d + .14, 0, 1.7, ['#f1c14f', '#e2705a']);
  });
  const restroom = small(p => {
    p.oval(1, 2, 11, 4.5, '#294f4530'); const a = -.38, b = .36, c = -.36, d = .3; masonry(p, 'v', d, a, b, 0, 4, ['#a39c8a', '#c4bda9', '#b3ac98', '#d0c9b6'], 2, .14, 103); masonry(p, 'u', b, c, d, 0, 4, ['#807a6a', '#9e9786', '#8f8877', '#aaa391'], 2, .14, 104); boards(p, 'v', d, a, b, 4, 12, '#ece0c0', '#cdbf99', '#f9f0d8', 1.5); boards(p, 'u', b, c, d, 4, 12, '#c9bd9a', '#a99c78', '#d8cdad', 1.5);
    for (const [n, col] of [[-.3, '#3f8078'], [.04, '#4d6f96']]) { wall(p, 'v', d + .01, n - .02, n + .24, 0, 9.6, '#fbf3dd'); wall(p, 'v', d + .02, n, n + .22, .4, 9, col); if (p.R > 1) { const [x, y] = q(n + .11, d + .03, 7.5); p.box(x - .5, y - .5, 1, 1, '#fbf5df'); p.box(x - .5, y + .5, 1, 1.5, '#fbf5df'); const [X, Y] = q(n + .19, d + .03, 4.5); p.box(X, Y, .5, .5, '#e8c668') } } pane(p, 'u', b + .01, -.2, .08, 7, 10, { ...DAY, cols: 3, rows: 1, sill: '#ded3b4' });
    const m = (c + d) / 2; shingles(p, [a - .1, d + .12, 11.5], [b + .1, d + .12, 11.5], [b - .14, m, 18], [a + .14, m, 18], ['#3c645e', '#4f7c75', '#61908a', '#86b0a6'], 5, 105, .11); shingles(p, [b + .1, d + .12, 11.5], [b + .1, c - .06, 11.5], [b - .14, m, 18], [b - .14, m, 18], ['#2f524d', '#3e6761', '#4c7770', '#65918a'], 5, 106, .11); { const [x, y] = q(.05, m, 18); p.box(x - 1, y - 2, 2.5, 2, '#d8cdad'); p.box(x - 1.5, y - 2.5, 3.5, .5, '#4f7c75') } if (p.R > 1) { shrub(p, a - .02, d + .12, 0, 1.8); shrub(p, b + .12, d + .04, 0, 1.6, '#fff2d8') }
  });

  /* ---- Extra detail laid over the sprites that were already in good shape. Fine grid only. ---- */
  const more = {
    pool(p, v, f) {
      pavers(p, -1.5, 1.21, 1.5, 1.5, 2, .145, '#d2c49c', 111); pavers(p, 1.21, -.6, 1.5, 1.2, 2, .15, '#d2c49c', 112);
      // Mosaic edge, lane floats, ripples, and a slide into the deep end.
      for (let i = 0; i < 30; i++) { const [x, y] = q(-1.08 + i * .074, 1.14, 2); p.box(x, y, .5, .5, i % 2 ? '#2f7fa0' : '#8fd0d6'); const [X, Y] = q(1.14, -.56 + i * .058, 2); p.box(X, Y, .5, .5, i % 2 ? '#2f7fa0' : '#8fd0d6') }
      for (let i = 0; i < 14; i++) { const [x, y] = q(-.95 + i * .14, .72, 2); p.box(x, y, 1, 1, i % 2 ? '#fffdf6' : '#e2705a') } for (let i = 0; i < 22; i++) { const [x, y] = q(-1 + hash(i, 1, 113) * 2, -.5 + hash(i, 2, 113) * 1.5, 2); p.box(x + (f + i) % 3 * .5, y, 1.5, .5, (i + f) % 2 ? '#c9f0f0' : '#7ed2de') }
      slats(p, 'v', -.91, -1.42, -1.24, 3, 14, '#e2d0a5', '#c3ab7c'); slats(p, 'v', -.91, -.7, -.5, 3, 14, '#e2d0a5', '#c3ab7c'); E(p, [-.975, -.91, 2], [-.975, -.91, 10], '#dcebea'); shingles(p, [-1.5, -.84, 15], [-.42, -.84, 15], [-.6, -1.17, 20], [-1.32, -1.17, 20], ['#2c6a5d', '#3e8d7c', '#52a390', '#8fcbb8'], 4, 114, .12); shingles(p, [-.42, -.84, 15], [-.42, -1.5, 15], [-.6, -1.17, 20], [-.6, -1.17, 20], ['#22554b', '#2f7365', '#3b8474', '#5aa18f'], 4, 115, .12);
      { const [x, y] = q(-1.36, .72, 2); p.line(x - 1, y, x - 1, y - 10, '#fbf6e6'); p.line(x + 2, y + 1, x + 2, y - 9, '#fbf6e6'); p.box(x - 1.5, y - 10, 4.5, 1, '#e2705a'); p.box(x - 1.5, y - 14, 1, 4, '#e2705a'); for (let k = 2; k < 9; k += 2) p.box(x - 1, y - k, 3.5, .5, '#d8cdb0'); if (!window.FairArt.nobody()) { p.box(x, y - 13.5, 2, 3.5, '#f1c14f'); p.box(x, y - 15.5, 1.5, 2, '#d9a57c'); p.box(x - .5, y - 16, 2.5, 1, '#fbf6e6') } }
      shrub(p, 1.38, -1.38, 2, 2.6, ['#f7a8bf', '#fff2d8']); shrub(p, -1.4, 1.38, 2, 2.6, ['#f1c14f', '#fff2d8']); shrub(p, 1.38, 1.36, 2, 2.6, ['#f7a8bf', '#fff2d8']); { const [x, y] = q(-.42, -1.12, 2); p.box(x + 9, y + 1, 2, 3, '#a57c4e'); p.box(x + 9, y, 2, 1, '#fffdf6') }
    },
    courts(p) {
      // Finer mesh, worn baselines, an umpire's chair, bags and a water cooler.
      const mesh = (a, b, n) => { for (let i = 0; i < n; i++) { const t = i / n; E(p, [mix(a[0], b[0], t), mix(a[1], b[1], t), 3], [mix(a[0], b[0], t), mix(a[1], b[1], t), 11], '#5b7566') } }; mesh([-2.42, -1.42], [2.42, -1.42], 44); mesh([-2.42, -1.42], [-2.42, 1.42], 26);
      for (let i = 0; i < 40; i++) { const [x, y] = q(-2.05 + hash(i, 1, 121) * .22 + (i % 2 ? 1.75 : 0), -.9 + hash(i, 2, 121) * 1.8, 2); p.box(x, y, 1, .5, i % 3 ? '#4a82b3' : '#356896') } for (let i = 0; i < 26; i++) { const [x, y] = q(-1.05, -1.1 + i * .088, 4); p.box(x, y, .5, .5, '#c8d2cb') }
      { const [x, y] = q(-1.04, 1.24, 2); p.line(x - 1, y, x, y - 9, '#fbf6e6'); p.line(x + 3, y + 1, x + 1, y - 9, '#fbf6e6'); p.box(x - 1, y - 9.5, 3, 1, '#3d74a6'); p.box(x - 1, y - 13, .5, 4, '#3d74a6'); if (!window.FairArt.nobody()) { p.box(x, y - 12.5, 2, 3, '#f4efe0'); p.box(x, y - 14.5, 1.5, 2, '#d9a57c'); p.box(x - .5, y - 15, 2.5, .5, '#3d74a6') } }
      for (const [u, w, c] of [[-1.24, 1.4, '#e2705a'], [-.98, 1.4, '#f1c14f'], [-.72, 1.4, '#5d9bb8']]) { const [x, y] = q(u, w, 5); p.box(x, y - 2, 2.5, 2, c); p.box(x, y - 2, 2.5, .5, '#fbf6e6') } { const [x, y] = q(.3, 1.4, 2); p.box(x - 1, y - 5, 3, 5, '#e6784f'); p.box(x - 1, y - 6, 3, 1, '#fbf6e6'); p.box(x - .5, y - 2, 1, 1, '#fbf6e6') } for (const [u, w] of [[-2.42, 1.42], [2.42, -1.42], [-2.42, -1.42]]) { const [x, y] = q(u, w, 2); p.box(x - 2, y - 20, 5, .5, '#9aa9ac'); p.box(x - 1.5, y - 21.5, 1.5, 1, '#fffbe0'); p.box(x + .5, y - 21.5, 1.5, 1, '#fffbe0') } hedge(p, 1.2, 1.36, 2.42, 1.48, 2, 2.5);
    },
    par3(p, v, f) {
      for (let i = 0; i < 230; i++) { const u = -3.4 + hash(i, 1, 131) * 6.8, w = -2.4 + hash(i, 2, 131) * 4.8; if (Math.hypot(u - .35, w) < 1.05) continue; const [x, y] = q(u, w, 1); p.box(x, y, .5, .5 + i % 2 * .5, i % 3 ? '#94c468' : '#6d9c49') }
      for (let i = 0; i < 26; i++) { const [x, y] = q(-3.3 + hash(i, 3, 132) * 6.6, (i % 2 ? -2.38 : 2.32) + hash(i, 4, 132) * .1, 1); p.box(x, y - 1, 1, 1, ['#f7a8bf', '#fff2d8', '#f1c14f'][i % 3]) }
      // Tee markers and signs, a rake in the sand, reeds, and boards on the windmill.
      for (const [u, w, c] of [[-2.9, 1.75, '#df5b48'], [-1, -2, '#f1c14f'], [2.85, -.95, '#4d8fae'], [.95, 1.8, '#df5b48']]) { const [x, y] = q(u, w, 2); p.box(x - 3, y - 1, 1, 1, c); p.box(x + 2, y - 1, 1, 1, c); const [X, Y] = q(u - .3, w - .3, 1); p.box(X, Y - 4, .5, 4, '#6d5237'); p.box(X - 1.5, Y - 6, 3.5, 2.5, '#fbf3dd'); p.box(X - 1, Y - 5.5, 1, 1, c) }
      { const [x, y] = q(1.95, -1, 1); p.line(x - 2, y, x + 2, y - 1, '#8a6844', true); for (let i = 0; i < 9; i++) { const a = i * .7, [X, Y] = q(.35 + Math.cos(a) * .72, -.05 + Math.sin(a) * .72, 1); p.box(X, Y - 3 - i % 2, .5, 3, '#6f9a4a'); p.box(X + 1, Y - 2, .5, 2, '#5b8a42'); if (i % 3 === 0) p.box(X, Y - 4, .5, 1.5, '#8a5c38') } } for (let z = 3; z < 12; z += 1.5) { E(p, [-.42, .021, z], [.02, .021, z], '#cdb889'); E(p, [.021, -.42, z], [.021, .02, z], '#a88f60') } wall(p, 'v', .03, -.27, -.13, 1.5, 6, '#8a5c38'); 
      for (let i = 0; i < 6; i++) { const [x, y] = q(-.05 + hash(i, 5, 133) * .8, -.32 + hash(i, 6, 133) * .5, 1); p.oval(x, y, 1.2, .5, '#5f9a58'); if (i % 2) p.box(x, y - 1, 1, 1, '#f7c2d0') } block(p, -2.5, -.18, -2.06, -.08, 1.5, '#b98350', '#8a5a33', '#6b4527', 2);
    },
    grandstand(p, v, f) {
      // Aisle rails and steps, trusses under the canopy, a sponsor board along the front and speakers.
      for (let r = 0; r < 7; r++) { const w = -1.2 + 2.25 * (1 - (r + .5) / 7), h = 5 + r * 4, [x, y] = q(0, w, h); p.box(x - 2, y - .5, 4, .5, '#aab5b6'); p.box(x - 2.5, y - 4, .5, 4, '#e8b93f'); p.box(x + 2, y - 3.5, .5, 4, '#e8b93f') }
      for (let i = 0; i < 9; i++) wall(p, 'v', 1.06, -2.24 + i * .5, -1.76 + i * .5, 2.4, 5, i % 2 ? '#fbf3dd' : '#2c5a4b'); for (let i = 0; i < 9; i++) { const [x, y] = q(-2.08 + i * .5, 1.07, 4.4); p.box(x, y, 2.5, 1, i % 2 ? '#2c5a4b' : '#f1c14f') }
      for (let z = 5, k = 0; z < 27; z += 4, k++) { const b = 1.05 - (k + 1) * 2.25 / 7; E(p, [2.26, -1.2, z], [2.26, b, z], '#8c98a0'); for (let w = -1.1; w < b - .05; w += .22) E(p, [2.26, w, z - 3.5], [2.26, w, z], '#5c6971') }
      for (let i = 0; i < 20; i++) { const a = -2.4 + i * .24, [x, y] = q(a + .12, -.24, 41); p.box(x - 1, y - .5, 2, 1, Math.floor(i / 2) % 2 ? '#1f4539' : '#d9ceb0') } for (let i = 0; i < 11; i++) { const [x, y] = q(-2.3 + i * .46, -.3, 40); p.box(x, y + 1, 1, 1, (i + f) % 4 ? '#ffe39a' : '#fffbe6') } for (const u of [-1.2, 1.2]) { const [x, y] = q(u, -.3, 39); p.box(x - 1.5, y, 3, 4, '#2d363d'); p.box(x - .5, y + 1, 1, 1, '#8d989d'); p.box(x - .5, y + 2.5, 1, 1, '#8d989d') }
      rail(p, [-1.4, 1.42], [1.6, 1.42], 2, 4, '#fbf6e6', '#fbf6e6', 10); shrub(p, 2.36, 1.38, 2, 2.4, ['#f1c14f', '#fff2d8']); { const [x, y] = q(-1.95, 1.21, 16); p.box(x - 4, y - 2, 8, 2, '#e8b93f'); p.box(x - 3, y - 1.5, 6, .5, '#7a5a1a') }
    },
    helipad(p, v, f) {
      // Slab joints, tire scuffs, edge lights, and the bits a pad needs: a kiosk, a fire point and a fuel bowser.
      for (let i = -2; i <= 2; i++) for (const [a, b] of [[-1.5, -1.12], [1.12, 1.5]]) { E(p, [i * .5, a, 2], [i * .5, b, 2], '#a4a8a0'); E(p, [a, i * .5, 2], [b, i * .5, 2], '#a4a8a0') } for (let i = 0; i < 46; i++) { const a = hash(i, 1, 141) * 6.283, r = Math.sqrt(hash(i, 2, 141)) * .95, [x, y] = q(Math.cos(a) * r, Math.sin(a) * r, 2), k = p.pixels ? 1 : 1; if (Math.abs(Math.cos(a) * r) < .52 && Math.abs(Math.sin(a) * r) < .66) continue; p.box(x, y, 1 + i % 2, .5, i % 3 ? '#545c5f' : '#6b7376') } 
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; p.box(Math.cos(a) * 23.5, -2 + Math.sin(a) * 11.2, 1, 1, (i + f) % 4 ? '#7fc7a4' : '#d6ffe6') }
      block(p, 1.1, -1.46, 1.46, -1.12, 9, '#e8ecea', '#f4f6f2', '#c9d0cd', 2); pane(p, 'v', -1.11, 1.16, 1.38, 6, 9.4, { ...DAY, frame: '#4d5a60', cols: 2, rows: 1, sill: '' }); block(p, 1.06, -1.5, 1.5, -1.08, 1, '#e2705a', '#c9553f', '#a5412f', 11); { const [x, y] = q(-1.38, 1.3, 2); p.box(x - 1, y - 5, 3, 5, '#d5553f'); p.box(x - 1, y - 5, 3, 1, '#f08a72'); p.box(x, y - 3, 1, 1.5, '#fbf8ec') } { const [x, y] = q(1.3, 1.24, 2); p.oval(x, y, 5, 2, '#8a8f87'); p.box(x - 4.5, y - 4, 9, 4, '#f4f6f2'); p.oval(x - 4.5, y - 2, 1, 2, '#c9d0cd'); p.box(x - 4.5, y - 2.5, 9, 1, '#4d8fae'); p.box(x - 3, y - .5, 1.5, 1.5, '#2d3436'); p.box(x + 2, y - .5, 1.5, 1.5, '#2d3436') }
    },
    casino(p, v, f) {
      if (v === 1) { for (let i = 0; i < 40; i++) { const [x, y] = q(-2.4 + hash(i, 1, 151) * 4.8, 1.45 + hash(i, 2, 151) * .95, 2); p.box(x, y, 1, .5, i % 2 ? '#b2955f' : '#dcc293') } return }
      const club = v === 2, trim = club ? '#2c5a4b' : '#a83a35', gold = '#e8b93f', line = club ? '#d3ccb4' : '#dccaa0', dark = club ? '#aea78d' : '#b8a273';
      // Limestone courses between the windows, window bars, dentils and dome ribs. The forecourt is paved.
      for (let z = 5; z < 28; z += 3) { E(p, [-1.9, 1.31, z], [-1.76, 1.31, z], line); E(p, [1.38, 1.31, z], [1.5, 1.31, z], line); for (let i = 0; i <= 4; i++) { const a = 1.3 - i * .76, b = i === 4 ? -1.9 : a - .3; if (a > -1.9) E(p, [1.51, Math.min(1.3, a), z], [1.51, Math.max(-1.9, i ? b : 1.02), z], dark) } }
      for (let i = 0; i < 4; i++) { const w = 1 - i * .76; for (const z of [6, 17]) { E(p, [1.51, w - .2, z + 1], [1.51, w - .2, z + 7], '#8a6a45'); E(p, [1.51, w - .06, z + 4.5], [1.51, w - .34, z + 4.5], '#8a6a45'); T(p, [1.52, w + .03, z - .5], [1.52, w - .43, z - .5], '#efe0bb'); P3(p, [[1.51, w - .08, z + 5], [1.51, w - .16, z + 6.8], [1.51, w - .08, z + 6.8]], '#fffbe6') } } for (const u of [-1.72, .42, .96]) { E(p, [u + .2, 1.31, 7], [u + .2, 1.31, 14], '#8a6a45'); T(p, [u - .03, 1.32, 5.5], [u + .43, 1.32, 5.5], '#fff6dc') }
      for (let n = -1.95; n < 1.36; n += .11) { const [x, y] = q(1.6, n, 27.5); p.box(x, y, .5, 1, gold) } for (let u = -1.95; u < 1.56; u += .11) { const [x, y] = q(u, 1.4, 27.5); p.box(x, y, .5, 1, '#fbe39a') } for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const [x, y] = q(-1.7 + i * .36, -1.7 + k * .74, 33); if (Math.hypot(i - 2, k) > 2.4) p.box(x, y, 1, .5, '#a08c74') }
      { const [x, y] = q(-.9, -.9, 53); for (let i = -4; i <= 4; i++) { if (!i) continue; for (let k = 0; k < 12; k += .5) { const r = Math.sqrt(1 - (k / 15) ** 2); p.box(x + i * 2.5 * r, y - 1.5 - k, .5, .5, i < -1 ? '#f7dc8a' : '#a9801f') } } } pavers(p, -2.5, 1.5, -.64, 2.5, 2, .25, '#d3c6a5', 152); pavers(p, .04, 2.1, 1.1, 2.5, 2, .2, '#d3c6a5', 153); pavers(p, 1.66, -2.5, 2.5, 1.2, 2, .28, '#d3c6a5', 154);
      hedge(p, 1.62, -1.9, 1.84, -.7, 2, 3.5, club ? null : ['#f1c14f', '#fff2d8']); hedge(p, 1.62, -.3, 1.84, .6, 2, 3.5, club ? null : ['#f1c14f', '#fff2d8']); hedge(p, -1.86, 1.42, -1.16, 1.58, 2, 3, club ? null : ['#e2705a', '#fff2d8']); for (const [u, w] of [[-2.36, 2.36], [2.36, 2.3], [2.36, -.9]]) lamp(p, u, w, 2, 13, '#4b3527'); for (const u of [-.68, .08]) for (const w of [1.95, 2.2, 2.44]) { const [x, y] = q(u, w, 2); p.box(x, y - 4, .5, 4, gold); p.box(x - .5, y - 5, 1.5, 1, '#fbe39a'); if (w < 2.4) p.line(x, y - 4, ...q(u, w + .25, 6), trim, true) }
      person(p, -2.1, 2.05, '#f1c14f'); person(p, 2.15, .4, '#5d9bb8'); person(p, 2.2, -.3, '#f4efe0'); person(p, -.45, 2.05, '#2d3646'); person(p, -.15, 2.3, '#c2513b');
    }
  };
  const bounds = { ballroom: [76, 91, 38, 69], spa: [76, 74, 38, 52], lodge: [76, 98, 38, 76], bar: [76, 72, 38, 50], drivingRange: [98, 78, 49, 54], simulator: [76, 72, 38, 50], kiosk: [32, 36, 15, 30], restroom: [30, 32, 14, 27] };
  // Shared with the upgrades (upgrades.js).
  const tools = { q, quad, edge, block, slab, person, parasol, hash, mix, at3, P3, E, T, wall, masonry, boards, slats, shingles, pane, LIT, DAY, pavers, planks, GREEN, shrub, hedge, topiary, lamp, rail, puffs, table, lights, words };
  return { tools, painters: { ballroom, spa, lodge, bar, drivingRange, simulator, kiosk, restroom }, more, bounds, animated: ['ballroom', 'spa', 'lodge', 'bar', 'drivingRange'] };
};
