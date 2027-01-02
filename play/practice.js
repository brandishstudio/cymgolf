(window.FairBuild||={})['practice.js']='sig200';
/* CymGolf practice hole: a 30-second hands-on intro before a new game.
   Swing once into the rough, paint a fairway, swing again and land on it.
   It's a small hand-laid course painted with the game's own colors, grass, sky and speech bubbles
   (FairPaint in view.js), at the same tile size and proportions as the real map. Gus's welcome
   screen (story.js) uses the same land as its backdrop, so nothing jumps between the two.
   The swing is a real round's: the player's stroke and ball flight (FairMotion), the aiming dots, ring and marker
   (FairPaint), the swing meter and its timing (FairSwing in ui.js) and the recorded sounds. */
(() => {
  'use strict';
  const TW=22,TH=11,ROW=2.5;                     // the course's tile size, and the hole's center row
  const LAND={x0:-7,x1:20,y0:-7,y1:12};
  const TEE={x:1.3,y:ROW},PIN={x:11.2,y:ROW},BALL0={x:1.5,y:ROW,height:0};
  const GHOST=[];for(let x=4;x<=9;x++)for(let y=1;y<=4;y++)GHOST.push(x+','+y);
  const PROPS=[['oak',-1.6,-1.2,1],['pine',.6,-1.9,2],['birch',2.7,-1.1,1],['oak',5.2,-3.6,3],['pine',3.6,-4.4,0],['pine',7.4,-4.3,2],['oak',9.6,-3.9,0],['birch',11.9,-1.4,2],['pine',13.4,-3.4,1],['pine',14.6,-4.6,3],['oak',14.9,1.1,2],['birch',15.3,4,1],
    ['pine',-3.4,.6,3],['oak',-4.7,3.2,0],['pine',-3.1,4.6,1],['birch',-1.4,5.2,2],['oak',.2,7.1,1],['pine',-4.6,8.2,2],['oak',-2.4,9.8,3],['pine',1.2,10.6,0],['birch',8.6,10.2,1],['oak',10.6,9.7,2],['pine',12.4,8,3],['pine',12.8,10.4,1],['oak',13.9,6.4,0],['birch',15.6,8.6,2],['pine',17.3,7,2],['oak',17.7,2.4,3],['pine',18.6,-.8,0],['oak',17.4,-3.9,1],['pine',-5.6,-3.4,1],['oak',-2.9,-5,2],['birch',.4,-5.4,0],['pine',10.8,-5.6,2],
    ['hawthorn',3.4,.1,1],['bush',12.9,4.9,1],['bush',6.6,-.6,2],['bush',2.4,5.3,0],['rock',-2,2.2,1],['rock',13.7,-.6,2],['flowers',-.6,.4,0],['flowers',8.7,5.9,1],['flowers',9.7,6.2,2],['flowers',4.7,-1.3,1],['flowers',14.1,3,0],['reeds',3.1,7.1,1],['reeds',7,8.7,2],['reeds',2.6,9.2,0]];
  // Shrubs in the rough where the first ball finishes. Painting a tile clears its shrub, so the closing line is true.
  const SHRUBS=[['bush',5.6,2.1,1],['bush',6.5,4.4,2],['bush',7.5,3.4,0],['bush',8.4,1.6,2],['bush',6.4,2.7,0],['bush',8.6,4.2,1]];
  // Where the player aims each time: short of the shrubs, then onto the new fairway with a run to the green.
  const AIM=[{x:6.7,y:ROW+.75},{x:7.7,y:ROW}],REST=second=>second?{x:PIN.x-.55,y:ROW+.15}:null;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>t*t*(3-2*t);
  function hash(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296}

  let dlg,canvas,ctx,hint,meterEl,dot,btn,skip,done=null,raf=0;
  let st;  // state

  function reset(){
    st={step:'swing1',painted:new Set(),meter:null,shot:null,ball:{...BALL0},flight:null,rest:null,bubble:null,painting:false,t0:performance.now(),hover:null};
  }
  function build(){
    dlg=document.createElement('dialog');dlg.id='practice';dlg.className='practice';dlg.setAttribute('aria-label','Practice hole');
    dlg.innerHTML='<canvas aria-label="A practice golf hole"></canvas><div class="pr-top"><b>Practice hole</b><button class="pr-skip" data-pr="skip">Skip</button></div>'+
      '<div class="pr-bottom"><p class="pr-hint" aria-live="polite"></p>'+
      '<div class="pr-meter swing-meter" hidden><span class="pr-dot"></span></div>'+
      '<button class="primary yellow pr-go" data-pr="go">Start swing</button></div>';
    document.body.appendChild(dlg);
    canvas=dlg.querySelector('canvas');ctx=canvas.getContext('2d');hint=dlg.querySelector('.pr-hint');
    meterEl=dlg.querySelector('.pr-meter');dot=dlg.querySelector('.pr-dot');btn=dlg.querySelector('.pr-go');skip=dlg.querySelector('.pr-skip');
    dlg.addEventListener('cancel',e=>e.preventDefault());
    dlg.addEventListener('click',e=>{const b=e.target.closest('[data-pr]');if(!b)return;
      if(b.dataset.pr==='skip'){window.FairSound?.('click');finish()}else go()});
    canvas.addEventListener('pointerdown',e=>{
      if(st.step==='paint'){st.painting=true;st.built=false;st.strokeStart=st.painted.size;st.down={x:e.clientX,y:e.clientY,moved:0};canvas.setPointerCapture(e.pointerId);paintAt(e)}
      else if(st.step==='swing1'||st.step==='swing2')go();
    });
    canvas.addEventListener('pointermove',e=>{if(st.step==='paint'){st.hover=tileAt(e);if(st.painting){paintAt(e);if(st.down)st.down.moved=Math.max(st.down.moved,Math.hypot(e.clientX-st.down.x,e.clientY-st.down.y))}}});
    // A tap or click that paints next to nothing gets a quick demo of the drag over a few tiles.
    const up=()=>{if(st.painting&&st.step==='paint'&&(st.down?.moved||0)<14){st.demoUntil=performance.now()+2200;setHint(coarse()?'Keep your finger down and drag across the outlined tiles.':'Hold the mouse button and drag across the outlined tiles.')}st.painting=false};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
    window.addEventListener('keydown',e=>{if(dlg.open&&e.key===' '&&(st.step==='swing1'||st.step==='swing2')){e.preventDefault();if(!e.repeat)go()}});
  }

  // --- layout ---
  let view={k:1,ox:0,oy:0,w:0,h:0,dpr:1};
  // Whole device pixels per course pixel, so the art stays crisp, with the hole centered in the open space.
  function frameOn(cv,top,bottom){
    const box=cv.getBoundingClientRect(),dpr=Math.min(3,window.devicePixelRatio||1),w=Math.max(200,box.width),h=Math.max(160,box.height);
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    const open=Math.max(140,h-top-bottom),k=Math.max(1,Math.floor(Math.min(w/138,open/112,4.5)*dpr)),c=iso(6.25,ROW);
    return {k,w:cv.width,h:cv.height,dpr,ox:Math.round(cv.width/2-c.x*k),oy:Math.round((top+open/2)*dpr-(c.y-14)*k)};
  }
  function layout(){const low=dlg.clientHeight<=480;view=frameOn(canvas,low?20:dlg.querySelector('.pr-top').offsetHeight,low?20:dlg.querySelector('.pr-bottom').offsetHeight+16)}
  const iso=(x,y,z=0)=>({x:(x-y)*TW/2,y:(x+y)*TH/2-z});
  function tileAt(e){
    const r=canvas.getBoundingClientRect(),px=((e.clientX-r.left)*view.dpr-view.ox)/view.k,py=((e.clientY-r.top)*view.dpr-view.oy)/view.k;
    const a=px/(TW/2),b=py/(TH/2);return {x:Math.floor((a+b)/2),y:Math.floor((b-a)/2)};
  }
  function paintAt(e){
    const t=tileAt(e),near=[[0,0],[1,0],[0,1],[-1,0],[0,-1]];   // a forgiving brush
    for(const [dx,dy] of near){const key=(t.x+dx)+','+(t.y+dy);if(GHOST.includes(key)&&!st.painted.has(key)){st.painted.add(key);clear(key)}}
    if(st.painted.size>=GHOST.length*.6&&st.step==='paint'){
      st.step='filling';st.fillAt=performance.now();setHint('Nice. That\u2019s a fairway.');
      setTimeout(()=>{GHOST.forEach(k=>st.painted.add(k));st.step='swing2';st.bubble=null;setHint('Now swing again.');showButton(true)},700);
    }
  }

  // As on the course: the building sound once as a stroke starts, not for every tile. A shrub that goes rustles.
  function clear(key){const shrub=SHRUBS.some(([,x,y])=>Math.floor(x)+','+Math.floor(y)===key);if(shrub&&window.FairEggs?.placed('bush'))st.built=true;else if(!st.built){st.built=true;window.FairSound?.('build')}}
  const coarse=()=>window.matchMedia('(pointer: coarse)').matches;
  const PAINT_HINT=()=>(coarse()?'Drag':'Drag')+' across the outlined tiles to paint a fairway.';
  // --- flow ---
  // With nothing to say or press (the ball is in the air), the panel steps aside.
  const quiet=()=>dlg.querySelector('.pr-bottom').classList.toggle('quiet',!hint.textContent&&btn.hidden);
  function setHint(t){hint.textContent=t;quiet()}
  function showButton(on,label='Start swing'){btn.hidden=!on;btn.textContent=label;quiet()}
  const second=()=>/2$/.test(st.step),aimed=()=>AIM[second()?1:0];
  function go(){
    if(st.step==='done'){window.FairSound?.('click');finish();return}
    if(st.step!=='swing1'&&st.step!=='swing2')return;
    const M=window.FairMotion,now=performance.now();
    if(st.meter===null){st.meter=now;st.bubble=null;meterEl.hidden=false;setHint((coarse()?'Tap':'Select')+' Strike ball when the marker reaches the green zone.');btn.textContent='Strike ball';return}
    const p=meterPos(now),good=Math.abs(p-.5)<window.FairSwing.half(),windup=M.backswing(now-st.meter,'iron');st.meter=null;meterEl.hidden=true;btn.hidden=true;setHint('');
    const two=second(),bend=good?0:(p<.5?-.5:.5),aim=aimed();
    st.step=two?'flight2':'flight1';
    // First shot finds the rough in the middle; the second lands on the new fairway and runs to the green.
    const land=two?{x:aim.x,y:aim.y+bend*.4}:{x:aim.x,y:aim.y+bend*.5};
    const to=two?REST(true):{x:land.x+.35,y:land.y+.05};
    st.flight=M.launch({from:{...st.ball},aim,land,to,club:'iron',curve:0},now,windup);
  }
  function meterPos(now){return 1-Math.abs(((now-st.meter)/window.FairSwing.sweep())%2-1)}
  function landed(){
    if(st.step==='flight1'){
      st.step='paint';setHint(PAINT_HINT());
      st.bubble={text:'Ugh, the rough.',until:performance.now()+2600};
      setTimeout(()=>{st.ball={...BALL0}},1400);
    }else{
      st.step='done';st.bubble={text:'Same swing. Considerably less shrubbery.',until:Infinity};
      setHint('Your turn. Build the real one.');showButton(true,'Build my course');btn.focus();
      if(!window.FairEggs?.crowd('clap'))window.FairSound?.('award');
    }
  }

  // --- the land ---
  const oval=(x,y,cx,cy,rx,ry,wob=.07)=>((x-cx)/rx)**2+((y-cy)/ry)**2<(1+wob*Math.sin(x*2.3+y*1.9)+wob*Math.sin(y*3.1-x*1.4))**2;
  function ground(x,y){
    if(x<LAND.x0||y<LAND.y0||x>=LAND.x1||y>=LAND.y1)return '';
    if(oval(x,y,PIN.x,PIN.y,1.6,1.25,.04))return 'green';
    if(((x-TEE.x)/1.15)**4+((y-TEE.y)/.85)**4<1)return 'tee';
    if(oval(x,y,PIN.x,PIN.y,1.95,1.58,.05))return 'fringe';
    if(oval(x,y,10.3,5.2,1.35,.62)||oval(x,y,8.7,-.7,1.25,.6))return 'bunker';
    if(oval(x,y,5,8.3,2.9,1.45,.08))return 'water';
    if(Math.abs(y+2.75-.55*Math.sin(x*.42))<.3)return 'path';
    if(oval(x,y,16.6,-1.6,2.2,1.5,.12)||oval(x,y,-4.4,6.1,1.7,1.3,.12))return 'fescue';
    return 'rough';
  }
  // Painted tiles get the same rounded outside corners as fairway painted on the course.
  function painted(x,y,set){
    const i=Math.floor(x),j=Math.floor(y),has=(a,b)=>set.has(a+','+b);if(!has(i,j))return false;
    const u=x-i,v=y-j,sx=u<.5?-1:1,sy=v<.5?-1:1;if(has(i+sx,j)||has(i,j+sy))return true;
    const R=.47,dx=R-(sx<0?u:1-u),dy=R-(sy<0?v:1-v);return dx<=0||dy<=0||Math.hypot(dx,dy)<=R;
  }
  let land=null;
  function makeLand(){
    const RR=2,P=window.FairPaint,pal=P.palette,L=iso(LAND.x0,LAND.y1),R=iso(LAND.x1,LAND.y0),T=iso(LAND.x0,LAND.y0),B=iso(LAND.x1,LAND.y1),x0=L.x,y0=T.y-10,w=(R.x-L.x)*RR,h=(B.y-T.y+28)*RR;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d'),img=c.createImageData(w,h),base=new Array(w*h),spots=[];
    const at=(x,y)=>{const a=(x0+(x+.5)/RR)/(TW/2),b=(y0+(y+.5)/RR)/(TH/2);return [(a+b)/2,(b-a)/2]};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=at(x,y),i=y*w+x;base[i]=ground(p[0],p[1]);if(p[0]>3.4&&p[0]<10.6&&p[1]>.4&&p[1]<5.6)spots.push(i)}
    let set=new Set();const mat=i=>{const m=base[i];if(m!=='rough'||!set.size)return m;const p=at(i%w,Math.floor(i/w));return painted(p[0],p[1],set)?'fairway':m};
    // The course's own shading (paintChunk in view.js).
    function shade(i){
      const m=mat(i);if(!m){img.data[i*4+3]=0;return}
      const x=i%w,y=Math.floor(i/w),X=x0*RR+x+800,Y=y0*RR+y+800,di=(P.bayer(X,Y))*.5,p=at(x,y),s=pal[m],r=hash(X,Y),cl=hash(X>>3,(Y>>2)+900),u=mat(i-w),d=mat(i+w),l=mat(i-1),q=mat(i+1),edge=u!==m||d!==m||l!==m||q!==m;let col=s[0];
      if(m==='rough'){const f=Math.sin(p[0]*.75+p[1]*.41)*.6+Math.sin(p[1]*.87-p[0]*.43)*.57+Math.sin((X*.051+Y*.109)/RR)*.23+di;col=s[f>.74?3:f>.02?2:f>-.64?1:0];if(r>.958)col=s[4];if(r<.025&&cl>.56)col=s[5]}
      else if(m==='water'){const f=Math.sin((X*.048+Y*.094)/RR)+.55*Math.sin((X*.105-Y*.18)/RR)+di;col=s[f<-.55?2:f>.7?1:0];if((hash(X>>4,Y+77)>.952&&r>.07)||(r>.985&&cl>.6))col=s[3];if(u!==m)col='#648e6e';else if(mat(i-2*w)!==m)col='#83b89b';else if(d!==m||l!==m||q!==m)col='#a4d6b4';else if(mat(i+2*w)!==m&&r>.35)col='#91ccad'}
      else if(m==='bunker'){col=r>.955?s[4]:r<.045?s[1]:s[0];if(r<=.955){const rake=Math.sin((p[0]*2.1-p[1]*1.3)*3.1+Math.sin(p[1]*2))*.5;col=di<rake*.5-.3?s[1]:di>rake*.5+.38?s[2]:s[0]}if(u!==m)col='#989651';else if(mat(i-2*w)!==m)col='#b7a168';else if(d!==m)col=s[4]}
      else if(m==='path'){col=r<.075?s[1]:r>.96?s[4]:s[0];if(edge&&r<.79)col='#adb07b'}
      else if(m==='green'){const mow=Math.floor((p[0]+p[1]*.37)*1.75+di*.2)&1;col=s[mow?1:0];if(r>.975)col=mow?s[3]:s[1];if(edge)col='#9fca66'}
      else if(m==='fringe'){col=s[(Math.floor(p[0]*.84-p[1]*.65)&1)?0:1];if(r>.95)col=s[2]}
      else if(m==='fescue'){const f=Math.sin(p[0]*1.3+p[1]*.35)*.55+Math.sin(p[1]*1.1-p[0]*.5)*.45+(cl-.5)*.9;col=s[f>.6?2:f>-.1?1:0];if(r>.96)col=s[3];else if(r<.05)col='#8f8447'}
      else{const mow=Math.floor(p[0]*.73+p[1]*.64+di*.16)&1;col=s[mow?2:0];if(r>.966)col=s[mow?3:1]}
      const v=P.rgb(col);img.data[i*4]=v[0];img.data[i*4+1]=v[1];img.data[i*4+2]=v[2];img.data[i*4+3]=255;
    }
    for(let i=0;i<w*h;i++)shade(i);
    // Tufts, tall fescue and the cut edge of the property, as on the course.
    const over=document.createElement('canvas');over.width=w;over.height=h;const o=over.getContext('2d');
    // Each tuft and blade is as fine as the ones on the course, so these run on the double grid.
    const spot=(x,y)=>{const q=iso(x,y);return [Math.floor((q.x-x0)*RR),Math.floor((q.y-y0)*RR)]},px=(X,Y,W,H,col)=>{o.fillStyle=col;o.fillRect(X,Y,W,H)};
    for(let j=LAND.y0;j<LAND.y1;j++)for(let i=LAND.x0;i<LAND.x1;i++){
      for(let n=0;n<8;n++){if(hash(i+50+n*31,j+50)<.43)continue;const x=i+hash(i+n*7,j+61),y=j+hash(i+91,j+n*5);if(ground(x,y)!=='rough'||GHOST.includes(i+','+j))continue;
        const [X,Y]=spot(x,y),v=hash(i+n,j+n+9);px(X,Y,2,1,v>.65?'#759e55':'#709f4f');px(X+1,Y-1,1,1,v>.65?'#a5c470':'#94bd66');if(v>.9)px(X-1,Y-1,1,1,'#e2dc95')}
      for(let n=0;n<20;n++){const x=i+.08+.84*hash(i+n*13,j+120),y=j+.08+.84*hash(i+140,j+n*11);if(ground(x,y)!=='fescue')continue;
        const [X,Y]=spot(x,y),v=hash(i+n*3,j+160),H=8+Math.floor(v*9),lean=v>.8?2:v>.55?1:v<.12?-2:v<.34?-1:0;
        px(X,Y-1,1,2,'#857a3b');px(X,Y-Math.ceil(H/2),1,Math.ceil(H/2)-1,'#a7964d');px(X+lean,Y-H+1,1,H-Math.ceil(H/2),'#c6b467');px(X+lean,Y-H,1,1,'#e9dda0');if(v>.8){px(X+lean,Y-H-1,1,1,'#e9dda0');px(X+lean-1,Y-H+1,1,1,'#c6b467')}}
    }
    o.scale(RR,RR);
    const side=(a,b,f)=>{for(let x=Math.round(a.x);x<Math.round(b.x);x++){const y=Math.round(a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x))-y0,X=x-x0,v=hash(x+500,12),D=13+(v>.82?1:0);
      for(const [c2,t,n] of [[f[4],0,D],[f[1],2,D-5],[f[2],4,D-9],[f[0],0,2+Math.floor(v*3)]]){o.fillStyle=c2;o.fillRect(X,y+t,1,n)}if(v>.7){o.fillStyle=f[3];o.fillRect(X,y+5+Math.floor(v*4),1,2)}o.fillStyle=v>.58?'#71994f':'#85ad57';o.fillRect(X,y,1,1+(v>.86?2:0))}};
    side(L,B,['#6a6946','#a08051','#ba9461','#c6a06c','#786443']);side(B,R,['#65744c','#b19565','#ccae76','#d6b982','#8b7f56']);
    const flush=()=>{c.putImageData(img,0,0);c.drawImage(over,0,0)};flush();
    // Only the strip the player paints is ever redrawn.
    land={cv,x0,y0,w:w/RR,h:h/RR,n:0,sync(next){if(next.size===this.n)return;set=new Set(next);this.n=next.size;for(const i of spots)shade(i);flush()}};
  }
  function sky(c,v,now){
    const w=v.w/v.dpr,h=v.h/v.dpr,cloud=window.FairPaint.cloud,g=c.createLinearGradient(0,0,0,h),k=clamp(v.k/v.dpr/1.6,1,2),drift=Math.sin(now/62000)*9;
    c.setTransform(v.dpr,0,0,v.dpr,0,0);c.imageSmoothingEnabled=false;g.addColorStop(0,'#a7d6c6');g.addColorStop(.62,'#bfddbf');g.addColorStop(1,'#d3e5bf');c.fillStyle=g;c.fillRect(0,0,w,h);
    cloud(c,w*.065+drift,h*.2,k*.92,false);cloud(c,w*.77+drift*.7,h*.11,k*.68,false);cloud(c,w*.865+drift,h*.6,k*.95,true);cloud(c,w*.1-drift,h*.82,k*.88,true);cloud(c,w*.5-drift,h*.05,k*.48,false);
  }
  const PX=(c,p,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(p.x),Math.round(p.y),w,h)};
  // The scenery and flag, plus anything else standing on the land, back to front.
  function stand(c,now,more=[]){
    const art=window.FairArt;if(!art)return;
    const items=PROPS.map(([kind,x,y,v])=>({x,y,draw:p=>art.draw(c,kind,p.x,p.y,1,v)}));
    items.push({x:PIN.x,y:PIN.y,draw:p=>art.draw(c,'flag',p.x,p.y,1.05,1,Math.floor(now/180))},{...TEE,draw:p=>art.draw(c,'tee',p.x,p.y,.86,1)},...more);
    items.sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(i=>i.draw(iso(i.x,i.y)));
  }
  // The practice land by itself, behind Gus.
  function backdrop(cv,now,top=0,bottom=0){
    if(!window.FairPaint)return;if(!land)makeLand();land.sync(new Set());
    if(!cv.frame||cv.frame.w!==cv.width||cv.stale){cv.frame=frameOn(cv,top,bottom);cv.stale=false}
    const c=cv.getContext('2d'),v=cv.frame;sky(c,v,now);c.setTransform(v.k,0,0,v.k,v.ox,v.oy);c.drawImage(land.cv,land.x0,land.y0,land.w,land.h);stand(c,now);
  }

  // --- drawing ---
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const HAND=['..KK.....','.KWWK....','.KWWK....','.KWWKKK..','.KWWKWWKK','KKWWWWWWK','KWWWWWWWK','.KWWWWWWK','..KWWWWK.','..KKKKKK.'];
  function tileLine(x,y,col){const a=[iso(x,y),iso(x+1,y),iso(x+1,y+1),iso(x,y+1)];for(let n=0;n<4;n++){const b=a[(n+1)%4];window.FairPaint.line(ctx,a[n].x,a[n].y,b.x,b.y,col)}}
  function tileFill(x,y,col){const p=iso(x,y);ctx.fillStyle=col;for(let n=0;n<TH;n++){const w=n<TH/2?(n+.5)*4:(TH-n-.5)*4;ctx.fillRect(Math.round(p.x-w/2),Math.round(p.y)+n,Math.round(w),1)}}
  function draw(now){
    const k=view.k,art=window.FairArt;if(!land)makeLand();land.sync(st.painted);
    sky(ctx,view,now);ctx.setTransform(k,0,0,k,view.ox,view.oy);ctx.imageSmoothingEnabled=false;ctx.drawImage(land.cv,land.x0,land.y0,land.w,land.h);
    const pulse=.5+.5*Math.sin(now/260);
    // The tiles to paint, marked the way the course marks the tile under the cursor.
    if(st.step==='paint'){
      const left=GHOST.filter(key=>!st.painted.has(key)).map(key=>key.split(',').map(Number));
      ctx.globalAlpha=.16+.2*pulse;for(const [x,y] of left)tileFill(x,y,'#fff5ab');
      ctx.globalAlpha=.85;for(const [x,y] of left)tileLine(x,y,'#f4f4ae');ctx.globalAlpha=1;
      if(st.hover&&GHOST.includes(st.hover.x+','+st.hover.y)){ctx.globalAlpha=.4;tileFill(st.hover.x,st.hover.y,'#fff5ab');ctx.globalAlpha=1;tileLine(st.hover.x,st.hover.y,'#fffbe0')}
    }
    const M=window.FairMotion,F=window.FairPaint,more=[],swinging=st.step==='swing1'||st.step==='swing2',aim=aimed(),turned=M.heading(BALL0,aim);
    // The player's own stroke, as in a round: the sound starts with the downswing and the ball leaves at contact.
    let pose;
    if(st.flight){
      const f=st.flight;pose=M.playerStroke(f,now);const wait=f.start+f.release-now;
      if(!f.heard&&wait<240){f.heard=true;window.FairSwing.hit('iron',Math.max(0,wait)/1000)}
      st.ball=pose.ball||st.ball;if(pose.done){st.flight=null;st.ball={...f.to,height:0};landed()}
    }else pose={...M.stance(BALL0,turned,'iron',M.playerScale),heading:turned,club:'iron',...(st.meter!==null?{action:'swing',phase:M.backswing(now-st.meter,'iron')}:{action:swinging?'address':'rest',phase:0})};
    const g=st.stood=pose.x!=null?{x:pose.x,y:pose.y}:st.stood,ball=st.ball,lift=ball.height||0,low=iso(ball.x,ball.y);
    if(swinging){const a=iso(ball.x,ball.y),b=iso(aim.x,aim.y),rest=REST(second());F.dots(ctx,a,b,'#fff5c6');if(rest)F.dots(ctx,b,iso(rest.x,rest.y),'#ffe08a');F.target(ctx,rest?iso(rest.x,rest.y):b,'#fff5c6')}
    if(swinging||st.flight){const r=7.5+(still?.matches?0:Math.sin(now/260)*.9);F.ring(ctx,low.x,low.y+1,r,'#5a2c05');F.ring(ctx,low.x,low.y,r,'#ffb13d')}
    for(const [kind,x,y,v] of SHRUBS)if(!st.painted.has(Math.floor(x)+','+Math.floor(y)))more.push({x,y,draw:p=>art&&art.draw(ctx,kind,p.x,p.y,1,v)});
    more.push({x:g.x,y:g.y,draw:p=>art&&art.draw(ctx,'golfer',p.x,p.y,M.playerScale,4,pose)});
    more.push({x:ball.x,y:ball.y+.01,draw:p=>{if(lift<.4)art.draw(ctx,'ball',p.x,p.y,1.05);else{ctx.fillStyle='rgba(40,66,42,.34)';ctx.beginPath();ctx.ellipse(p.x+.5,p.y+.3,1.6,.7,0,0,Math.PI*2);ctx.fill()}}});
    stand(ctx,now,more);
    if(lift>=.4){const x=Math.round(low.x),y=Math.round(low.y-lift),z=1.05;ctx.fillStyle='#738574';ctx.fillRect(x-z,y-1.6*z,2.7*z,2.1*z);ctx.fillStyle='#fffce2';ctx.fillRect(x-z,y-2.2*z,2.1*z,1.8*z)}
    if((swinging||st.flight)&&!st.bubble){const m=iso(g.x,g.y);F.youMark(ctx,Math.round(m.x),Math.round(m.y-28-(still?.matches?0:Math.abs(Math.sin(now/340))*4)))}
    // A pixel hand shows the drag until the player gets going.
    const demo=st.demoUntil&&now<st.demoUntil;
    if(st.step==='paint'&&(st.painted.size<3||demo)){
      const t=demo?Math.min(1,1-(st.demoUntil-now)/2200):(now/1600)%1,h=iso(4.5+t*5,ROW-.2);
      for(let i=1;i<6;i++){const q=iso(4.5+t*5-i*.3,ROW-.2);ctx.globalAlpha=.7-i*.11;PX(ctx,{x:q.x-1,y:q.y-1},'#fff7d6',2,2)}ctx.globalAlpha=1;
      HAND.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')PX(ctx,{x:h.x-2+x,y:h.y+y},v==='K'?'#233b2b':'#fff7e6')}));
    }
    if(st.bubble&&now<st.bubble.until){
      const p=iso(g.x,g.y),d=view.dpr;ctx.setTransform(d,0,0,d,0,0);
      window.FairPaint.quote(ctx,{x:(p.x*k+view.ox)/d,y:((p.y-17)*k+view.oy)/d},st.bubble.text,view.w/d,view.h/d);
    }
  }
  function frame(now){
    if(!dlg.open)return;
    if(st.meter!==null){dot.style.left=(meterPos(now)*100)+'%'}
    draw(now);raf=requestAnimationFrame(frame);
  }
  function finish(){
    cancelAnimationFrame(raf);window.removeEventListener('resize',layout);if(dlg.open)dlg.close();
    const cb=done;done=null;if(cb)cb();
  }
  function open(onDone){
    if(!dlg)build();reset();done=onDone;
    setHint((coarse()?'Tap':'Select')+' Start swing to hit it.');showButton(true);meterEl.hidden=true;
    meterEl.style.cssText=window.FairSwing.meter();window.FairSwing.load(['iron']);window.FairEggs?.crowd();
    dlg.showModal();layout();window.addEventListener('resize',layout);btn.focus();
    raf=requestAnimationFrame(frame);
  }
  window.FairPractice=Object.freeze({open,backdrop,_state:()=>st,
    _screen:(x,y)=>{const p=iso(x,y);return [(p.x*view.k+view.ox)/view.dpr,(p.y*view.k+view.oy)/view.dpr]}});
})();
