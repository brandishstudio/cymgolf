(window.FairBuild||={})['engine.js']='sig200';
(() => {
  'use strict';
  const A=window.FairWorld,regulars=window.FairRegulars;
  const SAVE=window.FairClubs.key(), HOLE_COST=750, BRIDGE_COST=180;
  // Land tiers. size is the hole capacity once the parcel is owned.
  const FAIR_FEE={3:12,4:15,5:18,6:21,7:24,8:26,9:28};
  const LAND_TIERS=[
    {size:13,cost:5000,name:'Expand the grounds',label:'13-hole grounds'},
    {size:18,cost:10000,name:'Buy the full property',label:'Full 18-hole grounds'},
    {size:27,cost:20000,name:'Buy the west meadows',label:'27-hole grounds'},
    {size:36,cost:30000,name:'Buy the north ridge',label:'36-hole grounds'}
  ];
  const TEE_INTERVAL=12, FIRST_TEE=480, GROUP_SIZE=4;
  // Holes 19 to 36 are a second course. Until it has nine holes, golfers play them after hole 18.
  // From 27 holes it has its own tee sheet and every golfer plays one course or the other.
  const COURSE=18, SECOND_COURSE_OPENS=27, MAX_HOLES=36;
  const CLUB_NAME='Chime Country Club', PREVIOUS_NAME='Pine Hollow';
  const names=['Jo Park','Alex Costa','Mae Wilson','Remy Cruz','Kit Morgan','Sunny Lee','Tess Green','Rory Hall','Ellis Reed','Sam Patel','Fran Soto','Max Bell','Blair Fox','Lou Quinn'];
  const holeNames=['Clover corner','Fox crossing','Cedar lane','Heron point','Caddie’s choice','Home stretch','The pines','Little ridge','Copper creek','Daisy chain','Brookside','Long meadow','The orchard','Westward','Deer trail','Last light','Second helping','West gate','Fence line','Hawk hill','The old barn','Windbreak','Stony brook','Far corner','The turnaround','High road','Quiet water','The long way','Lantern hill','North star','Two bridges','Homeward','The overlook','Final word'];
  const copy=value=>JSON.parse(JSON.stringify(value));
  const money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US');
  const SIG=window.FairSignature?.active?window.FairSignature:null;
  function read(){
    if(SIG)return SIG.state();
    try {
      const s=JSON.parse(localStorage.getItem(SAVE));
      if(s?.version===1 && Array.isArray(s.holes) && s.holes.length && s.tiles && s.props && Array.isArray(s.guests) && Number.isFinite(s.cash))return s;
    } catch{}
    // A rescue (clubs.js) starts from the course as its last owner left it.
    return window.FairClubs.here?window.FairClubs.fresh():null;
  }
  function guest(id,hole,x,y,feePaid) {
    return {id,name:names[id%names.length],feePaid,hole,x,y,ball:{x,y},phase:'ready',wait:3+id%4,swings:0,score:0,legs:0,variant:id%9};
  }
  function fresh(){
    const holes=copy(A.holes);
    const starters=[[0,8.7,10.7],[0,6.45,15.4],[1,11.3,21.7],[1,17.7,22.45],[2,23.7,16.15],[2,22.8,7.95]];
    return {mapSeed:1+Math.floor(Math.random()*2147483646),terrainPending:true,namePending:true,welcomePending:true,version:1,name:'',cash:18500,fee:FAIR_FEE[3],feeGrows:true,day:1,minutes:480,speed:1,paused:false,grid:false,sound:window.FairClubs?.soundOn()??true,
      guests:starters.map(([i,x,y],n)=>guest(n,i,x,y,FAIR_FEE[3])),nextGuest:6,
      holes,tiles:{},props:{},undo:[],best:{},history:[],round:null,
      income:6*FAIR_FEE[3],expenses:0,visits:6,rounds:0,totalVisits:6,totalRounds:0,revenue:6*FAIR_FEE[3],
      milestones:0,soldSnacks:0,finished:[],log:[]};
  }
  const saved=read(),s=saved||fresh();
  const lastSeen=s.away?.seen;
  if(!saved)regulars.assign(s,s.guests[0],'walter');
  if(saved&&s.namePending===undefined&&(!s.name||s.name===PREVIOUS_NAME)){
    s.name=CLUB_NAME;
    for(const item of s.log||[]){
      if(item.name==='Tournament desk'&&item.text.startsWith(PREVIOUS_NAME+' open '))item.text=item.text.replace(PREVIOUS_NAME,CLUB_NAME);
    }
  }
  // Tile keys stay in their original coordinate system as the property grows.
  const SIZES=[9,13,18,27,36];
  if(!SIZES.includes(s.landSize))s.landSize=9;
  while(s.holes.length>s.landSize&&s.landSize<36)s.landSize=SIZES[SIZES.indexOf(s.landSize)+1];
  A.openGrounds(s.landSize);
  // Saves from before club naming still carry the old default name, so ask once.
  if(saved&&s.namePending===undefined)s.namePending=s.name===CLUB_NAME;
  if(saved&&!s.name)s.namePending=true;
  s.charter ||= {mode:null,members:0,dues:20,paidDay:0};
  s.amenityUnlocks ||= {};
  if(!s.rescue)s.elevation ||= {};
  // Links saves from before dunes keep their original ground.
  if(!saved)s.dunes=true;
  A.configureLandscape(s.mapSeed,s.terrain,{dunes:!!s.dunes});
  if(!saved||SIG||(s.rescue&&!s.elevation))s.elevation=A.generatedElevations();
  refreshPracticeGreen();
  s.bridges ||= {};
  for(const [k,type] of Object.entries(s.tiles)){
    if(type!=='path')continue;
    const [x,y]=k.split(',').map(Number);
    if(A.baseMaterial(x+.5,y+.5,s.holes)==='water')s.bridges[k]=true;
  }
  const feedback=window.FairFeedback.create(s);
  const mapListeners=new Set();
  let changed=0,revision=0,elapsed=0,saveOk=true,lastAdmission=null,roundDiversion=0;
  // The hole the construction crew is working on (construction.js). Golfers skip it until they finish; never saved.
  let building=null;
  function setBuilding(id){building=s.guests.some(g=>g.eventId)?null:id}
  const disasters=window.FairDisasters.create(s,{money,spend,notify:message,
    canStart:()=>!club.book.active&&!(club.book.tv&&club.book.tv.day-s.day<=1)&&requests.active!=='school'&&!(requests.booking?.id==='school'&&requests.booking.day===s.day)&&!contro?.recent(),
    eventToday:hole=>eventToday(hole),holeWork:id=>holeWork(id),changed:()=>{touch(true);redirectPlayer();save()},building:()=>building
  });
  const chatter=window.FairChatter.create(s,{
    disasters:()=>disasters.book.active,
    away:{gossip:(t,day)=>away.gossip(t,day)},
    tv:{buzz:()=>!!venues?.buzz(),talk:t=>venues?.talk(t),soon:t=>tv?.talk(t)},
    behind:g=>s.guests.some(o=>o.hole===g.hole&&o!==g&&(g.teeGroup==null||o.teeGroup!==g.teeGroup)&&o.teeHold==='clearance')
  });
  if(/(^|\.)cymgolf\.com$|-cymgolf\.brent-25b\.workers\.dev$/.test(location.hostname)||window.__chatterEndpoint)chatter.configure({fetch:payload=>
    fetch(window.__chatterEndpoint||'/api/chatter',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)})
      .then(r=>r.ok?r.json():null).then(j=>j&&typeof j.line==='string'?j.line:null).catch(()=>null)});
  let feed=null,contro=null,upgrades=null,venues=null,visits=null,casino=null,clubs=null,checkingAway=true;
  // What the club earned and what grew over while the player was gone (away.js).
  const away=window.FairAway.create(s,{money,spend,earn,message,rating:()=>rating(),unlocked:()=>club.unlocked(),save:()=>save(),touch:map=>touch(map)},lastSeen);
  let tv=null;
  const club=window.FairClub.create(s,{bookTv:(fee,count)=>tv.book(fee,count),serveSnack:feedback.serveSnack,fed:g=>post('drone',g),earn,spend,note,guest,regulars,save,touch,checkGoals,money,rating,profile:feedback.profile,profileIndex:feedback.profileIndex,
    coursePlans:feedback.survey.holes,hasClosures:()=>!!disasters.book.active?.closures.length,eventDone:e=>{contro?.eventDone(e);venues?.eventDone(e)},tvReason:()=>venues?.tvReason()||'',starOut:()=>visits?.golfer()?.name||'',tvFee:()=>venues?.tvFee()||0,lessonHold:()=>contro?.lessonHold()||0,
    holeTraffic:id=>new Set(feedback.book.history.filter(r=>r.hole===id&&r.day>=s.day-6).map(r=>r.guest)).size},saved?0:s.income);
  // Upgrades to each facility, and the critic who judges them (upgrades.js).
  upgrades=window.FairUpgrades.create(s,{money,spend,earn,note,rating:()=>rating(),demand:()=>facilityDemand(),unlocked:()=>club.unlocked(),grill:()=>club.book.outlets.grill,wear:()=>away.average(),trouble:()=>!!disasters.book.active,
    celebrate:(id,data)=>celebrate(id,data,{repeat:true}),changed:()=>{touch(true);checkGoals();save()}});
  venues=window.FairVenues.create(s,{up:upgrades,arrived:h=>{try{feed?.arrival(h)}catch(e){console.error(e)}},departed:(h,tip)=>{try{feed?.departure(h,tip)}catch(e){console.error(e)}},visits:()=>visits,demand:()=>facilityDemand(),settles:kind=>{const p=Object.values(s.props).find(p=>p?.kind===kind);return p&&club.unlocked()?settles(p):0},taken:key=>club.book.today[key]||0,lessons:()=>club.book.outlets.lessons?.owned,money,earn,message,note,celebrate:(id,data)=>celebrate(id,data,{repeat:true}),rating:()=>rating(),trouble:()=>!!disasters.book.active,
    courseRating:()=>{try{return s.holes.length>=9?window.FairCourseScore.calculate(window.FairGame).total:0}catch{return 0}}});
  // Two days of getting ready for the televised open (tvday.js).
  tv=window.FairTvDay.create(s,{money,message,celebrate:(id,data)=>celebrate(id,data,{repeat:true}),closures:()=>!!disasters.book.active?.closures.length,damage:()=>!!disasters.book.active,wear:()=>away.average(),shine:k=>upgrades.shine(k),active:()=>!!club.book.active,
    star:()=>visits?.golfer()?.name||'',outing:()=>!!requests.active||requests.booking?.day===s.day,start:(fee,count)=>club.televised(fee,count),changed:()=>{touch();save()},
    over:e=>{s.celebrated.tournament=true;s.celebrated.lastEvent=lastEvent();feed?.event('results',{name:club.formats.televised?.name||'Televised open',winners:club.winners(e),net:Math.round(club.eventNet(e))})}});
  // The casino campaign and its nights (casino.js). It plays with its own bankroll, never club funds.
  casino=window.FairCasino.create(s,{money,earn,spend,message,note,rating:()=>rating(),celebrate:(id,data)=>celebrate(id,data),touch:map=>touch(map),
    happiness:()=>s.charter.mode==='private'?feedback.memberRating():rating(),wear:()=>away.average(),trouble:()=>!!disasters.book.active,vip:()=>venues.vipToday(),
    courseRating:()=>{try{return s.holes.length>=9?window.FairCourseScore.calculate(window.FairGame).total:0}catch{return 0}}});
  // The committee's weekly goal (weekly.js).
  const weekly=window.FairWeekly.create(s,{money,earn,note,profit:()=>away.dailyProfit(),outlets:()=>club.book.outlets,outletOpen:id=>club.outletOpen(id),celebrate:(id,data)=>celebrate(id,data,{repeat:true})});
  // Who the club draws and the campaigns that bring in more (marketing.js).
  const marketing=window.FairMarketing.create(s,{pull:()=>casino.crowd()*marketing.crowd()*upgrades.pull()*(venues.buzz()?1.15:1),money,spend,note,message,rating:()=>rating(),wear:()=>away.average(),venueMembers:()=>venues.memberBonus(),awardMembers:()=>upgrades.members(),casinoMembers:()=>casino.memberBonus(),celebrate:(id,data)=>celebrate(id,data,{repeat:true}),save:()=>{touch();save()}});
  // Stars who stay for three holes and say what they think (starvisit.js).
  visits=window.FairStarVisit.create(s,{guest,message,note,celebrate:(id,data)=>celebrate(id,data,{repeat:true}),save:()=>{touch();save()},plans:()=>feedback.survey.holes(),closed:id=>disasters.closed(id),split:()=>splitCourses(),
    event:()=>!!club.book.active||requests.active==='school'||!!club.book.tv&&s.day>=club.book.tv.day,heli:()=>venues.book.heli,fly:h=>venues.fly(h),behind:g=>s.guests.some(o=>o.hole===g.hole&&o.teeGroup!==g.teeGroup&&o.teeHold==='clearance'),
    courseRating:()=>{try{return s.holes.length>=9?window.FairCourseScore.calculate(window.FairGame).total:0}catch{return 0}},quality:h=>window.FairCourseScore.holeQuality(window.FairGame,h.id),
    weak:()=>{const c=window.FairCourseScore.calculate(window.FairGame),f=c.factors.slice().sort((a,b)=>(a.value-75)*a.weight-(b.value-75)*b.weight)[0];return {name:f.name,hole:c.next?.hole||null,fix:c.next?.text||''}},
    marks:id=>contro.marks?.()[id]?.length||0,wait:id=>window.FairCourseScore.holeWait(window.FairGame,id),grill:()=>!!club.book.outlets.grill?.owned,
    damage:id=>disasters.condition(id),wear:id=>away.left(id),scrapes:id=>(contro.divots?.()[id]?.length||0)+(contro.marks?.()[id]?.length||0),
    members:(n,label)=>marketing.lift(n,label),pull:()=>casino.crowd()*marketing.crowd()*upgrades.pull()*(venues.buzz()?1.15:1)});
  // CymFeed: posts about what really happened, with no effect on play (feed.js).
  feed=SIG?null:window.FairFeed.create(s,{time:m=>formatTime(m),save:()=>save(),heli:()=>venues.book.heli,starHere:()=>venues.starHere()});
  const post=(name,...a)=>{if(feed)try{feed[name](...a)}catch(e){console.error(e)}};
  const offers={
    school:{name:'High school golf fundraiser',from:'Athletic director',terms:'Reserve the course for 12 students tomorrow. Regular admissions close for the whole day. A sponsor pays the club $300 and donates $600 to the school.',label:'Reserve the course'},
    water:{name:'Water district agreement',from:'Water district',terms:'Earn $500 tomorrow for leaving the pond network alone. New water hazards cannot be built that day. Other construction and play continue.',label:'Sign the agreement'},
    wildlife:{name:'Dawn bird count',from:'Local bird society',terms:'Earn a $220 field-use fee tomorrow. Give the birders a quiet morning by delaying regular admissions until noon.',label:'Reserve the morning'},
    visitors:{name:'Weekend golf guide',from:'Visitor bureau',terms:'Spend $180 now to feature the course in tomorrow’s guide. More golfers will book the available tee times that day, subject to course capacity.',label:'Buy the listing',cost:180},
    charity:{name:'Charity scramble',from:'Bramble Lane Motors',terms:'Host a 9-hole charity scramble tomorrow for the county food bank. Twelve golfers play in teams of three alongside regular play. The sponsor pays the club $250 and donates $900.',label:'Host the scramble'}
  };
  const requests=s.requests ||= {offer:null,issued:s.day,booking:null,active:null,raised:0,last:'school',next:s.day+5,history:[]};
  const inbox=s.inbox ||= {messages:[],sequence:0,unlocked:false,low:false};
  function message(sender,text,action,popup=true){
    if(inbox.messages.some(m=>m.sender===sender&&m.text===text&&s.day-m.day<3))return;
    inbox.messages.unshift({id:++inbox.sequence,day:s.day,time:formatTime(),sender,text,action,popup,minute:s.minutes,read:false});
    if(inbox.messages.length>40)inbox.messages.pop();
  }
  function offerMessage(){
    const f=offers[requests.offer];
    message(f.from,f.name+'. '+f.terms,'notices');
  }
  function unlockBusiness(){
    if(SIG||!club.unlocked()||inbox.unlocked)return;
    inbox.unlocked=true;
    // A full-screen celebration (ui.js) waits for the player; the clock holds until it closes.
    s.nineCelebration={pending:true,day:s.day,award:0};
    message('Club manager','Nine holes are open. You can host tournaments, hire Maya to take snacks and drinks out to golfers, sign a sponsor for every tee and earn from snack huts.','operations');
    if(!requests.offer&&!requests.active&&!requests.booking){
      requests.offer='school';requests.issued=s.day;requests.last='school';requests.next=s.day+5;
    }
    if(requests.offer)offerMessage();
  }
  if(!club.unlocked()){
    requests.offer=null;
    if(requests.booking){const cost=offers[requests.booking.id]?.cost||0;if(cost){s.cash+=cost;s.expenses-=cost}requests.booking=null}
    if(requests.active!=='school'||!club.book.active)requests.active=null;
  }
  unlockBusiness();
  function namePending(){return !s.terrainPending&&!!s.namePending}
  function setName(value){
    const name=String(value||'').replace(/\s+/g,' ').trim().slice(0,50);
    if(!name)return false;
    s.name=name;s.namePending=false;s.logo={seed:Math.floor(Math.random()*2**31),kept:false};touch();save();
    try{window.FairTrack&&window.FairTrack.courseCreated()}catch{}
    return true;
  }
  // Club logo: only the seed is stored. A new name gets a fresh logo to approve.
  function logoPending(){return !s.terrainPending&&!namePending()&&!(s.logo&&s.logo.kept)}
  function setLogo(seed,kept=false){s.logo={seed:seed>>>0,kept};touch();save()}
  // Public or private is chosen once nine holes are open, right after the celebration.
  function charterPending(){return !s.terrainPending&&!namePending()&&!logoPending()&&!s.charter.mode&&s.holes.length>=9&&!celebrationPending()}
  // Member dues (private clubs): what they are now, when they can change next, and what a change would do.
  const DUES={min:10,max:60,wait:10};
  // What membership is heading for at these dues. The reasons are in marketing.js.
  function membersAt(dues){return marketing.members(dues)}
  function duesInfo(){
    const c=s.charter,next=Number.isFinite(c.duesDay)?c.duesDay+DUES.wait:0;
    return {...DUES,dues:c.dues,members:c.members,next,open:s.day>=next};
  }
  function setDues(value){
    const c=s.charter,info=duesInfo(),dues=A.clamp(Math.round(value),DUES.min,DUES.max);
    if(c.mode!=='private')return {error:'Only private clubs collect member dues.'};
    if(!info.open)return {error:'You can change dues again on day '+info.next+'.'};
    if(!Number.isFinite(dues)||dues===c.dues)return {error:'Dues are already '+money(c.dues)+'.'};
    const was=c.dues;c.dues=dues;c.duesDay=s.day;post('dues',was,dues);feedback.pricesChanged();
    note('Club committee','Member dues '+(dues>was?'went up':'came down')+' from '+money(was)+' to '+money(dues)+' a day, starting tomorrow morning.');
    touch();save();return {ok:true,was,dues,next:s.day+DUES.wait};
  }
  function memberDues(){
    const c=s.charter;
    if(c.mode!=='private'||c.paidDay===s.day)return;
    if(c.members)marketing.morning();else c.members=s.rescue?window.FairClubs.here.members:30;
    c.paidDay=s.day;earn(c.members*(c.dues-(lowered()?duesCredit():0)),'dues');
  }
  function chooseCharter(mode){
    if(!charterPending()||!['public','private'].includes(mode))return false;
    s.charter.mode=mode;s.charter.chosenDay=s.day;
    memberDues();try{window.FairTrack?.did('club_choice','charter',mode)}catch{}
    const text=mode==='private'?'Your private club is open. Daily member dues replace regular green fees. Members expect better scenery and paths.':'Your course stays public. Visitors keep paying green fees at check-in.';
    note('Club committee',text);touch();save();return true;
  }
  // Milestone celebrations beyond nine holes: the first hole you build (hole 4), the full 18
  // and a perfect 100 rating. Each shows once; saves already past one are marked so it never shows.
  s.celebrated ||= {hole4:s.holes.length>=4,eighteen:s.holes.length>=18,...(s.holes.length<9?{rating100:false,ratingPrimed:true}:{})};
  // Clubs already between five and eight holes when the early businesses arrived get their first pick on load.
  {const n=s.holes.length;s.celebrations ||= [];
    if(s.celebrated.firstBusiness===undefined){s.celebrated.firstBusiness=n>=5;if(n>=5&&n<9)s.celebrations.push({id:'firstBusiness',tier:'card',day:s.day})}
    s.celebrated.firstSponsor??=n>=6;s.celebrated.secondBusiness??=n>=7;s.celebrated.eightHoles??=n>=8;}
  // How much of the screen each moment takes: big ones take it all, cards pause briefly in the
  // middle, toasts slide in at the top without stopping play.
  const TIER={verdict:'card',starcoming:'toast',tvsoon:'toast',firstBusiness:'card',firstSponsor:'card',eightHoles:'card',secondBusiness:'toast',casino:'big',hole4:'big',eighteen:'big',thirtysix:'big',rating100:'big',thirteen:'card',twentyseven:'card',rating60:'card',rating80:'card',rating90:'card',whatsnext:'big',rescue:'big',rescued:'big',rescueJob:'toast',tournament:'card',vote:'card',unlocked:'toast',repaired:'toast',results:'toast',award:'toast',weekly:'toast',weeklyDone:'toast',paidoff:'toast',opened:'toast',upgraded:'toast',critic:'card',criticPass:'toast',campaign:'toast',ace:'card',
    firstHole:'toast',eagle:'toast',profit:'toast',visits100:'toast',visits1000:'toast',firstRepair:'toast',members50:'toast'};
  function celebrate(id,data={},{repeat=false}={}){
    if(SIG&&id!=='ace')return false;
    if(s.celebrated[id]&&!repeat)return false;
    s.celebrated[id]=true;s.celebrations.push({id,tier:TIER[id]||'big',day:s.day,...data});post('event',id,data);touch();save();return true;
  }
  // The rescue plan, the other clubs and the road to the casino (clubs.js).
  if(!SIG)clubs=window.FairClubs.create(s,{money,earn,spend,note,save:()=>{touch();save()},rating:()=>rating(),reviews:()=>feedback.book.history.length,nextLand:()=>nextLand(),casino:()=>casino,
    celebrate:(id,data,o)=>celebrate(id,data,o),courseRating:()=>{try{return s.holes.length>=9?window.FairCourseScore.calculate(window.FairGame).total:0}catch{return 0}}});
  const RATINGS=[60,80,90,100];
  // The rating lives in ui.js. A save's first reading after this update marks the thresholds it has already passed.
  function ratingReached(total){
    if(!Number.isFinite(total))return;
    if(total>(s.bestRating||0))s.bestRating=total;
    if(!s.celebrated.ratingPrimed){
      s.celebrated.ratingPrimed=true;
      for(const r of RATINGS)if(s.celebrated['rating'+r]===undefined)s.celebrated['rating'+r]=total>=r;
      save();return;
    }
    // A jump past several thresholds at once only celebrates the highest one.
    const top=[...RATINGS].reverse().find(r=>total>=r);if(!top||s.celebrated['rating'+top])return;
    for(const r of RATINGS)if(r<top)s.celebrated['rating'+r]=true;
    celebrate('rating'+top,top===100?{visits:s.totalVisits||0,days:Math.max(1,s.day-(s.ratingSince??s.day))}:{rating:top,next:RATINGS.find(x=>x>top)});
  }
  const assessmentTiers=[10000,20000,50000];
  const assessments=s.assessments ||= {active:null,last:null,nextDay:0};
  assessments.funds??={};
  // Approved assessments go straight into club funds. assessments.funds only tracks how much members
  // have raised toward each project, so later votes ask for the remainder. Older saves held that money
  // outside club funds, so it moves into club funds once.
  if(!assessments.inCash){
    const held=Object.values(assessments.funds).reduce((t,v)=>t+(v||0),0);
    if(held>0)s.cash+=held;
    assessments.inCash=true;
  }
  const projectFunds=id=>assessments.funds[id]||0;
  function assessmentProject(id){
    if(id==='land'){const next=nextLand();return {id,name:next?.name||'Buy the full property',cost:next?.cost||0,complete:!next,eligible:true}}
    if(!Object.hasOwn(A.amenities,id))return null;
    const amenity=A.amenities[id],status=amenityStatus(id);
    return {id,name:amenity.name,cost:amenity.cost,complete:status.owned,eligible:status.unlocked,requirement:status.requirement};
  }
  function assessmentOptions(id){
    const project=assessmentProject(id),remaining=project?.cost-projectFunds(id);
    if(!project||project.complete||!project.eligible||remaining<=0)return [];
    return [...assessmentTiers.filter(amount=>amount<remaining),remaining];
  }
  function assessmentProjects(){
    return ['land',...Object.keys(A.amenities).filter(id=>!A.amenities[id].campaign)].map(assessmentProject);
  }
  function projectAppeal(id){
    const sample=feedback.book.history.filter(r=>r.member).slice(-48);
    const hard=sample.length?sample.filter(r=>r.notes?.challenge==='hard').length/sample.length:0;
    const traffic=s.finished.length?s.finished[0].visits:s.visits;
    if(id==='land'){
      const demand=A.clamp(traffic/Math.max(1,s.charter.members),0,1);
      return {bonus:.09+demand*.17,reason:demand>=.65?'Heavy member play strengthens the case for nine more holes.':'Support rises as more members use the existing course.'};
    }
    if(id==='drivingRange')return {bonus:.14+hard*.16,reason:hard>=.25?'Members are finding the course challenging and want more practice.':'Members value having somewhere to warm up and practice.'};
    const appeal={
      bar:[.11,'Members value post-round refreshments.'],
      ballroom:[.07,'Members value space for receptions and private events.'],
      spa:[.04,'Members value a place to unwind after golf.'],
      lodge:[.05,'Members value accommodation for visiting guests.'],
      pool:[.10,'Members have been asking about a pool for years.'],
      courts:[.08,'Plenty of members play tennis or pickleball too.'],
      simulator:[.05,'Members like the idea of playing after dark.'],
      par3:[.06,'Members want somewhere to bring the kids.'],
      grandstand:[.03,'Some members would love to see the club on TV.'],
      helipad:[-.06,'Most members are not sure who this is for.']
    };
    const entry=Object.hasOwn(appeal,id)?appeal[id]:[0,''];
    return {bonus:entry[0],reason:entry[1]};
  }
  function assessmentSupport(id,amount,members=s.charter.members){
    const satisfaction=feedback.memberRating();
    const perMember=members?amount/members:0;
    const {bonus,reason}=projectAppeal(id);
    const support=A.clamp(.65+(satisfaction-4)*.66+bonus-perMember/2800,.02,.98);
    return {satisfaction,perMember,support,reason};
  }
  function proposeAssessment(id,amount){
    if(s.charter.mode!=='private'||!club.unlocked())return 'Only private clubs with nine open holes can call a vote.';
    if(assessments.active)return 'An assessment vote is already open.';
    if(s.day<assessments.nextDay)return 'The next vote can open on day '+assessments.nextDay+'.';
    if(!s.charter.members)return 'The club needs members before it can call a vote.';
    const project=assessmentProject(id);
    if(!assessmentOptions(id).includes(amount))return 'Choose an available project and amount.';
    assessments.active={project:id,name:project.name,amount,members:s.charter.members,closeDay:s.day+1};
    touch();save();return '';
  }
  function settleAssessment(){
    const ballot=assessments.active;
    if(!ballot||s.day<ballot.closeDay||s.charter.mode!=='private')return;
    const project=ballot.project?assessmentProject(ballot.project):null;
    assessments.active=null;
    if(ballot.project&&(!project||project.complete)){
      assessments.last={...ballot,cancelled:true};
      note('Membership committee','The vote for '+ballot.name+' was cancelled. The project is already complete.');
      return;
    }
    const {satisfaction,support}=assessmentSupport(ballot.project,ballot.amount,ballot.members);
    const yes=Math.round(support*ballot.members),no=ballot.members-yes,passed=yes>no;
    assessments.last={...ballot,yes,no,passed,satisfaction};
    assessments.nextDay=s.day+7;
    if(passed){
      earn(ballot.amount,'assessments');
      if(project)assessments.funds[project.id]=projectFunds(project.id)+ballot.amount;
    }
    const result=money(ballot.amount)+' assessment'+(project?' for '+project.name:'')+' '+(passed?'passed':'failed')+' with '+yes+' in favor and '+no+' opposed.';
    note('Membership committee',result);
    message('Membership committee',result,'operations',false);
    const cost=project?.cost;
    celebrate('vote',{passed,yes,no,amount:ballot.amount,name:!project?'the club':project.id==='land'?'more land':'the '+project.name.replace(/^The /,'').replace(/^./,x=>x.toLowerCase()),project:ballot.project||null,short:cost?Math.max(0,cost-s.cash):0,next:assessments.nextDay},{repeat:true});
  }
  function spendOnProject(id,cost){
    const reserved=Math.min(cost,projectFunds(id));
    if(reserved)assessments.funds[id]-=reserved;
    spend(cost);
    return reserved;
  }
  // Worksites: what's being built, how far along it is and when it opens. A facility opens at the same time of day it was
  // started, that many days later.
  const DAY=600,siteOf=kind=>Object.values(s.props).find(p=>p?.kind==='worksite'&&p.makes===kind)||null;
  const buildSpan=p=>p.kind==='casino'?{from:p.builtDay*DAY+(p.builtMinute||480),to:casino.opensOn()*DAY+1080}:{from:p.startDay*DAY+p.startMinute,to:(p.startDay+p.days)*DAY+p.startMinute};
  function buildProgress(p){const {from,to}=buildSpan(p);return A.clamp((s.day*DAY+s.minutes+A.clamp(elapsed,0,1)-from)/(to-from),0,1)}
  function buildLeft(p){
    const day=p.kind==='casino'?casino.opensOn():Number.isInteger(p.days)?p.startDay+p.days:Math.floor((buildSpan(p).to-480)/DAY),n=Math.max(0,day-s.day);
    return {day,days:n,short:n?n+(n===1?' day left':' days left'):'Opens today',long:n===0?'Opens later today':n===1?'Opens tomorrow':'Opens in '+n+' days, on day '+day};
  }
  const worksite=(kind,x,y,variant)=>({x,y,kind:'worksite',makes:kind,scale:1,variant,startDay:s.day,startMinute:s.minutes,days:buildTime(kind),...(away.book.super?{quick:true}:{})});
  // A superintendent runs new buildings 30% faster. Hiring or losing one partway changes only the work that's left.
  function buildTime(kind){const n=kind==='casino'?7:A.buildDays[kind];return !away.book.super?n:kind==='casino'?5:Math.round(n*7)/10}
  function paceBuilds(){
    let any=false;const quick=!!away.book.super;
    for(const p of Object.values(s.props)){
      const casinoSite=p?.kind==='casino'&&p.variant===1;if(p?.kind!=='worksite'&&!casinoSite||!!p.quick===quick)continue;
      any=true;if(quick)p.quick=true;else delete p.quick;
      if(casinoSite){p.days=buildTime('casino');continue}
      const now=s.day*DAY+s.minutes-480,days=buildTime(p.makes),start=Math.round(now-Math.max(0,now-(p.startDay*DAY+p.startMinute-480))*days/p.days);
      p.days=days;p.startDay=Math.floor(start/DAY);p.startMinute=start-p.startDay*DAY+480;
    }
    if(any)touch(true);return any;
  }
  function finishBuilds(){
    let any=paceBuilds();const opened=[];
    for(const [k,p] of Object.entries(s.props)){
      if(p?.kind!=='worksite'||(s.day-p.startDay)*DAY+s.minutes-p.startMinute<p.days*DAY)continue;
      any=true;s.props[k]={x:p.x,y:p.y,kind:p.makes,scale:1,variant:p.variant,builtDay:s.day,builtMinute:s.minutes};
      const name=A.tools[p.makes].name,small=!A.amenities[p.makes];
      note('Club architect',name+' is finished and open.');
      if(!small)opened.push(p.makes);
      celebrate('opened',{kind:p.makes,name,small,points:A.tools[p.makes].rating||0},{repeat:true});
    }
    if(upgrades.finish())any=true;
    if(any){
      touch(true);checkGoals();
      // After the map update, so the lodge's message knows which courses it just took over.
      // Openings are news, so they're on CymFeed. Only the two that change what you can do next get a message.
      for(const made of opened){const more=made==='grandstand'?' You can host the televised open now.':made==='lodge'?lodgeNews():'',text=A.tools[made].name+' is open.'+more;if(more)message('Club architect',text,'operations',false);else note('Club architect',text)}
      save();
    }
  }
  // What opening the lodge changes, once a course or a nine already sits closer to it than to the clubhouse.
  function lodgeNews(){
    const by=i=>s.holes[i]&&A.startBase(s.holes[i].tee).kind==='lodge',one=by(0),two=splitCourses()&&by(COURSE);
    const home=s.holes.filter(h=>A.comesHome(h)&&A.homeBase(h.pin).kind==='lodge').map(h=>h.id);
    return (one&&two?' Both courses start there now.':two?' The second course starts there now, since it’s closer to hole 19.':one?' Rounds start there now, since it’s closer to hole 1.':' Golfers will start there when a first tee is closer to it than to the clubhouse.')+
      (home.length?' Hole'+(home.length>1?'s ':' ')+home.join(' and ')+' finish'+(home.length>1?'':'es')+' beside it.':'');
  }
  function amenityStatus(kind){
    const a=A.amenities[kind];
    if(a.campaign)return casino.status();
    if(a.holes){
      const days=Number.isFinite(s.eighteenSince)?s.day-s.eighteenSince:0,holes=s.holes.length,open=holes>=a.holes&&days>=(a.days||0);
      const next=holes<a.holes?'Opens '+(a.days?a.days+' days after you have '+a.holes+' holes':'at '+a.holes+' holes')+'. '+holes+' of '+a.holes+' built so far':Math.min(days,a.days||0)+' of '+(a.days||0)+' days with 18 holes so far';
      return {unlocked:!!s.amenityUnlocks[kind]||open,owned:Object.values(s.props).some(p=>p&&(p.makes||p.kind)===kind),site:siteOf(kind),requirement:a.days?a.holes+' holes open for '+a.days+' days':a.holes+' holes',
        progress:Math.min(holes,a.holes)+'/'+a.holes+' holes'+(a.days?' · '+Math.min(days,a.days)+'/'+a.days+' days':''),next,share:a.days?Math.min(holes/a.holes,1)*.5+Math.min(days/a.days,1)*.5:Math.min(1,holes/a.holes)};
    }
    const unlocked=!!s.amenityUnlocks[kind]||(s.holes.length>=9&&((s.totalVisits||0)>=a.golfers||
      (s.charter.mode==='private'&&s.charter.members>=a.members)));
    const owned=Object.values(s.props).some(p=>p&&(p.makes||p.kind)===kind);
    return {unlocked,owned,site:siteOf(kind),requirement:'9 holes and '+a.golfers+' golfer arrivals or '+a.members+' private members',
      progress:s.holes.length+'/9 holes · '+s.totalVisits+'/'+a.golfers+' golfers · '+s.charter.members+'/'+a.members+' members',
      ...amenityProgress(a)};
  }
  // Plain progress toward unlocking a facility: one line for the player and a 0 to 1 share for the tile bar.
  function amenityProgress(a){
    const n=v=>Number(v||0).toLocaleString('en-US'),holes=s.holes.length,visits=s.totalVisits||0,members=s.charter.members||0;
    const golf=Math.min(1,visits/a.golfers),club=s.charter.mode==='private'?Math.min(1,members/a.members):0;
    const useMembers=club>golf;
    const count=useMembers?n(members)+' of '+n(a.members)+' members':n(visits)+' of '+n(a.golfers)+' golfers';
    const share=Math.min(holes/9,Math.max(golf,club));
    if(holes<9)return {share,next:'Opens at 9 holes and '+n(a.golfers)+' golfers'+(s.charter.mode==='private'?' or '+n(a.members)+' members':'')+'. '+holes+' of 9 holes built so far'};
    return {share,next:count+' so far'+(useMembers?'':(s.charter.mode==='private'?' (or '+n(a.members)+' members)':''))};
  }
  function refreshAmenityUnlocks(){
    const unlocked=[];
    for(const [kind,a] of Object.entries(A.amenities)){
      if(a.campaign||s.amenityUnlocks[kind]||!amenityStatus(kind).unlocked)continue;
      s.amenityUnlocks[kind]=true;
      unlocked.push(a.name);
    }
    if(unlocked.length)message('Club architect','Now available in Scenery: '+unlocked.join(', ')+'. Review costs and requirements in Clubhouse.','operations',false);
    if(unlocked.length)celebrate('unlocked',{names:unlocked.length>2?unlocked.slice(0,2).join(', ')+' and more':unlocked.join(' and '),many:unlocked.length>1},{repeat:true});
  }
  function amenityIncome(){
    if(!club.unlocked())return;
    for(const p of Object.values(s.props)){
      const a=p&&A.amenities[p.kind];if(!a||a.venue)continue;
      const income=settles(p);
      if(income){earn(income,'amenities');venues.record(p.kind,income)}
    }
  }
  const facilityDemand=()=>Math.max(s.visits,s.charter.mode==='private'?s.charter.members:0);
  // What one of the original facilities pays when the day closes, going by the day so far.
  function settles(p){
    const a=A.amenities[p.kind],quality=A.clamp(rating()/4,.5,1),fraction=p.builtDay===s.day?A.clamp((1080-p.builtMinute)/600,0,1):1;
    const now=upgrades.now(p.kind);
    return Math.round(Math.min(now.cap,facilityDemand())*now.rate*upgrades.bonus(p.kind)*quality*fraction*(p.kind==='bar'?contro.barFactor():1));
  }
  function reviewAlert(r){
    if(!r||!['hungry','clips','trees','long','cross','same','pathgap','easy','hard','price'].includes(r.reason))return;
    const family=r.reason==='hungry'?'food':['clips','trees'].includes(r.reason)?'trees':['easy','hard'].includes(r.reason)?'challenge':r.reason==='price'?'price':'layout';
    const families=inbox.reviewFamilies ||= {};
    if(inbox.lastReviewDay===s.day||s.day-(families[family]??-10)<7)return;
    const key=r.hole+'-'+r.reason, sent=inbox.reviewDays ||= {};
    if(s.day-(sent[key]??-10)<3)return;
    const golfers=new Set(feedback.book.history.slice(-30).filter(v=>v.day>=s.day-1&&v.hole===r.hole&&v.reason===r.reason).map(v=>v.guest));
    if(golfers.size<4)return;
    sent[key]=s.day;families[family]=s.day;inbox.lastReviewDay=s.day;
    message('Head professional','Hole '+r.hole+' · '+golfers.size+' golfers flagged the same issue. “'+feedback.quote(r)+'”','hole-'+r.hole);
  }
  function checkFunds(){
    const cost=upkeep();
    if(!inbox.low&&s.cash<cost){inbox.low=true;message('Club manager','Funds are below one day of upkeep ('+money(cost)+'). Review your green fee and spending.','operations')}
    else if(s.cash>=cost*1.25)inbox.low=false;
  }
  function recordRequest(message){
    requests.history.unshift({day:s.day,message});requests.history.length=Math.min(5,requests.history.length);
    note('Club noticeboard',message);
  }
  function decideRequest(id,day,accept){
    if(!club.unlocked())return club.lockMessage;
    if(!requests.offer||requests.offer!==id||requests.issued!==day)return 'This request has expired.';
    const f=offers[id];
    if(accept&&(id==='school'||id==='charity')&&club.book.active)return 'Finish the current tournament before booking this event.';
    if(accept&&(id==='school'||id==='charity')&&club.book.tv)return 'Channel 19 has the course. Book this after the televised open.';
    if(accept&&id==='charity'&&s.holes.length<9)return 'Open nine holes to host the scramble.';
    if(accept&&(id==='school'||id==='charity'&&disasters.story()?.answer)&&disasters.book.active?.closures.length)return 'Reopen the damaged hole before reserving the course.';
    if(accept&&s.cash<(f.cost||0))return 'The listing needs '+money(f.cost)+'.';
    if(accept){if(f.cost)spend(f.cost);requests.booking={id,day:s.day+1}}
    recordRequest(f.name+(accept?' booked for day '+(s.day+1)+'.':' declined.'));
    requests.offer=null;touch();save();return '';
  }
  // ---------- A hole's flag and route during a disaster (incident-plans.js) ----------
  // The hole keeps its own flag, line and yardage in h.temp until restore() puts them back.
  function holeWork(id){
    const h=s.holes.find(h=>h.id===id),keep=()=>{h.temp??={pin:{...h.pin},points:h.points?h.points.map(p=>[...p]):null,yards:h.yards}};
    const changed=()=>{feedback.invalidate();const r=s.round;if(r&&s.holes[r.hole]===h&&r.status==='aim')recommend()},measure=line=>Math.max(1,Math.round(h.temp.yards+lineYards(line)-lineYards(h.temp.points?h.temp.points.map(([x,y])=>({x,y})):[h.tee,h.temp.pin])));
    return {
      pin(p,green){keep();h.home={...h.temp.pin};h.pin={x:p.x,y:p.y};if(h.points)h.points=[...h.points.slice(0,-1),[p.x,p.y]];if(green)s.tempGreen={x:p.x,y:p.y,hole:id};h.yards=measure(holeLine(h));changed()},
      route(points){keep();h.points=points;h.yards=measure(holeLine(h));changed()},
      restore(){if(!h?.temp)return;h.pin={...h.temp.pin};if(h.temp.points)h.points=h.temp.points;else delete h.points;h.yards=h.temp.yards;delete h.temp;delete h.home;delete s.tempGreen;changed()},
      // The detour becomes the hole: mowed, measured and with a par of its own.
      adopt(){
        const line=holeLine(h);delete h.temp;h.yards=Math.round(lineYards(line));h.par=h.yards<226?3:h.yards<440?4:5;if(line.length===3){const turn=turnOf(line[0],line[1],line[2]);if(Math.abs(turn)>=20)h.dogleg=turn>0?'right':'left'}
        h.fairwayCuts||={};for(let y=Math.floor(Math.min(...line.map(p=>p.y))-2);y<=Math.max(...line.map(p=>p.y))+2;y++)for(let x=Math.floor(Math.min(...line.map(p=>p.x))-2);x<=Math.max(...line.map(p=>p.x))+2;x++){
          const p={x:x+.5,y:y+.5},k=A.key(p.x,p.y);if(lineGap(p,line)>=1.3||A.distance(p,h.tee)<1.6||!canBuild(p.x,p.y)||!['rough','fringe','fescue','heather'].includes(A.material(s,p.x,p.y)))continue;h.fairwayCuts[k]=s.tiles[k]??null;s.tiles[k]='fairway';if(lineGap(p,line)<.9)s.props[k]=null;
        }
        if(s.holeStats)delete s.holeStats[id];changed();
      },
      // Takes the fallen tree out for good. wide also mows where it stood.
      fell(tree,wide){
        if(!tree)return;s.props[A.key(tree.x,tree.y)]=null;if(!wide)return;h.fairwayCuts||={};
        for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const p={x:Math.floor(tree.x)+i+.5,y:Math.floor(tree.y)+j+.5},k=A.key(p.x,p.y);if(A.distance(p,tree)<1.9&&canBuild(p.x,p.y)&&['rough','fringe','fescue','heather'].includes(A.material(s,p.x,p.y))){h.fairwayCuts[k]=s.tiles[k]??null;s.tiles[k]='fairway';if(A.distance(p,tree)<1.2)s.props[k]=null}}
        changed();
      }
    };
  }
  // ---------- Booked events and a closed hole (incident-story.js) ----------
  const EVENT_PAY={school:{club:300,cause:600},charity:{club:250,cause:900}},EVENT_HOLES=9,EVENT_AT=540,PAUSE_AT=600;
  // The hole a disaster has closed, or 0.
  const storyHole=()=>disasters.book.active?.closures[0]||0;
  // A postponed event waits for the first morning with every hole open.
  function bookingDue(){const b=requests.booking;return !!b&&(b.postponed?!disasters.book.active?.closures.length:b.day===s.day)}
  function eventToday(hole){const b=requests.booking;return b&&EVENT_PAY[b.id]&&bookingDue()&&hole<=EVENT_HOLES?{id:b.id,name:offers[b.id].name,at:EVENT_AT}:null}
  // Sponsors pay by the hole when an event loses one.
  function eventPay(id,open=EVENT_HOLES){const p=EVENT_PAY[id],cut=n=>open<EVENT_HOLES?Math.round(n*open/EVENT_HOLES/10)*10:n;return {club:cut(p.club),cause:cut(p.cause)}}
  function startBooked(){
    const id=requests.booking.id,gone=storyHole(),short=gone&&gone<=EVENT_HOLES;requests.booking=null;requests.active=id;
    const route=gone&&EVENT_PAY[id]?Array.from({length:EVENT_HOLES},(_,i)=>i).filter(i=>s.holes[i].id!==gone):undefined,pay=EVENT_PAY[id]&&eventPay(id,short?route.length:EVENT_HOLES),over=short?' over '+route.length+' holes':'';
    if(id==='school'){
      earn(pay.club);requests.raised+=pay.cause;club.schoolTournament(route);
      recordRequest('School fundraiser'+over+': '+money(pay.cause)+' for the school, '+money(pay.club)+' for the club. Member play resumes tomorrow.');
    }else if(id==='charity'){
      const r=club.charityScramble(route);
      if(r?.ok){earn(pay.club);requests.charity=(requests.charity||0)+pay.cause;recordRequest('Charity scramble teed off'+over+': '+money(pay.cause)+' for the county food bank, '+money(pay.club)+' for the club.')}
      else{requests.active=null;recordRequest('The charity scramble was called off: '+(r?.error||'the course wasn’t ready')+'.')}
    }else if(id==='water')earn(500);
    else if(id==='wildlife')earn(220);
  }
  // The green fee golfers pay on the course with the closed hole, once Gus has been told to lower it.
  function shortCourse(){const id=storyHole();if(!id)return null;const start=splitCourses()&&id>COURSE?COURSE:0,total=courseEnd(start)+1-start;return {start,total,open:total-1}}
  const lowered=()=>disasters.story()?.answer==='fee'&&!!storyHole();
  function cutFee(){const c=shortCourse();return c?Math.max(1,Math.round(s.fee*c.open/c.total)):s.fee}
  function feeOn(start){return lowered()&&shortCourse().start===start?cutFee():s.fee}
  const closedLoss=()=>disasters.book.active?.closures.length?Math.min(.45,1/s.holes.length):0;
  const duesCredit=()=>{const c=shortCourse();return c?Math.max(1,Math.round(s.charter.dues/c.total)):0};
  const paused=()=>{const t=disasters.story();return t?.answer==='pause'&&t.answered===s.day};
  // Everything the announcement and the follow-up quote, from the club as it stands.
  function incidentFacts(){
    const a=disasters.book.active;if(!a)return null;
    const c=shortCourse()||(()=>{const start=splitCourses()&&a.hole>COURSE?COURSE:0,total=courseEnd(start)+1-start;return {start,total,open:total-1}})(),days=(s.finished||[]).filter(d=>d.day<s.day).slice(0,5),avg=days.length?days.reduce((n,d)=>n+(d.receipts?.green||0),0)/days.length:0;
    const b=requests.booking,ev=b&&EVENT_PAY[b.id]&&a.hole<=EVENT_HOLES?b:null;
    return {...c,priv:s.charter.mode==='private',fee:s.fee,cut:Math.max(1,Math.round(s.fee*c.open/c.total)),members:s.charter.members||0,credit:Math.max(1,Math.round(s.charter.dues/c.total)),
      green:avg,share:c.total/s.holes.length,early:(PAUSE_AT-FIRST_TEE)/(LAST_TEE-FIRST_TEE),pauseAt:formatTime(PAUSE_AT),day:s.day,ready:a.repair&&!a.filled?s.day+a.repair.daysLeft:null,
      event:ev?{id:ev.id,name:offers[ev.id].name,day:ev.day,today:bookingDue(),at:formatTime(EVENT_AT),full:eventPay(ev.id),short:eventPay(ev.id,EVENT_HOLES-1),holes:EVENT_HOLES-1}:null};
  }
  // The second choice. Everything it changes happens here, once, and is saved with it.
  function answerIncident(id){
    const a=disasters.book.active,t=disasters.story(),hole=a?.hole,priv=s.charter.mode==='private',b=requests.booking;
    if(!a||!t)return 'This has already been decided.';
    const credit=priv&&id==='fee'?duesCredit()*s.charter.members:0,error=disasters.answer(id);if(error)return error;
    try{window.FairTrack?.did('club_choice',a.id+'_followup',id)}catch{}
    note('Grounds crew','Hole '+hole+': '+window.FairIncidentStory.record(t.choice)+', then '+window.FairIncidentStory.record(id,priv)+'.');
    if(id==='shorten'&&b){b.at=EVENT_AT}
    else if(id==='postpone'&&b){b.postponed=true;recordRequest(offers[b.id].name+' postponed until hole '+hole+' reopens.')}
    else if(b&&bookingDue()){if(id==='late')b.at=window.FairIncidentPlans.LATE;else startBooked()}
    if(credit){spend(credit);marketing.lift(2,'The dues credit')}
    feedback.pricesChanged();bookTeeTime();touch(true);save();return '';
  }
  function requestDay(){
    if(requests.active)recordRequest(offers[requests.active].name+' complete.');
    requests.active=null;
    if(requests.offer){recordRequest(offers[requests.offer].name+' expired.');requests.offer=null}
    if(requests.booking&&bookingDue()&&!disasters.followPending())startBooked();
    if(club.unlocked()&&s.day>=requests.next&&!requests.active&&!requests.booking){
      const options=Object.keys(offers).filter(k=>k!==requests.last&&(k!=='school'||!club.book.active&&!club.book.tv)&&(k!=='charity'||(s.holes.length>=9&&!club.book.active&&!club.book.tv)));
      const id=options[Math.floor(A.hash(s.day,s.nextGuest,83)*options.length)];
      requests.offer=id;requests.last=id;requests.issued=s.day;offerMessage();
      requests.next=s.day+4+Math.floor(A.hash(s.day,s.totalVisits,51)*4);
    }
    save();
  }
  function startTerrain(choice){
    if(!s.terrainPending)return false;
    const terrain=A.chooseTerrain(choice,s.mapSeed);
    if(!terrain)return false;
    s.terrain=terrain;
    s.terrainPending=false;
    s.dunes=true;
    A.configureLandscape(s.mapSeed,terrain,{dunes:true});
    s.elevation=A.generatedElevations();
    refreshPracticeGreen();
    touch(true);
    save();
    return true;
  }
  let resetting=false;
  function startOver(){
    // Block autosave so nothing writes the old club back before the reload.
    resetting=true;
    try{localStorage.removeItem(SAVE);localStorage.removeItem('cymgolf-onboarding-v1')}catch{}
    location.reload();
  }
  function save(){
    if(resetting)return true;
    if(SIG)return saveOk=SIG.save(s);
    if(s.away&&!checkingAway)s.away.seen=Date.now();
    try{localStorage.setItem(SAVE,JSON.stringify(s));saveOk=true}catch{saveOk=false}
    return saveOk;
  }
  function touch(map=false){
    changed++;
    if(!map)return;
    revision++;feedback.invalidate();for(const listener of mapListeners)listener(map===true?null:map);
  }
  function onMapChange(listener){mapListeners.add(listener);return ()=>mapListeners.delete(listener)}
  function nextLand(){
    const tier=LAND_TIERS.find(t=>t.size>s.landSize);
    if(!tier)return null;
    const b=A.estates[tier.size];
    return {...tier,width:b.width,height:b.height};
  }
  function expandLand(){
    const next=nextLand();
    if(!next||s.cash<next.cost)return false;
    spendOnProject('land',next.cost);note('Land office','Bought the '+next.width+' × '+next.height+' '+next.label.toLowerCase()+' for '+money(next.cost)+'.');
    const first=s.landSize<=18&&next.size>18;
    s.landSize=next.size;A.openGrounds(next.size);
    // The land for a second course is generated when it's bought. Ground the club already owned stays as it is.
    if(first){
      A.configureLandscape(s.mapSeed,s.terrain,{dunes:!!s.dunes});
      if(s.mapSeed){
        const old=A.estates[18],wide=A.generatedElevations();
        for(const [k,z] of Object.entries(wide)){const [x,y]=k.split(',').map(Number);if(z&&(x<old.minX-1||y<old.minY-1||x>old.maxX+1||y>old.maxY+1))s.elevation[k]=z}
      }
    }
    touch(true);save();return true;
  }
  // A cart path is one smoothed line, so changing a tile can shift it a few tiles away.
  // A trap's rim depends on tiles up to two away (sandMaterial in world.js).
  function sandBeside(x,y){for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(s.tiles[A.key(x+i,y+j)]==='bunker')return true;return false}
  function tileRegion(x,y,reach=1){
    const i=Math.floor(x),j=Math.floor(y);return {minX:i-reach,minY:j-reach,maxX:i+1+reach,maxY:j+1+reach};
  }
  function spend(amount,category){
    s.cash-=amount;s.expenses+=amount;
    if(category==='repair')s.disasterRepairExpenses=(s.disasterRepairExpenses||0)+amount;
  }
  function earn(amount,source='other'){s.cash+=amount;s.income+=amount;s.revenue+=amount;club.receipt(amount,source)}
  function note(name,text){s.log.unshift({name,text});s.log=s.log.slice(0,10)}
  // Scenery easter eggs (play/eggs.js): a small payout, and the flying saucer hopping to a nearby open spot.
  function eggEarn(amount,why){if(!(amount>0))return;earn(Math.round(amount),'other');if(why)note('Clubhouse',why);touch();save()}
  function moveProp(from,to){
    const k=A.key(from.x,from.y),p=s.props[k],x=Math.floor(to.x)+.5,y=Math.floor(to.y)+.5,nk=A.key(x,y);
    if(!p||nk===k||s.props[nk]||A.props(s).some(q=>Math.abs(q.x-x)<.6&&Math.abs(q.y-y)<.6))return false;
    if(!A.valid(x,y)||A.houseArea(x,y)||A.protectedArea(s,x,y)||A.amenityAt(s,x,y)||A.practiceGreenAt(s,x,y))return false;
    if(!['rough','fescue','heather','fringe'].includes(A.material(s,x,y)))return false;
    // A landmark that counts toward the rating only hops to a spot where it still counts.
    const points=()=>window.FairCourseScore?.attractions(window.FairGame).points||0,before=points();
    delete s.props[k];s.props[nk]={...p,x,y};
    if(points()<before){delete s.props[nk];s.props[k]=p;return false}
    touch(true);save();return true;
  }
  function upkeep(){
    const improvements=Object.entries(s.props).filter(([,v])=>v&&v.kind!=='worksite');
    return (s.charter.mode==='private'?182:62)+(s.marshal?.hired?marshalWages:0)+club.wages()+upgrades.wages()+away.wages()+disasters.premium()+s.holes.length*26+Math.ceil(Object.keys(s.tiles).length*.24)+improvements.reduce((a,[,p])=>a+(A.amenities[p.kind]?upgrades.upkeep(p.kind):p.kind==='kiosk'?6:1),0);
  }
  function rating(){return feedback.rating()}
  const goals=[
    {text:'Open a fourth hole',target:4,stat:'holes',reward:1200},
    {text:'Welcome 25 golfers',target:25,stat:'totalVisits',reward:1800},
    {text:'Open six holes',target:6,stat:'holes',reward:2400},
    {text:'Finish a round yourself',target:1,stat:'personal',reward:900},
    {text:'Build a nine-hole course',target:9,stat:'holes',reward:4000},
    {text:'Welcome 100 golfers',target:100,stat:'totalVisits',reward:5000},
    {text:'Open all 18 holes',target:18,stat:'holes',reward:10000}
  ];
  // Which milestones have paid. Older saves kept a count, back when they had to be finished in order.
  if(!Array.isArray(s.goalsDone))s.goalsDone=goals.slice(0,s.milestones||0).map(g=>g.text);
  const goalDone=g=>s.goalsDone.includes(g.text);
  const honors=[
    ['snackRoute','Put a reachable snack hut on two hole routes',2,450,()=>feedback.survey.holes().filter(h=>h.hasStop).length],
    ['cartPath','Give two holes a connected cart path along at least half their route',2,600,()=>feedback.survey.holes().filter(h=>h.sidePath>=.5).length],
    ['landmarks','Get landmark mentions on three different holes',3,750,()=>new Set(feedback.book.history.filter(r=>r.notes?.landmark).map(r=>r.hole)).size],
    ['challenge','Have five different golfers call the challenge fair',5,650,()=>new Set(feedback.book.history.filter(r=>r.notes?.challenge==='fair').map(r=>r.guest)).size],
    ['birdie','Beat par yourself on three different holes',3,900,()=>s.holes.filter(h=>s.best[h.id]<h.par).length],
    ['cartSales','Make ten snack and drink sales from Maya',10,750,()=>club.book.outlets.cart.units],
    ['grillMeals','Serve 20 clubhouse grill meals',20,950,()=>club.book.outlets.grill.units],
    ['shopSales','Sell 15 items in the pro shop',15,850,()=>club.book.outlets.shop.units],
    ['tournament','Finish a tournament',1,1200,()=>club.book.history.length],
    ['fundraiser','Raise $600 for the local school',600,1000,()=>requests.raised],
    ['nearHome','Finish hole 9 or 18 near the clubhouse',1,1500,()=>s.holes.some(h=>h.id<=18&&A.comesHome(h))?1:0],
    ['threeOpen','Run three club businesses at once',3,2500,()=>Object.values(club.book.outlets).filter(o=>o.owned&&o.trading).length],
    ['sigPrize','Win a prize at a signature course',1,2500,()=>signaturePrizes()],
    ['rated70','Reach a course rating of 70',70,3000,()=>s.bestRating],
    ['bigDay','Clear $2,000 from operations in one day',2000,3000,()=>Math.max(0,...s.finished.map(d=>Math.round((d.operatingIncome||0)-(d.operatingCost||0)))),true],
    ['following',()=>s.charter.mode==='private'?'Reach 50 members':'Welcome 500 golfers',()=>s.charter.mode==='private'?50:500,4000,()=>s.charter.mode==='private'?s.charter.members:s.totalVisits],
    ['underPar','Break par over a full round at your club',1,5000,()=>s.history.some(r=>!r.single&&r.scores?.length>=9&&r.total<r.par)?1:0],
    ['allFive','Build all five of the original facilities',5,10000,()=>['bar','drivingRange','ballroom','spa','lodge'].filter(k=>Object.values(s.props).some(p=>p?.kind===k)).length],
    ['rated85','Reach a course rating of 85',85,10000,()=>s.bestRating],
    ['televised','Host a televised open',1,12000,()=>club.book.history.some(e=>e.kind==='televised')?1:0],
    ['firstAward','Win an award from The Back Nine Review',1,3000,()=>upgrades.book.best||0],
    ['threeTop','Give three facilities both of their upgrades',3,15000,()=>window.FairUpgrades.KINDS.filter(k=>k!=='grill'&&upgrades.level(k)===2).length],
    ['fiveAwards','Hold five awards at once',5,20000,()=>upgrades.book.best||0],
    ['secondCourse','Open a second course at 27 holes',27,12000,()=>s.holes.length],
    ['thirtySix','Open all 36 holes',36,20000,()=>s.holes.length],
    ['casino','Open the casino',1,10000,()=>s.casino?.openDay?1:0]
  ];
  const earned=s.clubHonors ||= {};
  const errands=SIG?null:window.FairObjectives.create(s,{revision:()=>revision,outlets:()=>club.book.outlets,prizes:()=>signaturePrizes(),upgraded:()=>window.FairUpgrades.KINDS.filter(k=>upgrades.level(k)>0).length});
  // Things the player does that leave no other trace, counted for the objectives.
  function tally(id,n){const t=s.tally ||= {};t[id]=n==null?(t[id]||0)+1:Math.max(t[id]||0,n);goalsNow()}
  function goalsNow(){if(!SIG){checkGoals();touch()}}
  const errand=g=>({...g,now:true,value:earned[g.id]?g.target:Math.min(g.read()||0,g.target),done:!!earned[g.id]});
  // Signature courses are their own page, so this can't change while the club is open.
  let prizes=null;const signaturePrizes=()=>prizes??=window.FairSignature?.won?.()||0;
  function milestone(g){
    const value=g.stat==='holes'?s.holes.length:g.stat==='personal'?s.personalRounds||0:s[g.stat];
    return {...g,value:Math.min(value,g.target)};
  }
  function honor([id,text,target,reward,read,cash]){
    if(typeof text==='function')text=text();if(typeof target==='function')target=target();
    return {id,money:!!cash,text,target,reward,value:earned[id]?target:Math.min(read()||0,target),done:!!earned[id]};
  }
  function objectives(){
    return [...(s.holes.length>=9||s.charter.mode?[{text:"Choose public access or private membership",value:s.charter.mode?1:0,target:1,reward:0,done:!!s.charter.mode}]:[]),...goals.map(g=>({...milestone(g),group:g.stat==='personal'?'play':g.stat==='holes'?'build':'run',done:goalDone(g)})),...honors.map(h=>({...honor(h),group:window.FairObjectives.groupOf(h[0])})),...(errands?.list||[]).map(errand)];
  }
  function goal(){
    const show=tv?.goal();if(show)return show;
    const plan=clubs?.goal();if(plan)return plan;
    const week=weekly.current();if(week&&!week.done)return week;
    const step=goals.find(g=>!goalDone(g));if(step)return milestone(step);
    // After the milestones, a different one each day: the nearest few hands-on ones first, then the long ones.
    const open=(errands?.list||[]).filter(g=>!earned[g.id]).map(errand),near=open.sort((a,b)=>a.reward-b.reward).slice(0,6);
    if(near.length)return near[s.day%near.length];
    const next=honors.find(([id])=>!earned[id]);return next?honor(next):null;
  }
  function checkGoals(){
    if(SIG)return 0;
    if(s.holes.length>=18&&!Number.isFinite(s.eighteenSince))s.eighteenSince=s.day;
    refreshAmenityUnlocks();clubs?.check();
    if(s.holes.length>=9&&!Number.isFinite(s.ratingSince)){s.ratingSince=s.day;try{window.FairCourseScore?.snapshot?.(window.FairGame,{opening:true})}catch(e){console.error(e)}}
    let award=0;const won=[],ids=[];
    function credit(g){
      won.push(g.text);
      s.pendingAwards=(s.pendingAwards||0)+g.reward;
      note('Club committee',g.text+' complete. Club award '+money(g.reward)+'.');
    }
    for(const step of goals){
      if(goalDone(step))continue;
      const g=milestone(step);if(g.value<g.target)continue;
      s.goalsDone.push(step.text);ids.push(step.stat+'_'+step.target);credit(g);
    }
    // Still kept as a count of the ones finished in a row, for an older copy of the game reading this save.
    s.milestones=goals.findIndex(g=>!goalDone(g));if(s.milestones<0)s.milestones=goals.length;
    for(const item of honors){
      if(earned[item[0]])continue;
      const g=honor(item);if(g.value<g.target)continue;
      earned[g.id]=true;ids.push(g.id);credit(g);
    }
    // The smaller ones pay on the spot, even before nine holes.
    const quick=[];let paid=0;
    for(const g of errands?.list||[]){if(earned[g.id]||(g.read()||0)<g.target)continue;earned[g.id]=true;ids.push(g.id);quick.push(g.text);paid+=g.reward;note('Club committee',g.text+' complete. Club award '+money(g.reward)+'.')}
    try{window.FairTrack?.objectives(ids)}catch{}
    if(paid){earn(paid);celebrate('award',{amount:paid,names:quick},{repeat:true})}
    if(club.unlocked()&&s.pendingAwards){award=s.pendingAwards;s.pendingAwards=0;earn(award);if(s.nineCelebration?.pending)s.nineCelebration.award+=award;else if(won.length)celebrate('award',{amount:award,names:won},{repeat:true})}
    return award;
  }
  // Hands over part of the award that's being held for nine holes (Gus's lessons).
  function advanceAward(amount){
    if(club.unlocked())return 0;
    const paid=Math.min(amount,s.pendingAwards||0);if(!paid)return 0;
    s.pendingAwards-=paid;earn(paid);note('Club committee','An early '+money(paid)+' from your nine-hole award.');touch();save();return paid;
  }
  function entry(pos){
    const k=A.key(pos.x,pos.y);
    return {key:k,tile:s.tiles[k]??null,hasProp:Object.hasOwn(s.props,k),prop:s.props[k]??null,bridge:!!s.bridges[k],pot:!!s.pots?.[k]};
  }
  function canBuild(x,y){
    return A.valid(x,y)&&!A.oceanAt(x,y)&&!A.protectedArea(s,x,y);
  }
  function tileCost(kind,x,y){
    return kind==='path'&&A.material(s,x,y)==='water'?BRIDGE_COST:A.tools[kind].cost;
  }
  function pathQuote(x,y,size=1){
    let cost=0,bridges=0,tiles=0;
    for(const p of A.brushCells(x,y,size)){
      if(!canBuild(p.x,p.y))continue;
      const surface=A.material(s,p.x,p.y);
      const k=A.key(p.x,p.y),prop=Object.hasOwn(s.props,k)?s.props[k]:A.baseProps[k];
      if(surface==='path'&&!prop)continue;
      tiles++;if(surface==='water')bridges++;cost+=tileCost('path',p.x,p.y);
    }
    return {cost,bridges,tiles};
  }
  function place(kind,x,y,group){
    const tool=A.tools[kind]; x=Math.floor(x)+.5;y=Math.floor(y)+.5;
    const existingAmenity=A.amenityAt(s,x,y);
    if(existingAmenity?.kind==='casino'&&kind==='erase'&&casino.book.phase==='open')return {error:'The casino is open. You can sell it from the Clubhouse, under Casino.'};
    if(kind==='mow')return mowTile(x,y,group);
    if(existingAmenity&&kind==='erase'){x=existingAmenity.x;y=existingAmenity.y}
    if(!tool || !A.valid(x,y))return {error:'Choose a tile inside the course.'};
    if(A.oceanAt(x,y))return {error:'The ocean is outside the buildable shore.'};
    if(disasters.at({x,y}))return {error:'The grounds crew has marked this tile for disaster repair.'};
    if(A.protectedArea(s,x,y)&&!(kind==='erase'&&existingAmenity))return {error:'This space belongs to a tee, green, or the clubhouse.'};
    if(!A.toolAllowed(s.terrain,kind))return {error:A.toolName(s.terrain,kind)+' doesn’t grow in '+(A.terrains[s.terrain]?.name||'this landscape')+'.'};
    if(['fairway','green'].includes(kind)&&steepDune(x,y))return {error:'This dune face is too steep for '+kind+'. Build in the valley, or use Level ground first.'};
    const k=A.key(x,y), surface=A.material(s,x,y), existing=Object.hasOwn(s.props,k)?s.props[k]:A.baseProps[k];
    const amenity=A.amenities[kind];
    if(amenity){
      const status=amenityStatus(kind);
      if(amenity.campaign){const no=status.owned?'':casino.placeError(x,y);if(no)return {error:no}}
      else if(!status.unlocked)return {error:'Unlock '+tool.name+' with '+status.requirement+'.'};
      if(status.owned)return {error:'Your club already has '+tool.name+'.'};
      const cells=A.amenityCells(kind,x,y);
      if(cells.some(p=>!A.valid(p.x,p.y)||disasters.at(p)||A.protectedArea(s,p.x,p.y)||['water','green','tee'].includes(A.material(s,p.x,p.y))))return {error:'Find '+amenity.width+' × '+amenity.height+' dry tiles clear of tees, greens, the clubhouse and other amenities.'};
      const needed=amenity.campaign?0:tool.cost;
      if(s.cash<needed)return {error:'You need '+money(needed)+' in club funds to build '+tool.name+'.'};
      for(const p of cells){
        const id=A.key(p.x,p.y);group.seen.add(id);group.entries.push(entry(p));s.props[id]=null;
      }
      s.props[k]=amenity.campaign?{x,y,kind,scale:1,variant:1,builtDay:s.day,builtMinute:s.minutes}:worksite(kind,x,y,0);
      try{window.FairTrack?.did('facility_built',kind)}catch{}
      s.amenityUnlocks[kind]=true;group.cost+=needed;
      const reserved=needed?spendOnProject(kind,needed):0;
      if(reserved)group.projectRefunds[kind]=reserved;
      touch(true);return {ok:true};
    }
    if(tool.prize&&Object.entries(s.props).some(([q,p])=>p?.kind===kind&&q!==k))return {error:'You only have one '+tool.name.toLowerCase()+'. Clear it first if you want to move it.'};
    if(group.seen.has(k))return {skip:true};
    if(['hill','valley','level'].includes(kind))return sculpt(kind,x,y,group,tool.cost);
    if(kind==='water'&&requests.active==='water')return {error:'The water district agreement bars new ponds today.'};
    const terrain=tool.tab==='terrain'&&!tool.prop, clear=kind==='erase';
    if(!terrain&&!clear&&surface==='water'&&!['waterfall','duckling','reeds'].includes(kind))return {error:'Scenery needs dry ground.'};
    // Overgrown ground that already is what the player picked still needs cutting back.
    if(((terrain&&surface===kind)||(clear&&surface==='rough'))&&!existing&&!(kind==='pot'&&s.pots?.[k])&&away.wearAt({x,y})>.02)return mowTile(x,y,group);
    if((kind==='pot'&&s.pots?.[k]&&!existing)||(terrain&&surface===kind&&!existing)||(clear&&!existing&&surface==='rough')||(!terrain&&(existing?.makes||existing?.kind)===kind))return {skip:true};
    // Clearing scenery the club bought is free and gives back 30% of its price, so
    // moving it means clearing it here and building it again somewhere else.
    // Amenity buildings count too. Generated trees and rocks were free, so no refund.
    const made=existing?.makes||existing?.kind,was=made&&A.tools[made],bought=clear&&Object.hasOwn(s.props,k)&&was&&(was.tab==='scenery'||was.prop||A.amenities[made])&&existing.kind!=='erase';
    const refund=bought&&!A.amenities[existing.kind]?.campaign?Math.round((was.cost+(A.amenities[existing.kind]?upgrades.invested(existing.kind,existing):0))*SCENERY_REFUND):0;
    const cost=bought?0:tileCost(kind,x,y);
    if(s.cash<cost)return {error:'You need '+money(cost)+(kind==='path'&&surface==='water'?' to build a bridge tile.':' to build this tile.')};
    group.seen.add(k);group.entries.push(entry({x,y}));group.cost+=cost;
    if(refund){group.refund=(group.refund||0)+refund;group.refunded=(group.refunded||[]).concat(made)}
    if(terrain||clear){
      const wasBridge=!!s.bridges[k];
      if(kind==='path'&&(surface==='water'||wasBridge))s.bridges[k]=true;else delete s.bridges[k];
      // A pot bunker is bunker sand plus a pot flag, so everything that knows bunkers still works.
      s.tiles[k]=clear?(wasBridge?'water':'rough'):kind==='pot'?'bunker':kind;s.props[k]=null;
      if(kind==='pot')(s.pots ||= {})[k]=true;else if(s.pots)delete s.pots[k];
    }
    else {const v=Math.floor(A.hash(x|0,y|0,25)*8);s.props[k]=A.buildDays[kind]?worksite(kind,x,y,v):{x,y,kind,scale:1,variant:v};if(A.buildDays[kind])try{window.FairTrack?.did('facility_built',kind)}catch{}}
    away.mow(x,y);
    spend(cost);if(refund)earn(refund,'other');touch(tileRegion(x,y,kind==='path'||group.entries[group.entries.length-1].tile==='path'?5:sandBeside(x,y)||group.entries[group.entries.length-1].tile==='bunker'?3:1));return {ok:true,refund};
  }
  // Cutting back one overgrown tile. The hole's number comes back when that finishes it.
  function mowTile(x,y,group){
    if(!A.valid(x,y)||disasters.at({x,y})||!(away.wearAt({x,y})>.02))return {skip:true};
    const cost=A.tools.mow.cost;if(s.cash<cost)return {error:'You need '+money(cost)+' to clear this tile.'};
    const hole=away.holeAt(x,y),done=away.mow(x,y);
    spend(cost);group.mown=(group.mown||0)+1;group.mownHole=hole;if(done)(group.cleared ||= []).push(done);
    touch(tileRegion(x,y,1));return {ok:true,mown:true};
  }
  function sculpt(kind,x,y,group,cost){
    if(s.cash<cost)return {error:'You need '+money(cost)+' to sculpt here.'};
    const edits=[];
    for(let j=Math.floor(y)-2;j<=Math.ceil(y)+2;j++)for(let i=Math.floor(x)-2;i<=Math.ceil(x)+2;i++){
      const weight=1-Math.hypot(i-x,j-y)/2.8;
      if(weight<=0||disasters.at({x:i,y:j})||!A.valid(i-1,j-1)||!A.valid(i+1,j+1)||A.houseArea(i,j))continue;
      const key=A.key(i,j),old=s.elevation[key]||0,step=2.8*weight;
      const target=kind==='level'?Math.sign(old)*Math.max(0,Math.abs(old)-step):old+(kind==='hill'?step:-step);
      const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>s.elevation[A.key(i+dx,j+dy)]||0);
      const next=Math.round(A.clamp(target,Math.max(-12,...neighbors.map(h=>h-2.4)),Math.min(12,...neighbors.map(h=>h+2.4)))*100)/100;
      if(next!==old)edits.push({key,old,next});
    }
    if(!edits.length)return {skip:true};
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(A.valid(x+i,y+j))away.mow(x+i,y+j);
    group.seen.add(A.key(x,y));
    for(const {key,old,next} of edits){
      if(!Object.hasOwn(group.heights,key))group.heights[key]=old;
      if(next)s.elevation[key]=next;else delete s.elevation[key];
    }
    group.cost+=cost;spend(cost);
    touch({minX:x-5,minY:y-5,maxX:x+5,maxY:y+5});return {ok:true};
  }
  const SCENERY_REFUND=.3;
  function beginEdit(){return {cost:0,refund:0,entries:[],heights:{},projectRefunds:{},seen:new Set()}}
  function endEdit(group){
    if(group?.mown&&!group.entries.length&&!Object.keys(group.heights).length){try{window.FairTrack&&window.FairTrack.active('edit')}catch{}checkGoals();save();touch();return}
    if(!group||(!group.entries.length&&!Object.keys(group.heights).length))return;
    try{window.FairTrack&&window.FairTrack.active('edit')}catch{}
    s.undo.push({cost:group.cost,refund:group.refund||0,entries:group.entries,heights:group.heights,projectRefunds:group.projectRefunds,day:s.day});s.undo=s.undo.slice(-12);if(refreshPracticeGreen())touch(true);checkGoals();save();touch();
  }
  function undo(){
    // An upgrade paid for since then would go with the building.
    const top=s.undo[s.undo.length-1];if(top?.entries.some(e=>{const p=s.props[e.key];return p&&A.amenities[p.kind]&&p.kind!=='casino'&&(p.up||p.variant)&&e.prop?.kind!==p.kind}))return 'That facility has been upgraded since, so this edit can’t be undone.';
    const last=s.undo.pop();if(!last)return 'There are no landscape edits to undo.';
    for(const e of last.entries){
      if(e.tile===null)delete s.tiles[e.key];else s.tiles[e.key]=e.tile;
      if(e.hasProp)s.props[e.key]=e.prop;else delete s.props[e.key];
      if(e.bridge)s.bridges[e.key]=true;else delete s.bridges[e.key];
      if(e.pot)(s.pots ||= {})[e.key]=true;else if(s.pots)delete s.pots[e.key];
    }
    for(const [id,amount] of Object.entries(last.projectRefunds||{}))assessments.funds[id]=projectFunds(id)+amount;
    s.cash+=last.cost;
    // Undoing a clear takes back the scenery refund it paid.
    if(last.refund){s.cash-=last.refund;s.income=Math.max(0,s.income-last.refund);s.revenue=Math.max(0,(s.revenue||0)-last.refund);club.receipt(-last.refund,'other')}
    if((last.day??s.day)===s.day)s.expenses=Math.max(0,s.expenses-last.cost);
    else {s.income+=last.cost;club.receipt(last.cost,'other')}
    for(const [k,z] of Object.entries(last.heights||{})){if(z)s.elevation[k]=z;else delete s.elevation[k]}
    const cells=last.entries.map(e=>e.key.split(',').map(Number));
    if(refreshPracticeGreen()||Object.keys(last.heights||{}).length)touch(true);else touch({minX:Math.min(...cells.map(p=>p[0]))-5,minY:Math.min(...cells.map(p=>p[1]))-5,
      maxX:6+Math.max(...cells.map(p=>p[0])),maxY:6+Math.max(...cells.map(p=>p[1]))});
    save();const net=last.cost-(last.refund||0);return 'Last edit undone. '+(net>=0?money(net)+' refunded to club funds.':money(-net)+' scenery refund returned.');
  }
  // On the links, dunes decide where turf can go: tees, greens and fairways
  // need the low corridors or ground the player has leveled.
  const DUNE_SLOPE_LIMIT=1.7;
  function steepDune(x,y){return s.terrain==='links'&&A.slopeAt(s,x,y)>DUNE_SLOPE_LIMIT}
  function validEndpoint(x,y,index=-1){
    if(!A.valid(x,y)||!A.valid(x-1,y-1)||!A.valid(x+1,y+1))return 'Choose a spot a little farther inside the property.';
    if(disasters.at({x,y}))return 'Choose a spot outside the affected area.';
    if(A.houseArea(x,y)||A.practiceGreenAt(s,x,y)||s.holes.some((h,i)=>i!==index&&Math.min(A.distance(h.pin,{x,y}),A.distance(h.tee,{x,y}))<2.2))return 'Give the clubhouse and existing holes a little room.';
    if(['water','bunker'].includes(A.material(s,x,y)))return 'Choose grass for your tee and pin.';
    if(steepDune(x,y))return 'That dune face is too steep for a tee or green. Build in a valley between the dunes, or use Level ground first.';
    return '';
  }
  // The one set of routing rules. The routing panel calls this on every edit to show the green check,
  // the correction and whether Confirm route is enabled; makeHole calls it again before building.
  // Distances are compared in whole yards, the same numbers the player sees.
  const MIN_HOLE_YD=95,MIN_PAST_BEND_YD=60;
  function checkHole(tee,pin,index=-1,bend=null){
    const old=s.holes[index],redo=!!old;
    if(index!==-1&&!old)return {error:'Choose an existing hole.'};
    if(redo&&disasters.book.active?.hole===old.id)return {error:'Repair this hole before rerouting it.'};
    if(redo&&(s.round||club.book.active))return {error:'Finish the round or tournament before rerouting.'};
    const price=redo?350:HOLE_COST;
    if(!redo&&s.landSize<MAX_HOLES&&s.holes.length>=s.landSize)return {error:'Expand the grounds to open hole '+(s.holes.length+1)+'.'};
    if(!redo&&s.holes.length>=MAX_HOLES)return {error:'All '+MAX_HOLES+' holes are open.'};
    const line=bend?[tee,bend,pin]:[tee,pin],yards=Math.round(lineYards(line));
    const out=(error,fix,kind)=>({error,fix:fix||error,kind,yards,price});
    const tp=validEndpoint(tee.x,tee.y,index);if(tp)return out(tp,tp,'tee');
    const pp=validEndpoint(pin.x,pin.y,index);if(pp)return out(pp,pp,'pin');
    let turn=0;
    if(bend){
      const bendProblem=validBend(tee,bend);if(bendProblem)return out(bendProblem,bendProblem,'bend');
      const past=Math.round(A.distance(bend,pin)*A.YARDS);
      if(past<MIN_PAST_BEND_YD)return out('Set the pin at least 60 yards past the bend.','Move the flag at least '+(MIN_PAST_BEND_YD-past)+' yd farther past the bend.','short');
      turn=turnOf(tee,bend,pin);
      if(Math.abs(turn)<20)return out('That is nearly straight. Move the flag farther to one side, or build the hole straight.','Nearly straight. Move the flag farther to one side, or turn Dogleg off.','turn');
      if(Math.abs(turn)>110)return out('That turn is too sharp for golfers. Swing the flag back toward the tee side.','Too sharp a turn. Swing the flag back toward the tee side.','turn');
    }
    if(yards<MIN_HOLE_YD)return out('Set the pin at least 95 yards from the tee.','Move the flag at least '+(MIN_HOLE_YD-yards)+' yd farther from the tee.','short');
    if(s.cash<price)return out('This construction costs '+money(price)+'.','This hole costs '+money(price)+'. Earn a little more first.','cash');
    return {ok:true,yards,par:yards<226?3:yards<440?4:5,turn,line,price};
  }
  // Hole ratings: the last HOLE_KEEP scores on each hole (golfers and the player), reset
  // when a hole is rerouted. Hole handicaps rank the 18 holes by average score over par
  // once every hole has HOLE_MIN scores: odd numbers on the front nine, even on the back.
  const HOLE_KEEP=60,HOLE_MIN=8,HOLE_SHOW=3;
  function recordHoleScore(hole,strokes){
    if(!hole||!Number.isFinite(strokes)||strokes<1)return;
    const book=(s.holeStats ||= {}),list=(book[hole.id] ||= []);
    list.push(Math.round(strokes));if(list.length>HOLE_KEEP)list.splice(0,list.length-HOLE_KEEP);
  }
  // What a hole of this length usually plays to against par. It fills in for scores a hole doesn't have yet.
  const usual=r=>r.par===3?(r.yards-190)*.006:r.par===4?(r.yards-355)*.0075:(r.yards-520)*.006;
  function holeRatings(){
    const rows=s.holes.map((h,i)=>{
      const list=s.holeStats?.[h.id]||[],n=list.length,avg=n?list.reduce((a,v)=>a+v,0)/n:null;
      return {id:h.id,index:i,par:h.par,yards:h.yards,n,sum:n?avg-h.par:0,avg:n>=HOLE_SHOW?avg:null,diff:n>=HOLE_SHOW?avg-h.par:null,hcp:null};
    });
    const eighteen=rows.length>=18,first=rows.slice(0,18),short=first.filter(r=>r.n<HOLE_MIN);
    const ready=eighteen,settled=eighteen&&!short.length;
    // The second course is ranked on its own once all 18 of its holes have enough scores.
    const back=rows.slice(18,36),late=back.length===18?back.filter(r=>r.n<HOLE_MIN):[];
    if(ready){
      const hard=r=>r.n>=HOLE_MIN?r.sum:(r.sum*r.n+usual(r)*(HOLE_MIN-r.n))/HOLE_MIN;
      const rank=(list,start)=>[...list].sort((a,b)=>hard(b)-hard(a)||b.yards-a.yards||a.index-b.index).forEach((r,k)=>{r.hcp=start+k*2});
      rank(first.slice(0,9),1);rank(first.slice(9,18),2);
      if(back.length===18){rank(back.slice(0,9),1);rank(back.slice(9),2)}
    }
    return {rows,ready,eighteen,second:back.length>0,settled:settled&&!late.length,secondReady:back.length===18,need:HOLE_MIN,shown:HOLE_SHOW,waiting:short.length+late.length,keep:HOLE_KEEP};
  }
  function makeHole(tee,pin,index=-1,bend=null){
    const check=checkHole(tee,pin,index,bend);
    if(!check.ok)return {error:check.error};
    const old=s.holes[index],redo=!!old,price=check.price,turn=check.turn,line=check.line;
    const yards=check.yards,par=check.par,id=redo?old.id:s.holes.length+1;
    const h={id,name:redo?old.name:holeNames[(id-4)%holeNames.length],tee,pin,yards,par,rerouted:redo};
    if(bend){h.points=line.map(p=>[p.x,p.y]);h.dogleg=turn>0?'right':'left'}
    if(redo){
      for(const [k,prior] of Object.entries(old.fairwayCuts||{})){
        if(s.tiles[k]!=='fairway')continue;
        if(prior===null)delete s.tiles[k];else s.tiles[k]=prior;
      }
      if(s.rescue&&s.away?.wear)delete s.away.wear[id];
      s.holes[index]=h;delete s.best[id];if(s.holeStats)delete s.holeStats[id];
    }
    h.fairwayCuts={};
    const area=A.bounds,xs=line.map(p=>p.x),ys=line.map(p=>p.y);
    const region={minX:Math.max(area.minX,Math.floor(Math.min(...xs)-2)),maxX:Math.min(area.maxX,Math.ceil(Math.max(...xs)+2)),
      minY:Math.max(area.minY,Math.floor(Math.min(...ys)-2)),maxY:Math.min(area.maxY,Math.ceil(Math.max(...ys)+2))};
    for(let j=region.minY;j<region.maxY;j++)for(let i=region.minX;i<region.maxX;i++){
      const x=i+.5,y=j+.5;
      if(lineGap({x,y},line)>=1.35||!canBuild(x,y))continue;
      const k=A.key(x,y),mat=A.material(s,x,y);
      // On the links a new hole is mowed through the long grass and loose natural sand down its middle.
      const mow=['rough','fringe'].includes(mat)||(s.terrain==='links'&&(['fescue','heather'].includes(mat)||(mat==='bunker'&&!s.tiles[k]&&lineGap({x,y},line)<1))&&!A.pinSurface(x,y,h));
      if(mow){h.fairwayCuts[k]=s.tiles[k]??null;s.tiles[k]='fairway'}
      if(mat!=='water')s.props[k]=null;
    }
    for(const pt of [tee,pin]){
      for(let j=Math.floor(pt.y)-1;j<=Math.ceil(pt.y)+1;j++)for(let i=Math.floor(pt.x)-1;i<=Math.ceil(pt.x)+1;i++){
        if(A.pinSurface(i+.5,j+.5,h))s.props[A.key(i,j)]=null;
      }
    }
    if(!redo)s.holes.push(h);
    else for(const g of s.guests.filter(g=>g.hole===index)){
      g.score=Math.max(0,g.score-g.swings-(g.fieldNotes?.penalties||0));
      delete g.pendingShotRemark;delete g.shotMoment;
      Object.assign(g,{x:tee.x,y:tee.y,priorX:tee.x,priorY:tee.y,ball:{...tee},swings:0,phase:'ready',sunk:false,pickedUp:false,fieldNotes:null,travel:null,from:null,to:null,landing:null,wait:2});
    }
    post('built',h,redo);
    if(!redo&&s.holes.length===4)celebrate('hole4',{hole:h.id,yards:h.yards,par:h.par,fee:s.feeGrows&&s.fee===FAIR_FEE[3]?FAIR_FEE[4]:0});
    if(!redo&&s.holes.length===13)celebrate('thirteen',{hole:h.id,yards:s.holes.reduce((a,x)=>a+x.yards,0)});
    if(!redo&&s.holes.length===18)celebrate('eighteen',{yards:s.holes.reduce((a,x)=>a+x.yards,0),par:s.holes.reduce((a,x)=>a+x.par,0),holes:s.holes.map(x=>({id:x.id,par:x.par,yards:x.yards}))});
    if(!redo&&s.holes.length===SECOND_COURSE_OPENS){celebrate('twentyseven',{});note('Clubhouse','The second course has its own tee sheet now. It starts from the '+A.startBase(s.holes[COURSE].tee).name+'.')}
    if(!redo&&s.holes.length===MAX_HOLES){const back=s.holes.slice(COURSE);celebrate('thirtysix',{yards:back.reduce((a,x)=>a+x.yards,0),par:back.reduce((a,x)=>a+x.par,0),holes:back.map(x=>({id:x.id,par:x.par,yards:x.yards}))})}
    // A fee that was right for the old course moves up with it. One the player set themselves stays put.
    let feeStep=null;
    if(!redo&&s.feeGrows&&s.holes.length<=9){
      const was=FAIR_FEE[Math.max(3,s.holes.length-1)],now=fairFee(),moved=s.fee===was&&now>was;
      if(moved){s.fee=now;feedback.pricesChanged()}
      feeStep={from:was,to:now,moved,fee:s.fee};
    }
    if(!redo&&s.holes.length===5)celebrate('firstBusiness',{});
    if(!redo&&s.holes.length===6)celebrate('firstSponsor',{});
    if(!redo&&s.holes.length===7){celebrate('secondBusiness',{both:!club.book.firstBusiness,first:club.book.firstBusiness||null});message('Club manager',(club.book.firstBusiness?(club.book.firstBusiness==='shop'?'The clubhouse grill':'The pro shop'):'Both the pro shop and the clubhouse grill')+' can open now. Set it up in Club operations.','operations',false)}
    if(!redo&&s.holes.length===8)celebrate('eightHoles',{});
    unlockBusiness();s.undo=[];spend(price);const award=checkGoals();
    touch(refreshPracticeGreen()||redo?true:region);save();
    try{window.FairTrack&&window.FairTrack.active('hole');window.FairTrack&&window.FairTrack.holes(s.holes.length);if(!redo)window.FairTrack?.did('hole_built')}catch{}
    return {ok:true,h,award,fee:feeStep};
  }
  // What golfers will happily pay on a short course. New clubs start low and each hole up to nine adds a few
  // dollars; clubs from before December 27, 2026 keep the flat $28 they started with.
  function growing(){return !!s.feeGrows&&s.holes.length<9}
  function fairFee(){return s.feeGrows?FAIR_FEE[Math.min(9,Math.max(3,s.holes.length))]:28}
  function setFee(fee){
    s.fee=A.clamp(Math.round(fee),8,100);feedback.pricesChanged();save();touch();
  }
  function thought(g){return chatter.live(g)||feedback.thought(g)}
  // A hole's line of play: tee, any bends, then the pin.
  function holeLine(h){return h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin]}
  function segmentGap(p,a,b){
    const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?A.clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/len,0,1):0;
    return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
  }
  function lineGap(p,line){let best=Infinity;for(let i=1;i<line.length;i++)best=Math.min(best,segmentGap(p,line[i-1],line[i]));return best}
  // On a bent hole, aim at the pin only if the straight shot stays over the fairway.
  // Otherwise aim at the farthest point down the fairway that is clear.
  function holeTarget(h,ball){
    const line=holeLine(h);if(line.length<3)return h.pin;
    const clear=q=>{
      const n=Math.ceil(A.distance(ball,q)/.5);
      for(let i=1;i<n;i++){const t=i/n;if(lineGap({x:ball.x+(q.x-ball.x)*t,y:ball.y+(q.y-ball.y)*t},line)>1.7)return false}
      return true;
    };
    if(clear(h.pin))return h.pin;
    let seg=1,best=Infinity;
    for(let i=1;i<line.length;i++){const gap=segmentGap(ball,line[i-1],line[i]);if(gap<best-.01){best=gap;seg=i}}
    for(let i=line.length-2;i>=seg;i--)if(A.distance(ball,line[i])>1&&clear(line[i]))return line[i];
    return A.distance(ball,line[seg])>1?line[seg]:h.pin;
  }
  function lineYards(line){let d=0;for(let i=1;i<line.length;i++)d+=A.distance(line[i-1],line[i]);return d*A.YARDS}
  // Things worth knowing about a legal route before it's built. They never block it: the same crossings and
  // walks count in the rating's layout score later, so the player hears about them while the flag still moves.
  const LONG_HOLE_YD=650,LONG_WALK=6;
  function routeNotes(tee,pin,index=-1,bend=null){
    const line=bend?[tee,bend,pin]:[tee,pin],yards=Math.round(lineYards(line)),at=index<0?s.holes.length:index;
    const notes=[],crosses=[],points=[],lineOf=h=>h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin];
    s.holes.forEach((h,j)=>{
      if(j===at)return;const o=lineOf(h);let hit=null;
      for(let i=1;i<line.length;i++)for(let k=1;k<o.length;k++)hit=hit||window.FairSurvey.crossing(line[i-1],line[i],o[k-1],o[k]);
      if(hit){crosses.push(h.id);points.push(hit)}
    });
    if(yards>LONG_HOLE_YD)notes.push({kind:'long',text:'Very long. Most par 5s stop around 600 yd.'});
    if(crosses.length)notes.push({kind:'cross',text:'Crosses hole'+(crosses.length===1?' ':'s ')+(crosses.length>1?crosses.slice(0,-1).join(', ')+' and ':'')+crosses.at(-1)+'.'});
    const before=s.holes[at-1],after=index>=0?s.holes[at+1]:null,own=splitCourses()&&at===COURSE;
    const walk=(a,b)=>A.distance(a,b)>LONG_WALK?Math.round(A.distance(a,b)*A.YARDS):0;
    const here=before&&!own?walk(before.pin,tee):0,on=after&&!(splitCourses()&&at+1===COURSE)?walk(pin,after.tee):0;
    if(here)notes.push({kind:'walk',text:here+' yd walk from hole '+before.id+'’s green.'});
    if(on)notes.push({kind:'walk',text:on+' yd walk on to hole '+after.id+'.'});
    // Every ninth hole can come home to the clubhouse or the lodge. Good news, so it's kept apart from the warnings.
    const id=at+1,home=id%9===0&&A.homeYards(pin)<=A.HOME_YD?{id,yards:A.homeYards(pin),at:A.homeName(pin),points:id<=18?2:0}:null;
    return {yards,notes,crosses,points,home};
  }
  function turnOf(tee,bend,pin){
    const a=Math.atan2(bend.y-tee.y,bend.x-tee.x),b=Math.atan2(pin.y-bend.y,pin.x-bend.x);
    let turn=(b-a)*180/Math.PI;while(turn>180)turn-=360;while(turn<-180)turn+=360;return turn;
  }
  function validBend(tee,bend){
    if(!A.valid(bend.x,bend.y))return 'Choose a bend inside the property outline.';
    if(['water'].includes(A.material(s,bend.x,bend.y)))return 'Put the bend on dry ground so the fairway can turn there.';
    if(A.distance(tee,bend)*A.YARDS<100)return 'Put the bend at least 100 yards from the tee.';
    return '';
  }
  function guestClub(ball,pin,lie=A.material(s,ball.x,ball.y)){
    const yards=A.distance(ball,pin)*A.YARDS;
    if(lie==='green'||yards<20)return 'putter';
    if(lie==='bunker'||lie==='pot'||yards<85)return 'wedge';
    return yards>170&&!['rough','bush','fescue','heather','bunker','pot'].includes(lie)?'driver':'iron';
  }
  const marshal=s.marshal ||= {hired:false,actions:0,status:'Watching for backups'};
  contro=window.FairControversy.create(s,{money,spend,note,message,save:()=>save(),regulars,drivingRange:()=>drivingRange(),unlocked:()=>club.unlocked(),
    marshal:()=>marshal,reviews:()=>feedback.book.history,firstTee:()=>s.holes[0]?{x:s.holes[0].tee.x,y:s.holes[0].tee.y}:{x:0,y:0},
    lessons:()=>club.book.outlets.lessons,hasSpa:()=>Object.values(s.props).some(p=>p?.kind==='spa'),
    disasterActive:()=>!!disasters.book.active,lastDisasterDay:()=>{const d=[disasters.book.active?.day,...disasters.book.history.map(h=>h.day)].filter(Number.isFinite);return d.length?Math.max(...d):null},
    grillOpen:()=>!!club.book.outlets.grill.trading&&club.unlocked(),grillPrice:()=>club.book.outlets.grill.price,sellMeal:()=>{const o=club.book.outlets.grill;if(!o.trading)return false;earn(o.price,'grill');spend(club.outlets.grill.supply);o.sales+=o.price;o.units++;o.todayUnits++;return true},
    earn:(n,key)=>earn(n,key),eventToday:()=>!!club.book.active||requests.active==='school',cartsOut:()=>!!club.book.outlets.rental.trading,
    usedBays:()=>new Set([...s.guests.filter(g=>g.practice).map(g=>g.practice.bay),...contro.teamNow().map(t=>t.bay)]),place:kind=>{const p=Object.values(s.props).find(p=>p?.kind===kind);return p?{x:p.x,y:p.y}:A.HOUSE},barTaken:()=>venues.book.last?.bar||0,hasBar:()=>Object.values(s.props).some(p=>p?.kind==='bar'),fed:g=>feedback.serveSnack(g,'turn'),
    disasterPending:()=>disasterAlertPending(),celebrationPending:()=>celebrationPending(),charterPending:()=>charterPending()});
  const marshalCost=650,marshalWages=35;
  const teeOrder=g=>g.teeOrder??g.teeGroup??g.id;
  const gameMinute=()=>s.day*1440+s.minutes;
  // Golfers move in steps, two to a game minute, so a hole takes about as long as it does in real life (January 1, 2027;
  // one step a minute had a par 4 taking half an hour). Everything else at the club still runs once a minute.
  const STEPS=2,STEP_RATE=1.77;let beat=0;
  function hireMarshal(){
    if(!club.unlocked())return 'Open nine holes before hiring a marshal.';
    if(marshal.hired)return 'The course marshal is already on duty.';
    if(s.cash<marshalCost)return 'The club needs '+money(marshalCost)+' to hire a marshal.';
    spend(marshalCost);marshal.hired=true;marshal.status='Watching for backups';
    touch();save();return '';
  }
  function guestShotDistance(g,hole,lie,style,roll){
    const distance=A.distance(g.ball,hole.pin);
    const reach=lie==='pot'?2:lie==='bunker'?2.8:lie==='bush'?3:lie==='heather'?3.4:lie==='fescue'?4:lie==='rough'?4.8:7.5;
    return distance<1.35?distance:Math.min(distance*(.68+roll*.24),
      reach*slopeFactor(g.ball,hole.pin)*style.range*(.8+roll*.4));
  }
  function groupReach(group,hole){
    const distances=group.filter(g=>g.swings===0).map(g=>{
      const lie=lieAt(g.ball);
      return guestShotDistance(g,hole,lie,feedback.profile(g),1);
    });
    return Math.max(0,...distances)+1;
  }
  const groupHole=g=>g.teeGroup+':'+g.hole;
  function aheadOf(g,reach,hole){
    return s.guests.filter(other=>other.hole===g.hole&&!other.homeward&&other.teeGroup!==g.teeGroup&&
      teeOrder(other)<teeOrder(g)&&A.distance(other,hole.tee)<=reach);
  }
  function marshalCourse(){
    if(!marshal.hired||s.minutes%2)return;
    const now=gameMinute();
    if(now<(marshal.nextCheck||0))return;
    const rules=contro.marshalRules();
    const waiting=s.guests.filter(g=>!g.star&&g.teeGroup!=null&&g.teeHold==='clearance'&&now-(g.teeWaitingSince??now)>=rules.threshold)
      .sort((a,b)=>(s.holes[b.hole]?.id===rules.focus)-(s.holes[a.hole]?.id===rules.focus));
    for(const golfer of waiting){
      const hole=s.holes[golfer.hole];
      const group=s.guests.filter(g=>g.teeGroup===golfer.teeGroup&&g.hole===golfer.hole);
      const blockers=aheadOf(golfer,groupReach(group,hole),hole).sort((a,b)=>teeOrder(b)-teeOrder(a));
      const ahead=blockers[0];
      if(!ahead)continue;
      const slower=s.guests.filter(g=>ahead.teeGroup!=null?g.teeGroup===ahead.teeGroup:g.id===ahead.id);
      if(slower.some(g=>now<(g.marshalRetry||0)))continue;
      const bothAtTee=[...group,...slower].every(g=>g.hole===golfer.hole&&g.phase==='ready'&&g.swings===0);
      const faster=group[0].lastHoleMinutes!=null&&slower[0].lastHoleMinutes!=null&&
        group[0].lastHoleMinutes+4<slower[0].lastHoleMinutes;
      const canPass=ahead.teeGroup!=null&&bothAtTee&&faster;
      if(canPass){
        const early=teeOrder(ahead),late=teeOrder(golfer);
        for(const g of group){g.teeOrder=early;g.marshalRemark='The marshal waved our group through.';g.marshalRemarkUntil=now+8}
        for(const g of slower){g.teeOrder=late;g.marshalRemark='We’re letting the group behind us play through.';g.marshalRemarkUntil=now+8}
      }else{
        const playingAhead=blockers.find(g=>g.swings>0&&g.phase!=='regroup');
        if(!playingAhead)continue;
        const activeGroup=s.guests.filter(g=>playingAhead.teeGroup!=null?g.teeGroup===playingAhead.teeGroup:g.id===playingAhead.id);
        if(activeGroup.some(g=>now<(g.marshalRetry||0)))continue;
        for(const g of activeGroup){
          g.marshalRetry=now+rules.retry;
          g.marshalPaceUntil=now+25;g.marshalRemark='The marshal asked us to pick up the pace.';g.marshalRemarkUntil=now+8;
        }
      }
      for(const g of slower)g.marshalRetry=now+rules.retry;
      marshal.nextCheck=now+rules.interval;marshal.actions++;
      marshal.status='Hole '+hole.id+' · '+(canPass?'Waved a faster group through':'Asked the group ahead to pick up the pace');
      marshal.spot={x:hole.tee.x-.9,y:hole.tee.y+.9,until:now+10};
      return;
    }
  }
  // Ready golf: the next player can hit once the last ball is well on its way, not only once it has stopped.
  const READY_GOLF=3;
  // Golfers head in after a finished hole when there isn't light for another. The day ends at 6 PM.
  const DAY_END=1080,LAST_LIGHT=15,LAST_TEE=1000;
  const lightFor=g=>DAY_END-s.minutes>=Math.max(LAST_LIGHT,(g.lastHoleMinutes||0)+3);
  function teeHold(g,hole){
    if(g.teeGroup==null||g.swings!==0)return '';
    const group=s.guests.filter(other=>other.teeGroup===g.teeGroup);
    if(group.some(other=>other.hole<g.hole||(other.hole===g.hole&&(other.phase==='transfer'||other.phase.startsWith('range')||other.phase.startsWith('putt')))))return 'group';
    if(group.some(other=>other.id<g.id&&other.hole===g.hole&&
      (other.swings===0||(other.swings===1&&other.phase==='shot'&&other.wait>READY_GOLF))))return 'turn';

    return aheadOf(g,groupReach(group.filter(other=>other.hole===g.hole),hole),hole).length?'clearance':'';
  }
  const splitCourses=()=>s.holes.length>=SECOND_COURSE_OPENS;
  const courseEnd=index=>splitCourses()&&index<COURSE?COURSE-1:s.holes.length-1;
  // The 9th green by the clubhouse or the lodge: golfers with holes still to play can grab lunch from the grill.
  function turnStop(g,hole){
    if(!g.eventId&&!A.comesHome(hole)&&g.hole<courseEnd(g.hole))contro.turnBar(g);
    if(g.eventId||!A.comesHome(hole)||g.hole>=courseEnd(g.hole))return;
    // The turn window may have its own hours (the 4:01 hot dog in stories.js).
    const window=contro.atTurn(g),ate=!g.fieldNotes?.bought&&(window===true?club.atTurn(g):window==='cold');contro.turned(g,ate);
    if(ate){feedback.serveSnack(g,'turn');g.turnMeal=true}
    g.turnTalk={until:gameMinute()+16,ate};
  }
  function nextHole(g,next){
    if(g.star)return visits.next(g);
    if(next===null)return false;
    if(!g.eventId){
      const end=courseEnd(g.hole);
      if(next>end||!lightFor(g)||(g.stopAfter!=null&&next>g.stopAfter))return false;
      next=disasters.openIndex(next,end);
    }
    if(next<0||next>=s.holes.length)return false;
    const played=s.holes[g.hole];g.hole=next;regulars.nextHole(g);
    g.phase='transfer';g.swings=0;g.teeHold='';g.travel=null;delete g.clearanceMinutes;delete g.teeWaitingSince;
    // Lunch at the turn is picked up at the door of the clubhouse or lodge, when the next tee isn't a long way back from there.
    const door=played&&A.homeBase(played.pin).door,walk=feedback.survey.holes()[next]?.walk??0;
    g.toGrill=!!g.turnMeal&&!!door&&A.distance(door,s.holes[next].tee)<=Math.max(walk+2,8)?{x:door.x+(g.id%2)*.26,y:door.y}:null;
    if(!g.toGrill)delete g.toGrill;delete g.turnMeal;
    return true;
  }
  const WARMUP_REACH=12;
  const PRACTICE_BAYS=4, PRACTICE_MINUTES=4;
  function drivingRange(){
    return Object.values(s.props).find(prop=>prop?.kind==='drivingRange');
  }
  function refreshPracticeGreen(){
    const range=drivingRange(),last=s.holes[17];
    const site=JSON.stringify([range?.x,range?.y,last?.tee,last?.pin,last?.points]);
    if(s.practiceGreen&&s.practiceGreenSite===site)return false;
    const before=s.practiceGreen,next=A.findPracticeGreen(s,range);
    s.practiceGreen=next;s.practiceGreenSite=site;
    if(before?.x===next?.x&&before?.y===next?.y)return false;
    for(const g of s.guests){
      if(!g.puttVisit)continue;
      delete g.puttVisit;g.travel=null;g.phase='transfer';
    }
    return true;
  }
  function assignPracticeBays(){
    const queue=s.guests.filter(g=>g.phase==='rangeQueue');
    if(!queue.length)return;
    const range=drivingRange();
    if(!range){
      for(const g of queue)headToTee(g);
      return;
    }
    const rangeKey=A.key(range.x,range.y);
    const used=new Set(s.guests.filter(g=>g.practice?.rangeKey===rangeKey).map(g=>g.practice.bay));
    // The high school team may have some bays (the right-hand end) during its practice hour.
    const reserved=contro.baysHeld();
    const bays=Array.from({length:PRACTICE_BAYS-reserved},(_,bay)=>bay).filter(bay=>!used.has(bay));
    const group=queue.filter(g=>g.teeGroup===queue[0].teeGroup);
    if(bays.length<group.length&&!(reserved&&!used.size)){if(contro.rangeFull(group,used.size))for(const g of group)headToTee(g);return}
    contro.rangeServed(group,bays.length);
    const take=contro.rangeStart(group,bays.length);
    for(const g of group.slice(take))headToTee(g);
    for(const [index,g] of group.slice(0,take).entries()){
      const bay=bays[index],x=range.x-1.55+bay*.78;
      g.practice={rangeKey,bay,range:{x:range.x,y:range.y},from:{x,y:range.y+.95},to:{x:x+.27,y:range.y-1.18}};
      g.phase='rangeWalk';
    }
  }
  function headToTee(g){
    const green=s.practiceGreen;
    const shouldPutt=green&&A.hash(g.teeGroup,s.day,247)<.75;
    const busy=shouldPutt&&s.guests.some(other=>other.teeGroup!==g.teeGroup&&other.puttVisit);
    g.travel=null;g.phase='transfer';
    const base=A.startBase(s.holes[0].tee);
    if(!shouldPutt||busy||(base.kind==='lodge'&&A.distance(green,base.door)>WARMUP_REACH))return;
    const angle=(((g.id-g.teeGroup)%4)*Math.PI)/2;
    const from={x:green.x+1.03*Math.cos(angle),y:green.y+1.03*Math.sin(angle)};
    const pin=A.practicePins(green)[(g.id-g.teeGroup+g.teeGroup%5)%5];
    g.puttVisit={from,to:pin};
    g.phase='puttWalk';
  }
  function moveToPractice(g,target,speed){
    const dx=target.x-g.x,dy=target.y-g.y,distance=Math.hypot(dx,dy);
    if(distance<=speed){g.x=target.x;g.y=target.y;return true}
    g.x+=dx/distance*speed;g.y+=dy/distance*speed;return false;
  }
  function moveAtPuttingGreen(g){
    if(g.phase==='puttWalk'){
      if(!moveToPractice(g,g.puttVisit.from,1.8))return;
      g.phase='puttPractice';g.wait=3+(g.id-g.teeGroup)%2;
      return;
    }
    if(--g.wait>0)return;
    delete g.puttVisit;g.phase='transfer';
  }
  function moveAtRange(g){
    const visit=g.practice;
    if(s.props[visit?.rangeKey]?.kind!=='drivingRange'){
      delete g.practice;headToTee(g);return;
    }
    if(g.phase==='rangePractice'){
      if(--g.wait>0)return;
      delete g.practice;headToTee(g);return;
    }
    if(!moveToPractice(g,visit.from,2.4))return;
    g.phase='rangePractice';
    visit.delay=visit.bay%2;
    visit.duration=PRACTICE_MINUTES;
    g.wait=visit.duration+visit.delay;
  }
  function moveGuest(g){
    g.priorX=g.x;g.priorY=g.y;
    if(!g.homeward&&disasters.closed(s.holes[g.hole]?.id)){
      delete g.fieldNotes;delete g.practice;delete g.puttVisit;delete g.pendingShotRemark;delete g.badLie;
      g.sunk=false;g.pickedUp=false;
      if(!nextHole(g,g.hole+1))return false;
    }
    // Nobody rides on the Irish Links: golfers walk, with a caddie if they hired one.
    const hole=s.holes[g.hole],walkingCourse=s.terrain==='links',riding=s.holes.length>=9&&!walkingCourse;
    if(!hole)return false;
    if(g.phase==='rangeQueue')return true;
    if(g.phase==='puttWalk'||g.phase==='puttPractice'){
      moveAtPuttingGreen(g);
      return true;
    }
    if(g.phase==='rangeWalk'||g.phase==='rangePractice'){
      moveAtRange(g);
      return true;
    }
    if(g.phase==='ready'){
      if(g.hole===(g.firstHole??0)&&g.swings===0&&Number.isFinite(g.teeTime)&&s.minutes<g.teeTime)return true;
      g.teeHold=tv.anchor(g)?'anchor':teeHold(g,hole);
      if(g.teeHold==='clearance'){
        g.teeWaitingSince??=gameMinute();g.clearanceMinutes=(g.clearanceMinutes||0)+1/STEPS;
      } else delete g.teeWaitingSince;
      if(g.teeHold)return true;
      const now=gameMinute(),marshalPace=g.marshalPaceUntil>now;
      const lie=lieAt(g.ball),target=holeTarget(hole,g.ball),clubChoice=guestClub(g.ball,target,lie);
      if(g.regular){
        regulars.arrival(s,g,now);
        if(regulars.prepare(g,feedback.survey.holes()[g.hole],clubChoice,now,marshalPace))return true;
      }
      if(marshalPace&&g.swings>0)g.wait=Math.min(1,g.wait);
      if(--g.wait>0)return true;
      delete g.preShot;delete g.preparedShot;
      if(g.swings===0){g.holeStarted=now;g.clearanceMinutes??=0;contro.holeStarted(g)}else contro.struck(g,hole,lie,clubChoice);
      const shot=regulars.planShot(s,g,hole,target,clubChoice,now),shotClub=shot.club;
      const dx=hole.pin.x-g.ball.x,dy=hole.pin.y-g.ball.y,d=Math.hypot(dx,dy);
      const style=feedback.profile(g);
      const rng=A.hash(g.id+g.swings*7,s.day+g.hole,31);
      const angle=Math.atan2(shot.aim.y-g.ball.y,shot.aim.x-g.ball.x)+(d>1.8?(rng-.5)*.27*style.spread*shot.spread*lieSpread(lie)*(g.hadLesson?.78:1):0);
      const carry=disasters.carry(g.ball,shotClub==='putter');
      const read=shot.aim===hole.pin?hole:{...hole,pin:shot.aim};
      const normalTravel=guestShotDistance(g,read,lie,style,rng)*carry;
      const travel=shot.range===1?normalTravel:Math.min(A.distance(g.ball,shot.aim),normalTravel*shot.range);
      let p={x:g.ball.x+Math.cos(angle)*travel,y:g.ball.y+Math.sin(angle)*travel};
      // Into the green golfers play for the roll: they land it short by about the run-out they expect.
      if(lie==='pot'&&shotClub!=='putter'&&Math.random()<.22)p={x:g.ball.x+Math.cos(angle)*.12,y:g.ball.y+Math.sin(angle)*.12};
      else if(shotClub!=='putter'&&A.distance(shot.aim,hole.pin)<.5){
        const expect=(ROLL[A.material(s,p.x,p.y)]??0)*(shotClub==='wedge'?.45:shotClub==='driver'?1.3:1);
        if(expect>0){const t2=travel/(1+expect);p={x:g.ball.x+Math.cos(angle)*t2,y:g.ball.y+Math.sin(angle)*t2}}
      }
      g.swings++;g.score++;
      if(d<.85*carry || (d<1.45*carry&&rng>.38)){p={...hole.pin};g.sunk=true}
      g.shotClub=shotClub;
      if(g.sunk&&g.shotClub==='putter'&&d>.025&&d<=.24){
        const roll=A.hash(g.id+g.swings*7,s.day+g.hole,293);
        if(roll<.13*shot.miss){
          const offset=roll<.065?-.065:.065;
          p={x:hole.pin.x+dx/d*.05-dy/d*offset,y:hole.pin.y+dy/d*.05+dx/d*offset};
          g.sunk=false;
        }
      }
      if(!g.sunk)p=windLanding(g.ball,p,g.shotClub);
      const clipped=disasters.strike(g.ball,p,g.shotClub)||feedback.survey.treeOnShot(g.ball,p,g.shotClub);
      if(clipped){
        const cut=Math.max(.5,clipped.along*.82);
        p={x:g.ball.x+Math.cos(angle)*cut,y:g.ball.y+Math.sin(angle)*cut};g.sunk=false;
      }
      if(!g.sunk&&!clipped&&g.shotClub!=='putter'){
        const rr=rollOut(g.ball,p,g.shotClub,Math.atan2(p.y-g.ball.y,p.x-g.ball.x),hole.pin);
        p=rr.to;if(rr.holed){p={...hole.pin};g.sunk=true}
      }
      // Marked ground: the ball is dropped at Gus's spot, with no penalty.
      const free=!g.sunk&&disasters.relief(p,g.relieved===hole.id);if(free){p=free;g.relieved=hole.id;disasters.dropped()}
      g.landing={...p};
      g.lastHeading=Math.atan2(p.y-g.ball.y,p.x-g.ball.x);g.travel=null;
      const land=disasters.wet(p)?'water':A.material(s,p.x,p.y);g.lastSplash=false;
      if(land==='water'||land==='outside'){
        g.hazards=(g.hazards||0)+1;g.lastSplash=true;g.score++;p={x:g.ball.x+dx*.25-dy*.12,y:g.ball.y+dy*.25+dx*.12};
        if(!A.valid(p.x,p.y)||disasters.blocked(p)||['water','green','tee'].includes(A.material(s,p.x,p.y)))p={...g.ball};
      }
      const lostIn=!g.sunk&&!g.lastSplash&&LOST_SHRUBS.has(shrubAt(p))?shrubAt(p):null;
      if(lostIn){g.hazards=(g.hazards||0)+1;g.score++;p=dropNear(p,hole.pin)}
      if(g.regular==='nigel')g.badLie=clipped?'clipped':land;
      feedback.queueShotReaction(g,hole,g.landing,land,clipped);chatter.shot(g,g.pendingShotRemark);
      feedback.stroke(g,hole,g.ball,land,clipped,g.lastSplash||!!lostIn,g.landing);
      if(g.star)visits.struck(g,hole,{from:d,far:A.distance(g.ball,g.landing),left:A.distance(p,hole.pin),land,wet:g.lastSplash||!!lostIn,clipped:!!clipped});
      if(!clipped)contro.landed(g,hole,g.landing,land,g.shotClub);
      if(!g.sunk&&g.swings+g.fieldNotes.penalties>=hole.par+6){g.pickedUp=true;g.sunk=true;p={...hole.pin}}
      g.shotCurve=shot.curve||(A.hash(g.id+g.swings,s.day+g.hole,217)-.5)*2;
      g.shotDuration=g.shotClub==='putter'?2:A.distance(g.ball,g.landing)>6?4:3;
      g.from={...g.ball};g.to=p;g.phase='shot';g.wait=g.shotDuration;return true;
    }
    if(g.phase==='shot'){
      if(--g.wait>0)return true;
      feedback.reactToShot(g);
      if(g.badLie){regulars.landed(g,g.badLie,g.badLie==='clipped',gameMinute());delete g.badLie}
      g.ball=g.to;g.phase='walk';
    }
    if(g.phase==='walk'||g.phase==='transfer'){
      const target=g.phase==='transfer'?g.toGrill||hole.tee:g.ball;
      const dx=target.x-g.x,dy=target.y-g.y,d=Math.hypot(dx,dy);
      const transfer=g.phase==='transfer',ride=!walkingCourse&&(transfer&&(riding||g.id%3===1)||!!g.rentedCart&&d>2.4&&!g.sunk);
      if(!g.travel||g.travel.stage!==g.phase||g.travel.hole!==g.hole||g.travel.to.x!==target.x||g.travel.to.y!==target.y){
        const entry=g.lastHeading??Math.atan2(dy,dx);
        const exit=A.distance(target,hole.pin)>.001?Math.atan2(hole.pin.y-target.y,hole.pin.x-target.x):entry;
        g.travel={stage:g.phase,hole:g.hole,ride,toCup:!!g.sunk,from:{x:g.x,y:g.y},to:{...target},entry,exit,
          startClub:g.shotClub||'iron',endClub:guestClub(target,hole.pin),odometer:g.odometer||0};
      }
      const normalSpeed=riding?(transfer?3.6:2.7):walkingCourse&&s.holes.length>=9?(transfer?2.4:1.75):ride?2:transfer?1.5:1.05;
      const hurry=g.regular==='bob'&&regulars.rush(g,feedback.survey.holes()[g.hole]);
      const speed=normalSpeed*(hurry?1.65:g.marshalPaceUntil>gameMinute()?1.25:1);
      const span=A.distance(g.travel.from,g.travel.to);
      const start=span?A.clamp(1-d/span,0,1):0,end=span?Math.min(1,start+Math.min(speed,d)/span):1;
      const sale=g.toGrill&&transfer?0:feedback.travel(g,hole,g.travel,start,end);
      if(sale&&club.unlocked()){earn(sale,'snacks');s.soldSnacks=(s.soldSnacks||0)+sale}
      g.odometer=(g.odometer||0)+Math.min(d,speed);
      if(d>speed){g.x+=dx/d*speed;g.y+=dy/d*speed;return true}
      g.x=target.x;g.y=target.y;
      g.lastHeading=g.travel.exit;
      if(g.homeward)return false;
      if(g.toGrill&&transfer){delete g.toGrill;g.travel=null;return true}
      if(g.sunk&&g.star){visits.holed(g,hole);Object.assign(g,{sunk:false,pickedUp:false,fieldNotes:null,phase:'regroup',travel:null});g.legs++;return true}
      if(g.sunk){
        regulars.finished(g,hole,gameMinute(),note);chatter.holeDone(g,hole);
        recordHoleScore(hole,g.swings+(g.fieldNotes?.penalties||0));delete g.relieved;disasters.through(g,hole,g.swings+(g.fieldNotes?.penalties||0));post('holed',g,hole);
        turnStop(g,hole);reviewAlert(feedback.finish(g,hole));g.legs++;g.sunk=false;g.pickedUp=false;
        const next=g.eventId?club.scoreHole(g,hole):g.hole+1;
        if(g.teeGroup!=null){
          g.phase='regroup';g.travel=null;
          return true;
        }
        return nextHole(g,next);
      }
      g.ball={x:g.x,y:g.y};if(g.star&&g.phase==='transfer')visits.queue(g);
      if(g.teeGroup!=null&&g.phase==='transfer'){const long=disasters.slow(hole.id)&&!s.guests.some(o=>o!==g&&o.teeGroup===g.teeGroup&&o.longWay===hole.id&&o.hole===g.hole);if(long)g.longWay=hole.id;else delete g.longWay;g.wait=1+(long?disasters.slow(hole.id)*STEPS:0)}
      else g.wait=lieAt(g.ball)==='green'||riding&&g.id%3?1:1+g.id%2;
      g.phase='ready';
    }
    return true;
  }
  // The second course books on the same clock with its own tee times, groups and share of the crowd.
  function bookTeeTime(){
    // Nothing is booked while Gus is waiting for an answer, or on a morning that belongs to a tournament teeing off later.
    if(disasters.followPending()||requests.booking?.id==='school'&&requests.booking.at&&requests.booking.day===s.day)return;
    if(s.minutes<disasters.opensLate()||disasters.spaced()&&Math.round((s.minutes-FIRST_TEE)/TEE_INTERVAL)%3===2)return;
    if(requests.active==='school'||(requests.active==='wildlife'&&s.minutes<720))return;
    disasters.recordSlot();
    if(!tv.closed())bookCourse(0);
    if(splitCourses())bookCourse(COURSE);
  }
  function bookCourse(start){
    const second=start>0,last=courseEnd(start),onCourse=g=>!g.star&&(second?g.hole>=COURSE:g.hole<=last);
    const first=disasters.openIndex(start,last);
    if(first<0||paused()&&s.minutes>=PAUSE_AT&&shortCourse().start===start)return;
    const greenFee=feeOn(start);
    const holesOpen=s.holes.slice(start,last+1).filter(h=>!disasters.closed(h.id)).length,total=last+1-start;
    const privateClub=s.charter.mode==='private';
    // Public courses grow with the course like private clubs: about four golfers per open hole
    // (December 24, 2026; it used to stop at 28 however many holes were open).
    const capacity=privateClub?Math.min(splitCourses()?Math.ceil(s.charter.members*total/s.holes.length):s.charter.members,holesOpen*GROUP_SIZE):holesOpen*GROUP_SIZE+2;
    const space=capacity-s.guests.filter(onCourse).length;
    if(space<=0||(privateClub&&space<GROUP_SIZE)){if(!second)contro.refused(s.minutes);venues.overflow();return}

    // Hold new bookings if two groups are already waiting for their opening tee shots.
    const waitingGroups=new Set(s.guests.filter(g=>onCourse(g)&&g.teeGroup!=null&&g.hole===(g.firstHole??0)&&g.swings===0).map(g=>g.teeGroup));
    // With a par-3 course, a group that would queue at the first tee plays there instead.
    if(waitingGroups.size>=Math.max(1,contro.startGroups()-(venues.has('par3')&&(second||!contro.frostQueue())?1:0))){if(!second)contro.refused(s.minutes);venues.overflow();return}
    // The range has four bays, so only the first course warms up there.
    // From the lodge, golfers only warm up if the range or putting green is close by.
    const base=A.startBase(s.holes[start].tee),handy=p=>!!p&&(base.kind==='clubhouse'||A.distance(p,base.door)<=WARMUP_REACH);
    const warmup=!second&&handy(drivingRange()),book=second?'lastBookedSecond':'lastBookedTee';
    const slot=s.minutes+(warmup||(!second&&handy(s.practiceGreen))?TEE_INTERVAL:0);
    if(slot>LAST_TEE||(s[book]?.day===s.day&&s[book].slot>=slot))return;
    let count=GROUP_SIZE,demand=1;
    // Members come out about twice a day between them on a small course, less on a long one, so a bigger club fills more of the sheet.
    if(privateClub){const keen=A.clamp(.1+s.charter.members*.0075,.2,.94);count=0;for(let seat=0;seat<GROUP_SIZE;seat++)if(A.hash(slot,s.day,261+seat+(second?40:0))<keen)count++}
    if(!privateClub){
      demand=.31+(rating()-4)*.18+(growing()?(fairFee()-greenFee)*.022:(28-greenFee)*.008+(Math.min(COURSE,s.holes.length)-9)*.014);
      if(requests.active==='visitors')demand*=2;
      if(venues.buzz())demand*=1.15;
      {const pull=casino.crowd()*marketing.crowd()*upgrades.pull();demand*=pull*visits.crowd(pull*(venues.buzz()?1.15:1))}
      const incident=disasters.book.active;
      demand*=1-.3*away.average();
      if(incident)demand*=1-(incident.closures.length?closedLoss()*(lowered()?.5:1):.14*disasters.condition(incident.hole));
      // Short courses turn groups around so quickly that fewer of them show up at once.
      if(s.holes.length<9)demand*=.72;
      demand=A.clamp(demand,growing()?.01:.07,.94);
      count=0;
      for(let seat=0;seat<GROUP_SIZE;seat++){
        if(A.hash(slot,s.day,261+seat+(second?40:0))<demand)count++;
      }
      count=Math.min(count,space);
    }
    // After a frost, a delayed group may go off the tenth while the first tee keeps its own times.
    if(!second){const extra=contro.extraGroup(slot);if(extra)admit(extra,extra.first)}
    const plan=second?{count}:contro.bookingFor(slot,count,demand,space);count=plan.count;
    if(!count)return;
    s[book]={day:s.day,slot};
    admit(plan,first);
    function admit(plan,first){
    const count=plan.count;
    const tee=s.holes[first].tee,entrance=feedback.survey.holes()[start].incoming;
    const price=marketing.fee(greenFee),teeGroup=s.nextGuest,fee=privateClub?s.charter.dues:price;let taken=0;
    const regularSeat=Math.floor(A.hash(slot,s.day,535)*count);
    for(let seat=0;seat<count;seat++){
      const g=guest(s.nextGuest++,first,tee.x,tee.y,fee);
      if(seat===regularSeat)regulars.booking(s,g,slot);
      g.firstHole=first;g.returning=!!g.regular||g.id>=names.length;
      g.x=entrance.x+(seat%2)*.26;g.y=entrance.y+Math.floor(seat/2)*.26;
      const visiting=privateClub&&marketing.guest(seat),paid=privateClub?(visiting?marketing.RULES.guestFee:0):plan.free||marketing.free(g.id)?0:plan.half?Math.round(price/2):price;
      g.member=privateClub&&!visiting;g.phase=warmup?'rangeQueue':'transfer';g.teeGroup=teeGroup;g.teeGroupSize=count;g.teeTime=slot;
      if(plan.stop!=null)g.stopAfter=plan.stop;if(plan.frost)g.frost=true;if(plan.late)g.wait+=plan.late*STEPS;
      if(second){g.travel=null;g.phase='transfer'}else if(!warmup)headToTee(g);
      s.guests.push(g);s.visits++;s.totalVisits++;
      if(paid)earn(paid,'green');taken+=paid;
      club.checkIn(g);contro.checkIn(g);if(g.cartWait){g.wait+=g.cartWait*STEPS;delete g.cartWait}
    }
    if(!second)contro.booked(s.guests.filter(g=>g.teeGroup===teeGroup),plan);
    lastAdmission={name:s.guests.find(g=>g.teeGroup===teeGroup&&g.regular)?.name||names[teeGroup%names.length],amount:taken,count};
    checkGoals();
    }
  }
  function minute(){
    if(s.minutes%10===0){finishBuilds();checkFunds();checkMoments();try{weekly.tick()}catch(e){console.error(e)}}
    s.minutes++;post('tick');
    if(s.minutes>=1080){post('closing');
      amenityIncome();venues.closeDay();try{upgrades.closeDay()}catch(e){console.error(e)}
      try{casino.closeDay()}catch(e){console.error(e)}
      const expense=upkeep();spend(expense);club.closeDay();
      const receipts={...club.book.today};
      const operatingIncome=['green','dues','snacks','cart','shop','grill','drone','amenities','rental','caddie','lessons','atm']
        .reduce((total,key)=>total+receipts[key],0);
      const supplies=Object.entries(club.outlets).reduce((total,[id,outlet])=>
        total+(club.book.outlets[id].todayUnits||0)*outlet.supply,0);
      s.finished.unshift({day:s.day,income:s.income,expenses:s.expenses,visits:s.visits,rounds:s.rounds,
        receipts,operatingIncome,operatingCost:expense+supplies,disasterRepairs:s.disasterRepairExpenses||0,cash:Math.round(s.cash)});s.finished=s.finished.slice(0,7);
      // Course rating snapshot for "What changed", and the rating's follow-up challenge.
      try{const done=s.holes.length>=9&&window.FairCourseScore?.snapshot?window.FairCourseScore.snapshot(window.FairGame):null;
        if(done){earn(done.reward||500,'other');note('Club committee',done.text+' complete. Club award '+money(done.reward||500)+'.')}}catch(e){console.error(e)}
      try{weekly.closeDay()}catch(e){console.error(e)}
      try{marketing.closeDay()}catch(e){console.error(e)}
      try{contro.closeDay()}catch(e){console.error(e)}
      try{away.closeDay()}catch(e){console.error(e)}
      note('Clubhouse','Day '+s.day+' closed with '+money(expense)+' in course upkeep.');
      s.night={left:A.NIGHT};goingHome=s.guests;s.guests=s.guests.filter(g=>g.eventId&&g.eventId===club.book.active?.id);save();
      return;
    }
    openDay();
  }
  // Closed from 6:00 PM to 8:00 AM, which takes a minute of real time however fast the clock is set. The books close first
  // and the new day starts at the end, so anything bought overnight still belongs to the day before.
  let goingHome=[];
  function nightClock(){return s.night?(1080+Math.floor((A.NIGHT-s.night.left)/A.NIGHT*84)*10)%1440:s.minutes}
  function sunrise(){
    if(!s.night)return false;
    const d=s.finished[0];if(d?.day===s.day){d.income=s.income;d.expenses=s.expenses}
    s.night=null;goingHome=[];elapsed=0;beat=0;
      s.day++;s.minutes=480;s.income=0;s.expenses=0;s.disasterRepairExpenses=0;s.visits=0;s.rounds=0;s.guests=s.guests.filter(g=>g.eventId&&g.eventId===club.book.active?.id);club.startDay();disasters.tick();memberDues();try{clubs.morning()}catch(e){console.error(e)}settleAssessment();requestDay();try{contro.startDay()}catch(e){console.error(e)}try{tv.morning()}catch(e){console.error(e)}bookTeeTime();post('morning');save();touch();return true;
  }
  function openDay(){
    if(requests.booking?.at&&requests.booking.day===s.day&&s.minutes>=requests.booking.at)startBooked();
    disasters.tick();venues.tick();try{tv.tick()}catch(e){console.error(e)}try{visits.tick()}catch(e){console.error(e)}casino.tick();
    try{contro.tick()}catch(e){console.error(e)}
    assignPracticeBays();
    club.driveCart();club.flyDrone();
    const playingEvent=club.book.active;
    golfStep(true);
    marshalCourse();
    checkGoals();
    if(playingEvent&&!club.book.active)save();
    if((s.minutes-FIRST_TEE)%TEE_INTERVAL===0)bookTeeTime();
  }
  // One step of golf: everyone moves, then groups that have all finished a hole go on to the next one.
  function golfStep(full){
    const stillPlaying=s.guests.filter(moveGuest);tv.closing();
    if(full)chatter.tick();
    const groupsStillPlaying=new Set(stillPlaying.filter(g=>g.teeGroup!=null&&g.phase!=='regroup').map(groupHole));
    const playing=new Set(stillPlaying);
    const firstGroupHole=new Map();
    for(const g of stillPlaying){
      if(g.teeGroup!=null)firstGroupHole.set(g.teeGroup,Math.min(g.hole,firstGroupHole.get(g.teeGroup)??Infinity));
    }
    const started=new Map();
    for(const g of stillPlaying){
      if(g.phase!=='regroup'||groupsStillPlaying.has(groupHole(g))||g.holeStarted==null)continue;
      started.set(groupHole(g),Math.min(started.get(groupHole(g))??Infinity,g.holeStarted));
    }
    s.guests=s.guests.filter(g=>{
      if(playing.has(g)){
        if(g.phase!=='regroup'||groupsStillPlaying.has(groupHole(g))||g.hole>firstGroupHole.get(g.teeGroup)||g.star&&gameMinute()<g.after)return true;
        if(started.has(groupHole(g)))g.lastHoleMinutes=gameMinute()-started.get(groupHole(g));
        if(nextHole(g,g.hole+1))return true;
      }
      if(g.star){visits.back(g);return false}
      club.afterRound(g);contro.left(g);post('left',g,!g.eventId&&g.stopAfter==null&&g.hole<courseEnd(g.hole)?s.holes.slice(g.hole+1,courseEnd(g.hole)+1).map(h=>h.id):null);
      s.totalRounds++;s.rounds++;
      if(g.latestReview)note(g.name,g.latestReview.text);
      return false;
    });
  }
  // A new disaster holds the clock until the player picks a repair plan.
  function disasterAlertPending(){const a=s.disasters?.active;return !!a&&!a.announced}
  // Toasts never hold the clock; the nine-hole screen comes first, then the rest in the order they happened.
  const held=c=>(c.tier||'big')!=='toast';
  function celebrationPending(){return !!s.nineCelebration?.pending||!!s.celebrations?.some(held)}
  function celebrationNow(){return s.nineCelebration?.pending?{id:'nine',tier:'big',...s.nineCelebration}:s.celebrations?.find(held)||null}
  function closeCelebration(){if(s.nineCelebration?.pending)s.nineCelebration.pending=false;else{const i=s.celebrations.findIndex(held);if(i>=0)s.celebrations.splice(i,1)}touch();save()}
  function toastNow(){return s.celebrations?.find(c=>c.tier==='toast')||null}
  function closeToast(){const i=s.celebrations.findIndex(c=>c.tier==='toast');if(i>=0){s.celebrations.splice(i,1);save()}}
  // Moments that come from running the club, checked as the clock runs. Saves already past one are marked on load.
  const MOMENTS={
    visits100:()=>(s.totalVisits||0)>=100&&{count:100},
    visits1000:()=>(s.totalVisits||0)>=1000&&{count:1000},
    members50:()=>s.charter?.mode==='private'&&(s.charter.members||0)>=50&&{members:s.charter.members},
    firstRepair:()=>{const h=s.disasters?.history?.[0];return h&&{hole:h.hole,kind:h.id,days:h.recovery}},
    profit:()=>{const d=(s.finished||[]).find(x=>x.income>x.expenses);return d&&{day:d.day,net:Math.round(d.income-d.expenses)}},
    tournament:()=>{const e=(s.business?.history||[]).find(x=>x.kind!=='charity');return e&&{name:club.formats?.[e.kind]?.name||'Tournament',winners:club.winners(e)}}
  };
  // The first repair and first tournament get their own moments above. Every one after that slides in as a short alert.
  const lastRepair=()=>{const h=s.disasters?.history?.[0];return h?h.day+'-'+h.completed:''},lastEvent=()=>{const e=(s.business?.history||[]).find(x=>x.kind!=='charity');return e?String(e.id??e.endDay):''};
  s.celebrated.lastRepair??=lastRepair();s.celebrated.lastEvent??=lastEvent();
  function checkMoments(){
    // The televised open has its own ending (finale.js), and its result waits for that.
    if(s.business?.history?.[0]?.trophy==='due')return;
    const repaired=s.celebrated.firstRepair,played=s.celebrated.tournament;
    for(const [id,test] of Object.entries(MOMENTS))if(!s.celebrated[id]){const d=test();if(d)celebrate(id,d)}
    if(lastRepair()!==s.celebrated.lastRepair){s.celebrated.lastRepair=lastRepair();const h=s.disasters.history[0];if(repaired&&h)celebrate('repaired',{hole:h.hole,cost:h.expense},{repeat:true})}
    if(lastEvent()!==s.celebrated.lastEvent){s.celebrated.lastEvent=lastEvent();const e=s.business.history.find(x=>x.kind!=='charity');if(played&&e)celebrate('results',{name:club.formats?.[e.kind]?.name||'The tournament',winners:club.winners(e),net:Math.round(club.eventNet(e))},{repeat:true})}
  }
  for(const [id,test] of Object.entries(MOMENTS))if(s.celebrated[id]===undefined)s.celebrated[id]=!!test();
  s.celebrated.thirteen??=s.holes.length>=13;
  s.celebrated.twentyseven??=s.holes.length>=27;s.celebrated.thirtysix??=s.holes.length>=36;
  s.celebrated.firstHole??=Object.keys(s.best||{}).length>0;
  s.celebrated.eagle??=s.holes.some(h=>s.best?.[h.id]>1&&s.best[h.id]<=h.par-2);
  function announceDisaster(){if(s.disasters?.active){s.disasters.active.announced=true;touch();save()}}
  function controversyPending(){return !!s.controversy?.pending}
  function casinoPending(){return !!casino.pending()}
  function tick(seconds){
    if(SIG)return false;
    if(s.night){
      // Nothing is open, so only a pause or a full screen stops the night. Stories, disasters and the casino wait for morning.
      if(s.paused||(celebrationPending()&&!building)||tv.hold()||away.pending||away.busy)return false;
      const was=nightClock();s.night.left-=Math.min(seconds,3);if(s.night.left<=0)return sunrise();
      if(nightClock()===was)return false;touch();return true;
    }
    if(s.terrainPending||s.paused||namePending()||charterPending()||disasterAlertPending()||disasters.followPending()||(celebrationPending()&&!building)||controversyPending()||casinoPending()||tv.hold()||away.pending||away.busy)return false;
    elapsed+=Math.min(seconds,3)*s.speed*STEP_RATE;
    const n=Math.floor(elapsed);
    if(!n)return false;
    elapsed-=n;for(let i=0;i<n&&!charterPending()&&!namePending()&&!disasterAlertPending()&&!disasters.followPending()&&!controversyPending()&&!casinoPending()&&!tv.hold()&&!s.night;i++){if(beat%STEPS===0){beat=0;minute()}else golfStep(false);beat++}
    touch();return true;
  }
  function slopeFactor(from,to){
    const rise=A.elevation(s,to.x,to.y)-A.elevation(s,from.x,from.y);
    return A.clamp(1-rise*.023,.72,1.28);
  }
  function clubRange(club,lie){
    const c=A.clubs.find(c=>c.id===club)||A.clubs[0];
    const factor=lie==='heather'?.6:lie==='fescue'?.72:lie==='pot'?(club==='wedge'?.45:club==='putter'?.15:.25):lie==='bunker'?(club==='wedge'?.64:club==='putter'?.2:.4):lie==='bush'?(club==='putter'?.25:.55):lie==='rough'?(club==='putter'?.36:.83):lie==='fringe'?(club==='putter'?.72:.94):lie==='tee'&&club==='driver'?1.02:1;
    return c.yards*factor;
  }
  function recommend(){
    const r=s.round,h=s.holes[r.hole],target=holeTarget(h,r.ball),lie=lieAt(r.ball);
    const distance=A.distance(r.ball,lie==='green'?h.pin:target)*A.YARDS;
    if(lie==='green'&&distance<=37)r.club='putter';
    else if(lie==='bunker')r.club='wedge';
    else r.club=[...A.clubs].reverse().find(c=>(c.id!=='putter'||lie==='green')&&clubRange(c.id,lie)>=distance)?.id||'driver';
    r.aim={...(lie==='green'?h.pin:target)};
    if(r.club==='putter')r.power=A.clamp(Math.round((distance+.17)/(clubRange('putter',lie)*slopeFactor(r.ball,r.aim))*100),3,100);
    else{
      // Suggest power so carry plus the expected roll lands about on the target.
      const aimMat=A.material(s,r.aim.x,r.aim.y),runs=(ROLL[aimMat]??0)*(r.club==='wedge'?.45:r.club==='driver'?1.3:1);
      const full=clubRange(r.club,lie)*slopeFactor(r.ball,r.aim);
      r.power=full>0?A.clamp(Math.round(distance/(full*(1+runs))*100/5)*5,30,100):80;
    }
  }
  // A full round is one course: holes 1 to 18, or 19 to the end.
  function startRound(index=0,single=false){
    if(s.terrainPending||s.round||requests.active==='school')return false;
    const end=single?index:index<COURSE?Math.min(COURSE,s.holes.length)-1:s.holes.length-1;
    index=disasters.openIndex(index,end);
    if(index<0)return false;
    s.round={hole:index,start:index,end,ball:{...s.holes[index].tee},strokes:0,scores:[],status:'aim',single,message:'Choose your line and power, then start the swing.'};
    recommend();touch();save();return true;
  }
  function setClub(id){
    const r=s.round;if(!r||r.status!=='aim')return;
    if(!A.clubs.some(c=>c.id===id))return;
    r.club=id;touch();save();
  }
  function aim(x,y){
    const r=s.round;if(!r||r.status!=='aim'||!A.valid(x,y)||A.distance(r.ball,{x,y})<.08)return;
    r.aim={x,y};touch();save();
  }
  function aimOffset(){
    const r=s.round;if(!r)return 0;
    const pin=s.holes[r.hole].pin;
    const delta=Math.atan2(r.aim.y-r.ball.y,r.aim.x-r.ball.x)-Math.atan2(pin.y-r.ball.y,pin.x-r.ball.x);
    return Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI*2)/2;
  }
  function nudgeAim(side){
    const r=s.round;if(!r||r.status!=='aim')return;
    const angle=Math.atan2(r.aim.y-r.ball.y,r.aim.x-r.ball.x)+Math.sign(side)*(r.club==='putter'?.5:1)*Math.PI/180;
    const length=Math.max(.1,A.distance(r.ball,r.aim));
    r.aim={x:r.ball.x+length*Math.cos(angle),y:r.ball.y+length*Math.sin(angle)};
    touch();save();
  }
  function setPower(value){
    const r=s.round;if(!r||r.status!=='aim')return;r.power=A.clamp(Math.round(value),3,100);touch();
  }
  // Ground game (December 23, 2026). The ball rolls on after it lands, by landing surface and
  // club; gorse and cactus swallow the ball (one stroke, drop beside); bushes and marram make a
  // bad lie; and long grass, sand and bushes widen the next shot.
  const ROLL={tee:.10,fairway:.12,path:.12,fringe:.07,green:.05,rough:.025,fescue:.01,heather:.01,bunker:0};
  const FRICTION={tee:1,fairway:1,path:.8,green:1.15,fringe:1.6,rough:4,fescue:9,heather:9};
  const LOST_SHRUBS=new Set(['gorse','cactus']),BUSHES=new Set(['creosote','bush','hawthorn']),TALL_GRASS=new Set(['marram']);
  const LIE_SPREAD={rough:1.28,fescue:1.35,heather:1.45,bunker:1.5,bush:1.5,pot:1.8};
  function shrubAt(p){
    if(!p||!A.valid(p.x,p.y))return null;
    const k=A.key(p.x,p.y),prop=k in s.props?s.props[k]:A.baseProps[k];
    const kind=prop?.kind;
    return kind&&(LOST_SHRUBS.has(kind)||BUSHES.has(kind)||TALL_GRASS.has(kind))?kind:null;
  }
  function lieAt(p){
    const m=A.material(s,p.x,p.y);
    if(m==='bunker'&&s.pots?.[A.key(p.x,p.y)])return 'pot';
    if(['water','outside','green','tee','bunker','path'].includes(m))return m;
    const shrub=shrubAt(p);
    if(shrub&&BUSHES.has(shrub))return 'bush';
    if(shrub&&TALL_GRASS.has(shrub)&&m!=='heather')return 'fescue';
    return m;
  }
  function lieSpread(lie){return LIE_SPREAD[lie]||1}
  // Roll from the landing spot along the shot's direction. Stops in sand, at a shrub or a
  // blocked tile, runs into water or out of bounds, and can drop into the cup on the green.
  function rollOut(from,landed,club,dir,pin,holeR=.07){
    if(club==='putter')return {to:{...landed},roll:0};
    const start=A.material(s,landed.x,landed.y);
    if(shrubAt(landed)||disasters.wet(landed))return {to:{...landed},roll:0};
    let left=A.distance(from,landed)*(ROLL[start]??0)*(club==='wedge'?.45:club==='driver'?1.3:1)*(1-.65*away.wearAt(landed));
    const ux=Math.cos(dir),uy=Math.sin(dir);let p={...landed},moved=0;
    for(let i=0;i<80&&left>.001;i++){
      const step=Math.min(.15,left/Math.max(1,FRICTION[A.material(s,p.x,p.y)]??4)),q={x:p.x+ux*step,y:p.y+uy*step};
      const m=A.material(s,q.x,q.y);
      if(m==='water'||m==='outside'||disasters.wet(q))return {to:q,roll:moved+step,wet:true};
      if(disasters.blocked(q))break;
      p=q;moved+=step;
      if(pin&&m==='green'&&A.distance(p,pin)<holeR)return {to:{...pin},roll:moved,holed:true};
      if(m==='bunker'||shrubAt(p))break;
      left-=step*(FRICTION[m]??4);
    }
    return {to:p,roll:moved};
  }
  // Drop beside a lost ball: the nearest clear spot no closer to the hole.
  function dropNear(p,pin){
    const base=A.distance(p,pin);
    for(const radius of [.7,1,1.4,1.9,2.5])for(let k=0;k<12;k++){
      const a=k/12*Math.PI*2,q={x:p.x+Math.cos(a)*radius,y:p.y+Math.sin(a)*radius};
      if(!A.valid(q.x,q.y)||A.distance(q,pin)<base-.05)continue;
      const m=A.material(s,q.x,q.y);
      if(['water','outside','green','tee'].includes(m)||disasters.wet(q)||disasters.blocked(q)||LOST_SHRUBS.has(shrubAt(q)))continue;
      return q;
    }
    return {...p};
  }
  // Difficulty (December 23, 2026). Only the player's own shots use these; golfers are unchanged.
  // zone: two-click straight half-width; mis: timing beyond which a shot is topped or fat;
  // spread/dist: natural scatter; cup/past: putt capture radius and how far past it may roll (tiles);
  // chip: holing radius off the green; wind: drift multiplier; speed: meter time; brk: green break.
  const DIFFICULTY={
    casual:{id:'casual',name:'Casual',zone:.4,mis:2,spread:.5,dist:.5,cup:.02,past:.03,chip:.05,ace:.016,wind:1,speed:1.35,brk:0,read:0},
    club:{id:'club',name:'Club',zone:.15,mis:.7,spread:1.5,dist:1.4,cup:.02,past:.018,chip:.012,wind:3,speed:1,brk:0,read:0},
    tour:{id:'tour',name:'Tour',zone:.09,mis:.55,spread:1.75,dist:1.65,cup:.02,past:.013,chip:.01,wind:3.6,speed:.85,brk:0,read:0}
  };
  function diff(){return DIFFICULTY[s.difficulty]||DIFFICULTY.club}
  function setDifficulty(id){if(!DIFFICULTY[id])return;s.difficulty=id;touch();save()}
  function gauss(){return (Math.random()+Math.random()+Math.random()+Math.random()-2)*1.732}
  function grade(p){const e=(x,y)=>A.elevation(s,x,y);return {x:(e(p.x+.25,p.y)-e(p.x-.25,p.y))*2,y:(e(p.x,p.y+.25)-e(p.x,p.y-.25))*2}}
  // A putt rolls along a curve: the slope across the line bends it more as it slows, and the
  // slope along the line makes it run longer downhill and shorter uphill.
  const GIMME=1/A.YARDS; // 3 feet: conceded, one more stroke
  function puttPath(from,dir,length,bendMul=1){
    // Putts roll straight; only speed matters (Brent, December 23, 2026: no break).
    const ux=Math.cos(dir),uy=Math.sin(dir),L=length,bend=0;
    const pts=[];for(let i=1;i<=16;i++){const f=i/16,a=L*f,o=bend*f*f;pts.push({x:from.x+ux*a-uy*o,y:from.y+uy*a+ux*o,along:a})}
    return {pts,end:{x:pts[15].x,y:pts[15].y},length:L,bend};
  }
  function closestOnPath(from,pts,pin){
    let best={d:Infinity,along:0},prev={...from,along:0};
    for(const q of pts){
      const dx=q.x-prev.x,dy=q.y-prev.y,len2=dx*dx+dy*dy||1e-9,t=A.clamp(((pin.x-prev.x)*dx+(pin.y-prev.y)*dy)/len2,0,1);
      const cx=prev.x+dx*t,cy=prev.y+dy*t,d=Math.hypot(pin.x-cx,pin.y-cy);
      if(d<best.d)best={d,along:prev.along+(q.along-prev.along)*t};prev=q;
    }
    return best;
  }
  function windLanding(origin,target,club,mult=1){
    const wind=A.windAt(s);
    if(!wind||club==='putter')return target;
    const drift=A.distance(origin,target)*wind.mph*.004*(club==='wedge'?.75:1)*mult;
    return {x:target.x+wind.x*drift,y:target.y+wind.y*drift};
  }
  function projected(){
    const r=s.round;if(!r)return null;
    const dist=clubRange(r.club,lieAt(r.ball))*disasters.carry(r.ball,r.club==='putter')*slopeFactor(r.ball,r.aim)*r.power/100/A.YARDS;
    const dx=r.aim.x-r.ball.x,dy=r.aim.y-r.ball.y,n=Math.hypot(dx,dy)||1;
    if(r.club==='putter'){const P=puttPath(r.ball,Math.atan2(dy,dx),dist);return {...P.end,path:P.pts,roll:0,rollTo:P.end,bend:P.bend}}
    const land=windLanding(r.ball,{x:r.ball.x+dx/n*dist,y:r.ball.y+dy/n*dist},r.club,diff().wind*(r.club==='driver'?1.15:1));
    const rr=rollOut(r.ball,land,r.club,Math.atan2(land.y-r.ball.y,land.x-r.ball.x),s.holes[r.hole].pin,diff().chip);
    return {...land,rollTo:rr.to,roll:rr.roll};
  }
  function hit(timing,deliveredPower){
    const r=s.round;if(requests.active==='school'||!r||r.status!=='aim')return null;
    const h=s.holes[r.hole],from={...r.ball},aimAt={...r.aim},club=r.club,lie=lieAt(from),max=clubRange(club,lie)*disasters.carry(from,club==='putter');
    const power=A.clamp(deliveredPower??r.power,1,100)/100,angle=Math.atan2(r.aim.y-from.y,r.aim.x-from.x);
    const skew=A.clamp(timing,-1,1),putt=r.club==='putter';
    const hard=s.swingMode==='three';
    const D=diff(),err=hard?skew:Math.sign(skew)*Math.max(0,(Math.abs(skew)-D.zone)/(1-D.zone));
    const mishit=!putt&&Math.abs(skew)>D.mis?(Math.abs(skew)-D.mis)/(1-D.mis):0;
    const lieVar=lie==='pot'?1.8:lie==='bunker'||lie==='bush'?1.6:['rough','fescue','heather'].includes(lie)?1.3:1;
    const scatter=(putt?.018:club==='driver'?.06:club==='iron'?.045:.04)*D.spread*lieVar*(1+Math.abs(err)*1.5)*gauss();
    const tangent=putt?angle:angle+err*(hard?2:1)*(club==='driver'?.24:.17)*lieSpread(lie)*(.65+power*.55)+scatter;
    const spread=Math.max(.6,1+(putt?.07:club==='driver'?.06:club==='iron'?.06:.08)*D.dist*lieVar*gauss());
    const distance=max*slopeFactor(from,aimAt)*power*(putt?1+err*(hard?.35:.3):1-Math.abs(err)*(hard?.12:.06))*spread*(mishit?.7-.3*mishit:1)/A.YARDS;
    const putted=putt?puttPath(from,tangent,distance):null;
    let landed=putt?{...putted.end}:windLanding(from,{x:from.x+Math.cos(tangent)*distance,y:from.y+Math.sin(tangent)*distance},club,D.wind*(club==='driver'?1.15:1));
    // The steep sod face of a pot bunker sometimes throws the ball straight back down.
    let faced=false;
    if(lie==='pot'&&!putt&&Math.random()<(err===0?.15:.4)*Math.min(1.3,D.spread/1.5)){faced=true;landed={x:from.x+Math.cos(tangent)*.12,y:from.y+Math.sin(tangent)*.12}}
    let mat=A.material(s,landed.x,landed.y),msg='',penalty=false,holed=false;
    const clipped=disasters.strike(from,landed,club)||feedback.survey.treeOnShot(from,landed,club);
    if(clipped){
      const cut=Math.max(.5,clipped.along*.82);
      landed={x:from.x+Math.cos(tangent)*cut,y:from.y+Math.sin(tangent)*cut};
      mat=A.material(s,landed.x,landed.y);msg='Clipped a tree. ';
    }
    // Casual is generous around the hole, except from the tee, so an ace stays something to talk about.
    const holeR=r.strokes===0?D.ace??D.chip:D.chip;
    const carryAt={...landed};let rollHoled=false,lost=null;
    if(!putt){
      const rr=rollOut(from,landed,club,Math.atan2(landed.y-from.y,landed.x-from.x),h.pin,holeR);
      landed=rr.to;rollHoled=!!rr.holed;mat=A.material(s,landed.x,landed.y);
    }
    const free=!putt&&!rollHoled&&disasters.relief(landed);if(free){landed=free;mat=A.material(s,landed.x,landed.y)}
    const rollEnd={...landed};let lipped=false,gimme=false;if(lie==='bunker'||lie==='pot')r.sand=r.hole;
    r.strokes++;
    const damagePenalty=disasters.wet(landed);
    if(damagePenalty||mat==='water'||mat==='outside'){
      msg=damagePenalty?'Temporary penalty area. Replay from your last lie.':mat==='water'?'Splash! One penalty stroke. Replay from your last lie.':'Out of bounds. One penalty stroke. Replay from your last lie.';
      penalty=true;r.strokes++;
    } else {
      const left=A.distance(landed,h.pin);
      let puttIn=false;
      if(putt&&!clipped){
        const c=closestOnPath(from,putted.pts,h.pin);
        puttIn=c.d<D.cup&&putted.length-c.along<=D.past&&putted.length>=c.along-D.cup*.5;
        lipped=!puttIn&&c.d<D.cup*2.2&&putted.length>c.along;
      }
      if(putt&&puttIn){const c=closestOnPath(from,putted.pts,h.pin);putted.pts=[...putted.pts.filter(q=>q.along<c.along),{...h.pin,along:c.along}]}
      if(putt?puttIn:left<holeR){
        holed=true;landed={...h.pin};
      }
      if(rollHoled){holed=true;landed={...h.pin}}
      if(!holed&&A.distance(landed,h.pin)<=GIMME&&mat!=='water'&&!LOST_SHRUBS.has(shrubAt(landed))){gimme=true;holed=true;r.strokes++;landed={...h.pin}}
      lost=!holed&&LOST_SHRUBS.has(shrubAt(landed))?shrubAt(landed):null;
      if(lost){
        // On a signature course the caddie finds a good share of them.
        const found=A.own()?.caddie&&Math.random()<.75;
        if(!found){penalty=true;r.strokes++}
        landed=dropNear(landed,h.pin);
        msg+=found?'Into the gorse, but your caddie found it. No penalty.':(lost==='gorse'?'Into the gorse':'Into a cactus')+'. Lost ball: one penalty stroke and a drop beside it.';
      }
      r.ball={...landed};
      if(!holed&&!lost)msg+=(Math.abs(err)<.14?'Clean strike. ':'')+(lieAt(landed)==='green'?(putt?'Rolled '+Math.round(A.distance(from,landed)*A.YARDS*3)+' ft, ':'On the green, ')+Math.round(A.distance(landed,h.pin)*A.YARDS*3)+' ft to the hole.':Math.round(A.distance(from,landed)*A.YARDS)+' yd to the '+(A.lies[lieAt(landed)]||'rough').toLowerCase()+'.');
    }
    if(holed||r.strokes>=h.par+6){
      r.status='holed';r.scores.push({index:r.hole,strokes:r.strokes,par:h.par});recordHoleScore(h,r.strokes);s.best[h.id]=Math.min(s.best[h.id]||Infinity,r.strokes);post('mine',h,r.strokes);if(!SIG)tv.played(h);
      try{window.FairTrack&&window.FairTrack.firstHole()}catch{}
      if(holed&&!SIG){
        if(putt&&!gimme&&A.distance(from,h.pin)*A.YARDS*3>=20)tally('longPutt');
        if(!gimme&&!putt&&r.strokes>1&&lie!=='green')tally('chipIn');
        if(r.sand===r.hole&&r.strokes<=h.par)tally('sandSave');
      }
      if(holed){
        celebrate('firstHole',{hole:h.id,strokes:r.strokes,par:h.par});
        if(r.strokes===1)celebrate('ace',{hole:h.id,yards:h.yards},{repeat:true});
        else if(r.strokes<=h.par-2)celebrate('eagle',{hole:h.id,strokes:r.strokes,par:h.par});
      }
      msg=holed?scoreName(r.strokes,h.par)+'! In the cup in '+r.strokes+'.':'Pick up at '+r.strokes+' strokes. The next tee awaits.';
    }else recommend();
    if(!SIG&&!penalty&&lie==='tee'&&club==='driver')tally('drive',Math.floor(A.distance(from,landed)*A.YARDS));
    const contact=mishit?(skew<0?'Topped it':'Hit it fat'):(hard?Math.abs(err)<.09:err===0)?'Square contact':err<0?'Pulled left':'Pushed right';
    if(lipped&&!holed)msg='Lipped out. '+msg;
    if(gimme)msg='Inside 3 ft, that\'s a gimme. '+msg;
    if(free&&!holed)msg='Marked ground. Free drop at Gus’s spot. '+msg;
    if(faced&&!holed)msg='Caught the face of the pot bunker. '+msg;
    msg=Math.round(power*100)+'% power · '+contact+'. '+msg.replace('Clean strike. ','');
    r.message=msg;const prize=SIG&&!penalty?SIG.shot(h.id,gimme?r.strokes-1:r.strokes,lieAt(landed),holed):null;touch();save();try{window.FairTrack&&window.FairTrack.active('shot');if(r.hole===3)window.FairTrack&&window.FairTrack.hole4('first_shot')}catch{}return {gimme,from,to:lost?rollEnd:landed,land:putt?null:penalty&&!lost?landed:carryAt,path:putt?putted.pts:null,aim:aimAt,club,curve:(A.hash(r.strokes+r.hole*19,s.day+(s.mapSeed||0),223)-.5)*2,power:Math.round(power*100),penalty,holed,putt,prize,message:msg};
  }
  function scoreName(strokes,par){
    if(strokes===1)return 'Hole in one';const n=strokes-par;
    return n<=-3?'Albatross':n===-2?'Eagle':n===-1?'Birdie':n===0?'Par':n===1?'Bogey':n===2?'Double bogey':'Hole complete';
  }
  function nextPlayerHole(r,index,reason){
    r.hole=index;r.ball={...s.holes[index].tee};r.strokes=0;r.status='aim';r.message=reason;recommend();
  }
  function finishPlayerRound(r){
    s.round=null;
    if(!r.scores.length)return null;
    const result={scores:r.scores,total:r.scores.reduce((n,v)=>n+v.strokes,0),par:r.scores.reduce((n,v)=>n+v.par,0),day:s.day,single:r.single};
    if(SIG)return result;
    s.history.unshift(result);s.history=s.history.slice(0,15);if(!r.single)s.personalRounds=(s.personalRounds||0)+1;post('round',result);
    checkGoals();return result;
  }
  function redirectPlayer(){
    const r=s.round;
    if(!r||!disasters.closed(s.holes[r.hole].id))return;
    const next=disasters.openIndex(r.hole+1,r.end);
    if(next<0)finishPlayerRound(r);
    else nextPlayerHole(r,next,'The damaged hole is closed. Your round continues here.');
    roundDiversion++;
  }
  function advance(){
    const r=s.round;if(!r||r.status!=='holed')return null;
    const next=disasters.openIndex(r.hole+1,r.end);
    const result=next<0?finishPlayerRound(r):null;
    if(SIG)s.minutes+=8;
    if(next>=0)nextPlayerHole(r,next,next===r.hole+1?'A fresh tee. Pick your line.':'A closed hole was skipped. Pick your line.');
    touch();save();return result;
  }
  function stopRound(){s.round=null;touch();save()}
  function formatTime(minutes=nightClock()){
    const hr=Math.floor(minutes/60),min=minutes%60;return (hr%12||12)+':'+String(min).padStart(2,'0')+(hr>=12?' PM':' AM');
  }
  function clock(action){
    if(action==='pause')s.paused=!s.paused;
    else {s.speed=action;s.paused=false}
    touch();save();
  }
  // Back after real days away? Work it out before the first save moves the clock on.
  if(Number.isFinite(lastSeen)){s.away.seen=lastSeen;try{away.check()}catch(e){console.error(e)}}
  checkingAway=false;
  function backFromAway(){checkingAway=true;let r=null;try{r=away.check()}catch(e){console.error(e)}checkingAway=false;save();return r}
  // A flag or route left moved with no disaster to explain it goes back where it belongs.
  if(!SIG)for(const h of s.holes)if(h.temp&&s.disasters?.active?.hole!==h.id)holeWork(h.id).restore();
  try{window.FairTrack&&window.FairTrack.init(s,save)}catch{}
  window.FairGame={tally,buildTime,paceBuilds,goalsNow,feed,visits,upgrades,buildProgress,buildLeft,get s(){return s},get revision(){return revision},get changed(){return changed},get phaseProgress(){return elapsed},get minuteProgress(){return s.night||!beat?elapsed:Math.min(1,(beat-1+elapsed)/STEPS)},STEP_RATE,get saveOk(){return saveOk},get lastAdmission(){return lastAdmission},
    sunrise,get goingHome(){return goingHome},clubs,venues,tv,weekly,marketing,casino,casinoPending,FAIR_FEE,advanceAward,YARDS:A.YARDS,routeNotes,fairFee,growing,duesInfo,setDues,membersAt,splitCourses,COURSE,MAX_HOLES,get roundDiversion(){return roundDiversion},setBuilding,get building(){return building},away,backFromAway,eggEarn,moveProp,holeRatings,lieAt,shrubAt,diff,setDifficulty,DIFFICULTY,toastNow,closeToast,celebrationNow,celebrate,ratingReached,controversy:contro,controversyPending,inbox,club,feedback,chatter,disasters,offers,requests,amenityStatus,assessments,assessmentProjects,assessmentOptions,projectFunds,assessmentSupport,proposeAssessment,marshal,marshalCost,marshalWages,hireMarshal,pathQuote,BRIDGE_COST,namePending,disasterAlertPending,announceDisaster,incidentFacts,answerIncident,feeOn,lowered,shortCourse,bookingPaused:paused,celebrationPending,closeCelebration,setName,logoPending,setLogo,CLUB_NAME,startOver,charterPending,chooseCharter,decideRequest,nextLand,LAND_TIERS,HOLE_COST,money,save,touch,onMapChange,expandLand,thought,guestClub,upkeep,rating,goal,objectives,beginEdit,place,endEdit,undo,validEndpoint,validBend,holeLine,holeTarget,lineYards,checkHole,makeHole,MIN_HOLE_YD,setFee,tick,clubRange,startRound,setClub,aim,aimOffset,nudgeAim,setPower,projected,hit,advance,stopRound,formatTime,clock,scoreName,startTerrain};
})();
