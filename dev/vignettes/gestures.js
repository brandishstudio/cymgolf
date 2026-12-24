/* Vignette-only poses. The game's golfer art has walk, setup, swing and standing poses, but nobody
   ever hands over a drink, sips it or holds out a ball. This page loads its own copy of golfers.js and
   adds one extra pose to that copy, "act", which is the standing pose with movable hands and head, plus
   an outstretched arm for the drinks cart driver. The game's file isn't changed, and every existing
   pose draws exactly as before. If golfers.js changes shape, this stops with an error instead of guessing. */
(() => {
  'use strict';
  const file='../../play/assets/golfers.js',ask=new XMLHttpRequest();
  ask.open('GET',file,false);ask.send();if(ask.status!==200)throw new Error('Could not read '+file);
  let source=ask.responseText;
  const swap=(find,put)=>{if(source.split(find).length!==2)throw new Error('gestures.js no longer fits golfers.js at: '+find);source=source.replace(find,()=>put)};
  // Held items. Same tube drawing and shading as a club or bag.
  swap("  function golfer(m,v,action,t,club,amp,bagDown){",`  let act=null;
  function held(m,hand,what,lean){
    if(what==='ball'){m.dot(offset(hand,.35,0,.75),.62,'fffce2');return}
    if(what!=='cup')return;
    const at=k=>offset(hand,.45-lean*k*.95,0,-.75+k*(1-lean*.35));
    m.tube(at(0),at(1.9),.62,.78,'d9973a');m.tube(at(1.75),at(2.15),.82,.84,'fff3c6');
  }
  function golfer(m,v,action,t,club,amp,bagDown){
    if(action==='act'&&act.only==='bag'){m.shadow(1.9,.9);bag(m,[0,0,.3],[-1.1,-1,4.4],v);return}
    if(action==='act'){
      const shirt=outfit?outfit.shirt:shirts[v%shirts.length],skin=skins[v%skins.length],pants=outfit?outfit.pants:trousers[v%trousers.length];m.shadow(4.15,1.48);
      const breathe=Math.sin(t*tau)*.10,wide=Math.pow(girth,.4);
      if(bagDown)bag(m,[-1.1,-2.9,.3],[-2.2,-3.9,4.4],v);
      const drop=act.drop||0,q=act.squat||0;
      if(drop>0){
        // Trousers on their way to the ankles, in one piece with the belt. Polka dot boxers stay put.
        const top=mix(6.5,1.75,drop),wide=mix(1.02,1.42,drop);
        for(const side of [-1,1]){
          const hip=[mix(0,-2.1,q),side*.94,mix(6.20,2.75,q)],knee=[mix(.10,1.75,q),side*mix(1.05,1.5,q),mix(3.48,3.75,q)],foot=[0,side*1.10,.04];
          limbs(m,hip,knee,foot,skin,-.10*side);
          m.tube(hip,blend(hip,knee,.62),1.12,1.16,'fbf6e6');
          for(const [f,s,z] of [[1.0,.35,5.5],[.95,-.3,4.6],[-1.0,.3,5.4],[-.95,-.35,4.6],[.1,side*1.05,5.0],[-.35,side*1.0,6.0]])m.dot(q>0?[hip[0]+f+(6.2-z)*q,side*1.0+s,hip[2]+(z-6.2)*(1-q)+.45*q]:[f,side*1.0+s,z],.34,'d2453c');
          m.tube([0,side*1.02,Math.max(1.3,top-.6)],[0,side*1.10,.95],wide,wide*.92,pants);
        }
        m.jacket([0,0,top-.85],[1.35,1.95],0,[0,0,top-.1],[1.4,2.05],0,pants);
        m.jacket([0,0,top-.1],[1.42,2.08],0,[0,0,top+.25],[1.42,2.08],0,'495b54');
      }
      for(const side of [-1,1]){
        if(!drop)limbs(m,[0,side*.94,6.20],[.10,side*1.05,3.48],[0,side*1.10,.04],pants,-.10*side);
        const shoulder=[mix(.12,.35,q),side*1.67*wide,mix(10.81,7.15,q)],hand=blend(side<0?act.l:act.r,[2.35,side*1.15,4.75],q),raise=clamp((hand[2]-7.3)/2.5,0,1);
        const elbow=q>0?blend([.25,side*1.95,8.62],[.75,side*2.15,5.2],q):blend([.25,side*1.95,8.62],offset(blend(shoulder,hand,.5),-.25,side*.55,-.95),raise);
        arm(m,shoulder,elbow,hand,shirt,skin,side<0&&!outfit);
        held(m,hand,side<0?act.inL:act.inR,act.lean||0);
      }
      body(m,[mix(0,-2.1,q),0,mix(6.22,2.95,q)],[mix(.13,.15,q),0,mix(10.80,7.1,q)],0,0,v);head(m,[mix(.20,.75,q),0,mix(13.77,10.0,q)+breathe],act.look||0,v,act.tilt||0);
      if(act.club)clubDraw(m,act.r,[2.23,2.83,.34],club);
      return;
    }`);
  // The drinks cart driver reaches out over the side with a cup.
  swap("const hand=at(1.92,-1.73+side*.93,7.21),elbow=at(-.47,-1.54+side*1.37,7.56);",
    "const out=side<0&&act?act.out:0,hand=blend(at(1.92,-1.73+side*.93,7.21),at(1.7,-5.5,8.3),out),elbow=blend(at(-.47,-1.54+side*1.37,7.56),at(-.3,-4.35,7.6),out);if(side<0&&act)held(m,hand,act.inL,0);");
  swap("carry?1:0].join('/')","carry?1:0,anim.act?JSON.stringify(anim.act):''].join('/')");
  swap("mode==='setup'||mode==='rest');","mode==='setup'||mode==='rest'||mode==='act');");
  // With the trousers down, the hips and waistband are the boxers.
  swap("pants=outfit?outfit.pants:trousers[v%trousers.length];\n    const torso","pants=act&&act.drop?'fbf6e6':outfit?outfit.pants:trousers[v%trousers.length];\n    const torso");
  swap("[1.33*G,1.72*W],hipYaw,'495b54');","[1.33*G,1.72*W],hipYaw,act&&act.drop?'d2453c':'495b54');");
  swap("carrying=carry;","carrying=carry;act=anim.act||null;");
  (0,eval)(source+'\n//# sourceURL=vignette-golfers.js');
})();
