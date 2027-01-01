(window.FairBuild||={})['disasters.js']='sig184';
/* Temporary damage lives outside the course design and is reconciled at opening. */
(() => {
  'use strict';
  const A=window.FairWorld;
  const types={
    boar:{name:'Wild boar invasion',headline:'Hog wild!',area:'fairway',weight:24,major:.06,cost:620,days:3,color:'#8a5a38',
      text:'A family of wild boars turned this fairway into an all-you-can-eat buffet. The boars left no forwarding address.',
      impact:'Rutted turf cuts carry and makes the ball skid.',quotes:['Apparently, the boars played through.','That’s a bold new approach to aeration.'],memory:'Remember when the boars booked the first tee time?'},
    prank:{name:'Senior prank',headline:'Senior prank gone wrong',area:'green',weight:1.2,major:.20,cost:1150,days:4,color:'#61553f',
      text:'Local high school seniors celebrated graduation by doing donuts on the first green. Police have no leads. The groundskeeper has several opinions.',
      impact:'Tire ruts slow putts and can close the hole.',quotes:['Those kids have a better short game than I do.','I’ve seen better greens in a Walmart parking lot.'],memory:'Those tire tracks used to have a better read than I did.'},
    lightning:{name:'Lightning strike',headline:'The tree lost the playoff',area:'fairway edge',weight:17,major:.10,cost:820,days:3,color:'#554237',
      text:'Lightning dropped a tree across the line of play. The tree had been a member in good standing.',
      impact:'A fallen tree can intercept low shots. Carts detour around it.',quotes:['Is that ground under repair or a new architectural feature?','I thought the tree was supposed to stay on the other side of the fairway.'],memory:'I still aim around the tree that used to be here. Old habits.'},
    flood:{name:'Flash flood',headline:'The bunkers took on water',area:'bunkers and paths',weight:11,major:.26,cost:1480,days:4,color:'#509fad',
      text:'A flash flood filled the bunkers and hit low-lying paths. The sand is now listed as waterfront property.',
      impact:'Water collects in low spots and any affected bridges are out of service.',quotes:['I brought a sand wedge. Should’ve brought a paddle.','The bunker has a water hazard inside it now.'],memory:'I’m glad the bunker gave up on being a swimming pool.'},
    irrigation:{name:'Irrigation failure',headline:'The sprinklers got carried away',area:'fairway',weight:21,major:.09,cost:900,days:3,color:'#6caeae',
      text:'An irrigation line burst and left standing water across the fairway. At least the afternoon watering is taken care of.',
      impact:'Standing water plays as a temporary penalty area.',quotes:['I didn’t think this club offered a splash pad.','That sprinkler got more carry than my driver.'],memory:'Last time this fairway had a tide chart.'},
    sinkhole:{name:'Sinkhole',headline:'That’s one way to get a hole in one',area:'fairway',weight:4,major:1,cost:2400,days:5,color:'#422d2a',
      text:'A section of fairway collapsed. The grounds crew is asking everyone to stop calling it the new cup.',
      impact:'The collapsed ground is unsafe. This hole stays closed until repairs are complete.',quotes:['Is that ground under repair or a new architectural feature?'],memory:'I was here when the fairway swallowed itself. What a round.'},
    goose:{name:'Goose invasion',headline:'What the flock?',area:'green',weight:23,major:0,cost:470,days:2,color:'#6c6a49',
      text:'A gang of aggressive geese has claimed this green. Negotiations have broken down.',
      impact:'Golfers dislike the mess and putts lose a little speed.',quotes:['I’m not arguing with a goose over a three-foot putt.','The geese waived us through. I didn’t ask twice.'],memory:'I still check for geese before I line up a short putt.'},
  };
  const protection={
    insurance:{name:'Disaster insurance',daily:32,detail:'From the next game day, covers 55% of the repair bill above a $200 deductible, up to $2,500 per incident. Prank damage is excluded. Cancel any time.'},
    gate:{name:'Entrance gates',cost:1250,risk:{prank:.38},detail:'Cuts the chance of overnight vehicle damage.'},
    camera:{name:'Security cameras',cost:950,risk:{prank:.27},detail:'Deters pranks after closing.'},
    patrol:{name:'Overnight security patrol',daily:22,risk:{prank:.35,boar:.12},detail:'Walks the course from closing to sunrise. Makes pranks and boar intrusions less likely. Cancel any time.'},
    drainage:{name:'Improved drainage',cost:2200,risk:{flood:.48,irrigation:.30,sinkhole:.25},detail:'Reduces the risk of flood, standing water and washout damage.'},
    fence:{name:'Wildlife fencing',cost:1450,risk:{boar:.53,goose:.28},detail:'Reduces the chance of boars and geese reaching the course.'},
  };
  const QUIET=2,TENDER=2; // days a quiet course takes off a repair, and days fresh sod stays tender
  const count=(n,s)=>n+' '+s+(n===1?'':'s');
  function create(s,api,random=Math.random){
    const between=(lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
    if(s.disasters?.active&&(s.disasters.active.repair||s.disasters.active.deferred))s.disasters.active.announced=true;
    const book=s.disasters ||= {active:null,history:[],protection:{},due:s.day+between(20,40),minute:random()<.88?480:between(570,870)};
    let damageKeys=new Map(),indexed=null,remaining=-1;
    const risk=id=>Object.entries(protection).reduce((p,[key,config])=>
      p*(book.protection[key]!==undefined?1-(config.risk?.[id]||0):1),1);
    const patrolling=()=>!!book.patrol&&s.day<=book.patrol.until;
    function schedule(lo,hi){
      book.due=s.day+between(lo,hi);
      book.minute=random()<.88?480:between(570,870);
    }
    const openIndex=(start,end=s.holes.length-1)=>{
      for(let index=start;index<=end;index++)if(!closed(s.holes[index]?.id))return index;
      return -1;
    };
    const closed=id=>!!book.active?.closures.includes(id)||(id!=null&&api.building?.()===id);
    const intensity=incident=>incident?.filled&&incident.id==='boar'?0:incident?Math.ceil(incident.tiles.length*(incident.repair?.daysLeft??1)/(incident.repair?.days??1)):0;
    const tiles=()=>book.active?.tiles.slice(0,intensity(book.active))||[];
    function at(point){
      const incident=book.active,n=intensity(incident);
      if(indexed!==incident||remaining!==n){
        indexed=incident;remaining=n;damageKeys=new Map(tiles().map(tile=>[A.key(tile.x,tile.y),tile]));
      }
      return damageKeys.get(A.key(point.x,point.y));
    }
    function condition(hole){
      const incident=book.active;
      return incident?.hole===hole&&incident.tiles.length?intensity(incident)/incident.tiles.length:0;
    }
    function locate(id,hole,major){
      const leaf=types[id],green=leaf.area==='green';
      const route=(hole.points||[[hole.tee.x,hole.tee.y],[hole.pin.x,hole.pin.y]]).map(([x,y])=>({x,y}));
      const samples=[];
      for(let i=1;i<route.length;i++){
        const a=route[i-1],b=route[i],steps=Math.ceil(A.distance(a,b)*2);
        for(let n=0;n<steps;n++)samples.push({x:a.x+(b.x-a.x)*n/steps,y:a.y+(b.y-a.y)*n/steps});
      }
      const interior=samples.slice(Math.floor(samples.length*.30),Math.ceil(samples.length*.72));
      // A sinkhole opens in the fairway itself, where there's the most turf to lose.
      const turf=p=>{let n=0;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(A.material(s,p.x+i,p.y+j)==='fairway')n++;return n},most=id==='sinkhole'?Math.max(0,...interior.map(turf)):0;
      const wooded=id==='lightning'?spotsNearTrees(hole):[],spots=wooded.length?wooded:most?interior.filter(p=>turf(p)>=most*.75):interior;
      let center=green?hole.pin:spots[between(0,Math.max(0,spots.length-1))]||route[0];
      const nearby=(point,size,filter)=>{
        const cells=[],x=Math.floor(point.x)-Math.floor(size/2),y=Math.floor(point.y)-Math.floor(size/2);
        for(let j=0;j<size;j++)for(let i=0;i<size;i++){
          const p={x:x+i+.5,y:y+j+.5};
          if(A.valid(p.x,p.y)&&filter(p))cells.push(p);
        }
        return cells;
      };
      let bridge=null,bunker=null,fallen=null;
      if(id==='flood'){
        const low=nearby(hole.pin,11,p=>A.material(s,p.x,p.y)==='bunker');
        if(low.length)bunker=low[between(0,low.length-1)];
        const bridges=Object.keys(s.bridges||{}).map(key=>key.split(',').map(Number)).map(([x,y])=>({x:x+.5,y:y+.5}))
          .filter(p=>samples.some(sample=>A.distance(sample,p)<5)).sort((a,b)=>A.distance(a,bunker||center)-A.distance(b,bunker||center));
        bridge=bridges[0]||null;
        center=bunker||bridge||center;
      }
      if(id==='lightning'){
        const trees=A.props(s).filter(p=>['oak','birch','pine','cypress','palm'].includes(p.kind)&&A.distance(p,center)<3.6).sort((a,b)=>A.distance(a,center)-A.distance(b,center));
        fallen=trees[0]||null;
      }
      const radius=green?3:major?6:5;
      const effect={boar:'turf',prank:'turf',lightning:'scorch',flood:'water',irrigation:'water',sinkhole:'crater',goose:'droppings'}[id];
      const site=nearby(center,radius,p=>{
        const mat=A.material(s,p.x,p.y);
        if(s.holes.some(h=>h.id!==hole.id&&Math.min(A.distance(p,h.tee),A.distance(p,h.pin))<2))return false;
        if(green)return mat==='green'||A.distance(p,center)<.85;
        if(!['fairway','rough','bunker','fringe'].includes(mat)||A.distance(p,hole.tee)<1.5||A.distance(p,hole.pin)<1.5)return false;
        if(id==='flood'&&bunker)return mat==='bunker'||A.distance(p,bunker)<1.6;
        return A.distance(p,center)<radius*.53;
      }).sort((a,b)=>A.distance(a,center)-A.distance(b,center)||A.hash(a.x,a.y,818)-A.hash(b.x,b.y,818))
        .slice(0,green?9:major?19:12).map(p=>({x:p.x,y:p.y,effect}));
      if(!site.length&&A.valid(center.x,center.y))site.push({...center,effect});
      // A burst pipe floods one stretch and leaves another without water.
      if(id==='irrigation'&&site.length){
        const free=(p,kinds)=>kinds.includes(A.material(s,p.x,p.y))&&A.distance(p,hole.tee)>1.4&&A.distance(p,hole.pin)>1.5&&!site.some(q=>A.key(q.x,q.y)===A.key(p.x,p.y));
        let dry=[];
        for(const kinds of [['fairway'],['fairway','rough','fringe']])if(dry.length<5)for(const far of samples)if(A.distance(far,center)>2.6){const cells=nearby(far,5,p=>free(p,kinds)&&A.distance(p,far)<2.1).sort((a,b)=>A.distance(a,far)-A.distance(b,far)).slice(0,10);if(cells.length>dry.length)dry=cells}
        site.push(...dry.map(p=>({x:p.x,y:p.y,effect:'dry'})));
      }
      const tiles=bridge?[{...bridge,effect:'bridge'},...site.filter(p=>A.key(p.x,p.y)!==A.key(bridge.x,bridge.y))]:site;
      return {center,tiles,fallen,bridge:!!bridge,bunker:!!bunker};
    }
    // Which hole it hits. Lightning needs a tree, a drained hole doesn't flood, new pipe holds, and a patched one is the first to go.
    function pickHole(id){
      const all=s.holes,any=list=>list[between(0,list.length-1)];let list=all;
      if(id==='lightning')list=all.filter(h=>spotsNearTrees(h).length);
      if(id==='flood')list=all.filter(h=>!book.drained?.includes(h.id));
      if(id==='irrigation'){const old=book.patch&&all.find(h=>h.id===book.patch.hole);if(old&&random()<.6)return old;list=all.filter(h=>!(book.pipes?.[h.id]>=s.day))}
      return any(list.length?list:all);
    }
    const TREES=['oak','birch','pine','cypress','palm'];
    function middleOf(hole){const line=(hole.points||[[hole.tee.x,hole.tee.y],[hole.pin.x,hole.pin.y]]).map(([x,y])=>({x,y})),out=[];for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],n=Math.ceil(A.distance(a,b)*2);for(let k=0;k<n;k++)out.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n})}return out.slice(Math.floor(out.length*.30),Math.ceil(out.length*.72))}
    function spotsNearTrees(hole){const trees=A.props(s).filter(p=>TREES.includes(p.kind));return middleOf(hole).filter(q=>trees.some(t=>A.distance(t,q)<2.6)&&A.distance(q,hole.tee)>2.5&&A.distance(q,hole.pin)>2.5)}
    function begin(id,where){
      const def=types[id],hole=where||(id==='prank'?s.holes[0]:pickHole(id));
      const major=random()<def.major;
      const site=locate(id,hole,major);
      if(!site.tiles.length)return;
      const closedHole=id==='sinkhole'||major&&['prank','flood','irrigation','lightning'].includes(id);
      const baseline=(s.finished||[]).slice(0,5);
      const losses=baseline.map(day=>{
        const receipts=day.receipts||{};
        return (s.charter?.mode==='private'?0:receipts.green||0)+(receipts.snacks||0)+(receipts.cart||0)+(receipts.shop||0)+(receipts.grill||0)+(receipts.rental||0)+(receipts.caddie||0)+(receipts.drone||0)+(receipts.lessons||0)+(receipts.atm||0);
      });
      const days=def.days+(major?1:0);
      book.active={id,type:def.name,day:s.day,minute:s.minutes,hole:hole.id,holeName:hole.name,severity:major?'Major':'Minor',
        ...site,closures:closedHole?[hole.id]:[],estimate:Math.round(def.cost*(major?1.7:1)*(.86+random()*.28)/10)*10,days,
        insuredOn:book.protection.insurance??null,baseline:losses.length?losses.reduce((a,b)=>a+b,0)/losses.length:0,revenueLost:0,repair:null};
      schedule(20,40);
      api.notify(def.headline,def.text+' '+location(book.active)+'. Standard repair estimate '+api.money(book.active.estimate)+'.','disaster',!window.FairIncidentStory?.has(id,book.active));
      api.changed();
    }
    // Lay out an incident exactly as begin() would, without starting it or
    // touching the save. Used for the announcement preview.
    function previewIncident(id){
      const def=types[id];if(!def||!s.holes.length)return null;
      const hole=id==='prank'?s.holes[0]:s.holes[Math.min(1,s.holes.length-1)],major=id==='sinkhole';
      const site=locate(id,hole,major);if(!site.tiles.length)return null;
      const closedHole=id==='sinkhole'||major&&['prank','flood','irrigation','lightning'].includes(id);
      return {id,type:def.name,day:s.day,minute:480,hole:hole.id,holeName:hole.name,severity:major?'Major':'Minor',...site,
        closures:closedHole?[hole.id]:[],estimate:Math.round(def.cost*(major?1.7:1)/10)*10,days:def.days+(major?1:0),
        insuredOn:null,baseline:0,revenueLost:0,repair:null,announced:true,preview:true};
    }
    function location(incident){
      const area=incident.id==='flood'?
        (incident.bunker?(incident.bridge?'bunkers and bridge':'bunkers'):(incident.bridge?'bridge and low ground':'low ground')):types[incident.id].area;
      return 'Hole '+incident.hole+' · '+incident.holeName+' · '+area;
    }
    // Two-moment stories (incident-story.js): the first choice starts one, Gus comes back once at the next opening, and the
    // second choice settles it. Incidents without a story (every other disaster, older saves) go on exactly as before.
    const story=()=>book.active?.story||null;
    const followPending=()=>{const t=story();return !!t&&t.due!=null&&!t.answer};
    // The other six run on incident-plans.js: a price, a number of days and what each choice changes.
    const planned=(incident=book.active)=>incident&&window.FairIncidentPlans?.PLANS[incident.id]?.[incident.story?.choice]||null;
    const covers=(gross,incident)=>incident.insuredOn!==null&&incident.insuredOn<incident.day&&incident.id!=='prank'?Math.min(2500,Math.round(Math.max(0,gross-200)*.55)):0;
    function priced(rule,incident=book.active){
      if(rule.flat){const cost=rule.flat(incident,book);return {gross:cost,covered:0,cost}}
      const p=rule.price||0,gross=p==='emergency'?Math.round(incident.estimate*1.65/10)*10:p==='standard'?incident.estimate:Math.round(incident.estimate*p/10)*10,covered=covers(gross,incident);
      const cost=gross-covered;return {gross,covered,cost:rule.credit&&!incident.preview?Math.min(cost,Math.max(0,Math.floor(s.cash))):cost,short:rule.credit&&!incident.preview&&s.cash<cost};
    }
    // The two choices on an announcement, priced: used by the screen and by choose() below.
    function plans(incident=book.active){
      const list=window.FairIncidentPlans.PLANS[incident.id];
      return Object.fromEntries(Object.entries(list).map(([id,p])=>[id,{...priced(p,incident),days:p.days(incident),closed:!!p.closed?.(incident),wait:p.wait?.(incident)||1,used:!!p.used}]));
    }
    const work=()=>{const incident=book.active;return {s,book,incident,random,between,risk,finish,hole:s.holes.find(h=>h.id===incident.hole),work:api.holeWork(incident.hole),
      left(n){incident.repair.daysLeft=n;incident.repair.days=Math.max(incident.repair.days,n)},tender(){book.turf={hole:incident.hole,tiles:incident.tiles.map(({x,y})=>({x,y})),day:s.day,until:s.day+TENDER-1}}}};
    function choose(id){
      const incident=book.active,rule=window.FairIncidentPlans.PLANS[incident.id][id],plan=plans(incident)[id];
      if(s.cash<plan.cost)return 'The club needs '+api.money(plan.cost)+' for that.';
      if(plan.cost)api.spend(plan.cost,'repair');
      incident.story={choice:id,day:s.day,minute:s.minutes,groups:[],scores:0,over:0,drops:0,times:[]};
      incident.repair={gross:plan.gross,covered:plan.covered,cost:plan.cost,mode:id,days:plan.days,daysLeft:plan.days,ordered:s.day};
      incident.closures=plan.closed?[incident.hole]:[];rule.start?.(work());api.changed();return '';
    }
    // What golfers did on the hole since the first choice. Gus only reports what really happened.
    function through(g,hole,strokes){
      const t=story(),incident=book.active,now=s.day*1440+s.minutes,mins=g.holeStarted!=null&&!g.eventId?now-g.holeStarted+slow(hole.id):null;
      const usable=mins!=null&&mins>0&&mins<150;
      if(incident?.hole===hole.id&&t&&planned()){
        if(t.answer||g.eventId)return;const key=g.teeGroup??'g'+g.id;if(!t.groups.includes(key))t.groups.push(key);t.scores++;t.over+=strokes-hole.par;if(usable)t.times.push(mins);
      }else if(usable&&incident?.hole!==hole.id){const list=((book.pace||={})[hole.id]||=[]);list.push(mins);if(list.length>60)list.shift()}
    }
    // Timed from the first tee shot, plus the drive round, so a queue at the tee doesn't count against the detour.
    // Minutes a detour adds, measured against the same hole before the water came. Null until there's enough of both.
    function extraMinutes(){const t=story(),old=book.pace?.[book.active?.hole]||[],mid=a=>{const q=[...a].sort((x,y)=>x-y),k=q.length>>1;return q.length%2?q[k]:(q[k-1]+q[k])/2};if(!t?.times||t.times.length<8||old.length<12)return null;const n=Math.round(mid(t.times)-mid(old));return n>=2?n:null}
    // Marked ground: a ball that ends in it is dropped for free.
    function relief(p,again){const i=book.active;if(!i?.drop)return null;const cells=i.filled?i.tiles:tiles();return cells.some(t=>t.effect!=='dry'&&Math.floor(t.x)===Math.floor(p.x)&&Math.floor(t.y)===Math.floor(p.y))?{...(again&&i.past||i.drop)}:null}
    const dropped=()=>{const t=story();if(t&&!t.answer&&t.drops!=null)t.drops++};
    const slow=id=>book.active?.hole===id&&book.active.slow||0,spaced=()=>!!book.active?.spaced,opensLate=()=>book.active?.late?book.active.until:0;
    function openingPlanned(incident,t,plan){
      incident.repair.daysLeft=Math.max(0,incident.repair.daysLeft-1);
      if(t.answer){if(!incident.repair.daysLeft)finish();return}
      if(t.due!=null||s.day-t.day<(plan.wait?.(incident)||1))return;
      if(plan.used&&!t.groups.length){if(!incident.repair.daysLeft)finish();return}
      t.due=s.day;t.branch=plan.branch;if(!incident.repair.daysLeft)incident.filled=s.day;plan.arrive?.(work());
    }
    function opening(){
      const incident=book.active,t=story(),plan=planned();
      if(plan){openingPlanned(incident,t,plan);return}
      if(incident.filled){if(t.answer)finish();return}
      if(incident.repair&&--incident.repair.daysLeft<=0){
        if(!t||t.answer){finish();return}
        incident.filled=s.day;
      }
      if(t&&!t.answer&&t.due==null){
        t.due=s.day;t.event=api.eventToday?.(incident.hole)||null;
        t.branch=incident.filled?'ready':t.event?'event':'till';
      }
    }
    // Settles the follow-up. Only a choice from the branch that's open counts, and only once.
    function answer(id){
      const incident=book.active,t=story();
      if(!followPending()||!window.FairIncidentStory.answers(t.branch).includes(id))return 'This has already been decided.';
      const rule=planned()&&window.FairIncidentPlans.ANSWERS[id];
      if(rule){
        const p=priced(rule);if(s.cash<p.cost)return 'The club needs '+api.money(p.cost)+' for that.';
        // The morning patrol and drainage are the club's own running and improvements, not repairs.
        if(id!=='patrol'&&p.cost)api.spend(p.cost,rule.flat?undefined:'repair');
        if(!rule.flat){incident.repair.cost+=p.cost;incident.repair.covered+=p.covered}
        t.answer=id;t.answered=s.day;t.paid=p.cost;rule.run(work());api.changed();return '';
      }
      t.answer=id;t.answered=s.day;
      if(id==='pause'&&incident.repair)incident.repair.daysLeft=Math.max(1,incident.repair.daysLeft-QUIET);
      if(id==='reopen'){book.turf={hole:incident.hole,tiles:incident.tiles.map(({x,y})=>({x,y})),day:s.day,until:s.day+TENDER-1};finish()}
      api.changed();return '';
    }
    // Fresh sod that was put straight back into play stays tender for a couple of days.
    const tender=()=>book.turf&&s.day<=book.turf.until?book.turf:null;
    const sodAt=p=>!!tender()?.tiles.some(t=>Math.floor(t.x)===Math.floor(p.x)&&Math.floor(t.y)===Math.floor(p.y));
    const sod=()=>book.active?.filled&&['sinkhole','boar'].includes(book.active.id)?book.active.tiles:tender()?.tiles||[];
    function finish(){
      const incident=book.active,{day,hole,holeName,id,severity,minute,revenueLost,repair}=incident;
      book.history.unshift({day,hole,holeName,id,severity,minute,revenueLost:Math.round(revenueLost),expense:repair.cost,
        covered:repair.covered,recovery:s.day-day,completed:s.day,...(incident.story?{story:{choice:incident.story.choice,branch:incident.story.branch||null,answer:incident.story.answer||null}}:{})});
      book.history=book.history.slice(0,50);
      if(planned(incident)){const w=api.holeWork(hole);w.restore();if(id==='lightning'&&incident.story.answer!=='plant')w.fell(incident.fallen)}
      book.active=null;
      if(book.due<=s.day+7)schedule(12,22);
      if(incident.story)api.notify('Gus',window.FairIncidentStory.closing(incident),'disaster',false);
      else api.notify('Back in play','Repairs on hole '+hole+' are complete. The grounds crew has declared victory.','disaster',false);
    }
    function tick(){
      if(s.minutes===480&&(book.active?.repair||story())){
        opening();api.changed();
      }
      if(book.active?.until&&s.minutes>=book.active.until){finish();api.changed()}
      // Geese nobody discouraged can come back to the same green.
      if(book.flock&&!book.active&&s.day>=book.flock.day&&s.minutes<600&&api.canStart()){const hole=s.holes.find(h=>h.id===book.flock.hole);delete book.flock;if(hole&&A.incidentAllowed(s.terrain,'goose')){begin('goose',hole);return}}
      if(book.active||s.day<book.due||s.minutes<book.minute||!api.canStart())return;
      // Wildlife incidents follow the landscape's wildlife rules (no boars on the links).
      const ids=Object.keys(types).filter(id=>A.incidentAllowed(s.terrain,id));
      if(book.patch&&s.day>book.patch.until)delete book.patch;
      const weight=id=>types[id].weight*(id==='irrigation'&&book.patch?2:1)*(id==='goose'&&patrolling()?0:1),total=ids.reduce((sum,id)=>sum+weight(id),0);
      let draw=random()*total;
      const id=ids.find(id=>(draw-=weight(id))<0)||ids.at(-1);
      if(random()>=risk(id)){schedule(8,15);return}
      begin(id);
    }
    function quote(mode){
      const incident=book.active;
      if(!incident)return null;
      const emergency=mode==='emergency',gross=emergency?Math.round(incident.estimate*1.65/10)*10:incident.estimate;
      const insured=incident.insuredOn!==null&&incident.insuredOn<incident.day&&incident.id!=='prank';
      const covered=insured?Math.min(2500,Math.round(Math.max(0,gross-200)*.55)):0;
      return {gross,covered,cost:gross-covered,days:emergency?1:Math.max(1,incident.days-(incident.story?.answer==='pause'&&incident.story.answered===s.day?QUIET:0))};
    }
    function repair(mode){
      const incident=book.active;
      if(incident&&!incident.repair&&!incident.announced&&window.FairIncidentPlans?.has(incident.id,incident)&&window.FairIncidentPlans.PLANS[incident.id][mode])return choose(mode);
      if(!incident||incident.repair||!['emergency','standard','defer'].includes(mode))return 'No repair decision is available.';
      const tell=()=>{if(!incident.announced&&!incident.story&&incident.id==='sinkhole')incident.story={choice:mode,day:s.day,minute:s.minutes}};
      if(mode==='defer'){tell();incident.deferred=true;api.changed();return ''}
      const plan=quote(mode);
      if(s.cash<plan.cost)return 'The club needs '+api.money(plan.cost)+' to schedule this repair.';
      api.spend(plan.cost,'repair');tell();
      incident.repair={...plan,mode,daysLeft:plan.days,ordered:s.day};
      api.changed();return '';
    }
    // What the player decided, for the gameplay numbers.
    function settle(mode){const id=book.active?.id,error=repair(mode);if(!error)try{window.FairTrack?.did('club_choice',id,mode)}catch{}return error}
    function invest(id){
      const item=Object.hasOwn(protection,id)&&protection[id];
      if(!item)return 'This protection option is unavailable.';
      if(book.protection[id]!==undefined){
        if(!item.daily)return 'This improvement is already installed.';
        delete book.protection[id];
      }else{
        const cost=item.cost??item.daily;
        if(s.cash<cost)return 'The club needs '+api.money(cost)+' to add this protection.';
        if(item.cost)api.spend(item.cost);
        book.protection[id]=s.day;
      }
      api.changed();return '';
    }
    const premium=()=>Object.entries(protection).reduce((sum,[id,item])=>sum+(book.protection[id]!==undefined?(item.daily||0):0),0)+(patrolling()?book.patrol.daily:0);
    function recordSlot(){
      const incident=book.active;
      if(!incident||s.minutes>=1080)return;
      const share=incident.closures.length?Math.min(.65,incident.closures.length/s.holes.length):.14*condition(incident.hole);
      incident.revenueLost+=incident.baseline*share/86;
    }
    const wet=p=>!book.active?.drop&&['water','crater'].includes(at(p)?.effect);
    function fallenAt(point){
      const tree=book.active?.fallen;
      return !!tree&&tree.x===point.x&&tree.y===point.y;
    }
    function strike(from,to,club){
      const incident=book.active;
      if(!incident||incident.id!=='lightning'||!tiles().length)return null;
      const x=to.x-from.x,y=to.y-from.y,d=x*x+y*y;
      if(!d)return null;
      const p=incident.center,t=((p.x-from.x)*x+(p.y-from.y)*y)/d;
      const miss=A.distance(p,{x:from.x+t*x,y:from.y+t*y});
      return t>.08&&t<1&&(club==='putter'||t<.28||t>.75)&&miss<(club==='putter'?.30:.42)?{along:Math.sqrt(d)*t,tree:p}:null;
    }
    function carry(p,putt){
      const effect=at(p)?.effect;
      if(!effect&&sodAt(p))return .88;
      return effect==='turf'?(putt?.79:.77):effect==='droppings'?(putt?.91:1):effect==='scorch'?.90:effect==='dry'?.95:1;
    }
    function blocked(p){
      const incident=book.active;
      return !!incident&&(['bridge','water','crater'].includes(at(p)?.effect)||
        incident.id==='lightning'&&A.distance(p,incident.center)<.68);
    }
    function remark(g,hole,point){
      const incident=book.active;
      if(point&&at(point)?.effect==='dry')return {id:'irrigation',text:g.id%2?'This stretch is so dry my ball left dust.':'Half the fairway’s a pond and this half’s a parking lot.',severity:'Minor'};
      if(point&&sodAt(point)){const lines=window.FairIncidentStory.SOD;return {id:'sinkhole',text:lines[g.id%lines.length],severity:'Minor'}}
      if(!incident||!point||(!at(point)&&!(incident.hole===hole&&A.distance(incident.center,point)<2.8)))return null;
      const quotes=types[incident.id].quotes;
      return {id:incident.id,text:quotes[g.id%quotes.length],severity:incident.severity};
    }
    function memory(g,hole){
      if(!g.returning||A.hash(g.id,s.day,911)>.12)return null;
      const event=book.history.find(item=>item.hole===hole&&s.day-item.completed>=3&&s.day-item.completed<=90);
      return event?types[event.id].memory:null;
    }
    // Starts one on purpose, for the preview controls (disaster-lab.js).
    function force(id,holeId){
      if(book.active||!types[id])return false;
      const hole=s.holes.find(h=>h.id===holeId)||s.holes[Math.min(3,s.holes.length-1)];begin(id,hole);return !!book.active;
    }
    return {plans,priced,through,extraMinutes,relief,dropped,slow,spaced,opensLate,patrolling,book,force,story,followPending,answer,sod,tender,tick,previewIncident,quote,repair:settle,invest,premium,recordSlot,location,tiles,at,wet,strike,fallenAt,carry,blocked,condition,closed,openIndex,remark,memory};
  }
  window.FairDisasters=Object.freeze({types,protection,create,count,QUIET,TENDER});
})();
