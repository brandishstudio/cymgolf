/* Recording only: loads the game's clubhouse with its glows, steam and smoke moving in clear steps. The tiny
   frame-by-frame shimmer is invisible at this size but makes the clip several times heavier. */
(() => {
  const ask=new XMLHttpRequest();ask.open('GET','../../play/clubscene.js',false);ask.send();let s=ask.responseText;
  const swap=(a,b)=>{if(s.split(a).length!==2)throw new Error('clubhouse.js no longer fits clubscene.js at: '+a);s=s.replace(a,()=>b)};
  swap("c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(p.x, p.y, r, r * .6","c.globalAlpha = r > 25 ? .13 : Math.round(a / .1) * .1; c.fillStyle = col; c.beginPath(); c.ellipse(p.x, p.y, r, r * .6");
  swap("const A = window.FairArt;\n    // Lawn","t = Math.floor(t / 120) * 120;const A = window.FairArt;\n    // Lawn");
  (0,eval)(s);
})();
