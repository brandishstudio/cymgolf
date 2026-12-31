(window.FairBuild||={})['logo.js']='sig9004';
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
  // Hand-made crests for the signature courses (signature.js), each its own drawing on the same 64 x 64 grid.
  const CRESTS={puffin(px){
    const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(px[y]&&x>=0&&x<SIZE)px[y][x]=c};
    const each=(f,c)=>{for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(f(x+.5,y+.5))set(x,y,typeof c==='function'?c(x,y):c)};
    const oval=(cx,cy,a,b)=>(x,y)=>((x-cx)/a)**2+((y-cy)/b)**2<=1,poly=pts=>(x,y)=>{let on=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++)if((pts[i][1]>y)!==(pts[j][1]>y)&&x<(pts[j][0]-pts[i][0])*(y-pts[i][1])/(pts[j][1]-pts[i][1])+pts[i][0])on=!on;return on};
    const rim=(x,y)=>Math.hypot(x-32,y-32)<=27,and=(...f)=>(x,y)=>f.every(g=>g(x,y));
    each(oval(32,32,31,31),'#12333c');each(oval(32,32,29.6,29.6),'#f5a12c');each(oval(32,32,28,28),'#12333c');
    each(rim,(x,y)=>y<30?'#cfe6e4':y<38?'#b4d6d6':'#5b9fb0');
    for(const [y,o] of [[41,0],[46,5],[51,2]])for(let x=4;x<60;x++)if(rim(x+.5,y+.5)&&(x+o)%10<6)set(x,y-((x+o)%10===2||(x+o)%10===3?1:0),'#dff0ec');
    // Neck and shoulders, head, white face.
    each(and(rim,poly([[13,64],[15,48],[19,38],[37,38],[39,47],[44,64]])),'#1d222a');each(and(rim,oval(38,58,7,12)),'#f7f1e0');
    each(oval(27,28,13,13),'#1d222a');each(and(oval(27,28,13,13),oval(24,22,8,5)),'#343b47');
    each(oval(32,28.5,8.6,8.4),'#f7f1e0');each(and(oval(32,28.5,8.6,8.4),oval(30,34.5,9,3)),'#dcd4bd');
    // Blown-back tuft.
    for(const [a,b,c,d,h] of [[27,20,10,19,'#f0cf63'],[27,21,8,23,'#e0b440'],[26,23,9,28,'#f0cf63'],[25,25,12,33,'#e0b440']]){const n=24;for(let i=0;i<=n;i++){const t=i/n,x=a+(c-a)*t,y=b+(d-b)*t-Math.sin(t*3.1)*3;set(x,y,h);if(t<.75)set(x,y+1,h)}}
    // Beak, deep and banded, holding a golf ball instead of a fish.
    const beak=poly([[38,19.5],[44,20],[51,25],[54.5,31],[52,33.5],[45,37],[38,38]]);
    each(beak,x=>x<41?'#5d6975':x<43?'#f6d27a':x<47?'#f08a2a':x<48?'#f6d27a':'#ea6f22');each(and(beak,(x,y)=>y>31.4),x=>x<41?'#4a545f':x<43?'#dcb255':'#cf5f1a');
    for(let x=39;x<53;x++)set(x,31,'#12333c');
    each(oval(50.5,34.5,4.6,4.6),'#12333c');each(oval(50.5,34.5,3.7,3.7),'#ffffff');for(const [x,y] of [[49,33],[52,34],[50,36]])set(x,y,'#b9c4c4');
    each(oval(32.5,26.5,3.2,3.2),'#e8812c');each(oval(32.5,26.5,2.1,2.1),'#14181d');set(33,25,'#ffffff');for(let i=0;i<4;i++)set(28-i,27+i*.6,'#9aa29e');
  },
  mutt(px){
    const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(px[y]&&x>=0&&x<SIZE)px[y][x]=c};
    const each=(f,c)=>{for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(f(x+.5,y+.5))set(x,y,typeof c==='function'?c(x,y):c)};
    const oval=(cx,cy,a,b)=>(x,y)=>((x-cx)/a)**2+((y-cy)/b)**2<=1,poly=pts=>(x,y)=>{let on=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++)if((pts[i][1]>y)!==(pts[j][1]>y)&&x<(pts[j][0]-pts[i][0])*(y-pts[i][1])/(pts[j][1]-pts[i][1])+pts[i][0])on=!on;return on};
    const rim=(x,y)=>Math.hypot(x-32,y-32)<=27,and=(...f)=>(x,y)=>f.every(g=>g(x,y));
    each(oval(32,32,31,31),'#1c3b26');each(oval(32,32,29.6,29.6),'#ffe88a');each(oval(32,32,28,28),'#1c3b26');
    each(rim,'#a9d3df');each(and(rim,poly([[2,40],[17,11],[34,40]])),'#8296a8');each(and(rim,poly([[11,23],[17,11],[24,23],[20,21],[17,25],[14,21]])),'#ffffff');each(and(rim,poly([[30,40],[49,15],[64,40]])),'#8296a8');each(and(rim,poly([[43,23],[49,15],[56,24],[52,22],[49,26],[46,22]])),'#ffffff');
    each(and(rim,(x,y)=>y>37+Math.abs((x%6)-3)),'#3f7a4a');
    // Shoulders, head, one ear up and one that never got the message.
    each(and(rim,poly([[14,64],[18,50],[25,44],[39,44],[46,50],[50,64]])),'#23252b');each(and(rim,oval(32,58,6,9)),'#f3ead6');
    each(poly([[19,26],[17,9],[29,18]]),'#23252b');each(poly([[21,23],[20,14],[26,19]]),'#8a5f56');
    each(oval(32,29,14,13),'#2a2d34');each(oval(28,23,8,4),'#3d424c');
    each(poly([[39,17],[46,15],[52,22],[51,32],[46,33],[44,24]]),'#17191d');each(poly([[45,18],[49,22],[49,28],[47,24]]),'#3d424c');
    each(oval(32,37,8.5,7.5),'#f3ead6');each(poly([[30.5,17],[33.5,17],[34.5,32],[29.5,32]]),'#f3ead6');
    for(const x of [25.5,38.5]){each(oval(x,28,2.6,2.8),'#f0a43a');each(oval(x,28,1.6,1.9),'#101114')}set(25,27,'#ffffff');set(38,27,'#ffffff');
    each(oval(32,33.5,3.6,2.5),'#101114');set(31,32,'#5b606b');set(32,36,'#101114');set(31,36,'#101114');
    // The flag he brought back.
    for(let x=9;x<56;x++){set(x,40,'#fffbe6');set(x,41,'#b9ae96')}each(poly([[9,41],[9,53],[19,47]]),'#f5a12c');each(poly([[9,47],[9,53],[19,47]]),'#d9821a');
    for(let x=25;x<40;x++)set(x,x>28&&x<36?43:42,'#101114');each(oval(36.5,45.5,2.3,3),'#e58f8a');set(36,45,'#c96f6c');
  },
  // One oak leaf, and an acorn that turned out to be a golf ball.
  oakleaf(px){
    const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(px[y]&&x>=0&&x<SIZE)px[y][x]=c};
    const each=(f,c)=>{for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(f(x+.5,y+.5))set(x,y,typeof c==='function'?c(x,y):c)};
    const oval=(cx,cy,a,b)=>(x,y)=>((x-cx)/a)**2+((y-cy)/b)**2<=1;
    each(oval(32,32,31,31),'#2c4a2c');each(oval(32,32,29.4,29.4),'#f3f6ee');each(oval(32,32,27.6,27.6),'#2c4a2c');each(oval(32,32,26.6,26.6),'#dfeed6');
    // The leaf runs from the stem at the bottom left to the tip at the top right, with four round lobes a side.
    const ax=17,ay=48,bx=49,by=13,L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L;
    const lobes=[[.27,6.2,4.6],[.47,8.8,5.4],[.67,8.6,5.2],[.85,5,4.3]].flatMap(([t,o,r])=>[[t,o,r],[t+.045,-o,r]]);
    const leaf=(x,y)=>{const t=((x-ax)*ux+(y-ay)*uy)/L,s=(x-ax)*uy-(y-ay)*ux;return t>.14&&t<.98&&Math.abs(s)<4.6*Math.sin(Math.min(1,(t-.1)*2.2)*1.57)||lobes.some(([q,o,r])=>{const cx=ax+ux*L*q+uy*o,cy=ay+uy*L*q-ux*o;return Math.hypot(x-cx,y-cy)<r})||Math.hypot(x-(ax+ux*L*.96),y-(ay+uy*L*.96))<4.4};
    each((x,y)=>leaf(x-1.2,y-1.4),'#9fbf94');each(leaf,(x,y)=>(x-ax)*uy-(y-ay)*ux>0?'#3c6b3a':'#48794a');
    const vein=(t0,t1,o0,o1,c)=>{for(let i=0;i<=40;i++){const k=i/40,t=t0+(t1-t0)*k,o=o0+(o1-o0)*k;set(ax+ux*L*t+uy*o-.5,ay+uy*L*t-ux*o-.5,c)}};
    for(const t of [.2,.4,.6,.78])for(const s of [1,-1])vein(t,t+.12,0,s*(t>.7?5:8),'#8db483');
    for(let i=0;i<=80;i++){const t=-.2+i/80*1.1,x=ax+ux*L*t,y=ay+uy*L*t;set(x-.5,y-.5,t<.12?'#3c6b3a':'#f3f6ee');if(t<.55)set(x+.4,y-.5,t<.12?'#3c6b3a':'#f3f6ee')}
    // The acorn.
    each(oval(43.5,47,6.9,7.4),'#2c4a2c');each(oval(43.5,47,6,6.5),'#ffffff');for(const [x,y] of [[41,48],[44,47],[46,49],[43,51],[40,45],[47,46]])set(x,y,'#b9c4c4');
    each((x,y)=>oval(43.5,43.6,7.6,5)(x,y)&&y<45.4,'#5a3a20');each((x,y)=>oval(43.5,43.4,6.6,4.1)(x,y)&&y<44.6,(x,y)=>(x+y)%3?'#8a5f38':'#b08050');for(const [x,y] of [[43,38],[43,37],[42,36]])set(x,y,'#5a3a20');
  }};
  const crest=id=>{const px=Array.from({length:SIZE},()=>Array(SIZE).fill(null));CRESTS[id](px);return px};
  function paint(canvas,s,opts={}){
    if(!canvas||!s?.logo)return;
    const d=design(s.logo.seed,s.name,s.terrain),art=CRESTS[s.logo.art]?s.logo.art:null,px=art?crest(art):render(d);
    canvas.width=SIZE;canvas.height=SIZE;
    const c=canvas.getContext('2d');c.clearRect(0,0,SIZE,SIZE);
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(px[y][x]){c.fillStyle=px[y][x];c.fillRect(x,y,1,1)}
    canvas.dataset.logo=art||d.emblem+':'+d.layout;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(s.name||'Club')+' logo: '+(art?{puffin:'a puffin with a golf ball in its beak',mutt:'a black dog with a flagstick in his mouth',oakleaf:'an oak leaf beside an acorn with a golf ball for a nut'}[art]:describe(d)));
  }
  function describe(d){
    const names={flag:'a flag on a green',pine:'a pine tree',palm:'a palm tree',clubs:'crossed clubs',heron:'a heron',hare:'a hare',fox:'a fox',whale:'a whale',frog:'a frog',goose:'a goose',lighthouse:'a lighthouse',peak:'a peak and sun',deer:'a deer',owl:'an owl',ball:'a ball on a tee',cactus:'a cactus'};
    const extra=d.goofy==='shades'?' in sunglasses':d.goofy==='cap'?' in a golf cap':d.goofy==='face'?' with a smile':'';
    return names[d.emblem]+extra+', '+d.layout+' layout, initials '+d.initials;
  }
  window.FairLogo=Object.freeze({paint,design,describe,newSeed:()=>Math.floor(Math.random()*2**31)});
})();
