(window.FairBuild||={})['milestone.js']='sig9003';
/* Nine-hole celebration. Shown once, full screen, when the ninth hole opens.
   The clock holds (G.celebrationPending) until the player closes it. */
(() => {
  'use strict';
  const UNLOCKS=[
    ['trophy','Public course or private club','Up next: keep welcoming paying visitors, or go private with member dues. You’ll choose right after this.'],
    ['funds','Club businesses','The beverage cart, cart rentals, resident pro, drone delivery and an ATM join the pro shop and grill in Club operations.'],
    ['trophy','Tournaments','Host events from the Clubhouse. The tournament desk shows how many entries you need to break even.'],
    ['flag','Tee sponsorships','Every tee can have its own sponsor now, and each one pays more.'],
    ['guests','Course marshal','Hire a marshal to keep groups moving and pace of play healthy.'],
    ['rating','Your course rating','Your official rating starts now, at 50 or lower. It climbs as you add holes and stay open.'],
    ['keeper','Community requests','Invitations arrive by club text. The local school is first in line.'],
    ['bevcart','Golfers ride carts','Golfers ride between holes now, so bigger layouts stay quick to play.'],
    ['grill','Back-nine appetite','Golfers get hungry after the turn, and snack huts earn $3 a snack.'],
    ['club','Big amenities on the horizon','The turn bar, grand ballroom, lakeside spa and golf lodge unlock as your golfers and members grow. A full 18 opens even more.']
  ];
  function html(G,data){
    const money=G.money,award=data.award||0;
    const cards=unlocksFor(window.FairGame?.s?.terrain).map(([icon,title,text],i)=>'<li style="--n:'+i+'"><span class="ico" data-icon="'+icon+'" aria-hidden="true"></span><div><b>'+title+'</b><p>'+text+'</p></div></li>').join('');
    return '<div class="da-banner ms-banner"><span class="da-flash ms-flash">Milestone</span> Day '+data.day+(data.preview?' · Preview':'')+'</div>'+
      '<div class="ms-hero"><canvas class="da-scene ms-scene" role="img" aria-label="Your nine-hole course"></canvas><canvas class="ms-confetti" aria-hidden="true"></canvas></div>'+
      '<div class="da-body"><div class="da-tag ms-tag">Nine holes open</div>'+
      '<h2 id="ms-heading">'+(G.s.name?G.s.name.replace(/[&<>"]/g,'')+' is a real nine-hole club!':'You’re a real nine-hole club!')+'</h2>'+
      (award?'<p class="ms-award">The club committee paid out <b>'+money(award)+'</b> in awards.</p>':'')+
      '<h3 class="da-ask">Here’s what just unlocked</h3><ul class="ms-list">'+cards+'</ul>'+
      '<div class="ms-actions"><button class="secondary" data-milestone="operations">Open club operations</button><button class="primary" data-milestone="close">Back to the course</button></div>'+
      '<p class="da-note">'+(data.preview?'This is a preview. Nothing changes in your game.':'The game is paused until you close this.')+'</p></div>';
  }
  // Hole 4's card sits over the live course after the ribbon cutting (openOpening in ui.js).
  function openingHtml(G,d){
    const n=Math.min(9,Math.max(G.s.holes.length,d.hole||4));
    return '<span class="mc-tag">Grand opening</span><h2 id="op-heading">Hole '+(d.hole||4)+' is open!</h2>'+
      '<p>'+(d.yards?'<b>'+d.yards.toLocaleString('en-US')+'</b> yards · par '+(d.par||4)+'. ':'')+'Want to see how it plays?</p>'+
      '<div class="ms-pips" role="img" aria-label="'+n+' of 9 holes built">'+Array.from({length:9},(_,i)=>'<span class="'+(i<n?'on':'')+'" style="--i:'+i+'">'+(i+1)+'</span>').join('')+'</div>'+
      '<p>'+(d.fee?'Your green fee goes up to '+G.money(d.fee)+'. ':'')+'Your first business can open at five holes.</p>'+
      '<div class="op-actions"><button class="primary" data-milestone="play">Play hole '+(d.hole||4)+'</button><button class="secondary" data-milestone="close">Keep building</button></div>';
  }
  // Other milestone screens share the nine-hole layout: the full 18 and a perfect rating.
  const esc=t=>String(t??'').replace(/[&<>"]/g,'');
  const SCREENS={
    eighteen:{tag:'Full 18',label:'Your full 18-hole course',head:(G,d)=>(G.s.name?esc(G.s.name)+' is':'You’re')+' a full 18-hole course!',
      intro:d=>'<p class="ms-lead"><b>'+(d.yards||0).toLocaleString('en-US')+'</b> yards · par <b>'+(d.par||72)+'</b>. Ribbon cut, gates open.</p>',
      ask:'Your eighteen',body:(G,d)=>'<ol class="ms-card">'+(d.holes||G.s.holes).slice(0,18).map((h,i)=>'<li style="--i:'+i+'"><b>'+(i+1)+'</b><span>Par '+h.par+'</span></li>').join('')+'</ol>'+
        '<p class="ms-text">Bigger fields, longer rounds and a scorecard worth framing. Keep polishing it toward a perfect rating.</p>',
      actions:'<button class="secondary" data-milestone="play">Play all 18</button><button class="primary" data-milestone="close">Back to the course</button>'},
    thirtysix:{tag:'36 holes',label:'Your 36-hole club',head:(G,d)=>(G.s.name?esc(G.s.name)+' has':'You have')+' two full courses!',
      intro:d=>'<p class="ms-lead">The second 18 plays <b>'+(d.yards||0).toLocaleString('en-US')+'</b> yards · par <b>'+(d.par||72)+'</b>.</p>',
      ask:'Your second eighteen',body:(G,d)=>'<ol class="ms-card">'+(d.holes||G.s.holes.slice(18)).map((h,i)=>'<li style="--i:'+i+'"><b>'+(i+19)+'</b><span>Par '+h.par+'</span></li>').join('')+'</ol>'+
        '<p class="ms-text">Thirty-six holes, two tee sheets and nowhere left to build but up.</p>',
      actions:'<button class="secondary" data-milestone="play">Play the second 18</button><button class="primary" data-milestone="close">Back to the course</button>'},
    casino:{tag:'Opening night',label:'Your casino on opening night',head:(G,d)=>'The '+(d.title==='Casino'?'casino is open':'card room is open')+'!',
      intro:d=>'<p class="ms-lead"><b data-count="'+(d.guests||0)+'">0</b> people through the door · $<b data-count="'+Math.max(0,d.net||0)+'">0</b> for the house</p>',
      ask:'Gus says',body:()=>'<blockquote class="ms-quote">“I mowed greens here when this was three holes and a bench. Now there’s a man in a tuxedo asking me where to park.”</blockquote><p class="ms-text">It opens every night after the course closes, and you’ll hear how it went each morning. You set the stakes from the Clubhouse, under Casino.</p>',
      actions:'<button class="secondary" data-milestone="casino">Open the casino office</button><button class="primary" data-milestone="close">Back to the course</button>'},
    rating100:{tag:'100 / 100',label:'Your perfect course',head:()=>'A perfect 100!',
      intro:d=>'<p class="ms-lead ms-score"><b data-count="100">0</b><small>/ 100</small></p>',
      ask:'Gus says',body:(G,d)=>'<blockquote class="ms-quote">“You did it. This is the course I always knew this place could be.”</blockquote>'+
        '<ul class="ms-stats"><li style="--i:0"><b data-count="'+(d.days||1)+'">0</b><span>days since nine holes</span></li><li style="--i:1"><b data-count="'+G.s.holes.length+'">0</b><span>holes</span></li><li style="--i:2"><b data-count="'+(d.visits||0)+'">0</b><span>golfers welcomed</span></li></ul>',
      actions:'<button class="secondary" data-milestone="close">Decide later</button>',after:G=>window.FairClubs.choicesHtml(G)},
    // For clubs that got to 100 before there was a choice.
    whatsnext:{tag:'What’s next',label:'Your course',head:G=>'What’s left after 100?',intro:()=>'',
      ask:'Gus says',body:()=>'<blockquote class="ms-quote">“You already built the best course I’ve ever mowed. So I’ve been thinking. Also, my phone won’t stop ringing.”</blockquote>',
      actions:'<button class="secondary" data-milestone="close">Decide later</button>',after:G=>window.FairClubs.choicesHtml(G)},
    // The first look at a rescue, and the day its last job is done.
    rescue:{tag:'Day one',label:'Ballymuckle Golf Links, badly overgrown',head:G=>'Welcome to '+esc(G.s.name.replace(/ Golf Links$/,'')),intro:()=>'',
      ask:'Fintan says',body:G=>'<blockquote class="ms-quote">“Mind the deer. She was here before the bank was. The land’s grand, I’ll swear to that. It’s everything I did to it that’s the trouble.”</blockquote>'+
        '<p class="ms-text">You’ve got '+G.money(G.s.cash)+' in the till, '+G.money(G.clubs.book.debt)+' owed and four jobs to do. Until they’re done, the old reputation takes '+G.clubs.penalty()+' points off the course rating.</p><ul class="nx-jobs">'+G.clubs.jobs().map(j=>'<li><b>'+esc(j.text)+'</b><small>'+esc(j.how)+'</small></li>').join('')+'</ul>',
      actions:'<button class="primary" data-milestone="close">Let’s get to work</button>'},
    rescued:{tag:'Rescued',label:'Your rescued course',head:G=>esc(G.s.name)+' is saved!',
      intro:d=>'<p class="ms-lead">Day <b>'+(d.days||1)+'</b> · <b>'+(d.visits||0).toLocaleString('en-US')+'</b> golfers since you took over</p>',
      ask:'Fintan says',body:()=>'<blockquote class="ms-quote">“I walked all nine this morning and never once lost sight of the fairway. My father would’ve asked what I did with the money.”</blockquote><p class="ms-text">The bank is paid, the golfers are back and the old reputation is gone. From here, it’s your course. Take it all the way to 100.</p>',
      actions:'<button class="primary" data-milestone="close">Back to the course</button>'}
  };
  function screenHtml(G,data){
    const sc=SCREENS[data.id];if(!sc)return html(G,data);
    return '<div class="da-banner ms-banner"><span class="da-flash ms-flash">Milestone</span> Day '+data.day+(data.preview?' · Preview':'')+'</div>'+
      '<div class="ms-hero"><canvas class="da-scene ms-scene" role="img" aria-label="'+sc.label+'"></canvas><canvas class="ms-confetti" aria-hidden="true"></canvas></div>'+
      '<div class="da-body ms-'+(data.id==='thirtysix'?'eighteen':data.id)+'"><div class="da-tag ms-tag ms-pop">'+sc.tag+'</div>'+
      '<h2 id="ms-heading" class="ms-pop">'+sc.head(G,data)+'</h2>'+sc.intro(data)+
      '<h3 class="da-ask">'+sc.ask+'</h3>'+sc.body(G,data)+
      (sc.after?sc.after(G):'')+'<div class="ms-actions">'+sc.actions+'</div>'+
      '<p class="da-note">'+(data.preview?'This is a preview. Nothing changes in your game.':'The game is paused until you close this.')+'</p></div>';
  }
  // Numbers tick up from zero.
  function countUp(root){
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    for(const el of root.querySelectorAll('[data-count]')){
      const to=Number(el.dataset.count)||0,start=performance.now(),dur=reduce?0:1100+Math.min(900,to);
      const step=now=>{const t=dur?Math.min(1,(now-start)/dur):1,e=1-(1-t)**3;el.textContent=Math.round(to*e).toLocaleString('en-US');if(t<1&&el.isConnected)requestAnimationFrame(step)};
      requestAnimationFrame(step);
    }
  }
  // These animations count frames, so hold them to 60 a second on faster screens.
  function pacer(fn){let due=0;const loop=now=>{if(!due||now-due>200)due=now;if(now<due-1){requestAnimationFrame(loop);return}due+=1000/60;fn()};return ()=>requestAnimationFrame(loop)}
  // Animated layer over the course picture.
  function animate(canvas,data){
    if(!SCREENS[data.id])return confetti(canvas);
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const W=192,H=96,c=canvas.getContext('2d');canvas.width=W;canvas.height=H;
    const colors=['#e8c37c','#d9534a','#f4efdc','#6fb6c8','#86c46a','#c27aa8'];
    const bits=Array.from({length:46},(_,i)=>({x:Math.random()*W,y:Math.random()*-H,v:.3+Math.random()*.5,w:Math.random()*6.3,c:colors[i%colors.length]}));
    const sparks=[],rockets=[];let frame=0,alive=true;
    const px=(x,y,col,s=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),s,s)};
    const burst=(x,y,n,cols)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2,v=.6+Math.random()*.9;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,life:40+Math.random()*25,c:cols[i%cols.length]})}};
    function trophy(x,y,t){
      const bob=Math.round(Math.sin(t*.07)*1.5),g='#e8b93f',d='#a8761c',l='#fbe39a';y+=bob;
      c.fillStyle=d;c.fillRect(x-6,y+9,13,3);c.fillStyle=g;c.fillRect(x-4,y+7,9,2);c.fillRect(x-1,y+3,3,4);
      c.fillStyle=g;c.fillRect(x-7,y-9,15,9);c.fillRect(x-6,y,13,2);c.fillRect(x-4,y+2,9,1);
      c.fillStyle=d;c.fillRect(x-10,y-8,3,1);c.fillRect(x-10,y-8,1,5);c.fillRect(x-10,y-4,3,1);c.fillRect(x+8,y-8,3,1);c.fillRect(x+10,y-8,1,5);c.fillRect(x+8,y-4,3,1);
      c.fillStyle=l;c.fillRect(x-5,y-8,2,7);
      const sweep=(t*.6)%40-10;if(sweep>-7&&sweep<8){c.fillStyle='#fffbe6';c.fillRect(Math.round(x+sweep),y-9,1,9)}
      c.fillStyle='#fff3c4';c.fillRect(x,y-7,1,1);c.fillRect(x-1,y-6,3,1);c.fillRect(x-2,y-5,5,1);c.fillRect(x-1,y-4,3,1);c.fillRect(x-1,y-3,1,1);c.fillRect(x+1,y-3,1,1);
    }
    const next=pacer(step);
    function step(){
      if(!alive||!canvas.isConnected)return;
      const t=frame;c.clearRect(0,0,W,H);
      if(data.id==='rating100'){
        const cx=W/2,cy=H*.48;c.fillStyle='rgba(20,34,22,.28)';c.fillRect(0,0,W,H);c.save();c.translate(cx,cy);c.rotate(t*.004);
        for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle=i%2?'rgba(255,214,110,.34)':'rgba(255,244,200,.22)';c.beginPath();c.moveTo(0,0);c.lineTo(-9,-110);c.lineTo(9,-110);c.closePath();c.fill()}
        c.restore();
        for(let i=0;i<22;i++){const a=i*2.4+t*.01,r=26+(i*13)%44,tw=(Math.sin(t*.12+i)+1)/2;if(tw>.55){const x=cx+Math.cos(a)*r*1.6,y=cy+Math.sin(a)*r*.8;px(x,y,'#fff3c4');if(tw>.85){px(x-1,y,'#f5d06b');px(x+1,y,'#f5d06b');px(x,y-1,'#f5d06b');px(x,y+1,'#f5d06b')}}}
        c.save();c.translate(Math.round(cx),Math.round(cy));c.scale(2,2);trophy(0,-1,t);c.restore();
        if(t%70===20)burst(cx+(Math.random()-.5)*120,cy-10+(Math.random()-.5)*30,18,['#f5d06b','#fff3c4','#e8b93f']);
      }
      if(data.id==='casino')for(const [side,sp] of [[-1,.021],[1,.017],[.35,.026]]){
        // Searchlights over the roof.
        c.save();c.translate(W/2+side*26,H*.62);c.rotate(Math.sin(t*sp+side*2)*.6);c.fillStyle='rgba(255,244,200,.13)';c.beginPath();c.moveTo(-1,0);c.lineTo(-13,-90);c.lineTo(13,-90);c.lineTo(1,0);c.closePath();c.fill();c.restore();
      }
      if(data.id==='rescue')return;
      if(data.id==='eighteen'||data.id==='thirtysix'||data.id==='casino'||data.id==='rescued'){
        if(t%22===0)rockets.push({x:20+Math.random()*(W-40),y:H+2,vy:-(1.5+Math.random()*.5),fuse:26+Math.random()*14,c:colors[Math.floor(Math.random()*colors.length)]});
        for(const r of rockets){r.y+=r.vy;r.vy+=.02;r.fuse--;px(r.x,r.y,'#fff3c4',2);px(r.x,r.y+2,'#e8c37c',1);px(r.x+.5,r.y+4,'rgba(232,195,124,.5)',1);if(r.fuse<=0){burst(r.x,r.y,36,[r.c,'#fff3c4',r.c]);r.dead=true}}
        for(let i=rockets.length-1;i>=0;i--)if(rockets[i].dead)rockets.splice(i,1);
      }
      for(const b of bits){b.y+=b.v;b.w+=.08;const x=b.x+Math.sin(b.w)*2;if(b.y>H){b.y=-2;b.x=Math.random()*W}px(x,b.y,b.c,Math.sin(b.w*2)>0?2:1)}
      for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.03;p.vx*=.97;p.life--;if(p.life<=0){sparks.splice(i,1);continue}c.globalAlpha=Math.min(1,p.life/20);px(p.x,p.y,p.c,2);c.globalAlpha=1}
      frame++;
      if(!reduce)next();
    }
    if(reduce){frame=60;}
    step();return ()=>{alive=false};
  }
  // Pixel confetti over the course picture.
  function confetti(canvas){
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const W=192,H=96,c=canvas.getContext('2d');canvas.width=W;canvas.height=H;
    const colors=['#e8c37c','#d9534a','#f4efdc','#6fb6c8','#86c46a','#c27aa8'];
    const bits=Array.from({length:70},(_,i)=>({x:Math.random()*W,y:Math.random()*-H,v:.35+Math.random()*.6,w:Math.random()*Math.PI*2,c:colors[i%colors.length],s:Math.random()<.3?2:1}));
    let frame=0,alive=true;
    const next=pacer(step);
    function step(){
      if(!alive||!canvas.isConnected)return;
      c.clearRect(0,0,W,H);
      for(const b of bits){
        b.y+=b.v;b.w+=.08;const x=b.x+Math.sin(b.w)*2;
        if(b.y>H){b.y=-2;b.x=Math.random()*W}
        c.fillStyle=b.c;c.fillRect(Math.round(x),Math.round(b.y),b.s+(Math.sin(b.w*2)>0?1:0),b.s);
      }
      if(++frame<(reduce?1:900))next();
    }
    step();return ()=>{alive=false};
  }
  // The Irish Links is walked, so its list swaps carts for caddies.
  function unlocksFor(terrain){
    if(terrain!=='links')return UNLOCKS;
    return UNLOCKS.map(u=>u[1]==='Golfers ride carts'?['guests','Caddies','Golfers walk the links. Hire caddies in white jumpsuits from Club operations, and each round with a caddie adds $100.']:
      u[1]==='Club businesses'?[u[0],u[1],u[2].replace('beverage cart','refreshment runner').replace('cart rentals','caddies')]:u);
  }
  window.FairMilestone=Object.freeze({pacer,openingHtml,html,screenHtml,animate,countUp,confetti,UNLOCKS,unlocksFor,SCREENS:Object.keys(SCREENS)});
})();
