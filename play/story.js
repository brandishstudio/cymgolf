(window.FairBuild||={})['story.js']='sig9004';
/* CymGolf opening: Gus the head groundskeeper welcomes the new owner. */
(() => {
  'use strict';
  // Gus, on a 48 x 48 grid: tweed flat cap, silver sideburns and mustache, open striped collar and a dark
  // cable-knit V-neck. An original character, drawn by hand in the game's colors.
  const SKIN={o:'#8d5540',d:'#b9775a',s:'#dc9c76',l:'#efbb95',r:'#d57d63'},SILVER={d:'#a9aca4',s:'#d4d5cb',l:'#f3f2e6'};
  function drawGus(c,{blink=false,talk=false}={}){
    const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},rows=(list,k)=>list.forEach(([x,y,w,h=1])=>r(x,y,w,h,k));
    // Sweater: shoulders, then ribs and cables.
    rows([[13,38,22],[9,39,30],[6,40,36],[4,41,40],[3,42,42],[2,43,44,5]],'#22292e');
    rows([[14,39,20],[10,40,28],[7,41,34],[5,42,38],[4,43,40],[3,44,42,4]],'#3a444a');
    for(let x=5;x<43;x+=3)r(x,x<9||x>38?45:43,1,5,'#2d363b');
    for(const x of [10,37])for(let y=42;y<48;y+=2){r(x,y,2,1,'#55626a');r(x+(y%4?1:0),y+1,1,1,'#55626a')}
    // Neck, open collar and shirt.
    rows([[18,35,12,3],[19,38,10,2],[21,40,6,1]],SKIN.d);rows([[20,36,8,2],[21,38,6,1]],SKIN.s);r(23,38,1,3,SKIN.o);
    rows([[20,41,8],[20,42,8],[21,43,6],[21,44,6],[22,45,4],[23,46,2]],'#e4e8f0');rows([[21,41,6],[22,42,4],[23,43,2]],SKIN.d);rows([[21,43,1,2],[26,43,1,2]],'#b4c2da');r(23,45,1,1,'#7e8ba6');
    rows([[14,37,4],[13,38,6],[12,39,8],[12,40,9],[13,41,8],[15,42,6],[18,43,3]],'#f3f4f2');rows([[30,37,4],[29,38,6],[28,39,8],[27,40,9],[27,41,8],[27,42,6],[27,43,3]],'#f3f4f2');
    for(const x of [14,17,31,34])r(x,38+(x===14||x===34?0:-1),1,x===17||x===31?6:3,'#c0cce0');
    rows([[12,41,1],[13,42,2],[15,43,3],[18,44,3],[35,41,1],[33,42,2],[30,43,3],[27,44,3]],'#a8b1bd');
    rows([[19,45,2],[20,46,2],[22,47,4],[27,45,2],[26,46,2]],'#1a2024');
    // Ears and head.
    rows([[9,21,4,7],[10,28,3],[35,21,4,7],[35,28,3]],SKIN.o);rows([[10,22,3,5],[35,22,3,5]],SKIN.r);rows([[11,23,1,3],[36,23,1,3]],SKIN.d);
    rows([[12,14,24,18],[13,32,22,2],[15,34,18,2],[17,36,14,1]],SKIN.o);
    rows([[13,15,22,17],[14,32,20,2],[16,34,16,2],[18,36,12,1]],SKIN.s);
    rows([[13,17,1,14],[34,17,1,14],[14,31,1,2],[33,31,1,2],[16,35,16],[13,16,22,1]],SKIN.d);
    rows([[17,17,14,1],[16,26,3,2],[29,26,3,2],[21,35,6,1]],SKIN.l);rows([[15,27,4],[14,28,5],[29,27,4],[29,28,5]],SKIN.r);
    // Laugh lines, crow's feet and a furrowed brow.
    rows([[20,17,8],[15,24,1],[14,25,1],[32,24,1],[33,25,1],[16,30,1,2],[31,30,1,2],[16,25,3],[29,25,3]],SKIN.d);
    // Silver sideburns and eyebrows.
    rows([[13,16,2,8],[14,24,1,3],[33,16,2,8],[33,24,1,3]],SILVER.s);rows([[13,17,1,5],[34,17,1,5]],SILVER.d);
    rows([[16,20,2],[17,19,5],[18,18,3],[30,20,2],[26,19,5],[27,18,3]],SILVER.l);rows([[21,20,1],[26,20,1],[15,21,1],[32,21,1]],SILVER.d);
    // Eyes.
    if(blink){rows([[17,23,4],[27,23,4]],SKIN.o)}
    else{rows([[17,22,4,2],[27,22,4,2]],'#f7f3e6');rows([[18,22,2,2],[28,22,2,2]],'#5b8294');rows([[18,22,1],[28,22,1]],'#1f2c33');rows([[17,21,4],[27,21,4]],SKIN.o);rows([[17,23,1],[20,23,1],[27,23,1],[30,23,1],[18,24,3],[27,24,3]],SKIN.d)}
    // Nose.
    rows([[22,21,4,6],[21,26,6,3]],SKIN.l);rows([[21,28,6]],SKIN.r);rows([[26,21,1,5],[27,26,1,2],[20,27,1,1]],SKIN.d);rows([[21,29,2],[25,29,2]],SKIN.o);
    // Smile, then the mustache over it.
    rows([[17,31,2],[29,31,2],[17,32,14],[18,33,12],[20,34,8]],'#7d332b');rows([[18,32,12],[19,33,10]],'#f4ecd6');if(talk)rows([[19,33,10],[20,34,8]],'#7d332b');rows([[16,30,1,2],[31,30,1,2]],SKIN.o);
    rows([[18,30,12],[17,31,5],[26,31,5]],SILVER.s);rows([[19,29,2],[27,29,2],[18,30,5],[25,30,5]],SILVER.l);rows([[22,31,4]],SILVER.d);
    // Flat cap: tweed crown leaning over a dark knit band.
    rows([[15,3,16],[11,4,24],[9,5,28],[8,6,31],[7,7,33],[7,8,34],[7,9,34],[7,10,34],[8,11,33],[9,12,32]],'#2a2320');
    const crown=[[15,4,16],[11,5,24],[10,6,28],[9,7,30],[8,8,31],[8,9,31],[8,10,31],[9,11,30]];
    for(const [x,y,w] of crown)for(let i=x;i<x+w;i++){const a=i%4,b=y%4;r(i,y,1,1,a===3&&b<2?'#8f4a3a':a===1&&b>1?'#5f6457':(i+y)%2?'#a39478':'#c4b698')}
    rows([[15,4,12],[11,5,6]],'#d6caac');
    rows([[7,11,3],[6,12,35],[6,13,35],[7,14,33],[9,15,29],[39,10,2,2]],'#1d2329');rows([[8,12,31,1]],'#39434b');for(let x=9;x<38;x+=2)r(x,13,1,2,'#2b343b');
    rows([[11,16,24,1]],SKIN.o);
  }
  const LINE='Welcome, boss! The course is yours now. Every fairway, every green, every tree.\nYour goal is to build a course that gets a 100/100 rating.';

  let dlg,face,fctx,scene,sceneAt=0,textEl,rest,done=null,raf=0,typed=0,typeStart=0,talking=false;
  function build(){
    dlg=document.createElement('dialog');dlg.id='story';dlg.className='story-screen';dlg.setAttribute('aria-label','Welcome to CymGolf');
    dlg.innerHTML='<canvas class="st-scene" aria-hidden="true"></canvas><div class="st-inner"><div class="st-card">'+
      '<div class="st-gus"><div class="st-frame"><canvas width="48" height="48" aria-hidden="true"></canvas></div>'+
      '<div class="st-name"><b>Gus</b><span>Head groundskeeper</span></div></div>'+
      '<div class="st-say" role="status"><p class="st-ghost st-text" aria-hidden="true">'+LINE+'</p><p class="st-text"></p><p class="st-full sr-only">'+LINE+'</p></div>'+
      '<div class="st-rest">'+
        '<button class="primary yellow" data-story="start">Try a practice hole</button></div></div></div>';
    document.body.appendChild(dlg);
    face=dlg.querySelector('.st-frame canvas');fctx=face.getContext('2d');scene=dlg.querySelector('.st-scene');
    textEl=dlg.querySelector('.st-text:not(.st-ghost)');rest=dlg.querySelector('.st-rest');
    dlg.addEventListener('cancel',e=>{e.preventDefault();finishTyping()});
    dlg.addEventListener('click',e=>{
      if(e.target.closest('[data-story]')){close();return}
      finishTyping();
    });
  }
  function paintFace(now){
    const blink=(now%3600)<140,talk=talking&&Math.floor(now/110)%2===0;
    fctx.clearRect(0,0,48,48);drawGus(fctx,{blink,talk});
  }
  function paintScene(){scene.stale=true}
  function finishTyping(){if(typed<LINE.length){typed=LINE.length;textEl.textContent=LINE;showRest()}}
  function showRest(){talking=false;if(!rest.classList.contains('on')){rest.classList.add('on');dlg.querySelector('[data-story]').focus()}}
  function frame(now){
    if(!dlg.open)return;
    if(typed<LINE.length){
      const n=Math.min(LINE.length,Math.floor((now-typeStart)/34));
      if(n!==typed){typed=n;textEl.textContent=LINE.slice(0,n);talking=true}
      if(typed>=LINE.length)setTimeout(showRest,250);
    }
    paintFace(now);
    // The practice land behind him, at a gentle rate: only the flag and clouds move.
    if(now-sceneAt>90||scene.stale){sceneAt=now;window.FairPractice?.backdrop(scene,now)}
    raf=requestAnimationFrame(frame);
  }
  function close(){
    cancelAnimationFrame(raf);window.removeEventListener('resize',paintScene);if(dlg.open)dlg.close();
    const cb=done;done=null;if(cb)cb();
  }
  function open(onDone){
    if(!dlg)build();done=onDone;typed=0;textEl.textContent='';rest.classList.remove('on');
    dlg.showModal();paintScene();sceneAt=0;window.addEventListener('resize',paintScene);
    typeStart=performance.now()+450;raf=requestAnimationFrame(frame);
  }
  // Gus on any square canvas, for other screens.
  function portrait(c,close=false){const k=c.canvas.width/48;c.save();c.scale(k,k);if(close){c.scale(4/3,4/3);c.translate(-6,-2)}drawGus(c);c.restore()}
  // Gus on any square canvas, talking for a moment and then just blinking. Returns a stop function.
  function live(canvas,ms=1700){
    const c=canvas.getContext('2d'),k=canvas.width/48,from=performance.now(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;let on=true,last='';
    c.imageSmoothingEnabled=false;
    const step=now=>{
      if(!on||!canvas.isConnected)return;
      const blink=!still&&(now%3600)<140,talk=!still&&now-from<ms&&Math.floor(now/110)%2===0,key=blink+'|'+talk;
      if(key!==last){last=key;c.save();c.scale(k,k);c.clearRect(0,0,48,48);drawGus(c,{blink,talk});c.restore()}
      if(!still)requestAnimationFrame(step);
    };
    step(from);return ()=>{on=false};
  }
  window.FairStory=Object.freeze({live,portrait,open,skipTyping:finishTyping});
})();
