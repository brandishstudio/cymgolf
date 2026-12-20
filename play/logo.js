/* Club logos. A logo is drawn from a seed, the club name and the landscape, so
   only the seed is saved (s.logo.seed). Everything is original pixel art on a
   64 x 64 grid: an emblem, a layout and the club's initials. */
(() => {
  'use strict';
  const SIZE=64;

  // 16 x 16 emblems. Letters are color roles:
  // a main, b light fill, c accent, k dark, w white, plus fixed colors below.
  const FIXED={g:'#5c9a3c',y:'#e8c34a',r:'#c9443a',o:'#d0662a',n:'#7a5232',x:'#1a1a1a',t:'#6fb6c8'};
  const E={
    flag:{art:[
      "................","......kccc......","......kcccc.....","......kccccc....","......kcc.......","......k.........","......k.........","......k.........",
      "......k.........","......k.........","......k.........","...gggkgggg.....","..ggggxgggggg...",".gggggggggggggg.","..gggggggggggg..","................"]},
    pine:{art:[
      ".......k........","......kak.......",".....kaaak......","......aaa.......",".....aaaaa......","....aaaaaaa.....",".....aaaaa......","....aaaaaaa.....",
      "...aaaaaaaaa....","....aaaaaaa.....","...aaaaaaaaa....","..aaaaaaaaaaa...",".aaaaaaaaaaaaa..","......nnn.......","......nnn.......","................"]},
    palm:{art:[
      "................","....aaa..aaa....","..aa..aaaa..aa..",".a...aa..aa...a.","....a..nn..a....","...a...nn...a...","........n.......","........n.......",
      ".......nn.......",".......n........",".......n........","......nn........","......n.........",".....nn.........","...yyyyyyyy.....","................"]},
    clubs:{art:[
      "................",".......kk.......","......kwwk......","......kwwk......",".......kk.......","..k..........k..","...k........k...","....k......k....",
      ".....k....k.....","......k..k......",".......kk.......","......k..k......",".....k....k.....","..kkk......kkk..",".kkk........kkk.","................"]},
    heron:{art:[
      "................","......kk........",".....kwwk.......","..yyywwxk.......","......kwk.......",".......wk.......",".......wk.......","......wwwk......",
      ".....wwwwwk.....","....kwwwwwwk....",".....kkwwwwwk...",".........kkk....","........k.......","........k.......","........k.......",".......kk......."]},
    hare:{art:[
      "................","..........k.k...","..........aka...","..........aka...",".........aaaa...",".........aaxak..","........aaaaaa..","....aaaaaaaa....",
      "...aaaaaaaaa....","..waaaaaaaaa....","..waaaaaaaaa....","...aaaaaaaa.....","....aa...aa.....","...aaa..aaa.....","................","................"],eyes:[[11,5,1]]},
    fox:{art:[
      "................","..k..........k..","..ok........ko..","..ook......koo..","..oooooooooooo..","..oooooooooooo..",".ooxxoooooxxooo.","..oooooooooooo..",
      "..wwoooooooww...","...wwwooooww....","....wwwxxww.....",".....wwwww......","......www.......","................","................","................"],eyes:[[3,6,2],[10,6,2]],cap:[3,3,10]},
    whale:{art:[
      "................","..........w..w..","...........ww...","............w...","....aaaaaaa.....","..aaaaaaaaaaa...",".aaaxaaaaaaaaa.a",".aaaaaaaaaaaaaaa",
      ".wwwwwaaaaaaaa.a","..wwwwwwaaaaa...","....wwwwwww.....","................","..t..t...t...t..","t.tt.tt.tt.tt.tt","................","................"],eyes:[[3,6,1]]},
    frog:{art:[
      "................","................","...kk......kk...","..kwxk....kxwk..","..gggggggggggg..",".gggggggggggggg.",".ggkkkkkkkkkkgg.",".gggggggggggggg.",
      "..gggggggggggg..",".gg..gggggg..gg.","gg............gg","................","................","................","................","................"],eyes:[[2,3,4],[10,3,4]],cap:[3,1,10]},
    goose:{art:[
      "................","...kk...........","..kkxk..........",".yykkk..........","....kk..........","....kk..........","....kk..........","....kww.........",
      "...wwwwwwwww....","..wwwwwwwwwwww..","..wwwwnnnnwwwww.","...wwwwwwwwww...",".....y....y.....","....yy...yy.....","................","................"],eyes:[[3,2,2]],cap:[2,0,4]},
    lighthouse:{art:[
      ".......k........","......kyk.......","......kyk.......",".....kkkkk......","......rwr.......","......rrr.......","......www.......",".....wwwww......",
      ".....rrrrr......",".....rrrrr......","....wwwwwww.....","....wwwwwww.....","....rrrrrrr.....","...rrrrrrrrr....",".tttttttttttttt.","................"]},
    peak:{art:[
      "................","..........yyy...",".........yyyyy..",".........yyyyy..","..........yyy...","......k.........",".....kwk........","....kwwak.......",
      "...kaaaaak......","..kaaaaaaak.k...",".kaaaaaaaaakak..","kaaaaaaaaaaaaak.","gggggggggggggggg","................","................","................"]},
    deer:{art:[
      "................",".k.k.......k.k..","..kk.k...k.kk...","...kkk...kkk....",".....k...k......","....nnnnnnn.....","...nnxnnnxnn....","....nnnnnnn.....",
      ".....nnnnn......",".....nnnnn......","......nkn.......","......nnn.......","................","................","................","................"],eyes:[[4,6,3],[8,6,3]]},
    owl:{art:[
      "................","...k........k...","...kn......nk...","....nnnnnnnn....","...nwwnnnnwwn...","...nwxwnnwxwn...","...nwwnyynwwn...","....nnnyynnn....",
      "...nnbbbbbbnn...","...nbbnbbnbbn...","...nbbbbbbbbn...","....nbbbbbbn....",".....nnnnnn.....",".....y....y.....","................","................"],eyes:[[4,5,3],[9,5,3]],cap:[4,1,8]},
    ball:{art:[
      "................","......kkkk......",".....kwwwwk.....","....kwwkwwwk....","....kwwwwkwk....","....kwkwwwwk....","....kwwwkwwk....",".....kwwwwk.....",
      "......kkkk......",".......yy.......",".......yy.......",".......yy.......","........y.......","................","................","................"],face:true,cap:[5,0,6]},
    cactus:{art:[
      "................",".......gg.......","......gggg......","..gg..gggg......","..gg..gggg..gg..","..gg..gggg..gg..","..gggggggg..gg..","...ggggggggggg..",
      "......gggggg....","......gggg......","......gggg......","......gggg......","....yyyyyyyy....","................","................","................"],eyes:[[6,4,2]]}
  };
  const POOLS={
    countryside:['flag','pine','clubs','fox','hare','owl','goose','frog','heron','ball','deer'],
    mountain:['pine','peak','deer','owl','flag','clubs','ball'],
    coast:['lighthouse','whale','heron','palm','clubs','flag','goose'],
    desert:['cactus','palm','peak','clubs','flag','hare','ball'],
    links:['hare','lighthouse','goose','flag','clubs','whale','ball','heron']
  };
  const PALETTES=[
    {a:'#1f5a3a',b:'#efe6c4',c:'#c8a040',k:'#14281c',w:'#fbf6e4'},
    {a:'#1e3a6b',b:'#e3e8f0',c:'#c23b32',k:'#101c33',w:'#f8f6ef'},
    {a:'#6b1f2a',b:'#f2e4c6',c:'#d1a23a',k:'#2e0d12',w:'#fbf3e3'},
    {a:'#222222',b:'#efece4',c:'#3f8a4a',k:'#0c0c0c',w:'#fbfaf5'},
    {a:'#1f6f74',b:'#f3e7c8',c:'#e0803a',k:'#0f3437',w:'#fcf6e9'},
    {a:'#3d6b2e',b:'#f6eed4',c:'#d9534a',k:'#1d3315',w:'#fffaf0'}
  ];
  const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',
    G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',
    M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',
    S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
    Y:'101101010010010',Z:'111001010100111'};
  const STOP=new Set(['the','golf','club','country','course','links','of','and','at','gc','cc','&']);

  function rng(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296}}
  function hashText(s){let h=2166136261;for(const ch of String(s||''))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
  function initialsOf(name,r){
    const words=String(name||'').replace(/[^A-Za-z\s&]/g,' ').split(/\s+/).filter(Boolean);
    const main=words.filter(w=>!STOP.has(w.toLowerCase())).map(w=>w[0].toUpperCase());
    let out=main.slice(0,3).join('');
    if(out.length<2){const all=words.filter(w=>w.toLowerCase()!=='the').map(w=>w[0].toUpperCase()).join('');out=all.length>=2?all.slice(0,3):(words[0]||'CG').slice(0,2).toUpperCase()}
    if(out.length<=2&&r()<.4){const lower=String(name).toLowerCase();out+=lower.includes('country club')?'CC':lower.includes('golf')||lower.includes('club')?'GC':''}
    return out.slice(0,4);
  }

  // Build the design: which emblem, layout, colors and touches.
  function design(seed,name,terrain){
    const r=rng((seed>>>0)^hashText(name));
    const pool=POOLS[terrain]||POOLS.countryside;
    const emblem=pool[Math.floor(r()*pool.length)];
    const layouts=['badge','shield','pennant','roundel','free'];
    const layout=layouts[Math.floor(r()*layouts.length)];
    const palette=PALETTES[Math.floor(r()*PALETTES.length)];
    const mono=layout==='roundel'||r()<.35;
    const spec=E[emblem];
    const goofy=(spec.eyes||spec.cap||spec.face)&&r()<.38?(spec.cap&&r()<.5?'cap':spec.eyes?'shades':spec.face?'face':'cap'):null;
    return {emblem,layout,palette,mono,goofy,initials:initialsOf(name,r)};
  }

  function render(d){
    const px=Array.from({length:SIZE},()=>Array(SIZE).fill(null)),P=d.palette;
    const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<SIZE&&y<SIZE&&c)px[y][x]=c};
    const color=(ch,inverse)=>{
      if(ch==='.')return null;
      if(d.mono||inverse){
        if(inverse)return ch==='w'||ch==='b'?P.a:P.b;
        return ch==='k'||ch==='x'?P.k:P.a;
      }
      return P[ch]||FIXED[ch]||P.a;
    };
    const text=(str,cx,y,c,scale=1)=>{
      const w=str.length*4*scale-scale;let x=Math.round(cx-w/2);
      for(const ch of str){const g=FONT[ch];if(g)for(let i=0;i<15;i++)if(g[i]==='1')for(let a=0;a<scale;a++)for(let b=0;b<scale;b++)set(x+(i%3)*scale+a,y+Math.floor(i/3)*scale+b,c);x+=4*scale}
    };
    const emblem=(ox,oy,scale,inverse=false)=>{
      const spec=E[d.emblem],art=spec.art.map(row=>row.split(''));
      if(d.goofy==='shades'&&spec.eyes)for(const [x,y,w] of spec.eyes){for(let i=0;i<w;i++)art[y][x+i]='x';if(art[y][x-1]==='.'||art[y][x-1])art[y][x-1]='x'}
      if(d.goofy==='shades'&&spec.eyes?.length===2){const [a,b]=spec.eyes;for(let i=a[0]+a[2];i<b[0];i++)art[a[1]][i]='x'}
      if(d.goofy==='face'&&spec.face){art[4][6]='x';art[4][9]='x';art[6][6]='x';art[6][9]='x';art[7][7]='x';art[7][8]='x'}
      if(d.goofy==='cap'&&spec.cap){const [x,y,w]=spec.cap;for(let i=0;i<w;i++){art[y][x+i]='c';if(y>0&&i>0&&i<w-1)art[y-1][x+i]='c'}art[y][x+w]='c';art[y][x+w+1]='c'}
      // Outline white parts so they don't vanish against a light background.
      if(!d.mono&&!inverse){
        const light=(x,y)=>art[y]?.[x]==='w';
        for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(art[y][x]==='.'&&(light(x-1,y)||light(x+1,y)||light(x,y-1)||light(x,y+1)))art[y][x]='k';
      }
      art.forEach((row,y)=>row.forEach((ch,x)=>{const c=color(ch,inverse);if(c)for(let a=0;a<scale;a++)for(let b=0;b<scale;b++)set(ox+x*scale+a,oy+y*scale+b,c)}));
    };
    const disc=(cx,cy,r,c)=>{for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=r)set(x,y,c)};
    const ini=d.initials;
    if(d.layout==='badge'){
      disc(32,32,31,P.k);disc(32,32,30,P.a);disc(32,32,22,P.b);
      emblem(16,13,2);
      text(ini,32,55,P.b);
      for(const sx of [6,58])set(sx,32,P.c),set(sx-1,32,P.c),set(sx,31,P.c),set(sx,33,P.c);
    }else if(d.layout==='roundel'){
      disc(32,32,31,P.a);disc(32,32,27,P.b);disc(32,32,25,P.a);
      emblem(16,11,2,true);
      text(ini,32,51,P.b);
    }else if(d.layout==='shield'){
      for(let y=2;y<62;y++){const t=(y-2)/60,half=t<.55?27:27*Math.sqrt(Math.max(0,1-((t-.55)/.45)**2));for(let x=Math.round(32-half);x<Math.round(32+half);x++)set(x,y,y<14?P.a:P.b)}
      for(let y=2;y<62;y++)for(let x=0;x<SIZE;x++)if(px[y][x]&&(!px[y][x-1]||!px[y][x+1]||!px[y-1]?.[x]||!px[y+1]?.[x]))set(x,y,P.k);
      text(ini,32,5,P.b);
      for(let x=8;x<56;x++)set(x,14,P.c);
      emblem(16,18,2);
    }else if(d.layout==='pennant'){
      for(let y=2;y<62;y++)set(6,y,P.k),set(7,y,P.k);
      set(6,1,P.c);set(7,1,P.c);set(5,1,P.c);set(8,1,P.c);
      for(let y=4;y<44;y++){const len=Math.round(54*(1-Math.abs(y-24)/21));for(let x=8;x<8+len;x++)set(x,y,P.a)}
      text(ini,40,ini.length>3?22:20,P.b,ini.length>3?1:2);
      emblem(9,16,1,true);
      for(let x=4;x<12;x++)set(x,62,P.k);
    }else{
      emblem(16,2,2);
      for(let x=12;x<52;x++)set(x,36,P.c);
      text(ini,32,41,P.a,ini.length>3?2:3);
    }
    return px;
  }
  function paint(canvas,s,opts={}){
    if(!canvas||!s?.logo)return;
    const d=design(s.logo.seed,s.name,s.terrain),px=render(d);
    canvas.width=SIZE;canvas.height=SIZE;
    const c=canvas.getContext('2d');c.clearRect(0,0,SIZE,SIZE);
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(px[y][x]){c.fillStyle=px[y][x];c.fillRect(x,y,1,1)}
    canvas.dataset.logo=d.emblem+':'+d.layout;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(s.name||'Club')+' logo: '+describe(d));
  }
  function describe(d){
    const names={flag:'a flag on a green',pine:'a pine tree',palm:'a palm tree',clubs:'crossed clubs',heron:'a heron',hare:'a hare',fox:'a fox',whale:'a whale',frog:'a frog',goose:'a goose',lighthouse:'a lighthouse',peak:'a peak and sun',deer:'a deer',owl:'an owl',ball:'a ball on a tee',cactus:'a cactus'};
    const extra=d.goofy==='shades'?' in sunglasses':d.goofy==='cap'?' in a golf cap':d.goofy==='face'?' with a smile':'';
    return names[d.emblem]+extra+', '+d.layout+' layout, initials '+d.initials;
  }
  window.FairLogo=Object.freeze({paint,design,describe,newSeed:()=>Math.floor(Math.random()*2**31)});
})();
