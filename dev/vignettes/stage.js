/* The vignette stage: the game's own course view on a 1080 x 1920 canvas, driven by a script.
   Time moves in fixed 1/60 second steps, so the same frame number always gives the same picture. */
(() => {
  'use strict';
  const G=window.FairGame,A=window.FairWorld,{real:M,hook}=window.VignetteMotion;
  const FPS=60,OUT={w:1080,h:1920},DPR=4,CSS={w:OUT.w/DPR,h:OUT.h/DPR},MINUTE=1000/1.18;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // The canvas is always 270 x 480 at four device pixels each, whatever size the page shows it at.
  window.CourseView.prototype.resize=function(){
    this.width=CSS.w;this.height=CSS.h;this.dpr=DPR;this.el.width=OUT.w;this.el.height=OUT.h;
  };
  const canvas=document.getElementById('stage');
  const view=new window.CourseView(canvas,{editor:()=>({})});
  let quote=null;
  // One bubble per joke: the game pairs a quote with a small thought icon, so that icon is drawn
  // invisibly here (the view restores the canvas right after it) and the quote sits closer to the head.
  view.paceQuote=(pick,said,spots)=>{
    const at=quote&&spots[quote.id];if(!at)return null;
    view.ctx.globalAlpha=0;return {g:at.g,p:{x:at.p.x-8,y:at.p.y+(scene.bubbleDrop??8)},text:quote.text};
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
  window.FairArt=Object.freeze({...art,draw(c,kind,x,y,scale,variant,anim){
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

  let scene=null,cast=[],stepped=-1,zoom=1,shift={x:0,y:0};
  const logo=new Image();logo.src='../../play/assets/cymgolf-logo.png';
  function rewind(){take=(take+1)%takes.length;cast.forEach((g,i)=>g.reset(takes[(take+i)%takes.length]));stepped=-1}
  function load(id){
    scene=window.VignetteScenes.find(s=>s.id===id)||window.VignetteScenes[0];
    while((view.angle/90)!==scene.turn)view.rotate(1);
    cast=scene.cast(golfer);G.s.guests=cast;zoom=1;shift={x:0,y:0};rewind();
    return scene;
  }
  hook.pose=g=>g.pose;
  function aimCamera(){
    const cam=scene.camera,scale=Math.max(4,Math.round(cam.pixels*zoom));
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
    quote=line?{id:cast[line.by].id,text:line.text}:null;
    view.snapshotting=!quote;
    aimCamera();view.worldTime=scene.world+t;view.previousPaint=0;view.draw(1000+t);
    if(scene.brand!==false&&logo.complete&&logo.naturalWidth){
      const c=view.ctx,w=scene.brandWidth||232,h=w*logo.naturalHeight/logo.naturalWidth;
      c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=true;c.drawImage(logo,(OUT.w-w)/2,OUT.h*(scene.brandAt??.765)-h/2,w,h);c.restore();
    }
    return n;
  }
  const frames=()=>Math.round(scene.length*FPS/1000);
  const ready=Promise.all([document.fonts.load('14px Fairway'),logo.decode().catch(()=>{})]);
  window.Vignette={FPS,OUT,load,frame,frames,ready,view,png:()=>canvas.toDataURL('image/png'),get scene(){return scene},get at(){return stepped},
    camera(change){zoom=change.zoom??zoom;shift={x:change.x??shift.x,y:change.y??shift.y};frame(Math.max(0,stepped))},get zoom(){return zoom},get shift(){return shift}};
})();
