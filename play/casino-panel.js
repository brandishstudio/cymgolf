(window.FairBuild||={})['casino-panel.js']='sig200';
/* Everything the player sees of the casino (casino.js has the rules): the Clubhouse tab, the full-screen
   decisions, opening night's picture and the morning note. */
(() => {
  'use strict';
  const {RULES,PROMISES,ACTIONS,SITES,PARTNER,BASE}=window.FairCasino;
  const btn=(act,label,cls='secondary',off=false,extra='')=>'<button class="'+cls+'" data-casino="'+act+'"'+(off?' disabled':'')+extra+'>'+label+'</button>';
  const signed=(n,money)=>(n<0?'−':'+')+money(Math.abs(n));
  const stat=(label,value,cls='')=>'<div class="dialog-stat"><small>'+label+'</small><b class="'+cls+'">'+value+'</b></div>';

  function panel(G){
    const K=G.casino,c=K.book,s=G.s,money=G.money,who=K.crowdName(),name=K.title(),lower=K.place();
    const head='<div class="cz-head"><canvas class="cz-art" width="232" height="280" data-cz-art="'+(c.phase==='open'?(K.private()?2:0):c.phase==='signed'&&K.prop()?1:K.private()?2:0)+'" aria-hidden="true"></canvas><div>';
    if(c.phase==='locked'){
      const rating=s.holes.length>=9?window.FairCourseScore.calculate(G).total||0:0;
      const row=(ok,text,now)=>'<li class="'+(ok?'on':'')+'"><span aria-hidden="true">'+(ok?'✓':'')+'</span><b>'+text+'</b><small>'+now+'</small></li>';
      return head+'<h3>The casino</h3><p>The last big thing a club can build. You run the house and golfers do the gambling. It takes a campaign, a vote and a lot of money, and it changes the club once it’s open.</p></div></div>'+
        '<ul class="cz-needs">'+row(s.holes.length>=RULES.holes,RULES.holes+' holes','You have '+s.holes.length)+row(rating>=RULES.rating,'A course rating of '+RULES.rating,rating?'You’re at '+rating:'Starts at nine holes')+'</ul><p class="muted">Your club attorney will send word when the club is ready.</p>';
    }
    if(c.phase==='ready'||c.phase==='failed'){
      const again=c.phase==='failed',cost=again?RULES.again:RULES.study,wait=again&&s.day<c.retryDay;
      return head+'<h3>'+(again?'The vote failed, '+c.result.yes+'% to '+c.result.no+'%':'Go for a '+lower+'?')+'</h3>'+
        (again?'<p>You can try again '+(wait?'on day '+c.retryDay:'now')+'. Raising your rating, keeping the course tidy and making a promise or two all help.</p>'
          :'<p>Here’s how it goes. Pick a site and campaign for '+RULES.days+' days. Then '+(K.private()?'your members vote':'the town votes')+'. If you win, you pay for it and choose the spot. You can walk away any time before you pay.</p>')+'</div></div>'+
        '<dl class="cz-costs"><div><dt>'+(again?'Second campaign':'Study to start')+'</dt><dd>'+money(cost)+'</dd></div><div><dt>Building</dt><dd>'+money(RULES.cost)+', or half with a partner</dd></div><div><dt>Bankroll</dt><dd>'+money(RULES.bankroll)+'. Bad nights only come out of this</dd></div></dl>'+
        '<h4>Where would it go?</h4><div class="cz-two">'+Object.entries(SITES).map(([id,x])=>'<article class="facility"><h4>'+x.name+'</h4><p>'+x.text+'</p>'+btn('start:'+id,'Start here for '+money(cost),'primary navy',wait||s.cash<cost)+'</article>').join('')+'</div>'+
        (s.cash<cost?'<p class="muted">You need '+money(cost)+' in club funds to start.</p>':'')+(again?'<p>'+btn('walk','Drop the idea')+'</p>':'');
    }
    if(c.phase==='campaign'){
      const v=Math.round(K.support()),list=K.reasons();
      const mood=v>=56?'You’re ahead':v>=51?'You’re just ahead':v>=46?'It could go either way':'You’re behind';
      return head+'<h3>'+mood+'</h3><p>'+(K.private()?'Members vote':'The town votes')+' on day '+c.voteDay+(c.voteDay-s.day>0?', in '+(c.voteDay-s.day)+(c.voteDay-s.day===1?' day':' days'):', this morning')+'. You need more than half, and the count can land 4 points either side of this.</p>'+
        '<div class="cz-bar" role="img" aria-label="'+v+'% in favor"><i style="width:'+v+'%"></i><span></span><b>'+v+'% in favor</b></div></div></div>'+
        '<div class="cz-cols"><section><h4>Promises <small>Good for votes. They can’t be taken back once you win.</small></h4><div class="cz-promises">'+
        Object.entries(PROMISES).map(([id,p])=>'<button class="cz-promise'+(c.promises[id]?' on':'')+'" data-casino="promise:'+id+'" aria-pressed="'+!!c.promises[id]+'"><i aria-hidden="true">'+(c.promises[id]?'✓':'')+'</i><span><b>'+p.name+'</b><small>'+(K.private()?p.private:p.public)+'</small></span><em>+'+p.points+'</em></button>').join('')+'</div>'+
        '<h4>Things you can pay for</h4><div class="cz-promises">'+Object.entries(ACTIONS).map(([id,a])=>'<button class="cz-promise'+(c.done[id]?' on':'')+'" data-casino="act:'+id+'"'+(c.done[id]||s.cash<a.cost?' disabled':'')+'><i aria-hidden="true">'+(c.done[id]?'✓':'')+'</i><span><b>'+a.name+(c.done[id]?'':' · '+money(a.cost))+'</b><small>'+a.text+'</small></span><em>+'+a.points+'</em></button>').join('')+'</div></section>'+
        '<section><h4>Why people feel this way</h4><ul class="cz-why"><li><span>Where '+who+' '+(K.private()?'start':'starts')+'</span><b>'+BASE+'</b></li>'+list.map(r=>'<li class="'+(r.points<0?'bad':'good')+'"><span>'+r.text+'</span><b>'+(r.points<0?'−':'+')+Math.abs(r.points)+'</b></li>').join('')+'</ul></section></div>'+
        '<p class="cz-foot">'+btn('walk','Walk away')+' <small>You’d lose the '+money(RULES.study)+' study and anything spent on the campaign.</small></p>';
    }
    if(c.phase==='won')return head+'<h3>You won, '+c.result.yes+'% to '+c.result.no+'%</h3><p>Now settle the money. There’s no rush. The approval doesn’t expire.</p></div></div>'+money2(G)+'<p class="cz-foot">'+btn('walk','Walk away')+'</p>';
    if(c.phase==='signed'){
      const p=K.prop();
      return head+(p?'<h3>Opening night is day '+K.opensOn()+'</h3><p>The crew is on it. The doors open when the course closes that day.</p>':'<h3>Pick the spot</h3><p>It’s paid for. It needs 5 × 5 dry tiles '+(c.site==='near'?'within '+RULES.near+' tiles of the clubhouse.':'at least '+RULES.edge+' tiles from the clubhouse and '+RULES.clear+' from any hole.')+' Building takes '+RULES.build+' full days, and you can still move it until it opens.</p><p>'+btn('place','Choose the spot','primary navy')+'</p>')+'</div></div>'+(p?way(G):'')+kept(G);
    }
    return openPanel(G,head);
  }
  // The driveway, the parking lot and the golfer shuttle (casino-drive.js).
  const way=G=>window.FairCasinoDrive.panel(G);
  // Promises that came with the vote.
  function kept(G){
    const K=G.casino,ids=Object.keys(K.book.promises);
    return ids.length?'<section class="cz-kept"><h4>What you promised</h4><ul>'+ids.map(id=>'<li><b>'+PROMISES[id].name+'.</b> '+(K.private()?PROMISES[id].private:PROMISES[id].public)+'</li>').join('')+'</ul></section>':'';
  }
  function money2(G){
    const K=G.casino,s=G.s,money=G.money,half=RULES.bankroll*(1-RULES.partnerCut);
    const card=(id,title,cost,text)=>'<article class="facility"><h4>'+title+'</h4><p class="cz-price">'+money(cost)+'</p><p>'+text+'</p>'+btn('sign:'+id,s.cash<cost?'Need '+money(cost-s.cash)+' more':id==='full'?'Pay in full':'Bring in a partner','primary navy',s.cash<cost)+'</article>';
    return '<div class="cz-two">'+card('full','Own all of it',K.need(false),money(RULES.cost)+' for the building and '+money(RULES.bankroll)+' for the bankroll. You keep all of the club’s profit.')+
      card('partner','Bring in a partner',K.need(true),'Hotelier '+PARTNER+' covers half the building and 40% of the bankroll. You pay '+money(RULES.partnerPays)+' plus '+money(half)+'. She keeps 40% of the profit for good.')+'</div>';
  }
  function openPanel(G,head){
    const K=G.casino,c=K.book,s=G.s,money=G.money,n=c.nights,last=n[0],full=Math.round(c.bankroll/RULES.bankroll*100),k=RULES.stakes[c.stakes];
    const avg=n.length?Math.round(n.reduce((t,r)=>t+r.net,0)/n.length):0;
    return '<canvas class="cz-floor" data-cz-floor role="img" aria-label="Inside the '+K.place()+(c.dark?', dark and empty':', with '+(last?last.guests+' players last night':'the tables open'))+'"></canvas><div class="cz-open"><div><h3>'+K.title()+(c.dark?' is dark':'')+'</h3>'+(c.dark?'<p>The bankroll ran out, so the doors are shut until you refill it. Your club funds weren’t touched.</p>':last?'<p><b>Last night, day '+last.day+':</b> '+last.guests+' players. '+last.story+'</p>':'')+'</div></div>'+
      '<div class="dialog-stats">'+stat('Last night',last?signed(last.net,money):'–',last?last.net<0?'cz-down':'cz-up':'')+stat('Typical night lately',signed(avg,money),avg<0?'cz-down':'cz-up')+stat('Paid to the club so far',money(c.total||0))+'</div>'+
      chart(n,money)+
      '<section><h4>Bankroll <small>'+money(c.bankroll)+' of '+money(RULES.bankroll)+'</small></h4><div class="cz-bar cz-bank" role="img" aria-label="Bankroll '+full+'% full"><i style="width:'+full+'%"></i></div><p>Bad nights come out of here, never out of club funds. Good nights fill it back up first, then pay the club.'+(c.bankroll<RULES.bankroll?' You can also top it up now.':'')+'</p>'+(c.bankroll<RULES.bankroll?btn('refill',(c.dark?'Reopen for ':'Top up for ')+money(K.refillCost()),c.dark?'primary navy':'secondary',s.cash<K.refillCost()):'')+'</section>'+
      way(G)+
      '<section><h4>Stakes</h4><div class="cz-stakes" role="group" aria-label="Stakes">'+Object.entries(RULES.stakes).map(([id,x])=>{const no=id==='high'&&c.promises.limit;return '<button data-casino="stakes:'+id+'" class="'+(c.stakes===id?'on':'')+'" aria-pressed="'+(c.stakes===id)+'"'+(no?' disabled':'')+'><b>'+x.name+(c.stakes===id?'<i>Current</i>':'')+'</b><small>'+(no?'You promised to cap the stakes.':x.line)+'</small></button>'}).join('')+'</div></section>'+
      '<section class="cz-kept"><h4>What it’s doing to the club</h4><ul>'+(K.noise()?'<li>Noise beside the clubhouse takes '+RULES.noise+' points off your course rating.</li>':'<li>It’s far enough out that nobody on the course hears it.</li>')+
        (K.private()?'<li>About '+-K.memberBonus()+' members have left over it.</li>':'<li>'+(c.dark?'While it’s dark, it brings in no extra golfers.':'About 8% more golfers are booking, because there’s something to do afterward.')+'</li>')+
        (c.partner?'<li>'+PARTNER+' takes 40% of the profit.</li>':'')+Object.keys(c.promises).map(id=>'<li>Promise: '+(K.private()?PROMISES[id].private:PROMISES[id].public)+'</li>').join('')+'</ul></section>'+
      '<details class="club-journal"><summary>Sell the '+K.place()+'</summary><p>A buyer would pay '+money(K.saleValue())+' for the building and your share of the bankroll. It closes for good, and you’d have to win another vote to open a new one.</p>'+btn('sell','Sell for '+money(K.saleValue()))+'</details>';
  }
  // The last 14 nights, up for a win and down for a loss.
  function chart(list,money){
    if(list.length<2)return '';
    const n=list.slice().reverse(),W=560,H=120,max=Math.max(1000,...n.map(r=>r.net)),min=Math.min(0,...n.map(r=>r.net)),y=v=>8+(max-v)/(max-min)*(H-30),step=W/14,z=y(0);
    return '<figure class="cz-chart"><figcaption>The last '+n.length+' nights, after running costs</figcaption><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Casino results by night, from '+signed(Math.min(...n.map(r=>r.net)),money)+' to '+signed(Math.max(...n.map(r=>r.net)),money)+'">'+
      n.map((r,i)=>{const a=y(Math.max(0,r.net)),h=Math.max(2,Math.abs(y(r.net)-z)),x=i*step+4;return '<g><title>Day '+r.day+': '+signed(r.net,money)+'</title><rect x="'+x+'" y="0" width="'+(step-8)+'" height="'+(H-18)+'" fill="transparent"/><rect x="'+x+'" y="'+a.toFixed(1)+'" width="'+(step-8)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+(r.net<0?'#e5732f':'#3aa68c')+'"/><text x="'+(x+step/2-4)+'" y="'+(H-4)+'" text-anchor="middle">'+r.day+'</text></g>'}).join('')+
      '<line x1="0" x2="'+W+'" y1="'+z.toFixed(1)+'" y2="'+z.toFixed(1)+'" stroke="#ffffff66"/></svg></figure>';
  }

  // Full-screen decisions. They hold the clock, so each one has a way out.
  function alertHtml(G,id){
    const K=G.casino,c=K.book,s=G.s,money=G.money;
    const card=(act,title,price,text,off)=>'<button class="da-choice" data-casino="'+act+'"'+(off?' disabled':'')+'><b>'+title+'</b><span class="da-price">'+price+'</span><small>'+text+'</small>'+(off?'<em>Not enough club funds</em>':'')+'</button>';
    const V={
      debate:()=>({tag:K.private()?'Members’ meeting':'Town hall',head:'You’re up',text:'The room is full and the vote is in '+(c.voteDay-s.day)+' days. Support stands at '+Math.round(K.support())+'%. A man in the front row has brought a poster of a goose holding dice.',ask:'What do you tell them?',
        cards:card('debate:facts','Stick to the numbers','+3 support','Safe. Slightly dull. Nobody has ever been booed for a pie chart.')+card('debate:bold','Go big','+9 or −6','A little better than a coin toss. You’d have to mean it.')}),
      approved:()=>({tag:'The vote is in',head:'It passed, '+c.result.yes+'% to '+c.result.no+'%',text:c.result.votesFor.toLocaleString('en-US')+' of '+c.result.voters.toLocaleString('en-US')+' voted yes. '+(Object.keys(c.promises).length?'Your promises are now binding. ':'You made no promises, so you owe nobody anything. ')+'All that’s left is the money.',ask:'How do you want to pay for it?',
        cards:card('sign:full','Own all of it',money(K.need(false)),'You keep all of the club’s profit.',s.cash<K.need(false))+card('sign:partner','Bring in a partner',money(K.need(true)),PARTNER+' covers half and keeps 40% of the profit for good.',s.cash<K.need(true)),later:'Decide later'}),
      rejected:()=>({tag:'The vote is in',head:'It failed, '+c.result.yes+'% to '+c.result.no+'%',text:'It needed more than half. The man with the goose poster is being carried around the parking lot. You can try again on day '+c.retryDay+' for '+money(RULES.again)+'.',ask:'',cards:'',later:'Back to the course'}),
      dark:()=>({tag:'Lights out',head:'The bankroll is empty',text:'Last night cleaned the house out, so the doors are shut. Your club funds weren’t touched. You can refill the bankroll and reopen tonight, or leave it dark for now.',ask:'What do you want to do?',
        cards:card('refill','Refill it and reopen',money(K.refillCost()),'Back to a full '+money(RULES.bankroll)+'. You can drop the stakes afterward.',s.cash<K.refillCost())+card('later','Leave it dark','Free','Nothing is lost or earned until you reopen it from the Clubhouse.')})
    };
    const v=V[id]();
    return '<div class="da-banner ct-banner"><span class="da-flash">Casino</span> Day '+s.day+' · '+G.formatTime()+'</div><canvas class="da-scene" role="img" aria-label="'+v.tag+'"></canvas>'+
      '<div class="da-body"><div class="da-tag ct-tag">'+v.tag+'</div><h2 id="cz-heading">'+v.head+'</h2><p>'+v.text+'</p>'+(v.ask?'<h3 class="da-ask">'+v.ask+'</h3>':'')+(v.cards?'<div class="da-choices">'+v.cards+'</div>':'')+
      (v.later?'<p class="cz-later">'+btn('later',v.later,v.cards?'secondary':'primary navy')+'</p>':'')+'<p class="da-error" role="alert" hidden></p></div>';
  }

  // The meeting hall, 192 x 96 at 2x: a stage, a screen and a crowd. The picture follows how it went.
  const FONT={A:'755755',B:'655656',C:'744447',D:'655556',E:'746447',G:'744557',H:'557555',I:'722227',L:'444447',N:'755555',O:'755557',S:'744717',T:'722222',U:'555557',V:'555552',W:'555775',Y:'557222',K:'556655',P:'757444',R:'757665',M:'577555','?':'717202','!':'222202',' ':'000000'};
  function scene(cv,id,priv){
    const W=192,H=96,k=2;cv.width=W*k;cv.height=H*k;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.scale(k,k);
    const b=(a,d,w,h,c)=>{x.fillStyle=c;x.fillRect(a,d,w,h)};
    const text=(t,a,d,c,z=1)=>{for(const ch of t){const g=FONT[ch]||FONT[' '];for(let r=0;r<6;r++)for(let i=0;i<3;i++)if(Number(g[r])>>(2-i)&1)b(a+i*z,d+r*z,z,z,c);a+=4*z}};
    if(id==='dark'){
      b(0,0,W,H,'#1b2440');for(let i=0;i<40;i++)b((i*53)%W,(i*29)%34,1,1,i%3?'#55628c':'#c9d2ee');
      b(0,70,W,26,'#22331f');for(let i=0;i<50;i++)b((i*37)%W,72+(i*13)%22,2,1,'#2d4328');b(82,70,28,26,'#5d2430');
      b(40,26,112,46,'#4a4a52');b(36,22,120,6,'#34343c');b(48,32,96,14,'#2a2027');text(priv?'CARD ROOM':'CASINO',priv?61:73,36,'#6d5a48',2-(priv?1:0));
      for(let i=0;i<4;i++){b(46+i*8,52,5,12,'#23232b');b(114+i*8,52,5,12,'#23232b')}b(86,52,20,20,'#23232b');b(88,58,16,8,'#f4efe0');text('SHUT',88,59,'#a83a35');
      for(const [a,c] of [[22,'#e2705a'],[166,'#5d9bb8']]){b(a,78,4,6,'#3b4658');b(a-1,70,6,8,c);b(a,65,4,5,'#d9a57c')}return;
    }
    const won=id==='approved',lost=id==='rejected';
    b(0,0,W,H,priv?'#6b4a35':'#8c6a4a');for(let i=0;i<W;i+=12)b(i,0,1,58,priv?'#5d3f2d':'#7d5d40');b(0,0,W,4,'#5a4030');
    for(const a of [10,164]){b(a,10,18,28,'#f4e3b5');b(a+8,10,2,28,'#8a6844');b(a,23,18,2,'#8a6844')}
    b(56,6,80,32,'#2b3444');b(58,8,76,28,won?'#2c6a4b':lost?'#7d2f2a':'#e9eef0');
    if(won)text('YES!',80,14,'#fff3c4',2);else if(lost)text('NO',88,14,'#ffe0d4',2);else{text('CASINO?',82,12,'#7d2828');b(66,24,60,5,'#c6cdd2');b(66,24,33,5,'#3e7a3a');b(96,22,1,9,'#2b3444')}
    b(30,44,132,14,'#a87a4e');b(30,44,132,2,'#c99a68');b(30,56,132,2,'#7d5736');
    x.save();x.translate(-56,0);
    b(88,34,16,12,'#6a4528');b(86,32,20,3,'#8a5c38');b(94,27,1,6,'#2b2f33');b(93,26,3,2,'#2b2f33');
    b(92,22,8,11,'#2d3646');b(93,14,6,8,'#d9a57c');b(92,12,8,3,'#5b3b28');if(won){b(86,12,6,2,'#2d3646');b(85,8,2,5,'#d9a57c');b(100,12,6,2,'#2d3646');b(105,8,2,5,'#d9a57c')}
    x.restore();
    const shirts=['#e2705a','#f1c14f','#5d9bb8','#f4efe0','#6f9d5a','#a56a8c','#d98e4a','#3e6f8f'],skins=['#d9a57c','#8c5f45','#f0c6a0','#b57b54'],hair=['#4b3527','#2a2218','#c9a15a','#d8d3c6','#7a3b22'];
    for(let r=0;r<3;r++)for(let i=0;i<17-r;i++){const n=i*7+r*11,a=2+r*5+i*(11.2+r*.4),up=(won&&n%3!==1)||(lost&&n%5===0),d=62+r*11-(up?2:0);if(r===0&&Math.abs(i-8)<1)continue;
      b(a,d+6,9,14,shirts[n%8]);b(a+2,d,5,7,skins[n%4]);b(a+1,d-1,7,4,hair[n%5]);if(up){b(a-1,d-3,2,9,skins[n%4]);if(won)b(a+8,d-3,2,9,skins[n%4])}
      if(!won&&!lost&&n%9===4){b(a+3,d-12,1,12,'#8a6844');b(a-3,d-20,13,9,'#f4efe0');text(n%2?'NO':'YES',a-(n%2?1:2),d-18,n%2?'#a83a35':'#2c6a4b')}}
    // The goose poster.
    if(!won){b(138,50,1,16,'#8a6844');b(130,38,18,14,'#f4efe0');b(134,46,8,4,'#9c9b94');b(141,41,2,6,'#2a2a2a');b(143,41,2,1,'#e8a33a');b(132,43,3,3,'#a83a35');b(133,44,1,1,'#fff')}
    if(won)for(let i=0;i<70;i++)b((i*47)%W,(i*31)%60,2,i%3?2:1,shirts[i%8]);
  }

  // Opening night: the real course at night, with the casino lit.
  function nightScene(cv,shot,mark,scale,variant){
    cv.width=shot.width;cv.height=shot.height;const x=cv.getContext('2d'),W=cv.width,H=cv.height,mx=mark.x*W,my=mark.y*H;
    x.imageSmoothingEnabled=false;x.drawImage(shot,0,0);
    x.globalCompositeOperation='multiply';x.fillStyle='#33438a';x.fillRect(0,0,W,H);
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#5a6296');g.addColorStop(1,'#ffffff');x.fillStyle=g;x.fillRect(0,0,W,H);
    const glow=(a,b,r,c,n)=>{x.globalCompositeOperation='lighter';const q=x.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,c+n+')');q.addColorStop(1,c+'0)');x.fillStyle=q;x.fillRect(a-r,b-r,r*2,r*2)};
    const u=scale;glow(mx,my-20*u,150*u,'rgba(255,190,90,',.42);glow(mx,my+22*u,80*u,'rgba(255,215,130,',.38);
    x.globalCompositeOperation='source-over';window.FairArt.draw(x,'casino',mx,my,scale,variant,1);
    glow(mx-10*u,my-26*u,46*u,'rgba(255,200,110,',.34);glow(mx,my-82*u,26*u,'rgba(255,225,140,',.4);glow(mx+26*u,my-20*u,34*u,'rgba(255,200,110,',.25);
    x.globalCompositeOperation='source-over';
  }

  // The morning note: last night in a line, over the course. It never holds the clock.
  function morning(G,r,onOpen,done){
    const el=document.createElement('div');el.className='moment-toast cz-note'+(r.net<0?' down':'');el.setAttribute('role','status');
    el.innerHTML='<canvas width="144" height="96"></canvas><div><b>'+G.casino.title()+' last night: '+signed(r.net,G.money)+'</b><span>'+r.story+'</span></div><button aria-label="Close">×</button>';
    const cv=el.querySelector('canvas'),x=cv.getContext('2d');x.fillStyle='#24305c';x.fillRect(0,0,144,96);x.imageSmoothingEnabled=false;window.FairArt.draw(x,'casino',72,82,.95,G.casino.private()?2:0,1);
    document.body.append(el);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('in')));
    let gone=false;const close=()=>{if(gone)return;gone=true;el.classList.remove('in');el.classList.add('out');setTimeout(()=>{el.remove();done()},260)};
    let left=setTimeout(close,8000);el.onpointerenter=()=>clearTimeout(left);el.onpointerleave=()=>{left=setTimeout(close,3000)};
    el.onclick=e=>{const x=e.target.closest('button');close();if(!x)onOpen()};
  }
  const paint=root=>root.querySelectorAll('[data-cz-art]').forEach(cv=>{const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);window.FairArt.draw(x,'casino',116,216,2,Number(cv.dataset.czArt),1)});
  window.FairCasinoPanel=Object.freeze({panel,alertHtml,scene,nightScene,morning,paint});
})();
