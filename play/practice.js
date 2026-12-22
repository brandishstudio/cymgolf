/* CymGolf practice hole: a 30-second hands-on intro before a new game.
   Swing once into the rough, paint a fairway, swing again and land on it. */
(() => {
  'use strict';
  const W=13,H=6,TW=32,TH=16,ROW=2.5;           // grid and the hole's center row
  const TEE={x:1.3,y:ROW},PIN={x:11.2,y:ROW},BALL0={x:1.5,y:ROW,z:0};
  const GHOST=[];for(let x=4;x<=9;x++)for(let y=1;y<=4;y++)GHOST.push(x+','+y);
  const TREES=[[0.4,0.5,'oak',1],[2.6,0.3,'pine',2],[6.5,0.2,'oak',3],[10.2,0.4,'birch',1],[12.4,1.2,'pine',4],
    [0.6,5.4,'pine',0],[3.8,5.7,'birch',2],[12.7,5.6,'oak',2],[12.5,4.2,'bush',1],[5.2,0.6,'bush',2]];
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>t*t*(3-2*t);
  function hash(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296}

  let dlg,canvas,ctx,hint,meterEl,dot,btn,skip,done=null,raf=0;
  let st;  // state

  function reset(){
    st={step:'swing1',painted:new Set(),meter:null,shot:null,ball:{...BALL0},swingAt:null,bubble:null,painting:false,t0:performance.now(),hover:null};
  }
  function build(){
    dlg=document.createElement('dialog');dlg.id='practice';dlg.className='practice';dlg.setAttribute('aria-label','Practice hole');
    dlg.innerHTML='<div class="pr-top"><b>Practice hole</b><button class="pr-skip" data-pr="skip">Skip</button></div>'+
      '<div class="pr-stage"><canvas aria-label="A practice golf hole"></canvas></div>'+
      '<div class="pr-bottom"><p class="pr-hint" aria-live="polite"></p>'+
      '<div class="pr-meter" hidden><i class="pr-zone"></i><span class="pr-dot"></span></div>'+
      '<button class="primary yellow pr-go" data-pr="go">Swing</button></div>';
    document.body.appendChild(dlg);
    canvas=dlg.querySelector('canvas');ctx=canvas.getContext('2d');hint=dlg.querySelector('.pr-hint');
    meterEl=dlg.querySelector('.pr-meter');dot=dlg.querySelector('.pr-dot');btn=dlg.querySelector('.pr-go');skip=dlg.querySelector('.pr-skip');
    dlg.addEventListener('cancel',e=>e.preventDefault());
    dlg.addEventListener('click',e=>{const b=e.target.closest('[data-pr]');if(!b)return;
      if(b.dataset.pr==='skip')finish();else go()});
    canvas.addEventListener('pointerdown',e=>{
      if(st.step==='paint'){st.painting=true;st.strokeStart=st.painted.size;st.down={x:e.clientX,y:e.clientY,moved:0};canvas.setPointerCapture(e.pointerId);paintAt(e)}
      else if(st.step==='swing1'||st.step==='swing2')go();
    });
    canvas.addEventListener('pointermove',e=>{if(st.step==='paint'){st.hover=tileAt(e);if(st.painting){paintAt(e);if(st.down)st.down.moved=Math.max(st.down.moved,Math.hypot(e.clientX-st.down.x,e.clientY-st.down.y))}}});
    // A tap or click that paints next to nothing gets a quick demo of the drag over a few tiles.
    const up=()=>{if(st.painting&&st.step==='paint'&&(st.down?.moved||0)<14){st.demoUntil=performance.now()+2200;setHint(coarse()?'Keep your finger down and drag across the outlined tiles.':'Hold the mouse button and drag across the outlined tiles.')}st.painting=false};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
    window.addEventListener('keydown',e=>{if(dlg.open&&e.key===' '&&(st.step==='swing1'||st.step==='swing2')){e.preventDefault();if(!e.repeat)go()}});
  }

  // --- layout ---
  let view={k:1,ox:0,oy:0,w:0,h:0};
  function layout(){
    const box=canvas.parentElement.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(200,box.width),h=Math.max(160,box.height);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';
    const sw=(W+H)*TW/2,sh=(W+H)*TH/2+44;
    const k=Math.max(1,Math.min(w/sw*(w<h?1.32:1),h/sh)*.96);   // phones crop the outer rough
    view={k:k*dpr,w:canvas.width,h:canvas.height,ox:canvas.width/2-((W-H)*TW/4)*k*dpr,oy:canvas.height/2-((W+H)*TH/4-22)*k*dpr,dpr};
  }
  const iso=(x,y,z=0)=>({x:(x-y)*TW/2,y:(x+y)*TH/2-z});
  function tileAt(e){
    const r=canvas.getBoundingClientRect(),px=((e.clientX-r.left)*view.dpr-view.ox)/view.k,py=((e.clientY-r.top)*view.dpr-view.oy)/view.k;
    const a=px/(TW/2),b=py/(TH/2);return {x:Math.floor((a+b)/2),y:Math.floor((b-a)/2)};
  }
  function paintAt(e){
    const t=tileAt(e),near=[[0,0],[1,0],[0,1],[-1,0],[0,-1]];   // a forgiving brush
    for(const [dx,dy] of near){const key=(t.x+dx)+','+(t.y+dy);if(GHOST.includes(key)&&!st.painted.has(key)){st.painted.add(key);if(window.FairSound)window.FairSound('build')}}
    if(st.painted.size>=GHOST.length*.6&&st.step==='paint'){
      st.step='filling';st.fillAt=performance.now();setHint('Nice. That\u2019s a fairway.');
      setTimeout(()=>{GHOST.forEach(k=>st.painted.add(k));st.step='swing2';setHint('Now swing again.');showButton(true)},700);
    }
  }

  const coarse=()=>window.matchMedia('(pointer: coarse)').matches;
  const PAINT_HINT=()=>(coarse()?'Drag':'Drag')+' across the outlined tiles to paint a fairway.';
  // --- flow ---
  function setHint(t){hint.textContent=t}
  function showButton(on,label='Swing'){btn.hidden=!on;btn.textContent=label}
  function go(){
    if(st.step==='done'){finish();return}
    if(st.step!=='swing1'&&st.step!=='swing2')return;
    if(st.meter===null){st.meter=performance.now();meterEl.hidden=false;setHint((coarse()?'Tap':'Select')+' Strike when the marker reaches the green zone.');btn.textContent='Strike';return}
    const p=meterPos(performance.now()),good=Math.abs(p-.5)<.14;st.meter=null;meterEl.hidden=true;btn.hidden=true;setHint('');
    const second=st.step==='swing2',bend=good?0:(p<.5?-.5:.5);
    st.step=second?'flight2':'flight1';
    // First shot finds the rough in the middle; the second lands on the new fairway and runs to the green.
    const land=second?{x:7.7,y:ROW+bend*.4}:{x:6.6,y:ROW+.9+bend*.5};
    const rest=second?{x:PIN.x-.55,y:ROW+.15}:{x:land.x+.35,y:land.y+.05};
    st.shot={from:{...st.ball},land,rest,start:performance.now(),good};st.swingAt=performance.now();
    if(window.FairSound)window.FairSound('swing');
  }
  function meterPos(now){const t=((now-st.meter)/1100)%2;return t<1?t:2-t}
  function landed(){
    if(st.step==='flight1'){
      st.step='paint';setHint(PAINT_HINT());
      st.bubble={text:'Ugh, the rough.',until:performance.now()+2600};
      setTimeout(()=>{st.ball={...BALL0};st.swingAt=null},1400);
    }else{
      st.step='done';st.bubble={text:'This course has promise.',until:Infinity};
      setHint('Better holes, happier golfers.');showButton(true,'Build my course');btn.focus();
      if(window.FairSound)window.FairSound('award');
    }
  }

  // --- drawing ---
  const COL={rough:['#5f8a45','#66924b','#5a8442'],fair:['#8fc35c','#84b852'],green:'#a7d872',tee:'#93c862',edge:'#3f6233',dirt:'#7b6141'};
  function diamond(x,y,fill,stroke){
    const a=iso(x,y),b=iso(x+1,y),c=iso(x+1,y+1),d=iso(x,y+1);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function onGreen(x,y){return Math.hypot(x+.5-PIN.x,(y+.5-PIN.y)*1.1)<1.75}
  function onTee(x,y){return x>=0&&x<=2&&y>=2&&y<=2}
  function draw(now){
    const k=view.k;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1d2a20';ctx.fillRect(0,0,view.w,view.h);
    ctx.setTransform(k,0,0,k,view.ox,view.oy);ctx.imageSmoothingEnabled=false;
    // ground slab edge
    const L=iso(0,H),B=iso(W,H),R=iso(W,0);
    ctx.fillStyle='#4c3a28';ctx.beginPath();ctx.moveTo(L.x,L.y);ctx.lineTo(B.x,B.y);ctx.lineTo(R.x,R.y);ctx.lineTo(R.x,R.y+10);ctx.lineTo(B.x,B.y+10);ctx.lineTo(L.x,L.y+10);ctx.closePath();ctx.fill();
    ctx.fillStyle='#6b5236';ctx.beginPath();ctx.moveTo(L.x,L.y);ctx.lineTo(B.x,B.y);ctx.lineTo(B.x,B.y+10);ctx.lineTo(L.x,L.y+10);ctx.closePath();ctx.fill();
    const pulse=.5+.5*Math.sin(now/260);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const key=x+','+y,painted=st.painted.has(key);
      let fill=COL.rough[Math.floor(hash(x,y)*3)];
      if(painted)fill=COL.fair[(x+y)%2];
      if(onGreen(x,y))fill=COL.green;
      if(onTee(x,y))fill=COL.tee;
      diamond(x,y,fill);
      if(GHOST.includes(key)&&!painted&&(st.step==='paint'||st.step==='swing1'||st.step==='flight1')){
        const show=st.step==='paint';
        if(show){ctx.globalAlpha=.18+.22*pulse;diamond(x,y,'#cfe9a0');ctx.globalAlpha=1}
        ctx.setLineDash([3,3]);ctx.lineWidth=1;diamond(x+.06,y+.06,null,show?'rgba(255,255,230,.85)':'rgba(255,255,230,.18)');ctx.setLineDash([]);
        diamond(x,y,null,null);
      }
      if(st.step==='paint'&&st.hover&&st.hover.x===x&&st.hover.y===y){ctx.globalAlpha=.35;diamond(x,y,'#fff7c2');ctx.globalAlpha=1}
    }
    // mown stripes on painted tiles fade in
    const art=window.FairArt,items=[];
    TREES.forEach(([x,y,kind,v])=>items.push({x,y,draw:p=>art&&art.draw(ctx,kind,p.x,p.y,1,v)}));
    items.push({x:PIN.x,y:PIN.y,draw:p=>art&&art.draw(ctx,'flag',p.x,p.y,1.05,1)});
    // golfer
    const M=window.FairMotion,g=M?M.stance(BALL0,0,'iron',1.15):{x:TEE.x,y:TEE.y};
    let pose={action:'address',heading:0,phase:0,club:'iron'};
    if(st.swingAt){const t=(now-st.swingAt)/900;pose={action:'swing',heading:0,club:'iron',phase:t<.41?t:clamp(.41+(t-.41)*1.2)}}
    if(st.step==='paint'||st.step==='filling'||st.step==='swing2'&&!st.meter)pose=st.swingAt?pose:{action:'rest',heading:.6,phase:0,club:'iron'};
    if(st.step==='done')pose={action:'rest',heading:.2,phase:0,club:'iron'};
    items.push({x:g.x,y:g.y,draw:p=>art&&art.draw(ctx,'golfer',p.x,p.y,1.15,4,pose)});
    // ball
    updateBall(now);
    items.push({x:st.ball.x,y:st.ball.y,draw:p=>{
      const s=iso(st.ball.x,st.ball.y);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(s.x,s.y,2.2,1.1,0,0,7);ctx.fill();
      const q=iso(st.ball.x,st.ball.y,st.ball.z*10);ctx.fillStyle='#fff';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-3,2,2)}});
    items.sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(it=>it.draw(iso(it.x,it.y)));
    // hand hint while painting
    const demo=st.demoUntil&&now<st.demoUntil;
    if(st.step==='paint'&&(st.painted.size<3||demo)){
      const t=demo?Math.min(1,1-(st.demoUntil-now)/2200)*1.0:(now/1400)%1,hx=4.5+t*5,h=iso(hx,ROW-.2);
      for(let i=1;i<6;i++){const q=iso(hx-i*.28,ROW-.2);ctx.globalAlpha=.5-i*.08;ctx.fillStyle='#fff7d6';ctx.beginPath();ctx.arc(q.x,q.y-2,2.4-i*.3,0,7);ctx.fill()}
      ctx.globalAlpha=.9;
      ctx.fillStyle='#fff7d6';ctx.beginPath();ctx.arc(h.x,h.y-2,3.2+pulse,0,7);ctx.fill();
      ctx.strokeStyle='#233b2b';ctx.lineWidth=1;ctx.stroke();ctx.globalAlpha=1;
    }
    // speech bubble
    if(st.bubble&&now<st.bubble.until){
      const p=iso(g.x,g.y);bubble(st.bubble.text,p.x,p.y-38);
    }
  }
  function bubble(text,x,y){
    ctx.font='600 7px "DM Sans", sans-serif';const w=Math.ceil(ctx.measureText(text).width)+10,h=14;
    const bx=Math.round(x-w/2+18),by=Math.round(y-h);
    ctx.fillStyle='#fffdf0';ctx.strokeStyle='#233b2b';ctx.lineWidth=1;
    ctx.fillRect(bx,by,w,h);ctx.strokeRect(bx+.5,by+.5,w-1,h-1);
    ctx.beginPath();ctx.moveTo(bx+10,by+h);ctx.lineTo(bx+6,by+h+5);ctx.lineTo(bx+15,by+h);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(bx+10,by+h-.5);ctx.lineTo(bx+6,by+h+5);ctx.lineTo(bx+15,by+h-.5);ctx.stroke();
    ctx.fillStyle='#233b2b';ctx.textBaseline='middle';ctx.fillText(text,bx+5,by+h/2+.5);
  }
  function updateBall(now){
    const s=st.shot;if(!s)return;
    const t=(now-s.start)/900;if(t<.41)return;          // the club comes down first
    const air=1300,roll=st.step==='flight2'?1500:450,e=now-s.start-.41*900;
    if(e<air){const f=e/air;st.ball={x:s.from.x+(s.land.x-s.from.x)*f,y:s.from.y+(s.land.y-s.from.y)*f,z:4*f*(1-f)*(st.step==='flight2'?4.2:3.6)};return}
    const r=clamp((e-air)/roll),f=1-(1-r)*(1-r);
    st.ball={x:s.land.x+(s.rest.x-s.land.x)*f,y:s.land.y+(s.rest.y-s.land.y)*f,z:r<.25?Math.sin(r/.25*Math.PI)*.25:0};
    if(r>=1){st.shot=null;landed()}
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
    setHint((coarse()?'Tap':'Select')+' Swing to hit it.');showButton(true,'Swing');meterEl.hidden=true;
    dlg.showModal();layout();window.addEventListener('resize',layout);btn.focus();
    raf=requestAnimationFrame(frame);
  }
  window.FairPractice=Object.freeze({open,_state:()=>st});
})();
