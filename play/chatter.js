/* Golfer reactions. The game decides when something happens and who notices it.
   Most reactions are a glance, a gesture or a short pause. A few become a line of
   dialogue, picked from authored lines or, when it answers in time, a small model.
   Nothing here changes scores, shots or outcomes. The only effect on play is a
   one-minute pause, at most once per golfer per hole. */
(() => {
  'use strict';
  const A=window.FairWorld;

  // How ordinary golfers carry themselves. Regulars use their own entries below.
  const personas={
    chatty:{label:'chatty and friendly, likes to share what they notice',talk:.85,notice:.9},
    dry:{label:'dry and understated, says little but it lands',talk:.45,notice:.75},
    focused:{label:'quiet and focused on their game, would rather keep moving',talk:.12,notice:.55}
  };
  const regularStyle={
    bob:{label:'Bladder Bob: cheerful, loves the outdoors, always scouting the nearest restroom',talk:.9,notice:.9},
    mortimer:{label:'Mortimer Pruitt: fussy, slow, reads every putt from four sides, monogrammed everything',talk:.75,notice:.7},
    dave:{label:'Distracted Dave: half his mind is on the video game he codes on his phone',talk:.6,notice:.35},
    johnny:{label:'Johnny Birdie Juice: loose, warm, sips whiskey between holes, gives life advice',talk:.85,notice:.8},
    vincent:{label:'Vincent Marcello: charming Italian lawyer who argues with the course like a courtroom',talk:.8,notice:.75},
    rick:{label:'Rick the Ringer: sandbagger who plays humble and changes the subject from his scores',talk:.55,notice:.6},
    gordon:{label:'Gordon the Bookie: turns everything into a side bet with rules',talk:.8,notice:.7},
    steve:{label:'Sasquatch Steve: rarely seen in person, used to his basement golf simulator',talk:.5,notice:.65},
    nigel:{label:'Nigel Thornbury: polite English shotmaker, loves a high draw, a bit theatrical',talk:.7,notice:.8},
    walter:{label:'Walter Brannigan: retired early-morning regular who compares everything to 1994',talk:.75,notice:.8}
  };

  // Authored lines. {animal} becomes the animal's name. Moods: up (just made birdie
  // or hit a great shot), down (big number or a ball in the water), even.
  const lines={
    ocean:{
      chatty:{up:['Look at that sea. Best day out here in ages.','You can see whitecaps all the way out.'],down:['At least the view doesn’t care what I made on the last.','Nice of the ocean to cheer me up.'],even:['You can see clear out to the water.','Would you look at that ocean.']},
      dry:{up:['Water looks friendlier when you’re under par.'],down:['Plenty of room out there for my next ball.'],even:['That’s a lot of water.','Sea’s up today.']},
      focused:{any:['Nice view. Let’s keep going.']},
      bob:{up:['A birdie and a view like this. Now if there were only a restroom up here.'],down:['Gorgeous. Almost makes up for the last hole. Where’s the restroom?'],any:['What a view. Is there a restroom with a view like this?','Gorgeous. Now, how far back is the clubhouse?']},
      mortimer:{up:['Lovely. I’ll want to read the wind off that water before my next putt.'],down:['Lovely. The wind off that water explains a great deal about my last green.'],any:['Lovely. The wind off that water will matter on the green.']},
      dave:{any:['Hang on, I want a screenshot of this for my game’s skybox.']},
      johnny:{up:['A birdie and an ocean view. That calls for birdie juice.'],down:['Forget the last hole. Look at that water. Life’s good.'],any:['A view like that deserves a little birdie juice.']},
      vincent:{up:['Let the record show the view is magnificent and so was my birdie.'],down:['I’ll be entering this view into evidence as a mitigating circumstance.'],any:['Let the record show the view is magnificent.']},
      rick:{any:['Pretty spot. Not that I’m paying attention to my score.']},
      gordon:{up:['Birdie and a sea view. I’m adding a scenery bonus to the card.'],down:['Five bucks says nobody hits it into the ocean. I’m not taking that bet myself.'],any:['Five bucks says nobody hits it that far left.']},
      steve:{any:['My simulator has this exact view. Slightly better resolution.']},
      nigel:{up:['Glorious. A high draw would hang out over that water beautifully.'],down:['Glorious. I may throw the seven-iron in, frankly.'],any:['Glorious. A high draw would hang out over that water beautifully.']},
      walter:{up:['Sea looked just like that the morning I got my hole in one.'],down:['Ocean doesn’t care what you shot. That’s why I like it.'],any:['Sea looked just like that the morning I got my hole in one.']}
    },
    wildlife:{
      chatty:{up:['Hey, a {animal}! Even the locals came to watch.'],down:['A {animal}. Probably laughing at my last hole.'],even:['Look, a {animal} cutting through the rough.','There goes a {animal}. Did everyone see that?']},
      dry:{up:['{animal} has better footwork than my putting.'],down:['The {animal} is making better time than me.'],even:['{animal}.','That {animal} plays through, I guess.']},
      focused:{any:['Mind the {animal}.']},
      bob:{down:['A {animal}. He doesn’t need a restroom either. Lucky.'],any:['A {animal}! Where does he go when he needs a restroom?']},
      mortimer:{up:['Please keep that {animal} off my line. It’s a good line.'],down:['That {animal} crossed my line earlier. I’m sure of it.'],any:['Please keep that {animal} off my line.']},
      dave:{any:['Ooh, a {animal}. I need one of those in my game.']},
      johnny:{up:['A {animal}! Now that’s a good omen.'],down:['A {animal}. The universe is telling me to relax.'],any:['A {animal}! Now that’s a good omen.']},
      vincent:{any:['Objection. That {animal} is approaching the bench.']},
      rick:{any:['Cute {animal}. Anyway, I’m just happy to be out here.']},
      gordon:{up:['Ten bucks says the {animal} makes the green before we do.'],down:['The {animal} would be beating me on this card.'],any:['Ten bucks says the {animal} makes the green before Mortimer.']},
      steve:{any:['Real {animal}s move a lot less smoothly than simulator ones.']},
      nigel:{up:['A {animal}, how charming. Do carry on, old chap.'],down:['Even the {animal} has a better line than I did.'],any:['A {animal}, how charming. Do carry on, old chap.']},
      walter:{any:['That {animal} has been here longer than the starter.']}
    },
    gust:{
      chatty:{up:['Whoa, hold your hats! I’ll take that wind with a birdie in my pocket.'],down:['Of course. Now the wind shows up too.'],even:['That gust nearly took my cap!','Wind just picked right up.']},
      dry:{up:['Wind’s jealous.'],down:['Sure. Why not.'],even:['Bit breezy.','There goes the read.']},
      focused:{any:['Waiting for it to settle.']},
      bob:{any:['Wind like this, I’d better find a restroom before the next tee.']},
      mortimer:{up:['Everybody wait. I’m not giving a birdie streak to a gust.','That gust interrupted my fourth read. A good read, too. Starting over.'],down:['That gust has ruined my fourth read. Naturally.','And now the wind. I’ll need to start my reads over.'],any:['That gust has ruined my fourth read. I’ll need to start over.']},
      dave:{any:['That gust just blew my notes app closed.']},
      johnny:{up:['Wind’s just the course giving me a standing ovation.'],down:['Wind’s just the course telling you to loosen up.'],any:['Wind’s just the course telling you to loosen up.']},
      vincent:{up:['I move to strike that gust from the record. My client was putting beautifully.'],down:['Objection. That gust is clearly witness tampering.'],any:['I move to strike that gust from the record.']},
      rick:{any:['Wind like this, who knows what I’ll shoot.']},
      gordon:{up:['Gusts don’t void a press. Lucky for me, I’m the one pressing.'],down:['Gusts don’t void a press. I checked. Twice.'],any:['Gusts don’t void a press. Page two.']},
      steve:{any:['My simulator never does this.']},
      nigel:{up:['Rather a stiff breeze. I’ll let it settle and keep the good run going.'],down:['Rather a stiff breeze. Of course it is.'],any:['Rather a stiff breeze. I’ll hold it against the wind.']},
      walter:{any:['Blew like this every morning in ’94.']}
    },
    geese:{
      chatty:{any:['Oh no, the geese are back.','Everybody watch the geese. Nobody make eye contact.']},
      dry:{any:['Geese.','They’re back.']},
      focused:{any:['Ignore the geese.']},
      mortimer:{any:['If those geese move during my read, I’m starting over.']},
      vincent:{any:['The geese have retained counsel, I see.']},
      gordon:{any:['Even money the geese win this hole.']},
      walter:{any:['Never had geese in ’94.']}
    }
  };
  // Second thoughts when the same thing comes back after a hole or two.
  // Partners react to an unusually good or bad shot. Keys are the shot's quality, not the speaker's mood.
  const shotLines={
    chatty:{good:['Oh, that is close! Great shot.','Look at that, right by the flag.'],bad:['Unlucky. That water came out of nowhere.','Oof. Shake it off, next one’s yours.']},
    dry:{good:['That’ll do.','Not bad. Not bad at all.'],bad:['The pond thanks you.','Well. That happened.']},
    focused:{good:['Good ball.'],bad:['Next one.']},
    bob:{good:['Great shot. Now let’s hurry to the next restroom, I mean tee.'],bad:['Tough break. While you drop, I’ll find the restroom.']},
    mortimer:{good:['Splendid. I’d still read that putt from four sides.'],bad:['Unfortunate. I’ll take a moment to recalculate my own line.']},
    dave:{good:['Whoa, wait, was that close? I was mid-commit.'],bad:['That’s a bug. I’d patch that water out.']},
    johnny:{good:['Beautiful. That deserves a little birdie juice.'],bad:['Life gives you water, my friend. You drink and move on.']},
    vincent:{good:['The evidence speaks for itself. Magnificent.'],bad:['I’ll be filing an appeal on behalf of that ball.']},
    rick:{good:['Lucky bounce. I could never hit that.'],bad:['Happens to all of us. Mostly me, honestly.']},
    gordon:{good:['Five bucks says you make that putt.'],bad:['Called it. You owe me five.']},
    steve:{good:['That’s a sim-level shot right there.'],bad:['My simulator has a mulligan button for that.']},
    nigel:{good:['Oh, well struck! Proper theatre, that.'],bad:['Rotten luck. The draw just didn’t take.']},
    walter:{good:['Haven’t seen one like that since ’94.'],bad:['Same thing happened to me in ’94. Water was colder then.']}
  };
  const callbacks={
    wildlife:{any:['Is that the same {animal} from a few holes back?','The {animal}s are following us now.'],bob:['That {animal} knows where the restrooms are. Follow him.'],gordon:['Second {animal} of the day. Pays three to one.']},
    gust:{any:['Here comes the wind again.'],mortimer:['Not again. I was on my third read.'],dry:['Wind’s back.']},
    ocean:{any:['Still not tired of that view.'],dry:['Same ocean. Still good.']},
    geese:{any:['Keep an eye on those geese. Remember the last green?','Those are the same geese. I recognize the attitude.'],mortimer:['Last time those geese cost me a putt. I’m watching them.']}
  };
  // Replies from someone nearby, only after a spoken line.
  const replies={
    ocean:{chatty:['Unbelievable, right?'],dry:['Not bad.'],bob:['Lovely. Restroom first, though.'],johnny:['Cheers to that.'],walter:['You should’ve seen it in ’94.'],mortimer:['Mind the wind off it.'],gordon:['Nice. Still your honor.'],nigel:['Quite something.'],any:['Gorgeous.']},
    wildlife:{chatty:['I saw it! So cute.'],dry:['He’s faster than our group.'],gordon:['I’ve got the {animal} at even money.'],bob:['Smart {animal}. Knows the shortcuts.'],mortimer:['As long as it stays off the green.'],nigel:['Splendid little thing.'],johnny:['Good omen, I’m telling you.'],any:['Ha, look at him go.']},
    gust:{dry:['Take your time.'],chatty:['Hang onto your hat!'],vincent:['Sustained.'],gordon:['That’s still a stroke.'],bob:['Take your time. I’ll find a restroom.'],mortimer:['I’d read it again too.'],johnny:['Breathe, buddy. Then putt.'],nigel:['Patience. It’ll drop.'],walter:['Blew harder than this in ’94.'],any:['It’ll settle.']},
    geese:{any:['Nobody move.'],dry:['I’ll let them putt first.']}
  };

  function create(s,hooks){
    const book=s.chatter ||= {groups:{},sightings:[],nextSighting:0,log:[]};
    book.groups ||= {};book.sightings ||= [];book.log ||= [];
    const now=()=>s.day*1440+s.minutes;
    const pending=new Map();let model={enabled:true,failures:0,calls:0,last:0,fetch:null,timeoutMs:1600,budget:60,off:false,golferGap:45000,groupGap:20000,backoffUntil:0};
    // Playtest numbers: how often the model answers in time, and why it doesn't.
    const stats={asked:0,shown:0,latencyTotal:0,answered:0,skipped:{},fallback:{}};
    const lastAsk={golfer:new Map(),group:new Map()},modelSaid=[];
    const bump=(bucket,k)=>{bucket[k]=(bucket[k]||0)+1};

    function personaOf(g){
      if(g.regular&&regularStyle[g.regular])return {id:g.regular,...regularStyle[g.regular]};
      if(personas[g.persona])return {id:g.persona,...personas[g.persona]};
      const roll=A.hash(g.id,7,881);
      const id=roll<.36?'chatty':roll<.72?'dry':'focused';
      return {id,...personas[id]};
    }
    function moodOf(g){
      const m=g.chat||{};
      const t=now();
      if(m.shot&&t-m.shot.at<12)return m.shot.result==='great'?'up':m.shot.result==='water'||m.shot.result==='miss'?'down':'even';
      if(m.hole&&t-m.hole.at<40)return m.hole.diff<=-1?'up':m.hole.diff>=2?'down':'even';
      return 'even';
    }
    function moodText(g){
      const m=g.chat||{},t=now(),bits=[];
      if(m.hole&&t-m.hole.at<40)bits.push(m.hole.diff<=-2?'just made eagle':m.hole.diff===-1?'just made birdie':m.hole.diff===0?'just made par':m.hole.diff===1?'just made bogey':'just took a '+m.hole.strokes+' on the last hole');
      if(m.shot&&t-m.shot.at<12)bits.push(m.shot.result==='great'?'just hit a great shot':m.shot.result==='water'?'just hit a ball in the water':m.shot.result==='miss'?'just missed a short putt':'');
      return bits.filter(Boolean).join(', ')||'having an ordinary round';
    }
    function groupKey(g){return g.teeGroup!=null?'t'+g.teeGroup:'g'+g.id}
    function groupOf(g){return g.teeGroup!=null?s.guests.filter(o=>o.teeGroup===g.teeGroup&&o.hole===g.hole):[g]}
    function memory(key){return book.groups[key] ||= {topics:{},recent:[],said:[]}}
    const pick=(arr,seed)=>arr[Math.floor(A.hash(seed,s.day,s.minutes)*arr.length)%arr.length];
    const fill=(text,ev)=>text.replace(/\{animal\}/g,ev.animal||'animal').replace(/^(.)/,c=>c.toUpperCase());

    function authored(table,ev,persona,mood,seed,used){
      if(ev.topic==='shot'){table={shot:shotLines};mood=ev.quality}
      const t=table[ev.topic]||{},row=t[persona.id]||t[persona.id==='chatty'||persona.id==='dry'||persona.id==='focused'?persona.id:'chatty']||{};
      let options=[...(row[mood]||[]),...(row.any||[])];
      if(!options.length)options=[...(row.even||[])];
      const fresh=options.filter(o=>!used.includes(fill(o,ev)));
      return fresh.length?fill(pick(fresh,seed),ev):null;
    }
    function callbackLine(ev,persona,seed,used){
      const t=callbacks[ev.topic]||{},options=[...(t[persona.id]||[]),...(t.any||[])];
      const fresh=options.filter(o=>!used.includes(fill(o,ev)));
      return fresh.length?fill(pick(fresh,seed),ev):null;
    }
    function replyLine(ev,persona,seed){
      const t=replies[ev.topic]||{},options=[...(t[persona.id]||[]),...(t.any||[])];
      return options.length?fill(pick(options,seed),ev):null;
    }

    // How likely this golfer is to notice and how likely to speak.
    function interest(g,ev){
      const p=personaOf(g),mood=moodOf(g);
      let v=p.notice;
      if(ev.at)v*=A.clamp(1.25-A.distance(g,ev.at)/14,.2,1.15);
      if(ev.topic==='gust'&&ev.putter===g.id)v+=.6;
      if(ev.topic==='ocean'&&ev.viewer===g.id)v+=.5;
      if(g.regular==='mortimer'&&ev.topic==='gust')v+=.4;
      if(g.regular==='dave')v-=.15;
      if(mood==='down'&&p.id==='focused')v-=.2;
      if(g.phase==='shot')v-=.6;
      return v+A.hash(g.id,ev.seed,883)*.35;
    }
    const salience={ocean:.8,wildlife:.55,gust:.6,geese:.75,shot:.45};

    // A reaction: who looks, who gestures, who talks, and who answers.
    function react(ev,group){
      const key=groupKey(group[0]),mem=memory(key),t=now();
      const leg=Math.max(...group.map(g=>g.legs||0));
      const seenBefore=mem.topics[ev.topic];
      const lastLeg=seenBefore?.leg;
      const repeat=lastLeg!=null&&leg-lastLeg<=1&&!(ev.topic==='gust'&&ev.putter!=null&&seenBefore.kind!=='putt');
      const callback=lastLeg!=null&&leg-lastLeg>=2;
      const ranked=group.filter(g=>g.phase!=='shot'&&g.phase!=='regroup'&&g.id!==ev.shooter).map(g=>({g,v:interest(g,ev)})).sort((a,b)=>b.v-a.v);
      if(!ranked.length)return null;
      const first=ranked[0].g,persona=personaOf(first),mood=moodOf(first);
      const out={topic:ev.topic,hole:s.holes[first.hole]?.id,at:t,actions:[]};
      // Everybody who notices turns to look. A few gesture.
      for(const {g,v} of ranked){
        if(v<.45)continue;
        const kind=ev.topic==='shot'?(ev.quality==='good'?'point':'glance'):ev.topic==='gust'?'cap':ev.topic==='ocean'&&g===first?'point':ev.topic==='wildlife'&&g===first?'watch':ev.topic==='geese'&&callback?'wary':'glance';
        g.react={kind,target:ev.at||null,until:t+(kind==='glance'?2:kind==='wary'?5:3)};
        out.actions.push({who:g.name||'Golfer '+g.id,id:g.id,kind});
        // A brief pause, at most once per hole, never while the group is holding up play.
        if((kind==='watch'||kind==='cap'&&ev.putter===g.id)&&g.phase==='ready'&&g.chatPauseHole!==g.hole&&!hooks.behind?.(g)){
          g.wait=(g.wait||0)+1;g.chatPauseHole=g.hole;out.actions.at(-1).pause=true;
        }
      }
      // Decide whether this is worth saying out loud.
      let speak=salience[ev.topic]*persona.talk*(repeat?0:1)*(callback?.8:1);
      if(ev.topic==='gust'&&ev.putter===first.id)speak+=.25;
      if(!seenBefore&&!mem.everSeen?.[ev.topic])speak+=.2;
      if(ev.topic==='geese'&&callback)speak+=.35;
      (mem.everSeen ||= {})[ev.topic]=true;
      if(t<(mem.quietUntil||0))speak*=.25;
      const roll=A.hash(first.id,ev.seed,887);
      mem.topics[ev.topic]={leg,at:t,kind:ev.putter!=null?'putt':'any',animal:ev.animal};
      if(roll>=speak){out.spoken=false;log(out,group);return out}
      const used=mem.said.slice(-12);
      let text=(callback&&callbackLine(ev,persona,first.id+ev.seed,used))||authored(lines,ev,persona,mood,first.id+ev.seed,used);
      if(!text){out.spoken=false;log(out,group);return out}
      say(first,text,t,ev,{persona,mood,callback,group,memory:mem});
      out.spoken=true;out.line={who:first.name||'Golfer '+first.id,persona:persona.id,mood,text,callback:!!callback};
      mem.quietUntil=t+6;
      // Sometimes a playing partner answers.
      const others=ranked.slice(1).filter(r=>r.v>=.45);
      if(others.length){
        const second=others[0].g,p2=personaOf(second);
        const chance=.45*p2.talk+(first.regular&&second.regular?.15:0);
        if(A.hash(second.id,ev.seed,889)<chance){
          const reply=replyLine(ev,p2,second.id+ev.seed);
          if(reply){say(second,reply,t+2,ev,{persona:p2,mood:moodOf(second),reply:text,replyTo:first,group,memory:mem});out.reply={who:second.name||'Golfer '+second.id,persona:p2.id,text:reply}}
        }
      }
      log(out,group);return out;
    }
    function log(out,group){
      book.log.push({...out,group:group.map(g=>g.id)});if(book.log.length>60)book.log.splice(0,book.log.length-60);
    }
    function say(g,text,at,ev,ctx){
      g.chatMoment={text,icon:ev.topic==='ocean'?'heart':ev.topic==='wildlife'?'heart':'flag',delay:at,until:at+8,topic:ev.topic};
      const mem=ctx.memory;mem.said.push(text);mem.recent.push({who:g.name||'Golfer',text});
      if(mem.said.length>24)mem.said.shift();if(mem.recent.length>6)mem.recent.shift();
      askModel(g,ev,ctx,text);
    }

    // Optional model line. The authored line is already in place.
    function askModel(g,ev,ctx,fallback){
      const real=Date.now(),gk=groupKey(g);
      if(!model.fetch)return;
      if(!model.enabled){bump(stats.skipped,'switched off');return}
      if(model.failures>=3){bump(stats.skipped,'too many failures');return}
      if(real<model.backoffUntil){bump(stats.skipped,'rate limited');return}
      if(model.calls>=model.budget){bump(stats.skipped,'session budget');return}
      if(real-model.last<3500){bump(stats.skipped,'global cooldown');return}
      if(real-(lastAsk.golfer.get(g.id)||0)<model.golferGap){bump(stats.skipped,'golfer cooldown');return}
      if(real-(lastAsk.group.get(gk)||0)<model.groupGap){bump(stats.skipped,'group cooldown');return}
      model.calls++;model.last=real;lastAsk.golfer.set(g.id,real);lastAsk.group.set(gk,real);stats.asked++;
      const moment=g.chatMoment,hole=s.holes[g.hole];
      const payload={
        topic:ev.topic,
        event:describe(ev,g),
        character:ctx.persona.label,
        name:g.name||'a club golfer',
        mood:moodText(g),
        place:(A.terrains?.[s.terrain]?.name||s.terrain)+(hole?', hole '+hole.id+' ('+hole.name+'), par '+hole.par:''),
        replyingTo:ctx.reply?{name:ctx.replyTo?.name||'a playing partner',line:ctx.reply}:null,
        recent:ctx.memory.recent.slice(-4).filter(r=>r.text!==fallback).map(r=>r.who+': '+r.text),
        example:fallback
      };
      pending.set(g.id,{until:performance.now()+model.timeoutMs,moment});
      let settled=false;
      const done=(line,reason)=>{
        if(settled)return;settled=true;
        const entry=pending.get(g.id);if(entry&&entry.moment===moment)pending.delete(g.id);
        if(!line){bump(stats.fallback,reason||'empty');return}
        if(!entry||g.chatMoment!==moment||now()>moment.until){bump(stats.fallback,'moment passed');return}
        const clean=filterLine(line,payload);
        if(!clean){bump(stats.fallback,'unusable text');return}
        const near=[...ctx.memory.said.slice(-12),...modelSaid].some(t=>similar(t,clean));
        if(near){bump(stats.fallback,'near duplicate');return}
        g.chatMoment.text=clean;g.chatMoment.source='model';g.chatMoment.until=Math.max(g.chatMoment.until,now()+6);
        ctx.memory.said.push(clean);modelSaid.push(clean);if(modelSaid.length>30)modelSaid.shift();
        stats.shown++;
      };
      const timer=setTimeout(()=>{model.failures++;done(null,'timeout')},model.timeoutMs);
      Promise.resolve().then(()=>model.fetch(payload,model.timeoutMs)).then(res=>{
        clearTimeout(timer);if(settled)return;
        const r=res&&typeof res==='object'?res:{line:res};
        stats.answered++;stats.latencyTotal+=Date.now()-real;
        if(r.status===429){model.backoffUntil=Date.now()+30000;done(null,'rate limited');return}
        if(r.error){model.failures++;done(null,'server error');return}
        model.failures=0;done(typeof r.line==='string'?r.line:null,'empty');
      },()=>{clearTimeout(timer);model.failures++;done(null,'network error')});
    }
    // Word-overlap check so the model can't echo a line the group just heard.
    function similar(a,b){
      const w=t=>new Set(String(t).toLowerCase().replace(/[^a-z' ]/g,' ').split(/\s+/).filter(x=>x.length>2));
      const A1=w(a),B1=w(b);if(!A1.size||!B1.size)return false;
      let n=0;for(const x of A1)if(B1.has(x))n++;
      return n/Math.min(A1.size,B1.size)>=.7;
    }
    const regularNames=window.FairRegulars?.roster?Object.fromEntries(Object.entries(window.FairRegulars.roster).map(([k,v])=>[k,v.name])):{};
    function filterLine(line,payload){
      let t=String(line).split('\n')[0].replace(/^[\s"“”'‘’*-]+|[\s"“”'‘’*]+$/g,'').replace(/\s+/g,' ').trim();
      if(t.length<4||t.length>110)return null;
      if(/[#@<>{}\[\]\\]|https?:|as an ai|i cannot|\bscore of\b/i.test(t))return null;
      const digits=t.match(/\d+/g)||[],source=JSON.stringify(payload);
      if(digits.some(d=>!source.includes(d)))return null;
      if(/\b(damn|hell|shit|fuck|crap|ass)\b/i.test(t))return null;
      // Stick to what the golfer can see: no made-up names, places or distances.
      const known=(source+' '+Object.values(regularNames).join(' ')).toLowerCase();
      const names=t.split(/\s+/).slice(1).map(w=>w.replace(/[^A-Za-z’']/g,'')).filter(w=>/^[A-Z][a-z]/.test(w)&&!['I','I’m','I’ll','I’d','I’ve',"I'm","I'll","I'd","I've",'Mr','Mrs'].includes(w));
      if(names.some(w=>!known.includes(w.toLowerCase())))return null;
      if(s.terrain==='links'&&/\b(trees?|oaks?|pines?|palms?|woods|forest)\b/i.test(t))return null;
      if(/\b(hundred|thousand|dozen|yards?|miles?|feet|meters?)\b/i.test(t)&&!/\b(hundred|thousand|dozen|yards?|miles?|feet|meters?)\b/i.test(source))return null;
      return t.replace(/—/g,', ');
    }
    function describe(ev,g){
      const hole=s.holes[g.hole],where=hole?'on hole '+hole.id+' ('+hole.name+')':'between holes';
      const land=A.terrains?.[s.terrain]?.name||s.terrain;
      if(ev.topic==='ocean')return ev.place==='shore'?'The group comes out near the shoreline '+where+' on the '+land+' course, with the ocean right there.':'From the top of a tall dune '+where+' on the '+land+' course, the group can suddenly see the ocean.';
      if(ev.topic==='wildlife')return 'A '+ev.animal+' runs across the '+(ev.surface||'rough')+' near the group '+where+'.';
      if(ev.topic==='gust')return ev.putter===g.id?'A strong gust hits just as this golfer is about to putt '+where+'.':ev.putter!=null?'A strong gust hits just as a playing partner is about to putt '+where+'.':'A strong gust of wind sweeps across the group '+where+'.';
      if(ev.topic==='shot'){const who=s.guests.find(o=>o.id===ev.shooter)?.name||'a playing partner';return ev.quality==='good'?'Playing partner '+who+' just hit a great approach that stopped close to the flag '+where+'.':ev.splash?'Playing partner '+who+' just hit their ball into the water '+where+'.':'Playing partner '+who+' just mishit a shot that came up well short '+where+'.'}
      if(ev.topic==='geese')return 'The geese that have taken over the green '+where+' are back, eyeing the group.';
      return 'Something happens '+where+'.';
    }

    // Moments the game can notice by itself.
    function sight(group){
      const key=groupKey(group[0]),mem=memory(key),t=now();
      if(t<(mem.nextSighting||0)||book.sightings.some(x=>x.group===key&&x.end>t))return;
      // Only animals that are out at this time of day can cross.
      const animals=(A.flora?.[s.terrain]?.wildlife||[]).filter(a=>!['duck','gull','hawk'].includes(a)&&A.activityAt(a,s.minutes)>.05);
      if(!animals.length)return;
      if(A.hash(group[0].id,t,893)>.012)return;
      const c=center(group);
      const angle=A.hash(group[0].id,t,895)*Math.PI*2,side=angle+Math.PI/2;
      const mid={x:c.x+Math.cos(angle)*3.2,y:c.y+Math.sin(angle)*3.2};
      const from={x:mid.x-Math.cos(side)*4,y:mid.y-Math.sin(side)*4},to={x:mid.x+Math.cos(side)*4,y:mid.y+Math.sin(side)*4};
      if(!A.valid(from.x,from.y)||!A.valid(to.x,to.y)||A.material(s,mid.x,mid.y)==='water')return;
      // Weight the pick by how active each animal is right now.
      const weights=animals.map(a=>A.activityAt(a,s.minutes)),total=weights.reduce((a,b)=>a+b,0);
      let roll=A.hash(group[0].id,t,897)*total,pickIndex=0;while(roll>weights[pickIndex]&&pickIndex<animals.length-1){roll-=weights[pickIndex];pickIndex++}
      if(A.hash(group[0].id,t,899)>weights[pickIndex])return;
      spawn(group,animals[pickIndex],from,to);
    }
    function spawn(group,animal,from,to,duration=4){
      const key=groupKey(group[0]),t=now(),mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2};
      const sighting={group:key,animal,from,to,start:t,end:t+duration};
      book.sightings.push(sighting);memory(key).nextSighting=t+45;
      return react({topic:'wildlife',animal:animal==='jackrabbit'?'jackrabbit':animal,at:mid,surface:A.material(s,mid.x,mid.y),seed:t+group[0].id},group);
    }
    function center(group){return {x:group.reduce((a,g)=>a+g.x,0)/group.length,y:group.reduce((a,g)=>a+g.y,0)/group.length}}
    // 'dune' from a dune or bluff top with the sea in range, 'shore' when the group walks out near the water.
    function oceanView(g){
      if(!['links','coast'].includes(s.terrain))return null;
      const high=s.terrain==='links'?A.duneHeight(g.x,g.y)>=8.5:A.elevation(s,g.x,g.y)>=6;
      for(let d=0;d<=30;d+=1)if(A.oceanAt(g.x+d,g.y))return high?'dune':d<=9?'shore':null;
      return null;
    }
    let lastGust=null;
    function tick(){
      if(model.off)return;
      const t=now();
      book.sightings=book.sightings.filter(x=>x.end>=t-1);
      const wind=A.windAt?.(s),gustNow=!!wind?.gust,gustStarted=gustNow&&lastGust===false;lastGust=gustNow;
      const seen=new Set();
      for(const g of s.guests){
        if(g.hole==null||!s.holes[g.hole]||g.phase==='regroup'||g.phase==='rangePractice'||g.phase==='rangeWalk'||g.phase==='puttPractice'||g.phase==='puttWalk'||g.phase==='rangeQueue')continue;
        const key=groupKey(g);if(seen.has(key))continue;seen.add(key);
        const group=groupOf(g);if(!group.length)continue;
        const mem=memory(key);
        // Ocean from a dune top.
        const viewer=group.find(m=>m.phase!=='shot'&&oceanView(m)),place=viewer&&oceanView(viewer);
        if(viewer&&mem.lastOceanLeg!==viewer.legs&&(place==='dune'||(mem.oceanCount||0)<2)){
          mem.lastOceanLeg=viewer.legs;mem.oceanCount=(mem.oceanCount||0)+1;
          react({topic:'ocean',place,viewer:viewer.id,at:{x:viewer.x+6,y:viewer.y},seed:t+viewer.id},group);
        }
        // A gust: the putter reacts first, everyone holds their caps.
        if(gustNow){
          const putter=group.find(m=>m.phase==='ready'&&A.material(s,m.ball?.x,m.ball?.y)==='green');
          const tag='h'+g.hole;
          if(mem.lastGust!==tag&&(gustStarted||putter)){mem.lastGust=tag;react({topic:'gust',putter:putter?.id,seed:t+(putter?.id||0)},group)}
        }
        // Geese on this green.
        const d=hooks.disasters?.(),hole=s.holes[g.hole];
        if(d&&d.id==='goose'&&d.hole===hole.id&&mem.lastGeese!==hole.id&&group.some(m=>A.distance(m,hole.pin)<5)){
          mem.lastGeese=hole.id;react({topic:'geese',at:{...hole.pin},seed:t+hole.id},group);
        }
        sight(group);
      }
      for(const key of Object.keys(book.groups)){
        if(!s.guests.some(g=>groupKey(g)===key)&&!book.sightings.some(x=>x.group===key))delete book.groups[key];
      }
    }
    // Hooks from the simulation.
    function shot(g,result,info){
      (g.chat ||= {}).shot={result:result||'',at:now()};
      if(!info||model.off)return;
      const good=info.toPin!=null&&info.toPin<1.3&&info.fromPin>5,bad=info.splash||info.clipped;
      if(!good&&!bad)return;
      const group=groupOf(g).filter(o=>o.id!==g.id);if(!group.length)return;
      const mem=memory(groupKey(g)),t=now();
      if(t<(mem.nextShotTalk||0))return;
      if(A.hash(g.id,t,901)>(good?.55:.35))return;
      mem.nextShotTalk=t+25;
      react({topic:'shot',quality:good?'good':'bad',splash:!!info.splash,shooter:g.id,at:{x:g.x,y:g.y},seed:t+g.id},groupOf(g));
    }
    function holeDone(g,hole){(g.chat ||= {}).hole={diff:g.swings-hole.par,strokes:g.swings,at:now()}}
    function live(g){
      const m=g.chatMoment,t=now();
      if(!m||m.until<t||m.delay>t)return null;
      const wait=pending.get(g.id);
      if(wait&&wait.moment===m&&performance.now()<wait.until)return null;
      return m;
    }
    function pose(g){const r=g.react;return r&&r.until>=now()?r:null}
    function sightingsAt(time){
      return book.sightings.filter(x=>time>=x.start&&time<=x.end).map(x=>{
        const p=A.clamp((time-x.start)/(x.end-x.start),0,1);
        const len=Math.hypot(x.to.x-x.from.x,x.to.y-x.from.y);
        return {animal:x.animal,x:x.from.x+(x.to.x-x.from.x)*p,y:x.from.y+(x.to.y-x.from.y)*p,vx:x.to.x-x.from.x,vy:x.to.y-x.from.y,moving:p<1,dist:p*len,phase:time*6,key:'s'+x.start+x.animal};
      });
    }
    function configure(options){Object.assign(model,options)}
    function report(){return {...stats,avgMs:stats.answered?Math.round(stats.latencyTotal/stats.answered):null,fallbackRate:stats.asked?Math.round((stats.asked-stats.shown)/stats.asked*100):null,enabled:model.enabled,calls:model.calls,budget:model.budget}}
    return {tick,shot,holeDone,live,pose,report,sightingsAt,configure,react,spawn,personaOf,moodOf,groupOf,describe,filterLine,get model(){return model},get book(){return book}};
  }
  window.FairChatter=Object.freeze({create,personas,regularStyle,lines});
})();
