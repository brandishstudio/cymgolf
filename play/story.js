/* CymGolf opening: Gus the head groundskeeper welcomes the new owner. */
(() => {
  'use strict';
  // 24 x 24 original pixel portrait. Each letter is a palette color, '.' is clear.
  const FACE=[
    '........KKKKKKKK........',
    '......KKCCCCCCCCKK......',
    '.....KCCCCCCYYCCCCK.....',
    '....KCCCCCYYYYCCCCCK....',
    '....KCCCCCCYYCCCCCCK....',
    '....KccccccccccccccK....',
    '..KKBBBBBBBBBBBBBBBBKK..',
    '....KssssssssssssssK....',
    '....KSSSSSSSSSSSSSSK....',
    '....KSWWWWSSSSWWWWSK....',
    '...KsSSEeSSSSSSEeSSsK...',
    '...KsSSEESSSSSSEESSsK...',
    '...KsSRRSSShhSSSRRSsK...',
    '....KSSSSSSssSSSSSSK....',
    '....KSSWWWWWWWWWWSSK....',
    '....KSWWWWWWWWWWWWSK....',
    '....KSSSWSKKKKSWSSSK....',
    '....KSSSSSSSSSSSSSSK....',
    '.....KSSSSSSSSSSSSK.....',
    '......KKssssssssKK......',
    '...KLLLKssssssssKLLLK...',
    '..KGGLLLKKssssKKLLLGGK..',
    '.KGGGGGLLLKKKKLLLGGGGGK.',
    '.KGGGGGGGGGGGGGGGGGGGGK.'];
  const PAL={K:'#233b2b',C:'#3e7a3a',c:'#2f5a2c',B:'#24452a',Y:'#f2c14e',S:'#e0a878',s:'#c08158',h:'#f0c095',
    W:'#e4e1d3',E:'#233b2b',e:'#ffffff',R:'#e08a6a',M:'#8c3b2e',L:'#f4efdc',G:'#5f8a45'};
  const LINE='Welcome, boss! The course is yours now. Every fairway, every green, every tree.\nYour goal is to build a course that gets a 100/100 rating.';

  let dlg,face,fctx,scene,sctx,textEl,rest,done=null,raf=0,typed=0,typeStart=0,talking=false;
  function build(){
    dlg=document.createElement('dialog');dlg.id='story';dlg.className='story-screen';dlg.setAttribute('aria-label','Welcome to CymGolf');
    dlg.innerHTML='<div class="st-inner">'+
      '<div class="st-gus"><div class="st-frame"><canvas width="24" height="24" aria-hidden="true"></canvas></div>'+
      '<div class="st-name"><b>Gus</b><span>Head groundskeeper</span></div></div>'+
      '<div class="st-say" role="status"><p class="st-ghost st-text" aria-hidden="true">'+LINE+'</p><p class="st-text"></p><p class="st-full sr-only">'+LINE+'</p></div>'+
      '<div class="st-rest">'+
        '<button class="primary yellow" data-story="start">Try a practice hole</button></div></div>'+
      '<canvas class="st-scene" aria-hidden="true"></canvas>';
    document.body.appendChild(dlg);
    face=dlg.querySelector('.st-frame canvas');fctx=face.getContext('2d');
    scene=dlg.querySelector('.st-scene');sctx=scene.getContext('2d');
    textEl=dlg.querySelector('.st-text:not(.st-ghost)');rest=dlg.querySelector('.st-rest');
    dlg.addEventListener('cancel',e=>{e.preventDefault();finishTyping()});
    dlg.addEventListener('click',e=>{
      if(e.target.closest('[data-story]')){close();return}
      finishTyping();
    });
  }
  function paintFace(now){
    const blink=(now%3600)<140,talk=talking&&Math.floor(now/110)%2===0;
    fctx.clearRect(0,0,24,24);
    FACE.forEach((row,y)=>{for(let x=0;x<24;x++){
      let k=row[x];if(k==='.')continue;
      if(blink&&(y===10||y===11)&&(k==='E'||k==='e'))k=y===11?'K':'S';
      if(talk&&y===16&&k==='K'&&x>5&&x<18)k='M';
      if(talk&&y===17&&k==='S'&&x>=10&&x<=13)k='M';
      fctx.fillStyle=PAL[k];fctx.fillRect(x,y,1,1);
    }});
  }
  function paintScene(){
    const r=scene.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    scene.width=Math.round(r.width*dpr);scene.height=Math.round(r.height*dpr);
    const k=Math.max(2,Math.round(r.height*dpr/40)),w=scene.width/k,h=scene.height/k;
    sctx.setTransform(k,0,0,k,0,0);sctx.imageSmoothingEnabled=false;
    sctx.fillStyle='#2f5a2c';sctx.fillRect(0,h-9,w,9);sctx.fillStyle='#3e7a3a';sctx.fillRect(0,h-10,w,2);
    const art=window.FairArt;if(!art)return;
    const kinds=['pine','oak','birch','pine','bush','oak','pine','birch'];
    for(let x=6,i=0;x<w;x+=13+((i*7)%9),i++){
      if(Math.abs(x-w*.72)<10)continue;
      art.draw(sctx,kinds[i%kinds.length],x,h-5+(i%3),.9,i%4);
    }
    art.draw(sctx,'flag',Math.round(w*.72),h-6,1,1);
  }
  function finishTyping(){if(typed<LINE.length){typed=LINE.length;textEl.textContent=LINE;showRest()}}
  function showRest(){talking=false;if(!rest.classList.contains('on')){rest.classList.add('on');dlg.querySelector('[data-story]').focus()}}
  function frame(now){
    if(!dlg.open)return;
    if(typed<LINE.length){
      const n=Math.min(LINE.length,Math.floor((now-typeStart)/34));
      if(n!==typed){typed=n;textEl.textContent=LINE.slice(0,n);talking=true}
      if(typed>=LINE.length)setTimeout(showRest,250);
    }
    paintFace(now);raf=requestAnimationFrame(frame);
  }
  function close(){
    cancelAnimationFrame(raf);window.removeEventListener('resize',paintScene);if(dlg.open)dlg.close();
    const cb=done;done=null;if(cb)cb();
  }
  function open(onDone){
    if(!dlg)build();done=onDone;typed=0;textEl.textContent='';rest.classList.remove('on');
    dlg.showModal();paintScene();window.addEventListener('resize',paintScene);
    typeStart=performance.now()+450;raf=requestAnimationFrame(frame);
  }
  // Gus on a 24 x 24 canvas, for other screens.
  function portrait(c){FACE.forEach((row,y)=>[...row].forEach((k,x)=>{if(PAL[k]){c.fillStyle=PAL[k];c.fillRect(x,y,1,1)}}))}
  window.FairStory=Object.freeze({portrait,open,skipTyping:finishTyping});
})();
