(window.FairBuild||={})['assets/sprites.js']='sig127';
/* Original pixel artwork for CymGolf. All geometry is in source pixels. */
(() => {
  'use strict';

  const colors = new Map();
  const sprites = new Map();
  const swatches = new Map();
  const varying = {ponderosa:15,home:30,casino:3, helicopter:2, drone:2, drain:2, fence:2, oak: 8, birch: 6, pine: 7, bush: 4, rock: 5, reeds: 4, flowers: 5, flag: 3, hawthorn: 4, cypress: 4, palm: 4, cactus: 4, creosote: 4, gorse: 4, marram: 4 };

  function rgba(hex) {
    let value = colors.get(hex);
    if (value !== undefined) return value;
    const str = hex[0] === '#' ? hex.slice(1) : hex;
    const expanded = str.length === 3 ? str.split('').map(c => c + c).join('') : str;
    const red = parseInt(expanded.slice(0, 2), 16);
    const green = parseInt(expanded.slice(2, 4), 16);
    const blue = parseInt(expanded.slice(4, 6), 16);
    const alpha = expanded.length === 8 ? parseInt(expanded.slice(6), 16) : 255;
    value = (red | (green << 8) | (blue << 16) | (alpha << 24)) >>> 0;
    colors.set(hex, value);
    return value;
  }

  function makeCanvas(w, h) {
    const canvas = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  class Raster {
    constructor(w, h, x = 0, y = 0) {
      this.R = 1;
      this.w = w;
      this.h = h;
      this.x = x;
      this.y = y;
      this.pixels = new Uint32Array(w * h);
    }
    dot(x, y, c) {
      x = Math.round(x) + this.x;
      y = Math.round(y) + this.y;
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.pixels[x + y * this.w] = rgba(c);
    }
    box(x, y, w, h, c) {
      const col = rgba(c);
      const left = Math.max(0, Math.round(x) + this.x);
      const right = Math.min(this.w, Math.round(x + w) + this.x);
      const top = Math.max(0, Math.round(y) + this.y);
      const bottom = Math.min(this.h, Math.round(y + h) + this.y);
      if (left >= right) return;
      for (let row = top; row < bottom; row++) this.pixels.fill(col, row * this.w + left, row * this.w + right);
    }
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.dot(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const twice = 2 * err;
        if (twice >= dy) { err += dy; x0 += sx; }
        if (twice <= dx) { err += dx; y0 += sy; }
      }
    }
    poly(points, c) {
      const lo = Math.ceil(Math.min(...points.map(p => p[1])));
      const hi = Math.floor(Math.max(...points.map(p => p[1])));
      for (let y = lo; y <= hi; y++) {
        const hits = [];
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [ax, ay] = points[i], [bx, by] = points[j];
          if ((ay <= y && by > y) || (by <= y && ay > y)) hits.push(ax + (y - ay) * (bx - ax) / (by - ay));
        }
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) {
          const a = Math.ceil(hits[i]), b = Math.floor(hits[i + 1]);
          if (b >= a) this.box(a, y, b - a + 1, 1, c);
        }
      }
      for (let i = 0; i < points.length; i++) this.line(...points[i], ...points[(i + 1) % points.length], c);
    }
    oval(x, y, rx, ry, c) {
      for (let j = Math.ceil(-ry); j <= ry; j++) {
        const span = Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * rx;
        const left = Math.ceil(x - span), right = Math.floor(x + span);
        this.box(left, y + j, right - left + 1, 1, c);
      }
    }
    canvas() {
      const canvas = makeCanvas(this.w, this.h);
      const ctx = canvas.getContext('2d');
      const data = ctx.createImageData(this.w, this.h);
      data.data.set(new Uint8ClampedArray(this.pixels.buffer));
      ctx.putImageData(data, 0, 0);
      return canvas;
    }
  }

  // Double detail: the same drawings on a grid twice as fine, for when the view is close enough to show it.
  // Coordinates stay in course pixels, so every painter works with either raster.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
  const tint = (c, k) => { const v = rgba(c), f = n => Math.max(0, Math.min(255, Math.round(((v >>> n) & 255) * k))); return (f(0) | f(8) << 8 | f(16) << 16 | (v & 0xff000000)) >>> 0 };
  class FineRaster extends Raster {
    constructor(w, h, x = 0, y = 0) { super(w * 2, h * 2, x * 2, y * 2); this.R = 2 }
    put(x, y, col) { x += this.x; y += this.y; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.pixels[x + y * this.w] = col }
    dot(x, y, c) { this.box(Math.round(x), Math.round(y), 1, 1, c) }
    box(x, y, w, h, c) {
      const col = rgba(c), l = Math.round(x * 2), t = Math.round(y * 2), r = Math.round((x + w) * 2), b = Math.round((y + h) * 2);
      for (let j = t; j < b; j++) for (let i = l; i < r; i++) this.put(i, j, col);
    }
    // Upright lines (posts, poles, trunks) keep their width; flatter ones draw finer.
    line(x0, y0, x1, y1, c, thin) {
      const col = rgba(c); x0 = Math.round(x0 * 2 + .5); y0 = Math.round(y0 * 2 + .5); x1 = Math.round(x1 * 2 + .5); y1 = Math.round(y1 * 2 + .5);
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, wide = !thin && dx < -dy; let err = dx + dy;
      for (; ;) {
        this.put(x0, y0, col); if (wide) this.put(x0 - 1, y0, col); if (x0 === x1 && y0 === y1) break;
        const e = 2 * err; if (e >= dy) { err += dy; x0 += sx } if (e <= dx) { err += dx; y0 += sy }
      }
    }
    // Big faces (roofs, walls) are a touch lighter toward the top left and darker toward the bottom right, dithered.
    poly(points, c) {
      const q = points.map(([x, y]) => [x * 2 + .5, y * 2 + .5]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), lo = Math.ceil(Math.min(...ys)), hi = Math.floor(Math.max(...ys)), L = Math.min(...xs), W = Math.max(...xs) - L;
      const base = rgba(c), big = (base >>> 24) === 255 && hi - lo > 12 && W > 10, up = big ? tint(c, 1.05) : base, low = big ? tint(c, .93) : base;
      for (let y = lo; y <= hi; y++) {
        const hits = [];
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[i], [bx, by] = q[j]; if ((ay <= y && by > y) || (by <= y && ay > y)) hits.push(ax + (y - ay) * (bx - ax) / (by - ay)) }
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) for (let x = Math.ceil(hits[i]); x <= Math.floor(hits[i + 1]); x++) {
          if (!big) { this.put(x, y, base); continue }
          const t = (y - lo) / (hi - lo) * .75 + (x - L) / W * .25, d = bay(x + 64, y + 64);
          this.put(x, y, t < .45 ? (d > t / .45 ? up : base) : d < (t - .45) / .75 ? low : base);
        }
      }
      for (let i = 0; i < points.length; i++) this.line(...points[i], ...points[(i + 1) % points.length], c, true);
    }
    oval(x, y, rx, ry, c) {
      const col = rgba(c), X = x * 2 + .5, Y = y * 2 + .5, a = rx * 2 + .5, b = ry * 2 + .5;
      for (let j = Math.ceil(-b); j <= b; j++) { const span = Math.sqrt(Math.max(0, 1 - (j / b) ** 2)) * a; for (let i = Math.ceil(X - span); i <= Math.floor(X + span); i++)this.put(i, Math.round(Y + j), col) }
    }
  }

  function hash(x, y, seed = 0) {
    let n = Math.imul(x + seed * 71, 374761393) + Math.imul(y + seed * 13, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function shadow(p, x, y, rx, ry) {
    p.oval(x, y, rx, ry, '#294e452e');
    if (rx > 4) p.oval(x - 1, y, rx * .72, ry * .72, '#294b423d');
  }

  const hardwood = [
    ['#284d40', '#376348', '#51824e', '#72a05c', '#93b86b', '#b0c77b'],
    ['#2c5141', '#3b694a', '#508352', '#69a363', '#85b474', '#a7c781'],
    ['#314e3b', '#49673b', '#688641', '#8aa447', '#a7b95a', '#c1c972'],
    ['#2e5146', '#396b51', '#50895c', '#73a66a', '#94b976', '#b2cb88']
  ];
  const pineColors = [
    ['#244e42', '#2e624b', '#3e7a55', '#5a925e', '#79a969', '#95b874'],
    ['#244e49', '#2c6556', '#3e7c62', '#5a9570', '#76a87d', '#91bb87'],
    ['#294b3d', '#386449', '#4b7c4f', '#689357', '#83a763', '#9fb978']
  ];

  function foliage(p, cx, cy, rx, ry, scale, palette, seed) {
    rx *= scale; ry *= scale;
    const shift = hash(seed, 9) * 6;
    if (p.R > 1) {
      // Finer leaves: a ragged rim, clumps, single lit leaves and dithered steps between the tones.
      for (let j = Math.floor(-ry * 2 - 2); j <= ry * 2 + 2; j++) for (let i = Math.floor(-rx * 2 - 2); i <= rx * 2 + 2; i++) {
        const x = i / 2, y = j / 2, nx = x / rx, ny = y / ry, a = Math.atan2(ny, nx), radius = nx * nx + ny * ny;
        const edge = 1 + .13 * Math.sin(a * 5 + shift) + .08 * Math.sin(a * 8 - shift * .8) + (hash(i >> 1, j >> 1, seed + 5) - .5) * .22;
        if (radius > edge) continue;
        const z = Math.sqrt(Math.max(0, 1 - radius / edge)), cluster = hash(Math.floor((x + cx + y * .5) / 3), Math.floor((y + cy) / 2), seed) - .5;
        const light = .52 * z - .29 * nx - .48 * ny + .27 * cluster + .2 * (hash(i >> 1, j, seed + 3) - .5) + (bay(i + 64, j + 64) - .5) * .17;
        p.put(Math.round(cx * 2) + i, Math.round(cy * 2) + j, rgba(palette[light < -.29 ? 0 : light < .02 ? 1 : light < .30 ? 2 : light < .57 ? 3 : light < .80 ? 4 : 5]));
      }
      return;
    }
    for (let y = Math.floor(-ry - 1); y <= ry + 1; y++) {
      for (let x = Math.floor(-rx - 1); x <= rx + 1; x++) {
        const nx = x / rx, ny = y / ry, a = Math.atan2(ny, nx);
        const radius = nx * nx + ny * ny;
        const edge = 1 + .13 * Math.sin(a * 5 + shift) + .08 * Math.sin(a * 8 - shift * .8);
        if (radius > edge) continue;
        const z = Math.sqrt(Math.max(0, 1 - radius / edge));
        const cluster = hash(Math.floor((x + cx + y * .5) / 3), Math.floor((y + cy) / 2), seed) - .5;
        const light = .52 * z - .29 * nx - .48 * ny + .29 * cluster;
        const value = light < -.29 ? 0 : light < .02 ? 1 : light < .30 ? 2 : light < .57 ? 3 : light < .80 ? 4 : 5;
        p.dot(cx + x, cy + y, palette[value]);
      }
    }
  }

  function oak(p, v) {
    const pal = hardwood[v % hardwood.length];
    const s = [.98, .88, 1.04, .95][v % 4], lean = (v % 3) - 1;
    shadow(p, 5, 0, 10 * s, 3.2 * s);
    p.poly([[-3, 0], [-1, -5], [-2, -13], [1, -16], [2, -6], [2, -2], [4, 0]], '#514e37');
    p.line(-1, -1, -1, -11, '#886e47'); p.dot(-2, -1, '#a18c5c');
    p.line(0, -7, -6 + lean, -15, '#775f40');
    p.line(1, -7, 6 + lean, -13, '#554d37'); p.line(-1, -8, -5 + lean, -14, '#9a8250');
    const clumps = [[-6, -16, 5, 5.1], [5, -16.3, 5.8, 5], [7, -20, 5, 5.2], [.5, -23, 6.2, 6], [-5, -22.5, 6, 5.6], [-8, -18.4, 4.4, 4.1], [-3, -17.3, 5.5, 4.3], [3, -18.3, 4.8, 4.4], [-1.4, -22, 4.5, 4.2]];
    clumps.forEach(([x,y,rx,ry], n) => {
      const spread = (v % 2 ? .5 : 1) * (hash(v, n) - .5) * 2;
      foliage(p, Math.round(x*s + lean + spread), Math.round((y+8)*s-8), rx, ry, s, pal, n + v*19);
    });
  }

  function birch(p, v) {
    const pal = [ ['#425c40','#5a7545','#76974e','#98b456','#b4c86b','#cedc87'],
      ['#375946','#4d754b','#6a9455','#8ab269','#a4c477','#bfd38a'],
      ['#495f3d','#687745','#8e984c','#aeb55d','#c6c873','#d9d690'] ][v%3];
    const lean = v % 3 - 1;
    shadow(p, 3, 0, 7.2, 2.1);
    p.line(-1, -1, -2, -12, '#566552'); p.line(1, -1, 0, -13, '#5f6652');
    p.line(0, -1, -1, -13, '#efe6bc'); p.line(-1, -13, -3, -22, '#d6d5a8');
    p.line(-1, -10, 4, -18, '#c8cba0'); p.line(-1, -14, -5, -18, '#dad7b0');
    [-3, -6, -11].forEach((y,n) => p.dot(n === 1 ? -1 : 0,y,'#757963'));
    const clumps = [[-4,-20,4.4,5.3],[4,-20,4.6,5.5],[2,-24,5.3,6.1],[-2,-27,4.6,5],[-5,-24,4.5,5.1],[-1,-20.5,3.8,4.5]];
    clumps.forEach(([x,y,rx,ry],n) => foliage(p,Math.round(x+lean),y+(v%2?1:0),rx,ry,v%2?.92:1,pal,43+n+v*14));
  }

  function pineTier(p, x, y, w, h, pal, seed) {
    const points = [[0,-1], [.31,-.59], [.26,-.60], [.6,-.31], [.46,-.35], [.91,-.10], [.75,-.13], [1,0], [.54,-.02], [.59,.03], [.16,0], [.09,.06], [-.23,.02], [-.29,.06], [-.6,.01], [-.91,0], [-.68,-.12], [-1,-.07], [-.54,-.32], [-.68,-.29], [-.3,-.59], [-.4,-.52]];
    const geom = a => a.map(([a,b]) => [x+a*w,y+b*h]);
    p.poly(geom(points),pal[0]);
    p.poly(geom([[0,-.94],[.3,-.56],[.34,-.48],[.83,-.13],[.44,-.17],[.58,-.09],[.1,-.08],[-.02,.01],[-.29,-.04],[-.65,-.05],[-.54,-.16],[-.8,-.13],[-.35,-.43],[-.48,-.39],[-.15,-.68]]),pal[1]);
    p.poly(geom([[0,-.95],[.08,-.71],[-.01,-.7],[.18,-.47],[.1,-.46],[.42,-.19],[.15,-.24],[.23,-.13],[-.16,-.20],[-.52,-.08],[-.34,-.24],[-.72,-.15],[-.27,-.49],[-.46,-.4]]),pal[2]);
    p.poly(geom([[-.07,-.81],[-.10,-.60],[.04,-.44],[-.15,-.47],[-.09,-.35],[-.36,-.28],[-.65,-.18],[-.25,-.52],[-.35,-.48]]),pal[3]);
    p.line(x-w*.36, y-h*.39,x-w*.18,y-h*.54,pal[4]);
    if (w > 6) {
      p.line(x-w*.59,y-h*.19,x-w*.39,y-h*.27,pal[3]);
      p.dot(x+w*.22,y-h*.29,pal[3]); p.dot(x-w*.15,y-h*.42,pal[4]);
      if (seed%2) p.dot(x-w*.18,y-h*.59,pal[5]);
    }
  }

  function pine(p, v) {
    const s = [.94,1.04,.85,1,.92,1.08,.9][v%7];
    const pal = pineColors[v%3];
    const x=v%3-1;
    shadow(p, 4, 0, 8.2*s, 2.6*s);
    p.line(-1,-1,-1,-10,'#796c46'); p.line(0,-1,0,-12,'#514e37'); p.dot(-2,0,'#7a784a');
    pineTier(p,x,-5,10*s,12*s,pal,1+v);
    pineTier(p,x,-10*s-2,8.4*s,12*s,pal,2+v);
    pineTier(p,x,-16*s-2,6.6*s,10.5*s,pal,3+v);
    pineTier(p,x,-22*s-1,4.7*s,10*s,pal,4+v);
    p.line(x,-32*s-1,x,-33*s-1,pal[2]); p.dot(x-1,-30*s,pal[4]);
  }

  function bush(p,v) {
    const pal=hardwood[v%4];
    shadow(p,2,0,7,1.8);
    p.line(-4,0,4,0,'#435741');
    foliage(p,-3,-3,4.3,3,1,pal,7+v); foliage(p,2,-4,4.8,3.7,1,pal,23+v);
    foliage(p,-2,-5,3.9,3.6,.95,pal,41+v);
  }

  function rock(p,v) {
    const s=[1,.80,.95,1.1,.7][v%5], x=v%3-1;
    const points=a=>a.map(([a,b])=>[x+a*s,b*s]);
    shadow(p,2,0,7*s,2*s);
    p.poly(points([[-6,-1],[-5,-4],[-2,-7],[2,-8],[5,-5],[6,-1],[3,0],[-2,1]]),'#596a58');
    p.poly(points([[-5,-2],[-4,-4],[-2,-6],[2,-7],[4,-5],[2,-3],[-2,-2]]),'#a4b19a');
    p.poly(points([[-2,-2],[2,-3],[4,-5],[5,-2],[4,-1],[0,0]]),'#859580');
    p.line(x-3*s,-4*s,x-1*s,-6*s,'#c5cdb4');
    if(v%2===0){p.poly([[6,0],[7,-2],[9,-2],[10,0],[8,1]],'#7b8b72');p.line(7,-2,9,-2,'#b5c0a4');}
  }

  function reeds(p,v) {
    for(let i=0;i<7;i++){
      const x=Math.round((hash(i,v,1)-.5)*8), height=4+Math.round(hash(i,v,3)*6), bend=Math.round((hash(i,v,4)-.5)*5);
      p.line(x,0,x+bend,-height,['#59754d','#78915a','#93a962'][i%3]);
      if(i%3===0) p.box(x+bend,-height-1,1,3,'#9a7751');
    }
    p.line(-2,1,2,1,'#60885c');
  }

  function flowers(p,v) {
    const petals=[['#e8997c','#fff0c5'],['#e6be61','#fff3a2'],['#e6e9c4','#fff9e5'],['#b9abd6','#e0c9df'],['#e29691','#ffdec0']][v%5];
    shadow(p,1,0,7,2.3);
    for(let i=0;i<12;i++){
      const x=Math.round((hash(i,v,11)-.5)*13), y=Math.round((hash(i,v,12)-.5)*3);
      const tall=2+Math.round(hash(i,v,13)*4);
      p.line(x,y,x+(i%3-1),y-tall,'#64804f'); p.dot(x+1,y-2,'#8f9f54');
      const xx=x+i%3-1, yy=y-tall; p.dot(xx,yy,petals[0]);
      if (i%2===0) p.dot(xx-1,yy,petals[0]); p.dot(xx,yy-1,petals[1]);
    }
  }

  // Landscape plants. Each one is drawn from a field reference so a course
  // reads as its own place: hedgerow hawthorn, wind-bent Monterey cypress,
  // California fan palms, desert cactus and creosote, Irish gorse and marram.
  function hawthorn(p,v) {
    const pal=hardwood[(v+1)%4];
    shadow(p,3,0,8.5,2.4);
    p.line(-1,0,-1,-6,'#5d5039');p.line(0,0,1,-7,'#4b4434');p.line(-1,-5,-4,-9,'#6b5b40');
    foliage(p,-4,-9,5.2,4.4,1,pal,61+v);foliage(p,3,-10,5.6,4.8,1,pal,73+v);foliage(p,-1,-14,5,4.2,1,pal,89+v);
    const blossom=v%2?['#f3ecd8','#fffaf0']:['#f1e4dc','#fff6f2'];
    for(let i=0;i<14;i++){
      const x=Math.round((hash(i,v,31)-.5)*14),y=-6-Math.round(hash(i,v,32)*12);
      p.dot(x,y,blossom[i%2]);
    }
    if(v>1)for(let i=0;i<5;i++)p.dot(Math.round((hash(i,v,33)-.5)*12),-7-Math.round(hash(i,v,34)*9),'#b8423a');
  }

  function cypress(p,v) {
    const pal=['#26473c','#2f5a46','#3d6c4f','#55825a','#6f9762','#8dab72'];
    const lean=[5,6,4,7][v%4],s=[1,.92,1.06,.96][v%4];
    shadow(p,6,0,11*s,2.8*s);
    p.poly([[-2,0],[-1,-6],[1,-11],[3,-15],[5,-16],[3,-11],[2,-5],[2,0]],'#4f4130');
    p.line(-1,-1,0,-8,'#7d6648');p.line(1,-10,-4,-15,'#5b4934');p.line(2,-12,lean+3,-17,'#5b4934');
    // Flat, wind-sheared canopy layers streaming away from the sea.
    const decks=[[-5,-15,7,2.6],[lean,-18,9,2.8],[lean-3,-21,8,2.4],[lean+4,-22,6,2.1],[lean-1,-25,6,2]];
    decks.forEach(([x,y,rx,ry],n)=>foliage(p,Math.round(x*s),Math.round(y*s),rx,ry,s,pal,101+n+v*7));
  }

  function palm(p,v) {
    const s=[1,.9,1.08,.95][v%4],bend=[2,-2,3,1][v%4];
    shadow(p,3,0,7*s,2*s);
    const top=Math.round(-30*s);
    const trunkX=t=>Math.round(bend*t*t);
    for(let i=0;i<=30;i++){
      const t=i/30,x=trunkX(t),y=Math.round(top*t);
      p.box(x-1,y,3,1,i%3===0?'#6a5238':'#8a6c48');p.dot(x+1,y,'#a98a5d');
    }
    // A shaggy skirt of dead fronds hugs the trunk below the crown, as on oasis fan palms.
    for(let r=0;r<8;r++){
      const y=top+1+r,x=trunkX((y)/top),w=Math.max(3,8-r);
      p.box(x-Math.floor(w/2),y,w,1,r%2?'#9b7d4f':'#b39563');
      if(r%3===0)p.dot(x-Math.floor(w/2),y+1,'#7d6340');
    }
    const greens=['#2f5a3b','#437447','#5c9152','#7dac61'];
    const cx=bend,cy=top-1;
    for(let f=0;f<11;f++){
      const a=Math.PI*(1+f/10),len=(12+hash(f,v,41)*4)*s,droop=3+hash(f,v,42)*3;
      let px=cx,py=cy;
      for(let k=1;k<=10;k++){
        const t=k/10,x=Math.round(cx+Math.cos(a)*len*t),y=Math.round(cy+Math.sin(a)*len*t*.62+droop*t*t);
        p.line(px,py,x,y,greens[(f+k)%2?1:2]);if(k<8)p.line(px,py-1,x,y-1,greens[2]);
        if(k>3)p.dot(x,y+1,greens[0]);
        px=x;py=y;
      }
      p.dot(px,py,greens[3]);
    }
    p.oval(cx,cy,3,2,'#3d6b45');p.dot(cx-1,cy-1,greens[3]);
  }

  function cactus(p,v) {
    const pal=['#3f6b46','#558652','#6f9d5e','#93ba72'];
    shadow(p,2,0,6,1.8);
    if(v%2===0){
      // Columnar cactus with two arms.
      const h=[17,14,19,15][v%4];
      p.box(-2,-h,5,h,pal[1]);p.box(-1,-h,1,h,pal[2]);p.box(2,-h,1,h,pal[0]);p.box(-1,-h-1,3,1,pal[2]);
      p.box(-6,-11,3,6,pal[1]);p.box(-6,-6,4,2,pal[1]);p.box(-5,-11,1,6,pal[2]);
      p.box(4,-14,3,5,pal[1]);p.box(3,-10,4,2,pal[1]);p.box(5,-14,1,5,pal[3]);
      for(let i=0;i<6;i++)p.dot(-1+(i%3)*2,-3-i*2,'#e6dfb0');
      if(v===2){p.dot(0,-h-2,'#e88b9b');p.dot(1,-h-2,'#f7c15c')}
    }else{
      // Barrel cactus with a crown of yellow flowers.
      p.oval(0,-4,4.6,4.4,pal[1]);p.oval(-1,-5,3,3.4,pal[2]);
      for(let i=-3;i<=3;i+=2)p.line(i,-7,i,-1,pal[0]);
      p.dot(-1,-9,'#f2c45a');p.dot(1,-9,'#f7d97a');p.dot(0,-10,'#e9a94a');
      p.oval(7,-2,2.4,2.2,pal[1]);p.dot(7,-4,'#f2c45a');
    }
  }

  function creosote(p,v) {
    const pal=['#4d5a33','#66733d','#7f8c47','#9aa555','#b5ba6b','#cbcf86'];
    shadow(p,2,0,7,1.8);
    for(let i=0;i<6;i++)p.line(0,0,Math.round((hash(i,v,51)-.5)*10),-4-Math.round(hash(i,v,52)*5),'#6b5a40');
    foliage(p,-3,-5,4,2.8,1,pal,121+v);foliage(p,3,-6,4.2,3.2,1,pal,131+v);foliage(p,0,-8,3.6,2.6,1,pal,141+v);
    for(let i=0;i<4;i++)p.dot(Math.round((hash(i,v,53)-.5)*10),-5-Math.round(hash(i,v,54)*5),'#ead45f');
  }

  function gorse(p,v) {
    const pal=['#2d4632','#3a5a3a','#4d6f40','#62844a','#7b9a55','#94ad63'];
    shadow(p,3,0,9,2.4);
    foliage(p,-4,-4,5,3.6,1,pal,151+v);foliage(p,3,-5,5.6,4,1,pal,163+v);foliage(p,-1,-8,4.6,3.4,1,pal,177+v);
    // Dense yellow flowers, the signature of Irish links gorse.
    const gold=['#f2c230','#f7d65a','#e6a92a'];
    const count=v%2?32:26;
    for(let i=0;i<count;i++){
      const x=Math.round((hash(i,v,61)-.5)*15),y=-2-Math.round(hash(i,v,62)*9);
      if(Math.abs(x)<8-Math.max(0,-y-7))p.dot(x,y,gold[i%3]);
    }
  }

  function marram(p,v) {
    const blades=['#a3a05e','#bdb56d','#d6cc8a','#8f9156','#c9c07c'];
    shadow(p,1,0,7,1.8);
    p.oval(0,-1,4,1.5,'#8f8a58');
    for(let i=0;i<20;i++){
      const x=Math.round((hash(i,v,71)-.5)*11),h=7+Math.round(hash(i,v,72)*8),lean=Math.round((hash(i,v,73)-.3)*7);
      p.line(x,0,x+Math.round(lean/2),-Math.round(h/2),blades[i%5]);
      p.line(x+Math.round(lean/2),-Math.round(h/2),x+lean,-h,blades[(i+2)%5]);
      if(i%5===0)p.line(x+lean,-h,x+lean+1,-h-3,'#e3d8a4');
    }
  }

  // The building is a small axonometric model. Its columns, porch and windows
  // share the same world coordinates as the roofs and facade.
  function clubhouse(p) {
    const at = (u,v,z=0) => [Math.round(u-v),Math.round((u+v)*.47-z-15)];
    const face = (corners,c) => p.poly(corners.map(a=>at(...a)),c);
    const edge = (a,b,c) => p.line(...at(...a),...at(...b),c);
    function solid(u0,u1,v0,v1,z0,z1,top,front,side) {
      face([[u0,v1,z0],[u1,v1,z0],[u1,v1,z1],[u0,v1,z1]],front);
      face([[u1,v0,z0],[u1,v1,z0],[u1,v1,z1],[u1,v0,z1]],side);
      face([[u0,v0,z1],[u1,v0,z1],[u1,v1,z1],[u0,v1,z1]],top);
    }
    function wallRect(axis, fixed, a,b,z0,z1,c) {
      const vec=(n,z)=>axis==='v'?[n,fixed,z]:[fixed,n,z];
      face([vec(a,z0),vec(b,z0),vec(b,z1),vec(a,z1)],c);
    }
    function windowAt(axis,wall,start,end,z0,z1,side=false) {
      const vec=(n,z)=>axis==='v'?[n,wall,z]:[wall,n,z];
      wallRect(axis,wall,start-.6,end+.6,z0-.7,z1+.5,side?'#bdae86':'#f4dfad');
      wallRect(axis,wall,start,end,z0,z1,'#586b5e');
      const mid=(start+end)/2, midz=(z0+z1)/2;
      edge(vec(start+.6,z1-1),vec(end-.5,z1-1),'#9eafa0');
      edge(vec(start+.8,z0+1),vec(start+.8,z1-1.5),'#84a69a');
      edge(vec(mid,z0),vec(mid,z1),side?'#c6bf93':'#ead7a5');
      edge(vec(start,midz),vec(end,midz),side?'#c3bc93':'#e8d4a1');
      edge(vec(start-.5,z0-.5),vec(end+.8,z0-.5),'#816c53');
    }
    const roof=['#89483c','#a04f3f','#b76149','#cc7653','#d88861','#e7a477'];
    const wall='#ebd8a8', wallSide='#c7b890';
    // Angled ground and the limestone footings.
    const footprint=[[-23,-13],[24,-13],[25,20],[-23,20]];
    p.poly(footprint.map(([u,v])=>{const [x,y]=at(u,v);return[x+4,y+2];}),'#294f4935');
    solid(-23,22,-10,16,0,1.5,'#d1c8a0','#8f977b','#7c8b77');
    // Porch floorboards and their outer fascia.
    solid(-22.5,23,-10.5,17.5,1.5,2.8,'#c5b58c','#a19574','#867e66');
    for(let u=-20;u<23;u+=3.2) edge([u,10.2,2.9],[u,17,2.9],'#b4a882');
    for(let v=-7;v<17;v+=3.1) edge([18.2,v,2.9],[23,v,2.9],'#b4a882');
    // Four approach steps lead into the veranda at the middle of the front.
    for(let i=3;i>=0;i--) solid(0,10,17+i*1.2,18.8+i*1.15,0,2.8-i*.65,'#d7c9a6','#adab8b','#9c987d');
    solid(-21,18,-10.5,10.5,2.8,17,wall,wall,wallSide);
    wallRect('v',10.6,-20.8,17.9,3.3,14,'#d0bf95');
    wallRect('u',18.1,-10.4,10.4,3.3,14,'#b6ab87');
    wallRect('v',10.7,-20.8,17.8,3,4.2,'#a39672');
    wallRect('u',18,-10.5,10.5,3,4.2,'#9a8d72');
    // Cream timber, blue windows and dark oak door.
    [-19,-9,1,13,17].forEach(u=>wallRect('v',10.7,u,u+.55,3.5,16.6,'#bea57d'));
    [-16.7,-8.1,9.8].forEach(u=>windowAt('v',10.9,u,u+4.8,4.7,11.7));
    wallRect('v',10.9,.1,6.5,3,13,'#b49d73');
    wallRect('v',11,.8,5.8,3.3,11.9,'#59695b');
    wallRect('v',11.1,1.8,4.8,7.8,10.8,'#8ba79a');
    p.dot(...at(5,11.2,6.4),'#f0c779');
    [-7.8,.8].forEach(v=>windowAt('u',18.1,v,v+5,5.1,11.9,true));
    // Porch columns and low railings, matte ivory against dark paneled windows.
    const post=(u,v) => {
      solid(u-.8,u+.8,v-.75,v+.75,2.8,4.3,'#d6c8a3','#ead9b0','#aeac8b');
      edge([u,v,4.3],[u,v,13.2],'#eee2ba');
      const [x1,y1]=at(u,v,4.3),[x2,y2]=at(u,v,13.2); p.line(x1+1,y1,x2+1,y2,'#a6a68b');
    };
    [-20,-10,-1,11,20].forEach(u=>post(u,14.7));
    [-8,1.5,10.5].forEach(v=>post(20.8,v));
    for(const [lo,hi] of [[-20,-10],[-10,-1],[11,20]]) {
      edge([lo,14.7,6.3],[hi,14.7,6.3],'#f0dfb7');
      edge([lo,14.7,4.4],[hi,14.7,4.4],'#dfd1aa');
      for(let u=lo+2.7;u<hi;u+=3.6) edge([u,14.7,3.5],[u,14.7,6.1],'#cfcaac');
    }
    edge([20.8,-8,6.5],[20.8,14.5,6.5],'#d7d1ad');
    // Two lower standing-seam porch roofs.
    face([[-23,10.5,15],[20,10.5,15],[22.1,15.6,12.9],[-23,15.6,12.9]],'#6c8676');
    for(let u=-22;u<19;u+=4.1) edge([u,10.8,14.9],[u,15.4,13],'#829b89');
    edge([-23,15.6,12.9],[22.1,15.6,12.9],'#435e55');
    edge([-23,15.6,12.1],[22.1,15.6,12.1],'#e4d7ae');
    face([[18,-12,15],[22.1,-12,12.8],[22.1,15.6,12.8],[18,10.5,15]],'#526e64');
    for(let v=-10;v<12;v+=4) edge([18,v,15],[22.1,v+1.1,12.9],'#6f8b7a');
    edge([22.1,-12,12.7],[22.1,15.6,12.7],'#405b54');
    edge([22.1,-12,12],[22.1,15.6,12],'#d4c7a2');
    // Main gable and a small attic vent.
    face([[18,-11,16.4],[18,11,16.4],[18,0,27.5]],'#d0bd90');
    edge([18,-9,17.1],[18,9,17.1],'#a38967');
    wallRect('u',18.3,-1.7,1.7,18.8,22.4,'#6c7d6a');
    edge([18.5,-1.2,21.3],[18.5,1.4,21.3],'#b1b69c');
    // The back and front roof planes use short broken tile runs.
    face([[-23,-12.5,17],[20,-12.5,17],[20,.1,28],[-23,.1,28]],roof[4]);
    face([[-23,.1,28],[20,.1,28],[20,12.5,17],[-23,12.5,17]],roof[2]);
    const zAt=v=>28-11*Math.abs(v)/12.5;
    for(let row=1;row<6;row++) {
      for(const sign of [-1,1]){
        const v=row*2.06*sign;
        for(let u=-23-(row%2)*2.5;u<19.7;u+=5.6) {
          const lo=Math.max(u,-22.6), hi=Math.min(u+4.4,19.6);
          if(hi-lo<1) continue;
          const tile=hash(Math.round(u*2),row,sign+5);
          const shade=sign<0?(tile>.55?roof[5]:roof[3]):(tile>.73?roof[4]:tile>.30?roof[3]:roof[1]);
          edge([lo,v,zAt(v)],[hi,v,zAt(v)],shade);
          if(tile>.73 && sign>0) edge([hi,v,zAt(v)],[hi,v-.7,zAt(v-.7)],roof[1]);
        }
      }
    }
    edge([-23,12.4,16.4],[20,12.4,16.4],roof[0]);
    edge([-22.5,12.6,15.4],[19.5,12.6,15.4],'#e5cf9e');
    edge([-23,.1,28.3],[20,.1,28.3],roof[5]);
    edge([20,0,28],[20,-12.4,17],roof[1]);
    edge([20,0,28],[20,12.5,17],roof[0]);
    edge([20,.2,27],[20,11.8,16.4],'#ead8ac');
    // Front dormer with a small paned window and red cap.
    face([[-11,10.4,19.7],[-3,10.4,19.7],[-3,10.4,24.1],[-7,10.4,27.5],[-11,10.4,24.1]],'#f0d9a5');
    wallRect('v',10.5,-9.1,-5.1,20.4,23.7,'#637d72');
    edge([-7.1,10.6,20.4],[-7.1,10.6,23.7],'#d1ccaa');
    face([[-12,11.3,23.7],[-7,11.3,28.3],[-7,4.8,29],[-12,4.8,24.6]],roof[4]);
    face([[-7,11.3,28.3],[-2,11.3,23.7],[-2,4.8,24.6],[-7,4.8,29]],roof[1]);
    edge([-12,11.3,23.7],[-7,11.3,28.3],roof[5]);
    edge([-7,11.3,28.3],[-2,11.3,23.7],roof[0]);
    // Brick chimney and pale coping.
    solid(-17,-14,-4,-1,26.4,32.7,'#aa8067','#bc8d6d','#8c705d');
    edge([-16.6,-.9,29.2],[-14.3,-.9,29.2],'#d5aa80');
    solid(-17.7,-13.4,-4.6,-.4,32.1,33.6,'#d0b08e','#bf9e7d','#9f836d');
    // An open louvered cupola with a dark green hipped roof and pennant.
    solid(2,7,-2.4,2.5,26.6,31.2,'#e3d7b2','#ecdbac','#c7c4a1');
    wallRect('v',2.6,3.1,5.9,27.4,30.1,'#6c8775');
    wallRect('u',7,-1.5,1.2,27.4,30.1,'#617b6d');
    face([[.9,3.6,31.1],[8.1,3.6,31.1],[4.5,0,35.4]],'#738876');
    face([[8.1,3.6,31.1],[8.1,-3.5,31.1],[4.5,0,35.4]],'#4a655b');
    edge([.9,3.6,31.1],[4.5,0,35.4],'#9cac91');
    const [fx,fy]=at(4.5,0,35.4);
    p.line(fx,fy,fx,fy-7,'#586f60');
    p.poly([[fx+1,fy-7],[fx+7,fy-6],[fx+5,fy-5],[fx+1,fy-4]],'#d87255');
    p.line(fx+1,fy-7,fx+4,fy-7,'#f29a70');
    for(const [u,v] of [[-20,19],[15,19.4]]){
      const [x,y]=at(u,v); p.poly([[x-2,y-3],[x+2,y-3],[x+1,y],[x-1,y]],'#a97454');
      p.oval(x,y-3.8,2.1,1.85,'#668855'); p.dot(x-1,y-5,'#99ad6c');
    }
  }

  function bench(p) {
    shadow(p,1,0,8,2);
    p.line(-6,-3,-6,0,'#496558');p.line(2,-1,2,2,'#496558');p.line(5,-3,5,0,'#577266');
    p.poly([[-7,-4],[-4,-6],[6,-3],[3,-1]],'#8e694d');
    p.line(-6,-4,3,-1,'#c99e64');p.line(-5,-5,4,-2,'#dec18a');
    p.line(-4,-5,-4,-9,'#556c59');p.line(5,-2,5,-6,'#526a59');
    p.line(-5,-9,6,-5,'#ab8254');p.line(-5,-8,6,-4,'#dbb17a');
    p.line(-5,-6,5,-3,'#bd9663');
  }

  function restroom(p) {
    shadow(p,1,0,10,3);
    p.poly([[-8,-13],[1,-9],[1,0],[-8,-4]],'#e1d3b2');
    p.poly([[1,-9],[9,-13],[9,-4],[1,0]],'#b7c9ae');
    p.poly([[3,-8],[8,-10],[8,-4],[3,-2]],'#437a73');
    p.line(6,-6,6,-6,'#e8d699');
    p.poly([[-10,-13],[-2,-18],[10,-14],[2,-9]],'#5c8780');
    p.line(-9,-13,2,-9,'#80a59a');
    p.line(2,-9,10,-13,'#375f5a');
    p.poly([[-7,-11],[-2,-9],[-2,-5],[-7,-7]],'#447b75');
    p.line(-5,-9,-4,-9,'#fbf5df');
    p.line(-5,-7,-4,-7,'#fbf5df');
  }
  function kiosk(p) {
    shadow(p,2,0,10,3);
    p.poly([[-8,-3],[-1,0],[8,-4],[8,-11],[-1,-15],[-8,-12]],'#b59d72');
    p.poly([[-8,-12],[-1,-9],[-1,0],[-8,-3]],'#e8cea0');
    p.poly([[-1,-9],[8,-13],[8,-4],[-1,0]],'#c7ba88');
    p.poly([[-6,-10],[-2,-9],[-2,-6],[-6,-7]],'#577c70');
    p.poly([[0,-8],[7,-11],[7,-7],[0,-4]],'#557267');
    p.line(-8,-6,-1,-3,'#f6dfab');p.line(-1,-3,8,-7,'#ede1b4');
    p.line(-4,-6,-4,-2,'#b49366');p.line(4,-5,4,-2,'#a78f68');
    p.poly([[-10,-12],[-1,-17],[10,-13],[1,-8]],'#a4674d');
    p.poly([[-10,-13],[-2,-18],[1,-15],[-7,-11]],'#cf7757');
    p.poly([[-7,-11],[1,-15],[4,-14],[-4,-10]],'#f4d6a1');
    p.poly([[-4,-10],[4,-14],[7,-14],[-1,-9]],'#cf7757');
    p.poly([[-1,-9],[7,-14],[10,-13],[2,-8]],'#f1d29c');
    p.line(-10,-12,-1,-8,'#b37055');p.line(1,-8,10,-12,'#995d48');
    p.line(-2,-18,8,-14,'#f4d6a1');
    p.line(0,-18,0,-22,'#67796a');p.poly([[1,-22],[6,-21],[1,-19]],'#d67e59');
  }

  function sprinkler(p,v,anim) {
    shadow(p,1,0,4,1.3);p.oval(0,0,2.7,1.1,'#59796a');p.line(0,-1,0,-3,'#aabcb0');p.line(-2,-3,2,-3,'#d1d6be');
    const shift=anim%2;
    [[-3,-5],[-5,-7],[-8,-7],[-10,-6],[3,-5],[6,-6],[9,-5],[11,-3]].forEach(([x,y],i)=>{
      if(i%2===shift) p.dot(x,y,'#d2e5ce'); else p.dot(x,y+1,'#9bc9bd');
    });
  }

  function flag(p,v) {
    const cols=[['#c45940','#f0875f'],['#c25d43','#ec9568'],['#bd6744','#eca461']][v%3];
    p.oval(1,0,2.4,1,'#5a7956');p.line(0,-1,0,-14,'#627562');p.line(-1,-1,-1,-14,'#f4eac5');
    p.poly([[0,-15],[3,-15],[7,-14],[9,-14],[6,-12],[2,-11],[0,-10]],cols[0]);
    p.line(0,-15,3,-15,cols[1]);p.line(1,-14,7,-14,cols[1]);p.dot(0,-16,'#efe7c6');
  }

  function tee(p) {
    p.oval(-5,0,2,1,'#647858');p.box(-6,-2,3,2,'#e6dec1');p.box(-6,-2,2,1,'#fff2cb');
    p.oval(4,-3,2,1,'#6a805b');p.box(3,-5,3,2,'#dfd4ae');p.box(3,-5,2,1,'#f8eac5');
  }

  function ball(p) {p.oval(1,0,1.8,.8,'#4a695657');p.box(-1,-2,3,2,'#f5f0d8');p.dot(-1,-2,'#fffdf2');p.dot(1,-1,'#b9c9af');}

  function piggy(p){
    shadow(p,2,1,17,5);p.box(-11,-7,5,8,'#174739');p.box(5,-7,5,8,'#10392f');
    p.oval(-1,-13,15,10,'#123f33');p.oval(-2,-15,14,9,'#206047');p.oval(-4,-17,10,6,'#347853');
    p.line(-15,-14,-18,-16,'#164736');p.line(-18,-16,-17,-19,'#286449');p.dot(-16,-18,'#347853');
    p.oval(10,-15,8,7,'#27694d');p.poly([[6,-20],[7,-27],[13,-21]],'#42835a');
    p.poly([[8,-21],[9,-25],[11,-21]],'#184d3d');p.box(12,-17,2,2,'#112b25');
    p.oval(16,-12,5,4,'#51916a');p.box(15,-13,1,2,'#1a503d');p.box(18,-13,1,2,'#1a503d');
    p.line(-7,-22,0,-21,'#102e26');p.oval(-3,-26,3,4,'#ba873d');p.oval(-4,-27,2,3,'#ffdc73');p.line(-4,-29,-4,-26,'#fff2b2');
  }
  function atm(p){
    shadow(p,2,0,9,2);
    p.poly([[-8,-2],[4,-1],[8,-3],[8,0],[4,2],[-8,1]],'#516655');
    p.poly([[-7,-22],[5,-22],[5,0],[-7,-1]],'#298655');
    p.poly([[5,-22],[9,-24],[9,-3],[5,0]],'#17583d');
    p.poly([[-7,-22],[-3,-25],[9,-24],[5,-22]],'#74bc81');
    p.box(-7,-22,13,6,'#176140');
    // Three-pixel letters keep the marquee readable at native game scale.
    const letters=['010111101','101010111','111010111','101010101'];
    letters.forEach((row,y)=>[...row].forEach((bit,x)=>{if(bit==='1')p.dot(-6+x+Math.floor(x/3),y-21,'#e1f3c9')}));
    p.box(-5,-15,8,6,'#163e34');p.box(-4,-14,6,4,'#90dbbe');
    p.line(-3,-13,0,-13,'#d1f8d1');p.box(-6,-8,10,2,'#74b782');
    p.box(-4,-8,4,1,'#ccddbc');p.box(2,-8,2,1,'#284c40');
    p.box(-4,-5,6,2,'#184b39');p.line(-3,-4,1,-4,'#aad39c');
  }
  function waterfall(p,v,f){
    shadow(p,2,1,16,4);p.oval(0,-1,16,5,'#618e84');p.oval(0,-2,14,4,'#82c6c1');
    p.poly([[-14,-4],[-12,-18],[-7,-24],[2,-25],[10,-18],[14,-5],[7,-3]],'#617879');
    p.poly([[-12,-6],[-10,-18],[-6,-22],[-3,-21],[-6,-10]],'#94a498');
    p.poly([[-8,-23],[-3,-27],[6,-25],[9,-21],[2,-19]],'#81996e');
    p.poly([[-5,-21],[4,-23],[8,-20],[5,-16],[6,-5],[2,-2],[-5,-5],[-3,-14]],'#68acc0');
    p.line(-5,-21,4,-22,'#cef0dc');
    for(let i=0;i<4;i++){const y=-19+((f*3+i*5)%12);p.line(-3+i*2,y,-3+i*2,y+4,i%2?'#e1f6e8':'#a5e2df')}
    for(let i=0;i<5;i++)p.oval(-6+i*3,-3-(i+f)%2,3,1.3,'#d9f1de');
  }
  function duckling(p){
    shadow(p,1,1,13,4);p.oval(0,-6,12,6,'#d69b37');p.oval(-1,-8,12,6,'#f3bf42');
    p.poly([[-11,-7],[-15,-13],[-9,-11],[-6,-8]],'#f7cc53');p.oval(6,-15,6,6,'#ffd661');
    p.oval(0,-9,6,3,'#edaf37');p.box(7,-17,2,2,'#434b42');p.oval(12,-13,4,2,'#dc7f40');p.line(11,-14,15,-14,'#ffab51');
  }
  function windmill(p,v,f){
    shadow(p,2,1,11,3);p.poly([[-8,0],[-5,-19],[4,-21],[8,-2],[2,1]],'#cead7f');
    p.poly([[1,0],[2,-20],[5,-20],[8,-2]],'#ad8867');p.poly([[-8,-19],[-1,-26],[7,-20],[3,-17]],'#995a47');
    p.box(-3,-7,4,7,'#745a45');
    for(let i=0;i<4;i++){
      const ang=(i+f/4)*Math.PI/2+.35,dx=Math.cos(ang),dy=Math.sin(ang);
      p.poly([[0,-18],[dx*13,-18+dy*13],[dx*13-dy*3,-18+dy*13+dx*3],[dx*6-dy*2,-18+dy*6+dx*2]],'#f3ddb0');
      p.line(0,-18,dx*14,-18+dy*14,'#885f47');
    }
    p.oval(0,-18,2,2,'#705342');
  }
  function flamingo(p,v,f){
    shadow(p,2,0,14,4);
    p.oval(0,-2,14,5,'#627b73');p.oval(0,-4,14,4,'#b7d4c4');p.oval(0,-4,12,3,'#65aeb2');
    p.line(-3,-13,-3,-5,'#ad6456');p.line(1,-12,3,-9,'#ad6456');p.line(3,-9,0,-6,'#ad6456');
    p.oval(-3,-16,7,4,'#cd6373');p.oval(-4,-17,6,3,'#fa99a3');
    p.poly([[-9,-16],[-13,-21],[-6,-19]],'#c85b72');
    p.line(2,-17,5,-24,'#e88392');p.line(3,-17,6,-24,'#f9a6ab');p.oval(6,-25,3,2,'#f699a4');
    p.dot(7,-26,'#393e41');p.box(8,-25,3,2,'#f2cc9f');p.dot(10,-23,'#373b3d');
    for(let i=0;i<7;i++)p.dot(10+Math.sin(i/7*Math.PI)*3,-22+i*2.7+f%2,'#d4f4e9');
  }
  function saucer(p,v,f){
    shadow(p,2,0,16,4);
    for(const x of [-8,8]){p.line(x,-7,x*1.4,0,'#4a5962');p.box(x*1.4-2,0,5,1,'#63727a')}
    p.oval(0,-9,16,6,'#52576f');p.oval(-1,-11,15,4,'#aab4bf');
    p.oval(-1,-15,8,7,'#547e87');p.oval(-2,-16,6,5,'#8fd2c1');
    p.oval(0,-16,3,3,'#6c9d6a');p.dot(-1,-16,'#293f44');p.dot(1,-16,'#293f44');
    p.line(-5,-18,-3,-20,'#def2dc');
    for(let i=0;i<5;i++)p.box(-12+i*6,-9+Math.round(Math.sin(i*Math.PI/4)*2),2,1,(i+f)%3?'#d2d396':'#fff699');
  }
  function gumball(p){
    shadow(p,2,0,9,3);p.oval(0,-1,8,3,'#7c493e');
    p.poly([[-7,-2],[-5,-13],[5,-13],[7,-2],[0,0]],'#c75748');
    p.box(-2,-10,5,3,'#bcbaa4');p.line(-1,-9,2,-9,'#57645c');p.box(-2,-5,5,2,'#643e37');
    p.oval(0,-20,10,10,'#709691');p.oval(-1,-21,8,8,'#c7dfcd');
    const candy=['#dc7867','#749cb6','#f4c95c','#88aa63','#bb80a3'];
    for(let i=0;i<10;i++){const row=Math.floor(i/4);p.oval(-6+(i%4)*4+(row===2?3:0),-17-row*3,2,2,candy[(i*3)%5])}
    p.line(-7,-23,-5,-26,'#f6f9e4');p.oval(0,-29,5,2,'#ac4a41');p.box(-1,-32,3,2,'#d9b055');
  }
  function beacon(p,v,f){
    shadow(p,2,0,10,3);
    p.poly([[-8,0],[-4,-26],[4,-26],[8,0],[0,2]],'#e9dfbf');
    p.poly([[-6,-10],[-5,-15],[5,-15],[6,-10]],'#bd5b46');
    p.poly([[2,0],[1,-25],[4,-25],[8,0]],'#afa78e');
    p.box(-2,-6,3,7,'#606d64');p.box(-6,-27,13,2,'#465d60');
    p.box(-4,-32,9,5,'#596e6e');p.box(-3,-31,7,3,'#e9b75f');p.box(-3+f,-31,2,3,'#fff4ae');
    p.poly([[-6,-32],[0,-37],[6,-32]],'#a84f42');p.dot(0,-38,'#554b40');
  }
  function amenityBuilding(p,roof,wall,height=24){
    shadow(p,0,6,35,12);
    p.poly([[-31,-1],[0,14],[32,-2],[1,-17]],'#c7ba91');
    p.poly([[-24,-6],[0,6],[25,-7],[1,-19]],'#f2e3bb');
    p.poly([[-24,-6],[-24,-height],[0,-height+12],[0,6]],wall);
    p.poly([[0,6],[0,-height+12],[25,-height],[25,-7]],'#b7b38f');
    p.poly([[-27,-height],[0,-height-14],[28,-height],[1,-height+14]],roof);
    p.line(-27,-height,0,-height-14,'#ead5a1');
    for(let i=0;i<3;i++){
      const x=-20+i*7,y=-height+7+i*3;
      p.poly([[x,y],[x+4,y+2],[x+4,y+8],[x,y+6]],'#6c9994');
      p.poly([[4+i*7,-height+16-i*3],[8+i*7,-height+14-i*3],[8+i*7,-height+20-i*3],[4+i*7,-height+22-i*3]],'#557a75');
    }
    p.poly([[-3,5],[-3,-7],[2,-5],[2,7]],'#526e5d');
    p.line(-23,-6,0,6,'#f6e8c5');
  }
  function bar(p){
    amenityBuilding(p,'#9b553d','#dbbd89',20);
    for(const [x,y] of [[-22,5],[19,6]]){
      p.line(x,y,x,y-13,'#725c43');
      p.poly([[x-9,y-12],[x,y-17],[x+9,y-12],[x,y-8]],'#3e886c');
      p.line(x-7,y-12,x,y-15,'#aad69d');
      p.oval(x,y,5,2,'#9a7950');
      p.box(x-6,y+3,3,3,'#f0d49a');p.box(x+4,y+2,3,3,'#f0d49a');
    }
    p.box(-7,-30,15,6,'#315e45');p.line(-4,-27,4,-27,'#e7d590');
  }
  function drivingRange(p){
    shadow(p,0,6,49,16);
    p.poly([[-47,-3],[4,21],[48,-1],[-4,-25]],'#537b45');
    p.poly([[-40,-3],[5,16],[42,-1],[-3,-20]],'#8fbc63');
    for(let i=0;i<4;i++)p.line(-29+i*13,-13+i*6,-39+i*13,-8+i*6,'#bed58c');
    for(const [x,y] of [[-44,-2],[-3,-23],[44,-2]]){
      p.line(x,y,x,y-27,'#607b6b');
    }
    p.line(-44,-29,-3,-50,'#9bb2a0');p.line(-3,-50,44,-29,'#9bb2a0');
    for(let i=1;i<7;i++){
      p.line(-44+i*6,-29-i*3,-44+i*6,-4-i*3,'#91ab91');
      p.line(-3+i*6,-50+i*3,-3+i*6,-24+i*3,'#91ab91');
    }
    p.poly([[-38,1],[-8,15],[-8,5],[-38,-9]],'#d7c89f');
    p.poly([[-41,-10],[-10,4],[1,-2],[-30,-17]],'#446955');
    for(let i=0;i<4;i++){
      p.line(-35+i*8,-6+i*4,-35+i*8,3+i*4,'#faf1d0');
      p.oval(-22+i*10,-4+i*3,2,1,'#f5efcb');
    }
    p.oval(19,-1,5,2,'#ead282');p.oval(19,-1,2,1,'#84a35e');
  }
  function ballroom(p){
    amenityBuilding(p,'#526b82','#eee1c1',29);
    p.poly([[-18,-30],[0,-46],[19,-29],[0,-21]],'#899dab');
    p.line(0,-46,0,-50,'#e6cf82');p.oval(0,-50,2,2,'#f3d38a');
    for(let i=0;i<3;i++){
      p.line(-20+i*8,-18+i*4,-20+i*8,-1+i*4,'#fff1d2');
    }
    p.poly([[-8,7],[0,11],[12,5],[4,1]],'#f4e8ca');
    p.line(-8,9,0,13,'#b5a88c');
    p.oval(-27,5,4,2,'#a9697f');p.oval(26,0,4,2,'#a9697f');
  }
  function spa(p){
    amenityBuilding(p,'#779b8d','#ddd4b3',18);
    p.poly([[-30,3],[-9,13],[8,5],[-13,-5]],'#f0e6c8');
    p.poly([[-26,3],[-9,11],[4,5],[-13,-3]],'#62bdb8');
    p.line(-23,3,-10,9,'#b8e9dc');p.line(-17,2,-8,6,'#c5ebe0');
    p.line(22,4,22,-12,'#577952');p.oval(22,-15,7,5,'#78a76b');
    p.line(-28,-12,-28,-22,'#73905d');p.oval(-28,-25,5,4,'#8eb273');
  }
  function lodge(p){
    amenityBuilding(p,'#76513f','#c5a278',34);
    p.poly([[-26,-33],[0,-50],[29,-34],[1,-20]],'#665047');
    p.line(-26,-33,0,-50,'#b99871');
    p.box(13,-49,6,13,'#a99983');p.box(12,-51,8,3,'#c3b49b');
    for(let i=0;i<3;i++){
      p.poly([[-20+i*7,-25+i*3],[-16+i*7,-23+i*3],[-16+i*7,-17+i*3],[-20+i*7,-19+i*3]],'#f5d58d');
    }
    p.poly([[-16,2],[0,10],[26,-3],[10,-11]],'#9e8159');
    p.line(-16,-4,0,4,'#e3d0a2');p.line(0,4,26,-9,'#e3d0a2');
  }
  function drone(p,v,frame){
    p.line(-9,-7,9,1,'#5a756d');p.line(9,-7,-9,1,'#5a756d');
    p.box(-4,-6,8,5,'#e9e9d0');p.box(-2,-5,4,3,'#327958');p.dot(2,-4,'#edaa52');
    for(const [x,y] of [[-10,-8],[10,-8],[-10,2],[10,2]]){
      p.oval(x,y,5,1.5,frame%2?'#b6d6ca':'#91b6aa');p.box(x-1,y-1,2,3,'#47685d');
      p.line(x-4,y+(frame%2),x+4,y-(frame%2),'#e0ece0');
    }
    p.line(-2,-1,-2,3,'#9b967d');p.line(2,-1,2,3,'#9b967d');
    if(v===0){p.box(-4,3,8,5,'#ba8652');p.box(-3,3,6,2,'#e5bd7d');p.box(-1,5,2,2,'#f6edbd')}
  }
  function sponsorSign(p){
    shadow(p,0,0,8,2);
    p.box(-6,-8,2,9,'#725743');p.box(5,-8,2,9,'#725743');
    p.poly([[-9,-14],[9,-14],[9,-5],[-9,-5]],'#284f42');
    p.line(-8,-13,8,-13,'#e3cb8c');p.line(-8,-6,8,-6,'#e3cb8c');
    p.box(-5,-11,3,3,'#8bb682');p.line(0,-10,6,-10,'#f4e7b8');p.line(0,-8,4,-8,'#f4e7b8');
  }
  // Protection pictures for the Insurance and prevention cards (and later, the course).
  function isoBox(p,x,y,a,h,top,left,right){const b=a/2;
    p.poly([[x-a,y],[x,y+b],[x,y+b-h],[x-a,y-h]],left);p.poly([[x,y+b],[x+a,y],[x+a,y-h],[x,y+b-h]],right);
    p.poly([[x-a,y-h],[x,y+b-h],[x+a,y-h],[x,y-b-h]],top)}
  function policy(p){
    shadow(p,1,1,11,3);
    p.line(0,-2,0,-17,'#6e4426');p.line(-6,0,-3,-19,'#8a5a36');p.line(6,0,3,-19,'#8a5a36');p.line(-5,0,-2,-19,'#a86b40');p.line(7,0,4,-19,'#7a4a2a');
    p.box(-10,-13,20,2,'#7a4a2a');p.box(-10,-13,20,1,'#a86b40');
    p.box(-10,-31,20,18,'#7a4a2a');p.box(-9,-30,18,16,'#a86b40');p.box(-8,-29,16,14,'#fbf5e3');
    p.line(-5,-27,4,-27,'#2c4a78');p.line(-6,-24,5,-24,'#9aa3ad');p.line(-6,-22,5,-22,'#9aa3ad');p.line(-6,-20,1,-20,'#9aa3ad');
    p.box(1,-18,2,4,'#c0392b');p.box(5,-18,2,4,'#c0392b');p.oval(4,-19,3,3,'#e2a93a');p.oval(4,-19,2,2,'#f5cf6a');p.dot(4,-19,'#e2a93a');
  }
  function gate(p){
    shadow(p,0,1,18,5);
    const pillar=(x,y)=>{isoBox(p,x,y,4,19,'#d2cec4','#b9b5ab','#9a968c');isoBox(p,x,y-19,5,2,'#a19d94','#8d8980','#7e7a72');p.box(x-1,y-26,3,4,'#2e2a26');p.box(x-1,y-25,3,2,'#f5c86f');p.dot(x,y-25,'#fff3cc')};
    pillar(13,-5);
    for(let i=0;i<=8;i++){const t=i/8,x=-9+t*18,y=-.5-t*9,arch=Math.round(Math.sin(t*Math.PI)*2);p.line(x,y-1,x,y-13-arch,i%4===0?'#56645a':'#2f3a33')}
    p.line(-9,-2,9,-11,'#2f3a33');p.line(-9,-3,9,-12,'#56645a');p.line(-9,-13,0,-19,'#2f3a33');p.line(0,-19,9,-24,'#2f3a33');
    p.line(-9,-8,9,-17,'#2f3a33');p.box(-1,-12,2,3,'#e2b44a');p.dot(0,-15,'#e2b44a');p.dot(-5,-13,'#e2b44a');p.dot(5,-18,'#e2b44a');
    pillar(-13,4);
  }
  function securityCam(p){
    shadow(p,0,1,6,2);
    p.poly([[-16,-22],[-22,-2],[-10,0],[-12,-22]],'#cfe8f222');
    p.oval(0,0,4,1.6,'#5f6770');p.box(-1,-29,3,29,'#8a939c');p.box(1,-29,1,29,'#646c75');
    p.line(0,-28,-6,-28,'#8a939c');p.line(0,-27,-6,-27,'#646c75');
    p.poly([[-16,-30],[-4,-31],[-3,-26],[-14,-24]],'#eef0f2');p.poly([[-14,-24],[-3,-26],[-3,-24],[-13,-22]],'#c3c8cd');
    p.poly([[-19,-29],[-15,-30],[-14,-24],[-18,-23]],'#2b2f36');p.box(-18,-28,2,3,'#4a6a8a');p.dot(-17,-27,'#bfe0ff');
    p.box(-6,-30,2,2,'#ff3b30');p.dot(-6,-31,'#ff8a80');
  }
  function guard(p){
    p.poly([[5,-11],[22,-3],[19,3],[3,-6]],'#fff1a84a');p.oval(19,0,5,2.4,'#fff1a866');
    shadow(p,0,0,6,2);
    p.box(-4,-9,3,9,'#1f2f4a');p.box(1,-9,3,9,'#18263d');p.box(-5,-1,4,2,'#1a1a1a');p.box(1,-1,4,2,'#1a1a1a');
    p.box(-5,-19,10,11,'#2c4a78');p.box(-5,-19,10,2,'#3d5f94');p.box(2,-19,3,11,'#25406a');p.box(-3,-16,2,2,'#f2c24a');p.line(-5,-9,4,-9,'#18263d');
    p.box(-4,-26,8,7,'#e0b48c');p.box(2,-26,2,7,'#c99a74');p.dot(1,-23,'#2a2218');
    p.box(-5,-29,10,4,'#1f2f4a');p.box(3,-27,4,2,'#1f2f4a');p.box(-3,-28,3,1,'#f2c24a');
    p.box(4,-17,4,3,'#2c4a78');p.box(7,-16,3,2,'#e0b48c');p.box(8,-17,4,3,'#3a3a3a');p.dot(11,-16,'#fff7c2');
  }
  function drain(p,v){
    if(!v){p.poly([[-16,0],[0,8],[0,11],[-16,3]],'#9a7b53');p.poly([[0,8],[16,0],[16,3],[0,11]],'#715e45');
    p.poly([[-16,0],[0,8],[16,0],[0,-8]],'#86b366');p.line(-16,0,0,-8,'#9fc97a');p.line(0,-8,16,0,'#7aa65b');}
    p.poly([[-15,-2],[-8,-6],[-4,-4],[-10,-1]],'#7fb6c8');p.poly([[-10,-1],[-4,-4],[-2,-1],[-6,1]],'#8fc4d4');
    p.poly([[-8,0],[0,4],[8,0],[0,-4]],'#5a6066');p.poly([[-7,0],[0,3.5],[7,0],[0,-3.5]],'#2b2f33');
    for(let i=-5;i<=5;i+=2)p.line(i-1.5,(Math.abs(i)<=5?0:0)-1.5+Math.abs(i)*.0,i+1.5,1.5,'#9aa0a6');
    p.dot(-12,-3,'#e6f2f7');p.dot(-6,-1,'#e6f2f7');p.dot(9,-4,'#a8d28a');p.dot(11,2,'#a8d28a');
  }
  function fence(p,v){
    shadow(p,0,1,18,5);
    const post=(x,y)=>{p.box(x-1,y-13,3,13,'#8a5a36');p.box(x+1,y-13,1,13,'#6e4426');p.box(x-2,y-14,4,2,'#9c6a42')};
    post(14,-7);post(0,0);
    [5,9].forEach(h=>{p.line(-14,7-h,14,-7-h,'#c3c8cd');p.line(-14,8-h,14,-6-h,'#9aa0a6')});
    for(let x=-11;x<14;x+=5)p.line(x,6-x/2-4,x,6-x/2-9,'#c3c8cd');
    post(-14,7);
    if(v)return;
    const gx=5,gy=9;p.oval(gx+2,gy+1,6,2,'#294e452e');p.oval(gx+1,gy-2,5,2.5,'#7b7a74');p.oval(gx,gy-3,4,2,'#9c9b94');p.box(gx+4,gy-3,3,2,'#f4f1e6');
    p.line(gx-3,gy-3,gx-4,gy-8,'#2a2a2a');p.line(gx-2,gy-3,gx-3,gy-8,'#2a2a2a');p.box(gx-6,gy-10,4,3,'#2a2a2a');p.dot(gx-5,gy-8,'#f4f1e6');p.box(gx-9,gy-9,3,1,'#e8a33a');p.dot(gx-5,gy-10,'#ffffff');
    p.line(gx,gy,gx,gy+1,'#e8a33a');p.line(gx+2,gy,gx+2,gy+1,'#e8a33a');
  }
  // Facilities that open with a full 18 and after. q() is the course's own tile projection.
  const q=(u,v,z=0)=>[(u-v)*11,(u+v)*5.5-z];
  const quad=(p,u0,v0,u1,v1,c,z=0)=>p.poly([q(u0,v0,z),q(u1,v0,z),q(u1,v1,z),q(u0,v1,z)],c);
  const edge=(p,a,b,c)=>p.line(...q(...a),...q(...b),c);
  // A box on the ground: top, left face (toward the viewer's left) and right face.
  function block(p,u0,v0,u1,v1,h,top,left,right,z=0){
    p.poly([q(u0,v1,z),q(u1,v1,z),q(u1,v1,z+h),q(u0,v1,z+h)],left);
    p.poly([q(u1,v1,z),q(u1,v0,z),q(u1,v0,z+h),q(u1,v1,z+h)],right);
    quad(p,u0,v0,u1,v1,top,z+h);
  }
  function slab(p,w,h,top,left='#a99c78',right='#8b7f60',t=2){
    p.poly([q(-w,h),q(w,h),q(w,-h),q(w,-h,-3),q(w,h,-3),q(-w,h,-3)],'#294e452e');
    block(p,-w,-h,w,h,t,top,left,right);
  }
  function person(p,u,v,shirt,z=2,skin='#d9a57c'){
    const [x,y]=q(u,v,z);
    if(p.R>1){
      // Shoes, two legs, arms, a face and hair. Hair and trousers vary with where they stand.
      const n=Math.abs(Math.round(u*7+v*13)),hair=['#4a3426','#8a5f38','#2e2622','#c49a5a'][n%4],legs=['#3b4658','#6d6a55','#e6dfcc','#4d5b46'][(n>>1)%4],X=Math.round(x)-1,Y=Math.round(y);
      p.oval(X+1.5,Y,2,.5,'#1f2a3433');p.box(X,Y-.5,1,.5,'#f3ead6');p.box(X+1.5,Y-.5,1,.5,'#f3ead6');p.box(X,Y-3,1,2.5,legs);p.box(X+1.5,Y-3,1,2.5,legs);p.box(X+1,Y-3,.5,1,legs);
      p.box(X,Y-6.5,2.5,3.5,shirt);p.box(X+2,Y-6,.5,3,'#00000026');p.box(X-.5,Y-6.5,.5,1.5,shirt);p.box(X-.5,Y-5,.5,1.5,skin);p.box(X+2.5,Y-6.5,.5,1.5,shirt);p.box(X+2.5,Y-5,.5,1.5,skin);
      p.box(X+.5,Y-8.5,1.5,2,skin);p.box(X+.5,Y-9,1.5,1,hair);p.box(X,Y-8.5,.5,1,hair);return;
    }
    p.box(x-1,y-3,2,3,'#3b4658');p.box(x-1,y-7,3,4,shirt);p.box(x-1,y-9,2,2,skin);
  }
  function parasol(p,u,v,a,b){const [x,y]=q(u,v,2);p.line(x,y,x,y-11,'#8a7355');p.poly([[x-8,y-9],[x,y-14],[x+8,y-9],[x,y-6]],a);p.poly([[x-3,y-11],[x,y-14],[x+3,y-11],[x,y-6]],b);p.dot(x,y-15,'#f7efd6')}
  function lounger(p,u,v,c){block(p,u,v,u+.42,v+.2,2,c,'#d8d2bd','#b8b19a',2);block(p,u,v,u+.12,v+.2,4,'#fbf6e6',c,c,2)}
  function pool(p,v,f){
    slab(p,1.5,1.5,'#ece0c0','#c2b48d','#a19470');
    for(let i=-1;i<=1;i++){edge(p,[-1.5,i*.75,2],[1.5,i*.75,2],'#e0d2ad');edge(p,[i*.75,-1.5,2],[i*.75,1.5,2],'#e0d2ad')}
    // Cabana at the back, with loungers along the far side.
    block(p,-1.42,-1.42,-.5,-.92,12,'#7a5a43','#f0e3c3','#d6c59d',2);quad(p,-1.48,-1.48,-.44,-.86,'#3e8d7c',15);edge(p,[-1.48,-.86,15],[-.44,-.86,15],'#8fcbb8');
    p.poly([q(-1.2,-.92,2),q(-.75,-.92,2),q(-.75,-.92,10),q(-1.2,-.92,10)],'#5a7f86');
    parasol(p,.95,-1.12,'#e2705a','#f6e8cc');lounger(p,-.2,-1.12,'#f1c14f');lounger(p,.42,-1.12,'#5d9bb8');
    // The water, set down into the deck.
    quad(p,-1.2,-.72,1.2,1.2,'#fbf7ea',2);
    quad(p,-1.08,-.6,1.08,1.08,'#8fd0d6',2);
    p.poly([q(-1.08,-.42,2),q(-.9,-.6,1),q(1.08,-.6,1),q(1.08,1.08,2),q(-1.08,1.08,2)],'#58bccd');
    quad(p,-1.08,-.6,1.08,-.5,'#a9e0e2',2);quad(p,-1.08,-.6,-.98,1.08,'#9ad8dc',2);
    for(let i=0;i<3;i++)edge(p,[-.86,-.16+i*.42,2],[.92,-.16+i*.42,2],'#3f9fb4');
    for(let i=0;i<9;i++){const u=-.85+((i*37)%17)/10,w=-.36+((i*23)%13)/10,[x,y]=q(u,w,2);p.line(x+(f+i)%3,y,x+4+(f+i)%3,y,(i+f)%2?'#e6f8f5':'#a3e2e5')}
    const [sx,sy]=q(-.5+f*.2,.46,3);p.box(sx,sy-2,2,2,'#d9a57c');p.line(sx-5,sy,sx-1,sy,'#f3fdfc');
    {const [x,y]=q(.62,.06,3);p.oval(x,y,4,2,'#e2705a');p.oval(x,y,2,1,'#58bccd');p.box(x-1,y-4,2,3,'#d9a57c')}
    const [lx,ly]=q(1.14,.62,2);p.line(lx-3,ly-1,lx-3,ly-6,'#ffffff');p.line(lx,ly+1,lx,ly-4,'#ffffff');p.line(lx-3,ly-6,lx,ly-4,'#e9eef0');
    person(p,-1.36,.1,'#f1c14f');person(p,1.36,-.35,'#6f9d5a');
  }
  function court(p,u0,v0,u1,v1,out,inn){
    quad(p,u0,v0,u1,v1,out,2);const a=u0+.16,b=u1-.16,c=v0+.24,d=v1-.24;quad(p,a,c,b,d,inn,2);
    const w='#f4f6ee';edge(p,[a,c,2],[b,c,2],w);edge(p,[b,c,2],[b,d,2],w);edge(p,[b,d,2],[a,d,2],w);edge(p,[a,d,2],[a,c,2],w);
    const m=(a+b)/2,h=(c+d)/2;edge(p,[a+(m-a)*.45,c,2],[a+(m-a)*.45,d,2],w);edge(p,[b-(b-m)*.45,c,2],[b-(b-m)*.45,d,2],w);edge(p,[a+(m-a)*.45,h,2],[b-(b-m)*.45,h,2],w);
    p.poly([q(m,c-.1,2),q(m,d+.1,2),q(m,d+.1,6),q(m,c-.1,6)],'#4c5a5488');edge(p,[m,c-.1,6],[m,d+.1,6],'#ffffff');
  }
  function courts(p,v,f){
    slab(p,2.5,1.5,'#4f7d57','#6f7b68','#58644f');
    const fence=(a,b)=>{p.poly([q(...a,2),q(...b,2),q(...b,11),q(...a,11)],'#3c57462b');edge(p,[...a,11],[...b,11],'#5d7a68');edge(p,[...a,6],[...b,6],'#5d7a6877');for(let i=0;i<=5;i++){const t=i/5,u=a[0]+(b[0]-a[0])*t,w=a[1]+(b[1]-a[1])*t;edge(p,[u,w,2],[u,w,12],'#41584b')}};
    fence([-2.42,-1.42],[2.42,-1.42]);fence([-2.42,-1.42],[-2.42,1.42]);
    court(p,-2.3,-1.28,.2,1.3,'#3f7f6a','#3d74a6');
    court(p,.42,-1.28,2.32,-.06,'#7c4f74','#4f9b86');court(p,.42,.1,2.32,1.3,'#7c4f74','#4f9b86');
    person(p,-1.85,.1,'#f4efe0');person(p,-.2,-.45,'#e2705a');person(p,.72,-.66,'#f1c14f');person(p,1.95,-.7,'#f4efe0');person(p,.75,.72,'#e2705a');person(p,2,.62,'#5d9bb8');person(p,1.98,1.02,'#f1c14f');
    const t=[0,.33,.67,1][f],hop=[2,7,8,3][f],[bx,by]=q(-1.7+t*1.4,.05-t*.4,4+hop),[cx,cy]=q(.85+(1-t)*1,-.66,4+hop*.6),[dx,dy]=q(.9+t*1,.74,4+hop*.6);
    p.box(bx,by,2,2,'#e6f06a');p.box(cx,cy,2,2,'#e6f06a');p.box(dx,dy,2,2,'#e6f06a');
    for(const [u,w] of [[-2.42,1.42],[2.42,-1.42],[-2.42,-1.42]]){const [x,y]=q(u,w,2);p.line(x,y,x,y-20,'#75868a');p.box(x-2,y-22,5,2,'#f6efc6')}
    block(p,-1.3,1.33,-.5,1.47,3,'#9c6b45','#7c5232','#6a4528',2);
  }
  function simulator(p,v,f){
    slab(p,1.5,1.5,'#cfc7b0','#a89d80','#8d8268');
    block(p,-1.2,-1.25,1.15,.75,24,'#43525f','#e8e2d1','#c4bda7',2);
    quad(p,-1.28,-1.33,1.23,.83,'#4d5e6d',26);p.poly([q(-1.28,.83,26),q(1.23,.83,26),q(1.23,.83,23),q(-1.28,.83,23)],'#33414c');p.poly([q(1.23,.83,26),q(1.23,-1.33,26),q(1.23,-1.33,23),q(1.23,.83,23)],'#283540');
    // Solar panels and a vent on the flat roof.
    for(let i=0;i<3;i++)block(p,-.95+i*.6,-.95,-.5+i*.6,-.3,2,'#2d4f7c','#7d8a94','#66727b',26);
    block(p,.55,.05,.95,.45,4,'#aab4b8','#8d989d','#75808a',26);
    // The big front window: a screen inside with a fairway on it.
    const L=(a,b)=>q(a,.75,b);
    p.poly([L(-1.02,5),L(.42,5),L(.42,21),L(-1.02,21)],'#22303a');
    p.poly([L(-.96,6),L(.36,6),L(.36,20),L(-.96,20)],'#8fcbe4');
    p.poly([L(-.96,6),L(.36,6),L(.36,13),L(-.3,15),L(-.96,12)],'#6fae58');
    p.poly([L(-.42,6),L(.12,6),L(-.08,13.5),L(-.2,13.8)],'#a5d274');
    p.line(...L(-.13,13.5),...L(-.13,18),'#fdf8e6');{const [x,y]=L(-.13,18);p.box(x+1,y,3,2,'#df5b48')}
    {const t=[0,.34,.67,1][f],[x,y]=L(-.3+t*.17,8+Math.sin(t*2.6)*9);p.box(x,y,2,2,'#ffffff')}
    p.line(...L(-.72,20),...L(-.9,6),'#d3eef7');
    p.poly([L(.62,2),L(.98,2),L(.98,15),L(.62,15)],'#39505d');p.poly([L(.67,3),L(.93,3),L(.93,14),L(.67,14)],f%2?'#ffe9ae':'#ffe3a0');
    p.poly([q(1.15,.3,8),q(1.15,-.9,8),q(1.15,-.9,18),q(1.15,.3,18)],'#39505d');p.poly([q(1.15,.22,9),q(1.15,-.82,9),q(1.15,-.82,17),q(1.15,.22,17)],'#ffdf98');
    p.line(...q(1.15,-.3,9),...q(1.15,-.3,17),'#39505d');
    // A player taking a swing out front, and planters.
    person(p,-.35,1.12,'#e2705a');{const [x,y]=q(-.35,1.12,2);p.line(x+2,y-5,x+6,y-(f<2?9:1),'#e9eef0')}
    for(const u of [-1.2,1.05]){block(p,u,1.05,u+.3,1.3,3,'#5b8c4c','#a86f4a','#8c5a3a',2);const [x,y]=q(u+.15,1.17,5);p.oval(x,y-2,4,3,'#79ab5c')}
  }
  function par3(p,v,f){
    slab(p,3.5,2.5,'#7fae57','#7b8a4e','#66743f',1);
    for(let i=0;i<7;i++)if(i%2)quad(p,-3.5+i,-2.5,-2.5+i,2.5,'#87b65e',1);
    const blob=(u,w,a,b,c,z=1)=>{const [x,y]=q(u,w,z);p.oval(x,y,a,b,c)};
    const strip=(a,b,c)=>{const [x0,y0]=q(...a,1),[x1,y1]=q(...b,1);for(let i=-2;i<=2;i++)p.line(x0,y0+i,x1,y1+i,c)};
    strip([-2.9,1.7],[-2,-1.3],'#9cc971');strip([-.9,-1.9],[1.2,-1.5],'#9cc971');strip([2.8,-.8],[2.2,1.3],'#9cc971');strip([.9,1.7],[-1,1.2],'#9cc971');
    blob(.35,-.05,17,8,'#5f9aa0');blob(.35,-.07,15,7,'#7fc3c6');for(let i=0;i<4;i++){const [x,y]=q(-.1+i*.3,-.1+(i%2)*.25,1);p.line(x+f%2,y,x+4+f%2,y,'#d5f0ea')}
    for(const [u,w,n] of [[-2,-1.35,1],[1.35,-1.5,2],[2.15,1.4,3],[-1.15,1.15,4]]){
      blob(u,w,11,5,'#8cbf60');blob(u,w,9,4,'#b6dd86');const [x,y]=q(u,w,1);p.box(x,y,2,1,'#3c5733');p.line(x,y,x,y-13,'#fdf8e6');p.poly([[x+1,y-13],[x+7,y-11+(f+n)%2],[x+1,y-8]],['#df5b48','#f1c14f','#4d8fae','#df5b48'][n-1]);
    }
    for(const [u,w] of [[-1.3,-1.75],[1.95,-1.0],[2.75,1.75],[-1.75,.75]]){blob(u,w,5,2.4,'#c9b27c');blob(u,w,4,1.6,'#ecd9a4')}
    for(const [u,w] of [[-2.9,1.75],[-1,-2],[2.85,-.95],[.95,1.8]]){block(p,u-.2,w-.2,u+.2,w+.2,1,'#6a9b4a','#527c3a','#476d33',1)}
    // A little windmill, because somebody insisted.
    block(p,-.42,-.42,.02,.02,11,'#d8c49a','#e9d9b4','#c5ab7c',1);{const [x,y]=q(-.2,-.2,13);p.poly([[x-7,y],[x,y-7],[x+7,y],[x,y+4]],'#b0573f');for(let i=0;i<4;i++){const a=(i+f/4)*Math.PI/2+.3;p.line(x,y,x+Math.cos(a)*9,y+Math.sin(a)*9,'#fbf6e6')}p.box(x-1,y-1,2,2,'#6d4a37')}
    const bush=(u,w)=>{const [x,y]=q(u,w,1);p.oval(x+1,y,5,2,'#294e4533');p.oval(x,y-3,5,4,'#5e8f45');p.oval(x-1,y-4,3,2.6,'#7fb05a')};
    for(const [u,w] of [[-3.2,-2.2],[-2.6,-2.3],[3.15,-2.15],[2.5,-2.25],[-3.2,-.4],[-3.2,2.2],[3.2,.2],[3.2,2.2],[.1,2.25],[-2.2,2.25]])bush(u,w);
    person(p,-2.6,1.55,'#e2705a',1);person(p,-2.2,1.85,'#f1c14f',1);person(p,1.6,-1.1,'#5d9bb8',1);person(p,1.05,1.45,'#f4efe0',1);{const [x,y]=q(1.35,1.5,1);p.box(x,y-5,2,3,'#e2705a');p.box(x,y-7,2,2,'#d9a57c')}
  }
  const CROWD=['#e2705a','#f1c14f','#5d9bb8','#f4efe0','#6f9d5a','#a56a8c','#d98e4a'];
  function grandstand(p,v,f){
    slab(p,2.5,1.5,'#b9b9ac','#8f9084','#76776c');
    // Eight rows stepping up to the back, with a crowd that never sits still.
    const rows=7,front=1.05,back=-1.2;
    for(let r=rows-1;r>=0;r--){
      const w=back+(front-back)*(1-(r+1)/rows),w2=w+(front-back)/rows,h=3+r*4;
      block(p,-2.25,w,2.25,w2,h,r%2?'#dfe3df':'#d2d8d6','#7f8b92','#69757d',2);
    }
    for(let r=rows-1;r>=0;r--){
      const w=back+(front-back)*(1-(r+.5)/rows),h=5+r*4;
      for(let i=0;i<17;i++){const n=(i*7+r*11)%23;if(n%6===5||Math.abs(i-8)<1)continue;const [x,y]=q(-2.08+i*.26,w,h),up=(n+f)%4===0?1:0;if(p.R>1){const X=Math.round(x)-1,Y=Math.round(y)-up,sk=n%3?'#d9a57c':'#8c5f45';p.box(X,Y-3,2.5,3,CROWD[n%7]);p.box(X+2,Y-2.5,.5,2.5,'#00000026');p.box(X+.5,Y-5,1.5,2,sk);p.box(X+.5,Y-5.5,1.5,1,n%4?['#4a3426','#8a5f38','#2e2622'][n%3]:'#f4efe0');if(up){p.box(X-.5,Y-6,.5,3,sk);p.box(X+2.5,Y-6,.5,3,sk)}continue}p.box(x-1,y-3-up,3,3,CROWD[n%7]);p.box(x-1,y-5-up,2,2,n%3?'#d9a57c':'#8c5f45');if(up&&n%2)p.dot(x+2,y-6,'#ffffff')}
    }
    // Canopy on posts, with pennants along it.
    for(const u of [-2.25,0,2.25])p.line(...q(u,-1.25,30),...q(u,-1.25,47),'#66727b');
    p.poly([q(-2.4,-1.4,48),q(2.4,-1.4,48),q(2.4,-.25,42),q(-2.4,-.25,42)],'#2c5a4b');
    for(let i=0;i<10;i+=2)p.poly([q(-2.4+i*.48,-1.4,48),q(-1.92+i*.48,-1.4,48),q(-1.92+i*.48,-.25,42),q(-2.4+i*.48,-.25,42)],'#f1e7cc');
    edge(p,[-2.4,-.25,42],[2.4,-.25,42],'#183b31');
    for(const [u,c] of [[-2.4,'#df5b48'],[-.8,'#f1c14f'],[.8,'#4d8fae'],[2.4,'#df5b48']]){const [x,y]=q(u,-1.4,48);p.line(x,y,x,y-10,'#e9eef0');p.poly([[x+1,y-10],[x+7,y-8+f%2],[x+1,y-6]],c)}
    // Scoreboard and a TV camera on its platform.
    block(p,-2.4,1.12,-1.5,1.3,13,'#24423a','#183b31','#12302a',2);for(let i=0;i<3;i++){const [x,y]=q(-2.3,1.3,12-i*4);p.line(x,y,x+8,y+4,i?'#f6efc6':'#f1c14f')}
    block(p,1.75,1.05,2.3,1.42,7,'#a9835a','#8a6844','#755637',2);{const [x,y]=q(2,1.22,9);p.line(x,y,x,y-6,'#3b4658');p.box(x-5,y-10,8,5,'#2d363d');p.box(x-7,y-9,2,3,'#7fc3dc');p.box(x+1,y-11,2,1,f%2?'#ff5a4a':'#7a2b24')}person(p,2.2,1.12,'#3e6f8f',9);
  }
  function helipad(p,v,f){
    slab(p,1.5,1.5,'#c3c6bf','#93978f','#7a7e77');
    p.oval(0,-2,27,13,'#a9aea7');p.oval(0,-2,25,12,'#5f676a');p.oval(0,-2,22,10.4,'#f1c14f');p.oval(0,-2,20,9.4,'#5f676a');
    const w='#fbf8ec';for(let i=0;i<3;i++){p.line(...q(-.45+i*.05,-.62+i*.03,2),...q(-.45+i*.05,.5+i*.03,2),w);p.line(...q(.4+i*.05,-.62+i*.03,2),...q(.4+i*.05,.5+i*.03,2),w);p.line(...q(-.42,-.09+i*.05,2),...q(.42,-.09+i*.05,2),w)}
    for(const [u,k] of [[-1.35,-1.35],[1.35,-1.35],[1.35,1.35],[-1.35,1.35]]){const [x,y]=q(u,k,2);p.box(x-1,y-3,3,3,'#5b6569');p.box(x-1,y-4,3,2,f%2?'#ff8a6a':'#c2513b')}
    {const [x,y]=q(-1.32,-.2,2);p.line(x,y,x,y-22,'#e9eef0');const k=f%2;p.poly([[x+1,y-22],[x+1,y-17],[x+5,y-17+k],[x+5,y-21+k]],'#e2705a');p.poly([[x+5,y-21+k],[x+5,y-17+k],[x+9,y-17+k],[x+9,y-20+k]],'#fbf8ec');p.poly([[x+9,y-20+k],[x+9,y-17+k],[x+12,y-17+k],[x+12,y-19+k]],'#e2705a')}
  }
  function helicopter(p,v,f){
    // Side-on, nose to the left. v 1 is parked with the blades slowing.
    p.line(-10,2,9,5,'#3b4658');p.line(-12,0,-10,2,'#3b4658');p.line(-6,-3,-7,3,'#59646b');p.line(4,-3,5,4,'#59646b');
    p.poly([[8,-13],[31,-17],[31,-14],[9,-6]],'#c9402f');p.poly([[27,-16],[32,-26],[35,-26],[33,-14]],'#e2583f');p.line(27,-12,34,-12,'#a02f22');
    p.oval(-1,-10,14,8,'#a02f22');p.oval(-2,-11,14,8,'#e2583f');p.oval(-3,-14,10,4,'#f07a5c');p.line(-13,-8,11,-7,'#fbf1da');p.line(-12,-7,10,-6,'#fbf1da');
    p.poly([[-15,-10],[-10,-17],[-5,-18],[-5,-9],[-14,-8]],'#8fd0e0');p.poly([[-12,-13],[-9,-16],[-7,-17],[-10,-11]],'#dff6fb');p.line(-5,-18,-5,-9,'#7a2b24');
    p.box(-3,-17,6,7,'#7fc3d6');p.box(-2,-16,2,5,'#c9edf4');p.box(5,-15,4,4,'#7fc3d6');
    p.box(-3,-22,5,4,'#59646b');p.box(-1,-25,2,3,'#3b4658');
    if(v){const w=[30,20,8,20][f];p.line(-w,-25+(f===1?1:0),w,-25-(f===1?1:0),'#3b4658');p.line(-w,-26+(f===1?1:0),w,-26-(f===1?1:0),'#8b979d');p.line(34,-28+f,34,-20-f,'#59646b')}
    else{p.oval(0,-25,32,2.6,f%2?'#dfe8ea70':'#c4d2d666');p.line(-30+f*4,-25,28-f*3,-25,'#7b888f');p.oval(34,-24,2,5,'#c4d2d688')}
  }
  // The casino: a grand hall with a domed tower and a bulb-lit sign. v 1 is under construction and v 2 is a
  // private club's card room, in green. Drawn on a 5 x 5 plot.
  const TINY={A:'755755',C:'744447',I:'722227',N:'755555',O:'755557',S:'744717',R:'757665',D:'655556',M:'577555',' ':'000000'};
  function faceText(p,text,u,v,z,col){
    const [x0,y0]=q(u,v,z);let x=0;
    for(const ch of text){const g=TINY[ch]||TINY[' '];for(let r=0;r<6;r++)for(let i=0;i<3;i++)if(Number(g[r])>>(2-i)&1)p.box(x0+x+i,y0+r+Math.floor((x+i)/2),1,1,col);x+=ch===' '?2:4}
  }
  function casino(p,v,f){
    const club=v===2,site=v===1;
    slab(p,2.5,2.5,site?'#c9ad7c':'#e6dcc3','#b3a583','#968a6b');
    if(site){
      // Concrete frame, scaffolding, a crane and a pallet of slot machines that arrived early.
      block(p,-1.9,-1.9,1.5,1.3,9,'#c3c1b6','#a9a79c','#8f8d83',2);
      for(const u of [-1.8,-.7,.4,1.4])for(const w of [-1.8,-.3,1.2])block(p,u,w,u+.14,w+.14,18,'#d2d0c5','#b2b0a5','#98968b',11);
      quad(p,-1.9,-1.9,.5,1.36,'#b9b7ac',29);p.poly([q(-1.9,1.36,29),q(.5,1.36,29),q(.5,1.36,26),q(-1.9,1.36,26)],'#8f8d83');
      const L=(u,z)=>q(u,1.5,z);for(let i=0;i<5;i++)p.line(...L(-1.9+i*.85,2),...L(-1.9+i*.85,30),'#d98e4a');for(const z of [10,19,28])p.line(...L(-1.9,z),...L(1.5,z),'#d98e4a');
      const [x,y]=q(1.9,-1.5,2);p.box(x-1,y-70,3,70,'#e8b93f');for(let i=0;i<14;i++)p.line(x-1,y-5*i,x+1,y-5*i-4,'#b98a22');
      p.line(x-44,y-66,x+16,y-66,'#e8b93f');p.line(x-44,y-65,x+16,y-65,'#b98a22');p.line(x,y-76,x-40,y-67,'#8a7355');p.box(x+9,y-66,7,6,'#77736a');p.box(x-4,y-68,6,5,'#f4efe0');
      const hook=[18,20,22,20][f];p.line(x-34,y-65,x-34,y-65+hook,'#5a5a52');p.box(x-38,y-65+hook,9,3,'#b9b7ac');
      for(const [u,w,c] of [[.1,2,'#e2705a'],[.5,2.05,'#f1c14f'],[.9,2,'#5d9bb8']]){const [a,b]=q(u,w,2);p.box(a-3,b-10,6,10,c);p.box(a-2,b-9,4,3,'#dff6fb');p.box(a+3,b-9,1,4,'#8a7355')}
      person(p,-1.4,1.95,'#f28a2e');person(p,-.6,2.15,'#f28a2e');person(p,2.1,.6,'#f28a2e');return;
    }
    const wall=club?'#e9e3cf':'#f1e2c0',side=club?'#c8c1a8':'#d2bd92',trim=club?'#2c5a4b':'#a83a35',deep=club?'#1c4034':'#7d2828',gold='#e8b93f',goldL='#fbe39a',goldD='#b98a22',glass=['#ffdf98','#ffe9ae'];
    // Red carpet, forecourt and a round fountain.
    p.poly([q(-.62,1.3,2),q(.02,1.3,2),q(.02,2.5,2),q(-.62,2.5,2)],trim);edge(p,[-.62,1.3,2],[-.62,2.5,2],gold);edge(p,[.02,1.3,2],[.02,2.5,2],gold);
    {const [x,y]=q(1.5,1.85,2);p.oval(x,y,12,6,'#c9bb96');p.oval(x,y-1,10,4.6,'#58bccd');p.oval(x,y-1,6,2.6,'#8fd8e2');const h=[9,11,10,12][f];p.line(x,y-1,x,y-h,'#f3fdfc');p.dot(x-2,y-h+2,'#dff6fb');p.dot(x+2,y-h+2,'#dff6fb');p.dot(x-4,y-h+5,'#dff6fb');p.dot(x+4,y-h+5,'#dff6fb')}
    // The hall, its roof and two rows of lit windows.
    block(p,-1.9,-1.9,1.5,1.3,30,'#8d7a63',wall,side,2);
    quad(p,-2,-2,1.6,1.4,trim,33);quad(p,-1.8,-1.8,1.4,1.2,'#93806a',33);
    p.poly([q(-2,1.4,33),q(1.6,1.4,33),q(1.6,1.4,28),q(-2,1.4,28)],deep);p.poly([q(1.6,1.4,33),q(1.6,-2,33),q(1.6,-2,28),q(1.6,1.4,28)],deep);
    edge(p,[-2,1.4,33],[1.6,1.4,33],goldL);edge(p,[1.6,1.4,33],[1.6,-2,33],gold);edge(p,[-2,1.4,28],[1.6,1.4,28],gold);edge(p,[1.6,1.4,28],[1.6,-2,28],goldD);
    for(let i=0;i<4;i++){const w=1-i*.76;for(const z of [6,17]){p.poly([q(1.5,w,z),q(1.5,w-.4,z),q(1.5,w-.4,z+8),q(1.5,w,z+8)],'#6b5136');p.poly([q(1.5,w-.06,z+1),q(1.5,w-.34,z+1),q(1.5,w-.34,z+7),q(1.5,w-.06,z+7)],glass[(i+f+(z>9?1:0))%2])}}
    for(const u of [-1.72,.42,.96])for(const z of [6]){p.poly([q(u,1.3,z),q(u+.4,1.3,z),q(u+.4,1.3,z+9),q(u,1.3,z+9)],'#6b5136');p.poly([q(u+.06,1.3,z+1),q(u+.34,1.3,z+1),q(u+.34,1.3,z+8),q(u+.06,1.3,z+8)],glass[(f+Math.round(u))&1])}
    // Skylights and rooftop vents.
    for(let i=0;i<3;i++)block(p,.35,-1.5+i*.75,1.05,-1.05+i*.75,3,'#ffe9ae','#8d7a63','#766550',33);
    // The tower and its gold dome.
    block(p,-1.55,-1.55,-.25,-.25,20,'#8d7a63',wall,side,33);
    for(let i=0;i<2;i++){p.poly([q(-1.35+i*.55,-.25,38),q(-1.02+i*.55,-.25,38),q(-1.02+i*.55,-.25,48),q(-1.35+i*.55,-.25,48)],glass[(i+f)%2]);p.poly([q(-.25,-.45-i*.55,38),q(-.25,-.78-i*.55,38),q(-.25,-.78-i*.55,48),q(-.25,-.45-i*.55,48)],glass[(i+f+1)%2])}
    {const [x,y]=q(-.9,-.9,53);p.oval(x,y,15,7,goldD);p.oval(x,y-2,14,7,gold);p.oval(x,y-7,12,9,goldD);p.oval(x-1,y-7,11,9,gold);p.oval(x-3,y-9,7,6,goldL);p.oval(x-4,y-11,4,3,'#fff3c4');
      p.box(x-1,y-22,3,7,goldD);p.line(x,y-31,x,y-22,'#e9eef0');p.poly([[x+1,y-31],[x+9,y-29+f%2],[x+1,y-26]],trim)}
    // Entrance canopy with chasing bulbs, doors and the sign above.
    p.poly([q(-.72,1.3,2),q(.12,1.3,2),q(.12,1.3,15),q(-.72,1.3,15)],'#4b3527');p.poly([q(-.64,1.3,3),q(.04,1.3,3),q(.04,1.3,14),q(-.64,1.3,14)],glass[f%2]);p.line(...q(-.3,1.3,3),...q(-.3,1.3,14),'#4b3527');
    block(p,-1,1.3,.4,1.85,4,trim,deep,deep,15);for(const u of [-.95,.35])p.line(...q(u,1.8,2),...q(u,1.8,15),gold);
    for(let i=0;i<9;i++){const [x,y]=q(-1+i*.17,1.85,17);p.box(x,y,2,2,(i+f)%3?'#8a5a2a':'#fff3c4')}
    p.poly([q(-1.72,1.42,30),q(1.32,1.42,30),q(1.32,1.42,18),q(-1.72,1.42,18)],deep);
    p.poly([q(-1.64,1.42,29),q(1.24,1.42,29),q(1.24,1.42,19),q(-1.64,1.42,19)],club?'#24503f':'#5c1c22');
    faceText(p,club?'CARD ROOM':'CASINO',club?-1.42:-1.24,1.43,28,'#fff3c4');
    for(let i=0;i<18;i++){const u=-1.7+i*.177,on=(i+f)%3===0;for(const z of [30,18.6]){const [x,y]=q(u,1.43,z);p.box(x,y,1,1,on?'#fff7d6':gold)}}
    // Palms in pots either side of the carpet, and people arriving.
    for(const u of [-1.05,.45]){block(p,u-.12,2,u+.14,2.26,4,'#6a9b4a',goldD,'#8f6a1a',2);const [x,y]=q(u,2.13,6);p.line(x,y,x,y-9,'#8a6844');for(const [dx,dy] of [[-6,-7],[-4,-12],[4,-12],[6,-7],[0,-14]])p.line(x,y-9,x+dx,y+dy,'#5b8f45')}
    person(p,-.45,2.05,'#2d3646');person(p,-.15,2.3,'#c2513b');person(p,-2.1,2.05,'#f1c14f');person(p,2.15,.4,'#5d9bb8');person(p,2.2,-.3,'#f4efe0');
  }
  // Prizes from Mourneview Links (signature.js): a carved standing stone and an old rowing boat full of flowers.
  function sigstone(p){
    shadow(p,3,1,12,4);
    p.oval(0,-1,10,3,'#6d8a48');p.oval(-1,-2,8,2,'#83a058');
    p.poly([[-7,-1],[-8,-12],[-6,-24],[-2,-30],[3,-29],[6,-22],[7,-10],[6,0]],'#8d938f');
    p.poly([[-7,-1],[-8,-12],[-6,-24],[-2,-30],[-1,-29],[-3,-20],[-3,-1]],'#adb3ab');
    p.poly([[4,-26],[6,-22],[7,-10],[6,0],[3,0],[4,-12]],'#6f7673');
    p.line(-6,-23,-2,-29,'#c9cdc2');
    p.line(-2,-20,2,-20,'#5c6361');p.line(-3,-19,-3,-16,'#5c6361');p.line(3,-19,3,-15,'#5c6361');p.line(-2,-15,1,-15,'#5c6361');p.line(-1,-18,1,-18,'#5c6361');p.line(1,-17,1,-16,'#5c6361');
    p.line(-2,-11,2,-11,'#5c6361');p.line(-2,-8,2,-8,'#5c6361');p.line(-2,-5,2,-5,'#5c6361');
    p.dot(-6,-9,'#a8b56a');p.dot(-5,-8,'#a8b56a');p.dot(-6,-7,'#8fa056');p.dot(5,-18,'#a8b56a');p.dot(4,-17,'#8fa056');
  }
  function sigboat(p){
    shadow(p,2,1,18,5);
    p.poly([[-19,-9],[-14,-1],[9,2],[18,-6],[20,-12],[8,-6],[-11,-7]],'#2f6d8f');
    p.poly([[-19,-9],[-14,-1],[-2,1],[-2,-6],[-11,-7]],'#3f86a8');
    p.line(-17,-5,-13,-1,'#24566f');p.line(-13,-4,10,-1,'#275c78');p.line(10,-1,18,-7,'#275c78');
    p.poly([[-19,-9],[-10,-12],[9,-12],[20,-12],[8,-6],[-11,-7]],'#5b4128');
    p.line(-19,-10,-11,-7,'#f1ead2');p.line(-11,-7,8,-6,'#f1ead2');p.line(8,-6,20,-13,'#f1ead2');p.line(-19,-10,-10,-13,'#d8cfb2');p.line(-10,-13,9,-13,'#d8cfb2');p.line(9,-13,20,-13,'#d8cfb2');
    for(const [x,y] of [[-12,-10],[-8,-10],[-4,-9],[0,-10],[4,-9],[8,-10],[12,-11]]){p.oval(x,y,3,2,'#5b8a42');p.oval(x,y-1,2,1,'#7dac57')}
    for(const [x,y,c] of [[-13,-12,'#f2c94c'],[-9,-12,'#f4f0e2'],[-6,-11,'#e58fae'],[-2,-12,'#f2c94c'],[1,-12,'#b18ad0'],[5,-11,'#f4f0e2'],[8,-12,'#e58fae'],[12,-13,'#f2c94c'],[-4,-13,'#b18ad0'],[10,-10,'#f2c94c']]){p.dot(x,y,c);p.dot(x+1,y,c);p.dot(x,y-1,c)}
    p.line(-6,-14,16,-19,'#b48a58');p.line(-6,-13,16,-18,'#8a6844');p.oval(17,-19,2,1,'#c79d69');
  }
  // Prizes from Abandon Dunes: a puffin carved from driftwood, and an old bell buoy.
  function sigpuffin(p){
    shadow(p,3,1,11,4);
    p.poly([[-8,-1],[-7,-9],[7,-9],[8,-1],[0,2]],'#8a6844');p.poly([[0,2],[0,-8],[7,-9],[8,-1]],'#6b4f33');p.oval(0,-9,7,2,'#b48a58');p.line(-6,-5,-1,-4,'#6b4f33');p.line(2,-4,6,-5,'#543d27');
    p.poly([[-3,-9],[-3,-11],[-1,-11],[-1,-9]],'#e8812c');p.poly([[1,-9],[1,-11],[3,-11],[3,-9]],'#c9661c');
    p.oval(0,-18,7,8,'#23272e');p.oval(-2,-19,5,7,'#363c46');p.oval(2,-16,4,6,'#f2ead6');p.oval(3,-15,3,5,'#d9cfb6');
    p.oval(1,-29,6,6,'#23272e');p.oval(0,-31,4,3,'#363c46');p.oval(3,-29,4,4,'#f2ead6');
    p.poly([[6,-33],[12,-30],[13,-27],[6,-25]],'#f08a2a');p.poly([[6,-28],[13,-27],[6,-25]],'#cf6a1a');p.line(8,-32,8,-26,'#f6d27a');p.line(6,-33,6,-25,'#59636e');
    p.dot(4,-30,'#14181d');p.dot(4,-31,'#14181d');p.line(-1,-33,-7,-31,'#f0cf63');p.line(-2,-32,-8,-28,'#e0b440');p.line(-4,-31,-7,-26,'#f0cf63');
  }
  function sigbuoy(p){
    shadow(p,3,1,13,4);
    p.poly([[-11,-5],[-9,0],[0,3],[9,0],[11,-5],[0,-1]],'#c9661c');p.poly([[-11,-5],[-9,0],[0,3],[0,-1]],'#e8812c');
    p.oval(0,-6,11,4,'#f39a45');p.oval(0,-7,8,3,'#e8812c');p.line(-10,-3,-1,0,'#f6d27a');
    p.poly([[-6,-7],[-3,-25],[-1,-25],[-3,-6]],'#f1ead2');p.poly([[6,-7],[3,-25],[1,-25],[3,-6]],'#cfc6a8');p.line(0,-5,0,-25,'#b9ae90');
    p.line(-5,-13,5,-13,'#e8812c');p.line(-4,-19,4,-19,'#e8812c');p.line(-5,-12,5,-12,'#b5581a');
    p.oval(0,-16,3,3,'#d9b24a');p.oval(-1,-17,1,2,'#f7e08e');p.line(-3,-13,3,-13,'#a27c22');p.dot(0,-11,'#5b4a1c');
    p.poly([[-4,-25],[4,-25],[4,-27],[-4,-27]],'#59636e');p.poly([[-2,-27],[2,-27],[2,-32],[-2,-32]],'#ffe88a');p.line(-1,-31,-1,-28,'#fffbe0');p.poly([[-3,-32],[3,-32],[0,-35]],'#3f4953');
    p.dot(-9,-1,'#6d8a48');p.dot(-8,0,'#83a058');p.dot(6,0,'#6d8a48');p.dot(7,-1,'#83a058');
  }
  // Ponderosa pine: a long orange trunk with the green up top.
  function ponderosa(p,v){
    const s=[1,1.1,.92,1.05,.97][v%5],pal=pineColors[(v>>1)%3],lean=v%3-1,h=Math.round(27*s);
    shadow(p,5,0,8*s,2.6*s);
    for(let y=0;y<h+8;y++){const x=Math.round(lean*y/h*1.2),w=y<7?3:2;p.line(x-1,-y,x-1+w-1,-y,y%5===v%5?'#7d4526':'#b3683a');p.dot(x-1,-y,y%7===2?'#e0a06a':'#cf8450');p.dot(x+w-2,-y,'#8a4d2b')}
    p.line(0,-h*.62,5,-h*.62-3,'#8a4d2b');p.line(0,-h*.72,-5,-h*.72-3,'#a05c33');
    pineTier(p,lean+5,-h*.62,3.6*s,5*s,pal,1+v);pineTier(p,lean-5,-h*.72,4*s,5.5*s,pal,2+v);
    pineTier(p,lean+1,-h*.8,8.2*s,10*s,pal,3+v);pineTier(p,lean-1,-h*.98,7.6*s,10*s,pal,4+v);
    pineTier(p,lean+1,-h*1.18,6.2*s,9.5*s,pal,5+v);pineTier(p,lean,-h*1.4,4.4*s,9*s,pal,6+v);
  }
  // Prizes from Black Mutt Ranch: a dog carved out of a pine log with a chainsaw, and an old hay wagon.
  function sigdog(p){
    shadow(p,3,1,12,4);
    p.poly([[-9,-1],[-9,-7],[9,-7],[9,-1],[0,2]],'#a5683a');p.poly([[2,2],[2,-7],[9,-7],[9,-1]],'#7d4a28');p.oval(0,-7,9,3,'#e2b27a');p.oval(0,-7,6,2,'#cf9a5f');p.line(-7,-3,-2,-2,'#7d4a28');
    p.poly([[-6,-7],[-7,-13],[-4,-20],[4,-21],[6,-13],[5,-7]],'#3a2a22');p.poly([[-6,-8],[-6,-13],[-4,-19],[-1,-19],[-2,-8]],'#5a4232');p.poly([[1,-8],[1,-16],[4,-17],[4,-8]],'#e2b27a');
    p.line(-5,-7,-1,-7,'#5a4232');p.line(1,-7,6,-7,'#cf9a5f');p.line(-7,-9,-10,-13,'#3a2a22');p.line(-10,-13,-9,-16,'#5a4232');
    p.oval(1,-25,6,5,'#3a2a22');p.oval(-1,-27,4,2,'#5a4232');p.poly([[4,-26],[10,-25],[10,-22],[4,-21]],'#5a4232');p.line(9,-25,10,-25,'#14100c');p.dot(10,-24,'#14100c');
    p.poly([[-4,-29],[-7,-26],[-6,-20],[-3,-23]],'#241813');p.line(-6,-25,-5,-21,'#3a2a22');p.dot(3,-26,'#f6d27a');p.line(5,-22,9,-22,'#e2b27a');p.poly([[6,-21],[8,-21],[8,-19],[6,-19]],'#d9776a');
    p.line(-4,-19,5,-19,'#f5a12c');p.dot(3,-18,'#ffe88a');
  }
  function sigwagon(p){
    shadow(p,3,2,20,5);
    p.poly([[-20,-9],[-4,-2],[20,-10],[4,-16]],'#8a5a34');p.poly([[-20,-9],[-4,-2],[-4,-6],[-20,-13]],'#b07a48');p.poly([[-4,-2],[20,-10],[20,-14],[-4,-6]],'#7a4d2b');p.line(-20,-11,-4,-4,'#7a4d2b');p.line(-4,-4,20,-12,'#5a3820');
    p.poly([[-17,-14],[-12,-22],[2,-25],[16,-20],[17,-14],[-3,-7]],'#d9b24a');p.poly([[-17,-14],[-12,-22],[-3,-19],[-3,-7]],'#efd074');p.poly([[-12,-22],[2,-25],[16,-20],[-3,-18]],'#f6e09a');
    for(const [x,y] of [[-13,-15],[-9,-12],[-6,-16],[2,-12],[7,-15],[12,-14],[-2,-21],[6,-22]]){p.line(x,y,x+3,y+1,'#b78f2f');p.dot(x+1,y-1,'#fff0b8')}
    for(const [x,y] of [[-14,-3],[1,1],[15,-5]]){p.oval(x,y,5,5,'#4a2f1c');p.oval(x,y,3,3,'#a9744a');p.line(x-3,y,x+3,y,'#4a2f1c');p.line(x,y-3,x,y+3,'#4a2f1c');p.dot(x,y,'#f6d27a')}
    p.line(-20,-8,-25,-4,'#7a4d2b');p.line(-20,-7,-25,-3,'#5a3820');
  }
  // The houses along Moraga's fairways. Walls in five quiet colors, and half of them face the other way.
  function home(p,v){
    const [wall,shade,trim]=[['#d9c7a4','#b8a27c','#f4ecd9'],['#c9b79c','#a5927a','#efe6d2'],['#b9bda6','#969b84','#eef0e2'],['#d3b492','#b08e6c','#f3e4cf'],['#c2c6c4','#9da3a3','#f1f3f2']][v%5],roof=[['#8a5f47','#6f4a37'],['#77736d','#5c5954'],['#9a6a4a','#7c5239']][(v>>1)%3],m=v&1?-1:1,q=l=>l.map(([x,y])=>[x*m,y]);
    shadow(p,3,-3,17,6);
    p.poly(q([[-14,-7],[0,0],[0,-8],[-14,-15]]),m>0?wall:shade);p.poly(q([[0,0],[14,-7],[14,-15],[7,-19],[0,-8]]),m>0?shade:wall);
    p.poly(q([[-15,-15],[1,-7],[8,-19],[-7,-26]]),roof[0]);p.line(-15*m,-15,1*m,-7,roof[1]);p.line(8*m,-19,-7*m,-26,'#b08a70');for(let i=1;i<4;i++)p.line((-15+i*2)*m,-15-i*2.8,(1+i*1.8)*m,-7-i*3,roof[1]);
    p.line(1*m,-8,8*m,-19,trim);p.line(8*m,-19,15*m,-15,trim);
    p.poly(q([[-11,-7],[-7,-5],[-7,-9],[-11,-11]]),'#3f6170');p.line(-11*m,-11,-7*m,-9,trim);p.poly(q([[-5,-3],[-2,-2],[-2,-7],[-5,-8]]),'#6b3f2a');
    p.poly(q([[4,-5],[10,-8],[10,-12],[4,-9]]),'#4b7080');p.line(7*m,-6,7*m,-10,trim);p.dot(5*m,-8,'#a8cbd6');
    p.oval(-12*m,-3,3,2,'#4f7a3f');p.oval(12*m,-4,3,2,'#5b8a48');
  }
  // Prizes from Moraga Country Club: an acorn with a golf ball for a nut, and a bench made from a fallen oak.
  function sigacorn(p){
    shadow(p,3,1,11,4);p.oval(0,-1,10,3,'#6d8a48');p.oval(-1,-2,8,2,'#83a058');
    p.oval(0,-12,9,10,'#c9d0d0');p.oval(-1,-13,8,9,'#ffffff');for(const [x,y] of [[-5,-11],[-1,-9],[3,-11],[-3,-7],[1,-6],[5,-8],[-5,-15],[4,-14],[0,-13]])p.dot(x,y,'#b9c4c4');
    p.poly([[-10,-16],[-8,-23],[-3,-27],[3,-27],[8,-23],[10,-16],[0,-13]],'#6b4527');p.poly([[-10,-16],[-8,-23],[-3,-27],[0,-27],[-2,-14]],'#8a5f38');for(const [x,y] of [[-6,-20],[-2,-23],[2,-20],[6,-22],[-3,-17],[4,-17],[7,-18],[0,-25]]){p.line(x-1,y,x+1,y,'#4e301a');p.dot(x,y-1,'#b08050')}
    p.poly([[-1,-27],[1,-27],[3,-32],[1,-33]],'#4e301a');p.poly([[2,-30],[9,-35],[14,-33],[12,-29],[6,-28]],'#4a7d43');p.line(3,-30,11,-32,'#8fb56f');
  }
  function sigbench(p){
    shadow(p,3,1,17,4);
    p.poly([[-14,-5],[-11,-4],[-11,1],[-14,0]],'#5a3a22');p.poly([[9,-14],[12,-13],[12,-8],[9,-9]],'#4a2f1c');p.poly([[-4,-1],[-1,0],[-1,4],[-4,3]],'#5a3a22');p.poly([[13,-9],[16,-8],[16,-4],[13,-5]],'#4a2f1c');
    p.poly([[-16,-8],[-13,-25],[9,-34],[13,-31],[11,-17],[-12,-6]],'#8a5a34');p.poly([[-15,-10],[-13,-24],[9,-33],[10,-29],[-10,-20]],'#b07a48');p.line(-12,-14,11,-23,'#6b4527');p.line(-12,-18,11,-27,'#6b4527');p.oval(-3,-19,2,2,'#5a3a22');p.dot(-3,-19,'#8a5a34');
    p.poly([[-16,-7],[11,-17],[17,-12],[-3,0]],'#cf9a5f');p.poly([[-16,-7],[-3,0],[-3,3],[-16,-4]],'#8a5a34');p.poly([[-3,0],[17,-12],[17,-9],[-3,3]],'#6b4527');p.line(-11,-6,12,-15,'#e2b27a');p.line(-7,-3,14,-13,'#a5683a');
    p.poly([[1,-8],[5,-11],[9,-10],[6,-7]],'#4a7d43');p.line(2,-8,7,-10,'#8fb56f');
  }
  const painters={home,sigacorn,sigbench,ponderosa,sigdog,sigwagon,sigpuffin,sigbuoy,sigstone,sigboat,casino,pool,courts,simulator,par3,grandstand,helipad,helicopter,policy,gate,securityCam,guard,drain,fence,sponsorSign,drone,bar,drivingRange,ballroom,spa,lodge,flamingo,saucer,gumball,beacon,atm,piggy,waterfall,duckling,windmill,oak,pine,birch,bush,rock,reeds,flowers,hawthorn,cypress,palm,cactus,creosote,gorse,marram,clubhouse,bench,kiosk,restroom,sprinkler,flag,tee,ball};
  // Padding includes the cast shadow beneath each asset. The common anchor
  // is the point on the turf directly below the trunk, figure or front steps.
  const bounds={
    home:[44,40,21,31],sigacorn:[40,46,17,38],sigbench:[46,46,21,36],ponderosa:[40,68,18,61],sigdog:[34,42,14,36],sigwagon:[56,42,28,31],sigpuffin:[34,46,14,40],sigbuoy:[36,46,15,39],sigstone:[30,40,13,34],sigboat:[48,32,22,24],
    policy:[28,38,14,34],gate:[42,40,21,32],securityCam:[34,36,28,33],guard:[34,34,8,31],drain:[36,24,18,11],fence:[42,36,21,23],
    sponsorSign:[24,21,12,17],
    drone:[36,28,18,14],
    casino:[116,140,58,108],pool:[74,56,37,34],courts:[96,72,48,46],simulator:[74,66,37,44],par3:[140,88,70,52],grandstand:[100,108,50,80],helipad:[74,58,37,36],helicopter:[72,40,34,32],
    bar:[86,82,43,57],drivingRange:[112,86,56,59],ballroom:[86,86,43,60],spa:[86,78,43,53],lodge:[86,88,43,62],
    flamingo:[36,36,17,30],saucer:[39,29,19,24],gumball:[26,39,12,34],beacon:[27,45,12,40],
    atm:[24,31,11,27],piggy:[48,39,21,33],waterfall:[38,36,18,29],duckling:[36,28,16,23],windmill:[36,40,17,34],
    oak:[34,40,16,35],pine:[33,45,15,40],birch:[28,40,13,36],bush:[22,15,10,11],rock:[25,15,11,11],
    reeds:[19,18,9,14],flowers:[21,15,10,11],
    hawthorn:[26,24,12,20],cypress:[36,34,14,30],palm:[34,48,16,44],cactus:[22,25,10,22],creosote:[22,15,10,12],gorse:[26,17,12,13],marram:[20,18,9,16],clubhouse:[91,78,44,67],
    bench:[22,17,10,12],kiosk:[29,30,13,25],restroom:[28,25,13,20],sprinkler:[29,15,14,11],flag:[15,23,3,19],tee:[19,13,9,8],ball:[8,7,3,4]
  };
  const aliases={tree:'oak',sand:'bunker',pond:'water',grass:'rough',flower:'flowers',hut:'kiosk',treeOak:'oak',treePine:'pine'};

  function sprite(kind,variant=0,anim=0,R=1) {
    kind=aliases[kind]||kind;
    if(!painters[kind])return null;
    const limit=varying[kind]||1;
    const v=((Math.floor(Number(variant)||0)%limit)+limit)%limit;
    const f=['casino','pool','courts','simulator','par3','grandstand','helipad','helicopter','drone','waterfall','windmill','flamingo','beacon','saucer'].includes(kind)?Math.abs(Math.floor(Number(anim)||0))%4:kind==='sprinkler'?Math.abs(Math.floor(Number(anim)||0))%2:0;
    const key=kind+':'+v+':'+f+(R>1?':fine':'');
    if(sprites.has(key))return sprites.get(key);
    const [w,h,x,y]=bounds[kind], p=new (R>1?FineRaster:Raster)(w,h,x,y);
    painters[kind](p,v,f);
    const result={canvas:p.canvas(),x,y,w,h}; sprites.set(key,result);
    return result;
  }

  // Which grid to draw from: the finer one once a course pixel covers about one and a half screen pixels.
  // The course view sets its zoom for the frame (zoom); other pictures go by their canvas's own scale.
  const FINE=1.5;let frameZoom=null;
  const density=(ctx,scale)=>{let z=frameZoom;if(z===null){const t=ctx.getTransform();z=Math.hypot(t.a,t.b)}return z*scale>=FINE?2:1};
  const zoom=z=>{frameZoom=z};
  function draw(ctx,kind,x,y,scale=1,variant=0,anim=0) {
    if(!(scale>0))return;
    if(kind==='golfer'||kind==='caddie'||kind==='vip'||kind==='cart'||kind==='beverageCart'){window.FairGolfArt.draw(ctx,kind,x,y,scale,variant,anim);return}
    const item=sprite(kind,variant,anim,density(ctx,scale)); if(!item)return;
    const original=ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(item.canvas,Math.round(x-item.x*scale),Math.round(y-item.y*scale),Math.max(1,Math.round(item.w*scale)),Math.max(1,Math.round(item.h*scale)));
    ctx.imageSmoothingEnabled=original;
  }

  // The same sprite leaning in the wind: each row slides sideways, the top most and the base not at all.
  // lean is in sprite pixels at the top, in half steps, and each lean is painted once.
  const SWAY=new Set(['oak','pine','ponderosa','birch','hawthorn','cypress','palm','bush','creosote','gorse','marram','reeds']),leans=new Map(),SLACK=4;
  function sway(ctx,kind,x,y,scale,variant,lean) {
    const step=Math.max(-SLACK*2,Math.min(SLACK*2,Math.round(lean*2)));
    if(!step){draw(ctx,kind,x,y,scale,variant);return}
    const R=density(ctx,scale),item=sprite(kind,variant,0,R);if(!item)return;
    const w=item.w,h=item.h;
    const key=kind+':'+variant+':'+step+':'+R;let img=leans.get(key);
    if(!img){
      img=document.createElement('canvas');img.width=(w+SLACK*2)*R;img.height=h*R;const c=img.getContext('2d');
      for(let row=0;row<h*R;row++){const up=Math.max(0,(item.y-1-row/R)/item.y);c.drawImage(item.canvas,0,row,w*R,1,SLACK*R+Math.round(step/2*R*Math.pow(up,1.5)),row,w*R,1)}
      leans.set(key,img);
    }
    const smooth=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
    // Same rounding as draw(), so the trunk doesn't twitch when the lean changes.
    const unit=Math.max(1,Math.round(w*scale))/w;
    ctx.drawImage(img,Math.round(x-item.x*scale)-SLACK*unit,Math.round(y-item.y*scale),img.width/R*unit,Math.max(1,Math.round(h*scale)));
    ctx.imageSmoothingEnabled=smooth;
  }

  function toolTile(kind) {
    kind=aliases[kind]||kind;
    if(swatches.has(kind))return swatches.get(kind);
    const p=new Raster(48,38);
    const items={sigacorn:[.74,0],sigbench:[.74,0],sigdog:[.72,0],sigwagon:[.72,0],sigpuffin:[.68,0],sigbuoy:[.68,0],sigstone:[.8,0],sigboat:[.85,0],flamingo:[.78,0],saucer:[.90,0],gumball:[.67,0],beacon:[.58,0],piggy:[.77,0],waterfall:[.85,0],duckling:[.99,0],windmill:[.67,0],birch:[.65,0],reeds:[1,0],oak:[.69,0],pine:[.65,1],flowers:[.94,0],bench:[1,0],kiosk:[.76,0],restroom:[.91,0],sprinkler:[.88,0],tee:[.85,0],hole:[.82,0],flag:[.82,0],rock:[.92,0],clubhouse:[.35,0],bush:[.95,0],hawthorn:[.85,2],cypress:[.7,0],palm:[.52,0],cactus:[.9,0],creosote:[.95,0],gorse:[.9,1],marram:[1,0]};
    const obj=items[kind];
    const y=obj?24:18.6,rx=18.5,ry=8.7,cx=23.5;
    const project=(u,v,z=0)=>[cx+(u-v)*rx/2,y+(u+v)*ry/2-z];
    const face=(a,c)=>p.poly(a.map(x=>project(...x)),c);
    const terrainPal={fringe:['#8eb861','#9ec779','#749851','#bfe098'],fescue:['#ac9b55','#cbbb73','#918749','#dace89'],heather:['#987b94','#b38ca9','#806980','#d2abc3'],fairway:['#7ca951','#94bc62','#659344','#aed077'],rough:['#71944b','#83a651','#608640','#a5b969'],
      green:['#8eba60','#a6ca70','#79a450','#c3d98c'],bunker:['#a1ad66','#c3c77f','#78924e','#d5d58e'],
      water:['#66a7a3','#87c2b6','#4e9295','#b5dacf'],path:['#81a153','#8fae5d','#6c9249','#aabe72']};
    const pal=terrainPal[kind]||terrainPal.rough;
    // A thick organic loam layer keeps adjacent terrain types recognizable at small sizes.
    const left='#9a7b53',right='#715e45';
    face([[-1,1,0],[1,1,0],[1,1,-4.2],[-1,1,-4.2]],left);
    face([[1,1,0],[1,-1,0],[1,-1,-4.2],[1,1,-4.2]],right);
    const edged=(a,b,c)=>p.line(...project(...a),...project(...b),c);
    edged([-1,1,-3.5],[1,1,-3.5],'#8d724f');edged([1,1,-3.5],[1,-1,-3.5],'#665b43');
    for(let i=0;i<5;i++){
      const t=-.82+i*.38;
      p.dot(...project(t,1,-2),'#b49a68');p.dot(...project(1,t+.08,-2),'#877450');
    }
    face([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],pal[0]);
    if(['hill','valley','level'].includes(kind)){
      const high=kind==='hill',flat=kind==='level';
      p.oval(cx,y,15,6,'#66894e');p.oval(cx-1,y-(high?3:0),12,5,high?'#80aa56':'#9cb96c');
      p.oval(cx-2,y-(high?7:0),9,4,high?'#a0c66e':'#719859');
      p.oval(cx-3,y-(high?9:0),5,2,high?'#c3d98b':'#587d50');
      if(flat){p.box(cx-7,y-2,14,3,'#d6d093');p.line(cx-6,y-1,cx+5,y-1,'#69794b')}
    }else if(kind==='mow'){
      // Half wild, half freshly cut, with the mower on the line between them.
      face([[-1,-1,0],[0,-1,0],[0,1,0],[-1,1,0]],'#7ca951');face([[-.8,-1,0],[-.45,-1,0],[-.45,1,0],[-.8,1,0]],'#94bc62');
      for(let i=0;i<26;i++){const u=.12+(i*.37%1)*.8,v=-.9+(i*.61%1)*1.8,[gx,gy]=project(u,v);p.box(gx,gy-4-i%3,1,5+i%3,i%4?'#5f8443':'#86ad55');if(i%6===0)p.dot(gx,gy-6,'#f4d548')}
      const [mx,my]=project(-.1,.05);p.box(mx-5,my-5,10,4,'#2f858d');p.box(mx-5,my-6,10,1,'#86c9cd');p.box(mx-4,my-1,2,2,'#22302a');p.box(mx+2,my-1,2,2,'#22302a');p.line(mx+4,my-6,mx+9,my-13,'#22302a');p.line(mx+8,my-13,mx+11,my-13,'#22302a');
    }else if(kind==='fairway'){
      for (const u of [-1,-.25,.5]) face([[u,-1,0],[Math.min(1,u+.32),-1,0],[Math.min(1,u+.32),1,0],[u,1,0]],pal[1]);
    } else if(kind==='bunker'){
      const outline=[[-.82,.05],[-.68,-.48],[-.45,-.72],[.17,-.75],[.62,-.5],[.64,-.24],[.45,-.10],[.42,.28],[.66,.46],[.53,.74],[.08,.74],[-.27,.55],[-.48,.62],[-.76,.45]];
      face(outline,'#a89565');
      face(outline.map(([u,v])=>[u*.95,v*.95-.05]),'#e2c98e');
      face([[-.70,.07],[-.59,-.39],[-.38,-.58],[.16,-.6],[.47,-.44],[.13,-.39],[-.2,-.41],[-.47,-.24],[-.48,.03]],'#f4dfa6');
      [[-.3,.23],[-.1,.3],[.22,-.23],[.04,-.34],[.53,.46]].forEach(([u,v])=>p.dot(...project(u,v),'#bfaa77'));
    } else if(kind==='pot'){
      // A small round pot with a revetted sod wall on the far side.
      const ring=[];for(let k=0;k<16;k++){const t=k/16*Math.PI*2;ring.push([Math.cos(t)*.6,Math.sin(t)*.6])}
      face(ring,'#5d4a2e');
      face(ring.map(([u,v])=>[u*.86,v*.86+.04]),'#4f6334');
      face(ring.map(([u,v])=>[u*.7,v*.7+.1]),'#d9bb7c');
      face(ring.map(([u,v])=>[u*.5,v*.5+.16]),'#c09c5a');
      [[-.2,.25],[.1,.32],[.18,.12]].forEach(([u,v])=>p.dot(...project(u,v),'#e8d097'));
    } else if(kind==='water'){
      face([[-1,-1],[.15,-1],[-.15,-.73],[-.02,-.62],[-.4,-.62],[-.67,-.38],[-.79,-.34],[-1,.03]],'#8db8a4');
      [[-.53,-.60,4],[-.53,-.05,5],[.01,.41,4],[.28,-.23,5],[.64,.38,3]].forEach(([u,v,l],i)=>{const [x,y]=project(u,v);p.box(x,y,l,1,i%2?'#9bcfc1':'#b8dcd0');});
      face([[.9,-.92],[1,-1],[1,-.44],[.79,-.51],[.59,-.67]],'#7a9b65');
      const [x1,y1]=project(.79,-.65);p.line(x1,y1,x1-1,y1-4,'#7d995f');p.line(x1+1,y1,x1+2,y1-3,'#97a965');
    } else if(kind==='path'){
      face([[-.44,-1],[.46,-1],[.29,-.29],[.23,.4],[.55,1],[-.34,1],[-.49,.44],[-.46,.05]],'#a79570');
      face([[-.36,-1],[.38,-1],[.22,-.25],[.16,.41],[.46,1],[-.27,1],[-.41,.47],[-.39,-.1]],'#d0bf97');
      [[0,-.7],[.12,-.42],[-.20,.3],[-.04,.63]].forEach(([u,v])=>p.dot(...project(u,v),'#ad9e7d'));
    } else if(kind==='green'){
      p.oval(cx,y,12.1,5.5,'#9ac36b');p.oval(cx,y-.3,10,4.4,'#aecf7c');
      p.oval(cx+4,y-.4,1.65,1,'#668850');
    } else if(kind==='erase') {
      const raised=(pts,c)=>p.poly(pts.map(([x,yy])=>[x,yy-1]),c);
      raised([[14,16],[25,9],[34,12],[34,15],[23,23],[14,20]],'#616c60');
      raised([[14,15],[25,8],[34,12],[23,19]],'#e28e74');
      raised([[14,15],[23,19],[23,22],[14,19]],'#d6cbb0');raised([[23,19],[28,16],[28,19],[23,22]],'#b4b49d');
      raised([[15,14],[19,12],[28,16],[23,19]],'#f1e4c2');
    } else if(kind==='heather'){
      // Flower spikes standing up off the block, back row first.
      const spikes=[];for(let i=0;i<70;i++){const u=hash(i,4,2)*1.7-.85,v=hash(i,9,4)*1.7-.85;spikes.push([...project(u,v),i])}
      face([[-.92,-.92,0],[.92,-.92,0],[.92,.92,0],[-.92,.92,0]],'#6b5666');
      for(const [x,yy,i] of spikes.sort((a,b)=>a[1]-b[1])){
        const X=Math.round(x),Y=Math.round(yy),h=4+Math.floor(hash(i,2,7)*4),c=hash(i,5,3)>.45?['#724a7d','#9a68a2','#ba85bd','#dcaedb']:['#7e557d','#ae7daa','#cd9cc6','#eac6e1'];
        if(i%17===0){p.line(X,Y,X,Y-7,'#a3c763');continue}
        p.dot(X,Y,'#4c5c36');p.box(X,Y-2,2,2,c[0]);p.box(X,Y-h+1,2,Math.max(1,h-3),c[1]);p.box(X,Y-h,1,2,c[2]);if(i%3)p.dot(X,Y-h-1,c[3]);
      }
    } else {
      for(let i=0;i<(obj?16:24);i++){
        const u=hash(i,4,2)*1.75-.87,v=hash(i,9,4)*1.75-.87;
        const [x,y]=project(u,v);const sh=i%3?pal[2]:pal[1];
        p.line(x,y,x-1,y-1,sh);p.dot(x+1,y-1,i%3?pal[1]:pal[3]);
        if(i%4===0)p.dot(x,y-2,pal[3]);
      }
    }
    if(kind==='green'){
      p.line(28,18,28,9,'#677f5d');p.line(27,17,27,9,'#fff0c7');
      p.poly([[28,8],[34,9],[28,12]],'#cf7051');p.line(28,8,30,8,'#ed9a6b');
    }
    // The vertical green lip remains visible after construction and painting.
    edged([-1,1,-.6],[1,1,-.6],kind==='water'?'#5f9d95':pal[2]);
    edged([1,1,-.8],[1,-1,-.8],kind==='water'?'#508c88':'#5a7843');
    edged([-1,-1,.2],[-1,1,.2],kind==='water'?'#96cabe':pal[1]);
    const result=p.canvas();
    if(obj)draw(result.getContext('2d'),kind==='hole'?'flag':kind,24,y+.4,obj[0],obj[1]);
    swatches.set(kind,result);return result;
  }

  // Pictures for the four Route a hole tiles, on the same block of turf as the other tools.
  function routeTile(kind){
    if(swatches.has(kind))return swatches.get(kind);
    const p=new Raster(48,38);
    const block=(cx,cy,rx,ry,d,pal)=>{const at=(u,v,z=0)=>[cx+(u-v)*rx/2,cy+(u+v)*ry/2-z],face=(a,c)=>p.poly(a.map(q=>at(...q)),c);
      face([[-1,1,0],[1,1,0],[1,1,-d],[-1,1,-d]],pal[4]||'#9a7b53');face([[1,1,0],[1,-1,0],[1,-1,-d],[1,1,-d]],pal[5]||'#715e45');
      face([[-1,-1],[1,-1],[1,1],[-1,1]],pal[0]);
      for(let i=0;i<pal[6];i++){const [x,y]=at(hash(i,4,2)*1.7-.85,hash(i,9,4)*1.7-.85);p.dot(x,y,i%3?pal[1]:pal[2]);p.dot(x+1,y-1,i%4?pal[1]:pal[3])}
      p.line(...at(-1,1,-.6),...at(1,1,-.6),pal[2]);p.line(...at(1,1,-.8),...at(1,-1,-.8),pal[2]);p.line(...at(-1,-1,.2),...at(-1,1,.2),pal[1]);
      return {at,face};
    };
    const turf=['#71944b','#83a651','#608640','#a5b969',0,0,20];
    const flag=(x,y,h,c,hi)=>{p.oval(x,y,1.6,.9,'#5f8547');p.line(x+1,y,x+1,y-h,'#677f5d');p.line(x,y-1,x,y-h,'#fff0c7');p.poly([[x+1,y-h-1],[x+7,y-h],[x+1,y-h+3]],c);p.line(x+1,y-h-1,x+3,y-h-1,hi)};
    const strip=(at,pts,w,c)=>{for(let i=0;i<pts.length-1;i++)for(let k=0;k<=24;k++){const t=k/24,[x,y]=at(pts[i][0]+(pts[i+1][0]-pts[i][0])*t,pts[i][1]+(pts[i+1][1]-pts[i][1])*t);p.oval(x,y,w,w*.5,c)}};
    if(kind==='routeAdd'){
      // A finished hole: tee, fairway, green, and a plus.
      const {at}=block(23.5,21,18.5,8.7,4.2,turf);
      strip(at,[[-.62,.62],[.05,.1],[.5,-.45]],3.4,'#94bc62');
      p.oval(...at(.5,-.5),6.4,3,'#7fa953');p.oval(...at(.5,-.5),5.4,2.4,'#b7d684');
      p.poly([at(-.82,.62),at(-.62,.42),at(-.4,.64),at(-.6,.84)],'#b7d684');
      const [fx,fy]=at(.5,-.5);flag(Math.round(fx),Math.round(fy),12,'#fff6dc','#ffffff');
      p.box(5,3,11,11,'#14100c');p.box(6,4,9,9,'#ffe88a');p.box(10,5,1,7,'#2b1500');p.box(7,8,7,1,'#2b1500');p.box(9,5,1,7,'#2b1500');p.box(7,9,7,1,'#2b1500');
    }else if(kind==='routeBend'){
      // The old straight line fading out, the new bent one drawn in orange.
      const {at}=block(23.5,21,18.5,8.7,4.2,turf);
      const dash=(pts,c,gap,sh)=>{let n=0;for(let i=0;i<pts.length-1;i++){const a=at(...pts[i]),b=at(...pts[i+1]),l=Math.round(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])));for(let k=0;k<l;k++,n++){if(n%gap>=gap-2)continue;const x=a[0]+(b[0]-a[0])*k/l,y=a[1]+(b[1]-a[1])*k/l;if(sh)p.dot(x,y+2,'#4d6d33');p.dot(x,y,c);if(sh)p.dot(x,y+1,c)}}};
      dash([[-.7,.7],[.62,-.62]],'#c9d9a0',4,false);
      const curve=[];for(let i=0;i<=10;i++){const t=i/10,q=1-t;curve.push([q*q*-.7+2*q*t*1.25+t*t*.62,q*q*.7+2*q*t*1.05+t*t*-.62])}
      dash(curve,'#ffb13d',99,true);
      const [tx,ty]=at(-.7,.7);p.oval(tx,ty,2.4,1.4,'#14100c');p.oval(tx,ty,1.6,.9,'#fff6dc');
      const [fx,fy]=at(.62,-.62);p.oval(fx,fy,5,2.3,'#b7d684');flag(Math.round(fx),Math.round(fy),13,'#f28a2e','#ffc07a');
    }else if(kind==='landMore'){
      // The land you have, and the staked piece next to it.
      const more=block(31.4,23.4,12.4,5.9,3.6,['#b6a562','#cbbb73','#918749','#dace89',0,0,14]);
      const mine=block(14.6,15.6,12.4,5.9,3.6,['#7ca951','#94bc62','#5f8f40','#aed077',0,0,10]);
      p.oval(...mine.at(.05,-.05),5.2,2.4,'#b7d684');const [fx,fy]=mine.at(0,0);flag(Math.round(fx),Math.round(fy),10,'#f28a2e','#ffc07a');
      const posts=[[-.9,-.9],[.9,-.9],[.9,.9],[-.9,.9]].map(q=>more.at(...q).map(Math.round));
      const rope=(a,b)=>p.line(a[0],a[1]-5,b[0],b[1]-5,'#fff0c7'),post=q=>{p.box(q[0]-1,q[1]-7,2,8,'#7a4a2a');p.box(q[0]-1,q[1]-7,1,8,'#a86b40');p.box(q[0]-1,q[1]-8,2,2,'#ffb13d')};
      rope(posts[0],posts[1]);rope(posts[0],posts[3]);post(posts[0]);rope(posts[1],posts[2]);rope(posts[3],posts[2]);post(posts[1]);post(posts[3]);post(posts[2]);
    }else{
      // The property map: an unrolled plan with two holes and a pond.
      const cx=23.5,cy=20,at=(u,v,z=0)=>[cx+(u-v)*9.6,cy+(u+v)*4.9-z],face=(a,c)=>p.poly(a.map(q=>at(...q)),c);
      p.oval(cx+1,cy+3,18,7,'#1c2a1633');
      face([[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>[...q,-1.6]),'#b99b62');
      face([[-1,-1],[1,-1],[1,1],[-1,1]],'#f0deb0');face([[-.86,-.86],[.86,-.86],[.86,.86],[-.86,.86]],'#c5d48e');
      p.oval(...at(-.42,-.3),4.6,2.1,'#6cb0b8');p.oval(...at(-.46,-.34),2.6,1,'#a6d6d2');
      const trail=(a,b)=>{const m=at(...a),n=at(...b),l=Math.round(Math.abs(m[0]-n[0])+Math.abs(m[1]-n[1]));for(let k=0;k<=l;k++)if(k%4<2)p.dot(m[0]+(n[0]-m[0])*k/l,m[1]+(n[1]-m[1])*k/l,'#5b4426')};
      trail([-.55,.62],[.25,.3]);trail([.25,.3],[.62,-.5]);
      for(const q of [[-.55,.62],[.25,.3],[.62,-.5]]){const [x,y]=at(...q);p.oval(x,y,2.6,1.6,'#2c5a34');p.dot(x,y,'#fff6dc')}
      // Curled ends, front left and back right.
      const roll=(a,b)=>{const m=at(...a),n=at(...b);for(let k=0;k<=40;k++){const x=m[0]+(n[0]-m[0])*k/40,y=m[1]+(n[1]-m[1])*k/40;p.box(x-1,y-4,2,5,'#d9c08a')}
        p.line(m[0],m[1]-4,n[0],n[1]-4,'#fff3cf');p.line(m[0],m[1],n[0],n[1],'#a98a52');const e=m[1]>n[1]?m:n;p.oval(e[0],e[1]-2,1.6,2.4,'#a98a52');p.dot(e[0],e[1]-2,'#f0deb0')};
      roll([-1,-1],[1,-1]);roll([-1,1],[1,1]);
    }
    const result=p.canvas();swatches.set(kind,result);return result;
  }

  const routeTiles=new Set(['routeAdd','routeBend','landMore','planSheet']);
  function icon(ctx,kind,width=ctx.canvas.width,height=ctx.canvas.height) {
    if(!(width>0 && height>0))return;
    let src=routeTiles.has(kind)?routeTile(kind):sprite(kind)?.canvas||toolTile(kind);
    if(!routeTiles.has(kind)&&Math.min(width/src.width,height/src.height)>=FINE)src=sprite(kind,0,0,2)?.canvas||src;
    const s=Math.min(width/src.width,height/src.height);
    const w=Math.round(src.width*s),h=Math.round(src.height*s);
    const original=ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(src,Math.round((width-w)/2),Math.round((height-h)/2),w,h);
    ctx.imageSmoothingEnabled=original;
  }

  // How far above its base a sprite's highest painted pixel sits (eggs.js places effects with this).
  const tops=new Map();
  function top(kind,variant=0){
    kind=aliases[kind]||kind;const k=kind+':'+variant;if(tops.has(k))return tops.get(k);
    let out=bounds[kind]?bounds[kind][3]:24;
    try{const it=sprite(kind,variant,0),c=it.canvas,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let y=0;y<c.height;y++){let hit=false;for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){hit=true;break}if(hit){out=it.y-y;break}}}catch{}
    tops.set(k,out);return out;
  }
  // Whether a point (sprite pixels from the anchor) lands on something painted, not on shadow or empty ground.
  const masks=new Map();
  function solid(kind,dx,dy,variant=0){
    kind=aliases[kind]||kind;const k=kind+':'+(variant||0);
    if(!masks.has(k)){const it=sprite(kind,variant,0);let m=null;if(it)try{const c=it.canvas;m={x:it.x,y:it.y,w:c.width,h:c.height,d:c.getContext('2d').getImageData(0,0,c.width,c.height).data}}catch{}masks.set(k,m)}
    const m=masks.get(k);if(!m)return false;
    const x=Math.floor(dx+m.x),y=Math.floor(dy+m.y);
    return x>=0&&y>=0&&x<m.w&&y<m.h&&m.d[(y*m.w+x)*4+3]>200;
  }
  window.FairArt=Object.freeze({FINE,zoom,solid,draw,sway,sways:kind=>SWAY.has(aliases[kind]||kind),icon,top,bounds:kind=>bounds[aliases[kind]||kind]||null});
})();
