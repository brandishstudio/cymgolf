/* Preview controls. The capture script doesn't use these: it asks the stage for frames directly. */
(() => {
  'use strict';
  const V=window.Vignette,$=id=>document.getElementById(id);let playing=false,start=0,from=0;
  const show=()=>{$('seek').value=V.at;$('clock').textContent=(V.at/V.FPS).toFixed(2)+' s · frame '+V.at+' of '+(V.frames()-1)};
  const go=n=>{V.frame(n);show()};
  function play(on){playing=on;$('play').textContent=on?'Pause':'Play';if(on){from=V.at>=V.frames()-1?0:V.at;start=performance.now()}}
  function tick(now){
    if(playing){const n=from+Math.floor((now-start)*V.FPS/1000);
      if(n>=V.frames()+30){from=0;start=now;go(0)}else if(n<V.frames()&&n!==V.at)go(n)}
    requestAnimationFrame(tick);
  }
  const camera=()=>V.camera({zoom:+$('zoom').value,x:-$('camx').value,y:-$('camy').value});
  function pick(id){V.load(id);$('seek').max=V.frames()-1;$('zoom').value=1;$('camx').value=$('camy').value=0;go(0);play(true)}
  for(const s of window.VignetteScenes)$('scene').add(new Option(s.title,s.id));
  $('scene').onchange=e=>{location.search='?scene='+e.target.value};$('play').onclick=()=>play(!playing);
  $('replay').onclick=()=>{go(0);play(true)};
  $('back').onclick=()=>{play(false);go(V.at-1)};$('next').onclick=()=>{play(false);go(V.at+1)};
  $('seek').oninput=e=>{play(false);go(+e.target.value)};
  for(const id of ['zoom','camx','camy'])$(id).oninput=camera;
  $('camreset').onclick=()=>{$('zoom').value=1;$('camx').value=$('camy').value=0;camera()};
  $('safe').onchange=e=>{document.querySelector('.safe').hidden=!e.target.checked};
  const wanted=new URLSearchParams(location.search).get('scene'),capture=new URLSearchParams(location.search).has('capture');
  V.ready.then(()=>{if(capture){V.load(wanted);V.frame(0);document.body.dataset.ready='1'}else{if(wanted)$('scene').value=wanted;pick($('scene').value);requestAnimationFrame(tick)}});
})();
