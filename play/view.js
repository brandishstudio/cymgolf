(window.FairBuild||={})['view.js']='sig200';
(() => {
  'use strict';
  const HOUSE_RISE=1.25,QUOTE_MIN=4000,QUOTE_MAX=8000,QUOTE_GAP=60000;
  const A=window.FairWorld,G=window.FairGame,M=window.FairMotion;
  const hw=11,hh=5.5,ox=300,oy=37;
  // Orbit around the normal home view. Integer bases keep quarter turns exact.
  const pivotX=((313-ox)/hw+(184-oy)/hh)/2,pivotY=((184-oy)/hh-(313-ox)/hw)/2;
  const bases=[[1,0],[0,1],[-1,0],[0,-1]];
  let turn=Number.isInteger(G.s.cameraTurn)?(G.s.cameraTurn%4+4)%4:0;
  let [cos,sin]=bases[turn];
  function proj(x,y){
    const dx=x-pivotX,dy=y-pivotY,u=cos*dx-sin*dy,v=sin*dx+cos*dy;
    return {x:313+(u-v)*hw,y:184+(u+v)*hh};
  }
  function inv(x,y){
    const u=((x-313)/hw+(y-184)/hh)/2,v=((y-184)/hh-(x-313)/hw)/2;
    return {x:pivotX+cos*u+sin*v,y:pivotY-sin*u+cos*v};
  }
  const depth=(x,y)=>(cos+sin)*x+(cos-sin)*y;
  function ground(x,y){const p=proj(x,y);p.y-=A.elevation(G.s,x,y);return p}
  function groundPoint(x,y,height){
    const p=inv(x,y);let dz=0;
    for(let n=0;n<8;n++){
      const next=height(p.x+(cos+sin)*dz/11,p.y+(cos-sin)*dz/11);
      if(Math.abs(next-dz)<.015){dz=next;break}dz=next;
    }
    return {x:p.x+(cos+sin)*dz/11,y:p.y+(cos-sin)*dz/11};
  }
  const palette={
    fescue:['#aa9c51','#c2af64','#dacc85','#e3d298'],
    // Under the heather: dark stems and shade, with the odd bit of green. The flowers are drawn over it.
    heather:['#5b5a48','#6b5666','#7f6079','#56693f'],
    rough:['#71a94f','#7eb656','#83b95a','#8abd5c','#91c466','#6ca04a'],
    fairway:['#a6cc62','#a9cf65','#b6d774','#bbdc77','#a2c85f','#95c35a'],
    fringe:['#8cbc5b','#93c25d','#97c762','#a0c766'],
    green:['#c2e27c','#cce687','#b7d971','#d1e88a'],
    tee:['#9aca69','#a3cf6e','#b0d57b','#b7da7f'],
    bunker:['#eed494','#e8ca87','#f3dca4','#dfbd77','#f8e4ae'],
    water:['#64b4aa','#6fbcaf','#59a9a5','#81c5b4','#499a99','#97d5bf'],
    path:['#d9cb9e','#d2c397','#decca3','#c0b289','#e5d5ad']
  };
  const colors={};
  const rgb=hex=>colors[hex]||(colors[hex]=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
  function polygon(ctx,pts,color){
    ctx.fillStyle=color;
    const low=Math.floor(Math.min(...pts.map(v=>v[1]))),high=Math.ceil(Math.max(...pts.map(v=>v[1])));
    for(let y=low;y<high;y++){
      const hit=[];
      for(let i=0;i<pts.length;i++){
        const a=pts[i],b=pts[(i+1)%pts.length];
        if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))hit.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      hit.sort((a,b)=>a-b);
      for(let i=0;i+1<hit.length;i+=2){const l=Math.round(hit[i]),r=Math.round(hit[i+1]);ctx.fillRect(l,y,Math.max(1,r-l),1)}
    }
  }
  function line(ctx,x0,y0,x1,y1,col,size=1){
    x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
    const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
    let er=dx+dy;ctx.fillStyle=col;
    for(let n=0;n<500;n++){ctx.fillRect(x0,y0,size,size);if(x0===x1&&y0===y1)break;const e=2*er;if(e>=dy){er+=dy;x0+=sx}if(e<=dx){er+=dx;y0+=sy}}
  }
  function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
  const codes=['outside','rough','fairway','fringe','green','tee','bunker','water','path','fescue','heather'];
  const idx=Object.fromEntries(codes.map((n,i)=>[n,i]));
  // The ground is painted in chunks of 144 x 96 course pixels, at one pixel each (R 1) or, when the view is close, two (R 2).
  const chunkW=144,chunkH=96,padding=3,FINE_KEEP=150;
  const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],bayer=(x,y)=>(BAYER[(y&3)*4+(x&3)]+.5)/16-.5;
  function projectedBounds(b){
    const points=[proj(b.minX,b.minY),proj(b.minX,b.maxY),proj(b.maxX,b.minY),proj(b.maxX,b.maxY)];
    return {left:Math.floor(Math.min(...points.map(p=>p.x))),right:Math.ceil(Math.max(...points.map(p=>p.x))),
      top:Math.floor(Math.min(...points.map(p=>p.y))),bottom:Math.ceil(Math.max(...points.map(p=>p.y)))};

  }
  // The same for a signature course, counting how far its hills stand up and leaving out land that isn't there.
  function landBounds(b){
    const p=projectedBounds(b);if(!A.own())return p;
    let left=1e9,right=-1e9,top=1e9,bottom=-1e9;
    for(let j=b.minY;j<b.maxY;j++)for(let i=b.minX;i<b.maxX;i++)if(A.valid(i,j))for(const [x,y] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){const q=proj(x,y),z=A.elevation(G.s,x,y);left=Math.min(left,q.x);right=Math.max(right,q.x);top=Math.min(top,q.y-Math.max(0,z));bottom=Math.max(bottom,q.y)}
    return {left:Math.floor(left),right:Math.ceil(right),top:Math.floor(top),bottom:Math.ceil(bottom)};
  }
  function surveyOutline(parcel,contains){
    // Every edge between land and not land, so a property that bends around a gap is drawn right.
    const {minX,maxX,minY,maxY}=parcel,on=(x,y)=>x>=minX&&x<maxX&&y>=minY&&y<maxY&&!!contains(x,y,parcel),next=new Map(),add=(a,b,x,y)=>{const k=a+','+b;if(!next.has(k))next.set(k,[]);next.get(k).push([x,y])};
    for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
      if(!on(x,y))continue;
      if(!on(x,y-1))add(x,y,x+1,y);if(!on(x+1,y))add(x+1,y,x+1,y+1);if(!on(x,y+1))add(x+1,y+1,x,y+1);if(!on(x-1,y))add(x,y+1,x,y);
    }
    const outline=new Path2D();
    while(next.size){
      const start=next.keys().next().value;let key=start,[x,y]=start.split(',').map(Number);outline.moveTo(x,y);
      do{const out=next.get(key);[x,y]=out.pop();if(!out.length)next.delete(key);outline.lineTo(x,y);key=x+','+y}while(key!==start&&next.has(key));
      outline.closePath();
    }
    return outline;
  }
  function cliffs(c,b){
    for(let j=b.minY;j<b.maxY;j++)for(let i=b.minX;i<b.maxX;i++){
      if(!A.valid(i,j)||A.oceanAt(i+.5,j+.5))continue;
      const dx=cos+sin,dy=cos-sin,frontX=i+(dx>0?1:0),frontY=j+(dy>0?1:0);
      const lift=!!A.own(),edge=(x,y)=>{const p=proj(x,y);p.z=lift?A.elevation(G.s,x,y):0;p.y-=p.z;return p},lower=edge(frontX,frontY);
      for(const axis of [0,1]){
        if(axis===0?A.valid(i,j+dy):A.valid(i+dx,j))continue;
        const top=axis===0?edge(frontX-dx,frontY):edge(frontX,frontY-dy);
        const side=top.x<lower.x?0:1;
        const a=top.x<lower.x?top:lower,b=a===top?lower:top;
        const face=side===0?['#6a6946','#a08051','#ba9461','#c6a06c','#786443']:['#65744c','#b19565','#ccae76','#d6b982','#8b7f56'];
        const depth=12+Math.round(A.hash(i,j,2)*3),x0=Math.round(a.x),x1=Math.round(b.x);
        for(let x=x0;x<x1;x++){
          const y=Math.round(a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x)),r=A.hash(x,i+j,12),d=depth+(r>.82?1:0)+Math.round(Math.max(0,a.z,b.z));
          c.fillStyle=face[4];c.fillRect(x,y,1,d);
          c.fillStyle=face[1];c.fillRect(x,y+2,1,d-5);
          c.fillStyle=face[2];c.fillRect(x,y+4,1,Math.max(1,d-9));
          c.fillStyle=face[3];if(r>.7)c.fillRect(x,y+5+Math.floor(r*4),1,2);
          // Where a hill meets the property line the bank is tall, so it gets layers, roots and stones.
          if(d>40)for(let k=1;k*17<d-20;k++){
            const wob=Math.round(Math.sin(x*.07+k*2.1)*2.2+Math.sin(x*.023+k)*2.6),q=y+d-k*17+wob,n=A.hash(x>>1,k,14);if(q<y+10)continue;
            if(A.hash(x>>4,k,15)>.22){c.fillStyle=face[1];c.fillRect(x,q,1,n>.5?3:2);c.fillStyle=face[3];c.fillRect(x,q-1,1,1)}
            if(n>.955){c.fillStyle='#8f8a7c';c.fillRect(x,q+7,2,2);c.fillStyle='#b9b3a2';c.fillRect(x,q+6,2,1)}
          }
          if(d>40){c.fillStyle=face[0];const root=A.hash(x>>1,3,16);if(root>.8)c.fillRect(x,y,1,6+Math.floor(root*9))}
          c.fillStyle=face[0];c.fillRect(x,y,1,2+Math.floor(r*3));
          c.fillStyle=r>.58?'#71994f':'#85ad57';c.fillRect(x,y,1,1+(r>.86?2:0));
        }
      }
    }
  }
  // The isometric world keeps the same origin across expansions. Chunks are
  // generated at working resolution when the camera needs them.
  // Vines on the clubhouse after weeks of neglect.
  function vines(c,p){
    const X=Math.round(p.x),Y=Math.round(p.y);
    for(const [x0,y0,len,seed] of VINES)for(let n=0;n<len;n++){
      const v=A.hash(x0+50,n,seed),x=X+x0+Math.round(Math.sin(n*.9+seed)*1.4),y=Y+y0+n;
      c.fillStyle=v>.66?'#7fa84e':v>.3?'#5d8a3f':'#456c33';c.fillRect(x-(v>.5?1:0),y,v>.75?3:2,1);
      if(v>.9){c.fillStyle='#e9e3f2';c.fillRect(x+1,y,1,1)}
    }
  }
  const VINES=[[-30,-34,20,3],[-24,-33,13,5],[-17,-31,22,8],[-9,-27,12,11],[6,-24,15,13],[14,-28,20,17],[23,-32,12,19],[31,-36,20,23]];
  // The mountains behind a signature course (signature.js), painted once in course pixels: broad rounded shoulders with
  // cloud sitting on the tops, dark forest on the lower slopes and the town along the foot. They stand off the west side.
  const TALL=new Set(['ponderosa','pine','birch','oak','home']);
  let hills=null,peaks=null;
  function mountainRange(){
    if(hills)return hills;
    const W=900,H=250,out=canvas(W,H),c=out.getContext('2d'),sm=(x,s)=>{const i=Math.floor(x),t=x-i,k=t*t*(3-2*t);return A.hash(i,3,s)*(1-k)+A.hash(i+1,3,s)*k};
    const px=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),w,h)};
    const dome=(x,at,w,h)=>h*Math.exp(-Math.pow(Math.abs(x-at)/w,2.3));
    const top=(x,tops,seed)=>H-58-Math.max(...tops.map(t=>dome(x,...t)))-tops.reduce((n,t)=>n+dome(x,...t),0)*.14-(sm(x/38,seed)-.5)*9-(sm(x/11,seed+1)-.5)*3;
    const layers=[[[[250,150,128],[470,170,104],[690,150,84]],'#7391a0','#66848f','#86a2ad',41,0],[[[130,130,92],[355,160,118],[600,170,92],[790,120,52]],'#547680','#48686f','#668a8d',42,.5]];
    for(const [tops,mid,dark,light,seed,forest] of layers)for(let x=0;x<W;x++){
      const t=Math.round(top(x,tops,seed)),s=top(x+7,tops,seed)-top(x-7,tops,seed);
      for(let q=t;q<H;q++){
        const n=A.hash(x>>1,q>>1,seed),fold=sm((x*1.1+q*.55)/21,seed+2)-.5,v=(s<-1?.3:s>1?-.3:0)+fold*1.3+(n-.5)*.35;
        let f=v>.33?light:v<-.33?dark:mid;
        // The tree line wanders, and the forest thins out at its top edge.
        const line=H-104+(sm(x/24,seed+4)-.5)*26;
        if(forest&&q>line+n*7)f=v+n*.3>.3?'#3c6a57':v<-.2?'#264a40':'#305a4b';
        c.fillStyle=f;c.fillRect(x,q,1,1);
      }
    }
    // Cloud lying along the summits.
    for(let n=0;n<46;n++){const x=60+A.hash(n,1,88)*720,y=62+A.hash(n,2,88)*24+Math.abs(x-400)*.07,w=46+A.hash(n,3,88)*90,h=5+A.hash(n,4,88)*8;for(let q=0;q<h;q++){const k=Math.sin((q+.7)/(h+.6)*Math.PI),l=Math.round(w*(.55+.45*k));c.globalAlpha=.34+.2*k;px(x-l/2,y+q,l,1,q<h*.45?'#eef5f2':'#d3e2e2')}}
    c.globalAlpha=1;
    // The town: small white houses with slate roofs, a few terraces and a spire.
    for(let n=0;n<120;n++){
      const x=90+A.hash(n,5,88)*700,y=H-56+A.hash(n,6,88)*20+(sm(x/40,90)-.5)*8,w=3+Math.floor(A.hash(n,7,88)*5),wall=['#f4f1e6','#e9e4d3','#f7f5ee','#dccdb4'][n%4];
      px(x,y,w,3,wall);px(x,y-2,w,2,['#5b6872','#6d7780','#7d5f52'][n%3]);if(w>4)px(x+2,y+1,1,1,'#51626b');if(n%5===0)px(x-3,y-1,3,4,'#3a6350');
    }
    px(402,H-58,3,12,'#cfc8b8');for(let q=0;q<9;q++)px(403-(q>5?1:0),H-67+q,q>5?3:1,1,'#5b6872');
    // Haze at the foot and the two ends, so the range has no hard edge.
    c.globalCompositeOperation='destination-out';let g=c.createLinearGradient(0,H-44,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,H-44,W,44);
    for(const [a,b] of [[0,130],[W,W-190]]){g=c.createLinearGradient(a,0,b,0);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(Math.min(a,b),0,190,H)}
    return hills=out;
  }
  // The peaks behind Black Mutt Ranch: three snowy volcanoes, a jagged one on its own and miles of dark forest under them.
  function snowPeaks(){
    if(peaks)return peaks;
    const W=1000,H=290,out=canvas(W,H),c=out.getContext('2d'),sm=(x,s)=>{const i=Math.floor(x),t=x-i,k=t*t*(3-2*t);return A.hash(i,3,s)*(1-k)+A.hash(i+1,3,s)*k};
    // [x, half width at the foot, height, ruggedness]
    const cones=[[250,190,168,.7],[395,170,180,.8],[520,150,150,.7],[742,120,150,1.8]];
    const rise=(x,[at,w,h,r])=>{const u=Math.abs(x-at)/w;const lop=x<at?1.62:1.28;return u>=1?-99:Math.min(h*.95+(sm(x/4,at+4)-.5)*7,h*Math.pow(1-u,lop))+(sm(x/26,at+5)-.5)*46*u*(1-u)*r*1.6+(sm(x/9,at)-.5)*9*r*(1-u)+(r>1&&u<.24?(sm(x/5,at+1)-.4)*26:0)};
    for(let x=0;x<W;x++){
      const low=52+(sm(x/70,61)-.5)*34+(sm(x/17,62)-.5)*8;
      for(const k of cones){
        const z=rise(x,k);if(z<20)continue;const s=rise(x-5,k)-rise(x+5,k),base=H-46;
        for(let q=Math.round(base-z);q<H;q++){
          const up=base-q,n=A.hash(x>>1,q>>1,k[0]),fold=sm((x*1.2+q*.8)/13,k[0]+2)-.5,sun=(s>0?-.3:.3)+fold*1.1+(n-.5)*.3,snow=up>k[2]*.42+(sm(x/8,k[0]+3)-.5)*46+fold*34;
          c.fillStyle=snow?sun>.1?'#ffffff':sun>-.35?'#e3ecf2':'#bccfdc':sun>.25?'#93a3b2':sun>-.25?'#7a8b9c':'#657688';c.fillRect(x,q,1,1);
        }
      }
      for(let q=Math.round(H-46-low);q<H;q++){const n=A.hash(x>>1,q>>1,71),d=(q-(H-46-low))/60+n*.5+(sm(x/14,72)-.5)*.5;c.fillStyle=d<.25?'#5b8478':d<.6?'#457061':d<.95?'#37604f':'#2b5142';c.fillRect(x,q,1,1)}
      // Treetops along the near ridge.
      const near=24+(sm(x/40,63)-.5)*20+Math.abs((x%7)-3)*-1.6+A.hash(Math.floor(x/7),4,64)*7;for(let q=Math.round(H-46-near);q<H;q++){c.fillStyle=A.hash(x>>1,q>>2,73)>.5?'#23483a':'#1d3e33';c.fillRect(x,q,1,1)}
    }
    c.globalCompositeOperation='destination-out';let g=c.createLinearGradient(0,H-40,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,H-40,W,40);
    for(const [a,b] of [[0,120],[W,W-150]]){g=c.createLinearGradient(a,0,b,0);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(Math.min(a,b),0,150,H)}
    return peaks=out;
  }
  function drawMountains(c){
    const b=A.bounds,q=proj(b.minX-3,b.minY+b.height*.62),mid=proj((b.minX+b.maxX)/2,(b.minY+b.maxY)/2);
    if(q.y>mid.y+40)return;
    const m=A.own().peaks?snowPeaks():mountainRange();c.drawImage(m,Math.round(q.x-m.width*.45),Math.round(q.y-m.height+46));
  }
  class TerrainLayer {
    constructor(){this.R=1;this.reset()}
    reset(){
      this.fine=null;
      this.area=A.bounds;const p=projectedBounds(this.area),tall=landBounds(this.area);p.top=Math.min(p.top,tall.top);
      this.meadow=new Uint8Array(this.area.width*this.area.height);
      for(let j=this.area.minY;j<this.area.maxY;j++)for(let i=this.area.minX;i<this.area.maxX;i++){
        if(A.openMeadow(i,j))this.meadow[this.index(i,j)]=idx.rough;
      }
      this.left=p.left-3;this.top=p.top-5;
      this.surface=canvas(p.right-this.left+6,p.bottom-this.top+25);
      this.ctx=this.surface.getContext('2d');
      this.ctx.save();this.ctx.translate(-this.left,-this.top);cliffs(this.ctx,this.area);this.ctx.restore();
      this.samples=new Map();this.ready=new Set();this.grid=null;this.needsLookup=true;
    }
    invalidate(region){
      if(!region||this.area!==A.bounds){this.reset();return}
      this.needsLookup=true;this.grid=null;if(this.fine)this.fine.edits++;
      // Raised ground is drawn above its flat position, so look that much further up (and down for hollows).
      const p=projectedBounds(region),up=10+Math.max(0,this.tall||0),down=5-Math.min(0,this.deep||0);
      for(let cy=Math.floor((p.top-up)/chunkH);cy<=Math.floor((p.bottom+down)/chunkH);cy++){
        for(let cx=Math.floor((p.left-5)/chunkW);cx<=Math.floor((p.right+5)/chunkW);cx++){
          const key=cx+','+cy;this.ready.delete(key);this.samples.delete(key);
          if(this.fine?.ready.delete(key))this.fine.stale=true;this.fine?.samples.delete(key);
        }
      }
    }
    index(i,j){return (j-this.area.minY)*this.area.width+i-this.area.minX}
    prepare(){
      if(!this.needsLookup)return;
      const state=G.s,b=this.area;
      this.paint=new Uint8Array(b.width*b.height);this.bridges=new Uint8Array(b.width*b.height);this.special=new Map();
      for(const key of Object.keys(state.bridges||{})){
        const [i,j]=key.split(',').map(Number);if(A.valid(i,j))this.bridges[this.index(i,j)]=1;
      }
      this.near=new Uint8Array(b.width*b.height);
      for(const [key,type] of Object.entries(state.tiles)){
        const [i,j]=key.split(',').map(Number);if(!A.valid(i,j))continue;
        this.paint[this.index(i,j)]=idx[type]||0;
        // Cells next to smoothed paint may need a rounded inside corner.
        // Paths can also cross the corner of a diagonal neighbor.
        if(type==='path'||type==='bunker')for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)if(A.valid(i+di,j+dj))this.near[this.index(i+di,j+dj)]=1;
        if(A.SMOOTH.has(type))for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]])if(A.valid(i+di,j+dj))this.near[this.index(i+di,j+dj)]=1;
      }
      this.tall=this.deep=0;this.raised=new Set();this.heights=new Float32Array((b.width+2)*(b.height+2));
      for(const [key,z] of Object.entries(state.elevation)){
        const [x,y]=key.split(',').map(Number);
        if(x<b.minX-1||y<b.minY-1||x>b.maxX||y>b.maxY)continue;
        const p=proj(x,y);if(z>this.tall)this.tall=z;if(z<this.deep)this.deep=z;
        this.heights[(y-b.minY+1)*(b.width+2)+x-b.minX+1]=z;
        for(let j=Math.floor((p.y-28-Math.max(0,z))/chunkH);j<=Math.floor((p.y+28-Math.min(0,z))/chunkH);j++)
          for(let i=Math.floor((p.x-26)/chunkW);i<=Math.floor((p.x+26)/chunkW);i++)this.raised.add(i+','+j);
      }
      for(const h of state.holes.filter((h,i)=>i>=3||h.rerouted)){
        for(const pt of [h.tee,h.pin]){
          for(let j=Math.floor(pt.y)-2;j<=Math.floor(pt.y)+2;j++)for(let i=Math.floor(pt.x)-2;i<=Math.floor(pt.x)+2;i++){
            if(!A.valid(i,j))continue;
            const n=this.index(i,j),list=this.special.get(n)||[];
            if(!list.includes(h))list.push(h);this.special.set(n,list);
          }
        }
      }
      this.wear=G.away?.field()||null;
      this.needsLookup=false;
    }
    height(x,y){
      const b=this.area;
      const i=Math.floor(x),j=Math.floor(y);
      if(i<b.minX||j<b.minY||i>=b.maxX||j>=b.maxY){
        // A signature course carries on level past its edge, and cliffs() follows the same line.
        return A.own()?this.height(Math.max(b.minX,Math.min(b.maxX-.001,x)),Math.max(b.minY,Math.min(b.maxY-.001,y))):0;
      }
      const u=x-i,v=y-j,w=b.width+2,k=(j-b.minY+1)*w+i-b.minX+1,z=this.heights;
      return (1-v)*((1-u)*z[k]+u*z[k+1])+v*((1-u)*z[k+w]+u*z[k+w+1]);
    }
    sample(left,top,key){
      if(this.samples.has(key))return this.samples.get(key);
      const R=this.R,stride=chunkW*R+padding*2,rows=chunkH*R+padding*2;
      const base=new Uint8Array(stride*rows),cells=new Uint16Array(base.length);
      const glare=A.own()?16:127,slopes=new Int8Array(base.length),raised=this.raised.has(key),height=(x,y)=>this.height(x,y);
      const samplePoint=raised?(x,y)=>groundPoint(x/R,y/R,height):(x,y)=>inv(x/R,y/R);
      for(let y=0;y<rows;y++)for(let x=0;x<stride;x++){
        const p=samplePoint(left+x-padding+.5,top+y-padding+.5),i=Math.floor(p.x),j=Math.floor(p.y);
        if(!A.valid(i,j))continue;
        const k=y*stride+x,n=this.index(i,j);
        if(raised)slopes[k]=Math.min(glare,Math.round((height(p.x+.5,p.y+.4)-height(p.x-.5,p.y-.4))*10));
        base[k]=this.meadow[n]||idx[A.baseMaterial(p.x,p.y,G.s.holes)];cells[k]=n;
      }
      const sample={base,cells,slopes,samplePoint};this.samples.set(key,sample);return sample;
    }
    // The same for the finer ground, worked out only where it matters: corners of 4 x 4 blocks first, then every pixel
    // of the blocks whose corners disagree. Most of a course is the middle of something, so this skips most of the work.
    *sampleFine(left,top,key){
      const R=this.R,stride=chunkW*R+padding*2,rows=chunkH*R+padding*2,B=4,gw=Math.ceil((stride-1)/B)+1,gh=Math.ceil((rows-1)/B)+1;
      const mat=new Uint8Array(stride*rows),cells=new Uint16Array(mat.length),slopes=new Int8Array(mat.length);
      const glare=A.own()?16:127,raised=this.raised.has(key),height=(x,y)=>this.height(x,y);
      const samplePoint=raised?(x,y)=>groundPoint(x/R,y/R,height):(x,y)=>inv(x/R,y/R);
      let n=0,slope=0;
      const look=(x,y)=>{
        const p=samplePoint(left+x-padding+.5,top+y-padding+.5),i=Math.floor(p.x),j=Math.floor(p.y);n=slope=0;
        if(!A.valid(i,j))return 0;
        n=this.index(i,j);if(raised)slope=Math.max(-127,Math.min(glare,Math.round((height(p.x+.5,p.y+.4)-height(p.x-.5,p.y-.4))*10)));
        const holes=this.special.get(n);if(holes)for(const h of holes){const v=A.pinSurface(p.x,p.y,h);if(v)return idx[v]}
        const smoothed=this.paint[n]||this.near[n];
        if(this.paint[n]&&!smoothed)return this.paint[n];
        return smoothed&&idx[A.smoothedMaterial(G.s,p.x,p.y)]||this.paint[n]||this.meadow[n]||idx[A.baseMaterial(p.x,p.y,G.s.holes)];
      };
      const gm=new Uint8Array(gw*gh),gc=new Uint16Array(gw*gh),gs=new Int8Array(gw*gh);
      for(let y=0;y<gh;y++){for(let x=0;x<gw;x++){const g=y*gw+x;gm[g]=look(x*B,y*B);gc[g]=n;gs[g]=slope}if(y%4===3)yield}
      for(let by=0;by<gh-1;by++){
        for(let bx=0;bx<gw-1;bx++){
          const g=by*gw+bx,m=gm[g],same=m===gm[g+1]&&m===gm[g+gw]&&m===gm[g+gw+1],y1=Math.min(rows,by*B+B),x1=Math.min(stride,bx*B+B);
          for(let y=by*B;y<y1;y++)for(let x=bx*B;x<x1;x++){
            const k=y*stride+x;
            if(same){
              const fx=(x-bx*B)/B,fy=(y-by*B)/B;mat[k]=m;cells[k]=gc[g+(fx>=.5?1:0)+(fy>=.5?gw:0)];
              if(raised)slopes[k]=Math.round((gs[g]*(1-fx)+gs[g+1]*fx)*(1-fy)+(gs[g+gw]*(1-fx)+gs[g+gw+1]*fx)*fy);
            }else{mat[k]=look(x,y);cells[k]=n;slopes[k]=slope}
          }
        }
        yield;
      }
      return {mat,cells,slopes,samplePoint};
    }
    paintChunk(cx,cy){for(const _ of this.paintSteps(cx,cy));}
    // Painting stops at each yield, so the finer ground can be spread over several frames.
    *paintSteps(cx,cy){
      const key=cx+','+cy,R=this.R,hi=R>1,W=chunkW*R,H=chunkH*R,stride=W+padding*2,left=cx*W,top=cy*H;
      const at=(x,y)=>inv(x/R,y/R),spot=(x,y)=>{const p=proj(x,y);p.x*=R;p.y*=R;return p},dither=hi?bayer:()=>0;
      const {base,cells,slopes,samplePoint,mat=base.slice()}=hi?yield* this.sampleFine(left,top,key):this.sample(left,top,key);
      if(!hi)for(let k=0;k<mat.length;k++){
        if(!base[k])continue;
        const n=cells[k];mat[k]=this.paint[n]||base[k];
        if(this.paint[n]||this.near[n]){
          const p=samplePoint(left+k%stride-padding+.5,top+Math.floor(k/stride)-padding+.5);
          mat[k]=idx[A.smoothedMaterial(G.s,p.x,p.y)]||base[k];
        }
        const holes=this.special.get(n);if(!holes)continue;
        const p=samplePoint(left+k%stride-padding+.5,top+Math.floor(k/stride)-padding+.5);
        for(const h of holes){const v=A.pinSurface(p.x,p.y,h);if(v){mat[k]=idx[v];break}}
      }
      const patch=canvas(W,H),c=patch.getContext('2d'),data=c.createImageData(W,H),pixels=data.data;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        if(hi&&!x&&!(y&7))yield;
        const k=(y+padding)*stride+x+padding,code=mat[k];if(!code)continue;
        const i=left+x,j=top+y,name=codes[code],p=at(i+.5,j+.5),pal=palette[name];
        const r=A.hash(i,j,17),cluster=A.hash(i>>(1+R),j>>R,9);
        const u=mat[k-stride],d=mat[k+stride],l=mat[k-1],rr=mat[k+1];
        const edge=u!==code||d!==code||l!==code||rr!==code;
        let color=pal[0];
        if(name==='rough'){
          const field=Math.sin(p.x*.75+p.y*.41)*.6+Math.sin(p.y*.87-p.x*.43)*.57+Math.sin((i*.051+j*.109)/R)*.23+dither(i,j)*.5;
          color=pal[field>.74?3:field>.02?2:field>-.64?1:0];
          if(r>.958)color=pal[4];if(r<.025&&cluster>.56)color=pal[5];
        }else if(name==='water'){
          const band=Math.sin((i*.048+j*.094)/R)+.55*Math.sin((i*.105-j*.18)/R)+dither(i,j)*.55;
          color=pal[band<-.55?2:band>.7?1:0];
          if((A.hash(i>>(2+R),j,14)>.952&&r>.07)||(r>.985&&cluster>.6))color=pal[3];
          if(u!==code)color='#648e6e';else if(mat[k-stride*2]!==code)color='#83b89b';
          else if(d!==code||l!==code||rr!==code)color='#a4d6b4';
          else if(mat[k+stride*2]!==code&&r>.35)color='#91ccad';
        }else if(name==='bunker'){
          color=r>.955?pal[4]:r<.045?pal[1]:pal[0];
          // Close up, sand shows the lines of a rake.
          if(hi&&r<=.955){const rake=Math.sin((p.x*2.1-p.y*1.3)*3.1+Math.sin(p.y*2))*.5,d=dither(i,j);color=d<rake*.5-.3?pal[1]:d>rake*.5+.38?pal[2]:pal[0]}
          if(u!==code)color='#989651';else if(mat[k-2*stride]!==code)color='#b7a168';
          else if(d!==code)color=pal[4];
        }else if(name==='path'){
          color=r<.075?pal[1]:r>.96?pal[4]:pal[0];
          if(edge&&r<.79)color='#adb07b';
          if(this.bridges[cells[k]]){
            color=(Math.floor((p.x+p.y)*7)&1)?'#bd945e':'#d1ae77';
            if(edge)color='#66523d';
            else if(u!==code||d!==code||mat[k-stride*2]!==code||mat[k+stride*2]!==code)color='#eed4a0';
          }
        }else if(name==='green'){
          const mow=(Math.floor((p.x+p.y*.37)*1.75+dither(i,j)*.2)&1);
          color=pal[mow?1:0];if(r>.975)color=mow?pal[3]:pal[1];if(edge)color='#9fca66';
        }else if(name==='fringe'){
          color=pal[(Math.floor(p.x*.84-p.y*.65)&1)?0:1];if(r>.95)color=pal[2];
        }else if(name==='fescue'){
          // Uncut fescue: a darker, wind-combed base. Tall blades are drawn over it below.
          const field=Math.sin(p.x*1.3+p.y*.35)*.55+Math.sin(p.y*1.1-p.x*.5)*.45+(cluster-.5)*.9;
          color=pal[field>.6?2:field>-.1?1:0];
          if(r>.96)color=pal[3];else if(r<.05)color='#8f8447';
        }else if(name==='heather'){
          const field=Math.sin(p.x*1.1+p.y*.6)*.5+Math.sin(p.y*1.3-p.x*.7)*.5+(cluster-.5);
          color=pal[field>.35?2:field>-.3?1:0];if(r>.9)color=pal[3];
        }else{
          const mow=(Math.floor(p.x*.73+p.y*.64+dither(i,j)*.16)&1);
          color=pal[mow?2:0];if(r>.966)color=pal[mow?3:1];
        }
        // Neglect (away.js): stripes go first, then weeds and rough creep in, then algae.
        const w=this.wear?this.wear[cells[k]]:0;
        if(w>.01){
          const creep=.5+.21*Math.sin(p.x*1.55+p.y*.62)+.19*Math.sin(p.y*1.75-p.x*.71)+.10*Math.sin((p.x+p.y)*3.7)+(cluster-.5)*.34;
          if(name==='fairway'||name==='green'||name==='tee'||name==='fringe'){
            const grab=name==='green'?w*1.05-.08:w*1.25-.02;
            if(creep<grab)color=palette.rough[r>.8?3:creep<grab-.3?0:creep<grab-.12?1:2];
            else if(w>.06)color=r>.93?pal[1]:pal[0];
            if(edge&&w>.3&&r>.4)color=palette.rough[1];
          }else if(name==='bunker'){
            if(creep<w*.72-.04)color=r>.6?'#8fae58':r>.25?'#759a4c':'#5f8443';else if(r<w*.05)color='#8a9a55';
          }else if(name==='water'){
            if(creep<w*.95-.16)color=r>.82?'#b4cc72':r>.35?'#8fb15c':'#789e52';
          }else if(name==='path'){
            if(A.hash(i>>1,j,61)<w*.16)color=r>.5?'#8aa65a':'#75934c';
          }
          if((name==='rough'||name==='fairway'||name==='green'||name==='tee')&&A.hash(i,j,77)<.004+w*.016)color=A.hash(i,j,78)>.3?'#f4d548':'#f6f4e4';
        }
        if(!d||!l||!rr){if(!d||r>.35)color=name==='rough'?'#82a259':color}
        const col=rgb(color),m=(y*W+x)*4;
        pixels[m]=col[0]+slopes[k];pixels[m+1]=col[1]+slopes[k];pixels[m+2]=col[2]+slopes[k];pixels[m+3]=255;
      }
      c.putImageData(data,0,0);
      const corners=[at(left-2,top-2),at(left+W+2,top-2),at(left-2,top+H+2),at(left+W+2,top+H+2)];
      const minX=Math.max(this.area.minX,Math.floor(Math.min(...corners.map(p=>p.x)))),maxX=Math.min(this.area.maxX,Math.ceil(Math.max(...corners.map(p=>p.x))));
      const minY=Math.max(this.area.minY,Math.floor(Math.min(...corners.map(p=>p.y)))),maxY=Math.min(this.area.maxY,Math.ceil(Math.max(...corners.map(p=>p.y))));
      for(let j=minY;j<maxY;j++)for(let i=minX;i<maxX;i++)for(let n=0;n<(hi?8:3);n++){
        if(A.hash(i,j,n+18)<.43)continue;
        const x=i+A.hash(i,j,n+58),y=j+A.hash(i,j,n+65),p=spot(x,y);
        const px=Math.floor(p.x)-left,py=Math.floor(p.y)-top;
        if(px < -1||py < -1||px>W||py>H||mat[(py+padding)*stride+px+padding]!==idx.rough)continue;
        const v=A.hash(i,j,n+8);
        c.fillStyle=v>.65?'#759e55':'#709f4f';c.fillRect(px,py,2,1);
        c.fillStyle=v>.65?'#a5c470':'#94bd66';c.fillRect(px+1,py-1,1,1);
        if(v>.90){c.fillStyle='#e2dc95';c.fillRect(px-1,py-1,1,1)}
      }
      // Tall fescue: blades and seed heads stand up out of the tile. Tiles just below this
      // chunk are included so blades crossing the chunk edge are drawn whole.
      const BLADE=['#857a3b','#a7964d','#c6b467','#e9dda0'];
      const reach=top+H+12*R+this.tall*R,from=top-3+this.deep*R,fc=[at(left-3,from),at(left+W+3,from),at(left-3,reach),at(left+W+3,reach)];
      const fx0=Math.max(this.area.minX,Math.floor(Math.min(...fc.map(p=>p.x)))),fx1=Math.min(this.area.maxX,Math.ceil(Math.max(...fc.map(p=>p.x))));
      const fy0=Math.max(this.area.minY,Math.floor(Math.min(...fc.map(p=>p.y)))),fy1=Math.min(this.area.maxY,Math.ceil(Math.max(...fc.map(p=>p.y))));
      for(let j=fy0;j<fy1;j++)for(let i=fx0;i<fx1;i++){
        if(hi&&i===fx0&&!(j&3))yield;
        for(let n=0;n<(hi?20:7);n++){
          const x=i+.08+.84*A.hash(i,j,n+120),y=j+.08+.84*A.hash(i,j,n+140);
          const q=spot(x,y),bx=Math.floor(q.x)-left,by=Math.floor(q.y-this.height(x,y)*R)-top;
          if(bx<-2||bx>W+1||by<0||by>H+(hi?21:9)||(hi&&by<H+padding&&bx<W+padding?mat[(by+padding)*stride+bx+padding]!==idx.fescue:A.material(G.s,x,y)!=='fescue'))continue;
          const v=A.hash(i,j,n+160),h=hi?8+Math.floor(v*9):4+Math.floor(v*4),lean=hi?(v>.8?2:v>.55?1:v<.12?-2:v<.34?-1:0):v>.62?1:v<.24?-1:0;
          c.fillStyle=BLADE[0];c.fillRect(bx,by-1,1,2);
          c.fillStyle=BLADE[1];c.fillRect(bx,by-Math.ceil(h/2),1,Math.ceil(h/2)-1);
          c.fillStyle=BLADE[2];c.fillRect(bx+(h>5?lean:0),by-h+1,1,h-Math.ceil(h/2));
          c.fillStyle=BLADE[3];c.fillRect(bx+lean,by-h,1,1);
          if(v>.8){c.fillStyle=BLADE[3];c.fillRect(bx+lean,by-h-1,1,1);c.fillStyle=BLADE[2];c.fillRect(bx+lean-1,by-h+1,1,1)}
          if(n<2){c.fillStyle=BLADE[1];c.fillRect(bx-1,by-2,1,2);c.fillStyle=BLADE[2];c.fillRect(bx-1-(lean<0?1:0),by-3,1,1)}
        }
      }
      // Heather: upright flower spikes on dark stems, packed close and drawn back to front, so each row stands in
      // front of the one behind. It grows in mounds, some deep purple and some faded pink, with grass poking through.
      const SPIKE=[['#724a7d','#9a68a2','#ba85bd','#dcaedb'],['#7e557d','#ae7daa','#cd9cc6','#eac6e1'],['#7f5b70','#ab8197','#c9a1b4','#e4c6cf']];
      const heatherAt=(px,py)=>{
        if(px>=-padding&&px<W+padding&&py<H+padding)return mat[(py+padding)*stride+px+padding]===idx.heather;
        // Rows just below this chunk, whose tops reach up into it.
        const q=samplePoint(left+px+.5,top+py+.5);return A.valid(Math.floor(q.x),Math.floor(q.y))&&A.material(G.s,q.x,q.y)==='heather';
      };
      const spikeY0=Math.floor(top/2),spikeX0=Math.floor((left-3)/3);
      for(let gy=spikeY0;gy*2<top+H+(hi?24:11);gy++)for(let gx=spikeX0;gx*3<left+W+3;gx++){
        if(hi&&gx===spikeX0&&!(gy&7))yield;
        const v=A.hash(gx,gy,301);if(v<(hi?.3:.1))continue;
        const bx=gx*3+(gy&1)+Math.floor(A.hash(gx,gy,302)*2)-left,by=gy*2-top;
        if(!heatherAt(bx,by))continue;
        const q=at(bx+left,by+top),mound=Math.sin(q.x*1.25+q.y*.5)*.5+Math.sin(q.y*1.45-q.x*.6+1)*.5,tone=Math.sin(q.x*.42-q.y*.31+2)+A.hash(gx,gy,303)*.5-.25,low=mound<-.3;
        const t=A.hash(gx,gy,304);
        if(t>.978){
          // A blade of grass that found some light.
          c.fillStyle='#5f8a3c';c.fillRect(bx,by-4,1,5);c.fillStyle='#a3c763';c.fillRect(bx+(t>.989?1:-1),by-8,1,4);continue;
        }
        const h=Math.round((4+mound*2+v*2.2)*(hi?1.7:1)),lean=v>.8?1:v<.28?-1:0,pal=SPIKE[tone>.75?2:tone>-.1?1:0],bloom=Math.max(2,h-2);
        c.fillStyle=t<.35?'#4c5c36':'#46414a';c.fillRect(bx,by-1,1,2);
        c.fillStyle=pal[0];c.fillRect(bx,by-2,2,1);
        c.fillStyle=hi&&t<.16?'#46414a':pal[(low||hi&&t>.8)&&t<(hi?.95:.6)?0:1];c.fillRect(bx,by-bloom,2,bloom-2);
        c.fillStyle=pal[low?1:2];c.fillRect(bx+(h>5?lean:0),by-h,1,Math.max(1,bloom-2));
        if(t>(low?.8:mound>.35?.2:.45)){c.fillStyle=pal[3];c.fillRect(bx+lean,by-h-(t>.7?1:0),1,t>.55?2:1)}
      }
      // Uncut grass on a neglected course, taller the longer it's been.
      if(this.wear)for(let j=fy0;j<fy1;j++)for(let i=fx0;i<fx1;i++){
        const w=this.wear[this.index(i,j)]||0;if(w<.16)continue;
        for(let n=0;n<Math.ceil(w*(hi?22:8));n++){
          const x=i+.06+.88*A.hash(i,j,n+220),y=j+.06+.88*A.hash(i,j,n+240);
          const q=spot(x,y),bx=Math.floor(q.x)-left,by=Math.floor(q.y-this.height(x,y)*R)-top;
          if(bx<-2||bx>W+1||by<0||by>H+(hi?21:9))continue;
          const mt=A.material(G.s,x,y);
          if(mt!=='fairway'&&mt!=='rough'&&mt!=='tee'&&mt!=='fringe'&&!(mt==='green'&&w>.4)&&!(mt==='bunker'&&w>.55&&n<2))continue;
          const v=A.hash(i,j,n+260),h=Math.max(2,Math.round((mt==='green'?.6:1)*(1.5+w*5.5*(.55+v*.45))*R)),lean=v>.6?1:v<.25?-1:0;
          c.fillStyle='#55803f';c.fillRect(bx,by-Math.ceil(h/2),1,Math.ceil(h/2)+1);
          c.fillStyle=v>.5?'#86ad55':'#779f4b';c.fillRect(bx+(h>3?lean:0),by-h+1,1,Math.max(1,h-Math.ceil(h/2)));
          c.fillStyle=w>.6&&v>.72?'#d9d08a':'#a9c96e';c.fillRect(bx+lean,by-h,1,1);
          if(v>.93){c.fillStyle='#f4d548';c.fillRect(bx+lean,by-h-1,1,1)}
        }
      }
      // Pot bunkers: a deep, shadowed floor and a stacked sod wall around the far rim.
      if(G.s.pots)for(const pk in G.s.pots){
        const [pi,pj]=pk.split(',').map(Number);
        if(pi<fx0-1||pi>fx1||pj<fy0-1||pj>fy1)continue;
        const q=proj(pi+.5,pj+.5),cx=Math.round(q.x),cy=Math.round(q.y);
        if(cx*R-left<-14*R||cx*R-left>W+14*R||cy*R-top<-10*R||cy*R-top>H+10*R)continue;
        c.save();c.translate(-left,-top);c.scale(R,R);
        for(let yy=-3;yy<=3;yy++)for(let xx=-7;xx<=7;xx++){const d=(xx*xx)/49+(yy*yy)/9;if(d>1)continue;
          c.fillStyle=d>.62?'#d2b06c':yy<0?'#b99654':'#c7a361';c.fillRect(cx+xx,cy+yy+1,1,1)}
        for(let xx=-8;xx<=8;xx++){const yTop=Math.round(-Math.sqrt(Math.max(0,1-(xx*xx)/64))*4);
          if(yTop>-1)continue;
          c.fillStyle='#55693a';c.fillRect(cx+xx,cy+yTop-1,1,1);
          c.fillStyle='#6d5433';c.fillRect(cx+xx,cy+yTop,1,1);
          c.fillStyle=(xx&1)?'#4a5c31':'#5e4a2e';c.fillRect(cx+xx,cy+yTop+1,1,1);}
        c.restore();
      }
      if(this.patches){this.patches.delete(key);this.patches.set(key,patch)}else this.ctx.drawImage(patch,left-this.left*R,top-this.top*R);
      this.ready.add(key);
    }
    // A piece of the course as pixels, painted from the current state without touching the live chunks.
    picture(x0,y0,w,h,R=1){
      const out=canvas(w*R,h*R),pc=out.getContext('2d',{willReadFrequently:true}),side=Object.create(this);
      side.samples=new Map();side.ready=new Set();side.needsLookup=true;side.R=R;side.fine=null;pc.translate((this.left-x0)*R,(this.top-y0)*R);side.ctx=pc;side.prepare();
      for(let cy=Math.floor(y0/chunkH);cy<=Math.floor((y0+h)/chunkH);cy++)for(let cx=Math.floor(x0/chunkW);cx<=Math.floor((x0+w)/chunkW);cx++)side.paintChunk(cx,cy);
      return pc.getImageData(0,0,w*R,h*R);
    }
    makeGrid(){
      const out=canvas(this.surface.width,this.surface.height),c=out.getContext('2d'),b=this.area;
      c.translate(-this.left,-this.top);c.strokeStyle='rgba(47,76,45,.30)';c.lineWidth=.65;c.beginPath();
      for(let j=b.minY;j<b.maxY;j++)for(let i=b.minX;i<b.maxX;i++){
        if(!A.valid(i,j))continue;
        const p=ground(i,j),a=ground(i,j+1),d=ground(i+1,j);c.moveTo(a.x,a.y);c.lineTo(p.x,p.y);c.lineTo(d.x,d.y);
      }
      c.stroke();this.grid=out;
    }
    // The finer ground: painted chunks are kept (the newest FINE_KEEP) and the ones in view are pasted into one canvas,
    // so there are no seams between them. New chunks are painted a few milliseconds a frame, with the plain ground under
    // them until they're ready.
    drawFine(c,minX,maxX,minY,maxY,now,cam){
      const f=this.fine ||= Object.assign(Object.create(this),{R:2,samples:new Map(),ready:new Set(),patches:new Map(),win:null,span:'',stale:true,edits:0,job:null});
      const cols=maxX-minX+1,rows=maxY-minY+1,span=[minX,minY,cols,rows].join(),start=performance.now(),first=!f.win;
      const midX=(minX+maxX)/2,midY=(minY+maxY)/2,todo=[];
      for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)if(!f.ready.has(cx+','+cy))todo.push([cx,cy]);
      todo.sort((a,b)=>Math.hypot(a[0]-midX,a[1]-midY)-Math.hypot(b[0]-midX,b[1]-midY));
      for(const [cx,cy] of todo){
        // An edited chunk still has its old picture, so repaint those at once or they'd lag behind the brush.
        const key=cx+','+cy;
        if(now||f.patches.has(key)){if(f.job?.key===key)f.job=null;f.paintChunk(cx,cy);f.stale=true;continue}
        if(!this.ready.has(key))this.paintChunk(cx,cy);
      }
      // The rest are painted a few milliseconds a frame, nearest the middle first, over the plain ground already there.
      // Faster while the view holds still, lighter while it's being dragged.
      const spot=cam.tx+','+cam.ty+','+cam.scale,still=f.spot===spot;f.spot=spot;
      const until=Math.max(start+(still?16:7),performance.now()+4);
      while(performance.now()<until){
        if(f.job&&(f.job.revision!==f.edits||f.ready.has(f.job.key)))f.job=null;
        if(!f.job){const next=todo.find(([cx,cy])=>!f.ready.has(cx+','+cy));if(!next)break;f.job={key:next.join(),revision:f.edits,steps:f.paintSteps(...next)}}
        if(f.job.steps.next().done){f.job=null;f.stale=true}
      }
      if(f.stale||f.span!==span){
        const W=cols*chunkW*2,H=rows*chunkH*2;
        if(!f.win||f.win.width<W||f.win.height<H)f.win=canvas(Math.max(W,f.win?.width||0),Math.max(H,f.win?.height||0));
        const p=f.win.getContext('2d');p.clearRect(0,0,f.win.width,f.win.height);
        for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){const key=cx+','+cy,pic=f.patches.get(key);if(!pic||!f.ready.has(key))continue;p.drawImage(pic,(cx-minX)*chunkW*2,(cy-minY)*chunkH*2);f.patches.delete(key);f.patches.set(key,pic)}
        for(const k of f.patches.keys()){if(f.patches.size<=FINE_KEEP)break;f.patches.delete(k);f.ready.delete(k)}
        f.span=span;f.stale=false;
      }
      c.drawImage(this.surface,this.left,this.top);
      c.drawImage(f.win,0,0,cols*chunkW*2,rows*chunkH*2,minX*chunkW,minY*chunkH,cols*chunkW,rows*chunkH);
    }
    draw(c,cam,w,h,grid,close=false,now=false){
      this.prepare();
      const minX=Math.floor(Math.max(this.left,-cam.tx/cam.scale)/chunkW),maxX=Math.floor(Math.min(this.left+this.surface.width,(w-cam.tx)/cam.scale)/chunkW);
      const minY=Math.floor(Math.max(this.top,-cam.ty/cam.scale)/chunkH),maxY=Math.floor(Math.min(this.top+this.surface.height,(h-cam.ty)/cam.scale)/chunkH);
      for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)if(!close&&!this.ready.has(cx+','+cy))this.paintChunk(cx,cy);
      if(close)this.drawFine(c,minX,maxX,minY,maxY,now,cam);else c.drawImage(this.surface,this.left,this.top);
      if(grid){if(!this.grid)this.makeGrid();c.drawImage(this.grid,this.left,this.top)}
    }
  }
  const digits={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111']};
  function numberTag(c,x,y,num,active){
    const n=String(num).padStart(2,'0'),px=Math.round(x),py=Math.round(y);
    c.fillStyle='#324c37';c.fillRect(px+1,py,11,9);c.fillRect(px,py+1,13,7);
    c.fillStyle=active?'#fde39b':'#fcf3cd';c.fillRect(px+1,py+1,11,6);c.fillRect(px+2,py+7,9,1);
    c.fillStyle='#324b34';for(let k=0;k<2;k++){digits[n[k]].forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')c.fillRect(px+3+k*4+i,py+2+j,1,1)}))}
  }
  function diamond(c,x,y,col,fill=false){
    const i=Math.floor(x),j=Math.floor(y),v=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>{const p=ground(a,b);return [p.x,p.y]});
    if(fill)polygon(c,v,col);else for(let i=0;i<4;i++)line(c,...v[i],...v[(i+1)%4],col);
  }
  function paintCoverageTile(c,p,fill,stroke){
      const corners=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>ground(Math.floor(p.x)+i,Math.floor(p.y)+j));
      c.beginPath();corners.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();
      c.fillStyle=fill;c.fill();
      c.lineWidth=.55;c.strokeStyle=stroke;c.stroke();
  }
  function drawCoverage(c,hover,kind){
    const origin={x:Math.floor(hover.x)+.5,y:Math.floor(hover.y)+.5};
    const water=A.material(G.s,origin.x,origin.y)==='water';
    if(kind==='erase'||A.tools[kind]?.tab!=='scenery'||A.protectedArea(G.s,origin.x,origin.y)||
       (water&&kind!=='waterfall'&&kind!=='duckling'))return;
    const survey=G.feedback.survey,existing=survey.existingCoverage(kind);
    for(const p of survey.coverageTiles(origin,kind)){
      if(!existing.has(A.key(p.x,p.y)))paintCoverageTile(c,p,'rgba(255,205,82,.59)','#895e23');
    }
  }
  function cloud(c,x,y,s,shade){
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);
    const blocks=[[0,9,69,3],[5,6,57,6],[12,3,21,8],[17,0,11,7],[27,5,19,7],[39,3,12,8],[48,6,10,5],[-7,12,38,2],[9,14,47,1],[61,11,12,2]];
    c.fillStyle=shade?'#cfdfc8':'#dce9cf';for(const b of blocks)c.fillRect(...b);
    c.fillStyle=shade?'#e0ead3':'#edf0d9';c.fillRect(17,0,11,2);c.fillRect(12,3,15,2);c.fillRect(40,3,10,2);c.fillRect(-10,10,20,2);c.restore();
  }
  // Golfer comments: a borderless pixel cloud in the game's pixel font, with a soft pixel shadow.
  function pxRound(c,x,y,w,h,r){c.fillRect(x+r,y,w-2*r,h);c.fillRect(x,y+r,w,h-2*r);for(let i=0;i<r;i++){const d=Math.round(r-Math.sqrt(r*r-(r-i-.5)**2));c.fillRect(x+d,y+i,w-2*d,1);c.fillRect(x+d,y+h-1-i,w-2*d,1)}}
  let quoteFont=false;
  function drawGolferQuote(c,anchor,golfer,text,viewWidth,viewHeight){
    if(!quoteFont&&document.fonts){quoteFont=true;document.fonts.load('14px Fairway').catch(()=>{})}
    c.save();
    const pad=10,lh=16,r=6,maxLineWidth=Math.min(140,viewWidth-36);
    c.font='400 14px Fairway, "DM Sans", sans-serif';
    const lines=[''];
    for(const word of String(text).split(/\s+/)){
      const i=lines.length-1;
      const next=lines[i]?lines[i]+' '+word:word;
      if(lines[i]&&c.measureText(next).width>maxLineWidth)lines.push(word);
      else lines[i]=next;
    }
    const width=Math.ceil(Math.min(maxLineWidth,Math.max(...lines.map(v=>c.measureText(v).width))))+pad*2;
    const height=lines.length*lh+pad*2-4;
    const x=Math.round(A.clamp(anchor.x-width/2,4,viewWidth-width-4));
    const below=anchor.y-height-14<5&&anchor.y+height+14<viewHeight-5;
    const y=Math.round(A.clamp(below?anchor.y+14:anchor.y-height-14,4,viewHeight-height-6));
    const tx=Math.round(A.clamp(anchor.x,x+r+6,x+width-r-6));
    const tail=(dx,dy,ox,oy)=>{const s=below?-1:1,e=below?y:y+height;c.fillRect(tx-4+ox,below?e-3+oy:e+oy,8,3);c.fillRect(tx-2+ox,below?e-6+oy:e+3+oy,5,3);c.fillRect(tx+ox,below?e-8+oy:e+6+oy,2,2)};
    c.fillStyle='#1f342633';pxRound(c,x+2,y+3,width,height,r);tail(0,0,2,3);
    c.fillStyle='#ffffff';pxRound(c,x,y,width,height,r);tail(0,0,0,0);
    c.fillStyle='#283e30';
    lines.forEach((v,i)=>c.fillText(v,x+pad,y+pad+11+i*lh,width-pad*2));
    c.restore();
    return {x,y,width,height};
  }
  // Small reaction gestures drawn over a golfer: a hand on the cap, a pointing arm, a quick look.
  function guestGesture(c,p,item,time){
    const x=Math.round(p.x),y=Math.round(p.y),blink=Math.floor(time/260)%2;
    if(item.gesture==='cap'){c.fillStyle='#e9c79a';c.fillRect(x-3,y-14,2,2);c.fillRect(x-3,y-12,1,3);c.fillStyle='#d9ecef';c.fillRect(x+4+blink,y-13,3,1);c.fillRect(x+5-blink,y-11,3,1)}
    else if(item.gesture==='point'){c.fillStyle='#e9c79a';const d=Math.cos(item.anim.heading)>=0?1:-1;c.fillRect(d>0?x+2:x-6,y-10,5,1);c.fillRect(d>0?x+6:x-6,y-11,1,1)}
    else if(item.gesture==='wary'){c.fillStyle='#4a3a2a';c.fillRect(x-2,y-15,2,1);c.fillRect(x+1,y-15,2,1);c.fillStyle='#fff3cc';c.fillRect(x-2,y-19,5,2);c.fillStyle='#a05a3a';c.fillRect(x-1,y-19,1,2);c.fillRect(x+1,y-19,1,2)}
    else if(item.gesture==='watch'){c.fillStyle='#fff3cc';c.fillRect(x-1,y-19,3,5);c.fillRect(x-1,y-13,3,2);c.fillStyle='#ae653c';c.fillRect(x,y-18,1,3);c.fillRect(x,y-13,1,1)}
  }
  function guestAccessory(c,p,item){
    if(!item.regular&&!item.prop)return;
    const x=Math.round(p.x),y=Math.round(p.y);
    if(item.regular==='walter'){
      c.fillStyle='#d79874';c.fillRect(x-1,y-13,3,2);
      c.fillStyle='#fbe0a2';c.fillRect(x-2,y-12,5,1);
    }
    if(item.prop==='phone'||item.prop==='card'){
      c.fillStyle=item.prop==='phone'?'#e0f2dd':'#fae5a6';c.fillRect(x+3,y-8,3,4);
      c.fillStyle='#46675d';c.fillRect(x+4,y-7,1,2);
      if(item.prop==='card'){c.fillStyle='#a7b77f';c.fillRect(x-4,y-4,3,2)}
    }
    if(item.prop==='read'){
      c.fillStyle='#705742';c.fillRect(x+4,y-7,3,7);
      c.fillStyle='#faf0cf';c.fillRect(x+6,y-7,3,3);
      c.fillStyle='#d6a65a';c.fillRect(x-5,y,3,2);
      c.fillStyle='#f4daa5';c.fillRect(x+4,y-6,1,2);c.fillRect(x+6,y-6,1,2);
      c.fillStyle='#634d3d';c.fillRect(x+7,y-7,1,2);c.fillRect(x-4,y,1,1);
    }
  }
  function drawPracticeGreen(c,green){
    function outline(radius,color){
      const points=Array.from({length:32},(_,i)=>{
        const angle=i*Math.PI/16;
        const p=ground(green.x+Math.cos(angle)*radius,green.y+Math.sin(angle)*radius);
        return [p.x,p.y];
      });
      polygon(c,points,color);
    }
    outline(A.PRACTICE_GREEN_RADIUS,'#7ea456');
    outline(1.27,'#badb78');
    outline(1.10,'#c7e280');
    const pins=A.practicePins(green).map(pin=>ground(pin.x,pin.y)).sort((a,b)=>a.y-b.y);
    for(const [i,pin] of pins.entries()){
      const x=Math.round(pin.x),y=Math.round(pin.y);
      c.fillStyle='#456746';c.fillRect(x-1,y,3,2);
      line(c,x,y,x,y-5,'#fff0b9');
      c.fillStyle=i%2?'#a75137':'#b98b47';c.fillRect(x+1,y-5,3,2);
    }
  }
  // Divots on a grid twice as fine as the course: D rim, S soil, L dry soil, G torn grass, W its lit edge.
  const DIVOTS=[
    [['..........','.DDDD.....','DSSSL..GW.','.SLSS.GG..','..........','..........'],['..........','..DDD.....','.DSSSL.W..','..LSS.GGW.','..........','..........'],['..........','.DDDDD....','.SSLSS..W.','..SSL..GG.','..........','..........']],
    [['.DD.......','DSSD......','.SLSS.W...','..SSL.GG..','.......G..','..........'],['.DD.......','.SSDD.....','..SLSS....','...SL..GW.','.......G..','..........'],['..D.......','.DSSD.....','..SSLS.GW.','....SS..G.','..........','..........']],
    [['..........','.......GW.','...DD..G..','.DSSLS....','.SLSS.....','..........'],['.......W..','......GG..','..DDS.....','.DSLS.....','.SSS......','..........'],['..........','.....D.GW.','..DSSL..G.','.DSLSS....','..SS......','..........']]];
  const divotSheets=new Map(),DIVOT_TONES={D:'#7f9544',S:'#978953',L:'#aea367',G:'#6e9440',W:'#cfe392'};
  function divotArt(lean,back,n){
    const key=lean+'|'+back+'|'+n;if(divotSheets.has(key))return divotSheets.get(key);
    const e=document.createElement('canvas');e.width=10;e.height=6;const x=e.getContext('2d');
    // Playing toward the left of the screen, the same scrape is turned end for end.
    DIVOTS[lean][n].forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch==='.')return;x.fillStyle=DIVOT_TONES[ch];x.fillRect(back?9-i:i,back?5-j:j,1,1)}));
    divotSheets.set(key,e);return e;
  }
  function drawDock(c){
    const a=proj(10.1,13.0),b=proj(12.4,13.0),d=proj(10.1,13.55),e=proj(12.4,13.55);
    for(const p of [b,e,d]) {c.fillStyle='#827553';c.fillRect(p.x|0,p.y|0,2,4)}
    polygon(c,[[a.x,a.y],[b.x,b.y],[e.x,e.y],[d.x,d.y]],'#b59a69');
    for(let t=0;t<2.28;t+=.28){
      const p=proj(10.1+t,13),q=proj(10.1+t,13.55);line(c,p.x,p.y,q.x,q.y,'#d4b985');
    }
  }
  // The marker over the player's own golfer.
  const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function youMark(c,x,y){
    for(const [col,g] of [['#3b1c02',1],['#ffb13d',0]]){c.fillStyle=col;[[3,2],[2,2],[1,1],[0,1]].reduce((t,[half,tall])=>{c.fillRect(x-half-g,y+t-g,half*2+1+g*2,tall+g*2);return t+tall},0)}
    c.fillStyle='#ffe2ad';c.fillRect(x-3,y,7,1);
  }
  function bubble(c,p,icon){
    const x=Math.round(p.x+3),y=Math.round(p.y-28);
    c.fillStyle='#45614c';c.fillRect(x+2,y,11,10);c.fillRect(x,y+2,15,6);c.fillRect(x+3,y+9,3,3);
    c.fillStyle='#ffffff';c.fillRect(x+2,y+1,11,7);c.fillRect(x+1,y+2,13,5);c.fillRect(x+3,y+8,3,2);
    if(icon==='heart'){c.fillStyle='#bc7758';c.fillRect(x+4,y+3,3,3);c.fillRect(x+8,y+3,3,3);c.fillRect(x+6,y+5,4,2);c.fillRect(x+7,y+7,2,1)}
    else if(icon==='water'){c.fillStyle='#649f98';c.fillRect(x+7,y+2,2,3);c.fillRect(x+5,y+4,5,3);c.fillRect(x+6,y+7,3,1)}
    else if(icon==='coin'){c.fillStyle='#c69740';c.fillRect(x+5,y+2,5,6);c.fillStyle='#e9c264';c.fillRect(x+6,y+3,3,4)}
    else if(icon==='sand'){c.fillStyle='#a38e57';c.fillRect(x+3,y+5,8,2);c.fillRect(x+5,y+4,5,2)}
    else{c.fillStyle='#527458';c.fillRect(x+5,y+2,1,6);c.fillStyle='#d68153';c.fillRect(x+6,y+2,5,2);c.fillRect(x+6,y+4,3,1)}
    return {x:x+7,y:y+5};
  }
  class CourseView {
    constructor(el,opts){
      this.el=el;this.ctx=el.getContext('2d');this.opts=opts;this.zoom=.88;this.pan={x:0,y:0};this.hover=null;this.flight=null;this.lastRevision=-1;this.worldTime=0;this.previousPaint=0;this.guestHits=[];this.bubbleHit=null;this.width=0;this.height=0;this.t=0;this.frame=0;
      this.kit={ground,inv,projectedBounds,depth,turn:()=>turn,unground:(x,y)=>groundPoint(x,y,(a,b)=>this.terrain.height(a,b))};this.site=null;this.works=[];
      this.terrain=new TerrainLayer();this.overview=false;this.planCache=null;this.approach=null;
      G.onMapChange(region=>{this.terrain.invalidate(region);this.planCache=null});
      this.resize();this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(el);
    }
    resize(){
      const r=this.el.getBoundingClientRect();if(!r.width||!r.height)return;
      const oldScale=this.width&&this.height?this.camera().scale:0;
      this.width=Math.round(r.width);this.height=Math.round(r.height);
      if(oldScale){
        this.zoom=Math.max(this.zoom,this.minimumZoom());
        const ratio=this.camera().scale/oldScale;this.pan.x*=ratio;this.pan.y*=ratio;
      }
      const d=Math.min(window.devicePixelRatio||1,2);
      this.el.width=Math.round(this.width*d);this.el.height=Math.round(this.height*d);this.dpr=d;this.draw(performance.now());
    }
    baseScale(){
      const w=this.width,h=this.height;
      return w<530?Math.min((w-10)/552,(h-46)/305):Math.min((w-15)/546,(h-37)/313);
    }
    camera(){
      const scale=this.baseScale()*this.zoom;
      return {scale,tx:this.width*.5-313*scale+this.pan.x,ty:(this.height+10)*.5-184*scale+this.pan.y};
    }
    point(clientX,clientY){
      const r=this.el.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top;
      if(this.overview)return this.planPoint(x,y);
      const c=this.camera();return groundPoint((x-c.tx)/c.scale,(y-c.ty)/c.scale,(a,b)=>A.elevation(G.s,a,b));
    }
    // Golfer comments: one on screen at a time, shown for a few real seconds, then at least a
    // minute of real time before anyone else speaks. Thought icons above heads aren't affected.
    paceQuote(pick,said,spots,quiet){
      const now=performance.now(),q=this.quote;
      if(q){
        const spot=spots[q.id],still=said[q.id]===q.text,age=now-q.start;
        if(spot&&!quiet&&age<QUOTE_MAX&&(still||age<QUOTE_MIN))return {g:spot.g,p:spot.p,text:q.text};
        this.quote=null;this.quoteNext=now+QUOTE_GAP;
      }
      if(!pick||quiet||now<(this.quoteNext||0))return null;
      this.quote={id:pick.g.id,text:pick.text,start:now};G.chatter.seen?.(pick.g);
      return pick;
    }
    // Screen box of the clubhouse as drawn: its footprint plus the walls and roof that rise above it.
    houseBox(){
      if(this.overview)return null;
      const pts=[[5.3,4.25],[9.55,4.25],[5.3,7.15],[9.55,7.15]].map(([x,y])=>this.forScreen({x,y}));
      const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      return {x0,x1,y0:y0-(y1-y0)*HOUSE_RISE,y1};
    }
    forScreen(p){
      if(this.overview)return this.planScreen(p);
      const c=this.camera(),v=ground(p.x,p.y);return {x:v.x*c.scale+c.tx,y:v.y*c.scale+c.ty};
    }
    planFrame(){
      const b=A.bounds,w=this.width,h=this.height;
      // The grounds-crew layout floats panels over the map, so keep the plan clear of them.
      const ins=this.opts.planInsets?.()||{};
      const gutter=Math.max(w<490?11:23,ins.left||0,ins.right||0),head=Math.max(w<490?41:49,ins.top||0),foot=Math.max(w<490?31:40,ins.bottom||0);
      const scale=Math.max(.5,Math.min((w-2*gutter)/b.width,(h-head-foot)/b.height));
      return {scale,left:(w-b.width*scale)*.5,top:head+(h-head-foot-b.height*scale)*.5};
    }
    planPoint(x,y){
      const f=this.planFrame(),b=A.bounds;
      return {x:b.minX+(x-f.left)/f.scale,y:b.minY+(y-f.top)/f.scale};
    }
    planScreen(p){
      const f=this.planFrame(),b=A.bounds;
      return {x:f.left+(p.x-b.minX)*f.scale,y:f.top+(p.y-b.minY)*f.scale};
    }
    makePlan(){
      const b=A.bounds,tile=6,out=canvas(b.width*tile,b.height*tile),c=out.getContext('2d');
      const data=c.createImageData(out.width,out.height),bytes=data.data;
      const planColors={heather:"#ac8da8",fescue:"#c4b373",fairway:'#a3bd72',fringe:'#abc287',green:'#82ac65',tee:'#719658',bunker:'#e8cd93',water:'#86b8af',path:'#dfd2ae'};
      this.terrain.prepare();
      for(let j=b.minY;j<b.maxY;j++)for(let i=b.minX;i<b.maxX;i++){
        if(!A.valid(i,j))continue;
        const ix=i-b.minX,iy=j-b.minY,n=this.terrain.index(i,j);
        const paint=codes[this.terrain.paint[n]],extra=this.terrain.special.get(n);
        for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
          const gx=i+(x+.5)/tile,gy=j+(y+.5)/tile;
          let type=paint==='path'||paint==='bunker'?A.smoothedMaterial(G.s,gx,gy):this.terrain.paint[n]?paint:this.terrain.meadow[n]?'rough':A.baseMaterial(gx,gy,G.s.holes);
          if(extra)for(const h of extra){const v=A.pinSurface(gx,gy,h);if(v){type=v;break}}
          const meadow=Math.sin(gx*.24+gy*.08)+Math.cos(gy*.32-gx*.13)+.47*Math.sin(gx*.42+gy*.33);
          const color=A.oceanAt(gx,gy)?'#589aab':planColors[type]||(meadow>1.2?'#b5c898':meadow>.52?'#c0cfa2':meadow<-.7?'#d3dbb1':'#cbd5a9');
          const col=rgb(color),k=((iy*tile+y)*out.width+ix*tile+x)*4;
          const shade=Math.min(A.own()?22:255,this.terrain.height(gx,gy)*2);bytes[k]=col[0]+shade;bytes[k+1]=col[1]+shade;bytes[k+2]=col[2]+shade;bytes[k+3]=255;
        }
      }
      c.putImageData(data,0,0);
      c.strokeStyle='rgba(86,111,75,.12)';c.lineWidth=1;c.beginPath();
      for(let i=0;i<=b.width;i+=5){c.moveTo(i*tile+.5,0);c.lineTo(i*tile+.5,out.height)}
      for(let j=0;j<=b.height;j+=5){c.moveTo(0,j*tile+.5);c.lineTo(out.width,j*tile+.5)}
      c.save();c.globalCompositeOperation='source-atop';c.stroke();c.restore();
      for(const p of this.objects){
        const x=Math.round((p.x-b.minX)*tile),y=Math.round((p.y-b.minY)*tile);
        if(['oak','pine','ponderosa','birch','bush','hawthorn','cypress','palm','cactus','creosote','gorse','marram'].includes(p.kind)){
          c.fillStyle={pine:'#739567',cypress:'#5f8a66',palm:'#6f9a58',gorse:'#b9a843',marram:'#c2b77c',creosote:'#9aa063',cactus:'#6f9d5e'}[p.kind]||'#88a475';c.fillRect(x-1,y-1,3,3);
          c.fillStyle='#9fb384';c.fillRect(x-2,y-1,2,2);
        }else if(p.kind==='home'){c.fillStyle='#7d6552';c.fillRect(x-3,y-2,6,4);c.fillStyle='#a58467';c.fillRect(x-3,y-2,6,2)
        }else if(p.kind==='worksite'){c.fillStyle='#8a6040';const a=A.amenities[p.makes],n=a?Math.round(a.width*tile/2):2,m=a?Math.round(a.height*tile/2):2;c.fillRect(x-n,y-m,n*2,m*2);c.fillStyle='#f5a12c';c.fillRect(x-1,y-1,3,3)
        }else if(p.kind==='kiosk'||p.kind==='restroom'){c.fillStyle=p.kind==='restroom'?'#377770':'#ae8660';c.fillRect(x-2,y-2,4,4)}
      }
      this.planOutline=surveyOutline(b,A.valid);
      this.priorOutline=A.own()?null:G.s.landSize===36?surveyOutline(A.estates[27],A.valid):G.s.landSize===27?surveyOutline(A.estates[18],A.valid):G.s.landSize===18?surveyOutline(A.estates[13],A.valid):G.s.landSize===13?surveyOutline(A.estates[9],A.valid):surveyOutline(A.starter,A.originalLand);
      this.planLand=this.newLand();
      this.planCache=out;
    }
    // The parcel the club bought last, marked on the plan until a hole is built on it.
    // Worked out from the holes, so it's still marked after a reload and nothing is saved.
    newLand(){
      if(A.own())return null;
      const s=G.s,had={13:9,18:13,27:18,36:27}[s.landSize];if(!had||s.holes.length>had)return null;
      const old=A.estates[had],b=A.bounds,isNew=(x,y)=>A.valid(x,y)&&!A.valid(x,y,old);
      if(s.holes.some(h=>[h.tee,h.pin,...(h.points||[]).map(([x,y])=>({x,y}))].some(p=>isNew(p.x,p.y))))return null;
      const area=new Path2D(),near=new Path2D();
      for(let y=b.minY;y<b.maxY;y++)for(let x=b.minX;x<b.maxX;x++){
        if(!isNew(x,y))continue;
        let end=x;while(end<b.maxX&&isNew(end,y))end++;
        area.rect(x,y,end-x,1);near.rect(x-.6,y-.6,end-x+1.2,2.2);x=end-1;
      }
      // One tag in the middle of each side that grew.
      const midX=(old.minX+old.maxX)/2,midY=(old.minY+old.maxY)/2,sides=[
        {x:midX,y:(b.minY+old.minY)/2,w:old.width,h:old.minY-b.minY},{x:midX,y:(old.maxY+b.maxY)/2,w:old.width,h:b.maxY-old.maxY},
        {x:(b.minX+old.minX)/2,y:midY,w:old.minX-b.minX,h:old.height},{x:(old.maxX+b.maxX)/2,y:midY,w:b.maxX-old.maxX,h:old.height}].filter(t=>t.w>0&&t.h>0);
      return {area,near,sides};
    }
    drawNewLand(c,f){
      const land=this.planLand,b=A.bounds,since=performance.now()-(this.landBought??-1e9);
      // It flashes three times right after the purchase, then stays lightly tinted.
      const flash=!calm?.matches&&since<2400?(1-Math.cos(since/800*Math.PI*2))/2:0;
      c.save();c.translate(f.left-b.minX*f.scale,f.top-b.minY*f.scale);c.scale(f.scale,f.scale);
      c.fillStyle='rgba(255,226,92,'+(.2+.4*flash)+')';c.fill(land.area);
      c.clip(land.near);c.lineJoin='round';
      c.strokeStyle='#1f3a23';c.lineWidth=5/f.scale;c.stroke(this.priorOutline);
      c.strokeStyle='#ffe45c';c.lineWidth=3/f.scale;c.setLineDash([9/f.scale,6/f.scale]);c.stroke(this.priorOutline);
      c.restore();
    }
    drawNewLandTags(c,f){
      c.save();c.font='15px Tiny, monospace';c.textAlign='center';c.textBaseline='middle';
      const text='New land',tw=Math.ceil(c.measureText(text).width)+14,th=20;
      for(const t of this.planLand.sides){
        if(t.w*f.scale<tw+4||t.h*f.scale<th+2)continue;
        const p=this.planScreen(t),x=Math.round(p.x-tw/2),y=Math.round(p.y-th/2);
        c.fillStyle='#1f3a23';c.fillRect(x-2,y-2,tw+4,th+4);c.fillStyle='#ffe45c';c.fillRect(x,y,tw,th);
        c.fillStyle='#1f3a23';c.fillText(text,Math.round(p.x),Math.round(p.y)+1);
      }
      c.restore();
    }
    drawPlan(c){
      const w=this.width,h=this.height,b=A.bounds,f=this.planFrame(),ed=this.opts.editor(),s=G.s;
      c.fillStyle='#22400f';c.fillRect(0,0,w,h);
      c.strokeStyle='#ffffff14';c.lineWidth=1;c.beginPath();
      for(let x=9.5;x<w;x+=18){c.moveTo(x,0);c.lineTo(x,h)}
      for(let y=9.5;y<h;y+=18){c.moveTo(0,y);c.lineTo(w,y)}c.stroke();
      if(!this.planCache)this.makePlan();
      c.drawImage(this.planCache,f.left,f.top,b.width*f.scale,b.height*f.scale);
      c.save();c.translate(f.left-b.minX*f.scale,f.top-b.minY*f.scale);c.scale(f.scale,f.scale);
      c.strokeStyle='#dcefc6';c.lineWidth=1.25/f.scale;c.stroke(this.planOutline);
      if(!this.planLand&&this.priorOutline){c.strokeStyle='#957b55';c.lineWidth=1/f.scale;c.setLineDash([4/f.scale,4/f.scale]);c.stroke(this.priorOutline)}
      c.restore();
      if(this.planLand)this.drawNewLand(c,f);
      const place=(p)=>this.planScreen(p);
      for(const hole of s.holes){
        const points=hole.points?hole.points.map(([x,y])=>({x,y})):[hole.tee,hole.pin];
        c.save();c.strokeStyle='#526b45';c.lineWidth=1.45;c.setLineDash([3.5,2.5]);c.beginPath();
        points.forEach((p,i)=>{const q=place(p);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y)});c.stroke();c.restore();
        const tee=place(hole.tee),pin=place(hole.pin),active=s.round&&s.holes[s.round.hole].id===hole.id;
        const rerouting=ed.hole&&ed.redo>=0&&s.holes[ed.redo]?.id===hole.id;
        if(rerouting){
          // Mark the hole being replaced so it's easy to find on the plan.
          c.save();c.strokeStyle='#f08a3c';c.lineWidth=3;c.beginPath();points.forEach((p,i)=>{const q=place(p);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y)});c.stroke();
          const pulse=2+Math.sin(performance.now()/220)*2;c.lineWidth=2.5;c.beginPath();c.arc(pin.x,pin.y,14+pulse,0,Math.PI*2);c.stroke();
          c.font='bold 11px monospace';c.textAlign='left';c.textBaseline='middle';const tag='Rerouting';const tw=c.measureText(tag).width+10;
          c.fillStyle='#f08a3c';c.fillRect(pin.x+18,pin.y-9,tw,18);c.fillStyle='#fff';c.fillText(tag,pin.x+23,pin.y);c.restore();
        }
        c.fillStyle='#fff3cc';c.fillRect(tee.x-3.5,tee.y-3.5,7,7);c.fillStyle='#4e7150';c.fillRect(tee.x-2.5,tee.y-2.5,5,5);
        const label=String(hole.id),radius=label.length>1?9:7.5;
        c.fillStyle=G.disasters.closed(hole.id)?'#963f2e':active?'#ae7043':'#355b42';c.beginPath();c.arc(pin.x,pin.y,radius,0,Math.PI*2);c.fill();
        c.strokeStyle='#fbf4cf';c.lineWidth=1.5;c.stroke();c.fillStyle='#fff9df';c.font='bold 10px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(label,pin.x,pin.y+.3);
      }
      if(G.disasters.book.active){
        c.fillStyle='rgba(176,73,47,.63)';
        for(const tile of G.disasters.tiles()){
          const p=place(tile);c.fillRect(p.x-f.scale*.45,p.y-f.scale*.45,f.scale*.9,f.scale*.9);
        }
      }
      if(this.planLand&&!ed.draft)this.drawNewLandTags(c,f);
      for(const home of A.homeBases().map(place)){
      c.fillStyle='#835b42';c.fillRect(home.x-4,home.y-2,8,6);c.fillStyle='#e1a26c';c.beginPath();c.moveTo(home.x-6,home.y-2);c.lineTo(home.x,home.y-7);c.lineTo(home.x+6,home.y-2);c.fill();
      }
      for(const b of A.homeBases()){const q=place(b);this.homeRing(c,place,1,b);this.homeTag(c,{x:q.x,y:q.y+(A.HOME_YD/A.YARDS)*f.scale+15},w,b)}
      if(ed.draft){
        const a=place(ed.draft);c.fillStyle='#b4683d';c.fillRect(a.x-3,a.y-3,7,7);
        const bendAt=ed.bend?place(ed.bend):null;
        if(bendAt){
          c.save();c.strokeStyle='#ae653c';c.lineWidth=2;c.setLineDash([5,3]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(bendAt.x,bendAt.y);c.stroke();c.restore();
          c.fillStyle='#fff3cc';c.beginPath();c.arc(bendAt.x,bendAt.y,4.5,0,Math.PI*2);c.fill();c.fillStyle='#ae653c';c.beginPath();c.arc(bendAt.x,bendAt.y,3,0,Math.PI*2);c.fill();
        }
        const lim=this.routeLimit(),o=place(lim.at);
        c.save();c.setLineDash([6,5]);for(const [dy,col] of [[1,'#1f3a2399'],[0,'#fff2a8']]){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(o.x,o.y+dy,lim.r*f.scale,0,Math.PI*2);c.stroke()}c.restore();
        const end=ed.pin||this.hover;
        if(end&&A.valid(end.x,end.y)){
          const from=bendAt||a,to=place(end);c.save();c.strokeStyle=ed.pin?'#f08a3c':'#ae653c';c.lineWidth=2;c.setLineDash([5,3]);c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();c.restore();
          const yd=Math.round(G.lineYards(ed.bend?[ed.draft,ed.bend,end]:[ed.draft,end]));c.font='bold 12px monospace';c.textAlign='left';c.textBaseline='middle';
          const lx=A.clamp(to.x+10,4,w-68),ly=A.clamp(to.y-15,12,h-15);c.fillStyle='#3e6048';c.fillRect(lx,ly-9,61,19);c.fillStyle='#fff5d2';c.fillText(yd+' yd',lx+5,ly);
        }
      }
      if(this.hover&&A.valid(this.hover.x,this.hover.y)){
        const t=place(this.hover);c.strokeStyle='#a0643d';c.lineWidth=1;c.strokeRect(t.x-f.scale*.5,t.y-f.scale*.5,f.scale,f.scale);
      }
      const yards=w<480?100:200,bar=f.scale*yards/A.YARDS,rx=w-15,by=h-13;
      c.strokeStyle='#dcefc6';c.lineWidth=1.5;c.beginPath();c.moveTo(rx-bar,by-4);c.lineTo(rx-bar,by);c.lineTo(rx,by);c.lineTo(rx,by-4);c.stroke();
      c.textAlign='right';c.font='12px monospace';c.textBaseline='bottom';c.fillStyle='#f4f7ee';c.fillText(yards+' yd',rx,by-5);
      c.textAlign='start';c.textBaseline='alphabetic';
    }
    // How far out the next route tap has to be: the bend, the flag past a bend, or a straight hole's flag.
    // The same numbers checkHole uses (it rounds to whole yards), so the line, the label and Confirm agree.
    routeLimit(){
      const ed=this.opts.editor();if(!ed.hole||!ed.draft)return null;
      return ed.bend?{at:ed.bend,r:59.5/A.YARDS,yd:60}:ed.dogleg?{at:ed.draft,r:100/A.YARDS,yd:100}:{at:ed.draft,r:(G.MIN_HOLE_YD-.5)/A.YARDS,yd:G.MIN_HOLE_YD};
    }
    // While the 9th or 18th (27th, 36th) is being routed: how close to the clubhouse or lodge counts as coming home.
    homeRing(c,place,scale,base){
      const s=G.s,ed=this.opts.editor(),id=ed.redo>=0?s.holes[ed.redo]?.id:s.holes.length+1;if(!ed.hole||!id||id%9)return;
      const r=(A.HOME_YD+.5)/A.YARDS,N=120,pts=Array.from({length:N+1},(_,i)=>{const t=i/N*Math.PI*2,x=base.x+Math.cos(t)*r,y=base.y+Math.sin(t)*r;return A.valid(x,y)?place({x,y}):null});
      const end=ed.pin||this.hover,inside=ed.draft&&end&&A.homeYards(end)<=A.HOME_YD&&A.homeBase(end)===base;
      c.save();c.lineWidth=3/scale;
      if(inside){c.fillStyle='#ffffff26';c.beginPath();for(const p of pts)if(p)c.lineTo(p.x,p.y);c.fill()}
      for(const [dy,col] of [[1.5/scale,'#12304acc'],[0,'#ffffff']]){c.strokeStyle=col;c.beginPath();for(let i=0;i<N;i++){if(i%4>2)continue;const a=pts[i],b=pts[i+1];if(a&&b){c.moveTo(a.x,a.y+dy);c.lineTo(b.x,b.y+dy)}}c.stroke()}
      c.restore();
    }
    homeTag(c,at,w,base){
      const s=G.s,ed=this.opts.editor(),id=ed.redo>=0?s.holes[ed.redo]?.id:s.holes.length+1;if(!ed.hole||!id||id%9||ed.pin)return;
      let text=id%18?'Finish here for the turn':'Finish here, at the '+base.name;
      // The clubhouse is out of view: point the way from the edge of the screen.
      const k=this.opts.planInsets?.()||{},top=(k.top||0)+16,low=this.height-(k.bottom||0)-64;
      if(at.x<0||at.x>w||at.y<top||at.y>low){const dx=at.x-w/2,dy=at.y-(top+low)/2,g=Math.min((w/2-60)/Math.abs(dx||1),(low-top)/2/Math.abs(dy||1));text='→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]+' Finish by the '+base.name;at={x:w/2+dx*g,y:(top+low)/2+dy*g}}
      c.save();c.font='bold 12px monospace';c.textAlign='left';c.textBaseline='middle';const tw=Math.ceil(c.measureText(text).width)+12,x=A.clamp(Math.round(at.x-tw/2),4,w-tw-4),y=Math.round(at.y);
      c.fillStyle='#1d4a6e';c.fillRect(x,y-10,tw,20);c.fillStyle='#eaf6ff';c.fillText(text,x+6,y+1);c.restore();
    }
    routeRing(c){
      const m=this.routeLimit();if(!m)return;
      const N=72,pts=Array.from({length:N+1},(_,i)=>{const t=i/N*Math.PI*2,x=m.at.x+Math.cos(t)*m.r,y=m.at.y+Math.sin(t)*m.r;return A.valid(x,y)?ground(x,y):null});
      c.save();c.lineWidth=2;
      for(const [dy,col] of [[1,'#1f3a2399'],[0,'#fff2a8']]){c.strokeStyle=col;c.beginPath();for(let i=0;i<N;i+=2){const a=pts[i],b=pts[i+1];if(a&&b){c.moveTo(a.x,a.y+dy);c.lineTo(b.x,b.y+dy)}}c.stroke()}
      c.restore();
    }
    // Screen direction of a step on the ground, in degrees clockwise from right.
    screenAngle(dx,dy){const a=proj(20,20),b=proj(20+dx,20+dy);return Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI}
    worldStep(dx,dy){return [cos*dx+sin*dy,-sin*dx+cos*dy]}
    get angle(){return turn*90}
    rotate(delta){
      if(this.overview)return;
      const scale=this.camera().scale;
      const center=groundPoint(313-this.pan.x/scale,184-this.pan.y/scale,(x,y)=>A.elevation(G.s,x,y));
      turn=(turn+delta+4)%4;[cos,sin]=bases[turn];
      this.hover=null;this.lastRevision=-1;this.terrain.reset();
      this.focusOn(center);G.s.cameraTurn=turn;G.save();this.draw(performance.now());
    }
    setOverview(value){
      this.overview=value;this.hover=null;this.bubbleHit=null;this.guestHits=[];this.draw(performance.now());
    }
    // Ease the camera toward a moving golfer. k is how much of the way to go this frame.
    drift(p,k){const q=ground(p.x,p.y),c=this.camera().scale;this.pan.x+=((313-q.x)*c-this.pan.x)*k;this.pan.y+=((184-q.y)*c-this.pan.y)*k;this.clampPan()}
    // closeUp takes a real magnification (screen pixels to a course pixel) and may go past the usual limit.
    closeUp(p,scale){const z=scale/this.baseScale();this.focusOn(p,z,Math.max(z,2.5))}
    focusOn(p,zoom=this.zoom,most=2.5){
      this.zoom=A.clamp(zoom,this.minimumZoom(),most);
      const q=ground(p.x,p.y),k=this.camera().scale;
      this.pan={x:(313-q.x)*k,y:(184-q.y)*k};this.clampPan();
    }
    // Render one frame centered on a spot and return a copy of it, then put the
    // camera back. Used for the disaster announcement's picture.
    snapshot(center,{scale=4.2,width=720,marks=[],ratio=.5,quick=false}={}){
      const keep={zoom:this.zoom,pan:{...this.pan},overview:this.overview,hover:this.hover};
      // Same on-screen size on every device, past the normal zoom limit if needed.
      const shown=Math.min(width,this.width);this.snapshotting=true;this.hasty=quick;this.overview=false;this.hover=null;this.zoom=scale*(shown/width)/this.baseScale();
      const q=ground(center.x,center.y),k=this.camera().scale;this.pan={x:(313-q.x)*k,y:(184-q.y)*k};
      this.draw(performance.now());
      const d=this.dpr||1,w=Math.min(width,this.width),h=Math.min(Math.round(w*ratio),this.height),cx=this.width/2,cy=(this.height+10)/2;
      const out=document.createElement('canvas');out.width=Math.round(w*d);out.height=Math.round(h*d);
      out.getContext('2d').drawImage(this.el,Math.round((cx-w/2)*d),Math.round((cy-h/2)*d),out.width,out.height,0,0,out.width,out.height);
      // Where given course points land in the picture, as fractions of its width and height.
      out.marks=marks.map(p=>{const q=this.forScreen(p);return {x:(q.x-(cx-w/2))/w,y:(q.y-(cy-h/2))/h}});
      this.snapshotting=this.hasty=false;Object.assign(this,keep);this.draw(performance.now());
      return out;
    }
    workAt(p){
      this.overview=false;this.hover=null;this.focusOn(p,1);this.draw(performance.now());
    }
    minimumZoom(){
      const b=projectedBounds(A.bounds);
      const fit=Math.min((this.width-18)/(b.right-b.left+14),(this.height-44)/(b.bottom-b.top+48));
      return A.clamp(fit/this.baseScale(),.12,.95);
    }
    fit(){
      const b=landBounds(A.bounds),center=inv((b.left+b.right)*.5,(b.top+b.bottom)*.5-11);
      this.overview=false;this.hover=null;this.focusOn(center,this.minimumZoom());this.draw(performance.now());
    }
    frameHole(ball,pin,...more){
      this.overview=false;const pts=[ball,pin,...more],g=pts.map(p=>ground(p.x,p.y));
      const spanX=Math.max(...g.map(p=>p.x))-Math.min(...g.map(p=>p.x)),spanY=Math.max(...g.map(p=>p.y))-Math.min(...g.map(p=>p.y));
      const limit=Math.min((this.width-55)/(spanX+40),(this.height-90)/(spanY+130))/this.baseScale();
      const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
      this.focusOn({x:(Math.min(...xs)+Math.max(...xs))*.5,y:(Math.min(...ys)+Math.max(...ys))*.5},Math.min(limit,this.width<530?1.60:1.45));
      this.draw(performance.now());
    }
    // Fit a whole hole into the part of the map the panels leave open.
    frameBetween(pts,top,bottom){
      this.overview=false;const g=pts.map(p=>ground(p.x,p.y)),xs=g.map(p=>p.x),ys=g.map(p=>p.y),spanX=Math.max(...xs)-Math.min(...xs),spanY=Math.max(...ys)-Math.min(...ys);
      const open=Math.max(160,this.height-top-bottom);
      this.zoom=A.clamp(Math.min((this.width-24)/(spanX+84),open/(spanY+62))/this.baseScale(),this.minimumZoom(),this.width<530?2.4:2);
      const k=this.camera().scale;this.pan={x:(313-(Math.min(...xs)+Math.max(...xs))/2)*k,y:(184-(Math.min(...ys)+Math.max(...ys))/2+4)*k+(top-bottom)/2};
      this.draw(performance.now());
    }
    guestAt(clientX,clientY,bubbleOnly=false){
      const r=this.el.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top;
      const hit=v=>v&&Math.abs(v.x-x)<=v.w&&Math.abs(v.y-y)<=v.h;
      const quote=this.bubbleHit?.quote;
      if(hit(this.bubbleHit)||(quote&&x>=quote.x&&x<=quote.x+quote.width&&y>=quote.y&&y<=quote.y+quote.height))return this.bubbleHit.g;
      return bubbleOnly?null:this.guestHits.find(hit)?.g||null;
    }
    setZoom(value,anchor){
      if(this.overview)return;
      const before=this.camera(),at=anchor||{x:this.width*.5,y:(this.height+10)*.5};
      const wx=(at.x-before.tx)/before.scale,wy=(at.y-before.ty)/before.scale;
      this.zoom=A.clamp(Math.round(value*100)/100,this.minimumZoom(),2.5);
      const after=this.camera();this.pan.x+=at.x-(wx*after.scale+after.tx);this.pan.y+=at.y-(wy*after.scale+after.ty);
      this.clampPan();this.draw(performance.now());
    }
    clampPan(){
      const k=this.camera().scale,b=A.bounds,center=groundPoint(313-this.pan.x/k,184-this.pan.y/k,(x,y)=>A.elevation(G.s,x,y));
      const q=ground(A.clamp(center.x,b.minX+.5,b.maxX-.5),A.clamp(center.y,b.minY+.5,b.maxY-.5));
      this.pan.x=(313-q.x)*k;this.pan.y=(184-q.y)*k;
    }
    reset(){this.overview=false;this.hover=null;this.approach=null;this.zoom=.88;this.pan={x:0,y:0};this.draw(performance.now())}
    animateShot(shot,windup=0){this.approach=null;this.flight=M.launch(shot,performance.now(),windup)}
    // The player's caddie on a signature course: follows a step behind, then waits off the player's back foot with the bag down.
    // They walk to wherever they should be at their own pace, so nothing jumps between shots.
    looper(pose,r,now){
      const walking=pose.action==='walk',dir=pose.heading||0,putt=pose.club==='putter'||r.club==='putter';
      const a=dir+(walking?2.75:2.5),d=walking?.95:putt?1.5:1.12,to={x:pose.x+Math.cos(a)*d,y:pose.y+Math.sin(a)*d};
      let m=this.caddie;const far=m?A.distance(m,to):99;
      if(!m||far>6)m=this.caddie={...to,look:dir,step:0,at:now,going:false};
      const dt=Math.min(.12,Math.max(0,(now-m.at)/1000)),gap=A.distance(m,to);m.at=now;
      // Small changes of aim don't send them shuffling about.
      if(!m.going&&gap>(walking?.05:.45))m.going=true;
      if(m.going){
        const go=Math.min(gap,Math.max(1.5,gap*2.4)*dt);
        if(gap>.02){m.look=Math.atan2(to.y-m.y,to.x-m.x);m.x+=(to.x-m.x)/gap*go;m.y+=(to.y-m.y)/gap*go;m.step+=go}
        if(gap-go<.03&&!walking)m.going=false;
      }
      const look=m.going?m.look:Math.atan2(pose.y-m.y,pose.x-m.x),green=G.lieAt(m)==='green';
      const anim=m.going?{action:'walk',amp:Math.min(1,.3+gap*1.5),heading:look+turn*Math.PI/2,phase:m.step/.7}
        :putt||green?{action:'walk',amp:0,heading:look+turn*Math.PI/2,phase:0}:{action:'rest',bag:true,heading:look+turn*Math.PI/2,phase:0};
      return {x:m.x,y:m.y,kind:'caddie',variant:9,scale:M.playerScale,depth:depth(m.x,m.y)+.04,anim};
    }
    playerPose(r,now){
      const f=this.flight;
      if(f){
        const pose=M.playerStroke(f,now),wait=f.start+f.release-now;
        // The club sounds include the downswing, so they start a little before the ball is hit.
        if(!f.heard&&wait<240){f.heard=true;this.opts.swinging?.(f,Math.max(0,wait)/1000)}
        if(pose.contact&&!f.struck){f.struck=true;this.opts.struck?.(f)}
        if(pose.done){
          this.flight=null;
          if(r.status==='holed')this.finishHeading=f.heading;
          if(!f.penalty&&A.distance(f.from,r.ball)>.04){
            const nextAngle=r.status==='holed'?f.heading:M.heading(r.ball,r.aim,f.heading);
            const to=M.stance(r.ball,nextAngle,r.club,M.playerScale);
            const path=M.routeBetween(pose,to);
            this.approach={path,start:now,duration:A.clamp(path.length*510,420,7200)};
          }
          this.opts.landed?.(f);
        }
        return pose;
      }
      if(this.approach){
        const a=this.approach,k=(now-a.start)/a.duration;
        if(k<1)return {...M.traveler(a.path,k,false,0,0,M.playerScale),ball:r.status==='aim'?r.ball:null};
        this.approach=null;
      }
      const dir=r.status==='holed'?(this.finishHeading??M.heading(G.s.holes[r.hole].tee,r.ball)):M.heading(r.ball,r.aim||G.s.holes[r.hole].pin);
      const meter=this.opts.meterStart?.(),timing=meter!=null,action=timing?'swing':r.status==='holed'?'rest':'address';
      return {...M.stance(r.ball,dir,r.club,M.playerScale),heading:dir,action,club:r.club,
        phase:timing?M.backswing(now-meter,r.club):this.worldTime/2000,ball:r.status==='aim'?r.ball:null};
    }
    // Wind in the trees. From 5 mph they rock a little, and the harder it blows the further they lean and
    // the faster they move. The change eases in, since the wind only shifts every half hour or so.
    breathe(ms){
      const wind=A.windAt(G.s),a=this.air||={push:0,rock:0,beat:0,x:1,y:0},force=!wind||wind.mph<5?0:Math.min(3.4,1.2+(wind.mph-5)*.12);
      const o=wind?proj(wind.x,wind.y).x-proj(0,0).x:0,side=wind?(o<0?-1:1)*(.45+.55*Math.min(1,Math.abs(o)/hw)):0,k=Math.min(1,ms/1400);
      a.push+=(side*force*.5-a.push)*k;a.rock+=(force*.62-a.rock)*k;a.beat+=ms*(.0019+force*.00055);
      if(wind){a.x+=(wind.x-a.x)*k;a.y+=(wind.y-a.y)*k}
      this.windy=!calm?.matches&&a.rock>.12;
    }
    // Gusts travel across the course, so neighbors move one after the other.
    leanAt(p){const a=this.air,t=a.beat-(p.x*a.x+p.y*a.y)*.45+A.hash(Math.floor(p.x),Math.floor(p.y),77)*1.3;return a.push*(.75+.25*Math.sin(t*.37))+a.rock*(Math.sin(t)*.8+Math.sin(t*2.3+1)*.2)}
    // Waves on courses with an ocean. Three at a time roll in, break at the waterline, run up the beach and
    // slide back. The shape of the shore is measured once and kept until the land or the camera angle changes.
    drawSurf(c,cam,w,h){
      if(A.shoreX(0)==null)return;
      const b=A.bounds,E=A.own()?.side||1,OUT=3.6,UP=.9,STEP=.15,ROW=.25,key=G.revision+':'+turn+':'+b.minY+':'+b.maxY+':'+G.s.landSize;
      if(this.surf?.key!==key){
        const rows=[];
        for(let y=b.minY+.1;y<b.maxY;y+=ROW){
          const sx=A.shoreX(y),pts=[];let wet=A.valid(sx+.3*E,y)&&A.material(G.s,sx+.3*E,y)==='water';
          const beach=wet&&A.valid(sx-.4*E,y)&&!['green','tee','fairway','fringe','path','water'].includes(A.material(G.s,sx-.35*E,y));
          if(wet)for(let d=-UP;d<=OUT+.01;d+=STEP){const p=ground(sx+d*E,y);pts.push(p.x,p.y)}
          rows.push(wet?{pts,beach,sand:beach&&A.material(G.s,sx-.35*E,y)==='bunker',y,r:A.hash(Math.round(y*4),3,91),bend:Math.sin(y*.33+1.2)*.055+Math.sin(y*.12)*.09+Math.sin(y*.9)*.018}:null);
        }
        this.surf={key,rows};
      }
      const rows=this.surf.rows,wind=A.windAt(G.s),swell=1+Math.min(.6,(wind?.mph||0)/45),T=this.airTime/7600+.31,far=Math.min(3.1,2.4*swell);
      const L=-cam.tx/cam.scale-8,R=(w-cam.tx)/cam.scale+8,top=-cam.ty/cam.scale-8,low=(h-cam.ty)/cam.scale+8;
      const at=(row,d)=>{const q=(Math.max(-UP,Math.min(OUT,d))+UP)/STEP,i=Math.min(row.pts.length/2-2,Math.floor(q)),f=q-i,p=row.pts;return [p[i*2]+(p[i*2+2]-p[i*2])*f,p[i*2+1]+(p[i*2+3]-p[i*2+1])*f]};
      c.save();
      for(let n=0;n<3;n++){
        let prev=null;const sheet=new Map();
        for(const row of rows){
          if(!row){prev=null;continue}
          const mid=at(row,0);if(mid[0]<L||mid[0]>R||mid[1]<top||mid[1]>low){prev=null;continue}
          const cycle=T+n/3+row.bend,u=cycle-Math.floor(cycle),reach=(row.sand?.7:row.beach?.4:.14)*(.7+.3*Math.sin(Math.floor(cycle)*2.1+row.y*.4))*Math.min(1.25,swell);
          // u: 0 to .6 rolling in, .6 to .72 breaking and running up, then back out.
          let d,alpha,thick;
          if(u<.6){const k=u/.6;d=far*(1-k)*(1-k*.18);alpha=Math.min(1,k*1.7)*.8;thick=k>.72?2:1}
          else if(u<.74){const k=(u-.6)/.14;d=-reach*Math.sin(k*Math.PI/2);alpha=1;thick=k<.6?3:2}
          else{const k=(u-.74)/.26;d=-reach*(1-k*k);alpha=1-k;thick=1}
          d+=(Math.sin(row.y*2.3+n*2)*.09+Math.sin(row.y*5.3+n)*.045)*(u<.6?u/.6:1);if(row.r<.3&&thick>1)thick--;
          const p=at(row,d),x=Math.round(p[0]),y=Math.round(p[1]);
          // A thin sheet of water between the leading edge and the waterline, drawn a column at a time below.
          const back=at(row,.15),wash=u<.6?0:u<.74?.5:.5*(1-(u-.74)/.26);
          if(prev&&prev[5]&&wash&&Math.abs(prev[2]-u)<.3)for(const [side,y0,y1,x0,x1] of [[0,prev[1],y,prev[0],x],[1,prev[4],back[1],Math.round(prev[3]),Math.round(back[0])]]){
            const l=Math.abs(x1-x0),s=x1<x0?-1:1;for(let i=0;i<l;i++){const X=x0+s*i,e=sheet.get(X)||[null,null,wash];e[side]=y0+(y1-y0)*i/l;sheet.set(X,e)}
          }
          if(prev&&Math.abs(prev[2]-u)<.3){
            const broken=u<.38&&row.r>.35+u*1.7;
            if(!broken){
              c.globalAlpha=alpha*(u<.38?.75:1);
              if(u<.6){line(c,prev[0],prev[1]+1,x,y+1,'#4f97a2');line(c,prev[0],prev[1],x,y,u<.42?'#a9dcd8':'#eafaf4',1);if(thick>1)line(c,prev[0],prev[1]-1,x,y-1,'#ffffff')}
              else line(c,prev[0],prev[1]-(thick>2?1:0),x,y-(thick>2?1:0),'#ffffff',thick);
            }
          }
          // Spray as it breaks.
          if(u>.56&&u<.7&&row.r>.45){const k=(u-.56)/.14,lift=Math.sin(k*Math.PI)*(4+row.r*5)*swell;c.globalAlpha=1-k*.5;c.fillStyle='#ffffff';c.fillRect(x+Math.round((row.r-.7)*8),Math.round(y-lift),row.r>.8?2:1,row.r>.8?2:1)}
          prev=[x,y,u,back[0],back[1],wash];
        }
        c.fillStyle='#bfe7df';for(const [X,[a,b,k]] of sheet)if(a!==null&&b!==null){c.globalAlpha=k;const lo=Math.round(Math.min(a,b)),hi=Math.round(Math.max(a,b));if(hi>lo)c.fillRect(X,lo+1,1,hi-lo)}
      }
      c.restore();
    }
    // Ball marks on greens and open divots in fairways, and the frost on a morning when the course opens late.
    drawWear(c,cam,w,h){
      const q=G.controversy;if(!q?.marks)return;
      const spots=(pts,a,b)=>{for(const l of Object.values(pts()))for(const [x,y] of l){
        const p=ground(x,y),sx=p.x*cam.scale+cam.tx,sy=p.y*cam.scale+cam.ty;if(sx<-4||sy<-4||sx>w+4||sy>h+4)continue;
        c.fillStyle=a;c.fillRect(Math.round(p.x),Math.round(p.y),2,1);c.fillStyle=b;c.fillRect(Math.round(p.x),Math.round(p.y)+1,1,1)}};
      spots(q.marks,'#7f9c4f','#e3f0b0');
      // Divots: a shallow scrape along the line of play, with the torn turf lying just ahead of it.
      let seen=0;for(const [id,l] of Object.entries(q.divots())){
        const hole=G.s.holes.find(k=>k.id===+id);if(!hole||!l.length)continue;
        const a=ground(hole.tee.x,hole.tee.y),b=ground(hole.pin.x,hole.pin.y),dx=b.x-a.x,dy=b.y-a.y,lean=Math.abs(dy)<Math.abs(dx)*.2?0:dx*dy>0?1:2;
        for(const [x,y] of l){
          const p=ground(x,y),sx=p.x*cam.scale+cam.tx,sy=p.y*cam.scale+cam.ty;if(sx<-8||sy<-8||sx>w+8||sy>h+8)continue;
          c.drawImage(divotArt(lean,dx<0,Math.abs(Math.round(x*10+y*7))%3),Math.round(p.x*2)/2-2.5,Math.round(p.y*2)/2-1.5,5,3);
          if(sx>w*.12&&sx<w*.88&&sy>h*.2&&sy<h*.65)seen++;
        }
      }
      this.divotsSeen=cam.scale>=1.4?seen:0;
      if(q.icy()){c.fillStyle='#eaf4fb';c.globalAlpha=.3;const x0=-cam.tx/cam.scale,y0=-cam.ty/cam.scale;
        c.globalCompositeOperation='source-atop';c.fillRect(x0,y0,w/cam.scale,h/cam.scale);c.globalCompositeOperation='source-over';c.globalAlpha=1}
    }
    draw(now){
      if(!this.width||!this.height||!window.FairArt)return;
      if(this.lastRevision!==G.revision){
        this.objects=A.props(G.s).map(p=>({...p,depth:depth(p.x,p.y),projected:ground(p.x,p.y)}));
        this.lastRevision=G.revision;
      }
      if(!this.snapshotting&&!this.overview)this.site?.camera?.();
      const c=this.ctx,w=this.width,h=this.height,cam=this.camera(),art=window.FairArt;this.t=now;
      if(!G.s.paused&&this.previousPaint)this.worldTime+=Math.max(0,Math.min(180,now-this.previousPaint))*G.s.speed;
      // Leaves and waves keep their own time, so they don't race when the clock runs at 4x.
      const breath=!G.s.paused&&this.previousPaint&&!calm?.matches?Math.max(0,Math.min(180,now-this.previousPaint)):0;
      this.airTime=(this.airTime||0)+breath;this.breathe(breath);
      this.previousPaint=now;
      c.setTransform(this.dpr,0,0,this.dpr,0,0);c.imageSmoothingEnabled=false;
      if(this.overview){this.drawPlan(c);return}
      const grd=c.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#a7d6c6');grd.addColorStop(.62,'#bfddbf');grd.addColorStop(1,'#d3e5bf');c.fillStyle=grd;c.fillRect(0,0,w,h);
      const wind=A.windAt(G.s);
      const bg=Math.max(1,Math.min(2,cam.scale)),drift=Math.sin(this.worldTime/(wind?.gust?8700:62000))*(wind?.gust?28:9);
      cloud(c,w*.065+drift,h*.25,bg*.92,false);cloud(c,w*.77+drift*.7,h*.11,bg*.68,false);
      cloud(c,w*.865+drift,h*.55,bg*.95,true);cloud(c,w*.13-drift,h*.79,bg*.88,true);
      cloud(c,w*.57-drift,h*.04,bg*.48,false);
      c.fillStyle='rgba(93,136,103,.07)';
      for(let i=0;i<32;i++){const x=A.hash(i,5,2)*w,y=A.hash(i,6,3)*h;c.fillRect(x|0,y|0,3,1)}
      c.save();c.translate(cam.tx,cam.ty);c.scale(cam.scale,cam.scale);
      if(A.own()?.mountains||A.own()?.peaks)drawMountains(c);
      const dense=cam.scale*this.dpr;this.close=dense>=art.FINE;art.zoom(dense);
      this.terrain.draw(c,cam,w,h,G.s.grid,this.close,!!this.snapshotting&&!this.hasty);
      this.drawSurf(c,cam,w,h);
      const wayIn=window.FairCasinoDrive.find(G.s)?window.FairCasinoDrive:null;if(wayIn)try{wayIn.ground(c,G,this)}catch(e){console.error(e)}
      if(this.site)this.site.ground(c,now);
      for(const w of this.works)w.ground(c,now);
      if(!A.own())this.drawWear(c,cam,w,h);
      if(!G.s.terrain||G.s.terrain==='countryside'&&A.material(G.s,12,13)==='water')drawDock(c);
      if(G.s.practiceGreen)drawPracticeGreen(c,G.s.practiceGreen);
      if(!G.s.terrain)for(let i=0;i<2;i++){
        const t=this.worldTime/23000,x=14.4+Math.sin(t)*.72-i*.12,y=12.7-Math.sin(t)*.38+i*.58;
        if(A.material(G.s,x,y)!=='water')continue;
        const q=ground(x,y);window.FairAnimals.wild(c,q,{animal:'duck',key:'dock-'+i,phase:this.worldTime/125,heading:Math.atan2(-Math.cos(t)*.38,Math.cos(t)*.72)+turn*Math.PI/2});
      }
      const s=G.s, r=s.round, ed=this.opts.editor();
      const night=s.night&&!this.snapshotting?s.night:null,home=s.night?window.FairNight.leaving(s):1,shut=!!s.night&&home<=0;
      // Face each animal the way it is heading. One that stops keeps the way it was facing.
      const faces=this.faces ||= {};
      const headed=p=>{if(Math.hypot(p.vx||0,p.vy||0)>1e-4)faces[p.key]=Math.atan2(p.vy,p.vx);return (faces[p.key]||0)+turn*Math.PI/2};
      let items=A.wildlifeAt(s,this.worldTime).map(p=>({...p,heading:headed(p),kind:'wildlife',depth:depth(p.x,p.y)+(p.height?12:0)}));
      if(!s.night)for(const p of G.chatter.sightingsAt(s.day*1440+s.minutes+Math.min(1,G.minuteProgress)))items.push({...p,heading:headed(p),height:0,kind:'wildlife',depth:depth(p.x,p.y)});
      window.FairDisasterView.draw(c,G,ground,diamond,line,this.worldTime,items,depth,turn);
      window.FairDisasterView.protections(G,items,depth);
      for(const p of this.objects){
        if(G.disasters.fallenAt(p)||wayIn?.clears(p))continue;
        const x=p.projected.x*cam.scale+cam.tx,y=p.projected.y*cam.scale+cam.ty;
        if(x>=-32*cam.scale&&x<=w+32*cam.scale&&y>=-12*cam.scale&&y<=h+48*cam.scale){
          // Easter eggs can shake, spin, flip or hide a scenery item for a moment (eggs.js).
          const e=window.FairEggs?window.FairEggs.adjust(p,this.worldTime):p;if(e)items.push(e);
        }
      }
      items.push({...A.HOUSE,kind:'clubhouse',scale:1.18,depth:depth(A.HOUSE.x,A.HOUSE.y)+.65,variant:night&&window.FairNight.houseLit(s)?1:0});
      // Carts wait beside the lodge once a course starts there.
      const lodge=s.terrain!=='links'&&A.homeBases()[1];
      if(lodge&&[0,...(G.splitCourses()?[G.COURSE]:[])].some(i=>s.holes[i]&&A.startBase(s.holes[i].tee)===lodge))for(const [i,q] of A.lodgeCarts(s,lodge).entries())items.push({...q,kind:'cart',scale:i?.77:.88,variant:1+i,depth:depth(q.x,q.y)});
      // Leftovers and locals on a neglected course, and the mower putting it right.
      if(G.away)for(const it of window.FairAway.scene(G,this.worldTime))items.push(it.cart?{x:it.x,y:it.y,kind:'cart',scale:1,variant:1,depth:depth(it.x,it.y),heading:0}:{...it,kind:'away',depth:depth(it.x,it.y)+.12});
      if(G.away&&G.away.stageOf(G.away.drawnAverage())>=4)items.push({...A.HOUSE,kind:'vines',depth:depth(A.HOUSE.x,A.HOUSE.y)+.66});
      if(wayIn)try{wayIn.items(G,this,items,depth)}catch(e){console.error(e)}
      if(this.site)this.site.items(items,depth);
      for(const w of this.works)w.items(items,depth);
      const drive=performance.now();if(this.mower||this.mowing)this.mowing=window.FairMower.follow(this.mowing,this.mower,drive);
      if(this.mowing&&!this.snapshotting)items.push({x:this.mowing.x,y:this.mowing.y,kind:'mower',depth:depth(this.mowing.x,this.mowing.y)+.3});
      // The ATM lives inside the clubhouse now (see clubscene.js), so it isn't drawn on the course.
      for(const hole of s.holes){
        if(G.club.sponsorAt(hole.id)){
          const x=hole.tee.x+.75,y=hole.tee.y-.65;
          items.push({x,y,kind:'sponsorSign',scale:1,depth:depth(x,y)+.1});
        }
        if(this.site?.hides(hole))continue;
        items.push({...hole.tee,kind:'tee',scale:.86,variant:hole.id,depth:depth(hole.tee.x,hole.tee.y)});
        items.push({...hole.pin,kind:'flag',scale:1.05,variant:hole.id,depth:depth(hole.pin.x,hole.pin.y)+.1,hole});
      }
      function addBall(ball,scale,foreground){
        if(!ball)return;
        const p=ground(ball.x,ball.y),height=ball.height||0;
        if(height>.4){
          c.fillStyle='rgba(40,66,42,.34)';c.beginPath();c.ellipse(p.x+.5,p.y+.3,1.5*scale,.65*scale,0,0,Math.PI*2);c.fill();
        }
        items.push({x:ball.x,y:ball.y,kind:height>.4?'airborne':'ball',height,scale,depth:foreground??(depth(ball.x,ball.y)+.10+height*.08)});
      }
      const cart=G.club.book.cart;
      if(G.club.unlocked()&&G.club.book.outlets.cart.trading){
        const t=G.minuteProgress,x=(cart.prevX??cart.x)*(1-t)+cart.x*t,y=(cart.prevY??cart.y)*(1-t)+cart.y*t;
        // Maya shortens her first and last steps, so she stops on planted feet.
        const walking=!cart.stop&&!!cart.path,along=cart.distance+t*.55,amp=walking?Math.max(0,Math.min(1,.25+along/.45,((cart.stopAt??cart.path.length)-along)/.5)):0;
        if(s.terrain==='links')items.push({x,y,kind:'runner',scale:1,depth:depth(x,y)+.05,amp,heading:cart.heading+turn*Math.PI/2,phase:(cart.distance+t)/.7});
        else items.push({x,y,kind:'beverageCart',variant:2,scale:1.15,depth:depth(x,y)+.05,
          anim:{action:cart.stop?'park':'ride',heading:cart.heading+turn*Math.PI/2,phase:cart.distance+t}});
      }
      // High school team members practicing at their reserved bays.
      for(const t of !s.night&&G.controversy?.teamNow?.()||[]){
        const fake={id:900+t.bay,hole:0,x:t.x,y:t.y+.95,priorX:t.x,priorY:t.y+.95,phase:'rangePractice',wait:4-((this.worldTime/700+t.bay*.7)%4),
          practice:{rangeKey:'team',bay:t.bay,range:{x:t.x,y:t.y},from:{x:t.x,y:t.y+.95},to:{x:t.x+.27,y:t.y-1.18},duration:4,delay:0}};
        const pose=M.guestAt(fake,s,0,this.worldTime);if(!pose)continue;
        if(pose.ball)addBall(pose.ball,.72,depth(t.x,t.y)+2.1);
        items.push({x:pose.x,y:pose.y,kind:'golfer',variant:9+t.bay%3,scale:M.guestScale*.92,depth:depth(t.x,t.y)+2,anim:{...pose,heading:pose.heading+turn*Math.PI/2}});
      }
      // Whoever a clubhouse story has left standing around: groups waiting out the frost, range customers, a candidate.
      for(const x of !s.night&&G.controversy?.extras?.()||[]){
        const d=depth(x.x,x.y)+.08;
        if(x.box){items.push({x:x.x,y:x.y,kind:'site',depth:d,paint:sandBox});continue}
        if(x.swing){
          const fake={id:920+x.bay,hole:0,x:x.x,y:x.y,priorX:x.x,priorY:x.y,phase:'rangePractice',wait:4-((this.worldTime/800+x.bay*.8)%4),
            practice:{rangeKey:'walk',bay:x.bay,range:{x:x.x,y:x.y-.95},from:{x:x.x,y:x.y},to:{x:x.x+.27,y:x.y-2.13},duration:4,delay:0}};
          const pose=M.guestAt(fake,s,0,this.worldTime);if(!pose)continue;if(pose.ball)addBall(pose.ball,.72,d+2);
          items.push({x:pose.x,y:pose.y,kind:'golfer',variant:x.variant,scale:M.guestScale*.92,depth:d+1.9,anim:{...pose,heading:pose.heading+turn*Math.PI/2}});continue;
        }
        items.push({x:x.x,y:x.y,kind:'golfer',variant:x.variant,scale:M.guestScale,depth:d,anim:{action:'rest',phase:0,heading:(x.heading||0)+turn*Math.PI/2}});
        if(x.sign)items.push({x:x.x+.5,y:x.y+.1,kind:'site',depth:d+.02,paint:voteSign});
      }
      // The televised open: trucks, towers, crews, galleries and the blimp's shadow (broadcast.js).
      const tvNow=!A.own()&&window.FairBroadcast.live(s),tvSoon=!A.own()&&!tvNow?window.FairBroadcast.ahead(s):null,air=tvNow||tvSoon!=null&&tvSoon<2?{now,worldTime:this.worldTime,items,ground,depth,turn,cam,w,h,quiet:!!r||!!ed.hole||ed.armed&&!ed.pan}:null;let onAir=null;const flies=!s.night&&(tvNow||tvSoon===0);
      if(air)try{onAir=window.FairBroadcast.scene(G,air);if(onAir&&flies&&!this.snapshotting)window.FairBroadcast.blimpShadow(G,c,ground,turn)}catch(e){console.error(e)}
      const watch=night&&window.FairGuard.now(s);
      if(watch)items.push({x:watch.x,y:watch.y,kind:'site',depth:depth(watch.x,watch.y)+.1,paint:(c,p)=>{c.globalAlpha=watch.show;window.FairGuard.draw(c,p.x,p.y,{...watch,heading:watch.heading+turn*Math.PI/2});c.globalAlpha=1}});
      const patrol=G.marshal.spot;
      if(G.marshal.hired&&patrol&&patrol.until>=s.day*1440+s.minutes){
        items.push({x:patrol.x,y:patrol.y,kind:'marshal',scale:1,depth:depth(patrol.x,patrol.y)+.1});
      }
      const drone=G.club.book.drone;
      if(G.club.book.outlets.drone.owned&&!s.night){
        const t=G.minuteProgress,x=(drone.prevX??drone.x)*(1-t)+drone.x*t,y=(drone.prevY??drone.y)*(1-t)+drone.y*t;
        const height=(drone.prevHeight??drone.height)*(1-t)+drone.height*t,at=ground(x,y);
        c.save();c.fillStyle='rgba(35,58,40,.25)';c.beginPath();c.ellipse(at.x,at.y,4,1.4,0,0,Math.PI*2);c.fill();c.restore();
        items.push({x,y,kind:'drone',variant:drone.job?.stage==='outbound'?0:1,height:height+(drone.job?Math.sin(this.worldTime/170)*.5:0),scale:.82,depth:Infinity});
      }
      // Whatever holds an award from the critic has a gold plaque by its front corner.
      for(const kind of G.upgrades.held()){const p=Object.values(s.props).find(p=>p?.kind===kind),a=A.amenities[kind];if(!p||!a)continue;const u=a.width/2+.12,v=a.height/2-.5,g=-turn*Math.PI/2,x=p.x+u*Math.cos(g)-v*Math.sin(g),y=p.y+u*Math.sin(g)+v*Math.cos(g);items.push({x,y,kind:'rosette',scale:1,variant:0,depth:depth(p.x,p.y)+u+v})}
      // The helicopter comes in low from the north, and its passenger stands by the pad with opinions (venues.js).
      const heli=s.night?null:G.venues.helicopter(G.minuteProgress);this.vipQuote=null;
      if(heli){
        const {pad,lift}=heli,way=window.FairHelicopter.flight(heli),at=ground(pad.x,pad.y),q=turn*Math.PI/2,ex=way.dx*Math.cos(q)-way.dy*Math.sin(q),ey=way.dx*Math.sin(q)+way.dy*Math.cos(q),sx=at.x+(ex-ey)*11,sy=at.y+(ex+ey)*5.5;
        c.save();c.fillStyle='rgba(35,58,40,'+(.3*(1-lift*.75))+')';c.beginPath();c.ellipse(sx,sy+1,20*(1-lift*.3),9*(1-lift*.3),0,0,Math.PI*2);c.fill();c.restore();
        if(lift)window.FairHelicopter.wash(c,at.x,at.y,this.worldTime,1-lift/.12);
        items.push({x:pad.x,y:pad.y,kind:'site',depth:lift>.06?Infinity:depth(pad.x,pad.y)+.4,paint:c=>window.FairHelicopter.draw(c,sx,sy-2-way.height-(lift?Math.sin(this.worldTime/190)*1.2:0),{heading:way.heading+q,lean:way.lean,speed:lift?1:heli.idle,spin:lift?this.worldTime/230:heli.idle*heli.idle*2.4,blink:this.worldTime%900<180})});
        if(heli.vip){
          // The visitor steps down, walks to dry ground beside the pad, has a look round and walks back for the flight home.
          const spot=A.padSpot(s,pad);
          const from={x:pad.x+.25,y:pad.y+.75},far=Math.hypot(spot.x-from.x,spot.y-from.y),TAKES=5,k=Math.max(0,Math.min(1,heli.out/TAKES,heli.left/TAKES)),going=heli.left<TAKES,x=from.x+(spot.x-from.x)*k,y=from.y+(spot.y-from.y)*k,star=heli.star&&window.FairStars[heli.star],along=Math.atan2(spot.y-from.y,spot.x-from.x)+(going?Math.PI:0);
          const cheering=star&&!heli.play&&star.cheer!=='none'&&heli.out>6.2&&heli.out<9.4,anim=k<1?{action:'walk',carry:false,amp:Math.min(1,k*8+.2,(1-k)*8+.2),heading:along+q,phase:k*far*(going?-1:1)/.7}:cheering?{action:'cheer',heading:.6,phase:(heli.out-6.2)/3.2}:star?{action:'walk',amp:0,carry:false,heading:.6+Math.sin(this.worldTime/2600)*.5,phase:0}:{action:'rest',heading:.8,phase:this.worldTime/2600%1,carry:false,bag:true};
          items.push({x,y,kind:star?'star':'vip',scale:window.FairMotion.guestScale,variant:0,depth:Math.max(depth(x,y),depth(pad.x,pad.y)+.5)+.1,anim:star?{...anim,star:heli.star}:anim});
          if(heli.says)this.vipQuote={x,y,text:heli.says};
        }
      }
      this.guestHits=[];this.bubbleHit=null;let thinker=null,observer=null;const said={},spots={};
      const thoughtId=!s.night&&!r&&!ed.hole&&s.guests.length&&this.worldTime%8000<5200?s.guests[(Math.floor(this.worldTime/8000)+1)%s.guests.length].id:-1;
      for(const g of !s.night?s.guests:shut?[]:G.goingHome){
        const pose=M.guestAt(g,s,G.phaseProgress,this.worldTime);if(!pose)continue;
        const gp=ground(pose.x,pose.y),sx=gp.x*cam.scale+cam.tx,sy=gp.y*cam.scale+cam.ty;
        if(pose.ball&&!s.night)addBall(pose.ball,.72,g.phase==='rangePractice'&&g.practice?depth(g.practice.range.x,g.practice.range.y)+2.1:undefined);
        if(sx < -24*cam.scale||sx>w+24*cam.scale||sy < -9*cam.scale||sy>h+33*cam.scale)continue;
        const riding=pose.action==='ride';
        if(g.eventId&&!s.night){this.ring(c,gp.x,gp.y+1,riding?8:5,'#80643a');this.ring(c,gp.x,gp.y,riding?8:5,'#ffdb79')}
        // A visiting star out on the course: their own look, a celebration after a good hole, and their lines always show.
        const t0=s.day*1440+s.minutes+G.minuteProgress,joy=g.star&&g.cheer&&t0<g.cheer.until&&t0>=g.cheer.from;
        if(joy){pose.action='cheer';pose.phase=Math.min(.99,(t0-g.cheer.from)/(g.cheer.until-g.cheer.from));pose.heading=.6-turn*Math.PI/2}
        if(g.star&&pose.action==='rest'){pose.action='walk';pose.amp=0;pose.phase=0}
        // Whoever the camera is following is never too quiet: their lines show when they say them.
        if(g.id===this.followed){const own=window.FairRegulars.live(g,s.day*1440+s.minutes)||G.chatter.live(g)||G.feedback.liveShotRemark(g);if(own?.text)this.vipQuote={x:pose.x,y:pose.y,text:own.text}}
        if(g.star&&G.chatter.live(g))this.vipQuote={x:pose.x,y:pose.y,text:G.chatter.live(g).text};
        const react=!riding&&(pose.action==='rest'||pose.action==='address')?G.chatter.pose(g):null;
        const facing=react?.target?Math.atan2(react.target.y-pose.y,react.target.x-pose.x):pose.heading;
        if(react)pose.action='rest';
        items.push({x:pose.x,y:pose.y,kind:riding?'cart':g.star?'star':'golfer',regular:g.regular,prop:g.preShot?.type,gesture:react?.kind,variant:g.variant,scale:M.guestScale,depth:g.phase==='rangePractice'&&g.practice?depth(g.practice.range.x,g.practice.range.y)+2:depth(pose.x,pose.y)+.04,anim:{...pose,heading:facing+turn*Math.PI/2,...(g.caddie||g.star&&!g.swings&&pose.action==='walk'&&!pose.amp?{carry:false,bag:false}:{}),...(g.star?{star:g.star}:{})}});
        if(g.caddie&&!riding&&!(g.phase||'').startsWith('range')&&!(g.phase||'').startsWith('putt')){
          // Links caddies walk a step behind and to the side, then stand off the golfer's shoulder for shots.
          // While the golfer settles in, the caddie walks around their side from a step behind to the spot
          // across the ball. Worked out from the way the golfer's body faces, so nothing jumps when the setup starts.
          const k=pose.settle??(pose.action==='walk'?0:1),ease=k*k*(3-2*k),hand=pose.lefty?-1:1,moving=k<1;
          const F=pose.action==='walk'?(pose.heading||0):(pose.heading||0)+hand*Math.PI/2;
          const a=(2.51+(.17-2.51)*ease)*hand,r=.68+(.86-.68)*ease;
          const cx=pose.x+Math.cos(F+a)*r,cy=pose.y+Math.sin(F+a)*r;
          const toGolfer=Math.atan2(pose.y-cy,pose.x-cx),tangent=F+a-hand*Math.PI/2;
          const turnTo=(x,y,t)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*t;
          const look=k===0?F:turnTo(tangent,toGolfer,Math.max(0,Math.min(1,(k-.7)/.3)));
          // At a full shot the caddie sets the bag down; on the green it stays on the shoulder.
          const putt=pose.club==='putter'||g.phase==='putt';
          const anim=moving||putt?{action:'walk',amp:moving?(pose.action==='walk'&&k===0?(pose.amp??1):.25):0,heading:look+turn*Math.PI/2,phase:(pose.phase||0)+.5}
            :{action:'rest',bag:true,heading:look+turn*Math.PI/2,phase:0};
          items.push({x:cx,y:cy,kind:'caddie',variant:(g.variant+5)%12,scale:M.guestScale,depth:depth(cx,cy)+.04,anim});
        }
        this.guestHits.push({x:sx,y:sy-7*cam.scale,w:Math.max(7,cam.scale*(riding?9:5)),h:Math.max(9,cam.scale*9),g});
        if(g.id===thoughtId)thinker={g,p:gp};
        if(!r&&!ed.hole&&!s.night&&!g.star){
          const shot=G.feedback.liveShotRemark(g),landmark=G.feedback.liveRemark(g),damage=G.feedback.liveDamageRemark(g);
          const drone=g.droneDeliveredUntil>=s.day*1440+s.minutes;
          const regular=window.FairRegulars.live(g,s.day*1440+s.minutes),chat=G.chatter.live(g);
          const text=damage?.text||chat?.text||regular?.text||shot?.text||landmark||(drone?G.thought(g).text:null);
          const until=damage?.until||chat?.until||regular?.until||shot?.until||(landmark?g.landmarkMoment.until:g.droneDeliveredUntil);
          const priority=damage?3:chat?2.5:regular?2:shot?1:0;
          spots[g.id]={g,p:gp};
          if(text){said[g.id]=text;if(!observer||priority>observer.priority||(priority===observer.priority&&until>observer.until))observer={g,p:gp,until,priority,text}}
        }
      }
      // Closing time: golfers and carts head home, and nobody's out until morning.
      if(s.night){const gone=new Set(['golfer','star','caddie','beverageCart','runner','marshal','airborne']);items=items.filter(i=>{if(!gone.has(i.kind)&&!(i.kind==='cart'&&i.anim))return true;i.fade=home;return home>0})}
      // Existing coverage only near the cursor, fading out, so picking scenery doesn't wash the whole course in blue.
      if(!r&&!ed.hole&&!ed.pan&&ed.armed&&this.hover&&A.tools[ed.tool]?.tab==='scenery'&&!['erase','restroom'].includes(ed.tool)){
        c.save();const hx=this.hover.x,hy=this.hover.y,R=7;
        for(const p of G.feedback.survey.existingCoverage(ed.tool).values()){
          const d=Math.hypot(p.x-hx,p.y-hy);if(d>R)continue;
          c.globalAlpha=Math.max(0,1-d/R)*.8;paintCoverageTile(c,p,'rgba(94,187,251,.42)','rgba(48,92,134,.35)');
        }
        c.restore();
      }
      if(!r&&this.hover&&A.valid(this.hover.x,this.hover.y)&&!ed.pan&&(ed.armed||ed.hole)){
        if(!ed.hole){c.save();drawCoverage(c,this.hover,ed.tool);c.restore()}
        let col=ed.tool!=='mow'&&A.protectedArea(s,this.hover.x,this.hover.y)?'#b87754':ed.hole?'#ffc880':'#f4f4ae';
        const span=ed.hole||ed.tab==='scenery'?1:ed.brush;
        const footprint=!ed.hole&&A.amenities[ed.tool]?A.amenityCells(ed.tool,this.hover.x,this.hover.y):A.brushCells(this.hover.x,this.hover.y,span);
        if(!ed.hole&&A.amenities[ed.tool]&&(!G.amenityStatus(ed.tool).unlocked||
          footprint.some(p=>!A.valid(p.x,p.y)||A.protectedArea(s,p.x,p.y)||['water','green','tee'].includes(A.material(s,p.x,p.y)))))col='#dc765c';
        for(const pt of footprint){
          if(!A.valid(pt.x,pt.y))continue;
          diamond(c,pt.x,pt.y,'rgba(255,245,171,.26)',true);diamond(c,pt.x,pt.y,col);
        }
        if((A.tools[ed.tool]?.prop||A.tools[ed.tool]?.tab==='scenery')&&ed.tool!=='erase'&&!ed.hole){
          items.push({x:Math.floor(this.hover.x)+.5,y:Math.floor(this.hover.y)+.5,kind:ed.tool,scale:1,variant:1,depth:Infinity,ghost:true})
        }
      }
      if(!r)for(const b of A.homeBases())this.homeRing(c,p=>ground(p.x,p.y),cam.scale,b);
      if(ed.draft){
        const t=ground(ed.draft.x,ed.draft.y);
        this.routeRing(c);
        art.draw(c,'tee',t.x,t.y,1,0);
        if(ed.bend){
          this.dots(c,ed.draft,ed.bend,'#fbec9e');
          const b=ground(ed.bend.x,ed.bend.y);c.fillStyle='#fff3cc';c.beginPath();c.arc(b.x,b.y,5,0,Math.PI*2);c.fill();c.fillStyle='#ae653c';c.beginPath();c.arc(b.x,b.y,3.2,0,Math.PI*2);c.fill();
        }
        if(ed.pin){
          // Grounds-crew route preview: an orange dashed line to the proposed green.
          this.dots(c,ed.bend||ed.draft,ed.pin,'#f08a3c');
          const g=ground(ed.pin.x,ed.pin.y);c.strokeStyle='#f08a3c';c.lineWidth=2;c.beginPath();c.ellipse(g.x,g.y,9,4.5,0,0,Math.PI*2);c.stroke();
          art.draw(c,'flag',g.x,g.y,1,1);
        }else if(this.hover)this.dots(c,ed.bend||ed.draft,this.hover,'#fbec9e');
      }
      if(r){
        const q=ground(r.ball.x,r.ball.y);
        if(!this.flight&&r.status==='aim'){
          const aim=G.projected();if(aim.path){let prev=r.ball;for(const q of aim.path){this.dots(c,prev,q,'#fff5c6');prev=q}}else this.dots(c,r.ball,aim,'#fff5c6');if(aim.rollTo&&aim.roll>.05)this.dots(c,aim,aim.rollTo,'#ffe08a');this.target(c,aim.rollTo&&aim.roll>.05?aim.rollTo:aim,'#fff5c6');
        }
        const pose=this.playerPose(r,now);
        // Yours: an orange ring under the ball, wherever it is, and a bobbing marker over your golfer.
        if(pose.ball&&r.status!=='holed'){const b=ground(pose.ball.x,pose.ball.y),k=calm?.matches?0:Math.sin(now/260)*.9;this.ring(c,b.x,b.y+1,7.5+k,'#5a2c05');this.ring(c,b.x,b.y,7.5+k,'#ffb13d')}
        if(!this.snapshotting){const m=ground(pose.x,pose.y);items.push({x:pose.x,y:pose.y,kind:'you',px:m.x,py:m.y-28-(calm?.matches?0:Math.abs(Math.sin(now/340))*4),depth:1e6})}
        items.push({x:pose.x,y:pose.y,kind:'golfer',scale:M.playerScale,variant:4,anim:{...pose,heading:pose.heading+turn*Math.PI/2,...(A.own()?.caddie?{carry:false,bag:false}:{})},depth:depth(pose.x,pose.y)+.06});
        if(A.own()?.caddie)items.push(this.looper(pose,r,now));
        addBall(pose.ball,1.05);
      }else{
        this.flight=null;this.approach=null;
      }
      items.sort((a,b)=>a.depth-b.depth);
      // On a signature course, trees, houses and the clubhouse standing in front of the player, the ball or the flag fade so you can see past them.
      const clear=A.own()&&r&&s.holes[r.hole]?[ground(r.ball.x,r.ball.y),ground(s.holes[r.hole].pin.x,s.holes[r.hole].pin.y)]:window.FairFinale?.onStage(this,ground)||null;
      for(const item of items){
        const p=ground(item.x,item.y);if(item.ghost)c.globalAlpha=.64;if(item.fade!=null)c.globalAlpha=item.fade;art.vacant(shut&&!!A.amenities[item.kind]);
        let veil=this.site?.veil?.(item,depth)??1;
        if(clear&&item.projected&&TALL.has(item.kind)&&clear.some(q=>Math.abs(p.x-q.x)<(q.wide||11)&&p.y>q.y&&p.y-q.y<56*(item.scale||1)))veil=clear[0].wide?.14:.3;if(clear&&item.kind==='clubhouse'&&Math.abs(p.x-clear[0].x)<52&&p.y>clear[0].y&&p.y-clear[0].y<62)veil=.38;if(veil<1)c.globalAlpha=veil;
        if(item.kind.startsWith('incident-'))window.FairDisasterView.actor(c,p,item,art,line);
        else if(item.kind==='wildlife')window.FairAnimals.wild(c,p,item);
        else if(item.kind==='site')item.paint(c,p);
        else if(item.kind==='away')item.paint(c,p,this.worldTime,turn);
        else if(item.kind==='you')youMark(c,Math.round(item.px),Math.round(item.py));
        else if(item.kind==='vines')vines(c,p);
        else if(item.kind==='mower')window.FairMower.draw(c,p,this.mowing,performance.now(),ground,turn,s.terrain==='links');
        else if(item.kind==='airborne'){
          const x=Math.round(p.x),y=Math.round(p.y-item.height);
          c.fillStyle='#738574';c.fillRect(x-item.scale,y-1.6*item.scale,2.7*item.scale,2.1*item.scale);
          c.fillStyle='#fffce2';c.fillRect(x-item.scale,y-2.2*item.scale,2.1*item.scale,1.8*item.scale);
        }else if(item.kind==='runner'){
          // Maya on foot with a shoulder cooler on the walked links.
          art.draw(c,'golfer',p.x,p.y,item.scale,5,{action:'walk',amp:item.amp,carry:false,heading:item.heading,phase:item.phase});
          const x=Math.round(p.x),y=Math.round(p.y);
          c.fillStyle='#1f5f8b';c.fillRect(x+2,y-11,5,4);c.fillStyle='#e9f1f4';c.fillRect(x+2,y-12,5,1);c.fillStyle='#5a3b26';c.fillRect(x+1,y-16,1,5);
        }else if(item.kind==='marshal'){
          art.draw(c,'golfer',p.x,p.y,item.scale,6,{action:'rest',heading:turn*Math.PI/2,phase:0});
          c.fillStyle='#f4c36c';c.fillRect(Math.round(p.x)-2,Math.round(p.y)-20,5,5);
          c.fillStyle='#294537';c.fillRect(Math.round(p.x),Math.round(p.y)-19,1,3);
        }else if(item.kind==='drone'){
          art.draw(c,'drone',p.x,p.y-item.height,item.scale,item.variant,Math.floor(this.worldTime/65));
        }else if(item.kind==='cart'&&!item.anim){
          art.draw(c,'cart',p.x,p.y,item.scale,item.variant,{action:'park',heading:.25+(item.variant%3)*.65+turn*Math.PI/2,phase:0});
        }else if(item.mirror){
          c.save();c.translate(Math.round(p.x),0);c.scale(-1,1);art.draw(c,item.kind,0,p.y+(item.dy||0),item.scale,item.variant||0,item.anim||Math.floor(this.worldTime/180));c.restore();
        }else if(this.windy&&art.sways(item.kind)){art.sway(c,item.kind,p.x+(item.dx||0),p.y+(item.dy||0),item.scale,item.variant||0,this.leanAt(item));
        }else art.draw(c,item.kind,p.x+(item.dx||0),p.y+(item.dy||0),item.scale,item.variant||0,item.anim||Math.floor(this.worldTime/180));
        if(item.kind==='golfer'){guestAccessory(c,p,item);if(item.gesture)guestGesture(c,p,item,this.worldTime)}
        if(item.ghost||veil<1||item.fade!=null)c.globalAlpha=1;
      }
      art.vacant(false);
      if(window.FairEggs&&!this.snapshotting)try{window.FairEggs.render(c,ground,this.worldTime)}catch(e){console.error(e)}
      if(onAir&&flies&&!this.snapshotting)try{window.FairBroadcast.blimp(G,c,air);if(!r&&!ed.hole&&!this.vipQuote)this.vipQuote=window.FairBroadcast.quote(G,air)}catch(e){console.error(e)}
      if(night)try{window.FairNight.draw(c,G,this,cam,ground,now)}catch(e){console.error(e)}
      for(const hole of s.holes){
        if(this.site?.hides(hole))continue;
        const p=ground(hole.pin.x,hole.pin.y);
        numberTag(c,p.x+5,p.y-17,hole.id,!!r&&hole.id===s.holes[r.hole].id);
        if(G.disasters.closed(hole.id)&&G.building!==hole.id){
          c.fillStyle='#a54431';c.fillRect(p.x+20,p.y-16,7,7);
          line(c,p.x+22,p.y-14,p.x+25,p.y-11,'#fff2d1');line(c,p.x+25,p.y-14,p.x+22,p.y-11,'#fff2d1');
        }
      }
      if(this.feedbackSpot&&now<this.feedbackSpot.until){
        const at=ground(this.feedbackSpot.x,this.feedbackSpot.y);
        this.ring(c,at.x,at.y,10,'#294833');this.ring(c,at.x,at.y-1,10,'#ffe190');
        const k=Math.round(Math.sin(now/260)*1.5);line(c,at.x-3,at.y-9+k,at.x,at.y-6+k,'#704c2c');line(c,at.x,at.y-6+k,at.x+3,at.y-9+k,'#704c2c');
      }
      observer=this.paceQuote(observer,said,spots,this.vipQuote||r||ed.hole||this.site||this.works.some(w=>w.quote()));
      thinker=observer||thinker;
      if(this.snapshotting||window.FairTour?.active?.()){thinker=null;observer=null}
      if(thinker){
        const t=bubble(c,thinker.p,G.thought(thinker.g).icon);
        this.bubbleHit={x:t.x*cam.scale+cam.tx,y:t.y*cam.scale+cam.ty,w:Math.max(9,cam.scale*8),h:Math.max(8,cam.scale*6),g:thinker.g};
      }
      c.restore();
      const vipLine=!this.snapshotting&&!window.FairTour?.active?.()&&!this.site&&this.vipQuote;
      if(vipLine){const v=ground(vipLine.x,vipLine.y);drawGolferQuote(c,{x:v.x*cam.scale+cam.tx,y:(v.y-20)*cam.scale+cam.ty},null,vipLine.text,w,h)}
      let crewLine=!this.snapshotting&&this.site?.quote();if(!crewLine&&!this.snapshotting&&!window.FairTour?.active?.())for(const w of this.works)if(crewLine=w.quote())break;
      if(!crewLine&&night&&!r&&!this.site&&!window.FairTour?.active?.()){const q=window.FairGuard.quote(s);if(q)crewLine={p:ground(q.p.x,q.p.y),text:q.text}}
      if(!r&&!this.snapshotting&&!this.site&&!window.FairTour?.active?.())for(const w of this.works)w.board(c,cam);
      if(crewLine)drawGolferQuote(c,{x:crewLine.p.x*cam.scale+cam.tx,y:(crewLine.p.y-18)*cam.scale+cam.ty},null,crewLine.text,w,h);
      if(observer){
        this.bubbleHit.quote=drawGolferQuote(c,this.bubbleHit,observer.g,observer.text,w,h);
      }
      if(this.hover&&!ed.hole&&!r&&!ed.pan&&ed.armed&&ed.tool==='path'&&A.valid(this.hover.x,this.hover.y)){
        const q=G.pathQuote(this.hover.x,this.hover.y,ed.brush),v=this.forScreen(this.hover);
        const text=q.tiles?(q.bridges?q.bridges+' bridge'+(q.bridges===1?'':'s')+(q.tiles>q.bridges?' + '+(q.tiles-q.bridges)+' path':''):'Cart path')+' · '+G.money(q.cost):'Already paved';
        c.save();c.font='bold 13px sans-serif';
        const width=c.measureText(text).width+16,x=A.clamp(v.x+14,4,w-width-4),y=A.clamp(v.y-28,4,h-28);
        c.fillStyle=q.cost>s.cash?'#914b39':'#284b37';c.fillRect(x,y,width,24);
        c.fillStyle='#fff3cc';c.fillText(text,x+8,y+16);c.restore();
      }
      if(ed.hole&&!r)for(const b of A.homeBases()){const v=this.forScreen(b);this.homeTag(c,{x:v.x,y:v.y+46*cam.scale},w,b)}
      const routeEnd=ed.pin||this.hover;
      if(routeEnd&&ed.hole&&!r&&A.valid(routeEnd.x,routeEnd.y)&&ed.draft){
        const v=this.forScreen(routeEnd),yd=Math.round(G.lineYards(ed.bend?[ed.draft,ed.bend,routeEnd]:[ed.draft,routeEnd]));
        const ck=ed.pin&&G.checkHole?G.checkHole(ed.draft,ed.pin,ed.redo,ed.bend):null,bad=ck&&!ck.ok&&ck.kind!=='cash';
        const lim=this.routeLimit(),near=!ed.pin&&A.distance(lim.at,routeEnd)<lim.r;
        const label=bad&&ck.kind==='short'||near?yd+' yd · too short':yd+' yd';
        const notes=ck?.ok?G.routeNotes(ed.draft,ed.pin,ed.redo,ed.bend):null;
        // Where this route crosses another hole's line.
        for(const x of notes?.points||[]){const m=this.forScreen(x);for(const [col,l] of [['#4a2205',6],['#ffc24d',3]]){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(m.x-7,m.y-5);c.lineTo(m.x+7,m.y+5);c.moveTo(m.x+7,m.y-5);c.lineTo(m.x-7,m.y+5);c.stroke()}}
        c.font='bold 13px monospace';const w=Math.ceil(c.measureText(label).width)+12;
        c.fillStyle=bad||near?'#9b3a24':notes?.notes.length?'#8a5410':notes?.home?'#1d4a6e':'#234b39';c.fillRect(v.x+11,v.y-23,w,20);c.fillStyle='#f9f3ce';c.fillText(label,v.x+17,v.y-9);
      }
      art.zoom(null);
    }
    dots(c,from,to,color){if(to)aimDots(c,ground(from.x,from.y),ground(to.x,to.y),color)}
    ring(c,x,y,r,col){aimRing(c,x,y,r,col)}
    target(c,pt,color){if(pt)aimTarget(c,ground(pt.x,pt.y),color)}
  }
  // The aiming marks, from points already on screen, so the practice hole draws the very same ones.
  function aimDots(c,a,b,color){
      const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/6);
      for(let i=1;i<n;i++){const t=i/n,x=Math.round(a.x+(b.x-a.x)*t),y=Math.round(a.y+(b.y-a.y)*t);c.fillStyle='#5b7856';c.fillRect(x,y,2,2);c.fillStyle=color;c.fillRect(x,y-1,2,2)}
    }
  function aimRing(c,x,y,r,col){
    const v=[[x-r,y],[x-r/2,y-3],[x+r/2,y-3],[x+r,y],[x+r/2,y+3],[x-r/2,y+3]];
    for(let i=0;i<6;i++)line(c,...v[i],...v[(i+1)%6],col);
  }
  function aimTarget(c,p,color){aimRing(c,p.x,p.y,5,color);line(c,p.x-2,p.y,p.x+2,p.y,'#5a784c');line(c,p.x,p.y-2,p.x,p.y+1,'#fff6bd')}
  // The course's own paint, for the practice hole and Gus's welcome (practice.js).
  // The sand station from the empty bottle story, and a candidate's sign.
  const px1=(c,p,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(p.x)+x,Math.round(p.y)+y,w,h)};
  function sandBox(c,p){px1(c,p,-5,-1,12,3,'#294e4533');px1(c,p,-5,-8,10,8,'#8a5a2f');px1(c,p,-5,-8,10,2,'#c08a4e');px1(c,p,-4,-7,8,1,'#efd9a2');px1(c,p,3,-6,2,6,'#6d4522');px1(c,p,-1,-17,1,9,'#6d4522');px1(c,p,-4,-20,8,5,'#f4efdc');px1(c,p,-3,-18,6,1,'#b08d53')}
  function voteSign(c,p){px1(c,p,0,-12,1,12,'#6d4522');px1(c,p,-9,-21,19,10,'#1f3a6a');px1(c,p,-8,-20,17,8,'#2f5a94');
    const F={V:'101101101101010',O:'111101101101111',T:'111010010010010',E:'111100110100111'};[...'VOTE'].forEach((ch,n)=>[...F[ch]].forEach((b,i)=>{if(b==='1')px1(c,p,-7+n*4+i%3,-19+Math.floor(i/3),1,1,'#ffe88a')}))}
  window.FairPaint={dots:aimDots,ring:aimRing,target:aimTarget,youMark,palette,bayer,rgb,line,cloud,quote:(c,p,text,w,h)=>drawGolferQuote(c,p,null,text,w,h)};
  window.CourseView=CourseView;
})();
