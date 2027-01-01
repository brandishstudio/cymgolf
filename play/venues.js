(window.FairBuild||={})['venues.js']='sig195';
/* The big facilities that open with a full 18 (pool, courts, simulator) and ten days after it
   (par-3 course, grandstand, helipad). Each earns in its own way: see RULES and hour(). The older
   facilities still settle once at day's end in engine.js. */
(() => {
  'use strict';
  const A=window.FairWorld;
  const RULES={
    pool:{hours:[12,13,14,15,16,17],per:20,members:6},          // afternoons, follows golfers or members
    courts:{hours:[9,10,11,12,13,14,15,16,17],per:17,players:40,members:4}, // people who don't golf
    simulator:{per:25,players:30,closed:1.5},                   // evenings; busier while a hole is closed
    par3:{hours:[9,10,11,12,13,14,15,16,17],per:14,players:40,overflow:40}, // families, plus groups the first tee can't take
    grandstand:{season:14,tv:12000,perPoint:80,tickets:20,seats:40,talk:5},
    helipad:{lo:2,hi:3,tipLo:1500,tipHi:4000,fly:6,stay:50}
  };
  // The passengers are the visiting stars in stars.js. Nobody comes back until six others have been.
  const STARS=window.FairStars||{};
  const GRIPES=['The grass was a bit loud.','I asked for still water. This one moved.','My caddie made eye contact.','The sunset was fine. I’ve seen better ones.','Your lake is too wet.','I counted three clouds. I was promised none.',
    'The birds were off key again.','I had to walk nearly forty feet.','The flags were waving at other people.','Who picked this shade of green?','The bunkers have sand in them.','I waited almost a minute for my parking space.'];
  const TALK=['They filmed the big tournament right here. I’m standing where the winner stood.','I saw this green on TV. It looked easier.','My brother-in-law swears he was in the grandstand on Sunday.','I’d like it noted that the pros missed this one too.','Do I look up here for the cameras? Are they gone?'];
  const AWAY=1e5;
  function create(s,api){
    const v=s.venues ||= {};v.last ||= {};
    const find=kind=>Object.values(s.props).find(p=>p?.kind===kind);
    const has=kind=>!!find(kind);
    const quality=()=>A.clamp(api.rating()/4,.5,1);
    const crowd=()=>Math.max(s.visits,s.finished?.[0]?.visits||0,s.charter.mode==='private'?s.charter.members:0);
    const pay=(kind,amount)=>{amount=Math.round(amount);if(amount<=0)return;api.earn(amount,'amenities');const t=v.today ||= {};t[kind]=(t[kind]||0)+amount};
    // Guests, prices and tips for the building as it stands now, with its award if it has one (upgrades.js).
    const now=kind=>api.up.now(kind),bonus=kind=>api.up.bonus(kind);
    // Extra members a private club draws for having these.
    const memberBonus=()=>['pool','courts'].reduce((n,k)=>n+(has(k)?RULES[k].members:0),0);
    function hour(h){
      const q=quality();
      if(has('pool')&&RULES.pool.hours.includes(h))pay('pool',Math.min(now('pool').cap,crowd())*now('pool').rate*bonus('pool')*q/RULES.pool.hours.length);
      if(has('courts')&&RULES.courts.hours.includes(h))pay('courts',now('courts').cap*now('courts').rate*bonus('courts')*q/RULES.courts.hours.length);
      if(has('par3')&&RULES.par3.hours.includes(h))pay('par3',now('par3').cap*now('par3').rate*bonus('par3')*q/RULES.par3.hours.length);
    }
    // Groups the first tee has no room for play the short course instead of leaving.
    function overflow(){
      if(!has('par3')||(v.overflow||0)>=RULES.par3.overflow)return false;
      const n=Math.min(4,RULES.par3.overflow-(v.overflow||0));v.overflow=(v.overflow||0)+n;pay('par3',n*now('par3').rate*bonus('par3'));return true;
    }
    // What each building took and cost since it opened (or since this record began, on an older save).
    const sameBuild=(l,p)=>l&&l.built===(p.builtDay??0)+'/'+(p.builtMinute??0);
    function record(kind,amount){const t=v.today ||= {};t[kind]=(t[kind]||0)+amount}
    // One building's (or the snack huts') price and daily upkeep.
    const HUTS='kiosk',huts=()=>Object.values(s.props).filter(p=>p?.kind===HUTS).length;
    const terms=kind=>kind===HUTS?{price:A.tools.kiosk.cost*huts(),upkeep:6*huts()}:{price:A.amenities[kind].cost+api.up.invested(kind),upkeep:api.up.upkeep(kind)};
    // Buildings older than these books: their earlier days are estimated from the recorded average, once there are
    // enough recorded days to trust. Tournament and helicopter money comes in lumps, so those wait longer.
    const SURE={grandstand:14,helipad:6},sure=kind=>SURE[kind]||3;
    function earlier(kind,l,p){
      if(l.prior)return l.prior;
      const days=kind===HUTS||l.full?0:Math.max(0,l.from-(p?.builtDay??l.from));
      if(!days)return {days:0,in:0,cost:0};
      return l.days>=sure(kind)?{days,in:Math.round(l.in/l.days*days),cost:(kind===HUTS?terms(kind).upkeep:A.amenities[kind].upkeep)*days}:null;
    }
    const netOf=(l,e)=>l.in-l.cost+(e?e.in-e.cost:0);
    // For a building that paid itself off before anyone was counting: roughly which day that was.
    function around(kind,l,e,p){
      const days=l.days+e.days,per=netOf(l,e)/days,first=l.from-e.days;
      return Math.min(s.day,first+Math.max(0,Math.ceil(terms(kind).price/per)-1));
    }
    function closeBooks(){
      const life=v.life ||= {};
      for(const kind of [...Object.keys(A.amenities),HUTS]){
        if(A.amenities[kind]?.campaign)continue;
        const hut=kind===HUTS,p=find(kind);if(!p){delete life[kind];continue}
        if(hut?!life[kind]:!sameBuild(life[kind],p))life[kind]={built:hut?HUTS:(p.builtDay??0)+'/'+(p.builtMinute??0),from:s.day,full:!hut&&p.builtDay===s.day,in:0,cost:0,days:0};
        const l=life[kind],{price,upkeep}=terms(kind),had=!!l.prior,past=l.days>0&&netOf(l,l.prior)>=price;
        l.in+=hut?api.taken('snacks'):v.today?.[kind]||0;l.cost+=upkeep;l.days++;
        const e=earlier(kind,l,p);if(e)l.prior=e;
        // More huts cost more, and so does an upgrade, so either can owe again.
        if(l.paid&&netOf(l,e)<price&&(hut||price>(l.paid.price??A.amenities[kind].cost)))delete l.paid;
        if(!e||l.paid||netOf(l,e)<price)continue;
        // Say so on the day it happens, but not for one that was already past it when the counting began.
        if(past||(!had&&e.days))l.paid={day:around(kind,l,e,p),about:true,price};
        else{l.paid={day:s.day,price};api.celebrate?.('paidoff',{kind,name:hut?'Snack huts':A.amenities[kind].name,many:hut,price,days:l.days+e.days})}
      }
    }
    // Where a building stands: all it took in and cost, how much of its price is earned back, and any profit past that.
    function payback(kind,l,p){
      if(!l)return null;
      const {price}=terms(kind),e=earlier(kind,l,p),days=l.days+(e?.days||0),took=l.in+(e?.in||0),ran=l.cost+(e?.cost||0),net=took-ran;
      const paid=l.paid||(e&&net>=price&&days?{day:around(kind,l,e,p),about:true,price}:null);
      return {price,took,ran,net,days,paid,profit:net-price,share:A.clamp(net/price,0,1),from:l.from-(e?.days||0),guess:e?.days?l.from:0,since:!e||kind===HUTS?l.from:0,wait:e?0:sure(kind)-l.days,
        left:!paid&&e&&net>0?Math.ceil((price-net)/(net/days)):null};
    }
    // Everything the Facilities page shows about one kind of building. yesterday is null when it wasn't recorded.
    function books(kind){
      const a=A.amenities[kind],own=Object.values(s.props).filter(p=>p?.kind===kind);
      if(!a){
        const last=s.finished?.[0],hut=kind==='kiosk';
        return {count:own.length,today:hut?api.taken('snacks'):0,yesterday:hut&&last?.receipts?last.receipts.snacks||0:null,upkeep:own.length*(hut?6:1),cost:0,net:0,days:0,pay:hut?payback(HUTS,v.life?.[HUTS],own[0]):null};
      }
      const p=own[0]||{},l=sameBuild(v.life?.[kind],p)?v.life[kind]:null,opened=!(p.builtDay>=s.day);
      const tonight=!a.venue?api.settles(kind):kind==='simulator'?Math.round(now('simulator').cap*now('simulator').rate*bonus('simulator')*quality()*(api.trouble()?RULES.simulator.closed:1)):null;
      return {count:1,today:(s.night?v.last:v.today)?.[kind]||0,yesterday:opened&&(l||a.venue)?v.last?.[kind]||0:null,upkeep:api.up.upkeep(kind),cost:a.cost+api.up.invested(kind),tonight,
        guests:!a.venue?[Math.min(now(kind).cap,api.demand()),now(kind).cap]:null,pay:payback(kind,l,p),
        lessons:kind==='drivingRange'&&api.lessons()?api.taken('lessons'):null};
    }
    function closeDay(){
      if(has('simulator'))pay('simulator',now('simulator').cap*now('simulator').rate*bonus('simulator')*quality()*(api.trouble()?RULES.simulator.closed:1));
      closeBooks();v.last=v.today||{};v.today={};v.overflow=0;
    }
    // The grandstand sells seats at every tournament. The televised open also brings a broadcast fee.
    const nextTv=()=>v.tvDay==null?s.day:v.tvDay+now('grandstand').season;
    function tvReason(){
      if(!has('grandstand'))return 'Build the championship grandstand to bring in the cameras.';
      return s.day<nextTv()?'The broadcasters come once a season. The next open can tee off on day '+nextTv()+'.':'';
    }
    const tvFee=()=>now('grandstand').tv+RULES.grandstand.perPoint*Math.round(api.courseRating()||50);
    function eventDone(e){
      if(!has('grandstand')||e.kind==='school'||e.kind==='charity')return;
      const seats=now('grandstand').cap*(e.kind==='televised'?3:1);
      e.gate=Math.round(seats*now('grandstand').rate*bonus('grandstand')*quality());pay('grandstand',e.gate);
      if(e.kind!=='televised'){api.note('Grandstand','Ticket sales brought in '+api.money(e.gate)+'.');return}
      v.tvDay=s.day;e.tv=tvFee()+(e.ready||0)*window.FairTvDay.RULES.each;pay('grandstand',e.tv);v.talkUntil=s.day+RULES.grandstand.talk;
      api.message('Broadcast crew','What a finish. The network paid '+api.money(e.tv)+' and tickets brought in '+api.money(e.gate)+'. Golfers will be talking about it for days.','events');
    }
    const buzz=()=>s.day<=(v.talkUntil??-1);
    const talk=t=>buzz()?TALK[Math.floor(A.hash(t,s.day,977)*TALK.length)]:null;
    // A playing visit keeps the helicopter on the pad until the star is back.
    function fly({star,day,start}){
      const roll=n=>A.hash(day,(s.mapSeed||1)+n,983),R=now('helipad');(v.stars||=[]).push(star);if(v.stars.length>6)v.stars.shift();
      v.heli={day,start,star,play:true,vip:STARS[star].name,line:0,gripe:'',tip:Math.round((R.tipLo+roll(4)*(R.tipHi-R.tipLo))/50)*50};
    }
    const stayOf=h=>h.play?h.leave==null?AWAY:h.leave-h.start-RULES.helipad.fly:RULES.helipad.stay;
    // The helicopter: due every few days, lands for a while, leaves a tip and a complaint.
    function tick(){
      if(s.minutes%60===0)hour(s.minutes/60);
      const pad=find('helipad');
      if(!pad){v.heli=null;return}
      const R={...RULES.helipad,...now('helipad')};
      if(!v.heli){
        const wait=v.heliDay==null?1:R.lo+Math.floor(A.hash(s.day,s.mapSeed||1,981)*(R.hi-R.lo+1));
        const day=v.heliDay==null?s.day+(s.minutes>930?1:0):Math.max(s.day,v.heliDay+wait),roll=n=>A.hash(day,(s.mapSeed||1)+n,983);
        let start=600+Math.floor(roll(1)*300);
        if(day===s.day&&start<=s.minutes)start=s.minutes+4;
        // Now and then the visitor stays for three holes (starvisit.js).
        const play=api.visits()?.claim(day,R.lo);if(play){fly(play);return}
        const recent=v.stars||=[],pool=Object.keys(STARS).filter(id=>!recent.includes(id)&&id!==api.visits()?.book.visit?.star),star=pool[Math.floor(roll(2)*pool.length)];recent.push(star);if(recent.length>6)recent.shift();
        v.heli={day,start,star,vip:STARS[star].name,line:Math.floor(roll(5)*STARS[star].lines.length),gripe:GRIPES[Math.floor(roll(3)*GRIPES.length)],tip:Math.round((R.tipLo+roll(4)*(R.tipHi-R.tipLo))/50)*50};
      }
      const h=v.heli;R.stay=stayOf(h);
      if(s.day>h.day){v.heliDay=h.day;v.heli=null;return}
      if(s.day!==h.day)return;
      const t=s.minutes-h.start;
      if(t===R.fly){api.note('Helipad',h.vip+' has landed.');v.guest={day:s.day,name:h.vip};api.arrived?.(h)}
      if(t>=R.fly+R.stay&&!h.paid){
        h.paid=true;const tip=Math.round(h.tip*bonus('helipad')*quality()/50)*50;pay('helipad',tip);
        api.message('Helipad',h.vip+' left a '+api.money(tip)+' tip'+(h.play?h.quote?'. On the way out: “'+h.quote+'”':'.':' and one note: “'+h.gripe+'”'),h.play?'starvisit':'operations');
      }
      if(t>R.fly*2+R.stay){v.heliDay=h.day;v.heli=null}
    }
    // Where the helicopter is right now, for the course view. lift is 0 on the pad and 1 far off.
    function helicopter(progress=0){
      const h=v.heli,pad=find('helipad');if(!h||!pad||h.day!==s.day)return null;const R={...RULES.helipad,stay:stayOf(h)};
      const t=s.minutes+progress-h.start;if(t<0||t>R.fly*2+R.stay)return null;
      const lift=t<R.fly?1-t/R.fly:t>R.fly+R.stay?(t-R.fly-R.stay)/R.fly:0;
      const idle=Math.max(0,1-Math.min(t-R.fly,R.fly+R.stay-t)/3);
      return {pad,idle,lift:lift*lift*(3-2*lift),leaving:t>R.fly+R.stay,vip:t>R.fly+2&&t<R.fly+R.stay-2&&!h.away,play:!!h.play,name:h.vip,star:STARS[h.star]?h.star:null,
        // Minutes since they stepped out, and until they have to be back on board.
        out:t-R.fly-2,left:R.fly+R.stay-2-t,says:h.play?h.leave!=null&&h.quote&&t<R.fly+R.stay-3?h.quote:null:t>R.fly+8&&t<R.fly+20?STARS[h.star]?.lines[h.line]||h.gripe:t>R.fly+32&&t<R.fly+43?h.gripe:null};
    }
    // What each building took yesterday and has taken today, for Club operations.
    // Which star is at the club this minute, from landing until the helicopter lifts off again.
    const starHere=()=>{const h=v.heli,t=h?s.minutes-h.start:-1;return h&&STARS[h.star]&&h.day===s.day&&!s.night&&t>=RULES.helipad.fly&&t<RULES.helipad.fly+stayOf(h)?h.star:null};
    const vipToday=()=>v.guest?.day===s.day?v.guest.name:null;
    const report=()=>Object.keys(RULES).filter(has).map(kind=>({kind,name:A.amenities[kind].name,today:v.today?.[kind]||0,yesterday:v.last?.[kind]||0}));
    return {tick,fly,closeDay,overflow,memberBonus,tvReason,tvFee,eventDone,buzz,talk,helicopter,starHere,vipToday,report,has,record,books,book:v,nextTv};
  }
  window.FairVenues=Object.freeze({create,RULES,GRIPES,TALK});
})();
