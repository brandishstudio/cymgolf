(window.FairBuild||={})['venues.js']='sig126';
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
  const VIPS=['Sterling Vance','Beatrix Holloway','Chet Remington','Dame Philippa Crane','Lorenzo Bellini','Montgomery Pike','Vivienne St. Cloud','Thaddeus Boone'];
  const GRIPES=['The grass was a bit loud.','I asked for still water. This one moved.','My caddie made eye contact.','The sunset was fine. I’ve seen better ones.','Your lake is too wet.','I counted three clouds. I was promised none.',
    'The birds were off key again.','I had to walk nearly forty feet.','The flags were waving at other people.','Who picked this shade of green?','The bunkers have sand in them.','I waited almost a minute for my parking space.'];
  const TALK=['They filmed the big tournament right here. I’m standing where the winner stood.','I saw this green on TV. It looked easier.','My brother-in-law swears he was in the grandstand on Sunday.','I’d like it noted that the pros missed this one too.','Do I look up here for the cameras? Are they gone?'];
  function create(s,api){
    const v=s.venues ||= {};v.last ||= {};
    const find=kind=>Object.values(s.props).find(p=>p?.kind===kind);
    const has=kind=>!!find(kind);
    const quality=()=>A.clamp(api.rating()/4,.5,1);
    const crowd=()=>Math.max(s.visits,s.finished?.[0]?.visits||0,s.charter.mode==='private'?s.charter.members:0);
    const pay=(kind,amount)=>{amount=Math.round(amount);if(amount<=0)return;api.earn(amount,'amenities');const t=v.today ||= {};t[kind]=(t[kind]||0)+amount};
    // Extra members a private club draws for having these.
    const memberBonus=()=>['pool','courts'].reduce((n,k)=>n+(has(k)?RULES[k].members:0),0);
    function hour(h){
      const q=quality();
      if(has('pool')&&RULES.pool.hours.includes(h))pay('pool',Math.min(A.amenities.pool.capacity,crowd())*RULES.pool.per*q/RULES.pool.hours.length);
      if(has('courts')&&RULES.courts.hours.includes(h))pay('courts',RULES.courts.players*RULES.courts.per*q/RULES.courts.hours.length);
      if(has('par3')&&RULES.par3.hours.includes(h))pay('par3',RULES.par3.players*RULES.par3.per*q/RULES.par3.hours.length);
    }
    // Groups the first tee has no room for play the short course instead of leaving.
    function overflow(){
      if(!has('par3')||(v.overflow||0)>=RULES.par3.overflow)return false;
      const n=Math.min(4,RULES.par3.overflow-(v.overflow||0));v.overflow=(v.overflow||0)+n;pay('par3',n*RULES.par3.per);return true;
    }
    // What each building took and cost since it opened (or since this record began, on an older save).
    const sameBuild=(l,p)=>l&&l.built===(p.builtDay??0)+'/'+(p.builtMinute??0);
    function record(kind,amount){const t=v.today ||= {};t[kind]=(t[kind]||0)+amount}
    function closeBooks(){
      const life=v.life ||= {};
      for(const [kind,a] of Object.entries(A.amenities)){
        if(a.campaign)continue;
        const p=find(kind);if(!p){delete life[kind];continue}
        if(!sameBuild(life[kind],p))life[kind]={built:(p.builtDay??0)+'/'+(p.builtMinute??0),from:s.day,full:p.builtDay===s.day,in:0,cost:0,days:0};
        const l=life[kind];l.in+=v.today?.[kind]||0;l.cost+=a.upkeep;l.days++;
      }
    }
    // Everything the Facilities page shows about one kind of building. yesterday is null when it wasn't recorded.
    function books(kind){
      const a=A.amenities[kind],own=Object.values(s.props).filter(p=>p?.kind===kind);
      if(!a){
        const last=s.finished?.[0],hut=kind==='kiosk';
        return {count:own.length,today:hut?api.taken('snacks'):0,yesterday:hut&&last?.receipts?last.receipts.snacks||0:null,upkeep:own.length*(hut?6:1),cost:0,net:0,days:0};
      }
      const p=own[0]||{},l=sameBuild(v.life?.[kind],p)?v.life[kind]:null,opened=!(p.builtDay>=s.day);
      const tonight=!a.venue?api.settles(kind):kind==='simulator'?Math.round(RULES.simulator.players*RULES.simulator.per*quality()*(api.trouble()?RULES.simulator.closed:1)):null;
      return {count:1,today:v.today?.[kind]||0,yesterday:opened&&(l||a.venue)?v.last?.[kind]||0:null,upkeep:a.upkeep,cost:a.cost,tonight,
        guests:!a.venue?[Math.min(a.capacity,api.demand()),a.capacity]:null,from:l?.from,full:!!l?.full,days:l?.days||0,net:l?l.in-l.cost:0,
        lessons:kind==='drivingRange'&&api.lessons()?api.taken('lessons'):null};
    }
    function closeDay(){
      if(has('simulator'))pay('simulator',RULES.simulator.players*RULES.simulator.per*quality()*(api.trouble()?RULES.simulator.closed:1));
      closeBooks();v.last=v.today||{};v.today={};v.overflow=0;
    }
    // The grandstand sells seats at every tournament. The televised open also brings a broadcast fee.
    const nextTv=()=>v.tvDay==null?s.day:v.tvDay+RULES.grandstand.season;
    function tvReason(){
      if(!has('grandstand'))return 'Build the championship grandstand to bring in the cameras.';
      return s.day<nextTv()?'The broadcasters come once a season. The next open can tee off on day '+nextTv()+'.':'';
    }
    const tvFee=()=>RULES.grandstand.tv+RULES.grandstand.perPoint*Math.round(api.courseRating()||50);
    function eventDone(e){
      if(!has('grandstand')||e.kind==='school'||e.kind==='charity')return;
      const seats=e.kind==='televised'?RULES.grandstand.seats*3:RULES.grandstand.seats;
      e.gate=Math.round(seats*RULES.grandstand.tickets*quality());pay('grandstand',e.gate);
      if(e.kind!=='televised'){api.note('Grandstand','Ticket sales brought in '+api.money(e.gate)+'.');return}
      e.tv=tvFee();pay('grandstand',e.tv);v.talkUntil=s.day+RULES.grandstand.talk;
      api.message('Broadcast crew','What a finish. The network paid '+api.money(e.tv)+' and tickets brought in '+api.money(e.gate)+'. Golfers will be talking about it for days.','events');
    }
    const buzz=()=>s.day<=(v.talkUntil??-1);
    const talk=t=>buzz()?TALK[Math.floor(A.hash(t,s.day,977)*TALK.length)]:null;
    // The helicopter: due every few days, lands for a while, leaves a tip and a complaint.
    function tick(){
      if(s.minutes%60===0)hour(s.minutes/60);
      const pad=find('helipad');
      if(!pad){v.heli=null;return}
      const R=RULES.helipad;
      if(!v.heli){
        const wait=v.heliDay==null?1:R.lo+Math.floor(A.hash(s.day,s.mapSeed||1,981)*(R.hi-R.lo+1));
        const day=v.heliDay==null?s.day+(s.minutes>930?1:0):Math.max(s.day,v.heliDay+wait),roll=n=>A.hash(day,(s.mapSeed||1)+n,983);
        let start=600+Math.floor(roll(1)*300);
        if(day===s.day&&start<=s.minutes)start=s.minutes+4;
        v.heli={day,start,vip:VIPS[Math.floor(roll(2)*VIPS.length)],gripe:GRIPES[Math.floor(roll(3)*GRIPES.length)],tip:Math.round((R.tipLo+roll(4)*(R.tipHi-R.tipLo))/50)*50};
      }
      const h=v.heli;
      if(s.day>h.day){v.heliDay=h.day;v.heli=null;return}
      if(s.day!==h.day)return;
      const t=s.minutes-h.start;
      if(t===R.fly){api.note('Helipad',h.vip+' has landed.');v.guest={day:s.day,name:h.vip}}
      if(t>=R.fly+R.stay&&!h.paid){
        h.paid=true;const tip=Math.round(h.tip*quality()/50)*50;pay('helipad',tip);
        api.message('Helipad',h.vip+' left a '+api.money(tip)+' tip and one note: “'+h.gripe+'”','operations');
      }
      if(t>R.fly*2+R.stay){v.heliDay=h.day;v.heli=null}
    }
    // Where the helicopter is right now, for the course view. lift is 0 on the pad and 1 far off.
    function helicopter(progress=0){
      const h=v.heli,pad=find('helipad'),R=RULES.helipad;if(!h||!pad||h.day!==s.day)return null;
      const t=s.minutes+progress-h.start;if(t<0||t>R.fly*2+R.stay)return null;
      const lift=t<R.fly?1-t/R.fly:t>R.fly+R.stay?(t-R.fly-R.stay)/R.fly:0;
      return {pad,lift:lift*lift*(3-2*lift),leaving:t>R.fly+R.stay,vip:t>R.fly+2&&t<R.fly+R.stay-2,talking:t>R.fly+8&&t<R.fly+22,gripe:h.gripe,name:h.vip};
    }
    // What each building took yesterday and has taken today, for Club operations.
    const vipToday=()=>v.guest?.day===s.day?v.guest.name:null;
    const report=()=>Object.keys(RULES).filter(has).map(kind=>({kind,name:A.amenities[kind].name,today:v.today?.[kind]||0,yesterday:v.last?.[kind]||0}));
    return {tick,closeDay,overflow,memberBonus,tvReason,tvFee,eventDone,buzz,talk,helicopter,vipToday,report,has,record,books,book:v,nextTv};
  }
  window.FairVenues=Object.freeze({create,RULES,GRIPES,TALK});
})();
