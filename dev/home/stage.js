/* The vignette stage: the game's own course view on a 1080 x 1920 canvas, driven by a script.
   Time moves in fixed 1/60 second steps, so the same frame number always gives the same picture. */
(() => {
  'use strict';
  const G=window.FairGame,A=window.FairWorld,{real:M,hook}=window.VignetteMotion;
  const FPS=60,OUT={w:375,h:264},DPR=1,CSS=OUT,MINUTE=1000/1.18;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // The canvas is the size the homepage shows the clip at (or half that for the hero).
  window.CourseView.prototype.resize=function(){
    this.width=CSS.w;this.height=CSS.h;this.dpr=DPR;this.el.width=OUT.w;this.el.height=OUT.h;
  };
  const canvas=document.getElementById('stage');
  const view=new window.CourseView(canvas,{editor:()=>scene?.editor||{}});
  let quote=null;
  // One bubble per joke: the game pairs a quote with a small thought icon, so that icon is drawn
  // invisibly here (the view restores the canvas right after it) and the quote sits closer to the head.
  view.paceQuote=(pick,said,spots)=>{
    const at=quote&&spots[quote.id];if(!at)return null;
    view.ctx.globalAlpha=0;return {g:at.g,p:{x:at.p.x-8+(quote.dx||0),y:at.p.y+(scene.bubbleDrop??8)},text:quote.text};
  };
  // The golf bag as its own prop, for poses that don't draw one: the pixels that differ between the
  // game's golfer with the bag set down and the same golfer without it.
  const art=window.VignetteMotion.art,bags=new Map();
  function bagSprite(heading,variant,look){
    const key=[M.bearingIndex(heading),variant,JSON.stringify(look)].join();if(bags.has(key))return bags.get(key);
    const paint=bag=>{const c=document.createElement('canvas');c.width=76;c.height=78;const x=c.getContext('2d');art.draw(x,'golfer',38,64,2,variant,{action:'swing',phase:1,club:'iron',heading,bag,...look});return x.getImageData(0,0,76,78)};
    const a=paint(true),b=paint(false),A32=new Uint32Array(a.data.buffer),B32=new Uint32Array(b.data.buffer);
    for(let i=0;i<A32.length;i++)if(A32[i]===B32[i])A32[i]=0;
    const out=document.createElement('canvas');out.width=76;out.height=78;out.getContext('2d').putImageData(a,0,0);bags.set(key,out);return out;
  }
  // The drone's parcel on its own, in the same pixels the game paints under a loaded drone.
  function parcel(c,x,y,k,tilt){
    const box=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(a*k,b*k,w*k,h*k)};
    c.save();c.translate(x,y);c.transform(1,tilt,0,1,0,0);
    box(-4,-5,8,5,'#ba8652');box(-3,-5,6,2,'#e5bd7d');box(-1,-3,2,2,'#f6edbd');c.restore();
  }
  const FONT={H:['101','101','111','101','101'],O:['111','101','101','101','111'],N:['110','101','101','101','101'],K:['101','101','110','101','101'],B:['110','101','110','101','110'],R:['110','101','110','101','101'],E:['111','100','110','100','111'],A:['010','101','111','101','101'],D:['110','101','101','101','110'],M:['101','111','111','101','101']};
  const props={
    splash(c,x,y,a){
      const k=a.k;if(!(k>0&&k<1))return;
      c.strokeStyle='rgba(214,240,232,'+(1-k)*.9+')';c.lineWidth=1;for(const r of [3+k*9,1+k*5]){c.beginPath();c.ellipse(x,y,r,r*.45,0,0,Math.PI*2);c.stroke()}
      if(k<.55)for(let i=0;i<9;i++){const q=k/.55,vx=(i-4)*1.3,up=9+(i*5)%6,py=y-up*q*2.2+up*q*q*2.4;c.fillStyle=i%2?'#e6f6ef':'#a9ddd0';c.fillRect(Math.round(x+vx*q*1.6),Math.round(py),1,i%3?1:2)}
    },
    goose(c,x,y,a){
      const X=Math.round(x),Y=Math.round(y),step=Math.sin(a.phase*5)>0?1:0,f=a.left?-1:1,b=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(f>0?X+dx:X-dx-w,Y+dy,w,h)};
      b(-4,0,9,2,'#587455');
      if(a.sign){
        // Picket sign, held over the back. The board always reads left to right.
        const w=a.sign.length*4+3,sx=X-f*2,sy=Y-23-step;c.fillStyle='#8a6a44';c.fillRect(sx,sy+8,1,15);
        c.fillStyle='#5b4630';c.fillRect(sx-(w>>1)-1,sy-1,w+2,11);c.fillStyle='#fbf5e3';c.fillRect(sx-(w>>1),sy,w,9);c.fillStyle='#a8341e';
        [...a.sign].forEach((ch,n)=>(FONT[ch]||[]).forEach((row,ry)=>[...row].forEach((v,rx)=>{if(v==='1')c.fillRect(sx-(w>>1)+2+n*4+rx,sy+2+ry,1,1)})));
      }
      b(-4,-4,8,4,'#f6f5dd');b(2,-8-step,2,6,'#f6f5dd');b(2,-9-step,3,2,'#343335');b(5,-8-step,2,1,'#d39b57');b(-1+step,0,1,2,'#544843');
      if(a.carry){c.save();parcel(c,X+f*10,Y-3-step,.82,0);c.restore()}
    },
    // Marks on the ground. The item sits at the back of the drawing order; marks are offsets in course pixels.
    ground(c,x,y,a){
      c.globalAlpha=a.alpha??1;
      for(const [dx,dy,w,h,col] of a.marks){c.fillStyle=col;c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h)}
      c.globalAlpha=1;
    },
    none(){},
    parcel(c,x,y,a){
      const k=.82,h=a.height||0;
      c.fillStyle='rgba(120,92,50,.34)';c.beginPath();c.ellipse(x,y-.4,Math.max(2,4.4-h*.08),Math.max(.8,1.5-h*.03),0,0,Math.PI*2);c.fill();
      parcel(c,x,y-h,k,a.tilt||0);
      if(a.buried){c.fillStyle='#f3dca4';for(const [dx,w] of [[-4,3],[-1,2],[2,2]])c.fillRect(x+dx,y-1,w,1)}
      // A little sand kicked up on landing.
      const q=a.puff;if(q>0&&q<1)for(let i=0;i<9;i++){
        const w=(i*2.399)%1-.5,vx=(i-4)*1.5+w,up=5+(i*3)%4,px=Math.round(x+vx*(.6+q)),py=Math.round(y-(up*q*2.4-up*q*q*2.9));
        if(py<=y+1){c.fillStyle=i%3?'#f3dca4':'#dfbd77';c.fillRect(px,py,1,1)}
      }
    },
    // Fescue standing in front of a ball, in the course's own fescue colors.
    blades(c,x,y,a){
      a.stems.forEach(([dx,h,lean],i)=>{for(let j=0;j<h;j++){c.fillStyle=j>h-2?'#e3d298':j>1?'#c2af64':'#918749';c.fillRect(Math.round(x)+dx+(j>h*.6?lean:0),Math.round(y)-j-1,1,1)}});
    }
  };
  window.FairArt=Object.freeze({...art,draw(c,kind,x,y,scale,variant,anim){
    if(anim?.prop){props[anim.prop](c,x,y,anim);return}
    if(anim?.as){
      const big=anim.as==='beverageCart';
      art.draw(c,anim.as,x,y,big?1.15:scale,big?2:variant,anim);return;
    }
    if(kind==='drone'){
      // The sprite lands on whole course pixels, which stutters this close up. Keep the leftover fraction.
      const fine=v=>Math.round(v*20)/20-Math.round(v);c.save();c.translate(fine(x),fine(y));art.draw(c,kind,Math.round(x),Math.round(y),scale,variant,anim);c.restore();return;
    }
    if(kind==='golfer'&&anim?.leftBag!=null){
      const {lefty,build,style,tone}=anim,k=scale/2,old=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
      c.drawImage(bagSprite(anim.leftBag+view.angle*Math.PI/180,variant,{lefty,build,style,tone}),x-38*k,y-64*k,76*k,78*k);c.imageSmoothingEnabled=old;
    }
    art.draw(c,kind,x,y,scale,variant,anim);
  }});

  // Golfer ids are picked so every take gets the same stride and waggle timing, and a right-handed swing.
  const takes=[];for(let id=1000;takes.length<400;id+=100)if(!M.lookFor({id}).lefty)takes.push(id);
  let take=0;

  /* A golfer who walks to the ball, hits it and reacts. Walk, setup, swing and ball flight come from
     the game's own motion code; the script only says where and when. Times are in milliseconds. */
  function golfer(o){
    const g={vignette:true,name:o.name||'Golfer',variant:o.variant||0,hole:0,feePaid:0,score:0,legs:0,swings:1};
    const aim=M.heading(o.ball,o.lands),hole={tee:o.ball,pin:o.lands};
    const at=M.stance(o.ball,aim,o.club,M.guestScale);
    // They come in square to the shot, so the last step becomes the stance without a pivot. The walk
    // covers half a tile per game minute, the game's own pace; o.walk is that distance in tiles.
    const inward=aim+Math.PI/2,off=M.stance({x:0,y:0},inward,o.club,M.guestScale);
    const from={x:at.x-Math.cos(inward)*o.walk-off.x,y:at.y-Math.sin(inward)*o.walk-off.y};
    const route={stage:'walk',hole:0,ride:false,toCup:false,from,to:o.ball,entry:inward,exit:aim,startClub:o.club,endClub:o.club,odometer:0};
    const strike=.41*o.shot*MINUTE,impact=o.swing+strike,landed=o.swing+.96*o.shot*MINUTE;
    const state={holes:[hole],terrain:'countryside'},look=o.look;
    g.reset=id=>{g.id=id};
    g.at=t=>{
      let p;const clock=1000+t;
      const ask=(fields,fraction)=>{Object.assign(g,{x:o.ball.x,y:o.ball.y,priorX:o.ball.x,priorY:o.ball.y,ball:o.ball,travel:route,wait:0,from:null,to:null},fields);return M.guestAt(g,state,fraction,clock)};
      const step=n=>{const d=Math.min(1,n*.5/o.walk);return {x:mix(from.x,o.ball.x,d),y:mix(from.y,o.ball.y,d)}};
      if(t<o.swing){
        const n=Math.floor(t/MINUTE),a=step(n),b=step(n+1);
        p=ask({phase:n*.5<o.walk?'walk':'ready',x:b.x,y:b.y,priorX:a.x,priorY:a.y},t/MINUTE-n);
        p.ball=o.ball;
      }else if(t<o.recover){
        p=ask({phase:'shot',from:o.ball,to:o.lands,shotClub:o.club,shotDuration:o.shot,wait:o.shot},(t-o.swing)/MINUTE);
      }else{
        // Recovery: the follow-through runs back down to waist height, then the golfer stands easy.
        const k=(t-o.recover)/o.recoverFor;
        if(k<1)p={...at,action:'swing',heading:aim,club:o.club,phase:mix(1,.64,smooth(k))};
        // At waist height the body is turned about .84 rad off the target line, so standing easy starts there.
        else p={...at,action:'rest',heading:aim+.84+wrap(o.face-aim-.84)*smooth((t-o.turn)/o.turnFor),club:o.club,phase:t/2600};
        p.leftBag=aim;
        p.ball=o.lands;
      }
      return {...p,...look,lefty:false};
    };
    return Object.assign(g,{impact,landed});
  }

  // Someone standing on the spot. Hands move between named poses; times are [start, duration, pose].
  const HANDS={
    easy:{l:[.55,-2.10,7.12],r:[1.49,2.44,7.32],tilt:0,lean:0},
    loose:{l:[.55,-2.10,7.12],r:[.55,2.10,7.12],tilt:0,lean:0},
    lookUp:{l:[.55,-2.10,7.12],r:[1.49,2.44,7.32],tilt:-.5,lean:0},
    lookDown:{l:[.55,-2.10,7.12],r:[1.49,2.44,7.32],tilt:.42,lean:0},
    glance:{l:[.55,-2.10,7.12],r:[1.49,2.44,7.32],tilt:.22,lean:0},
    reach:{l:[3.9,-1.45,9.45],r:[1.49,2.44,7.32],tilt:0,lean:0},
    hold:{l:[2.15,-1.75,8.8],r:[1.49,2.44,7.32],tilt:0,lean:0},
    holdDown:{l:[2.15,-1.75,8.8],r:[1.49,2.44,7.32],tilt:.2,lean:0},
    sip:{l:[2.25,-.25,12.5],r:[1.49,2.44,7.32],tilt:-.32,lean:1},
    offer:{l:[.55,-2.10,7.12],r:[3.35,1.35,8.9],tilt:.12,lean:0}
  };
  // Poses change in twelve drawn steps, close to the pace of the game's own setup frames.
  const steps=k=>Math.round(smooth(k)*12)/12;
  const along=(list,t,blend)=>{let v=list[0][2];for(const [at,dur,to] of list.slice(1))if(t>=at)v=blend(v,to,(t-at)/dur);return v};
  const blendPose=(a,b,k)=>{const q=steps(k),n=(x,y)=>+mix(x,y,q).toFixed(3);a=typeof a==='string'?HANDS[a]:a;b=HANDS[b];return {l:a.l.map((v,i)=>n(v,b.l[i])),r:a.r.map((v,i)=>n(v,b.r[i])),tilt:n(a.tilt,b.tilt),lean:n(a.lean,b.lean)}};
  function person(o){
    const g={vignette:true,name:o.name||'Golfer',variant:o.variant||0,hole:0,feePaid:0,score:0,legs:0,swings:1};
    g.reset=id=>{g.id=id};
    g.at=t=>{
      const pose=along(o.hands,t,blendPose),hand=typeof pose==='string'?HANDS[pose]:pose,held=o.holds?.(t)||{};
      return {x:o.x,y:o.y,action:'act',club:o.club||'iron',phase:t/2600,bag:!!o.bag,heading:along(o.faces,t,(a,b,k)=>a+wrap(b-a)*smooth(k)),
        act:{...hand,club:o.carries!==false,...held},ball:o.ball||null,as:o.as,lefty:false,...o.look};
    };
    return g;
  }
  /* A golfer who hits, reacts, drops another ball and is back where he started, so the clip loops.
     */
  const LEAD=2400;
  function repeater(o,L){
    const make=()=>golfer({...o,swing:o.swing+LEAD,recover:o.recover+LEAD,turn:o.turn+LEAD,walk:.5});
    const g=make(),aim=M.heading(o.ball,o.lands),at=M.stance(o.ball,aim,o.club,M.guestScale),first=g.at,look=o.look;
    const back=o.back,ready=back+320,set=ready+480;let warm=0;
    g.reset=id=>{g.id=id;warm=0};
    g.at=t=>{
      if(!warm){for(let u=0;u<LEAD;u+=1000/FPS)first(u);warm=1}
      const live=t<back?first(t+LEAD):null;
      let p;
      if(t<back)p={...live,ball:t>=o.gone?null:live.ball};
      else if(t<ready){const k=smooth((t-back)/320);p={...at,action:'rest',heading:o.face+wrap(aim+Math.PI/2-o.face)*k,club:o.club,phase:t/2600,leftBag:aim,...look,lefty:false}}
      else if(t<set)p={...at,action:'setup',heading:aim,club:o.club,phase:(t-ready)/480,leftBag:aim,...look,lefty:false};
      // Waiting over the next ball, on the same waggle clock the first frame uses.
      else p={...at,action:'address',heading:aim,club:o.club,phase:(1000+t-L+LEAD)/1850+g.id*.37,bag:true,...look,lefty:false};
      if(t>=o.drop){const k=(t-o.drop)/420;p={...p,ball:{...o.ball,height:k<1?11*(1-k*k):k<1.5?2.4*Math.sin((k-1)*2*Math.PI):0}}}
      return p;
    };
    return g;
  }
  // A putt from the game's own putting poses. The ball goes back while the golfer looks away.
  function putter(o){
    const g={vignette:true,name:'Golfer',variant:o.variant||0,hole:0,feePaid:0,score:0,legs:0,swings:1},aim=M.heading(o.ball,o.pin),at=M.stance(o.ball,aim,'putter',M.guestScale);
    g.reset=id=>{g.id=id};
    g.at=t=>{
      const u=t-o.hit,D=1300,strike=.56*D,roll=(u-strike)/1500;
      const ball=u<strike?o.ball:roll<1?{x:mix(o.ball.x,o.pin.x,1-(1-roll)**2),y:mix(o.ball.y,o.pin.y,1-(1-roll)**2)}:t<o.back?null:o.ball;
      const base={...at,club:'putter',heading:aim,ball,...o.look,lefty:false};
      return u>=0&&u<D?{...base,action:'swing',phase:u/D}:{...base,action:'address',phase:(t%o.L)/o.L*Math.round(o.L/1850)};
    };
    return g;
  }
  // Anything else that needs its place in the drawing order: a parcel, grass, the drinks cart.
  function thing(at){const g={vignette:true,name:'',variant:0,hole:0,feePaid:0,score:0,legs:0,swings:1,reset:id=>{g.id=id},at};return g}

  let scene=null,cast=[],stepped=-1,zoom=1,shift={x:0,y:0};
  const logo=new Image();logo.src='../../play/assets/cymgolf-logo.png';
  function rewind(){take=(take+1)%takes.length;cast.forEach((g,i)=>g.reset(takes[(take+i)%takes.length]));stepped=-1}
  function load(id){
    scene=window.VignetteScenes.find(s=>s.id===id)||window.VignetteScenes[0];
    while((view.angle/90)!==scene.turn)view.rotate(1);
    Object.assign(OUT,scene.size);view.resize();fly(null);if(!scene.built){scene.built=true;scene.build?.(window.FairGame,A)}cast=scene.cast(golfer,{person,thing,repeater,putter,smooth,mix,wrap,M,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});G.s.guests=cast;zoom=1;shift={x:0,y:0};rewind();
    return scene;
  }
  hook.pose=g=>g.pose;
  // The game's own delivery drone, flown by the scene. d: {x, y, height, loaded}
  function fly(d){
    const book=G.club.book;book.outlets.drone.owned=!!d;if(!d)return;
    Object.assign(book.drone,{x:d.x,y:d.y,prevX:d.x,prevY:d.y,height:d.height,prevHeight:d.height,job:{stage:d.loaded?'outbound':'return'}});
  }
  function aimCamera(){
    const cam=scene.camera,scale=Math.max(1,Math.round(cam.pixels*zoom));
    view.zoom=scale/DPR/view.baseScale();view.pan={x:0,y:0};
    const p=view.forScreen(cam.on);
    // Whole output pixels only, so the terrain grid never lands between two of them.
    view.pan={x:Math.round((CSS.w*cam.x-p.x+shift.x)*DPR)/DPR,y:Math.round((CSS.h*cam.y-p.y+shift.y)*DPR)/DPR};
    const c=view.camera(),r=v=>Math.round(v*DPR)/DPR-v;view.pan.x+=r(c.tx);view.pan.y+=r(c.ty);
  }
  function frame(n){
    n=Math.max(0,Math.min(frames()-1,Math.round(n)));
    if(n<stepped)rewind();
    for(let k=stepped+1;k<=n;k++)for(const g of cast)g.pose=g.at(k*1000/FPS);
    if(n===stepped)for(const g of cast)g.pose=g.at(n*1000/FPS);
    stepped=n;const t=n*1000/FPS;
    const line=scene.lines.find(l=>t>=l.at&&t<(l.until??Infinity));
    quote=line?{id:cast[line.by].id,text:line.text,dx:line.dx}:null;
    scene.step?.(t,n,window.FairGame,A,view);view.snapshotting=!quote;if(scene.drone)fly(scene.drone(t));
    if(scene.paint)scene.paint(view.ctx,t,OUT);
    else{aimCamera();view.worldTime=scene.world+t;view.previousPaint=0;
      // Some scenes hide the hole number by the flag: its three colors are skipped while the course draws.
      const c=view.ctx,tag=['#324c37','#fcf3cd','#324b34'];
      if(scene.plainFlag)c.fillRect=function(...r){if(!tag.includes(this.fillStyle))CanvasRenderingContext2D.prototype.fillRect.apply(this,r)};
      try{view.draw(1000+t)}finally{delete c.fillRect}}
    if(scene.hud){const c=view.ctx;c.save();c.setTransform(1,0,0,1,0,0);scene.hud(c,t,OUT,view);c.restore()}
    return n;
  }
  const frames=()=>Math.round(scene.length*FPS/1000);
  const ready=Promise.all([document.fonts.load('14px Fairway'),document.fonts.load('28px Fairway'),logo.decode().catch(()=>{})]);
  window.__v=view;window.Vignette={FPS,OUT,load,frame,frames,ready,view,png:()=>canvas.toDataURL('image/png'),get scene(){return scene},get at(){return stepped},
    camera(change){zoom=change.zoom??zoom;shift={x:change.x??shift.x,y:change.y??shift.y};frame(Math.max(0,stepped))},get zoom(){return zoom},get shift(){return shift}};
})();
