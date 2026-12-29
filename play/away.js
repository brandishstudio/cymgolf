(window.FairBuild||={})['away.js']='sig116';
/* While you were away. The club keeps earning for a few real days after the player leaves, and the
   course wears down the whole time. Coming back opens Gus's report with a repair bill (away-alert in
   ui.js). Time is real days between saves; game days don't pass and nothing is ever lost for good.
   State: s.away = {seen, wear:{holeId:0..1}, rate, pending, back, super}. */
(() => {
  'use strict';
  const A=window.FairWorld,DAY=86400000;
  const RULES={
    earnDays:7,          // most club days paid out per absence
    full:14,             // a completely wild course costs this many days of profit to fix
    perHole:350,         // or at least this much a hole
    cap:.5,              // the bill never takes more than this share of club funds
    wild:21,             // days of wear from clean to completely wild
    superCost:1800,superWages:60,
    lane:2.6,enough:.8,  // how far off a hole's line counts when clearing by hand, and how much of it is enough
  };
  // How the course looks at each level of wear.
  const stageOf=w=>w<=.01?0:w<.2?1:w<.45?2:w<.8?3:4;
  const HEAD=['Not a blade out of place','A little shaggy','Weeds have opinions now','Has anyone seen the fairway?','Nature has made an offer'];
  const GUS=[
    ['Slow week. I polished the ball washers twice.','Everything held. The crew would like you to notice.'],
    ['I kept up with most of it. The dandelions kept up with me.','The rough got ideas. Nothing a mower can’t talk it out of.'],
    ['The bunkers have grass, the fairways have weeds, and the geese have a lawyer.','We lost a rake in the fairway. It’s still in there.'],
    ['I did what I could. The geese did more.','There’s a cart out in the tall stuff. We’re calling it a feature.'],
    ['A deer has been sleeping on the first green. She has better attendance than you.','The vines found the clubhouse. I stopped arguing with them around week three.']];
  const LINES={
    1:['Is it me, or is the rough on the fairway?','They’re letting the place breathe, I guess.','Those are some proud dandelions.'],
    2:['There’s a weed in this bunker with its own shade.','Has anyone seen the owner?','I’ve had shorter grass in my gutters.'],
    3:['Is this the fairway?','I lost my ball. On the green.','I heard the owner moved to pickleball.','The goose asked if I had a tee time.'],
    4:['I think that deer is a member now.','I lost my ball. Then I lost my bag.','I heard the owner moved to pickleball.','We should’ve brought a machete. And a guide.']};
  const FIXED=['Oh, look who’s back.','You can see the hole again. Not sure I like it.','Somebody found the mower.'];
  const REVIEW={1:'The course was a little shaggy today.',2:'Weeds in the bunkers and no stripes on the fairways. It needs some care.',
    3:'I spent most of this hole looking for the fairway.',4:'Lovely nature walk. Was there a golf course here?'};

  function create(s,api,lastSeen){
    const book=s.away ||= {wear:{},rate:0,pending:null,back:null,super:false};
    book.wear ||= {};
    let shown=null,busy=false,cells=null,sea=null,cellKey='';   // shown: wear still drawn while the mowers work
    const wearOf=id=>A.clamp((shown?.[id]??book.wear[id])||0,0,1);
    // What's left to clear on a hole: its overgrowth, less the share of it the player has mowed by hand.
    const left=id=>A.clamp(book.wear[id]||0,0,1)*(1-share(id));
    const average=()=>s.holes.length?s.holes.reduce((t,h)=>t+left(h.id),0)/s.holes.length:0;
    const drawnAverage=()=>s.holes.length?s.holes.reduce((t,h)=>t+wearOf(h.id),0)/s.holes.length:0;
    const stage=()=>stageOf(average());
    const round10=v=>Math.round(v/10)*10;

    // Which hole looks after each tile: the nearest one.
    const lineOf=h=>(h.points||[[h.tee.x,h.tee.y],[h.pin.x,h.pin.y]]).map(p=>Array.isArray(p)?p:[p.x,p.y]);
    function owners(){
      const b=A.bounds,key=[b.minX,b.minY,b.width,b.height,...s.holes.map(h=>h.id+':'+lineOf(h).join(';'))].join('|');
      if(cells&&cellKey===key)return cells;
      cellKey=key;lanes={};shares={};cells=new Uint8Array(b.width*b.height);sea=new Uint8Array(cells.length);
      const lines=s.holes.map(lineOf);
      for(let j=0;j<b.height;j++)for(let i=0;i<b.width;i++){
        const x=b.minX+i+.5,y=b.minY+j+.5;let best=0,near=Infinity;
        lines.forEach((pts,n)=>{for(let k=1;k<pts.length;k++){
          const [ax,ay]=pts[k-1],dx=pts[k][0]-ax,dy=pts[k][1]-ay,t=A.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),d=(x-ax-t*dx)**2+(y-ay-t*dy)**2;
          if(d<near){near=d;best=n}
        }});
        cells[j*b.width+i]=best;if(A.oceanAt(x,y))sea[j*b.width+i]=1;
      }
      return cells;
    }
    // Wear per tile for the ground painter, or null when the course is in shape.
    function field(){
      if(drawnAverage()<=0)return null;
      const own=owners(),b=A.bounds,cut=book.cut||{},wear=s.holes.map(h=>wearOf(h.id)),out=new Float32Array(own.length);
      for(let k=0;k<own.length;k++)out[k]=sea[k]?0:wear[own[k]]||0;
      for(const k in cut){const [x,y]=k.split(',').map(Number),i=x-b.minX,j=y-b.minY;if(i>=0&&j>=0&&i<b.width&&j<b.height)out[j*b.width+i]=0}
      return out;
    }
    function wearAt(p){
      const b=A.bounds,i=Math.floor(p.x)-b.minX,j=Math.floor(p.y)-b.minY;
      if(i<0||j<0||i>=b.width||j>=b.height||!worn().length||book.cut?.[A.key(p.x,p.y)])return 0;
      return A.clamp(book.wear[s.holes[owners()[j*b.width+i]]?.id]||0,0,1);
    }
    // The part of the map a hole looks after, for redrawing just that.
    function region(id){
      const b=A.bounds,own=owners(),n=s.holes.findIndex(h=>h.id===id),r={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
      for(let k=0;k<own.length;k++)if(own[k]===n){const x=b.minX+k%b.width,y=b.minY+Math.floor(k/b.width);
        r.minX=Math.min(r.minX,x);r.maxX=Math.max(r.maxX,x+1);r.minY=Math.min(r.minY,y);r.maxY=Math.max(r.maxY,y+1)}
      return r;
    }

    // ---------- Clearing it by hand ----------
    // The Mow tool, and anything else the player does to a tile, takes the growth off it (book.cut).
    // A hole counts as clear once most of the ground along its line is done, and the crew tidies the rest.
    let lanes={},shares={};
    function lane(id){
      const own=owners(),b=A.bounds,n=s.holes.findIndex(h=>h.id===id);if(lanes[id])return lanes[id];
      const line=lineOf(s.holes[n]),list=[];
      for(let k=0;k<own.length;k++)if(own[k]===n){
        const x=b.minX+k%b.width+.5,y=b.minY+Math.floor(k/b.width)+.5;
        const d=Math.min(...line.slice(1).map(([bx,by],i)=>{const [ax,ay]=line[i],u=bx-ax,v=by-ay,t=A.clamp(((x-ax)*u+(y-ay)*v)/(u*u+v*v||1),0,1);return Math.hypot(x-ax-t*u,y-ay-t*v)}));
        if(d<=RULES.lane&&!sea[k]&&!A.houseArea(x,y))list.push(A.key(x,y));
      }
      return lanes[id]=list;
    }
    function share(id){
      if(!book.cut||!s.holes.some(h=>h.id===id))return 0;
      owners();if(shares[id]===undefined){const l=lane(id);shares[id]=l.length?l.filter(k=>book.cut[k]).length/l.length:0}
      return shares[id];
    }
    const holeAt=(x,y)=>{const b=A.bounds;return s.holes[owners()[(Math.floor(y)-b.minY)*b.width+Math.floor(x)-b.minX]]?.id};
    // Returns the hole it finished, if it did.
    function mow(x,y){
      const id=holeAt(x,y);if(id===undefined||!(wearAt({x,y})>0))return null;
      (book.cut ||= {})[A.key(x,y)]=1;shares={};
      if(share(id)<RULES.enough)return null;
      delete book.wear[id];if(!worn().length){book.wear={};book.cut={};book.back=s.day}
      api.touch(region(id));return id;
    }

    // ---------- How well the club is run ----------
    // A usual day's profit: the last few closed days, without building, repairs or awards.
    function dailyProfit(){
      const days=(s.finished||[]).slice(0,5).filter(d=>Number.isFinite(d.operatingIncome));
      if(!days.length)return 0;
      return Math.max(0,Math.round(days.reduce((t,d)=>t+d.operatingIncome-d.operatingCost,0)/days.length));
    }
    // Days the crew keeps the course in shape alone: 1.5 at a neglected club, about a week at a very good one.
    function holdDays(){
      const run=A.clamp((api.rating()-3)/1.4,0,1)*2.5+(dailyProfit()>0?.5:0),p=s.disasters?.protection||{};
      return 1.5+run+(book.super?3:0)+(p.drainage!==undefined?.4:0)+(p.fence!==undefined?.4:0)+(p.patrol!==undefined?.4:0);
    }
    const wearRate=()=>(book.super?.6:1)/RULES.wild;

    // ---------- Coming back ----------
    function arrive(days){
      days=Math.min(365,Math.floor(days));
      if(!(days>=1)||s.terrainPending||!s.name||s.namePending)return null;
      const profit=dailyProfit(),paid=Math.min(days,RULES.earnDays),earned=round10(profit*paid),hold=holdDays();
      if(earned)api.earn(earned,'other');
      const added=A.clamp((days-hold)*wearRate(),0,1);
      if(added>0){book.cut={};shares={}}
      if(added>0)for(const h of s.holes){
        // Some holes always get it worse.
        const lean=.75+.45*A.hash(h.id,s.mapSeed%997,431);
        book.wear[h.id]=Math.round(A.clamp((book.wear[h.id]||0)+added*lean,0,1)*1000)/1000;
      }
      const w=average();
      const full=Math.max(RULES.full*profit,RULES.perHole*s.holes.length),raw=full*w;
      const most=Math.max(0,s.cash*RULES.cap),scale=raw>most?most/raw:1;
      book.rate=full*scale/Math.max(1,s.holes.length);
      book.back=null;
      if(days===1){
        if(earned)api.message('Gus','You were gone a day. The club made '+api.money(earned)+' without you. I’m choosing not to read into that.','operations');
        if(added<=0){api.save();return {days,earned,quiet:true}}
      }
      book.pending={days,paid,earned,stage:stageOf(w),hold:Math.floor(hold),capped:scale<1,line:Math.floor(Math.random()*2)};
      // At most one bit of trouble waits on the desk.
      const d=s.disasters;
      if(days>=5&&s.day>=8&&d&&!d.active&&!s.controversy?.pending&&Math.random()<Math.min(.6,.3+days*.015)){d.due=Math.min(d.due,s.day);d.minute=480}
      api.touch(true);api.save();return book.pending;
    }
    function check(){
      const seen=Number.isFinite(book.seen)?book.seen:null;if(seen===null)return null;
      return arrive((Date.now()-seen)/DAY);
    }

    // ---------- Fixing it ----------
    const costOf=id=>{const w=left(id);return w>.01?Math.max(0,round10((book.rate||0)*w)):0};
    const worn=()=>s.holes.filter(h=>(book.wear[h.id]||0)>.01);
    const total=()=>worn().reduce((t,h)=>t+costOf(h.id),0);
    // The money and the save are settled at once; the drawing catches up as the mowers pass (sweep, in ui.js).
    function fix(ids){
      const list=(ids||worn().map(h=>h.id)).filter(id=>(book.wear[id]||0)>.01),cost=list.reduce((t,id)=>t+costOf(id),0);
      if(!list.length)return {error:'That’s already in shape.'};
      if(cost>s.cash)return {error:'The club needs '+api.money(cost)+' for this.'};
      if(cost)api.spend(cost,'repair');
      shown={...(shown||{})};for(const id of list){shown[id]=wearOf(id);delete book.wear[id]}
      if(!worn().length){book.back=s.day;book.wear={}}
      api.touch();api.save();return {ok:true,ids:list,cost};
    }
    function mowed(id){if(shown){delete shown[id];if(!Object.keys(shown).length)shown=null}}
    function close(){book.pending=null;api.touch();api.save()}
    // The crew catches up a little every game day, for free.
    const pace=()=>book.super?.14:.07;
    function closeDay(){
      if(!worn().length)return;
      for(const h of worn()){const w=book.wear[h.id]-pace();if(w>.01)book.wear[h.id]=Math.round(w*1000)/1000;else delete book.wear[h.id]}
      if(!worn().length){book.wear={};book.cut={};book.back=s.day+1;api.message('Gus','The course is back in shape. The crew did it without spending a dime, and they’d like that noted.','operations')}
      api.touch(true);
    }
    const daysLeft=()=>Math.ceil(Math.max(0,...worn().map(h=>book.wear[h.id]))/pace());
    function hireSuper(){
      if(book.super){book.super=false;api.touch();api.save();return ''}
      if(!api.unlocked())return 'Open nine holes before hiring a superintendent.';
      if(s.cash<RULES.superCost)return 'The club needs '+api.money(RULES.superCost)+' to hire a superintendent.';
      api.spend(RULES.superCost);book.super=true;api.touch();api.save();return '';
    }

    // ---------- What golfers say (jokes in chatter.js) and write ----------
    function gossip(t,day){
      if(average()>.03){const list=LINES[stage()]||LINES[1];return list[Math.floor(A.hash(day,t>>4,617)*list.length)%list.length]}
      if(book.back!=null&&day-book.back<=1)return FIXED[Math.floor(A.hash(day,t>>4,619)*FIXED.length)%FIXED.length];
      return null;
    }
    const review=id=>{const w=left(id);return w>.1?{wear:w,text:REVIEW[Math.max(1,stageOf(w))]}:null};

    function view(){
      const p=book.pending;if(!p)return null;
      const w=average(),cost=total(),greens=round10(cost*.45),fair=round10(cost*.35);
      return {...p,wear:w,headline:HEAD[p.stage],gus:GUS[p.stage][p.line||0],cost,items:cost?[['Greens',greens],['Fairways and rough',fair],['Bunkers and ponds',cost-greens-fair]]:[],
        cash:s.cash,free:daysLeft(),profit:dailyProfit()};
    }
    return {book,RULES,check,arrive,view,fix,mowed,close,closeDay,hireSuper,gossip,review,field,region,wearAt,wearOf,left,share,holeAt,mow,average,drawnAverage,stage,stageOf,costOf,total,worn,daysLeft,holdDays,dailyProfit,
      lineOf,get pending(){return !!book.pending},get busy(){return busy},set busy(v){busy=v},lastSeen,
      wages:()=>book.super?RULES.superWages:0};
  }

  // ---------- Gus's report ----------
  function html(G,v){
    const m=G.money,short=v.cost>v.cash,many=n=>n+' day'+(n===1?'':'s');
    const earned=v.earned?'The club kept earning for '+many(v.paid)+(v.days>v.paid?', then ran out of steam.':'.'):v.profit?'':'The club wasn’t making a daily profit when you left, so there’s nothing to collect.';
    return '<div class="da-banner aw-banner"><span class="da-flash aw-flash">While you were gone</span> '+many(v.days)+'</div>'+
      '<canvas class="da-scene" role="img" aria-label="Your course as it looks now"></canvas><div class="da-body">'+
      '<h2 id="aw-heading">'+v.headline+'</h2>'+
      '<div class="aw-gus"><canvas width="48" height="48" aria-hidden="true"></canvas><p>“You were gone '+many(v.days)+'. '+v.gus+'”</p></div>'+
      '<dl class="aw-ledger"><div class="in"><dt>Club earnings</dt><dd>'+(v.earned?'+':'')+m(v.earned)+'</dd></div>'+
        v.items.map(([k,c])=>'<div><dt>'+k+'</dt><dd>−'+m(c)+'</dd></div>').join('')+
        (v.cost?'<div class="sum"><dt>If you fix it all</dt><dd>'+(v.earned-v.cost>=0?'+':'')+m(v.earned-v.cost)+'</dd></div>':'')+'</dl>'+
      (earned?'<p class="aw-note">'+earned+(v.capped?' Gus kept the bill to half of what’s in the bank.':'')+'</p>':v.capped?'<p class="aw-note">Gus kept the bill to half of what’s in the bank.</p>':'')+
      (v.cost||v.stage?'<h3 class="da-ask">What should the crew do?</h3><div class="da-choices">'+
        '<button class="da-choice aw-all" data-away="all"'+(short?' disabled':'')+'><b>Fix everything</b><span class="da-price">'+m(v.cost)+'</span><small>The whole course, mowed and raked right now.</small></button>'+
        '<button class="da-choice" data-away="holes"><b>Go hole by hole</b><span class="da-price">From '+m(Math.min(...G.away.worn().map(h=>G.away.costOf(h.id))))+'</span><small>Pick which holes to fix first. The crew works on the rest.</small></button>'+
        '<button class="da-choice" data-away="wait"><b>Let the crew catch up</b><span class="da-price">$0</span><small>About '+v.free+' game day'+(v.free===1?'':'s')+'. Balls roll less and reviews slip until then.</small></button></div>'
        :'<div class="ms-actions"><button class="primary" data-away="done">Back to work</button></div>')+
      '<p class="da-note">'+(G.away.worn().length?'The game is paused until you decide. ':'')+'Your holes, buildings and members are all still here.</p><p class="da-error" role="alert" hidden></p></div>';
  }
  function holesHtml(G){
    const a=G.away,m=G.money,list=a.worn(),word=['','Shaggy','Weedy','Overgrown','Wild'];
    if(!list.length)return '<p>Every hole is in shape.</p>';
    return '<p>Club funds <b>'+m(G.s.cash)+'</b>. The crew fixes a little of everything each game day, so prices drop as they go. About '+a.daysLeft()+' game days left if you wait. You can also clear it yourself with Mow in the grounds kit, for $'+A.tools.mow.cost+' a tile.</p>'+
      '<p><button class="primary" data-away-fix="all"'+(a.total()>G.s.cash?' disabled':'')+'>Fix all · '+m(a.total())+'</button></p>'+
      '<div class="aw-holes">'+list.map(h=>{const c=a.costOf(h.id),w=a.left(h.id),cut=Math.round(a.share(h.id)/RULES.enough*100);
        return '<div class="aw-hole"><b>Hole '+h.id+'</b><span>'+(cut>0?Math.min(99,cut)+'% cleared':word[a.stageOf(w)])+'</span><button class="secondary" data-away-fix="'+h.id+'"'+(c>G.s.cash?' disabled':'')+' aria-label="Fix hole '+h.id+' for '+m(c)+'">Fix · '+m(c)+'</button></div>'}).join('')+'</div>';
  }
  // The wildlife and leftovers on a neglected course, drawn by view.js: [{x,y,paint(c,p,t)}].
  const box=(c,p,f)=>(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(p.x)+(f<0?-dx-w:dx),Math.round(p.y)+dy,w,h)};
  function goose(flip,seed){return (c,p,t)=>{const peck=Math.sin(t/700+seed)>.55,b=box(c,p,flip);
    b(-4,0,9,1,'#4f6a4888');b(-4,-4,8,4,'#f6f5dd');b(-5,-4,1,2,'#d9d8bd');b(-3,-3,5,1,'#dcdabf');
    if(peck){b(3,-3,3,2,'#f6f5dd');b(5,-2,2,2,'#343335');b(7,-1,2,1,'#d39b57')}else{b(2,-8,2,5,'#f6f5dd');b(2,-9,3,2,'#343335');b(5,-8,2,1,'#d39b57')}
    b(-1,0,1,1,'#544843')}}
  function sleepingDeer(c,p,t){const br=Math.sin(t/900)>0?0:1,b=box(c,p,1);
    b(-9,0,19,2,'#4f6a4888');b(-8,-6+br,14,6-br,'#a9744a');b(-6,-7+br,10,1,'#b98558');b(-9,-5,2,3,'#f4ead2');b(-6,-1,12,2,'#8c5c39');b(-4,-5+br,1,1,'#e8d2ad');b(-1,-4+br,1,1,'#e8d2ad');b(2,-5+br,1,1,'#e8d2ad');
    b(5,-8,3,5,'#a9744a');b(6,-10,6,4,'#b98558');b(11,-8,2,2,'#5b3c28');b(9,-9,2,1,'#5b3c28');b(5,-12,2,3,'#8c5c39');
    const z=t/1400%1;c.globalAlpha=1-z;b(13,-14-Math.round(z*7),3,1,'#ffffff');b(14,-13-Math.round(z*7),1,1,'#ffffff');b(13,-12-Math.round(z*7),3,1,'#ffffff');c.globalAlpha=1}
  function scene(G){
    const a=G.away,s=G.s,st=a.stageOf(a.drawnAverage());if(st<2)return [];
    const out=[],holes=s.holes.filter(h=>a.wearOf(h.id)>.2).sort((x,y)=>a.wearOf(y.id)-a.wearOf(x.id));if(!holes.length)return out;
    const first=holes.find(h=>h.id===s.holes[0].id)||holes[0],flock=st>=4&&holes.length>1?holes.find(h=>h!==first):holes[0];
    if(flock)for(const [n,dx,dy,f] of [[0,.7,.2,1],[1,-.6,.5,-1],[2,.1,-.8,1],[3,-.9,-.3,1]].slice(0,st>2?4:2))out.push({x:flock.pin.x+dx,y:flock.pin.y+dy,paint:goose(f,n*2)});
    if(st>=4)out.push({x:first.pin.x-.45,y:first.pin.y+.75,paint:sleepingDeer});
    if(st>=3){
      const h=holes[Math.min(1,holes.length-1)],l=a.lineOf(h),k=l[Math.floor((l.length-1)/2)],q=l[Math.floor((l.length-1)/2)+1]||k;
      out.push({x:(k[0]+q[0])/2+1.1,y:(k[1]+q[1])/2-.4,cart:true});
    }
    return out;
  }
  window.FairAway=Object.freeze({create,html,holesHtml,scene,stageOf,RULES});
})();
