(window.FairBuild||={})['casino.js']='sig200';
/* The casino: a stretch goal for big, well-rated clubs. The player owns the house and never places a bet;
   golfers do the gambling. It starts as a campaign (site, promises, a vote, the money), then runs every night
   after the course closes and reports in the morning.
   The casino plays with its own bankroll, so a bad night can shut its doors but never touches club funds. */
(() => {
  'use strict';
  const A=window.FairWorld;
  const RULES={
    holes:27,rating:85,            // when the idea comes up
    study:5000,again:2000,wait:7,  // the study, a second campaign, and the wait before one
    days:10,debate:5,              // length of the campaign and the day of the debate
    cost:150000,partnerPays:75000,partnerCut:.4,
    bankroll:25000,build:7,        // starting bankroll, full days of construction
    staff:1500,sell:.4,            // nightly running costs, and what a sale pays back
    shuttle:1.1,                   // more guests once a cart path joins it to the clubhouse or lodge
    near:14,edge:20,clear:4,       // tiles from the clubhouse, and from any hole for the edge site
    noise:2,crowd:1.08,resign:{near:5,edge:2},
    guests:{public:90,private:45},take:{public:1,private:1.9},swing:{public:1,private:1.3},
    stakes:{
      low:{name:'Low',per:36,sd:1300,lo:-3500,hi:7000,line:'Quiet nights and small swings.'},
      medium:{name:'Medium',per:45,sd:3600,lo:-8000,hi:15000,line:'A bad night stings. A good one pays for the week.'},
      high:{name:'High',per:58,sd:7500,lo:-16000,hi:30000,line:'The most money on average, and the wildest nights.'}
    }
  };
  const PROMISES={
    share:{name:'Share the profits',points:7,public:'10% of the casino’s profit goes to the town, for good.',private:'10% of the casino’s profit goes back to members, for good.'},
    limit:{name:'Cap the stakes',points:6,public:'High stakes stay off the table for good.',private:'High stakes stay off the table for good.'},
    early:{name:'Close by midnight',points:5,public:'About 15% fewer players each night.',private:'About 15% fewer players each night.'},
    local:{name:'Look after the locals',points:6,public:'Two groups a day play golf at half price.',private:'Members only, no outside guests. About 15% fewer players each night.'}
  };
  const ACTIONS={
    open:{name:'Host an open house',cost:2000,points:4,text:'Free lunch, a tour and a lot of nodding.'},
    traffic:{name:'Pay for a noise and traffic study',cost:3000,points:4,text:'Eighty pages. Everyone will say they read it.'}
  };
  const SITES={
    near:{name:'Beside the clubhouse',text:'About 25% more players, but the noise carries. It takes 2 points off your course rating and costs you some support in the vote.'},
    edge:{name:'Out on the edge',text:'Away from every hole. Fewer players find it, and nobody on the course hears it.'}
  };
  const UP=['A dentist doubled down on 19. Twice.','The slots by the door never stopped ringing.','A foursome stayed for “one more hand” until closing.','A man in a visor bet on his own handicap and lost.','The roulette table was three deep all night.','Somebody tried to pay with a sleeve of balls.','A bachelor party found the craps table.','A regular said he had a system. He does not have a system.'];
  const DOWN=['A retired teacher cleaned out the blackjack table.','The dice were hot and nobody would leave.','A quiet woman in row two hit the big slot.','A foursome won their green fees back, and then some.','Somebody bet everything on 18, for the course. It hit.','The poker room paid out until midnight.','A golfer who shot 112 could not lose a hand.','Two caddies put a week’s tips on red. It was red.'];
  const NAMES=['Dr. Alan Pruitt','Marge Delacroix','Big Tom Weller','Constance Yee','Hal Oberman','Priya Raman','Stu Kowalski','Lorraine Fitch'];
  const PARTNER='Dolores Vandermeer';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function create(s,api){
    const c=s.casino ||= {phase:'locked'};
    c.promises ||= {};c.done ||= {};c.nights ||= [];
    const money=api.money,priv=()=>s.charter.mode==='private';
    const prop=()=>Object.values(s.props).find(p=>p?.kind==='casino')||null;
    const roll=(day,n)=>A.hash(day*7+n,(s.mapSeed||1)+n*13,1201+n);
    const crowdName=()=>priv()?'members':'the town',place=()=>priv()?'members’ card room':'casino';
    const title=()=>priv()?'Members’ card room':'Casino';

    // ---- Going for it ----
    const ready=()=>s.holes.length>=RULES.holes&&(api.courseRating()||0)>=RULES.rating&&!!s.charter.mode;
    function unlock(){
      if(c.phase!=='locked'||!ready())return false;
      c.phase='ready';c.unlockedDay=s.day;
      api.message('Club attorney','You’ve got 27 holes and a course people travel for. There’s one more thing a club like this could try. Ask me about a casino when you’re ready to have a long week.','casino');
      return true;
    }
    function start(site){
      const again=c.phase==='failed',cost=again?RULES.again:RULES.study;
      if(!['ready','failed'].includes(c.phase))return 'There’s no campaign to start right now.';
      if(!SITES[site])return 'Pick a site first.';
      if(again&&s.day<c.retryDay)return 'Give it a few days. You can try again on day '+c.retryDay+'.';
      if(s.cash<cost)return 'You need '+money(cost)+' in club funds.';
      api.spend(cost);Object.assign(c,{phase:'campaign',site,startDay:s.day,voteDay:s.day+RULES.days,promises:{},done:{},debate:null,alert:null,result:null});
      api.note('Club attorney','The '+place()+' campaign has started. The vote is on day '+c.voteDay+'.');
      return '';
    }
    // Support is worked out from how the club is really doing, plus what the player promises or pays for.
    function reasons(){
      const list=[],add=(text,points)=>{points=Math.round(points);if(points)list.push({text,points})};
      add('Your course rating',clamp(((api.courseRating()||60)-70)*.5,-10,15));
      const happy=api.happiness();add(priv()?'How members feel about the club':'How golfers feel about the club',clamp((happy-4)*10,-12,8));
      const wear=api.wear();add(api.trouble()?'Damage out on the course':wear>.15?'Overgrown holes':'A well-kept course',api.trouble()?-5:wear>.15?-6:3);
      if((s.requests?.raised||0)>=600)add('Money raised for the local school',4);
      add(c.site==='near'?'Noise beside the clubhouse':'A quiet spot on the edge',c.site==='near'?-5:2);
      for(const [id,p] of Object.entries(PROMISES))if(c.promises[id])add('Promise: '+p.name.toLowerCase(),p.points);
      for(const [id,a] of Object.entries(ACTIONS))if(c.done[id])add(id==='open'?'The open house':'The noise and traffic study',a.points);
      if(c.debate)add('The debate',c.debate.points);
      return list;
    }
    const BASE=34;
    const support=()=>clamp(BASE+reasons().reduce((n,r)=>n+r.points,0),5,95);
    function promise(id){
      if(c.phase!=='campaign'||!PROMISES[id])return 'Promises close once the vote is in.';
      if(c.promises[id])delete c.promises[id];else c.promises[id]=true;
      return '';
    }
    function act(id){
      const a=ACTIONS[id];if(c.phase!=='campaign'||!a||c.done[id])return 'You’ve already done that.';
      if(s.cash<a.cost)return 'You need '+money(a.cost)+' in club funds.';
      api.spend(a.cost);c.done[id]=true;return '';
    }
    function walkAway(){
      if(!['campaign','failed','won'].includes(c.phase))return 'There’s nothing to walk away from.';
      c.phase='ready';c.alert=null;c.retryDay=null;
      api.note('Club attorney','You walked away from the '+place()+'. The file stays in the drawer.');return '';
    }
    function debate(choice){
      if(c.alert!=='debate')return '';
      if(choice==='bold'){const won=roll(s.day,1)<.55;c.debate={choice,won,points:won?9:-6}}
      else c.debate={choice:'facts',won:true,points:3};
      c.alert=null;
      api.message('Club attorney',c.debate.choice==='facts'?'You stuck to the numbers. Nobody clapped, but a few people nodded.':c.debate.won?'You brought the house down. One man stood on a chair. Support jumped.':'You promised a monorail. Somebody asked where it would go. Support dropped.','casino');
      return '';
    }
    function vote(){
      const expected=support(),yes=Math.round(clamp(expected+(roll(s.day,2)-.5)*8,3,97));
      const voters=priv()?Math.max(12,s.charter.members):1180+Math.round(roll(s.day,3)*640);
      c.result={yes,no:100-yes,voters,votesFor:Math.round(voters*yes/100),day:s.day,passed:yes>50};
      if(yes>50){c.phase='won';c.alert='approved'}
      else{c.phase='failed';c.retryDay=s.day+RULES.wait;c.alert='rejected'}
    }
    const need=partner=>partner?RULES.partnerPays+RULES.bankroll*(1-RULES.partnerCut):RULES.cost+RULES.bankroll;
    function sign(partner){
      if(c.phase!=='won')return 'The vote comes first.';
      const cost=need(partner);
      if(s.cash<cost)return 'You need '+money(cost)+' in club funds.';
      api.spend(cost);Object.assign(c,{phase:'signed',partner:!!partner,paid:partner?RULES.partnerPays:RULES.cost,bankroll:RULES.bankroll,stakes:'medium',alert:null,total:0});
      api.note('Club attorney',partner?PARTNER+' is in for half. Pick the spot.':'Paid in full. Pick the spot.');
      return '';
    }

    // ---- Building it ----
    const lineGap=(p,h)=>{const pts=h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin];return Math.min(...pts.slice(1).map((b,i)=>{const a=pts[i],u=b.x-a.x,v=b.y-a.y,t=clamp(((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1),0,1);return Math.hypot(a.x+u*t-p.x,a.y+v*t-p.y)}))};
    // Why the building can't go here, or '' when it can. The engine still checks for dry, open ground.
    function placeError(x,y){
      if(c.phase==='locked')return 'The casino needs '+RULES.holes+' holes and a course rating of '+RULES.rating+'.';
      if(c.phase!=='signed')return c.phase==='open'?'Your casino is already open.':'Win the vote first. The plan is in the Clubhouse, under Casino.';
      const d=Math.hypot(x-A.HOUSE.x,y-A.HOUSE.y);
      if(c.site==='near'&&d>RULES.near)return 'You won the vote for a site beside the clubhouse. Move '+Math.ceil(d-RULES.near)+' tiles closer.';
      if(c.site==='edge'){
        if(d<RULES.edge)return 'You won the vote for a site out on the edge. Move '+Math.ceil(RULES.edge-d)+' tiles farther from the clubhouse.';
        const h=s.holes.find(h=>lineGap({x,y},h)<RULES.clear);if(h)return 'That’s too close to hole '+h.id+'. You promised nobody on the course would hear it.';
      }
      return '';
    }
    const opensOn=()=>{const p=prop();return p?p.builtDay+(p.days||RULES.build):null};
    function open(result){
      const p=prop();if(p)p.variant=priv()?2:0;
      c.phase='open';c.openDay=s.day;c.open=true;s.undo.length=0;
      api.celebrate('casino',{guests:result.guests,net:result.net,title:title(),partner:c.partner});
    }

    // ---- Running it ----
    // One night's play. Positive is money the house kept, after running costs.
    function night(day,{first=false}={}){
      const k=RULES.stakes[c.stakes]||RULES.stakes.medium,mode=priv()?'private':'public';
      const busy=priv()?clamp(s.charter.members/50,.6,1.2):clamp((s.visits||60)/100,.6,1.2),liked=clamp(api.rating()/4.2,.7,1.1);
      let guests=RULES.guests[mode]*busy*liked*(c.site==='near'?1.25:1)*(.85+roll(day,4)*.3);
      if(c.promises.early)guests*=.85;
      if(c.promises.local&&priv())guests*=.85;
      // A cart path to the clubhouse or lodge brings golfers over after their round (casino-drive.js).
      if(window.FairCasinoDrive?.link(s))guests*=RULES.shuttle;
      if(first)guests=Math.max(guests*1.7,60);
      guests=Math.round(guests);
      const bell=Math.sqrt(-2*Math.log(Math.max(1e-6,roll(day,5))))*Math.cos(roll(day,6)*Math.PI*2);
      let net=guests*k.per*RULES.take[mode]+bell*k.sd*RULES.swing[mode]-RULES.staff,story=null;
      // A helicopter passenger who landed today stays for a few hands.
      const vip=api.vip();
      if(vip&&!first){
        const f={low:.35,medium:1,high:1.7}[c.stakes]||1,won=roll(day,7)<.45,swing=Math.round((2000+roll(day,8)*4000)*f/10)*10;
        net+=won?-swing:swing;
        story=won?vip+' stayed for baccarat, won '+money(swing)+' and complained about the chair.':vip+' stayed for baccarat and left '+money(swing)+' lighter. The chair was blamed.';
      }
      if(first)net=Math.max(net,3200+roll(day,9)*2200);
      net=Math.round(clamp(net,k.lo,k.hi)/10)*10;
      const lines=net>=0?UP:DOWN;
      if(!story)story=first?'The line went out the door and past the putting green.':roll(day,10)<.3&&net<-1000?NAMES[Math.floor(roll(day,11)*NAMES.length)]+' walked out with '+money(Math.round(-net*.7/10)*10)+' and tipped the valet a dollar.':lines[Math.floor(roll(day,12)*lines.length)];
      return {day,guests,net,story,stakes:c.stakes};
    }
    // Profit tops the bankroll back up first, then gets split. Losses only ever come out of the bankroll.
    function settle(r){
      let {net}=r;r.club=0;r.shared=0;r.partner=0;
      if(net<0){const lost=Math.min(c.bankroll,-net);c.bankroll-=lost;r.net=-lost}
      else{
        const top=Math.min(net,Math.max(0,RULES.bankroll-c.bankroll));c.bankroll+=top;net-=top;r.top=top;
        if(c.promises.share){r.shared=Math.round(net*.1);net-=r.shared}
        if(c.partner){r.partner=Math.round(net*RULES.partnerCut);net-=r.partner}
        r.club=Math.round(net);if(r.club>0)api.earn(r.club,'casino');
      }
      c.total=(c.total||0)+r.club;r.bankroll=c.bankroll;
      c.nights.unshift(r);c.nights.length=Math.min(14,c.nights.length);
    }
    function closeDay(){
      const p=prop();
      if(c.phase==='signed'&&p&&s.day>=opensOn()){const r=night(s.day,{first:true});settle(r);open(r);c.morning=null;return}
      if(c.phase!=='open')return;
      if(c.promises.local&&!priv()&&s.visits>=8){const cost=s.fee*4;c.localCost=(c.localCost||0)+cost;api.spend(cost)}
      if(c.dark)return;
      const r=night(s.day);settle(r);c.morning=r;
      if(c.bankroll<=0){c.dark=true;c.alert='dark'}
    }
    function refill(){
      if(c.phase!=='open')return 'The casino isn’t open yet.';
      const gap=RULES.bankroll-c.bankroll,cost=Math.round(gap*(c.partner?1-RULES.partnerCut:1));
      if(gap<=0)return 'The bankroll is already full.';
      if(s.cash<cost)return 'You need '+money(cost)+' in club funds.';
      api.spend(cost);c.bankroll=RULES.bankroll;c.dark=false;if(c.alert==='dark')c.alert=null;return '';
    }
    const refillCost=()=>Math.round((RULES.bankroll-(c.bankroll||0))*(c.partner?1-RULES.partnerCut:1));
    function setStakes(id){
      if(c.phase!=='open'||!RULES.stakes[id])return 'The casino isn’t open yet.';
      if(id==='high'&&c.promises.limit)return 'You promised to cap the stakes.';
      c.stakes=id;return '';
    }
    const saleValue=()=>Math.round((c.paid||0)*RULES.sell+(c.bankroll||0)*(c.partner?1-RULES.partnerCut:1));
    function sell(){
      const p=prop();if(c.phase!=='open'||!p)return 'There’s no casino to sell.';
      const value=saleValue();api.earn(value,'casino');
      s.props[A.key(p.x,p.y)]=null;delete s.amenityUnlocks.casino;s.undo.length=0;
      s.casino.history={opened:c.openDay,sold:s.day,total:c.total};
      Object.assign(c,{phase:'ready',open:false,dark:false,bankroll:0,nights:[],promises:{},done:{},partner:false,alert:null,morning:null,total:0,localCost:0});
      api.touch(true);api.note('Club attorney','The casino is sold for '+money(value)+'. The carpet went with it.');return '';
    }

    function tick(){
      // The golfer shuttle starts or stops with the cart path.
      if(c.phase==='open'&&s.minutes%30===0){const way=!!window.FairCasinoDrive?.link(s);if(way!==!!c.shuttle){c.shuttle=way;api.note('Casino',way?'The golfer shuttle is running. It starts at four, and it does come back.':'The golfer shuttle stopped. Its cart path no longer reaches the clubhouse.')}}
      if(c.phase==='locked'){if(s.minutes%60===0)unlock();return}
      if(c.phase!=='campaign'||c.alert)return;
      const n=s.day-c.startDay;
      if(!c.debate&&n>=RULES.debate&&s.minutes>=600&&s.day<c.voteDay){c.alert='debate';return}
      if(s.day>=c.voteDay&&s.minutes>=600){vote();return}
      if((n===3||n===8)&&s.minutes===540&&c.polled!==s.day){
        c.polled=s.day;const v=Math.round(support());
        api.message('Pollster','I asked around. '+v+'% are in favor'+(v>54?'. Don’t say anything strange for '+(c.voteDay-s.day)+' days.':v>46?'. It could go either way.':'. A promise or two would help.'),'casino');
      }
    }
    const isOpen=()=>c.phase==='open'&&!c.dark;
    const status=()=>{
      const holes=Math.min(s.holes.length,RULES.holes),owned=!!prop(),unlocked=c.phase==='signed'||c.phase==='open';
      const rated=c.phase==='locked'&&s.holes.length>=9?clamp((api.courseRating()||0)/RULES.rating,0,1):0;
      return {unlocked,owned,requirement:RULES.holes+' holes, a course rating of '+RULES.rating+' and a won vote',progress:holes+'/'+RULES.holes+' holes · rating '+RULES.rating+' · a won vote',
        next:c.phase==='locked'?'Needs '+RULES.holes+' holes and a course rating of '+RULES.rating+'. '+holes+' of '+RULES.holes+' holes so far':c.phase==='campaign'?'The vote is on day '+c.voteDay:c.phase==='won'?'You won the vote. Settle the money in the Clubhouse':'Start the campaign in the Clubhouse',
        share:c.phase==='locked'?(holes/RULES.holes+rated)/2*.8:c.phase==='campaign'?.9:c.phase==='won'?.97:.85};
    };
    // Preview and local builds only: jump to a stage.
    function force(stage){
      if(stage==='ready'){c.phase='ready';return true}
      if(['debate','approved','rejected'].includes(stage)){
        Object.assign(c,{phase:'campaign',site:'near',startDay:s.day-RULES.debate,voteDay:s.day+RULES.days-RULES.debate,promises:{share:true},done:{},debate:null});
        if(stage==='debate')c.alert='debate';
        else{c.voteDay=s.day;c.debate={choice:'facts',won:true,points:3};const yes=stage==='approved'?57:44;c.result={yes,no:100-yes,voters:1420,votesFor:Math.round(14.2*yes),day:s.day,passed:yes>50};c.phase=yes>50?'won':'failed';c.retryDay=s.day+RULES.wait;c.alert=stage}
        return true;
      }
      return false;
    }
    return {book:c,start,promise,act,walkAway,debate,sign,need,placeError,opensOn,closeDay,tick,refill,refillCost,setStakes,sell,saleValue,support,reasons,status,isOpen,prop,title,place,crowdName,private:priv,force,night,settle,unlock,
      pending:()=>c.alert||null,clearAlert:()=>{c.alert=null},seen:()=>{const m=c.morning;c.morning=null;return m},
      noise:()=>c.phase==='open'&&c.site==='near'?RULES.noise:0,crowd:()=>isOpen()&&!priv()?RULES.crowd:1,
      memberBonus:()=>c.phase==='open'&&priv()?-(RULES.resign[c.site]||0):0};
  }
  window.FairCasino=Object.freeze({create,RULES,PROMISES,ACTIONS,SITES,PARTNER,BASE:34});
})();
