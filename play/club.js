(window.FairBuild||={})['club.js']='sig195';
/* Clubhouse receipts are posted to the same cash account as admissions and upkeep.
   Tournament scores come back from the regular golfer simulation, one hole at a time. */
(() => {
  'use strict';
  const A=window.FairWorld;
  const PUTTING_SURFACES=['green','fringe'];
  const outlets={
    rental:{name:'Cart rentals',icon:'bevcart',setup:2400,wages:45,supply:4,prices:[12,18,26],unit:'Cart rental',costName:'charging and wear',capacity:6,description:'Rent a fleet of six carts at check-in. Golfers are more likely to rent on longer courses with connected paths. Each cart stays with its golfer for the round.'},
    lessons:{name:'Resident pro',icon:'teeoff',setup:1500,wages:55,supply:6,prices:[22,32,46],unit:'Lesson',costName:'practice supplies',capacity:4,description:'Offer up to four lessons per day to arriving golfers. Coaching tightens their shot dispersion for the round. Requires a driving range.'},
    drone:{name:'Drone delivery',icon:'drone',setup:1800,wages:18,supply:4,prices:[10,14,18],unit:'Delivered meal',costName:'ingredients',description:'Hungry golfers order from the clubhouse grill. A drone flies their lunch anywhere on the property and returns home. Requires nine holes and an open grill. One delivery at a time. Meals are charged on delivery.'},
    cart:{name:'Beverage cart',icon:'bevcart',setup:450,wages:24,supply:2,prices:[5,7,9],unit:'Snack and drink',costName:'supplies',description:'Hire Maya to drive snacks and cold drinks out to hungry groups. She patrols the tees between orders.'},
    shop:{name:'Pro shop',icon:'golfbag',setup:650,wages:10,supply:7,prices:[12,18,26],unit:'Golf gear',costName:'stock',description:'Sell balls and gloves at check-in. Golfers who lose a ball may stop by after their round.'},
    caddie:{name:'Caddies',icon:'guests',setup:1800,wages:90,supply:0,prices:[100],unit:'Caddie',priceLabel:'Caddie fee per round',costName:'kit',capacity:8,links:true,description:'Links golf is played on foot. Hire a crew of eight caddies in white jumpsuits to carry bags, read the wind and walk every hole with their golfer. Each round with a caddie adds $100 to the club.'},
    atm:{name:'Clubhouse ATM',icon:'funds',setup:900,wages:8,supply:1,prices:[2,3,5],unit:'Withdrawal',priceLabel:'ATM fee',costName:'network fee',description:'Install an ATM by the clubhouse. Golfers who withdraw cash pay your ATM fee, and they\u2019re more likely to spend at the pro shop, beverage cart, grill and other club businesses that day. Higher fees mean fewer withdrawals.'},
    grill:{name:'Clubhouse grill',icon:'grill',setup:850,wages:12,supply:5,prices:[10,16,23],unit:'Meal',costName:'ingredients',description:'Serve a hot meal after the last putt. Longer rounds and hungry golfers bring more diners.'}
  };
  const entrants=['Robin Lane','Ari Kim','Drew Brooks','Piper Cole','Jo Avery','Mika Tan','Casey Banks','Nico Vale','Sage Diaz','Toby Reed','Mara West','Dev Tran','Inez Ochoa','Finn Gray','Tess Long','Remy Dale','Wes Park','Jules Young','Rory Nash','Lena Moss'];
  const receiptNames={assessments:'Member assessments',rental:'Cart rentals',caddie:'Caddie fees',atm:'ATM fees',lessons:'Lessons',sponsors:'Tee sponsorships',drone:'Drone deliveries',amenities:'Course amenities',casino:'Casino',green:'Green fees',dues:'Member dues',snacks:'Snack huts',cart:'Beverage cart',shop:'Pro shop',grill:'Clubhouse grill',events:'Tournament entries',other:'Other income'};
  function ledger(){return Object.fromEntries(Object.keys(receiptNames).map(key=>[key,0]))}
  function outletState(cfg){return {owned:false,trading:false,price:cfg.prices[1]??cfg.prices[0],units:0,sales:0,wagesPaid:0,staffDay:0,todayUnits:0}}
  function create(s,api,openingFees){
    const formats={
      school:{name:'High school fundraiser',holes:9,capacity:12,prices:[],hosting:0,purse:0},
      charity:{name:'Charity scramble',holes:9,capacity:12,prices:[],hosting:0,purse:0},
      invitational:{name:'Club invitational',holes:9,capacity:8,prices:[30,45,65],hosting:80,purse:100},
      open:{get name(){return s.name+' open'},holes:9,capacity:12,prices:[65,90,130],hosting:220,purse:360},
      championship:{name:'Club championship',holes:18,capacity:16,prices:[100,150,215],hosting:560,purse:800},
      televised:{name:'Televised open',holes:18,capacity:16,prices:[150,225,300],hosting:2500,purse:5000,tv:true}
    };
    if(!s.business){
      const today=ledger();today.green=openingFees;today.other=s.income-openingFees;
      s.business={outlets:{shop:outletState(outlets.shop),grill:outletState(outlets.grill)},today,active:null,history:[],sequence:0,lastHostDay:0};
    }
    const book=s.business;
    for(const key of Object.keys(receiptNames))book.today[key]??=0;
    for(const [key,outlet] of Object.entries(outlets))book.outlets[key]??=outletState(outlet);
    const sponsors=book.sponsors ||= {};
    const drone=book.drone ||= {x:A.HOUSE.x,y:A.HOUSE.y+1,prevX:A.HOUSE.x,prevY:A.HOUSE.y+1,height:0,job:null};
    const cart=book.cart ||= {x:7.1,y:8.2,heading:0,distance:0,stop:0,nextTee:0};
    let routeRevision=-1;
    const unlocked=()=>s.holes.length>=9;
    const lockMessage='Open nine holes to unlock club business.';
    // Before nine holes a club can already open the pro shop or the grill: one of them at five holes, the
    // other at seven. Everything else waits for nine. book.firstBusiness is the one picked first.
    const EARLY=['shop','grill'],FIRST=5,SECOND=7,SPONSOR=6;
    const outletOpen=id=>unlocked()||(EARLY.includes(id)&&s.holes.length>=FIRST&&(s.holes.length>=SECOND||!book.firstBusiness||book.firstBusiness===id));
    const outletLock=id=>!EARLY.includes(id)?'Opens at nine holes':s.holes.length>=FIRST?'Opens at seven holes':'Opens at five holes';
    // One tee sign at a time from six holes, for about a third of the nine-hole fee.
    const sponsorsOpen=()=>unlocked()||s.holes.length>=SPONSOR;
    const sponsorFree=()=>unlocked()||!s.holes.some(h=>sponsorAt(h.id));
    function persist(){api.touch();api.save()}
    function receipt(amount,source){book.today[source]+=amount}
    function outletBlock(id){
      if(id==='drone'&&!book.outlets.grill.owned)return 'Open the clubhouse grill first.';
      if(id==='lessons'&&!Object.values(s.props).some(p=>p?.kind==='drivingRange'))return 'Build the driving range first.';
      return '';
    }
    const activeRentals=()=>s.guests.filter(g=>g.rentedCart).length;
    const activeCaddies=()=>s.guests.filter(g=>g.caddie&&!g.star).length;
    // The Irish Links is walked: no cart rentals there, caddies instead.
    const links=()=>s.terrain==='links';
    // On the walked links Maya carries a cooler on foot instead of driving the beverage cart.
    const RUNNER={name:'Refreshment runner',description:'Hire Maya to walk snacks and cold drinks out to hungry groups in a shoulder cooler. The links is walked, so she goes on foot and waits by the tees between orders.'};
    const receiptLabel=k=>k==='cart'&&links()?RUNNER.name:receiptNames[k];
    const outletName=id=>id==='cart'&&links()?RUNNER.name:outlets[id].name;
    const outletDescription=id=>id==='cart'&&links()?RUNNER.description:outlets[id].description;
    const sponsorNames=['Pin High Printworks','Turn Coffee','Clover Creek Cycles','Sunday Golf Supply'];
    function sponsorAt(id){
      const deal=sponsors[id];
      return deal&&s.day<deal.until?deal:null;
    }
    function sponsorOffer(hole){
      const traffic=api.holeTraffic(hole.id),full=400+Math.min(400,traffic*25)+Math.round(hole.yards/25)*10;
      return {name:sponsorNames[(hole.id+s.day)%sponsorNames.length],
        fee:unlocked()?full:Math.round(full/30)*10,until:s.day+7};
    }
    function signSponsor(id){
      if(!sponsorsOpen())return {error:'Tee sponsors come calling at six holes.'};
      if(!sponsorFree())return {error:'One sponsor at a time until you open nine holes.'};
      const hole=s.holes.find(h=>h.id===id);
      if(!hole||sponsorAt(id))return {error:'That tee is unavailable for sponsorship.'};
      const deal=sponsorOffer(hole);
      sponsors[id]=deal;
      api.earn(deal.fee,'sponsors');
      api.note('Clubhouse',deal.name+' sponsored hole '+id+' for seven days.');
      persist();return {ok:true};
    }
    function openOutlet(id){
      if(!outletOpen(id))return {error:outletLock(id)+'.'};
      const cfg=outlets[id],o=book.outlets[id];
      if(id==='rental'&&links())return {error:'The links is walked. Hire caddies instead.'};
      if(cfg.links&&!links())return {error:'Caddies are only offered on the Irish Links.'};
      const blocked=outletBlock(id);if(blocked)return {error:blocked};
      if(!Object.hasOwn(outlets,id)||o.owned)return {error:'This facility is already open or unavailable.'};
      if(s.cash<cfg.setup)return {error:'Opening the '+outletName(id).toLowerCase()+' costs '+api.money(cfg.setup)+'.'};
      if(!unlocked()&&!book.firstBusiness)book.firstBusiness=id;
      api.spend(cfg.setup);o.owned=true;o.trading=true;o.staffDay=s.day;
      api.note('Clubhouse',outletName(id)+' opened for business.');persist();try{window.FairTrack?.did('facility_built',id)}catch{}return {ok:true};
    }
    function setPrice(id,price){
      const o=book.outlets[id];if(!outletOpen(id)||!o?.owned||!outlets[id].prices.includes(price))return false;
      o.price=price;persist();return true;
    }
    function setTrading(id,trading){
      const o=book.outlets[id];if(!outletOpen(id)||!o?.owned||o.trading===trading||(trading&&outletBlock(id)))return false;
      o.trading=trading;if(trading)o.staffDay=s.day;persist();return true;
    }
    function wages(){
      let sum=0;
      for(const [id,o] of Object.entries(book.outlets))if(o.staffDay===s.day)sum+=outlets[id].wages;
      return sum;
    }
    function closeDay(){
      for(const [id,o] of Object.entries(book.outlets))if(o.staffDay===s.day)o.wagesPaid+=outlets[id].wages;
    }
    function startDay(){
      book.today=ledger();
      for(const g of s.guests)g.droneOrder=false;
      Object.assign(drone,{prevHeight:0,job:null,x:A.HOUSE.x,y:A.HOUSE.y+1,prevX:A.HOUSE.x,prevY:A.HOUSE.y+1,height:0});
      for(const o of Object.values(book.outlets)){o.todayUnits=0;if(o.trading)o.staffDay=s.day}
    }
    function trySale(id,g,chance,seed){
      const o=book.outlets[id],cfg=outlets[id];if(!outletOpen(id)||!o.trading||outletBlock(id))return false;
      const priceEffect=(o.price/(cfg.prices[1]??cfg.prices[0])-1)*(id==='shop'?.70:.82);
      // Golfers who took cash from the ATM today spend a little more freely.
      const cashBoost=id!=='atm'&&g.atmDay===s.day?.10:0;
      const probability=A.clamp(chance+cashBoost+(api.rating()-3.7)*.09-priceEffect,.03,.97);
      if(A.hash(g.id,g.visitDay??s.day,seed)>=probability)return false;
      api.earn(o.price,id);api.spend(cfg.supply);
      o.sales+=o.price;o.units++;o.todayUnits++;return true;
    }
    function checkIn(g){
      g.visitDay=s.day;
      if(trySale('atm',g,[.24,.30,.20][api.profileIndex(g)],211))g.atmDay=s.day;
      const interest=[.43,.38,.61][api.profileIndex(g)];
      if(trySale('shop',g,interest+(g.eventId ? .10 : 0),47))g.shopBought=true;
      // Breakfast before the round, while the course is too short to bring many golfers back for lunch.
      if(!unlocked())trySale('grill',g,.44,61);
      if(links()){
        if(book.outlets.caddie.trading&&activeCaddies()<outlets.caddie.capacity&&trySale('caddie',g,[.42,.30,.58][api.profileIndex(g)]+(g.eventId?.12:0),223))g.caddie=true;
      }else if(book.outlets.rental.trading&&activeRentals()<outlets.rental.capacity){
        const plans=api.coursePlans(),pathShare=plans.reduce((total,plan)=>total+Math.max(plan.share,plan.sidePath),0)/plans.length;
        const demand=.16+pathShare*.55+(s.holes.length-9)*.025;
        if(trySale('rental',g,demand,181))g.rentedCart=true;
      }
      if(book.outlets.lessons.todayUnits<outlets.lessons.capacity-(api.lessonHold?.()||0)){
        if(trySale('lessons',g,[.62,.38,.17][api.profileIndex(g)],191))g.hadLesson=true;
      }
    }
    function afterRound(g){
      if(!g.shopBought&&g.hazards>0&&trySale('shop',g,.40+Math.min(3,g.hazards)*.12,49))g.shopBought=true;
      const appetite=Math.min(1.6,(g.sinceSnack||0)/api.profile(g).hunger);
      const hunger=.19+.29*appetite+Math.min(.20,g.legs*.035)+(api.profileIndex(g)===1?.10:0);
      trySale('grill',g,hunger,59);
    }
    // A meal between nines, when the 9th comes back to the clubhouse. Returns true if they bought one.
    function atTurn(g){return unlocked()&&trySale('grill',g,[.42,.52,.36][api.profileIndex(g)],67)}
    function driveCart(){
      if(!unlocked()||!book.outlets.cart.trading)return;
      const motion=window.FairMotion;
      cart.prevX=cart.x;cart.prevY=cart.y;
      if(cart.stop>0){cart.stop--;return}
      const customers=s.guests.filter(g=>g.sinceSnack>=api.profile(g).hunger*.73 &&
        (g.cartRetry||0)<=s.day*1440+s.minutes);
      const distanceTo=g=>Math.hypot(g.x-cart.x,g.y-cart.y);
      customers.sort((a,b)=>distanceTo(a)-distanceTo(b));
      const customer=customers.find(g=>g.id===cart.target)||customers[0];
      const disaster=window.FairGame?.disasters;
      const next=cart.nextTee%s.holes.length;
      const open=disaster?.openIndex(next)??next;
      const tee=s.holes[open]?.tee||s.holes[disaster?.openIndex(0)??0]?.tee;
      const target=customer?motion.guestAt(customer,s,1,0):tee;
      if(!target)return;
      const targetId=customer?.id??null;
      const reach=customer&&PUTTING_SURFACES.includes(A.material(s,target.x,target.y))?3.6:2.2;
      if(customer&&A.distance(cart,target)<=reach&&customer.phase!=='shot'){
        customer.cartRetry=s.day*1440+s.minutes+18;
        if(trySale('cart',customer,.92,91+s.minutes))api.serveSnack(customer);
        cart.stop=2;cart.path=null;return;
      }
      if(!customer&&A.distance(cart,target)<1){
        cart.nextTee=(cart.nextTee+1)%s.holes.length;cart.path=null;cart.stop=2;return;
      }
      if(!cart.path||cart.target!==targetId||routeRevision!==window.FairGame.revision||A.distance(cart.destination,target)>2){
        cart.destination={x:target.x,y:target.y};cart.target=targetId;
        cart.path=motion.routeBetween({x:cart.x,y:cart.y},cart.destination,true,cart.heading);
        cart.distance=0;routeRevision=window.FairGame.revision;
        if(cart.path.shuttle||cart.path.forded){cart.path=null;if(customer)customer.cartRetry=s.day*1440+s.minutes+20;cart.stop=3;return}
      }
      // The beverage cart stops at the edge of a green rather than driving onto it.
      const stopAt=cart.path.firstOff!=null?Math.max(0,Math.min(cart.path.length,cart.path.firstOff-.25)):cart.path.length;
      cart.stopAt=stopAt;
      if(cart.distance>=stopAt){cart.path=null;cart.stop=2;return}
      cart.distance=Math.min(stopAt,cart.distance+(links()?.55:.96));
      const at=motion.onPath(cart.path,cart.distance);
      cart.x=at.x;cart.y=at.y;cart.heading=at.heading;
      if(cart.distance>=stopAt)cart.path=null;
    }
    function flyDrone(){
      if(!unlocked())return;
      drone.prevX=drone.x;drone.prevY=drone.y;drone.prevHeight=drone.height;
      const service=book.outlets.drone,now=s.day*1440+s.minutes;
      if(!drone.job&&service.trading&&book.outlets.grill.trading){
        const hungry=s.guests.filter(g=>g.sinceSnack>=api.profile(g).hunger&&(g.droneRetry||0)<=now)
          .sort((a,b)=>b.sinceSnack/api.profile(b).hunger-a.sinceSnack/api.profile(a).hunger);
        for(const g of hungry){
          g.droneRetry=now+60;
          const chance=A.clamp(.85-(service.price/14-1)*.7,.15,.95);
          if(A.hash(g.id,now,173)>=chance)continue;
          drone.job={guest:g.id,stage:'outbound',price:service.price};
          g.droneOrder=true;break;
        }
      }
      const job=drone.job;if(!job){drone.height=0;return}
      const customer=s.guests.find(g=>g.id===job.guest);
      if(job.stage==='outbound'&&(!customer||customer.sinceSnack<api.profile(customer).hunger*.4)){
        if(customer)customer.droneOrder=false;
        job.stage='return';
      }
      const home={x:A.HOUSE.x,y:A.HOUSE.y+1};
      const target=job.stage==='outbound'?window.FairMotion.guestAt(customer,s,1,0):home;
      const dx=target.x-drone.x,dy=target.y-drone.y,distance=Math.hypot(dx,dy),step=Math.min(1.8,distance);
      if(distance>.01){drone.x+=dx/distance*step;drone.y+=dy/distance*step}
      drone.height=Math.min(19,Math.max(job.stage==='outbound'?3:0,(distance-step)*3));
      if(distance>1.8)return;
      if(job.stage==='return'){drone.job=null;drone.height=0;return}
      if(customer.phase==='shot')return;
      api.earn(job.price,'drone');api.spend(outlets.drone.supply);
      service.sales+=job.price;service.units++;service.todayUnits++;
      api.serveSnack(customer,'drone');api.fed?.(customer);customer.droneOrder=false;customer.droneDeliveredUntil=now+8;
      job.stage='return';
    }
    function netToDate(id){
      const o=book.outlets[id],cfg=outlets[id];
      return o.sales-o.units*cfg.supply-o.wagesPaid-(o.owned?cfg.setup:0);
    }
    function quote(kind,fee){
      if(!Object.hasOwn(formats,kind))return null;
      const f=formats[kind];if(!f.prices.includes(fee))return null;
      const cost=f.hosting+f.purse;
      const demand=A.clamp(.68+(api.rating()-3)*.15+Math.min(.07,Math.max(0,s.holes.length-f.holes)*.008)-.9*(fee/f.prices[1]-1),.08,.98);
      const center=f.capacity*demand,low=Math.max(1,Math.floor(center-.6)),high=Math.min(f.capacity,Math.ceil(center+.7));
      let reason='';
      const tv=book.tv;
      if(book.active)reason='A tournament is already in play.';
      else if(tv&&f.tv)reason='It’s booked. Channel 19 goes on air on day '+tv.day+'.';
      else if(tv&&tv.day-s.day<=1)reason='Channel 19 is setting up for the televised open. Host another event after it.';
      else if(api.starOut?.())reason=api.starOut()+' is out on the course. The event can tee off once they’ve flown home.';
      else if(api.hasClosures?.())reason='Reopen the damaged hole before hosting a tournament.';
      else if(s.requests?.booking?.id==='school'||s.requests?.active==='school')reason='The course is reserved for the school fundraiser.';
      else if(s.requests?.booking?.id==='charity')reason='The charity scramble tees off tomorrow. Host another event after it.';
      else if(s.holes.length<f.holes)reason='Open '+f.holes+' holes to host this event.';
      else if(f.tv&&api.tvReason())reason=api.tvReason();
      else if(book.lastHostDay===s.day)reason='The next event can tee off on day '+(s.day+1)+'.';
      else if(s.cash<cost)reason='The club needs '+api.money(cost)+' to cover hosting and the purse.';
      return {kind,fee,cost,low,high,breakEven:f.tv?0:Math.ceil(cost/fee),tv:f.tv?api.tvFee():0,lowNet:low*fee-cost+(f.tv?api.tvFee():0),highNet:high*fee-cost+(f.tv?api.tvFee():0),reason};
    }
    function host(kind,fee){
      const q=quote(kind,fee);if(!q||q.reason)return {error:q?.reason||'Choose an available format and entry fee.'};
      const count=q.low+Math.floor(A.hash(s.day,book.sequence+1,183)*(q.high-q.low+1));
      // Television needs a couple of days (tvday.js). The costs are paid now and the field pays when it tees off.
      if(formats[kind].tv){api.spend(q.cost);const tv=api.bookTv(fee,count);persist();return {ok:true,tv}}
      return startEvent(kind,fee,count,q.cost);
    }
    function televised(fee,count){return startEvent('televised',fee,count,0)}
    function schoolTournament(route){return startEvent('school',0,12,0,route)}
    function charityScramble(route){return startEvent('charity',0,12,0,route)}
    // route lists the holes (from 0) a shortened event plays, when one of its own is closed.
    function startEvent(kind,fee,count,cost,route){
      if(!unlocked())return {error:lockMessage};
      if(!route&&api.hasClosures?.())return {error:'Reopen the damaged hole before hosting a tournament.'};
      const f=formats[kind],id=++book.sequence;
      const plays=route||Array.from({length:f.holes},(_,i)=>i),event={id,kind,day:s.day,holes:plays.length,...(plays.length<f.holes?{route:plays}:{}),fee,hosting:f.hosting,purse:f.purse,entries:count*fee,field:[],scoresPosted:0,finished:0};
      book.active=event;book.lastHostDay=s.day;api.spend(cost);api.earn(event.entries,'events');
      const offset=Math.floor(A.hash(id,s.day,137)*entrants.length);
      // In the charity scramble the field plays as four teams (seat % 4); Rick plays for the sponsor's team.
      const featureSeat=kind==='charity'?4:Math.floor(A.hash(id,s.day,621)*count);
      const regular=kind==='school'?null:kind==='charity'?'rick':kind==='invitational'||A.hash(id,s.day,622)<.72?'rick':A.hash(id,s.day,623)<.15?'steve':'nigel';
      for(let i=0;i<count;i++){
        // Spread the field around the course at the start. All play the same holes.
        const start=plays[Math.floor(i*plays.length/count)],tee=s.holes[start].tee;
        const g=api.guest(s.nextGuest++,start,tee.x,tee.y,null);
        g.name=entrants[(offset+i)%entrants.length];g.eventId=id;if(f.tv)g.tour=true;g.wait=1+i%4;
        if(i===featureSeat&&regular)api.regulars.assign(s,g,regular,{event:true});
        event.field.push({guest:g.id,name:g.name,...(g.regular?{regular:g.regular}:{}),v:g.variant,start:start+1,strokes:0,par:0,cards:[]});
        checkIn(g);s.guests.push(g);s.visits++;s.totalVisits++;
      }
      api.checkGoals();api.note('Tournament desk',f.name+' teed off with '+count+' golfers.');persist();
      return {ok:true,event};
    }
    function leaders(event){
      return [...event.field].sort((a,b)=>{
        if(!a.cards.length||!b.cards.length)return b.cards.length-a.cards.length||a.name.localeCompare(b.name);
        return (a.strokes-a.par)-(b.strokes-b.par)||b.cards.length-a.cards.length||a.name.localeCompare(b.name);
      });
    }
    function winners(event){
      const best=Math.min(...event.field.map(r=>r.strokes));
      return event.field.filter(r=>r.strokes===best).map(r=>r.name);
    }
    function eventNet(event){return event.entries+(event.tv||0)+(event.gate||0)-event.hosting-event.purse}
    function scoreHole(g,h){
      const event=book.active;if(!event||event.id!==g.eventId)return null;
      const row=event.field.find(r=>r.guest===g.id);if(!row)return null;
      if(!row.cards.some(card=>card.hole===h.id)){
        row.cards.push({hole:h.id,strokes:g.score-row.strokes,par:h.par});
        row.strokes=g.score;row.par+=h.par;event.scoresPosted++;
        if(row.cards.length===event.holes)event.finished++;
      }
      if(event.finished===event.field.length){
        event.endDay=s.day;if(event.kind==='televised')event.trophy='due';book.history.unshift(event);book.history.length=Math.min(book.history.length,6);book.active=null;
        const names=winners(event),champions=event.field.filter(r=>names.includes(r.name)).sort((a,b)=>a.guest-b.guest);
        champions.forEach((r,i)=>{r.prize=Math.floor(event.purse/champions.length)+(i<event.purse%champions.length?1:0)});
        try{api.eventDone?.(event)}catch(e){console.error(e)}
        if(event.kind==='charity')api.note('Tournament desk','Charity scramble finished. The prizes wait on the final scorecards.');
        else api.note('Tournament desk',formats[event.kind].name+' finished. '+names.join(' and ')+(names.length===1?' won':' tied for first')+'. Event net '+api.money(eventNet(event))+'.');
      }
      if(row.cards.length===event.holes)return null;
      return event.route?event.route[(event.route.indexOf(g.hole)+1)%event.route.length]:(g.hole+1)%event.holes;
    }
    return {book,eventNet,receiptLabel,outletName,outletDescription,outletBlock,activeRentals,activeCaddies,links,sponsorAt,sponsorOffer,signSponsor,driveCart,flyDrone,unlocked,outletOpen,outletLock,sponsorsOpen,sponsorFree,lockMessage,outlets,formats,receiptNames,receipt,openOutlet,setPrice,setTrading,wages,closeDay,startDay,checkIn,afterRound,atTurn,netToDate,quote,host,televised,schoolTournament,charityScramble,scoreHole,leaders,winners,eventNet};
  }
  window.FairClub=Object.freeze({create});
})();
