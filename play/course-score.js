(window.FairBuild||={})['course-score.js']='sig174';
/* The 0 to 100 course rating. Display only: the star rating that drives demand lives in feedback.js.
   Five factors with fixed weights, each built from signals the game already records (hole plans from
   survey.js, golfer reviews, per-hole tee waits, operating results). A daily snapshot at close lets the
   panel say what changed, and the strongest repeated signal becomes one next move and a small challenge. */
(() => {
  'use strict';
  const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
  const count=(n,unit)=>n+' '+unit+(n===1?'':'s');
  const avg=a=>a.length?a.reduce((n,v)=>n+v,0)/a.length:null;
  const round1=n=>Math.round(n*10)/10;
  const mins=n=>{const r=Math.round(n);return r+' minute'+(r===1?'':'s')};
  const FED_HOLES=8,REVIEW_WINDOW=48;
  // Review reasons that are complaints (see feedback.js quote()). Praise reasons never count against a hole.
  const COMPLAINTS={
    hungry:{label:'went hungry',fix:h=>'Put a snack hut, or send Maya with snacks, near hole '+h+'.',factor:'service'},
    clips:{label:'clipped a tree',fix:h=>'Thin the trees in hole '+h+'\u2019s landing area.',factor:'scenery'},
    trees:{label:'say trees crowd their line',fix:h=>'Clear or move the trees crowding hole '+h+'\u2019s shot line.',factor:'scenery'},
    long:{label:'walked a long way to the tee',fix:h=>'Move hole '+h+'\u2019s tee closer to the previous green, or pave a path to it.',factor:'layout'},
    cross:{label:'were wary of a crossing fairway',fix:h=>'Reroute hole '+h+' so it no longer crosses another hole.',factor:'layout'},
    same:{label:'found it too much like the last two holes',fix:h=>'Change hole '+h+'\u2019s length so it plays differently from the two before it.',factor:'layout'},
    pathgap:{label:'wanted a cart path to the tee',fix:h=>'Pave the walk to hole '+h+'\u2019s tee.',factor:'service'},
    easy:{label:'found it too easy',fix:h=>'Add a bunker or water beside hole '+h+'\u2019s landing area so golfers have a choice.',factor:'layout'},
    hard:{label:'found it too hard',fix:h=>'Give hole '+h+' a wider, safer landing area for newer golfers.',factor:'layout'},
    price:{label:'felt the fee was too high',fix:()=>'Lower the green fee a little, or improve the holes golfers grumble about.',factor:'reviews'}
  };
  // From 27 holes the second course is its own round: hole 19 is an opening tee and golfers eat before it.
  const inRound=(id,holes)=>holes>=27&&id>18?id-18:id;
  const FACTOR_KEYS=['reviews','layout','finance','scenery','service'];

  // Reviews that still describe the course as it is. Damage reviews only count while that hole is still
  // damaged; once it is repaired, fresh rounds carry the recovery.
  function freshReviews(game){
    const active=game.disasters?.book.active;
    return game.feedback.book.history.slice(-REVIEW_WINDOW).filter(r=>!(r.notes?.damage||r.reason==='damage')||active?.hole===r.hole||!!game.away?.review(r.hole));
  }
  function perGolferMean(records,read){
    const by=new Map();
    for(const r of records){const v=read(r);if(!Number.isFinite(v))continue;const row=by.get(r.guest)||[0,0];row[0]+=v;row[1]++;by.set(r.guest,row)}
    return avg(Array.from(by.values(),r=>r[0]/r[1]));
  }
  // Measurements behind the factors, also stored in the daily snapshot.
  function measure(game){
    const {s}=game,plans=game.feedback.survey.holes(),reviews=freshReviews(game),at=id=>inRound(id,s.holes.length);
    const holes={};
    for(const p of plans)holes[p.h.id]={walk:round1(p.walk),share:round1(p.share||0),cross:p.crossings.filter(id=>id<p.h.id).length,parRun:!!p.parRun,forced:round1(p.forced),
      blocked:round1(p.blocked),framed:round1(p.framed),dressed:p.dressed||0,choices:round1(p.choices),waits:[],complaints:{},missed:0,served:0};
    const patterns=new Map();
    for(const r of reviews){
      const h=holes[r.hole];if(!h)continue;
      // Hole 1's wait is golfers queuing for their tee time, not a layout problem.
      if(Number.isFinite(r.notes?.teeWait)&&at(r.hole)>1)h.waits.push(r.notes.teeWait);
      if(r.notes?.foodDue&&!r.notes?.bought&&at(r.hole)>FED_HOLES)h.missed++;
      if(r.notes?.bought)h.served++;
      if(COMPLAINTS[r.reason]&&r.overall<72){
        const k=r.hole+'|'+r.reason;const set=patterns.get(k)||new Set();set.add(r.guest);patterns.set(k,set);
      }
    }
    for(const [k,set] of patterns){const [hole,reason]=k.split('|');holes[hole].complaints[reason]=set.size}
    for(const h of Object.values(holes)){h.wait=h.waits.length?round1(avg(h.waits)):null;h.groups=h.waits.length;delete h.waits}
    const landmarks=new Set(),landmarkHoles=new Set();
    for(const r of reviews)if(r.notes?.landmark){landmarks.add(r.notes.landmark);landmarkHoles.add(r.hole)}
    return {holes,reviews,plans,people:new Set(reviews.map(r=>r.guest)).size,landmarks:[...landmarks],landmarkHoles:landmarkHoles.size};
  }

  // Golfers judge a course by its weakest holes too, so the weakest third counts extra.
  function weakWeighted(values){if(!values.length)return null;const sorted=values.slice().sort((a,b)=>a-b),k=Math.max(1,Math.round(values.length/3));return avg(values)*.6+avg(sorted.slice(0,k))*.4}
  function designLayoutOf(holeList){
    return weakWeighted(holeList.map(h=>{
      const walkCost=Math.max(0,h.walk-4)*4.6*(1-.45*h.share);
      const forcedCost=Math.max(0,h.forced-.25)*55;
      return clamp(96-Math.min(40,walkCost)-Math.min(40,h.cross*22)-(h.parRun?11:0)-forcedCost+Math.min(6,h.choices*14));
    }))??70;
  }
  function sceneryDesignOf(holeList){return weakWeighted(holeList.map(h=>clamp(58+h.framed*20+(h.dressed||0)*22-h.blocked*70)))??60}
  // Big scenery and club facilities add whole points on top of the five factors and the ceiling, so buying one
  // always shows. Each kind counts once. A landmark counts when it stands near a hole's route.
  function attractions(game){
    const {s}=game,A=window.FairWorld,range=A.sceneryRange.landmark,placed=new Map(),items=[];
    for(const p of Object.values(s.props||{}))if(p&&A.tools[p.kind]?.rating){if(!placed.has(p.kind))placed.set(p.kind,[]);placed.get(p.kind).push(p)}
    const lines=s.holes.map(h=>h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin]);
    const gap=(p,a,b)=>{const u=b.x-a.x,v=b.y-a.y,t=clamp(((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1),0,1);return Math.hypot(a.x+u*t-p.x,a.y+v*t-p.y)};
    const nearHole=p=>lines.some(l=>l.slice(1).some((b,i)=>gap(p,l[i],b)<=range));
    for(const [kind,t] of Object.entries(A.tools)){
      if(!t.rating)continue;
      const own=placed.get(kind)||[],facility=!!A.amenities[kind];
      items.push({kind,name:A.toolName(s.terrain,kind),points:t.rating,cost:t.cost,facility,built:own.length>0,counts:own.length>0&&(facility||own.some(nearHole))});
    }
    // Out and in: the 9th and 18th greens finishing by the clubhouse. A bonus only, nothing is lost for a
    // course that turns somewhere else, and holes past 18 don't add more.
    const routing=[[9,'The 9th comes home'],[18,'The 18th comes home']].map(([id,name])=>{
      const h=s.holes[id-1];return {kind:'home'+id,name,points:2,hole:id,built:!!h,yards:h?A.homeYards(h.pin):null,at:h?A.homeName(h.pin):'clubhouse',counts:A.comesHome(h)};
    });
    const noise=game.casino?.noise()||0,all=[...items,...routing];
    return {items,routing,noise,points:all.reduce((n,i)=>n+(i.counts?i.points:0),0)-noise,possible:all.reduce((n,i)=>n+i.points,0)};
  }
  // One hole on its own, 0 to 100, with the thing that helps it most and the thing that hurts it most (starvisit.js).
  function holeQuality(game,id){
    const m=measure(game),h=m.holes[id];if(!h)return {value:60,good:'',bad:'',fix:''};
    const walk=Math.min(40,Math.max(0,h.walk-4)*4.6*(1-.45*h.share)),cross=Math.min(40,h.cross*22),forced=Math.max(0,h.forced-.25)*55,crowded=h.blocked*70*.4;
    const layout=clamp(96-walk-cross-(h.parRun?11:0)-forced+Math.min(6,h.choices*14)),scenery=clamp(58+h.framed*20+(h.dressed||0)*22-h.blocked*70),design=layout*.6+scenery*.4;
    const active=game.disasters?.book.active,seen=game.feedback.book.history.filter(r=>r.hole===id&&(!(r.notes?.damage||r.reason==='damage')||active?.hole===id||!!game.away?.review(id))).slice(-14),people=new Set(seen.map(r=>r.guest)).size,mean=perGolferMean(seen,r=>r.overall);
    const value=clamp(mean===null?design:design+(mean-design)*Math.min(1,people/6)*.55);
    const said={};for(const r of seen)if(COMPLAINTS[r.reason]&&r.overall<76)said[r.reason]=(said[r.reason]||0)+1;
    const [reason,n]=Object.entries(said).sort((a,b)=>b[1]-a[1])[0]||[];
    const costs=[[walk*.6,'It’s a long walk to the tee.','long'],[cross*.6,'It crosses another fairway.','cross'],[forced*.6,'There’s no safe way to play it.','hard'],[h.parRun?6.6:0,'It plays like the two before it.','same'],[crowded,'Trees stand in the way of the shot.','trees'],
      [n>=2?Math.min(14,n*3):0,n+' golfers '+(reason?COMPLAINTS[reason].label:'')+'.',reason],[Math.max(0,.45-h.framed-(h.dressed||0))*14+1,'There’s not much to look at.','plain']].sort((a,b)=>b[0]-a[0])[0];
    const fix=costs[2]==='plain'?'Plant along hole '+id+' or put something worth seeing beside it.':COMPLAINTS[costs[2]].fix(id);
    const good=people>=3&&mean>=80?'Golfers give it '+window.FairFeedback.stars(mean)+' stars.':h.choices>.25?'There’s a safe way to play it and a brave one.':(h.dressed||0)>.45?'Somebody cared about the planting.':h.framed>.35?'The trees frame it without crowding it.':'It plays cleanly from tee to green.';
    return {value,design,mean,people,good,bad:costs[1],fix};
  }
  const holeWait=(game,id)=>measure(game).holes[id]?.wait??null;
  const PERFECT=80;
  function calculate(game){
    const {s,feedback}=game,report=feedback.report(),m=measure(game),reviews=m.reviews,plans=m.plans;
    const confidence=Math.min(1,m.people/8,reviews.length/12);
    const blend=(actual,design,weight=confidence)=>design+((actual??design)-design)*weight;
    const topic=key=>{const i=window.FairFeedback.topics.findIndex(t=>t.key===key);return perGolferMean(reviews,r=>r.scores[i])};
    const designTopic=key=>report.rows.find(r=>r.key===key).expected;
    const incident=game.disasters?.book.active;
    const holeList=Object.entries(m.holes).map(([id,h])=>({id:+id,...h}));
    const holeListRef=()=>holeList;
    const estimated=[];

    // Golfer reviews: each golfer has an equal say; a complaint only weighs on the score once three
    // different golfers make it about the same hole, so one grumpy regular stays flavor.
    const patterns=[];
    for(const h of holeList)for(const [reason,n] of Object.entries(h.complaints))if(n>=3)patterns.push({hole:h.id,reason,n});
    patterns.sort((a,b)=>b.n-a.n);
    const patternPenalty=Math.min(18,patterns.reduce((t,p)=>t+Math.min(8,(p.n-2)*2.5),0));
    // Before golfers report, the estimate leans on the same design evidence as layout and scenery.
    const reviewDesign=report.designScore*.5+(designLayoutOf(holeListRef())*.6+sceneryDesignOf(holeListRef())*.4)*.5;
    const reviewBase=blend(perGolferMean(reviews,r=>r.overall),reviewDesign);
    const reviewsValue=clamp(reviewBase-patternPenalty*confidence);
    if(confidence<1)estimated.push(['Golfer reviews',reviews.length?count(reviews.length,'review')+' from '+count(m.people,'golfer')+' so far. Fully counted at 12 reviews from 8 golfers.':'Estimated from the course design until golfers finish holes.']);

    // Layout and challenge: transitions, crossings, repeated holes and forced carries from the hole plans,
    // plus measured tee waits and how golfers rate the challenge.
    const designLayout=designLayoutOf(holeList);
    const waited=holeList.filter(h=>h.wait!==null);
    const courseWait=waited.length?waited.reduce((t,h)=>t+h.wait*h.groups,0)/waited.reduce((t,h)=>t+h.groups,0):null;
    const backups=holeList.filter(h=>h.wait!==null&&h.wait>=5&&h.groups>=3);
    const pace=courseWait===null?designLayout:clamp(100-Math.max(0,courseWait-2)*7-backups.length*4);
    const challenge=blend(topic('challenge'),designTopic('challenge'),confidence*.8);
    const repairImpact=incident?(incident.closures.length?Math.min(28,6+110/s.holes.length):6*game.disasters.condition(incident.hole)):0;
    const layoutValue=clamp(designLayout*.42+challenge*.30+pace*.28-repairImpact);
    if(courseWait===null)estimated.push(['Layout & challenge','Pace is estimated until groups finish full holes.']);

    // Financial health: regular operating results (construction, awards and tournament payouts stay out)
    // and reserves measured against a week of running costs. Fully counted after three closed days.
    const days=(s.finished||[]).filter(d=>Number.isFinite(d.operatingIncome)&&d.operatingCost>0).slice(0,7);
    const income=days.reduce((t,d)=>t+d.operatingIncome,0),costs=days.reduce((t,d)=>t+d.operatingCost,0);
    const dailyCost=days.length?costs/days.length:game.upkeep();
    const margin=days.length?(income-costs)/costs:0;
    // Diminishing returns: covering costs twice over is healthy, but a huge margin can't carry the factor alone.
    const coverage=clamp(40+60*(1-Math.exp(-margin/1.5)));
    const reserveDays=Math.max(0,s.cash)/Math.max(1,dailyCost);
    const reserves=clamp(reserveDays/30*100);
    const finWeight=Math.min(1,days.length/3);
    const financeValue=clamp((coverage*.6+reserves*.4)*finWeight+(reserves*.7+30*.3)*(1-finWeight));
    if(days.length<3)estimated.push(['Financial health',days.length?count(days.length,'closed day')+' of results. Fully counted after 3.':'Based on cash reserves until the first day closes.']);

    // Scenery: framed fairways and views from the holes golfers play, and trees crowding shot lines.
    // Landmarks add their own points below, on top of what they do for golfers' reviews.
    const sceneryDesign=sceneryDesignOf(holeList);
    const kinds=m.landmarks.length;
    const sceneryValue=clamp(blend(topic('trees'),sceneryDesign,confidence*.5));

    // On-course service: golfers eat at the clubhouse before the round, so snack stops only matter from
    // hole 9. Any service that feeds a hungry golfer counts. Paths matter where the walk to a tee is long.
    const hungryHoles=holeList.filter(h=>inRound(h.id,holeList.length)>FED_HOLES);
    const missed=hungryHoles.reduce((t,h)=>t+h.missed,0),served=hungryHoles.reduce((t,h)=>t+h.served,0);
    // Hunger builds slowly after hole 8, so hut placement only shapes the design estimate from hole 10.
    const backNine=plans.filter(p=>inRound(p.h.id,plans.length)>FED_HOLES+1);
    const snackDesign=backNine.length?avg(backNine.map(p=>p.snacks)):88;
    const seenFood=missed+served,snackSeen=seenFood?clamp(92-missed/seenFood*75):snackDesign;
    const snacks=snackDesign+(snackSeen-snackDesign)*Math.min(1,seenFood/8);
    const longWalks=holeList.filter(h=>h.walk>5);
    const pathsDesign=longWalks.length?avg(longWalks.map(h=>clamp(50+h.share*46))):90;
    const paths=blend(topic('paths'),pathsDesign,confidence*.4);
    const serviceValue=clamp(snacks*.5+paths*.5);

    const factors=[
      {key:'reviews',name:'Golfer reviews',weight:30,value:reviewsValue,
        detail:reviews.length?count(reviews.length,'recent hole review')+' from '+count(m.people,'golfer')+'. Each golfer has an equal say, and a complaint weighs in once three golfers make it.':'Estimated from the course design while golfers finish their first holes.'},
      {key:'layout',name:'Layout & challenge',weight:25,value:layoutValue,
        detail:'Walks between holes, crossings, repeated holes, forced carries and how long groups wait on the tee.'+
          (courseWait===null?'':' Groups recently waited '+round1(courseWait)+' minutes on average.')+(incident?' Damage on hole '+incident.hole+' is affecting play until it\u2019s repaired.':'')},
      {key:'finance',name:'Financial health',weight:20,value:financeValue,
        detail:(days.length?game.money((income-costs)/days.length)+' operating result per day across '+count(days.length,'closed day')+'.':'Operating results start with the first day close.')+' Cash covers '+Math.round(reserveDays)+' days of running costs.'},
      {key:'scenery',name:'Scenery',weight:15,value:sceneryValue,
        detail:'Trees framing each hole, what you\u2019ve planted or placed beside it, trees in shot lines and what golfers say about the view.'+(kinds?' Golfers have mentioned '+count(kinds,'different landmark')+'.':'')},
      {key:'service',name:'On-course service',weight:10,value:serviceValue,
        detail:(hungryHoles.length?(missed+served?count(missed,'missed snack stop')+' and '+count(served,'served stop')+' after hole 8. ':'Snack stops matter from hole 9. '):'Golfers eat at the clubhouse first, so snacks don\u2019t matter until hole 9. ')+'Paths count where the walk to a tee is long.'}
    ];

    // The rating opens at nine holes and starts with a ceiling of 50. The ceiling rises
    // 4 points for each hole past nine and 2 points for each day since the ninth hole opened.
    const raw=Math.round(factors.reduce((sum,f)=>sum+f.value*f.weight/100,0));
    const locked=s.holes.length<9,since=Number.isFinite(s.ratingSince)?s.ratingSince:s.day;
    const cap=Math.min(100,50+4*Math.max(0,s.holes.length-9)+2*Math.max(0,s.day-since));
    const extras=attractions(game);
    // Points past 90 count half, and a perfect 100 needs every score at 80 or better, so bonus points can't
    // carry a course the whole way. A rescued course (clubs.js) also drags its old reputation along.
    const sum=Math.min(raw,cap)+extras.points,weak=factors.filter(f=>Math.round(f.value)<PERFECT).sort((a,b)=>a.value-b.value);
    const top=Math.min(weak.length?99:100,sum>90?Math.floor(90+(sum-90)/2):sum),old=game.clubs?.penalty()||0;
    const score={total:locked?null:Math.max(1,top-old),old,sum,weak:weak.map(f=>({key:f.key,name:f.name,value:Math.round(f.value)})),raw,cap,extras,locked,capped:!locked&&raw>cap,
      provisional:confidence<1||!days.length,estimated,factors,patterns,backups,courseWait,m,incident};
    // Five to eight holes: Gus's unofficial estimate. It grows with the course and stays under the first
    // official rating, which starts with a ceiling of 50, so opening the ninth hole never drops the number.
    const n=s.holes.length,exact=factors.reduce((sum,f)=>sum+f.value*f.weight/100,0);
    score.estimate=n>=5&&n<9?Math.round(Math.min(49,exact*(.44+.05*(n-5)))+extras.points):null;
    score.changes=locked?[]:explain(game,score);
    score.next=locked?null:nextMove(game,score);
    score.challenge=s.ratingChallenge||null;
    return score;
  }

  // What changed since the last day close, using the actual measurements, up to three lines.
  function explain(game,score){
    const {s}=game,log=s.ratingLog||[],cur=log[0],prev=log[1],out=[];
    if(!cur||!prev){
      // First rating: explain from the design evidence the score is built on.
      const h=score.m.holes,list=Object.entries(h).map(([id,v])=>({id:+id,...v}));
      const far=list.filter(x=>x.walk>6).sort((a,b)=>b.walk-a.walk)[0];
      const cross=list.find(x=>x.cross);
      const repeat=list.find(x=>x.parRun);
      const forced=list.filter(x=>x.forced>.35).sort((a,b)=>b.forced-a.forced)[0];
      const blocked=list.filter(x=>x.blocked>.3).sort((a,b)=>b.blocked-a.blocked)[0];
      if(far)out.push({hole:far.id,fix:'Move hole '+far.id+'\u2019s tee closer to the green before it, or pave a cart path between them.',text:'Hole '+far.id+'\u2019s tee is a long walk from the green before it, so golfers spend time getting there.',weight:3});
      if(cross)out.push({hole:cross.id,fix:'Reroute hole '+cross.id+' so it no longer crosses another fairway.',text:'Hole '+cross.id+' crosses another fairway, so groups have to watch for each other.',weight:3});
      if(blocked)out.push({hole:blocked.id,fix:'Clear or move the trees in hole '+blocked.id+'\u2019s shot line. Bought trees refund 30% when cleared.',text:'Trees stand in hole '+blocked.id+'\u2019s shot line, which hurts both scenery and challenge.',weight:2});
      if(forced)out.push({hole:forced.id,fix:'Give hole '+forced.id+' a safer landing area so newer golfers have a way around.',text:'Hole '+forced.id+' forces long carries that newer golfers will struggle with.',weight:2});
      if(repeat)out.push({hole:repeat.id,fix:'Change hole '+repeat.id+'\u2019s length so it plays differently from the two before it.',text:'Hole '+repeat.id+' plays a lot like the two before it.',weight:1});
      if(!out.length)out.push({text:'Your first nine are laid out cleanly. Golfer reviews and a few closed days will shape the rest.',weight:1});
      const lines=out.slice(0,3).map(x=>({...x,first:true}));
      lines.title=Number.isFinite(s.ratingSince)&&s.ratingSince<s.day?'What\u2019s shaping your rating':'What shaped your first rating';
      return lines;
    }
    // Compare the two most recent day closes, so the lines describe a whole day of play.
    const fnow=cur.factors;
    // Hole pace: the biggest wait change on a hole with enough groups both days.
    const waits=[];
    for(const [id,h] of Object.entries(cur.holes||{})){
      const before=prev.holes?.[id];
      if(h.dayWait==null||!before||before.dayWait==null||h.dayGroups<2||before.dayGroups<2)continue;
      const d=h.dayWait-before.dayWait;if(Math.abs(d)>=2&&Math.abs(d)>=.2*Math.max(h.dayWait,before.dayWait))waits.push({id,d,from:before.dayWait,to:h.dayWait});
    }
    // Show the biggest improvement and the biggest new backup, so a fix that moves the queue is visible.
    const better=waits.filter(w=>w.d<0).sort((a,b)=>a.d-b.d)[0],worse=waits.filter(w=>w.d>0).sort((a,b)=>b.d-a.d)[0];
    for(const w of [better,worse].filter(Boolean)){out.push({key:'layout',weight:Math.abs(w.d)*2,text:w.d<0?'Hole '+w.id+' is moving again. Average tee wait fell from '+mins(w.from)+' to '+mins(w.to)+'.':'Groups are backing up on hole '+w.id+'. Average tee wait rose from '+mins(w.from)+' to '+mins(w.to)+'.'})}
    // Complaint patterns that formed or cleared.
    for(const [id,h] of Object.entries(cur.holes||{})){
      const before=prev.holes?.[id]?.complaints||{};h.complaints=h.complaints||{};
      for(const reason of new Set([...Object.keys(h.complaints),...Object.keys(before)])){
        const a=before[reason]||0,b=h.complaints[reason]||0;
        if(a<3&&b>=3)out.push({key:'reviews',weight:b,text:count(b,'golfer')+' '+COMPLAINTS[reason].label+' on hole '+id+'.'});
        else if(a>=3&&b<2)out.push({key:'reviews',weight:a,text:'Golfers stopped complaining that they '+COMPLAINTS[reason].label.replace(/^(say|were|felt|found|walked|went|wanted|clipped) /,'$1 ')+' on hole '+id+'.'});
      }
    }
    // Snack stops after the front eight.
    const missedNow=Object.entries(cur.holes||{}).filter(([id])=>+id>FED_HOLES).reduce((t,[,h])=>t+h.missed,0);
    const missedBefore=Object.entries(prev.holes||{}).filter(([id])=>+id>FED_HOLES).reduce((t,[,h])=>t+(h.missed||0),0);
    if(missedBefore-missedNow>=2)out.push({key:'service',weight:missedBefore-missedNow,text:'Fewer golfers went hungry after hole 8 ('+missedBefore+' missed stops before, '+missedNow+' now).'});
    else if(missedNow-missedBefore>=2)out.push({key:'service',weight:missedNow-missedBefore,text:count(missedNow,'golfer')+' missed a snack stop after hole 8. Back-nine golfers are getting hungry.'});
    // Landmarks and facilities bought or lost.
    if(cur.extras&&prev.extras){
      const items=score.extras.items,named=list=>{const n=list.map(i=>i.name.toLowerCase());return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]},sum=list=>list.reduce((n,i)=>n+i.points,0);
      const won=items.filter(i=>cur.extras.includes(i.kind)&&!prev.extras.includes(i.kind)),lost=items.filter(i=>!cur.extras.includes(i.kind)&&prev.extras.includes(i.kind));
      if(won.length)out.push({key:'scenery',weight:20,text:'You added the '+named(won)+', worth '+count(sum(won),'rating point')+'.'});
      const come=r=>cur.extras.includes(r.kind),was=r=>prev.extras.includes(r.kind);
      for(const r of score.extras.routing){
        if(come(r)&&!was(r))out.push({key:'layout',weight:20,text:'Hole '+r.hole+' finishes at the '+(r.at||'clubhouse')+', worth '+count(r.points,'rating point')+'.'});
        if(!come(r)&&was(r))out.push({key:'layout',weight:20,text:'Hole '+r.hole+' no longer finishes at the clubhouse or lodge, which took away '+count(r.points,'rating point')+'.'});
      }
      if(lost.length)out.push({key:'scenery',weight:20,text:'You lost the '+named(lost)+', which took away '+count(sum(lost),'rating point')+'.'});
    }
    // Landmarks golfers noticed.
    if((cur.landmarks||0)>(prev.landmarks||0))out.push({key:'scenery',weight:2,text:'Golfers noticed a new landmark. They now mention '+count(cur.landmarks,'different landmark')+'.'});
    // Money, when the factor moved.
    const df=fnow.finance-(prev.factors?.finance??fnow.finance);
    if(Math.abs(df)>=6){const d=(s.finished||[])[0];out.push({key:'finance',weight:Math.abs(df)/2,text:df>0?'Financial health improved as more results came in. '+(d?'Yesterday\u2019s operating result was '+game.money(d.operatingIncome-d.operatingCost)+'.':''):'Financial health slipped. '+(d?'Yesterday\u2019s operating result was '+game.money(d.operatingIncome-d.operatingCost)+'.':'')})}
    // Disaster context.
    if(cur.incident&&!prev.incident)out.push({key:'layout',weight:5,text:'Damage on hole '+cur.incident+' is holding back layout and play. It lifts once the repair is done.'});
    if(!cur.incident&&prev.incident)out.push({key:'layout',weight:5,text:'Hole '+prev.incident+' is repaired. Fresh rounds there count normally again, and reviews of the damage no longer count.'});
    // Fallback: name the factor that moved most, without inventing a cause.
    if(!out.length){
      const moved=FACTOR_KEYS.map(k=>({k,d:fnow[k]-(prev.factors?.[k]??fnow[k])})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))[0];
      const f=score.factors.find(x=>x.key===moved?.k);
      if(f&&Math.abs(moved.d)>=2)out.push({key:f.key,weight:1,text:f.name+' '+(moved.d>0?'rose':'fell')+' '+Math.round(Math.abs(moved.d))+' points over the last day. Nothing on one hole stands out yet.'});
    }
    const lines=out.sort((a,b)=>b.weight-a.weight).slice(0,3);
    lines.delta={from:Math.round(prev.total??prev.raw),to:Math.round(cur.total??cur.raw),fromDay:prev.day,toDay:cur.day,opening:!!prev.opening};
    return lines;
  }

  // One practical next move from the strongest repeated signal.
  function nextMove(game,score){
    const back=score.backups.slice().sort((a,b)=>b.wait-a.wait)[0];
    if(back)return {kind:'wait',hole:back.id,text:'Start with hole '+back.id+'. Groups wait about '+mins(back.wait)+' there. Watch the next two groups and see where the wait begins.',challenge:{kind:'wait',hole:back.id,target:4,need:2,text:'Get hole '+back.id+'\u2019s average tee wait below 4 minutes for two closed days'}};
    const p=score.patterns[0];
    if(p)return {kind:'complaint',hole:p.hole,reason:p.reason,text:'Start with hole '+p.hole+'. '+count(p.n,'golfer')+' '+COMPLAINTS[p.reason].label+'. '+COMPLAINTS[p.reason].fix(p.hole),challenge:{kind:'complaint',hole:p.hole,reason:p.reason,need:2,text:'Go two closed days without golfers saying they '+COMPLAINTS[p.reason].label.replace(/^say /,'')+' on hole '+p.hole}};
    const weakest=score.factors.slice().sort((a,b)=>(a.value-b.value))[0];
    const tips={
      reviews:'Watch a few groups finish and read their hole reviews in Golfer feedback to see what they notice most.',
      layout:'Look for long walks between a green and the next tee, and for holes that cross. Those are the quickest layout wins.',
      finance:'Keep a cushion of cash for a bad day, and make sure regular income covers staff, supplies and upkeep.',
      scenery:'Give golfers something to remember: frame a fairway with trees beside it, or add a landmark where a hole has none.',
      service:'Check the back of the round. Golfers past hole 8 get hungry, and long walks between holes need a path.'
    };
    // Near the top, the score that's holding back a perfect 100 comes first.
    if(score.total>=90&&weakest.value<PERFECT)return {kind:'general',text:weakest.name+' is at '+Math.round(weakest.value)+' and needs to reach '+PERFECT+' for a perfect 100. '+tips[weakest.key]};
    // On the first rating the design evidence names a hole when it can.
    const first=score.changes.find(c=>c.first&&c.fix);
    // A landmark the club can pay for with money to spare is a sure gain.
    const pick=score.extras.items.filter(i=>!i.facility&&!i.counts&&(i.built||i.cost*2<=game.s.cash)).sort((a,b)=>b.built-a.built||b.points-a.points||a.cost-b.cost)[0];
    if(!first&&pick&&score.total<100)return {kind:'general',text:pick.built?'Your '+pick.name.toLowerCase()+' is too far from the holes to count. Place it within '+window.FairWorld.sceneryRange.landmark+' tiles of one and your rating goes up '+count(pick.points,'point')+'.':'A '+pick.name.toLowerCase()+' beside a hole adds '+count(pick.points,'point')+' to your rating for '+game.money(pick.cost)+'. '+tips[weakest.key]};
    const home=score.extras.routing.find(r=>r.built&&!r.counts);
    if(!first&&home&&score.total<100&&game.s.cash>=700)return {kind:'general',text:'Hole '+home.hole+' ends '+home.yards+' yd from the '+home.at+'. Reroute it to finish within '+window.FairWorld.HOME_YD+' yd and your rating goes up '+count(home.points,'point')+'. It costs $350.'};
    return {kind:'general',text:first?'Start with hole '+first.hole+'. '+first.fix:tips[weakest.key]};
  }

  // Called by the engine at each day close once nine holes are open. Saves a compact snapshot and
  // settles the follow-up challenge. Returns a completed challenge, if any, so the engine can pay it.
  function snapshot(game,opts={}){
    const {s}=game;if(s.holes.length<9)return null;
    const score=calculate(game),day=s.day;
    const todays=game.feedback.book.history.filter(r=>r.day===day&&inRound(r.hole,s.holes.length)>1&&Number.isFinite(r.notes?.teeWait)&&!(r.notes?.damage&&score.incident?.hole!==r.hole));
    const holes={};
    for(const [id,h] of Object.entries(score.m.holes)){
      const w=todays.filter(r=>r.hole===+id).map(r=>r.notes.teeWait);
      holes[id]={wait:h.wait,groups:h.groups,dayWait:w.length?round1(avg(w)):null,dayGroups:w.length,missed:h.missed,complaints:h.complaints};
    }
    (s.ratingLog ||= []).unshift({day,raw:score.raw,total:score.total,cap:score.cap,
      factors:Object.fromEntries(score.factors.map(f=>[f.key,Math.round(f.value*10)/10])),holes,landmarks:score.m.landmarks.length,extras:[...score.extras.items,...score.extras.routing].filter(i=>i.counts).map(i=>i.kind),incident:score.incident?.hole||null,opening:!!opts.opening});
    if(opts.opening)return null;
    s.ratingLog=s.ratingLog.slice(0,14);
    // Follow-up challenge, modeled on the club honors: one at a time, two closed days in a row.
    let done=null;const c=s.ratingChallenge;
    if(c){
      const todays=game.feedback.book.history.filter(r=>r.day===day&&r.hole===c.hole);
      let ok=null;
      if(c.kind==='wait'){const w=todays.map(r=>r.notes?.teeWait).filter(Number.isFinite);ok=w.length>=2?avg(w)<c.target:null}
      if(c.kind==='complaint'){ok=todays.length>=2?!todays.some(r=>r.reason===c.reason&&r.overall<72):null}
      if(ok===true)c.streak=(c.streak||0)+1;else if(ok===false)c.streak=0;
      c.lastDay=day;
      if(c.streak>=c.need){done={...c};s.ratingChallenge=null}
    }
    // A challenge with no progress yet follows the strongest signal, so it always matches the next move.
    const want=score.next?.challenge,cur=s.ratingChallenge;
    if(cur&&!cur.streak&&want&&(want.hole!==cur.hole||want.kind!==cur.kind||want.reason!==cur.reason))s.ratingChallenge=null;
    if(!s.ratingChallenge&&!done&&want)s.ratingChallenge={...want,streak:0,startDay:day+1,reward:500};
    return done;
  }

  function extrasHtml(score){
    const x=score.extras,row=i=>{
      const st=window.FairWorld.amenities[i.kind]?window.FairGame.amenityStatus(i.kind):null;
      const note=i.counts?'Counts':st?.site?'Under construction. '+window.FairGame.buildLeft(st.site).long:i.built?'Too far from a hole':st&&!st.unlocked?st.next:'$'+i.cost.toLocaleString('en-US');
      return '<li class="'+(i.counts?'on':i.built?'far':'')+'"><span class="re-pts">'+(i.counts?'✓ ':'')+'+'+i.points+'</span><span><b>'+i.name+'</b><small>'+note+'</small></span></li>';
    };
    // The casino earns money, not points, so its row says what it is and how to get there.
    const K=window.FairGame.casino,c=K?.book,R=window.FairCasino?.RULES;let den='';
    if(K){
      const G=window.FairGame,priv=G.s.charter.mode==='private',holes=G.s.holes.length,phase=c.phase,name=priv?'Members\u2019 card room':'Casino';
      const steps=phase==='locked'?'Opens at '+R.holes+' holes and a course rating of '+R.rating+'. '+(holes<R.holes?holes+' of '+R.holes+' holes so far':'Your rating is '+(score.total??0))
        :phase==='open'?(c.dark?'The doors are closed until you refill the bankroll':'Open every night')
        :phase==='campaign'?'The vote is on day '+c.voteDay:phase==='failed'?'The vote failed. You can try again from the Casino tab':phase==='ready'?'You can start the campaign now, from the Casino tab':'You won the vote. The next step is in the Casino tab';
      den='<li class="re-casino'+(phase==='open'?' on':'')+'"><span class="re-pts">'+(x.noise?'\u2212'+x.noise:phase==='open'?'\u2713':'\u2605')+'</span><span><b>'+name+'</b><small>The last big thing a club can build. '+(priv?'Win a members\u2019 vote':'Win a town vote')+', then run the house while golfers gamble. Earns money every night, not rating points.</small><small class="re-step">'+steps+'</small></span></li>';
    }
    const home=x.routing.map(r=>'<li class="'+(r.counts?'on':'')+'"><span class="re-pts">'+(r.counts?'✓ ':'')+'+'+r.points+'</span><span><b>'+r.name+'</b><small>'+
      (r.counts?r.yards+' yd from the '+r.at:r.built?'Ends '+r.yards+' yd from the '+r.at+'. Reroute it for $350':'Finish hole '+r.hole+' within '+window.FairWorld.HOME_YD+' yd of the clubhouse'+(window.FairWorld.homeBases().length>1?' or lodge':''))+'</small></span></li>').join('');
    return '<section class="rating-extras"><h3>Bonus points <span>'+(x.points<0?'':'+')+x.points+' of '+x.possible+'</span></h3><p>These go on top of your score, once each. Landmarks need to be within '+window.FairWorld.sceneryRange.landmark+' tiles of a hole.</p>'+(x.noise?'<p class="re-noise"><b>−'+x.noise+'</b> Casino noise beside the clubhouse</p>':'')+
      '<h4>Out and in</h4><ul>'+home+'</ul><h4>Landmarks</h4><ul>'+x.items.filter(i=>!i.facility).map(row).join('')+'</ul><h4>Facilities</h4><ul>'+x.items.filter(i=>i.facility).map(row).join('')+den+'</ul></section>';
  }
  function build(score){
    const factors=score.factors.map(factor=>{
      const value=Math.round(factor.value);
      return '<li class="course-factor"><div class="course-factor-title"><h3>'+factor.name+'</h3><span>'+value+'/100</span></div>'+
        '<meter min="0" max="100" value="'+value+'" aria-label="'+factor.name+'"></meter>'+
        '<p>'+factor.detail+' <span class="course-weight">'+factor.weight+'% of score</span></p></li>';
    }).join('');
    if(score.estimate!=null)return '<section class="rating-brief"><div class="rating-number">'+window.FairBoard.html(String(score.estimate))+'<small>/ 100</small></div><div><h3>Gus\u2019s estimate</h3><p>'+
      'Unofficial until you open nine holes. It goes up with each new hole, and with better scores in the list below.</p></div></section>'+'<ul class="course-factors">'+factors+'</ul>'+extrasHtml(score);
    if(score.locked)return '<section class="rating-brief"><div class="rating-number"><strong>9</strong><small>holes</small></div><div><h3>Course rating opens at nine holes</h3><p>'+
      'Open nine holes to get your first official rating. It\u2019s built from your real design and results. Here is how the course is shaping up so far.</p></div></section>'+extrasHtml(score)+'<ul class="course-factors">'+factors+'</ul>';
    const lead=score.provisional?'Provisional course rating':'Overall course rating';
    const est=score.provisional&&score.estimated.length?'<details class="rating-estimated"><summary>Still estimated</summary><ul>'+score.estimated.map(([n,t])=>'<li><b>'+n+':</b> '+t+'</li>').join('')+'</ul></details>':'';
    const dl=score.changes.delta,dtext=dl?'<p class="rating-delta">'+(dl.opening?'Since the rating opened':'Day '+dl.fromDay+' to day '+dl.toDay)+': '+(dl.to===dl.from?'holding steady':(dl.to>dl.from?'up ':'down ')+Math.abs(dl.to-dl.from)+(Math.abs(dl.to-dl.from)===1?' point':' points'))+'.</p>':'';
    const changes=score.changes.length?'<section class="rating-changes"><h3>'+(score.changes.title||'What changed')+'</h3>'+dtext+'<ul>'+score.changes.map(c=>'<li>'+c.text+'</li>').join('')+'</ul></section>':'';
    const next=score.next?'<section class="rating-next"><h3>Next move</h3><p>'+score.next.text+'</p>'+
      (score.challenge?'<p class="rating-challenge"><b>Challenge:</b> '+score.challenge.text+'. <span>'+(score.challenge.streak||0)+' of '+score.challenge.need+' days</span> · Club award $'+(score.challenge.reward||500)+'</p>':'')+'</section>':'';
    return '<section class="rating-brief"><div class="rating-number">'+window.FairBoard.html(String(score.total))+'<small>/ 100</small></div><div><h3>'+lead+'</h3><p>'+
      (score.provisional?'Some inputs are still estimated. It firms up as golfers finish holes and days close.':'Based on golfer reviews, play, your books and what golfers notice.')+'</p>'+
      (score.capped?'<p class="rating-limit">Your scores below average '+Math.round(score.raw)+'. New courses are capped, and today’s cap is '+score.cap+(score.extras.points>0?' (plus '+score.extras.points+' in bonus points)':'')+'. It goes up 2 points a day and 4 for each new hole.</p>':'')+
      (score.old?'<p class="rating-limit">The course’s old reputation is taking '+score.old+' points off. Each job on the rescue plan gives some back.</p>':'')+
      (score.sum>90?'<p class="rating-limit">Past 90, points count half. '+(score.weak.length?'A perfect 100 also needs every score below at '+PERFECT+' or better. Still short: '+score.weak.map(w=>w.name.toLowerCase()+' ('+w.value+')').join(', ')+'.':'Every score below is at '+PERFECT+' or better, so 100 is open to you.')+'</p>':'')+'</div></section>'+
      changes+next+extrasHtml(score)+est+'<ul class="course-factors">'+factors+'</ul>'+
      '<p class="course-score-note">Financial health weighs cash reserves and whether regular income covers upkeep, staffing and supplies. Construction, awards, assessments and one-off events stay outside operating results.</p>';
  }
  window.FairCourseScore={calculate,holeQuality,holeWait,build,snapshot,attractions,COMPLAINTS};
})();
