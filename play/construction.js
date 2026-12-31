(window.FairBuild||={})['construction.js']='sig9003';
/* The construction crew. Confirming a hole builds it in the game right away (one charge, saved), and
   this plays about 20 seconds of work over it: stakes, bulldozers clearing to dirt, an excavator and
   dump truck, men with shovels, a roller, then a seeder that brings the finished hole in behind it.
   Everything here is drawing: view.js calls ground(), items() and quote(), ui.js starts and ends it.
   Nothing is saved, so closing the game mid-build just shows the finished hole next time. */
(() => {
  'use strict';
  const A=window.FairWorld,TIME=20;
  const PHASES=[[0,'Staking the route'],[2.4,'Clearing the land'],[5.2,'Moving dirt'],[8.6,'Shaping the green'],[10,'Rolling it flat'],[12.8,'Laying the turf'],[16.9,'Planting the flag'],[18.2,'Done. Mostly on budget']];
  // Two lines a build, one from each list. Lists are picked through in order, so a line doesn't come back
  // until the rest have had a turn (keep each total away from multiples of 7).
  const QUIPS=[['That was the good shovel.','Measure twice, dig once. We measured once.','Is it lunch? It feels like lunch.','Who parked the truck on the fairway?','I’ve moved this dirt three times today.',
      'My other job is sitting down.','Found a ball. Finders keepers.','You dig, I’ll point.','Somebody’s phone is in that hole.','The digger’s in reverse. That’s why it beeps.','I called the green. You get the tee.','There’s a worm here with seniority.',
      'Left a bit. Your other left.','Why is it always uphill to the truck?','I’m not lost. I’m surveying.','Dave said it’d take ten minutes. Dave’s not here.'],
    ['Nobody told me golf had this much dirt.','The plans were upside down. We’re fine.','If anyone asks, that hill was already there.','Did we order the bunker or did that just happen?','It’s level if you tilt your head.',
      'Tell them the bump is strategic.','Par 4? I’d have made it a parking lot.','Do not walk on it. Rick. Rick!','That’s grass now. Everybody back away slowly.','Best one yet. We say that every time.','I shot 118 on the last one we built.',
      'Whoever plays this first owes me a sandwich.','Leftover dirt goes behind the clubhouse. Nobody look.','Who’s got the flag? Who had the flag?','They’re paying us to play in the mud.','We should sign it somewhere.','Golfers will ruin this by Tuesday.']];
  // A few that only make sense in one place, mixed in with the rest.
  const LOCAL={coast:[['The gull took my sandwich. Again.','Careful with that one. Next stop, ocean.'],['Nice view. Terrible place for a slice.']],
    desert:[['Dug two feet down. More desert.','That cactus moved. I saw it.'],['Sand trap? The whole place is a sand trap.']],
    mountain:[['Hit rock. Hit it again. Still rock.','A deer is watching us. Look busy.'],['The ball flies farther up here. So do the hard hats.']],
    countryside:[['A rabbit just filed a complaint.','Mind the ducks. They were here first.'],['Smells like fresh grass and overtime.']]};
  const SOIL={countryside:['#8a6040','#97694a','#a57651','#75502f'],mountain:['#7d5b42','#89664b','#967256','#694a33'],coast:['#9a7449','#a98253','#b8905f','#82603a'],desert:['#b98a55','#c59661','#d2a56f','#9f7343'],links:['#8d6d48','#9b7a52','#ab895f','#765a39']};
  const FLAT={countryside:['#b28660','#bb8f68','#a87c56'],mountain:['#a27e61','#ab886a','#987457'],coast:['#c19b69','#caa573','#b68f5e'],desert:['#d8b07b','#dfb986','#cda36d'],links:['#b2936b','#bc9d75','#a68760']};
  const YEL='f0b32c',DARK='38403d',TRACK='474a44',GLASS='8ec4cf',STEEL='b9c2bd';
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hash=A.hash;

  // ---------- Machines ----------
  const SIZE=[156,146,78,108],BIG=[196,176,98,126];
  const box=(m,f,s,z,l,b,h,col)=>m.box([f,s,z],l,b,h,0,col);
  function tracks(m,len,gauge,wide,t){
    for(const s of [-gauge,gauge]){
      box(m,0,s,.9,len,wide,2.6,TRACK);box(m,0,s,.1,len-2.6,wide,.9,'34373a');box(m,0,s,3.4,len-2.2,wide,.5,'565a52');
      for(let i=0;i<7;i++){const f=-len/2+1.4+((i/7+t)%1)*(len-2.8);box(m,f,s,3.85,.7,wide+.1,.35,'7d7f74')}
      for(let i=0;i<4;i++)m.dot([-len/2+2.4+i*(len-4.8)/3,s+Math.sign(s)*(wide/2+.05),1.7],.85,'8a8c80');
    }
  }
  function cab(m,f,s,z,l,b,h,col){
    box(m,f,s,z,l,b,h*.36,col);box(m,f,s,z+h*.36,l-.5,b-.5,h*.5,GLASS);
    for(const x of [-1,1])for(const y of [-1,1])m.tube([f+x*(l/2-.25),s+y*(b/2-.25),z+h*.3],[f+x*(l/2-.25),s+y*(b/2-.25),z+h*.9],.3,.3,col);
    box(m,f,s,z+h*.86,l+.6,b+.6,h*.14,col);
  }
  function dozer(m,t,load){
    m.shadow(12.5,5);tracks(m,15.5,4.8,2.9,t);
    box(m,1.2,0,3,12,6.6,2.4,'d79a22');box(m,3.6,0,5.2,7.4,5.2,3.6,YEL);box(m,7.4,0,4.4,.5,4.6,3.8,DARK);
    m.tube([4.2,1.5,8.6],[4.2,1.5,12.2],.5,.45,'5b615a');cab(m,-3.2,0,5.2,6.2,6.6,8.2,YEL);
    for(const s of [-6.6,6.6])m.tube([1,s,2.4],[9.6,s,2.2],.55,.55,'d79a22');
    box(m,10.2,0,.5,1.1,15,5.6,'e6a628');box(m,10.9,0,.3,.5,15.2,1.1,STEEL);
    if(load){m.jacket([12.6,0,0],[2.6,6.8],0,[11.6,0,3.8],[1,5.2],0,'8a6040');m.jacket([13,2.6,0],[1.7,2],0,[12.6,2.6,2],[.7,1],0,'97694a')}
    m.dot([-6.4,0,13.4],.7,'ff8a2a');
  }
  // reach: 0 bucket in the dirt, 1 lifted over the truck. yaw turns the house on its tracks.
  function digger(m,k,{turn},reach,yaw,full){
    m.shadow(10,4.6);tracks(m,13,4.3,2.7,0);
    const at=(f,s,z)=>turn([0,0,0],f,s,z,yaw),b=(f,s,z,l,w,h,c)=>m.box(at(f,s,z),l,w,h,yaw,c);
    b(0,0,3.8,5,5,1,DARK);b(-1.6,0,4.8,10.5,7.6,3.8,YEL);b(-5.8,0,4.6,2.4,7.8,4.4,'d79a22');
    b(1.6,2.1,4.8,4.4,3.4,3,YEL);b(1.6,2.1,7.8,3.9,2.9,4,GLASS);b(1.6,2.1,11.7,4.8,3.7,.7,YEL);
    const e=k.mix(11.6,9.4,reach),ez=k.mix(13.6,18.2,reach),w=k.mix(16.6,16,reach),wz=k.mix(3.6,13,reach);
    const base=at(2.8,-1.6,7.4),knee=at(e,-1.6,ez),wrist=at(w,-1.6,wz),tip=at(w-k.mix(3.4,1.6,reach),-1.6,wz-k.mix(3,2.6,reach));
    m.tube(base,knee,1.15,.95,YEL);m.tube(knee,wrist,.95,.7,'d79a22');m.tube(at(4.4,-1.6,8.4),at((2.8+e)/2+1,-1.6,(7.4+ez)/2-.6),.42,.42,STEEL);
    m.tube(wrist,tip,1.7,1.9,DARK);m.tube(at(w-1.2,-3,wz-1.4),at(w-1.2,-.2,wz-1.4),1.5,1.5,'565a52');
    if(full)m.dot(at(w-1.6,-1.6,wz-.2),2,'8a6040');
  }
  function truck(m,k,t,load){
    m.shadow(15,5);for(const f of [-8,-3.4,8])for(const s of [-4.1,4.1])k.wheel(m,f,s,2.5,t,0);
    box(m,0,0,2.6,23,6.4,1.4,DARK);cab(m,8.4,0,3.8,6.2,8,8.4,YEL);box(m,11.7,0,3,.7,8,2.6,'d79a22');
    for(const s of [-2.8,2.8])box(m,12.05,s,4,.3,1.4,.8,'fff0b8');
    const r=(f,s,z,l,w)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[f+a*l/2,s+b*w/2,z]);
    m.solid(r(-3.6,0,4.6,13.4,7),r(-3.6,0,10,15.6,9.2),YEL);box(m,-3.6,0,10.02,13.8,7.6,.2,load?'8a6040':'6a4f1c');
    for(const f of [-9,-5.4,-1.8,1.8])for(const s of [-4.45,4.45])box(m,f,s,5.6,.7,.5,4,'d79a22');
    if(load)m.jacket([-3.6,0,9.8],[6.2,3.5],0,[-3.6,0,9.8+3.4*load],[2.6,1.5],0,'97694a');
  }
  function drum(m,k,f,r,half,t,col){
    const ring=s=>k.points.map(([a,b])=>[f+a*r,s,r-b*r]);m.solid(ring(-half),ring(half),col);
    for(let i=0;i<3;i++){const a=(t+i/3)*k.tau;m.tube([f+Math.sin(a)*r*.97,-half,r+Math.cos(a)*r*.97],[f+Math.sin(a)*r*.97,half,r+Math.cos(a)*r*.97],.22,.22,'8b938c')}
  }
  function roller(m,k,t){
    m.shadow(12,4.8);drum(m,k,7,3.7,5,t,STEEL);for(const s of [-3.9,3.9])k.wheel(m,-5.6,s,3.1,t,0);
    for(const s of [-5.6,5.6])m.tube([1,s,4.4],[7,s,3.7],.6,.6,'d79a22');box(m,1.4,0,3.8,1.4,11.6,1.6,'d79a22');
    box(m,-5.4,0,4.6,8,6,4,YEL);box(m,-9.5,0,5,.4,4.6,3,DARK);cab(m,-.9,0,5,4.4,6.2,8,YEL);
  }
  function seeder(m,k,t){
    m.shadow(15,5);for(const f of [-8,-3.4,8])for(const s of [-4.1,4.1])k.wheel(m,f,s,2.5,t,0);
    box(m,0,0,2.6,23,6.4,1.4,DARK);cab(m,8.4,0,3.8,6.2,8,8.4,'f2efe2');for(const s of [-2.8,2.8])box(m,12.05,s,4,.3,1.4,.8,'fff0b8');
    const ring=(f,r)=>k.points.map(([a,b])=>[f,a*r,8+b*r]);
    m.solid(ring(-10.6,3),ring(-9.8,4.2),'4f9a58');m.solid(ring(-9.8,4.2),ring(2.8,4.2),'4f9a58');m.solid(ring(2.8,4.2),ring(3.6,3),'4f9a58');
    for(const f of [-6.6,-.6])m.solid(ring(f-.5,4.35),ring(f+.5,4.35),'f2efe2');
    m.tube([-4,0,12],[-4,0,14.4],.9,.9,DARK);m.tube([-4,0,14.2],[-8.6,0,15.6],.6,.8,STEEL);
  }
  // ---------- People ----------
  const SUIT={shirt:'f47b20',pants:'e56a15',cap:'f7cf3d',hard:1},BOSS={...SUIT,cap:'f7f3e6'};
  // The Irish Links is built by hand: no machines, just men with scythes, spades, rakes and barrows, so
  // the land keeps the shape it had. Flat caps and waistcoats instead of hard hats.
  const OLD=[['efe6cf','6a5a45','5b5246','6b6251'],['c9d0cf','4d5a55','4a4d50','4f5a54'],['e3d3b0','7a5f43','564a3d','7d6b50'],['b9c4c9','5b5046','60564a','57504a']]
    .map(([shirt,vest,pants,cap])=>({shirt,vest,pants,cap,hat:'flat'}));
  const MASTER={shirt:'efe6cf',vest:'3f4a44',pants:'6b5c48',cap:'8a7a5c',hat:'flat'};
  const HANDS=[[0,'Walking the ground'],[2.4,'Scything the fairway'],[5.2,'Cutting turf by hand'],[8.6,'Shaping the green'],[10,'Raking it smooth'],[12.8,'Sowing the seed'],[16.9,'Planting the flag'],[18.2,'Done. The dunes did most of it']];
  const TALK=[['The wind did the design work.','We’re not moving that dune. It was here first.','My back’s drawing its own plans.','Is it lunch? It feels like lunch.','A sheep did the front half.','It’s only rain. It’ll pass by spring.',
      'My father cut this same bit of grass.','Kettle’s on. That’s us for an hour.','Mind the gorse. The gorse won’t mind you.','Sharpen it again. The scythe, not the pencil.','That hare’s been past four times. He’s curious.'],
    ['Leave the bumps. The bumps are the hole.','Bulldozer? What’s a bulldozer?','Flattest bit gets the flag. That’s the plan.','It was a golf hole already. We just told it.','You’ll lose a ball there. We left it that way.','If it’s windy, it’s a par 5. If it’s not, wait.',
      'Two hundred years from now they’ll blame the weather.','The bounce goes left. No, we’re not fixing it.','Grand. That’ll do. Pub?','The dune gets a say in every putt.']];
  // One man at a job. t runs 0 to 1 through the stroke, step is the stride (0 standing).
  function hand(m,k,act,t,v,step,wear){
    k.setSkin(v);const skin=k.skins[v%k.skins.length];m.shadow(4.4,1.6);
    let lean=.3,yaw=0,hands=[[1.6,-2,7.6],[1.6,2,7.6]],tools=()=>{};
    if(act==='scythe'){
      // Swing low from right to left through the grass, then carry it back.
      const cut=smooth(t/.42),a=t<.42?1-2*cut:-1+2*smooth((t-.42)/.58);yaw=a*.62;lean=.75;const w=a*.95+.1,z=t<.42?.5:.5+1.1*Math.sin((t-.42)/.58*Math.PI);
      const top=k.turn([0,0,10.2],1.3,1.7,0,yaw),heel=k.turn([0,0,z],6.6,1.2,0,w);hands=[k.blend(top,heel,.42),k.blend(top,heel,.12)];
      tools=()=>{m.tube(top,heel,.36,.36,'b98a55');m.tube(heel,k.turn([0,0,z],7.4,-1.6,0,w),.5,.4,'dfe7e2');m.tube(k.turn([0,0,z],7.4,-1.6,0,w),k.turn([0,0,z],6.6,-4.4,.1,w),.4,.15,'dfe7e2')};
    }else if(act==='rake'){
      const r=.5+.5*Math.cos(t*k.tau),f=k.mix(4.4,8.2,r);lean=.35+.45*r;const head=[f,0,.5],top=[k.mix(.2,1.4,r),.5,9.6];hands=[k.blend(top,head,.42),k.blend(top,head,.1)];
      tools=()=>{m.tube(top,head,.32,.32,'c0925a');m.tube([f,-2.3,.6],[f,2.3,.6],.34,.34,'8a6a42');for(let i=-2;i<=2;i++)m.dot([f+.1,i,.15],.3,'6a5030')};
    }else if(act==='barrow'){
      lean=.45;hands=[[3,-1.7,6],[3,1.7,6]];
      tools=()=>{for(const q of [-1.7,1.7]){m.tube([2.4,q,6],[11.4,q*.35,2],.36,.36,'9a7040');m.tube([5.6,q,4.6],[5.2,q,.4],.3,.3,'9a7040')}
        const r=(f,z,l,w)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[f+a*l/2,b*w/2,z]);m.solid(r(8,3.6,4,3.2),r(8,6.4,6.2,5.2),'8a6238');k.wheel(m,12,0,1.7,t,0);
        if(v>=100)m.jacket([8,0,6.2],[2.8,2.3],0,[8,0,8.2],[1.5,1.1],0,'6f9a48')};
    }else if(act==='sow'){
      const a=t<.4?k.mix(-.5,1.1,smooth(t/.4)):k.mix(1.1,-.5,smooth((t-.4)/.6));lean=.1;hands=[k.turn([0,0,8.8],3.7,0,0,-a),[1.7,1.4,7.4]];
      tools=()=>{m.jacket([1.1,2.2,5.2],[1.5,1.3],0,[1.1,2.1,7.9],[1.3,1.1],0,'d2b98a');m.tube([.6,1.7,8],[0,-1.4,11.6],.3,.3,'a88a5c')};
    }
    const swing=Math.sin(t*k.tau)*step,waist=[0,0,6.2-.2*lean],chest=[1.4*lean,0,10.6-.9*lean];
    if(act==='barrow'||act==='sow')lean+=0;
    for(const q of [-1,1]){const f=step?q*(act==='scythe'?1.1:1.9)*swing:q*(act==='rake'?1.2:.5),up=step?Math.max(0,-q*Math.cos(t*k.tau))*.8*step:0;
      k.limbs(m,[waist[0],q*1,6],[f*.6+.5,q*1.25,3.4+up*.5],[f,q*1.35,.04+up],wear.pants,-.12*q)}
    k.body(m,waist,chest,0,yaw,v);
    for(const [n,q] of [[0,-1],[1,1]]){const sh=k.turn(chest,0,q*1.7,0,yaw),h=hands[n];k.arm(m,sh,k.offset(k.blend(sh,h,.5),-.6,q*.7,-.7),h,wear.shirt,skin,false)}
    tools();k.head(m,[chest[0]+.35+.4*lean,0,13.75-1.4*lean],yaw*.5,v,.4*lean);
  }
  function band(m,k){m.jacket([0,0,7.6],[1.5,1.86],0,[0,0,8.25],[1.54,1.92],0,'f8f0a0')}
  function shovel(m,k,top,tip){
    m.tube(top,tip,.36,.36,'c0925a');m.tube(k.offset(top,0,-.7,0),k.offset(top,0,.7,0),.34,.34,DARK);
    const u=tip.map((v,i)=>v-top[i]),l=Math.hypot(...u),end=tip.map((v,i)=>v+u[i]/l*1.9);m.tube(tip,end,.95,.75,STEEL);
  }
  function worker(m,k,act,t,v,wear=SUIT){
    k.setSkin(v);const skin=k.skins[v%k.skins.length],shirt=wear.shirt;
    if(act==='walk'||act==='stand'){
      k.golfer(m,v,'walk',t,'iron',act==='walk'?1:0,false);if(wear.hard)band(m,k);
      if(act==='walk')shovel(m,k,[2.6,1.5,8.2],[-4.6,1.9,13.6]);return;
    }
    m.shadow(4.4,1.6);
    let lean=0,yaw=0,hands,top,tip;
    if(act==='lean'){hands=[[2.1,-.5,8.6],[2.1,.5,9]];top=[2.2,0,8.8];tip=[2.3,0,1.6]}
    else if(act==='cheer'){const up=.5*Math.sin(t*k.tau);hands=[[.4,-3.9,17.6+up],[.4,3.9,17.6-up]]}
    else if(act==='plant'){hands=[[2.4,-.4,8.4],[2.4,.4,6.8]]}
    else{ // dig: drive the blade in, lift, throw it over the shoulder, come back.
      const down=t<.4?smooth(t/.4):t<.52?1:1-smooth((t-.52)/.2),toss=t<.6?0:t<.78?smooth((t-.6)/.18):1-smooth((t-.78)/.22);
      lean=.35+.65*down;yaw=.9*toss;const z=k.mix(k.mix(3.4,.3,down),8.6,toss);
      tip=k.turn([0,0,z],k.mix(5.2,4.6,toss),.3,0,yaw);top=k.turn([0,0,k.mix(8.6,8.4,toss)],1.2,-.4,0,yaw);
      const low=k.blend(top,tip,.52);hands=[k.blend(top,tip,.04),low];
    }
    const waist=[-.3*lean,0,6.15-.3*lean],chest=[1.5*lean,0,10.6-1.1*lean];
    for(const s of [-1,1]){
      const f=act==='dig'?(s<0?1.7:-1.3):0;
      k.limbs(m,[waist[0],s*1,6],[f*.6+.35+lean*.5,s*1.25,3.4],[f,s*1.35,.04],wear.pants,-.12*s);
    }
    k.body(m,waist,chest,0,yaw*.6,v);
    if(wear.hard)m.jacket([k.mix(waist[0],chest[0],.36),0,7.6-.3*lean],[1.5,1.86],0,[k.mix(waist[0],chest[0],.48),0,8.2-.35*lean],[1.54,1.92],0,'f8f0a0');
    for(const [n,s] of [[0,-1],[1,1]]){
      const sh=k.turn(chest,0,s*1.7,0,yaw*.6),h=hands[n],el=act==='cheer'?[.2,s*3.4,13.2]:k.offset(k.blend(sh,h,.5),-.7,s*.6,-.7);
      k.arm(m,sh,el,h,shirt,skin,true);
    }
    if(tip)shovel(m,k,top,tip);
    k.head(m,[chest[0]+.35+.5*lean,yaw*.5,13.75-1.7*lean],yaw*.7,v,.45*lean);
  }

  // ---------- The job ----------
  // What the ground looked like before the hole went in. Taken by ui.js just before G.makeHole.
  function before(G){const s=G.s;return {tiles:{...s.tiles},holes:s.holes.slice(),objects:A.props(s).map(p=>({...p}))}}
  function create({G,view,hole,old=null,prior}){
    const K=view.kit,s=G.s,line=(hole.points||[[hole.tee.x,hole.tee.y],[hole.pin.x,hole.pin.y]]).map(p=>[...p]);
    const oldLine=old?(old.points||[[old.tee.x,old.tee.y],[old.pin.x,old.pin.y]]):null;
    const seg=[];let L=0;for(let i=1;i<line.length;i++){const d=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);seg.push({a:line[i-1],b:line[i],d,s:L});L+=d}
    const was={...s,tiles:prior.tiles,holes:prior.holes},art=window.FairGolfArt;
    let T=0,last=0,turn=-1,fine=1,over=null,overCtx=null,data=null,px=null,painted=-1,ended=false;
    const near=(x,y,pts)=>{let best=Infinity,at=0,len=0;for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1],dx=pts[i][0]-ax,dy=pts[i][1]-ay,d=Math.hypot(dx,dy)||1,t=clamp(((x-ax)*dx+(y-ay)*dy)/(d*d),0,1),g=Math.hypot(x-ax-t*dx,y-ay-t*dy);if(g<best){best=g;at=len+t*d}len+=d}return [best,at]};
    // Point at distance d along the hole, off tiles to its right.
    const along=(d,off=0)=>{const q=seg.find(g=>d<=g.s+g.d)||seg.at(-1),t=clamp((d-q.s)/q.d,0,1),ux=(q.b[0]-q.a[0])/q.d,uy=(q.b[1]-q.a[1])/q.d;return {x:q.a[0]+ux*q.d*t-uy*off,y:q.a[1]+uy*q.d*t+ux*off,dir:Math.atan2(uy,ux)}};
    const dry=(x,y)=>A.valid(x,y)&&!['water','outside'].includes(A.material(was,x,y))&&!A.houseArea(x,y);
    // Which way machines come and go: a dry way in, from the clubhouse side if there is one.
    const gate=p=>{const home=Math.atan2(A.HOUSE.y-p.y,A.HOUSE.x-p.x);
      for(let n=0;n<12;n++){const a=home+(n%2?1:-1)*Math.ceil(n/2)*Math.PI/6;let ok=true;
        for(let r=.8;r<=4.4;r+=.6){const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r,m=dry(x,y)&&A.material(was,x,y);if(!m||m==='green'||m==='tee'){ok=false;break}}
        if(ok&&near(p.x+Math.cos(a)*4,p.y+Math.sin(a)*4,line)[0]>2.4)return {x:p.x+Math.cos(a)*4.4,y:p.y+Math.sin(a)*4.4}}
      return {x:p.x,y:p.y}};
    const teeGate=gate(hole.tee),pinGate=gate(hole.pin);
    // ---------- Staying out of the water ----------
    // Machines never drive through a lake, river or the ocean. A bridge counts as ground.
    const wetness=new Map();
    const firm=(x,y)=>dry(x,y)&&!A.amenityAt(s,x,y);
    const clear=(x,y)=>firm(x,y)&&(A.material(was,x,y)==='path'||[[.42,0],[-.42,0],[0,.42],[0,-.42]].every(([a,b])=>firm(x+a,y+b)));
    const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),length=p=>p.reduce((n,q,i)=>i?n+gap(p[i-1],q):0,0);
    const open=(a,b)=>{const n=Math.ceil(gap(a,b)/.2);for(let i=0;i<=n;i++)if(!clear(a.x+(b.x-a.x)*i/(n||1),a.y+(b.y-a.y)*i/(n||1)))return false;return true};
    // 0 is no way through; more is ground better left alone (shorelines, other holes' greens and tees).
    const cost=(i,j)=>{const k=i+','+j;let v=wetness.get(k);if(v===undefined){const x=i/2,y=j/2;v=!clear(x,y)?0:1;if(v){const m=A.material(was,x,y);if(m==='green'||m==='tee')v+=5;if(![[.9,0],[-.9,0],[0,.9],[0,-.9]].every(([a,b])=>dry(x+a,y+b)))v+=1}wetness.set(k,v)}return v};
    // A dry way from a to b no longer than max tiles, or null.
    function route(a,b,max){
      if(gap(a,b)>max)return null;if(open(a,b))return [a,b];
      const snap=p=>{let best=null,far=9;const reach=q=>{const n=Math.ceil(gap(p,q)/.1)||1;for(let i=0;i<=n;i++)if(!dry(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false;return true};for(let j=Math.round(p.y*2)-2;j<=Math.round(p.y*2)+2;j++)for(let i=Math.round(p.x*2)-2;i<=Math.round(p.x*2)+2;i++){const d=gap(p,{x:i/2,y:j/2});if(d<far&&cost(i,j)&&reach({x:i/2,y:j/2})){far=d;best=[i,j]}}return best};
      const from=snap(a),to=snap(b);if(!from||!to)return null;
      const goal=to.join(),seen=new Map([[from.join(),{g:0,len:0,prev:null,i:from[0],j:from[1]}]]),queue=[[0,from.join()]];let found=null;
      const push=q=>{let n=queue.push(q)-1;while(n){const u=(n-1)>>1;if(queue[u][0]<=q[0])break;queue[n]=queue[u];n=u}queue[n]=q};
      const pop=()=>{const top=queue[0],q=queue.pop();if(queue.length){let n=0;for(;;){let c=2*n+1;if(c>=queue.length)break;if(c+1<queue.length&&queue[c+1][0]<queue[c][0])c++;if(queue[c][0]>=q[0])break;queue[n]=queue[c];n=c}queue[n]=q}return top};
      while(queue.length){
        const [,k]=pop(),n=seen.get(k);if(n.done)continue;n.done=true;if(k===goal){found=n;break}
        for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
          if(!di&&!dj)continue;const i=n.i+di,j=n.j+dj,c=cost(i,j);if(!c||(di&&dj&&(!cost(n.i+di,n.j)||!cost(n.i,n.j+dj))))continue;
          const step=Math.hypot(di,dj)/2,len=n.len+step;if(len+Math.hypot(to[0]-i,to[1]-j)/2>max)continue;
          const q=i+','+j,g=n.g+step*c,o=seen.get(q);if(o&&o.g<=g)continue;
          seen.set(q,{g,len,prev:n,i,j});push([g+Math.hypot(to[0]-i,to[1]-j)/2,q]);
        }
      }
      if(!found)return null;
      let pts=[b];for(let n=found;n;n=n.prev)pts.unshift({x:n.i/2,y:n.j/2});pts.unshift(a);
      // Pull the grid steps straight, then round the corners where the ground allows.
      const taut=[pts[0]];for(let i=0;i<pts.length-1;){let j=pts.length-1;while(j>i+1&&!open(pts[i],pts[j]))j--;taut.push(pts[j]);i=j}
      let out=taut;for(let n=0;n<2;n++){const soft=[out[0]];for(let i=0;i<out.length-1;i++){const p=out[i],q=out[i+1],at=t=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});if(i)soft.push(at(.25));if(i<out.length-2)soft.push(at(.75))}soft.push(out.at(-1));if(soft.some((p,i)=>i&&(()=>{const q=soft[i-1],n=Math.ceil(gap(p,q)/.1)||1;for(let k=0;k<=n;k++)if(!dry(q.x+(p.x-q.x)*k/n,q.y+(p.y-q.y)*k/n))return true;return false})()))break;out=soft}
      return out;
    }
    // The working line as the machines drive it: along the hole, around water where a dry way exists.
    // Where there isn't one the line splits into banks, and each bank gets its own machines.
    const STEP=.1,track=[{d:0,s:0,x:line[0][0],y:line[0][1]}],banks=[[0,0]];
    {const steps=Math.ceil(L/STEP),ok=[];for(let n=0;n<=steps;n++){const d=L*n/steps,p=along(d);ok.push(d<.7||d>L-.7?[-.06,-.03,0,.03,.06].every(e=>{const q=along(clamp(d+e,0,L));return dry(q.x,q.y)}):clear(p.x,p.y))}
      ok[0]=ok[steps]=true;let spare=L*.5+1.5,S=0;
      for(let n=1;n<=steps;n++){
        const d=L*n/steps,p=along(d),was=track.at(-1);
        if(ok[n]&&ok[n-1]){S+=L/steps;track.push({d,s:S,x:p.x,y:p.y});continue}
        if(!ok[n])continue;
        const way=route(was,p,gap(was,p)+spare);
        if(way){spare-=Math.max(0,length(way)-gap(was,p));const all=length(way);let run=0;for(let i=1;i<way.length;i++){run+=gap(way[i-1],way[i]);track.push({d:was.d+(d-was.d)*run/all,s:S+run,x:way[i].x,y:way[i].y,off:i<way.length-1})}S+=all}
        else{banks.at(-1)[1]=S;banks.push([S,S]);track.push({d,s:S,x:p.x,y:p.y,bank:true})}
      }
      banks.at(-1)[1]=S}
    const Z=track.at(-1).s||1;
    // How far a machine has driven by the time it's level with d.
    const run=d=>{let a=0,b=track.length-1;while(b-a>1){const m=(a+b)>>1;if(track[m].d<=d)a=m;else b=m}const p=track[a],q=track[b];return p.s+(q.s-p.s)*clamp((d-p.d)/(q.d-p.d||1),0,1)};
    const slice=(from,to)=>{const lo=Math.min(from,to),hi=Math.max(from,to),bank=banks.find(b=>lo>=b[0]-1e-6&&hi<=b[1]+1e-6)||banks[0],n=banks.indexOf(bank);let id=0;const mine=track.filter(p=>{if(p.bank)id++;return id===n});
      const at=v=>{let i=1;while(i<mine.length-1&&mine[i].s<v)i++;const p=mine[i-1],q=mine[i]||p,k=clamp((v-p.s)/(q.s-p.s||1),0,1);return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k}};
      const pts=[at(lo),...mine.filter(p=>p.s>lo&&p.s<hi),at(hi)];return from<=to?pts:pts.reverse()};
    // The two bulldozers meet halfway, or at the water if that splits the hole.
    const shore=banks.length>1?banks.slice(1).map(b=>b[0]).sort((a,b)=>Math.abs(a-Z/2)-Math.abs(b-Z/2))[0]:null;
    const byHand=s.terrain==='links',meet=clamp(shore??Z/2,.01,Z-.01),T0=2.4,T1=byHand?9.6:7.4;
    const firstS=v=>v<=meet?T0+(T1-T0)*v/meet:T0+.3+(T1-T0-.3)*(Z-v)/(Z-meet),first=d=>firstS(run(d));
    const flatAt=d=>9.7+3.9*run(d)/Z,seedAt=d=>13+3.7*run(d)/Z,flagAt=17.4;

    // ---------- Ground ----------
    function prepare(){
      turn=K.turn();
      const pts=[...line,...(oldLine||[])],b={minX:Math.min(...pts.map(p=>p[0]))-3.2,maxX:Math.max(...pts.map(p=>p[0]))+3.2,minY:Math.min(...pts.map(p=>p[1]))-3.2,maxY:Math.max(...pts.map(p=>p[1]))+3.2};
      const box=K.projectedBounds(b),x0=box.left-2,y0=box.top-34,R=fine=view.close?2:1,w=Math.ceil(box.right-x0+3)*R,h=Math.ceil(box.bottom-y0+8)*R;
      // Paint the old ground through the renderer itself, with the course as it was a moment ago.
      const keep=[s.tiles,s.holes];let img;
      try{s.tiles=prior.tiles;s.holes=prior.holes;img=view.terrain.picture(x0,y0,w/R,h/R,R)}finally{[s.tiles,s.holes]=keep}
      const src=new Uint32Array(img.data.buffer);
      over=document.createElement('canvas');over.width=w;over.height=h;over.x=x0;over.y=y0;overCtx=over.getContext('2d');data=overCtx.createImageData(w,h);
      const out=new Uint32Array(data.data.buffer);px={i:[],d:[],g:[],n:[],dirt:[],tD:[],tF:[],tS:[],tE:[],src:[],out};
      const mats=new Map();
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x;if(!(src[i]>>>24))continue;
        const f=K.inv(x0+(x+.5)/R,y0+(y+.5)/R);if(near(f.x,f.y,line)[0]>5&&(!oldLine||near(f.x,f.y,oldLine)[0]>5))continue;
        const p=K.unground(x0+(x+.5)/R,y0+(y+.5)/R),[g,d]=near(p.x,p.y,line),pinR=Math.hypot(p.x-hole.pin.x,p.y-hole.pin.y),teeR=Math.hypot(p.x-hole.tee.x,p.y-hole.tee.y);
        const o=oldLine?Math.min(near(p.x,p.y,oldLine)[0],Math.hypot(p.x-old.pin.x,p.y-old.pin.y)-.6):9;
        if(g>2.5&&pinR>2.7&&o>2.5)continue;
        const cl=hash((x0+x/R)>>2,(y0+y/R)>>1,31),n=hash(x0*R+x,y0*R+y,33),wob=.24*Math.sin(p.x*2.1+p.y*1.3)+.2*Math.sin(p.y*2.7-p.x*1.1)+(cl-.5)*.26;
        const pad=pinR<2.05+wob*.7||teeR<1.35+wob*.5;let dirt=pad||(!byHand&&g<1.38+wob);
        if(dirt){const mk=((x0+x/R)>>1)+','+((y0+y/R)>>1);let mt=mats.get(mk);if(!mt){mt=A.material(was,p.x,p.y);mats.set(mk,mt)}
          dirt=mt==='rough'||mt==='fringe'||(pad&&!['water','path','outside'].includes(mt))}
        const edge=dirt&&!pad&&g>1.38+wob-.13;
        const side=Math.min(1,g/1.6),td=first(d)+.1+side*.35+n*.3+cl*.2,ts=seedAt(d)+side*.3+n*.25;
        // By hand: the fairway is only cut, right behind the scythes. Turf comes up at the tee and green alone, from the middle out.
        const r=byHand&&dirt?Math.min(pinR,teeR*1.4):0;
        if(byHand){const go=dirt?13.3+r*.9+n*.6:first(d)+.15+side*.3+n*.35;
          px.i.push(i);px.d.push(d);px.g.push(g);px.n.push(n);px.dirt.push(dirt?1:0);px.tD.push(3.2+r*1.7+cl*.8+n*.4);px.tF.push(9.4+r*.9+n*.5);px.tS.push(go);px.tE.push(go+.8+cl*.5+n*.3);px.src.push(src[i]);continue}
        px.i.push(i);px.d.push(d);px.g.push(g);px.n.push(n);px.dirt.push(dirt?(edge?2:1):0);px.tD.push(td);px.tF.push(flatAt(d)+.12+n*.12);px.tS.push(ts);px.tE.push(ts+.9+cl*.6+n*.35);px.src.push(src[i]);
      }
      painted=-1;
    }
    const pack=h=>{const [r,g,b]=rgb(h);return (0xff000000|b<<16|g<<8|r)>>>0};
    const land=s.terrain in SOIL?s.terrain:'countryside',soil=SOIL[land].map(pack),flat=FLAT[land].map(pack),shoots=['#7fa651','#93b95d','#6f9747'].map(pack),dark=pack(SOIL[land][3]);
    function repaint(){
      const {i,d,g,n,dirt,tD,tF,tS,tE,src,out}=px;
      for(let k=0;k<i.length;k++){
        let v=0;const r=n[k];
        if(!dirt[k])v=T<tS[k]?src[k]:0;
        else if(T<tD[k])v=src[k];
        else if(T<tF[k]){
          // Loose dirt, with clods and the tread marks the machines leave.
          v=soil[r>.86?2:r>.5?1:r<.1?3:0];const tr=Math.abs(Math.abs(g[k]-.02)-.33);
          if(!byHand&&tr<.1&&(Math.floor(d[k]*9)&1)&&r>.2)v=dark;if(dirt[k]===2)v=dark;
        }else if(T<tE[k]){
          v=flat[r>.93?1:r<.06?2:Math.floor(g[k]*5)&1];if(dirt[k]===2&&r>.4)v=soil[2];
          if(T>tS[k]&&r<(T-tS[k])*1.1)v=shoots[r*37%1>.6?1:r*53%1>.7?2:0];
        }
        out[i[k]]=v;
      }
      overCtx.putImageData(data,0,0);
    }
    function ground(c,now){
      if(last)T+=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
      if(turn!==K.turn()||fine!==(view.close?2:1))prepare();
      if(painted<0||T-painted>.075){repaint();painted=T}
      c.drawImage(over,over.x,over.y,over.width/fine,over.height/fine);
      stakes(c);
    }
    // Survey stakes with orange ribbon, planted down both sides and pulled as the turf goes in.
    const pegs=[];for(let d=0;d<=L+.01;d+=L/Math.max(3,Math.round(L/2.2)))for(const off of [-1.95,1.95]){const p=along(d,off);if(dry(p.x,p.y))pegs.push({...p,on:.25+1.7*d/L+(off>0?.12:0),off:seedAt(d)-.2})}
    function stakes(c){
      for(const p of pegs){if(T<p.on||T>p.off)continue;const q=K.ground(p.x,p.y),x=Math.round(q.x),drop=Math.round(5*(1-smooth((T-p.on)/.18))),y=Math.round(q.y)-drop;
        c.fillStyle='#3a4a3055';c.fillRect(x,Math.round(q.y),3,1);c.fillStyle='#e8d6ad';c.fillRect(x,y-7,1,8);c.fillStyle=byHand?'#fbf3d8':'#ff7a1f';c.fillRect(x,y-8,1,2);c.fillRect(x+1,y-7+(Math.floor(T*5+p.x)%2),3,2)}
    }

    // ---------- Who goes where ----------
    // Each machine has legs: [start, end, points]. Between legs it stands where it stopped.
    function spot(v,t){
      const legs=v.legs;if(t<legs[0][0]||t>v.until)return null;
      let n=0;while(n<legs.length-1&&legs[n+1][0]<=t)n++;const [a,b,pts]=legs[n],all=length(pts),k=clamp((t-a)/(b-a||1),0,1)*all;
      let done=0;for(let i=1;i<pts.length;i++){const l=gap(pts[i-1],pts[i]);if(done+l>=k&&l){const f=(k-done)/l;return {x:pts[i-1].x+(pts[i].x-pts[i-1].x)*f,y:pts[i-1].y+(pts[i].y-pts[i-1].y)*f}}done+=l}
      return {...pts.at(-1)};
    }
    const k2=Math.PI*2,PACE=4.2,ride=(a,b,p,q)=>{const way=route(p,q,Math.max(1,(b-a)*PACE+gap(p,q)*.2));return way&&length(way)>.05?[a,b,way]:null};
    const fleet=[],send=(kind,legs,until,more={})=>{legs=legs.filter(Boolean);if(legs.length)fleet.push({kind,legs,until:until??legs.at(-1)[1],...more})};
    // In from whichever way in is dry, out the same; with neither, the machine just turns up on its own bank.
    const arrive=(a,b,to,gates)=>{for(const g of gates){const r=ride(a,b,g,to);if(r)return r}return null};
    const leave=(a,b,from,gates)=>{for(const g of gates){const r=ride(a,b,from,g);if(r)return r}return null};
    // Men in a row: the same way ahead, moved sideways where the ground there is dry.
    const beside=(pts,off)=>{
      const fine=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(gap(a,b)/.35)),l=gap(a,b)||1;for(let q=i>1?1:0;q<=n;q++)fine.push({x:a.x+(b.x-a.x)*q/n,y:a.y+(b.y-a.y)*q/n,nx:-(b.y-a.y)/l,ny:(b.x-a.x)/l})}
      let f=fine.map(p=>clear(p.x+p.nx*off,p.y+p.ny*off)?1:0);for(let n=0;n<3;n++)f=f.map((v,i)=>Math.min(v,((f[i-1]??v)+v+(f[i+1]??v))/3));
      const at=(p,v)=>({x:p.x+p.nx*off*v,y:p.y+p.ny*off*v});const hold=f.map((v,i)=>{while(v>.05&&!dry(at(fine[i],v).x,at(fine[i],v).y))v-=.2;return Math.max(0,v)}),spot=i=>at(fine[i],hold[i]);
      // No cutting a corner over water: fall back to the shared way, which is dry all along.
      const wet=(a,b)=>{const n=Math.ceil(gap(a,b)/.02)||1;for(let k=0;k<=n;k++)if(!dry(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n))return true;return false};
      for(let again=true,n=0;again&&n<40;n++){again=false;for(let i=1;i<fine.length;i++)if((hold[i]||hold[i-1])&&wet(spot(i-1),spot(i))){hold[i]=hold[i-1]=0;again=true}}
      return fine.map((p,i)=>spot(i));
    };
    const back=pts=>[...pts].reverse();
    if(byHand)for(const [n,bank] of banks.entries()){
      const [lo,hi]=bank;if(hi-lo<.4&&banks.length>1&&n&&n<banks.length-1)continue;
      // Two rows of scythes work in from the ends and rest on their handles where they meet.
      for(const from of [0,1]){
        const a=from?Math.max(lo,meet):lo,b=from?hi:Math.min(hi,meet);if(b-a<.3)continue;
        const stop=shore===null?Math.min(.95,(b-a)/2):.3,S0=from?b:a,S1=from?a+stop:b-stop,t0=firstS(S0),t1=firstS(from?a:b),work=slice(S0,S1);
        for(const [i,off] of [[0,-1.05],[1,0],[2,1.05]])send('scythe',[[t0+i*.12,t1+i*.12,beside(work,off)]],12.6+i*.3,{man:true,v:i+from*3+n,row:i});
      }
      // Barrows carry the cut turf out along the fairway and come back empty.
      for(const [end,at0] of [[hi===Z,hi],[lo===0,lo]]){if(!end)continue;const inn=at0===hi?hi-1.3:lo+1,out=at0===hi?Math.max(lo,hi-5.5):Math.min(hi,lo+4);if(Math.abs(inn-out)<.8)continue;
        const go=beside(slice(inn,out),at0===hi?1.5:-1.5),t=at0===hi?4.8:4.3;send('barrow',[[t,t+2.1,go],[t+2.7,t+4.3,back(go)],[t+5,t+7.1,go]],t+7.5,{man:true,v:at0===hi?2:5})}
    }
    // Two men sow the tee and the green by hand, walking a ring around each.
    if(byHand)for(const [c,r,a,b,v] of [[hole.pin,1.05,12.9,16.5,1],[hole.tee,.7,12.9,15.4,3]]){
      const ring=[];for(let i=0;i<=20;i++){const q=i/20*k2;ring.push({x:c.x+Math.cos(q)*r,y:c.y+Math.sin(q)*r})}
      if(ring.every(p=>dry(p.x,p.y)))send('sow',[[a,b,ring]],b+.3,{man:true,v});
    }
    if(!byHand)for(const [n,bank] of banks.entries()){
      const [lo,hi]=bank;if(hi-lo<.4&&banks.length>1&&n&&n<banks.length-1)continue;
      const gates=lo<Z/2?[teeGate,pinGate]:[pinGate,teeGate],far=[...gates].reverse();
      // Bulldozers push toward the meeting point, then back out the way they came.
      for(const from of [0,1]){
        const a=from?Math.max(lo,meet):lo,b=from?hi:Math.min(hi,meet);if(b-a<.3)continue;
        const stop=shore===null?Math.min(.75,(b-a)/2):.25,S0=from?b:a,S1=from?a+stop:b-stop,t0=firstS(S0),work=slice(S0,S1),end=work.at(-1),t1=firstS(from?a:b);
        const begin=work[0],back=slice(S1,S0);
        send('dozer',[arrive(Math.max(.8,t0-1.3),t0,begin,gates),[t0,t1,work],[8.1,11.8,back],leave(11.8,13,begin,gates)],null,{load:[t0,t1]});
      }
      const roll=v=>9.7+3.9*v/Z,seed=v=>13+3.7*v/Z,whole=slice(lo,hi),head=whole[0],tail=whole.at(-1);
      send('roller',[arrive(roll(lo)-1,roll(lo),head,gates),[roll(lo),roll(hi),whole],leave(roll(hi),roll(hi)+1.1,tail,far)],roll(hi)+1.1);
      send('seeder',[arrive(seed(lo)-1,seed(lo),head,gates),[seed(lo),seed(hi),whole],leave(seed(hi),seed(hi)+1.2,tail,far)],seed(hi)+1.2);
    }
    // The digger and its truck stand on dry ground by the green, on the green's side of any water.
    const side=dry(...Object.values(along(Math.max(1.6,L-1.2),2.35)).slice(0,2))?1:-1;
    const nearGreen=(d,off)=>{const p=along(clamp(d,.3,L),off);return clear(p.x,p.y)&&route(p,hole.pin,6)?p:null};
    const pick=(list,ok=()=>true)=>{for(const [d,off] of list){const p=nearGreen(d,off);if(p&&ok(p))return p}return null};
    const pit=pick([[L-1.2,2.3*side],[L-1.2,-2.3*side],[L-.2,2.4*side],[L-.2,-2.4*side],[L-2,2.2*side],[L-2,-2.2*side]]);
    const bed=pit&&pick([[L-3.1,1.75*side],[L-3.1,-1.75*side],[L-2.6,1.9*side],[L-4,1.7*side],[L-2.6,-1.9*side],[L-.2,2.5*side],[L-.2,-2.5*side]],p=>gap(p,pit)>1.5&&gap(p,pit)<4.6);
    if(pit&&!byHand)send('digger',[arrive(3.4,4.9,pit,[pinGate,teeGate])||[4.6,4.9,[pit,pit]],leave(12.2,13.6,pit,[pinGate,teeGate])],13.6);
    if(bed&&!byHand)send('truck',[arrive(4.6,6,bed,[pinGate,teeGate])||[5.4,6,[bed,bed]],leave(10.6,12,bed,[pinGate,teeGate])],12);
    const crew=[],hire=(o)=>{const p=o.p;if(!dry(p.x,p.y)||crew.some(q=>Math.hypot(q.p.x-p.x,q.p.y-p.y)<.55))return;crew.push({v:(crew.length*3+1)%7,...o})};
    const look=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
    for(const [d,off] of [[-.15,1.15],[.55,-1.25]]){const p=along(Math.max(0,d),off);hire({p,h:look(p,hole.tee),act:'dig',on:2.9,off:12.6})}
    for(const a of [2.2,4.1,5.3]){const base=along(L,0).dir,p={x:hole.pin.x+Math.cos(base+a)*1.35,y:hole.pin.y+Math.sin(base+a)*1.35};hire({p,h:look(p,hole.pin),act:'dig',on:3.6+a*.2,off:16.4,step:1})}
    const hands=clamp(Math.floor(L/3.2),1,byHand?2:6);
    for(let n=0;n<hands;n++){const d=L*(n+1)/(hands+1),off=(n%2?-1:1)*1.75,p=along(d,off);hire({p,h:look(p,along(d,0)),act:n===1||(hands===1)?'lean':byHand?'rake':'dig',on:first(d)+.8,off:19.4,cheer:1})}
    const boss=along(L,-side*1.7);hire({p:boss,h:look(boss,hole.pin),act:'stand',on:1.2,off:19.6,boss:1,cheer:1});
    // Trees in the way tip over as the blade reaches them.
    const now=new Set(A.props(s).map(p=>p.kind+p.x+','+p.y)),trees=prior.objects.filter(p=>!now.has(p.kind+p.x+','+p.y)&&!A.amenities[p.kind]&&p.kind!=='worksite').map(p=>{const [g,d]=near(p.x,p.y,line);return {...p,at:first(d)-.12+Math.min(.4,g*.15),dir:hash(p.x*9,p.y*7,3)>.5?1:-1}});
    const heaps=[{p:along(Math.max(1.6,L-1.2)-.1,1.15*side),grow:5,peak:7.6,gone:11.8,r:1},{p:along(Math.min(1.2,L/2),1.5),grow:4,peak:7,gone:12.4,r:.8}].filter(h=>dry(h.p.x,h.p.y));

    function items(list,depth){
      const add=(p,paint,lift=0)=>list.push({x:p.x,y:p.y,kind:'site',depth:depth(p.x,p.y)+lift,paint});
      const facing=a=>a+turn*Math.PI/2;
      for(const t of trees){const k=(T-t.at)/.55;if(k>=1.5)continue;
        add(t,(c,q)=>{
          if(k<=0){window.FairArt.draw(c,t.kind,q.x,q.y,t.scale||1,t.variant||0,0);return}
          if(k<1){c.save();c.translate(Math.round(q.x),Math.round(q.y));c.rotate(t.dir*1.45*k*k);window.FairArt.draw(c,t.kind,0,0,t.scale||1,t.variant||0,0);c.restore()}
          for(let n=0;n<9;n++){const a=n*.7+t.x,r=Math.max(0,k-.5)*(8+n%3*4);if(k<.6)break;c.globalAlpha=clamp(1.5-k,0,1);c.fillStyle=n%3?'#6f9a48':'#8a6040';c.fillRect(Math.round(q.x+t.dir*12+Math.cos(a)*r),Math.round(q.y-2-Math.abs(Math.sin(a))*r*.6),2,2)}c.globalAlpha=1;
        });}
      for(const h of heaps){const k=T<h.grow||T>h.gone?0:T<h.peak?smooth((T-h.grow)/(h.peak-h.grow)):1-smooth((T-h.peak)/(h.gone-h.peak));if(k<.06)continue;const n=Math.ceil(k*6);
        add(h.p,(c,q)=>art.stamp(c,art.sprite('heap'+n+h.r,SIZE,0,(m,K)=>{const r=n/6*h.r;m.shadow(8*r,3.6*r);m.jacket([0,0,0],[7.4*r,6*r],0,[0,0,4*r],[4.2*r,3.2*r],0,'8a6040');m.jacket([0,0,4*r],[4.2*r,3.2*r],0,[.4,0,6.6*r],[1.1*r,.9*r],0,'97694a');m.jacket([4*r,3*r,0],[3*r,2.6*r],0,[4*r,3*r,2.4*r],[1*r,.9*r],0,'a57651')}),q.x,q.y))}
      for(const v of fleet){
        const p=spot(v,T);if(!p)continue;const a=v.legs[0][0],z=v.until,q=spot(v,Math.min(z,T+.12))||p,r=spot(v,Math.max(a,T-.12))||p,mx=q.x-r.x,my=q.y-r.y,moving=Math.hypot(mx,my)>.02;
        if(moving)v.h=Math.atan2(my,mx);const fade=clamp(Math.min(T-a,z-T)/.35,0,1),frame=moving?Math.floor(T*14)%6/6:0,bob=moving?Math.floor(T*11)%2*.5:0;
        let img,h=facing(v.h||0);
        if(v.man){
          // A scythe stroke is one step; everyone else walks at an ordinary pace.
          const speed=v.kind==='scythe'?1.05:1.5,ph=(T*speed+v.v*.17)%1,done=!moving&&v.kind==='scythe'&&T>a+.4,act=done?'lean':v.kind,f=done?0:Math.floor(ph*12)/12,wear=OLD[v.v%4],full=v.kind==='barrow'&&(T<v.legs[1][0]-.3||T>=v.legs[2][0]-.3)&&T<v.legs[2][1];
          if(done&&v.rest===undefined)v.rest=v.h;
          img=done?art.sprite('oldlean'+v.v%7,SIZE,h,(m,K)=>worker(m,K,'lean',0,v.v%7,wear),wear)
            :art.sprite('old'+act+f.toFixed(2)+v.v%7+full+moving,SIZE,h,(m,K)=>hand(m,K,act,f,(v.v%7)+(full?100:0),moving?1:0,wear),wear);
          add(p,(c,q)=>{c.globalAlpha=fade;art.stamp(c,img,q.x,q.y);
            if(v.kind==='scythe'&&!done&&ph<.42)for(let n=0;n<5;n++){const e=K.ground(p.x+Math.cos(v.h+.9-ph*4)*.75,p.y+Math.sin(v.h+.9-ph*4)*.75);c.fillStyle=n%2?'#b9b465':'#8fae58';c.fillRect(Math.round(e.x+(hash(n,Math.floor(T*speed),6)-.5)*7),Math.round(e.y-1-hash(n,Math.floor(T*speed),7)*6*ph*2.4),n%3?1:2,1)}
            if(v.kind==='sow')for(let n=0;n<9;n++){const u=(ph*1.4+n*.11)%1,e=K.ground(p.x+Math.cos(v.h+(n/9-.5)*1.8)*u*1.1,p.y+Math.sin(v.h+(n/9-.5)*1.8)*u*1.1);c.fillStyle=n%3?'#e9d9a0':'#c9b06c';c.fillRect(Math.round(e.x),Math.round(e.y-9*(1-u*u)),1,1)}
            c.globalAlpha=1},.05);
          continue;
        }
        if(v.kind==='dozer'){const load=T>v.load[0]&&T<v.load[1];img=art.sprite('dozer'+frame+load,SIZE,h,m=>dozer(m,frame/7*1,load))}
        else if(v.kind==='digger'){
          // Point the arm at the green, swing to the truck, tip, and swing back.
          const work=T>4.9&&T<12.2,cyc=work?((T-4.9)/1.85)%1:0,toPin=look(p,hole.pin),tip=bed||hole.pin,toBed=bed?look(p,bed):toPin+1.6,home=v.set??=(v.h||0);
          let dz=toBed-toPin;dz=Math.atan2(Math.sin(dz),Math.cos(dz));
          const sw=cyc<.3?0:cyc<.52?smooth((cyc-.3)/.22):cyc<.7?1:1-smooth((cyc-.7)/.25),reach=cyc<.12?1-smooth(cyc/.12):cyc<.24?0:cyc<.42?smooth((cyc-.24)/.18):1;
          if(!work)v.set=v.h||0;const yaw=work?Math.round((toPin+dz*sw-home)*8)/8:0,rr=work?Math.round(reach*4)/4:1,full=cyc>.2&&cyc<.6;
          h=facing(work?home:v.h||0);img=art.sprite('dig'+rr+'/'+yaw.toFixed(2)+full,BIG,h,(m,K)=>digger(m,K,K,rr,yaw,full));
          if(bed&&work&&cyc>.56&&cyc<.74&&T<10.6){const f=(cyc-.56)/.18;add(tip,(c,q)=>{for(let n=0;n<8;n++){c.fillStyle=n%2?'#97694a':'#75502f';c.fillRect(Math.round(q.x-3+n%4*2),Math.round(q.y-20+((f*1.4+n*.13)%1)*9),2,2)}},.6)}
        }else if(v.kind==='truck'){const load=T<6.8?0:Math.min(3,Math.floor((T-6.8)/1.2)+1)/3;img=art.sprite('truck'+frame+load.toFixed(1),SIZE,h,(m,K)=>truck(m,K,frame/2,load))}
        else img=art.sprite(v.kind+frame,SIZE,h,(m,K)=>(v.kind==='roller'?roller:seeder)(m,K,v.kind==='roller'?frame/3:frame/2));
        add(p,(c,q)=>{c.globalAlpha=fade;art.stamp(c,img,q.x,q.y-bob);c.globalAlpha=1},.1);
        if(moving&&v.kind!=='seeder')for(let n=0;n<6;n++){const k=(T*1.5+n/6)%1,o=spot(v,T-k*.65);if(!o)continue;const w=2+Math.round(k*3);
          add({x:o.x+(hash(n,Math.floor(T*1.5+n/6),4)-.5)*.6,y:o.y+(hash(n,Math.floor(T*1.5+n/6),5)-.5)*.6},(c,q)=>{c.globalAlpha=(1-k)*.55*fade;c.fillStyle=T<9.7?'#c4a27c':'#d6bd98';c.fillRect(Math.round(q.x-w/2),Math.round(q.y-2-k*7),w,w-1);c.globalAlpha=1},-.2)}
        if(v.kind==='seeder'&&T>12.9&&T<16.9&&near(p.x,p.y,line)[0]<.6)add({x:p.x-Math.cos(v.h)*.75,y:p.y-Math.sin(v.h)*.75},(c,q)=>{const b=K.ground(p.x-Math.cos(v.h)*2,p.y-Math.sin(v.h)*2),dx=b.x-q.x,dy=b.y-q.y;
          for(let n=0;n<34;n++){const k=(T*1.9+n*.137)%1,sp=(hash(n,3,9)-.5)*2;c.fillStyle=n%4===0?'#dff0b0':n%2?'#6fae52':'#8ec565';c.fillRect(Math.round(q.x+dx*k+sp*k*Math.abs(dy)*1.3+sp*k*7),Math.round(q.y-15*(1-k*k)-5*Math.sin(k*3.1)+dy*k-sp*k*5),k>.7?2:1,k>.7?1:2)}},.4);
      }
      for(const w of crew){
        if(T<w.on||T>w.off)continue;const fade=clamp(Math.min(T-w.on,w.off-T)/.3,0,1);let act=w.act,t=0,p=w.p,h=w.h;
        // The green crew steps back when the seeder comes through; everyone cheers at the end.
        if(w.step&&T>15.2){const k=smooth((T-15.2)/.7),a=look(hole.pin,w.p),back=w.back??=dry(w.p.x+Math.cos(a)*1.4,w.p.y+Math.sin(a)*1.4)?1.1:0;p={x:w.p.x+Math.cos(a)*back*k,y:w.p.y+Math.sin(a)*back*k};act=k<1&&back?'walk':'stand';h=k<1?a:w.h;t=T*1.4}
        else if(w.boss&&T>16.2&&T<18.2){const k=smooth((T-16.2)/.8),b={x:hole.pin.x+(w.p.x-hole.pin.x)*.32,y:hole.pin.y+(w.p.y-hole.pin.y)*.32};p={x:w.p.x+(b.x-w.p.x)*k,y:w.p.y+(b.y-w.p.y)*k};act=k<1?'walk':'plant';t=T*1.4}
        else if(w.cheer&&T>18.2){act='cheer';t=T*2+w.v*.2;if(w.boss)p={x:hole.pin.x+(w.p.x-hole.pin.x)*.6,y:hole.pin.y+(w.p.y-hole.pin.y)*.6}}
        else if(act==='dig'){t=T*.72+w.v*.29;if(byHand&&w.step&&T>9.4)act=T<13?'rake':'stand';else if(T>12.8&&!w.step)act='lean'}
        else if(act==='rake'){t=T*.8+w.v*.23;if(T>13.4)act='lean'}
        const wear=byHand?w.boss?MASTER:OLD[w.v%4]:w.boss?BOSS:SUIT,n=act==='dig'?14:act==='rake'?12:act==='walk'?10:act==='cheer'?6:1,f=Math.floor((t%1)*n)/n,hop=act==='cheer'?Math.round(Math.abs(Math.sin(t*Math.PI))*3):0;
        const img=art.sprite((byHand?'old':'man')+act+f.toFixed(2)+w.v+(w.boss?'b':''),SIZE,facing(h),(m,K)=>act==='rake'?hand(m,K,'rake',f,w.v,0,wear):worker(m,K,act,f,w.v,wear),wear);
        add(p,(c,q)=>{c.globalAlpha=fade;art.stamp(c,img,q.x,q.y-hop);
          if(act==='dig'&&f>.66&&f<.96){const k=(f-.66)/.3,a=K.ground(p.x+Math.cos(h+1.5)*1.1,p.y+Math.sin(h+1.5)*1.1);for(let j=0;j<4;j++){c.fillStyle=j%2?'#97694a':'#75502f';c.fillRect(Math.round(q.x+(a.x-q.x)*k+j*2-3),Math.round(q.y+(a.y-q.y)*k-9*(1-k)-7*Math.sin(k*3.1)-j%2),2,1)}}
          c.globalAlpha=1},.05);
      }
      // The flag drops in at the end, tee markers with it. On a reroute the old ones stay until the blade arrives.
      if(old&&T<2.4){add(old.tee,(c,q)=>window.FairArt.draw(c,'tee',q.x,q.y,.86,old.id));add(old.pin,(c,q)=>window.FairArt.draw(c,'flag',q.x,q.y,1.05,old.id,Math.floor(T*5)),.1)}
      if(T>seedAt(0)+1.4)add(hole.tee,(c,q)=>window.FairArt.draw(c,'tee',q.x,q.y,.86,hole.id));
      if(T>flagAt-.25){const k=clamp((T-flagAt+.25)/.25,0,1);add(hole.pin,(c,q)=>{window.FairArt.draw(c,'flag',q.x,q.y-Math.round(16*(1-k*k)),1.05,hole.id,Math.floor(T*5));
        if(T>flagAt&&T<flagAt+.9){const g=(T-flagAt)/.9;for(let n=0;n<14;n++){const a=n*.449;c.fillStyle=['#ffd45c','#ff7a1f','#fff6d8','#8ec565'][n%4];c.fillRect(Math.round(q.x+Math.cos(a)*g*22),Math.round(q.y-9+Math.sin(a)*g*13+g*g*9),2,2)}}},.1)}
    }
    const lines=(byHand?TALK:QUIPS).map((q,n)=>{const all=byHand?q:q.concat(LOCAL[s.terrain]?.[n]||[]),from=Math.floor(hash(s.mapSeed||1,n,41)*all.length);return all[(from+hole.id*7+(old?s.day*3+2:0))%all.length]});
    function quote(){
      const n=T>6.4&&T<9.8?0:T>11&&T<14.6?1:-1;if(n<0)return null;
      const slow=crew.find(w=>w.act==='lean'),w=n?crew.find(w=>w.boss)||crew[0]:slow||crew.at(-2)||crew[0];
      if(!w||T<w.on+.3||T>w.off)return null;
      return {p:K.ground(w.p.x,w.p.y),text:!n&&slow===w&&hash(hole.id,s.day,8)>.86?'I’m supervising.':lines[n]};
    }
    const pad=3,region={minX:Math.min(...line.map(p=>p[0]))-pad,maxX:Math.max(...line.map(p=>p[0]))+pad,minY:Math.min(...line.map(p=>p[1]))-pad,maxY:Math.max(...line.map(p=>p[1]))+pad};
    return {id:hole.id,ground,items,quote,fleet,where:(v,t)=>spot(v,t),banks,get time(){return T},set time(v){T=v;painted=-1},total:TIME,get over(){return T>=TIME},
      phase(){const steps=byHand?HANDS:PHASES;let out=steps[0][1];for(const [t,n] of steps)if(T>=t)out=n;return out},
      touches:r=>!!r&&!(r.maxX<region.minX||r.minX>region.maxX||r.maxY<region.minY||r.minY>region.maxY),
      hides:h=>h.id===hole.id};
  }
  // ---------- The ribbon cutting ----------
  // After the crew finishes a club's first hole: Gus cuts a ribbon at the new tee and a golfer hits the
  // first ball. It takes over from the build as view.site, so it has the same shape.
  const GUS={shirt:'3a444a',pants:'b39b6a',cap:'a99a7e'},SHOW=11.2,SNIP=4.4,HIT=6.9;
  const SPEECH=['I’d like to thank the trees. They were very brave.','I had a speech. The geese ate it.','Three weeks of permits for this one ribbon.'];
  const SHOTS=['First ball on the new hole. Nobody touch my divot.','Straight down the middle. Frame that one.','That’s the course record.'];
  function gus(m,k,open,up){
    k.setSkin(0);m.shadow(4.4,1.6);const waist=[0,0,6.2],chest=[.25,0,10.6],hold=k.mix(7.6,9.2,up);
    for(const s of [-1,1])k.limbs(m,[0,s*1,6],[.3,s*1.2,3.4],[0,s*1.3,.04],GUS.pants,-.12*s);
    k.body(m,waist,chest,0,0,0);
    for(const s of [-1,1])k.arm(m,k.offset(chest,0,s*1.7,0),[1.5,s*2.5,8.2],[3.5,s*(.5+open*.9),hold],GUS.shirt,k.skins[0],true);
    // Ceremonial scissors: gold handles, long steel blades.
    for(const s of [-1,1]){m.tube([3.5,s*(.6+open*1.1),hold],[5.2,0,hold],.55,.45,'e8b93f');m.dot([3.4,s*(.7+open*1.1),hold],.95,'e8b93f');m.tube([5.2,0,hold],[10.4,-s*open*2.4,hold],.62,.3,'dfe7e2')}
    m.dot([5.2,0,hold+.4],.5,'8a6a1c');
    k.head(m,[.5,0,13.75],0,0);for(const s of [-.55,.55])m.dot([1.72,s,13.35],.52,'f3efe2');
  }
  function ceremony({G,view,hole}){
    const K=view.kit,s=G.s,art=window.FairGolfArt,M=window.FairMotion,line=hole.points||[[hole.tee.x,hole.tee.y],[hole.pin.x,hole.pin.y]];
    const dx=line[1][0]-line[0][0],dy=line[1][1]-line[0][1],D=Math.hypot(dx,dy),ux=dx/D,uy=dy/D,dir=Math.atan2(uy,ux);
    const at=(f,r)=>({x:hole.tee.x+ux*f-uy*r,y:hole.tee.y+uy*f+ux*r}),carry=Math.min(D-(line.length>2?.3:.7),11.5),land=at(carry,.25),pick=(a,n)=>a[Math.floor(hash(hole.id,s.day+n,Math.round(hole.pin.y*10))*a.length)];
    const start={zoom:view.zoom,pan:{...view.pan}},base=view.baseScale(),small=view.width<530;
    let T=0,last=0,mine=null,turn=K.turn();
    // Close in on the tee, then pull back to the whole hole behind the first ball. Let go if the player moves the map.
    function camera(){
      if(mine&&(mine.x!==view.pan.x||mine.y!==view.pan.y||mine.zoom!==view.zoom||turn!==K.turn())){mine=false}if(mine===false)return;
      const k=smooth(T/1.3)*(1-smooth((T-HIT-.15)/1.7)),z=Math.max(start.zoom,(small?3.6:5)/base),q=K.ground(...Object.values(at(.75,0))),scale=base*z,near={x:(313-q.x)*scale,y:(184-q.y)*scale-(small?40:30)};
      // Ease in log zoom about the same spot, so the tee doesn't swing across the screen.
      view.zoom=start.zoom*Math.pow(z/start.zoom,k);const f=z===start.zoom?k:(view.zoom-start.zoom)/(z-start.zoom);
      view.pan={x:start.pan.x+(near.x-start.pan.x)*f,y:start.pan.y+(near.y-start.pan.y)*f};mine={x:view.pan.x,y:view.pan.y,zoom:view.zoom};
    }
    const ground=(c,now)=>{if(last)T+=Math.min(.12,Math.max(0,(now-last)/1000));last=now};
    // Everyone stands on dry ground inside the property, so a tee by the edge or a pond moves them to the other side.
    const firm=p=>[[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]].every(([x,y])=>A.valid(p.x+x,p.y+y)&&!['water','outside'].includes(A.material(s,p.x+x,p.y+y)))&&!A.houseArea(p.x,p.y);
    const people=[[.75,-2.7],[1.35,2.15],[1.35,-2.15],[1.75,2.75],[1.75,-2.75],[.6,2.8],[2.2,-2.2],[2.2,2.2],[0,-2.9],[0,3]].map(([f,r])=>at(f,r)).filter(firm).slice(0,5).map((p,n)=>({p,v:[4,5,3,2,1][n],boss:n===0}));
    const aside=[[.1,2.1],[.1,-2.1],[-.9,1.6],[-.9,-1.6]].map(([f,r])=>at(f,r)).find(p=>firm(p)&&people.every(w=>Math.hypot(w.p.x-p.x,w.p.y-p.y)>.5))||at(-.6,0),back=[[-1.6,-.4],[-.6,-1.5],[-.6,1.5]].map(([f,r])=>at(f,r)).find(firm)||hole.tee;
    const posts=[at(1.2,-1.3),at(1.2,1.3)],mid=at(1.2,0),bits=Array.from({length:54},(_,n)=>({a:hash(n,1,7)*6.28,v:.5+hash(n,2,7),s:hash(n,3,7),c:['#ffd45c','#d9534a','#fff6d8','#6fb6c8','#8ec565','#ff8a2a'][n%6]}));
    function items(list,depth){
      const add=(p,paint,lift=0)=>list.push({x:p.x,y:p.y,kind:'site',depth:depth(p.x,p.y)+lift,paint}),facing=a=>a+K.turn()*Math.PI/2,show=clamp(T/.35,0,1);
      const strike=(c,a,b,sag,col,w)=>{const n=Math.max(2,Math.ceil(Math.abs(b.x-a.x)+Math.abs(b.y-a.y)));c.fillStyle=col;for(let i=0;i<=n;i++){const t=i/n;c.fillRect(Math.round(a.x+(b.x-a.x)*t),Math.round(a.y+(b.y-a.y)*t+Math.sin(t*Math.PI)*sag),1,w)}};
      // Posts and ribbon. Once cut, each half swings down to its own post.
      const gone=clamp((T-6)/.4,0,1),cut=smooth((T-SNIP)/.5);
      if(gone<1){
        for(const [n,p] of posts.entries())add(p,(c,q)=>{const x=Math.round(q.x),y=Math.round(q.y);c.globalAlpha=show*(1-gone);c.fillStyle='#22331f55';c.fillRect(x-2,y,6,1);c.fillStyle='#f4efdc';c.fillRect(x,y-11,2,12);c.fillStyle='#c89a3a';c.fillRect(x-1,y-12,4,2);
          if(cut>0){const m=K.ground(mid.x,mid.y),e={x:q.x+(m.x-q.x)*(1-cut*.8),y:q.y-9+(m.y-q.y)*(1-cut*.8)+cut*9};strike(c,{x:q.x+1,y:q.y-10},e,1,'#8f2f2a',3);strike(c,{x:q.x+1,y:q.y-10},e,1,'#d9423a',2)}c.globalAlpha=1},n*.001);
        if(cut<=0)add(mid,(c,q)=>{const a=K.ground(posts[0].x,posts[0].y),b=K.ground(posts[1].x,posts[1].y),l={x:a.x+1,y:a.y-10},r={x:b.x+1,y:b.y-10};c.globalAlpha=show;strike(c,l,r,2,'#8f2f2a',3);strike(c,l,r,2,'#d9423a',2);
          const x=Math.round((l.x+r.x)/2),y=Math.round((l.y+r.y)/2+2);c.fillStyle='#8f2f2a';c.fillRect(x-4,y-2,4,5);c.fillRect(x+1,y-2,4,5);c.fillRect(x-2,y+2,2,5);c.fillRect(x+1,y+2,2,5);c.fillStyle='#ee6a5c';c.fillRect(x-4,y-2,3,3);c.fillRect(x+2,y-2,3,3);c.fillStyle='#ffd45c';c.fillRect(x-1,y-1,3,3);c.globalAlpha=1},.05);
      }
      if(T>SNIP&&T<SNIP+2.6)add(mid,(c,q)=>{const t=T-SNIP;for(const b of bits){const r=b.v*34*(1-Math.exp(-t*2.2)),x=q.x+Math.cos(b.a)*r+Math.sin(t*5+b.s*9)*2,y=q.y-10+Math.sin(b.a)*r*.5-26*b.v*(1-Math.exp(-t*4))+t*t*9*(.5+b.s*.5);if(y>q.y+16)continue;c.globalAlpha=clamp((2.6-t)*1.6,0,1);c.fillStyle=b.c;c.fillRect(Math.round(x),Math.round(y),Math.sin(t*9+b.s*20)>0?2:1,Math.sin(t*9+b.s*20)>0?1:2)}c.globalAlpha=1},40);
      // Gus, then the golfer takes his place on the tee.
      const off=smooth((T-5.1)/.9),gp={x:at(.42,0).x+(aside.x-at(.42,0).x)*off,y:at(.42,0).y+(aside.y-at(.42,0).y)*off},walk=off>0&&off<1;
      {const open=T<SNIP-.55?.35:T<SNIP-.1?1:T<SNIP+.15?0:.15,up=T>SNIP-.9&&T<SNIP+.5?1:.2,w=walk?Math.floor(T*1.5%1*10)/10:0,h=walk?Math.atan2(aside.y-at(.42,0).y,aside.x-at(.42,0).x):off>=1?Math.atan2(land.y-gp.y,land.x-gp.x):dir;
        const img=walk?art.sprite('guswalk'+w,SIZE,facing(h),(m,k)=>k.golfer(m,0,'walk',w,'iron',1,false),GUS):art.sprite('gus'+open+up,SIZE,facing(h),(m,k)=>gus(m,k,open,up),GUS);add(gp,(c,q)=>{c.globalAlpha=show;art.stamp(c,img,q.x,q.y);c.globalAlpha=1},.02)}
      for(const w of people){const cheer=(T>SNIP&&T<SNIP+1.5)||T>HIT+1.7,t=T*2+w.v*.21,f=cheer?Math.floor(t%1*6)/6:0,h=T>HIT?Math.atan2(land.y-w.p.y,land.x-w.p.x):Math.atan2(gp.y-w.p.y,gp.x-w.p.x);
        const old=s.terrain==='links',wear=old?w.boss?MASTER:OLD[w.v%4]:w.boss?BOSS:SUIT,img=art.sprite((old?'old':'man')+(cheer?'cheer':'stand')+f.toFixed(2)+w.v+(w.boss?'b':''),SIZE,facing(h),(m,k)=>worker(m,k,cheer?'cheer':'stand',f,w.v,wear),wear),hop=cheer?Math.round(Math.abs(Math.sin(t*Math.PI))*3):0;
        add(w.p,(c,q)=>{c.globalAlpha=show;art.stamp(c,img,q.x,q.y-hop);c.globalAlpha=1})}
      const ball={...hole.tee};
      if(T>5.2){const spot=M.stance(ball,dir,'driver',M.guestScale),t=T-HIT,p=t<-.95?0:t<-.25?.4*smooth((t+.95)/.7):t<0?.4+.16*(t+.25)/.25:Math.min(1,.56+.44*Math.min(1,t/.7)),k=smooth((T-5.2)/.6),from={x:back.x+(spot.x-back.x)*k,y:back.y+(spot.y-back.y)*k};
        const anim=k<1?{action:'walk',heading:facing(Math.atan2(spot.y-back.y,spot.x-back.x)),phase:T*1.5}:{action:t<-.95?'address':'swing',club:'driver',heading:facing(dir),phase:p};
        add(from,(c,q)=>{c.globalAlpha=clamp((T-5.2)/.3,0,1);window.FairArt.draw(c,'golfer',q.x,q.y,M.guestScale,3,anim);c.globalAlpha=1},.03)}
      const dot=(c,x,y)=>{c.fillStyle='#2f4a2c88';c.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);c.fillStyle='#fff';c.fillRect(Math.round(x)-1,Math.round(y)-2,2,2)};
      if(T>5.6&&T<HIT)add(ball,(c,q)=>dot(c,q.x,q.y),.2);
      else if(T>=HIT){const FLY=1.9,k=Math.min(1,(T-HIT)/FLY),p={x:ball.x+(land.x-ball.x)*k*.93,y:ball.y+(land.y-ball.y)*k*.93},roll=clamp((T-HIT-FLY)/.9,0,1),e=1-(1-roll)**2;
        if(k>=1){p.x=ball.x+(land.x-ball.x)*(.93+.07*e);p.y=ball.y+(land.y-ball.y)*(.93+.07*e)}
        const up=k<1?Math.sin(k*Math.PI)*46:Math.abs(Math.sin(roll*Math.PI*2.5))*5*(1-roll);
        add(p,(c,q)=>{if(k<1)for(let n=9;n>0;n--){const j=Math.max(0,k-n*.022),g=K.ground(ball.x+(land.x-ball.x)*j*.93,ball.y+(land.y-ball.y)*j*.93);c.globalAlpha=.75-n*.075;c.fillStyle='#fffbe6';c.fillRect(Math.round(g.x),Math.round(g.y-Math.sin(j*Math.PI)*46),2,2)}
          c.globalAlpha=1;if(up>1){c.fillStyle='#2f4a2c66';c.fillRect(Math.round(q.x)-1,Math.round(q.y),3,1)}dot(c,q.x,q.y-up)},60)}
    }
    const words=[pick(SPEECH,1),pick(SHOTS,2)];
    function quote(){if(T>1.2&&T<3.7){const p=at(.42,0);return {p:K.ground(p.x,p.y),text:words[0]}}if(T>HIT+2.1&&T<SHOW)return {p:K.ground(hole.tee.x,hole.tee.y),text:words[1]};return null}
    return {id:hole.id,ceremony:true,ground,items,quote,camera,get time(){return T},set time(v){T=v},total:SHOW,get over(){return T>=SHOW},
      phase:()=>T<SNIP?'A few words from Gus':T<5.6?'Ribbon cutting':T<HIT?'Quiet, please':'First ball',sound:n=>({'Ribbon cutting':'award','First ball':'swing'})[n]||'click',
      // Trees standing between the camera and the tee fade so they don't hide the ribbon.
      veil:(it,depth)=>it.projected&&Math.hypot(it.x-mid.x,it.y-mid.y)<4&&depth(it.x,it.y)>depth(mid.x,mid.y)-.6&&T<HIT+1.2?.22:1,
      touches:()=>false,hides:()=>false};
  }
  // Machines, people and soil colors, shared with facility-site.js.
  window.FairSite={before,create,ceremony,TIME,kit:{SIZE,BIG,SUIT,BOSS,OLD,MASTER,SOIL,FLAT,rgb,smooth,clamp,hash,box,band,dozer,digger,truck,roller,seeder,worker,hand}};
})();
