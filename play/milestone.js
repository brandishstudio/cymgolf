/* Nine-hole celebration. Shown once, full screen, when the ninth hole opens.
   The clock holds (G.celebrationPending) until the player closes it. */
(() => {
  'use strict';
  const UNLOCKS=[
    ['trophy','Public course or private club','Up next: keep welcoming paying visitors, or go private with member dues. You’ll choose right after this.'],
    ['funds','Club businesses','Open a pro shop, clubhouse grill, beverage cart, cart rentals, resident pro, drone delivery or an ATM from Club operations.'],
    ['trophy','Tournaments','Host events from the Clubhouse. The tournament desk shows how many entries you need to break even.'],
    ['flag','Tee sponsorships','Local businesses can sponsor your tee boxes for steady income.'],
    ['guests','Course marshal','Hire a marshal to keep groups moving and pace of play healthy.'],
    ['rating','Your course rating','Your official rating starts now, at 50 or lower. It climbs as you add holes and stay open.'],
    ['keeper','Community requests','Invitations arrive by club text. The local school is first in line.'],
    ['bevcart','Golfers ride carts','Golfers ride between holes now, so bigger layouts stay quick to play.'],
    ['grill','Back-nine appetite','Golfers get hungry after the turn, and snack huts earn $3 a snack.'],
    ['club','Big amenities on the horizon','The turn bar, grand ballroom, lakeside spa and golf lodge unlock as your golfers and members grow.']
  ];
  function html(G,data){
    const money=G.money,award=data.award||0;
    const cards=unlocksFor(window.FairGame?.s?.terrain).map(([icon,title,text])=>'<li><span class="ico" data-icon="'+icon+'" aria-hidden="true"></span><div><b>'+title+'</b><p>'+text+'</p></div></li>').join('');
    return '<div class="da-banner ms-banner"><span class="da-flash ms-flash">Milestone</span> Day '+data.day+(data.preview?' · Preview':'')+'</div>'+
      '<div class="ms-hero"><canvas class="da-scene ms-scene" role="img" aria-label="Your nine-hole course"></canvas><canvas class="ms-confetti" aria-hidden="true"></canvas></div>'+
      '<div class="da-body"><div class="da-tag ms-tag">Nine holes open</div>'+
      '<h2 id="ms-heading">'+(G.s.name?G.s.name.replace(/[&<>"]/g,'')+' is a real nine-hole club!':'You’re a real nine-hole club!')+'</h2>'+
      (award?'<p class="ms-award">The club committee paid out <b>'+money(award)+'</b> in awards.</p>':'')+
      '<h3 class="da-ask">Here’s what just unlocked</h3><ul class="ms-list">'+cards+'</ul>'+
      '<div class="ms-actions"><button class="secondary" data-milestone="operations">Open club operations</button><button class="primary" data-milestone="close">Back to the course</button></div>'+
      '<p class="da-note">'+(data.preview?'This is a preview. Nothing changes in your game.':'The game is paused until you close this.')+'</p></div>';
  }
  // Pixel confetti over the course picture.
  function confetti(canvas){
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const W=192,H=96,c=canvas.getContext('2d');canvas.width=W;canvas.height=H;
    const colors=['#e8c37c','#d9534a','#f4efdc','#6fb6c8','#86c46a','#c27aa8'];
    const bits=Array.from({length:70},(_,i)=>({x:Math.random()*W,y:Math.random()*-H,v:.35+Math.random()*.6,w:Math.random()*Math.PI*2,c:colors[i%colors.length],s:Math.random()<.3?2:1}));
    let frame=0,alive=true;
    function step(){
      if(!alive||!canvas.isConnected)return;
      c.clearRect(0,0,W,H);
      for(const b of bits){
        b.y+=b.v;b.w+=.08;const x=b.x+Math.sin(b.w)*2;
        if(b.y>H){b.y=-2;b.x=Math.random()*W}
        c.fillStyle=b.c;c.fillRect(Math.round(x),Math.round(b.y),b.s+(Math.sin(b.w*2)>0?1:0),b.s);
      }
      if(++frame<(reduce?1:900))requestAnimationFrame(step);
    }
    step();return ()=>{alive=false};
  }
  // The Irish Links is walked, so its list swaps carts for caddies.
  function unlocksFor(terrain){
    if(terrain!=='links')return UNLOCKS;
    return UNLOCKS.map(u=>u[1]==='Golfers ride carts'?['guests','Caddies','Golfers walk the links. Hire caddies in white jumpsuits from Club operations, and each round with a caddie adds $100.']:
      u[1]==='Club businesses'?[u[0],u[1],u[2].replace('beverage cart','refreshment runner').replace('cart rentals','caddies')]:u);
  }
  window.FairMilestone=Object.freeze({html,confetti,UNLOCKS,unlocksFor});
})();
