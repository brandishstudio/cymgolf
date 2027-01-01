(window.FairBuild||={})['feedback.js']='sig196';
/* One review per golfer per completed hole. Current plans and past rounds
   intentionally use separate data so a landscape edit cannot rewrite a review. */
(() => {
  'use strict';
  const A=window.FairWorld,limit=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const topics=[
    {key:'layout',label:'Layout & flow'}, {key:'snacks',label:'Snack stops'}, {key:'paths',label:'Cart paths'},
    {key:'trees',label:'Trees & scenery'}, {key:'challenge',label:'Challenge'}, {key:'value',label:'Value for money'}
  ];
  const groups=[
    {name:'New golfer',target:31,range:1.0,spread:1.25,hunger:14,weights:[25,15,13,13,25,9]},
    {name:'Social golfer',target:43,range:1.02,spread:1.0,hunger:12,weights:[18,25,17,18,13,9]},
    {name:'Low handicapper',target:64,range:1.17,spread:.73,hunger:18,weights:[24,8,10,13,36,9]}
  ];
  const remarks={
    duckling:['That duck is bigger than my first apartment.','We all said hi to the duck. It felt rude not to.','The duck reads the wind better than my caddie ever did.'],
    windmill:['I kept waiting for a tiny door to putt through.','Every course should have a windmill. I will not be taking questions.','I watched the sails and took one less club. Best yardage help out here.'],
    waterfall:['I could listen to that waterfall all day. My scorecard certainly can’t.','That waterfall is the calmest thing in our group.','Finally, some water I managed to miss.'],
    piggy:['Is that where my green fee went?','I patted the pig for luck. I made bogey, but a happy one.','That pig has held on to more than I ever have on the back nine.'],
    saucer:['If that saucer takes my ball, I’m calling it a free drop.','I came for nine holes. First contact was a bonus.','I’m aiming just left of the UFO. Believe it or not, that’s my safe line.'],
    flamingo:['That flamingo just spat on my ball. Fair enough.','We’re taking our group photo with the flamingo. The scorecard can wait.','I used the flamingo as my target. It had better aim than I did.'],
    gumball:['My ball’s in the pond. Think that machine takes quarters?','I’d buy a bucket of those if they came in golf ball flavor.','I’ve never seen a candy machine with better carry than my driver.'],
    beacon:['I can see the green from here. If I miss it, that’s on me.','I came for the golf. I’m coming back for that lighthouse.','I aimed at the lighthouse and found the fairway. I should try that more often.']
  };
  const shotQuotes={
    great:[
      'There it is. I’ll be trying to hit that shot again for the next six months.',
      'Somebody tell the pro shop I finally figured out the club they sold me.',
      'Right where I drew it up. Please forget the last hole.',
      'I’m going to talk about that shot all the way to the parking lot.'
    ],
    miss:[
      'I’ve seen longer receipts.',
      'I read it left edge. The hole read it differently.',
      'I’d ask for a gimme, but the ball’s already made its point.',
      'Apparently the cup and I are seeing other people.'
    ],
    water:[
      'I was going for a fade. It turned into a dive.',
      'That one’s between me and the ducks.',
      'I’ve lost more balls here than I brought. Explain that.',
      'I paid for eighteen holes and apparently a swim.'
    ]
  };
  const foodPrice=3,wholeWindow=48,holeWindow=24,historyLimit=384;
  const profileIndex=g=>[0,1,2,1,2,0,2,0,1][Math.abs(g.id)%9];
  const profile=g=>g.star?window.FairGame.visits.profile(g):groups[profileIndex(g)];
  const stars=score=>Math.round((1+4*limit(score)/100)*10)/10;
  const avg=a=>a.length?a.reduce((n,v)=>n+v,0)/a.length:null;
  const yards=tile=>Math.round(tile*A.YARDS);
  function weighted(values,weights){
    let total=0,weight=0;for(let i=0;i<values.length;i++)if(Number.isFinite(values[i])){total+=values[i]*weights[i];weight+=weights[i]}
    return weight?total/weight:null;
  }
  function balance(level,group,forced){
    const delta=level-group.target;
    return limit(96-Math.max(0,Math.abs(delta)-10)*(delta>0?1.8:1.5)-Math.min(15,forced*26));
  }
  function valueFor(fee,quality,holes){
    if(!Number.isFinite(fee))return null;
    const fairFee=12+Math.min(18,holes)*1.55+quality*.19;
    return limit(88-(fee-fairFee)*(fee>fairFee?2.05:.28),10,98);
  }
  function create(s){
    const FED_HOLES=8; // holes 1 to 8 are covered by the pre-round clubhouse meal
    const survey=window.FairSurvey.create(s);
    const book=s.golferFeedback?.version===1&&Array.isArray(s.golferFeedback.history)?s.golferFeedback:{version:1,history:[],serial:0};
    s.golferFeedback=book;
    let forecastCache=null,reputation=null;
    const reports=new Map();
    function invalidate(){survey.invalidate();forecastCache=null;reports.clear();if(!book.history.length)reputation=null}
    function pricesChanged(){forecastCache=null;reports.clear();if(!book.history.length)reputation=null}
    function expected(plan,group){
      const scores=[plan.layout,plan.snacks,plan.paths,plan.trees,balance(plan.difficulty,group,plan.forced)];
      scores.push(valueFor(s.fee,avg(scores),s.holes.length));return scores;
    }
    function forecasts(){
      if(forecastCache)return forecastCache;
      forecastCache=survey.holes().map(plan=>{
        const perGroup=groups.map(g=>expected(plan,g));
        return {plan,scores:topics.map((_,i)=>avg(perGroup.map(row=>row[i]))),overall:avg(perGroup.map((row,i)=>weighted(row,groups[i].weights)))};
      });return forecastCache;
    }
    function card(g,h){
      const existing=g.fieldNotes?.hole===h.id?g.fieldNotes:null;
      if(existing?.arrival)return existing;
      const plan=survey.holes()[h.id-1];
      const arrival={layout:plan.layout,walk:plan.walk,paths:plan.paths,crossed:plan.crossings.length>0,parRun:plan.parRun};
      if(existing){
        Object.assign(existing,{arrival,difficulty:existing.shots*plan.difficulty,forced:existing.shots*plan.forced,trees:existing.shots*plan.trees,purchases:existing.bought?1:0});
        return existing;
      }
      g.fieldNotes={hole:h.id,arrival,shots:0,penalties:0,clips:0,sand:0,full:false,difficulty:0,forced:0,trees:0,
        walked:0,transfer:0,paved:0,foodDue:false,hungry:0,bought:false,purchases:0};
      // Golfers eat at the clubhouse before the round, so hunger only starts to build after the front nine.
      if(!Number.isFinite(g.sinceSnack)||(g.legs||0)<FED_HOLES)g.sinceSnack=0;
      return g.fieldNotes;
    }
    function serveSnack(g,source='cart'){
      const c=card(g,s.holes[g.hole]);
      c.foodDue=true;c.bought=true;c.cartServed=source==='cart';c.droneServed=source==='drone';c.turnServed=source==='turn';c.purchases++;g.sinceSnack=0;
    }
    function noticeScenery(g,c,position){
      if(g.star)return;
      const now=s.day*1440+s.minutes;
      if(g.landmarkMoment?.until>=now||c.scenery?.length>=3)return;
      const landmark=survey.landmarkAt(position,c.scenery||[]);
      if(!landmark)return;
      (c.scenery ||= []).push(landmark.kind);
      g.landmarkMoment={text:remarks[landmark.kind][profileIndex(g)],until:now+8,hole:c.hole};
    }
    function liveRemark(g){
      const moment=g.landmarkMoment;
      return moment?.hole===s.holes[g.hole]?.id&&moment.until>=s.day*1440+s.minutes?moment.text:null;
    }
    function queueShotReaction(g,hole,landing,surface,clipped){
      delete g.pendingShotRemark;if(g.star)return;
      const start=A.distance(g.ball,hole.pin),finish=A.distance(landing,hole.pin);
      const miss=g.shotClub==='putter'&&start<=.24&&!g.sunk&&finish>0;
      const approach=start>=2.4&&surface==='green'&&finish<=.68;
      const drive=g.swings===1&&surface==='fairway'&&A.distance(g.ball,landing)*A.YARDS>=125;
      const result=surface==='water'?'water':miss?'miss':!clipped&&(approach||drive)?'great':'';
      if(result)g.pendingShotRemark=result;
    }
    function reactToShot(g){
      const result=g.pendingShotRemark;
      delete g.pendingShotRemark;
      const now=s.day*1440+s.minutes;
      if(!result||now<(book.nextShotRemark||0)||now<(g.shotRemarkRetry||0))return;
      const choices=shotQuotes[result];
      const index=Math.floor(A.hash(g.id+g.swings,s.day+g.hole,281)*choices.length);
      g.shotMoment={text:choices[index],icon:result==='water'?'water':result==='miss'?'flag':'heart',until:now+6};
      g.shotRemarkRetry=now+24;
      book.nextShotRemark=now+8;
    }
    function liveShotRemark(g){
      const moment=g.shotMoment;
      return moment&&moment.until>=s.day*1440+s.minutes?moment:null;
    }
    function noticeDamage(g,c,point){
      const disaster=window.FairGame?.disasters;
      if(!disaster||g.star)return;
      const hit=disaster.remark(g,c.hole,point);
      const now=s.day*1440+s.minutes;
      if(hit&&!c.damage){
        c.damage=hit;
        if(now>=(book.nextDamageRemark||0)){
          g.damageMoment={text:hit.text,until:now+8,hole:c.hole};
          book.nextDamageRemark=now+16;
        }
      }
    }
    function liveDamageRemark(g){
      const moment=g.damageMoment;
      return moment?.hole===s.holes[g.hole]?.id&&moment.until>=s.day*1440+s.minutes?moment:null;
    }
    function stroke(g,h,from,surface,clipped,penalty,to=h.pin){
      const c=card(g,h);noticeScenery(g,c,from);noticeDamage(g,c,from);noticeDamage(g,c,to);
      if(!g.star&&!c.shots&&!liveDamageRemark(g)&&s.day*1440+s.minutes>=(book.nextDamageRemark||0)){
        const memory=window.FairGame?.disasters.memory(g,h.id);
        if(memory){g.damageMoment={text:memory,until:s.day*1440+s.minutes+7,hole:h.id};book.nextDamageRemark=g.damageMoment.until+9}
      }
      if(!c.shots)c.full=g.swings===1&&A.distance(from,h.tee)<.85;
      c.shots++;if(penalty)c.penalties++;if(clipped)c.clips++;if(surface==='bunker')c.sand++;
      c.lastClip=!!clipped;
      if(clipped?.tree)c.clipSpot={x:clipped.tree.x,y:clipped.tree.y};
      const plan=survey.holes()[h.id-1];c.difficulty+=plan.difficulty;c.forced+=plan.forced;c.trees+=plan.trees;
      const seen=survey.shotScene(from,to);c.framed=(c.framed||0)+seen.framed;c.blocked=(c.blocked||0)+seen.blocked;
    }
    function travel(g,h,route,start,end){
      if(end<=start)return 0;
      const c=card(g,h),motion=window.FairMotion,path=motion.routeForTravel(route);
      if(path.shuttle)return 0;
      const a=motion.travelDistance(path,start,route.ride),b=motion.travelDistance(path,end,route.ride);
      const length=Math.max(0,b-a),n=Math.max(1,Math.ceil(length/.72)),step=length/n;
      let sale=0;const appetite=profile(g).hunger;
      for(let i=0;i<n;i++){
        const p=motion.onPath(path,a+(i+.5)*step);noticeScenery(g,c,p);noticeDamage(g,c,p);c.walked+=step;if((g.legs||0)>=FED_HOLES)g.sinceSnack+=step;
        if(route.stage==='transfer'){c.transfer+=step;if(survey.pathAt(p))c.paved+=step}
        if(g.sinceSnack>=appetite){c.foodDue=true;c.hungry+=step}
        if(g.sinceSnack>=appetite*.73&&survey.snackAt(p)){
          c.foodDue=true;c.bought=true;c.purchases++;g.sinceSnack=0;sale+=foodPrice;
        }
      }
      return sale;
    }
    function challengeReason(level,p,plan){
      if(level>p.target+11||plan.forced>.30)return 'hard';
      if(level<p.target-11)return 'easy';
      return 'fair';
    }
    const back=r=>{const h=s.holes.find(h=>h.id===r.hole);return h?A.homeName(h.pin):'clubhouse'};
    function quote(r){
      const m=r.notes,kind=r.reason;
      if(kind==='damage')return m.damage;
      if(kind==='hungry')return 'I could have used a snack. I never passed a hut when I wanted one.';
      if(kind==='drone')return 'My lunch flew here. That’s more carry than I got off the tee.';
      if(kind==='cart')return 'Maya caught us with cold drinks and snacks just when we needed them.';
      if(kind==='turnmeal')return 'Lunch at the turn, ten steps from the green. That’s how it should work.';
      if(kind==='turn')return 'Out and back to the '+back(r)+' in nine. That’s a proper golf course.';
      if(kind==='home')return 'I like a last hole that finishes at the '+back(r)+'.';
      if(kind==='served')return 'The snack hut was right where I needed a break.';
      if(kind==='clips')return 'I caught a tree on the way in. That landing area could use a little air.';
      if(kind==='trees')return 'The trees crowd the line I wanted to play.';
      if(kind==='framed')return 'I like a few trees framing the fairway. I can still see my shot.';
      if(kind==='long')return 'I spent a good chunk of this hole just getting to the tee.';
      if(kind==='cross')return 'Those two fairways cross. I kept an eye on the other group.';
      if(kind==='same')return 'That felt a lot like the last couple of holes. I would love a change of club.';
      if(kind==='flow')return 'The next tee was right where I expected it. This stretch flows well.';
      if(kind==='pathgap')return 'I could have used a continuous cart path getting to this tee.';
      if(kind==='pathgood')return 'I could follow the cart path almost all the way to the tee.';
      if(kind==='easy')return 'I could aim straight at the flag every time. Give me a reason to pick a side.';
      if(kind==='hard')return m.penalties?'I found trouble and paid for it. I wanted a safer way around.':'I could use a wider landing area. This one asked a lot of me.';
      if(kind==='fair')return 'This hole asks just enough of my game. I would play it again.';
      if(kind==='price')return s.charter?.mode==='private'?'As a member, I expected a little more for my dues.':'For the green fee I paid, I expected a little more.';
      if(kind==='value')return s.charter?.mode==='private'?'My membership feels like good value.':'I would be happy to play here again at that green fee.';
      return 'I had a clear view and room to choose my shot.';
    }
    function finish(g,h){
      const c=card(g,h);if(!c.shots){g.fieldNotes=null;return null}
      const arrival=c.arrival,p=profile(g),strokes=c.shots+c.penalties,forced=c.forced/c.shots;
      const over=c.full?strokes-h.par:0;
      const difficulty=limit(c.difficulty/c.shots+limit((over-(profileIndex(g)===0?.7:0))*3.2,-8,13)+Math.min(15,c.penalties*5+c.clips*4+c.sand*2)+(g.pickedUp?9:0));
      const challenge=challengeReason(difficulty,p,{forced}),share=c.transfer>.1?c.paved/c.transfer:null;
      let layout=arrival.layout;
      if(c.transfer>0)layout=limit(layout-Math.max(0,c.transfer-arrival.walk-2)*2);
      // A 9th or last hole that brings them home is a small plus, never a minus when it doesn't.
      const end=s.holes.length>=27&&h.id<=18?18:s.holes.length,home=A.comesHome(h)&&!c.damage?(h.id===end?'home':'turn'):'';
      if(home)layout=limit(layout+6);
      const food=c.bought?limit(98-c.hungry*1.7,20,98):c.foodDue?limit(56-c.hungry*2.8,12,56):null;
      // A group that has not traveled between holes has no cart-path vote yet.
      const paths=share===null?null:limit(arrival.paths*.42+(c.transfer<3.5?72+share*23:36+share*60)*.58);
      const seenTrees=limit(72+23*(c.framed||0)/c.shots-88*(c.blocked||0)/c.shots);
      const sceneryBonus=c.scenery?.length?[9,15,6][profileIndex(g)]+3*(c.scenery.length-1):0;
      const scores=[layout,food,paths,limit((c.trees/c.shots)*.40+seenTrees*.60-c.clips*15+sceneryBonus),balance(difficulty,p,forced),null];
      const club=window.FairGame.club;
      if(club.sponsorAt(h.id)){
        const nearbySigns=s.holes.filter(other=>other.id!==h.id&&club.sponsorAt(other.id)&&A.distance(other.tee,h.tee)<6).length;
        scores[3]=limit(scores[3]-Math.min(12,nearbySigns*4));
      }
      if(s.charter?.mode==='private'){scores[3]=limit(scores[3]-8);if(scores[2]!==null)scores[2]=limit(scores[2]-8)}
      if(c.damage){
        const severity=c.damage.severity==='Major'?22:13;
        scores[0]=limit(scores[0]-severity);scores[3]=limit(scores[3]-severity-4);
      }
      const neglect=!c.damage&&window.FairGame?.away?.review(h.id);
      if(neglect){scores[0]=limit(scores[0]-neglect.wear*18);scores[3]=limit(scores[3]-neglect.wear*30)}
      scores[5]=valueFor(g.feePaid,weighted(scores,p.weights),s.holes.length);
      const rank=topics.map((_,i)=>scores[i]===null?-Infinity:(86-scores[i])*(.6+p.weights[i]/28));
      let selected=rank.indexOf(Math.max(...rank));
      if(Math.max(...rank)<13){
        const good=[4,0,3,5,1,2].filter(i=>scores[i]>=78);if(good.length)selected=good[(g.id+h.id)%good.length];
      }
      const reasons=[arrival.crossed?'cross':arrival.parRun?'same':c.transfer>7?'long':home?home:c.transfer?'flow':'open',c.turnServed?'turnmeal':c.droneServed?'drone':c.cartServed?'cart':c.bought?'served':'hungry',
        share!==null&&share>=.60?'pathgood':'pathgap',c.clips?'clips':(c.blocked||0)/c.shots>.12?'trees':(c.framed||0)/c.shots>.16?'framed':'open',
        challenge,(scores[5]??90)<72?'price':'value'];
      const review={serial:++book.serial,day:s.day,guest:g.id,member:!!g.member,name:g.name,group:profileIndex(g),hole:h.id,
        scores:scores.map(v=>v===null?null:Math.round(v)),overall:Math.round(weighted(scores,p.weights)),reason:c.damage||neglect?'damage':reasons[selected],
        notes:{damage:c.damage?.text||neglect?.text,teeWait:g.teeGroup!=null&&c.full?g.clearanceMinutes??null:null,landmark:c.scenery?.[0],strokes,full:c.full,penalties:c.penalties,clips:c.clips,clipSpot:c.clipSpot,challenge,foodDue:c.foodDue,bought:c.bought,purchases:c.purchases,
          transfer:Math.round(c.transfer*10)/10,paved:Math.round(c.paved*10)/10,fee:Number.isFinite(g.feePaid)?g.feePaid:null}};
      book.history.push(review);if(book.history.length>historyLimit)book.history.shift();
      g.latestReview={hole:h.id,text:quote(review)};g.fieldNotes=null;reputation=null;reports.clear();return review;
    }
    function groupMean(records,read){
      const byGuest=new Map();
      for(const r of records){
        const v=read(r);if(!Number.isFinite(v))continue;
        const row=byGuest.get(r.guest)||[0,0];row[0]+=v;row[1]++;byGuest.set(r.guest,row);
      }
      return avg(Array.from(byGuest.values(),r=>r[0]/r[1]));
    }
    function rating(){
      if(reputation===null){
        const recent=book.history.slice(-wholeWindow);
        reputation=stars(recent.length?groupMean(recent,r=>r.overall):avg(forecasts().map(x=>x.overall)));
      }
      return reputation;
    }
    function memberRating(){
      const reviews=book.history.filter(review=>review.member).slice(-wholeWindow);
      return reviews.length?stars(groupMean(reviews,review=>review.overall)):rating();
    }
    function report(holeId=0){
      if(reports.has(holeId))return reports.get(holeId);
      const source=holeId?book.history.filter(r=>r.hole===holeId):book.history,size=holeId?holeWindow:wholeWindow;
      const recent=source.slice(-size),past=source.slice(-size*2,-size),plans=forecasts().filter(x=>!holeId||x.plan.h.id===holeId);
      const votes=groupMean(recent,r=>r.overall),estimated=avg(plans.map(x=>x.overall));
      const rows=topics.map((topic,i)=>({...topic,observed:groupMean(recent,r=>r.scores[i]),expected:avg(plans.map(x=>x.scores[i]))}));
      const trend=recent.length===size&&past.length===size?Math.round((stars(votes)-stars(groupMean(past,r=>r.overall)))*10)/10:null;
      const priorities=rows.map(row=>row.expected*.70+(row.observed??row.expected)*.30);
      const report={holeId,recent,plans,rows,window:size,people:new Set(recent.map(r=>r.guest)).size,rating:stars(votes??estimated),estimated:stars(estimated),
        reviewScore:votes,designScore:estimated,teeWait:groupMean(recent,r=>r.notes?.teeWait),trend,priority:priorities.indexOf(Math.min(...priorities))};
      reports.set(holeId,report);return report;
    }
    function thought(g){
      if(g.star)return window.FairGame.visits.thought(g);
      const regular=window.FairRegulars.live(g,s.day*1440+s.minutes);if(regular)return regular;
      const shot=liveShotRemark(g);if(shot)return shot;
      const damage=liveDamageRemark(g);if(damage)return {icon:'flag',text:damage.text};
      const c=g.fieldNotes,style=profileIndex(g),remark=liveRemark(g);
      if(g.marshalRemarkUntil>=s.day*1440+s.minutes)return {icon:'flag',text:g.marshalRemark};
      if(g.phase==='puttWalk'||g.phase==='puttPractice')return {icon:'flag',text:'A few practice putts before we tee off.'};
      if(g.phase==='rangeQueue')return {icon:'flag',text:'We’re waiting for a practice bay before our tee time.'};
      if(g.phase==='rangeWalk'||g.phase==='rangePractice')return {icon:'flag',text:'A few practice balls, then we’re off to the first tee.'};
      if(g.teeHold==='anchor')return {icon:'flag',text:'Leading, with one hole to play. Waiting for everybody else to finish.'};
      if(g.teeHold==='clearance')return {icon:'flag',text:'Waiting for the group ahead to get out of range.'};
      if(g.phase==='regroup')return {icon:'flag',text:'I’ll head to the next tee once everyone has finished.'};
      if(g.droneDeliveredUntil>=s.day*1440+s.minutes)return {icon:'heart',text:'My lunch flew here. That’s more carry than I got off the tee.'};
      if(g.toGrill)return {icon:'heart',text:'Quick stop at the grill, then the back nine.'};
      if(g.droneOrder)return {icon:'heart',text:'I ordered lunch. The clubhouse drone is on its way.'};
      if(remark)return {icon:'heart',text:remark};
      const character=window.FairRegulars.thought(g);if(character)return character;
      if(c?.lastClip&&g.phase==='shot')return {icon:'sand',text:'That branch took a few yards off my shot.'};
      if(g.lastSplash&&g.phase==='shot')return {icon:'water',text:'Another ball for the ducks. Is there a dry way to that green?'};
      if(c?.cartServed&&g.sinceSnack<2.4)return {icon:'heart',text:'That snack from Maya hit the spot.'};
      if(c?.bought&&g.sinceSnack<2.4)return {icon:'heart',text:'Good spot for a snack hut. That was a very well-timed break.'};
      if(c?.foodDue&&!c.bought)return {icon:'coin',text:'I could go for something to eat. Where’s the next snack hut?'};
      if(g.phase==='transfer'&&c?.transfer>3)return c.paved/c.transfer<.32?{icon:'flag',text:'A few more lengths of cart path would make this trip easier.'}:{icon:'flag',text:'I like being able to follow a path to the next tee.'};
      if(g.latestReview&&g.phase==='transfer')return {icon:'heart',text:g.latestReview.text};
      const h=s.holes[g.hole];if(!h)return {icon:'flag',text:'Back to the clubhouse for me.'};
      const plan=survey.holes()[g.hole];
      if(plan.restroomGap>=3&&g.id%4===0)return {icon:'flag',text:'Is there a restroom before we get back to the clubhouse?'};
      if(plan.blocked>.22)return {icon:'flag',text:'Trees on the edge are lovely. Trees in my landing area are another story.'};
      const fit=challengeReason(plan.difficulty,profile(g),plan);
      if(fit==='easy'&&style===2)return {icon:'flag',text:'I can go straight at this one. I wouldn’t mind a tougher decision.'};
      if(fit==='hard'&&style===0)return {icon:'flag',text:'I’m looking for a safe place to land this shot.'};
      return {icon:'heart',text:['I like to see where my next shot can land.','A good walk and a snack at the turn. That’s my kind of round.','I like a hole that gives me two ways to play it.'][style]};
    }
    return {liveRemark,liveShotRemark,liveDamageRemark,queueShotReaction,reactToShot,landmarkQuote:r=>remarks[r.notes.landmark]?.[r.group],serveSnack,survey,profile,profileIndex,stroke,travel,finish,thought,report,rating,memberRating,invalidate,pricesChanged,quote,book};
  }
  window.FairFeedback=Object.freeze({create,topics,groups,stars,yards});
})();
