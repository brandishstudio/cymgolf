(window.FairBuild||={})['regulars.js']='sig196';
/* Fictional club regulars. Their persistent identity lives on the guest, so
   you can save in mid-round without rerolling the cast or their decisions. */
(() => {
  'use strict';
  // Rick is a ringer at club events. On television the rest of the field can keep up with him.
  const TOUR=.7;
  const A=window.FairWorld;
  const roster={
    bob:{name:'Bladder Bob',variant:1,
      bio:'Once had to disappear into the woods when the clubhouse was too far away. He has been scouting escape routes ever since.',
      intro:'Lovely woods. Where’s the nearest restroom, just out of curiosity?',
      hurry:'Go ahead and count my strokes. I’ll be at the next tee.'},
    mortimer:{name:'Mortimer “Marathon” Pruitt',variant:6,
      bio:'Reads every putt from four sides. His golf bag, towel and ball marker are all monogrammed MMP.',
      intro:'That’s my towel. You can tell because it says so.',
      setup:['First read. There are three more.','From this side I see a little grain.','The other side tells a different story.','Fourth read. Now we’re ready.']},
    dave:{name:'Distracted Dave',variant:2,
      bio:'Codes a video game on his phone between shots. There’s a half-written bug fix in his notes app.',
      intro:'One second. The golfers in my game are stuck behind a tree.',
      setup:'I can fix one more bug before I hit.',
      lapse:'I was thinking about a closing bracket on the downswing.'},
    johnny:{name:'Johnny Birdie Juice',variant:3,
      bio:'Calls his between-hole whiskey ritual “birdie juice.” On the back nine his club choices get imaginative and the life advice comes out.',
      intro:'Birdie juice works even if you haven’t made a birdie.',
      loose:'A wedge off the tee? Trust me. Actually, trust your heart.',
      advice:'Life’s like a three-putt. You’ve got to stop trying to win it with the first one.',
      wrong:'That is absolutely our green. I’m hitting.'},
    vincent:{name:'Vincent “The Closer” Marcello',variant:5,
      bio:'An Italian lawyer who charms his group early, cross-examines his putter around the 12th and usually has a motion ready for the starter by the 18th.',
      intro:'Pleasure to play with you. I’ll buy the first round at the turn.',
      objection:'Objection. The slope of this green was never entered into evidence.',
      putting:'For the record, the first putt and the second putt told entirely different stories.'},
    rick:{name:'Rick “The Ringer” Halloran',variant:0,
      bio:'Posts a 98 in casual Saturday rounds and somehow a 68 in the member-guest. The group has started keeping a second scorecard.',
      intro:'I’m just hoping to break a hundred today.',
      tournament:'I just found something in my swing.',
      witness:'Does anyone have Rick’s card from Saturday? I’d like to check something.'},
    gordon:{name:'Gordon “The Bookie” Feldman',variant:7,
      bio:'Has a laminated side-bet card and is the only one who brought cash. Ask him to explain the mulligan tax if you have ten minutes.',
      intro:'Closest to the pin, handicap-adjusted. Press on every bogey. The mulligan tax is on the back.',
      press:'That bogey triggers a press. All perfectly clear on page two.',
      witness:'Gordon’s explaining the handicap adjustment again. We’re still on page one.'},
    steve:{name:'Sasquatch Steve Lindqvist',variant:4,
      bio:'The ghost of the country club. Claims a 64 on his basement simulator. Showing up in person usually produces one blurry group-chat photo.',
      intro:'Yes, I really exist. No, you can’t see the simulator scorecard.',
      witness:'Steve’s actually here. My group-chat photo is just a blur in a golf shirt.'},
    nigel:{name:'Nigel “The Artist” Thornbury',variant:8,
      bio:'An English shotmaker who loves a high floating draw. Has been known to snap a 7-iron, apologise to the groundskeeper and birdie the next out of spite.',
      intro:'I’m thinking a high draw. Give it a bit of shape.',
      break:'That does it for the seven-iron. Terribly sorry about the divot.',
      recovery:'A birdie would make a rather pointed apology.',
      birdie:'For the groundskeeper. And just a little bit for spite.'},
    walter:{name:'Walter “Sunup” Brannigan',variant:6,
      bio:'Retired and first on the tee most mornings. Has a visor-shaped sunburn on his bald head and an opinion about every pin placement since 1994.',
      intro:'Morning. Starter’s running late again. I’ve been here since sunrise.',
      pin:'This pin was six inches farther left in ’94. I remember because I made it.'}
  };
  const casual=['bob','mortimer','dave','johnny','vincent','rick','gordon','nigel'];
  const get=g=>roster[g.regular];
  function assign(s,g,id,{event=false}={}){
    if(!roster[id]||s.guests.some(other=>other.regular===id)||(!event&&s.regularVisits?.[id]===s.day))return false;
    (s.regularVisits ||= {})[id]=s.day;
    g.regular=id;
    g.name=roster[id].name;
    g.variant=roster[id].variant;
    return true;
  }
  function booking(s,g,slot){
    if(assign(s,g,'walter'))return;
    const roll=A.hash(slot,s.day,530);
    if(roll<.003){
      assign(s,g,'steve');
    }else if(roll<.22){
      const available=casual.filter(id=>s.regularVisits?.[id]!==s.day);
      assign(s,g,available[Math.floor(A.hash(slot,s.day,531)*available.length)]);
    }
  }
  function remark(g,text,now,icon='flag'){
    g.regularMoment={text,icon,until:now+9};
  }
  function live(g,now){
    const moment=g.regularMoment;
    return moment?.until>=now&&(moment.delay??0)<=now?moment:null;
  }
  function thought(g){
    const character=get(g);
    if(!character)return null;
    const text=g.regular==='walter'&&g.swings?character.pin:
      g.regular==='vincent'&&g.legs>=11?character.putting:
      g.regular==='johnny'&&g.legs>=8?character.advice:
      g.regular==='rick'&&g.eventId?character.tournament:character.intro;
    return {icon:'flag',text};
  }
  function arrival(s,g,now){
    const character=get(g);
    if(!character||g.regularArrived)return;
    g.regularArrived=true;
    const partner=s.guests.find(other=>!other.regular&&other.hole===g.hole&&
      (g.teeGroup!=null?other.teeGroup===g.teeGroup:g.eventId&&other.eventId===g.eventId));
    const line=g.regular==='rick'&&g.eventId?character.tournament:character.intro;
    remark(g,line,now);
    if(partner&&character.witness&&(g.regular!=='rick'||g.eventId)){
      remark(partner,character.witness,now);
      partner.regularMoment.delay=now+3;
      partner.regularMoment.until=now+14;
    }
  }
  function rush(g,plan){
    return g.regular==='bob'&&!plan.restroom&&plan.framed>.11;
  }
  function prepare(g,plan,club,now,marshal){
    const character=get(g);
    if(!character)return false;
    const id=g.regular;
    if(g.preShot){
      const action=g.preShot;
      if(action.type==='read'&&!marshal){
        const side=(action.duration-g.wait)/2;
        if(Number.isInteger(side)&&side>0&&side<4)remark(g,character.setup[side],now);
      }
      return false;
    }
    if(g.preparedShot)return false;
    g.preparedShot=true;
    if(rush(g,plan)){
      g.wait=1;
      if(!g.swings)remark(g,character.hurry,now);
    }else if(id==='mortimer'&&club==='putter'&&!marshal){
      g.preShot={type:'read',duration:8};
      g.wait=8;remark(g,character.setup[0],now);
      return true;
    }else if(id==='dave'){
      g.preShot={type:'phone',duration:2};
      g.wait=marshal?1:Math.max(1,g.wait)+2;remark(g,character.setup,now);
      return true;
    }else if(id==='gordon'&&!g.swings&&!marshal){
      g.preShot={type:'card',duration:3};
      g.wait=3;remark(g,character.intro,now);
      return true;
    }
    return false;
  }
  function planShot(s,g,h,aim,club,now){
    const character=get(g);
    const result={aim,club,spread:1,range:1,curve:0,miss:1};
    if(!character)return result;
    const id=g.regular,putt=club==='putter',progress=Math.min(1,g.legs/17);
    const roll=A.hash(g.id+g.swings,s.day+g.hole,639);
    if(id==='mortimer'&&putt)result.miss=.4;
    if(id==='dave'&&!putt&&roll<.24){
      result.spread=2.9;result.range=.69;remark(g,character.lapse,now);
    }
    if(id==='johnny'&&!putt){
      result.spread=1+progress*2.2;result.range=1-progress*.14;
      if(g.legs>=8&&g.swings===0&&roll<.31){
        result.club=club==='driver'?'wedge':'driver';
        result.range*=result.club==='wedge'?.68:1.10;
        remark(g,character.loose,now);
      }
      if(g.legs>=11&&g.swings===0&&!g.wrongGreen&&roll>.69){
        const alternatives=s.holes.filter(other=>other!==h&&A.distance(other.pin,g.ball)<16);
        if(alternatives.length){
          result.aim=alternatives[0].pin;g.wrongGreen=true;
          remark(g,character.wrong,now);
        }
      }
      if(g.legs>=9&&g.swings===1)remark(g,character.advice,now);
    }
    if(id==='vincent'&&g.legs>=8){
      result.spread=1+progress;result.miss=1+progress*2.6;
      if(g.legs>=11&&putt&&g.swings>=3)remark(g,character.putting,now);
    }
    if(id==='rick'){
      result.spread=g.tour?TOUR:g.eventId?.10:1.45;
      result.range=g.tour?1.1:g.eventId?1.42:.79;
      result.miss=g.tour?TOUR:g.eventId?.12:2.4;
    }
    if(id==='steve'){result.spread=.07;result.range=1.31;result.miss=.07}
    if(id==='gordon'&&h.par===3&&!g.swings){result.spread=.5;result.range=1.12}
    if(id==='nigel'&&!putt){
      result.curve=1.7;
      if(g.brokenIron&&club==='iron')result.club='wedge';
      result.spread=g.recoveryHole===g.hole?.28:1.25;
      if(g.recoveryHole===g.hole){
        result.range=1.33;
        if(!g.swings)remark(g,character.recovery,now);
      }else if(result.club!==club){
        result.range=.81;
      }
    }
    if(id==='nigel'&&putt&&g.recoveryHole===g.hole)result.miss=.15;
    if(id==='walter'){result.spread=.58;result.miss=.36}
    return result;
  }
  function landed(g,surface,clipped,now){
    if(g.regular!=='nigel'||g.brokenIron||!(clipped||['bunker','heather','water'].includes(surface)))return;
    g.brokenIron=true;g.recoverNext=true;
    remark(g,roster.nigel.break,now);
  }
  function nextHole(g){
    delete g.preShot;delete g.preparedShot;
    if(g.recoverNext){g.recoveryHole=g.hole;delete g.recoverNext}
  }
  function finished(g,h,now,note){
    const character=get(g);
    if(!character)return;
    const strokes=g.swings+(g.fieldNotes?.penalties||0);
    if(g.regular==='vincent'&&!g.formalObjection&&(h.id===18||g.legs>=17)){
      g.formalObjection=true;
      remark(g,character.objection,now);
      note('Starter',g.name+' has formally objected to the slope of the 18th green.');
    }
    if(g.regular==='gordon'&&strokes>h.par)remark(g,character.press,now);
    if(g.regular==='nigel'&&g.recoveryHole===g.hole&&strokes<h.par)remark(g,character.birdie,now);
  }
  window.FairRegulars={get,assign,booking,live,thought,arrival,rush,prepare,planShot,landed,nextHole,finished};
})();
