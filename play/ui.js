(window.FairBuild||={})['ui.js']='sig200';
(() => {
  'use strict';
  const G=window.FairGame,A=window.FairWorld,S=G.s,$=s=>document.querySelector(s);
  const ico=n=>'<i class="ico" data-icon="'+n+'" aria-hidden="true"></i>';
  const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cash=G.money,fmtScore=n=>n===0?'Even':n>0?'+'+n:String(n);
  const clubhouse=window.FairClubhouse.create(G,safe,ico);
  const editor={tab:'terrain',tool:'fairway',armed:false,brush:1,pan:false,hole:false,draft:null,redo:-1,dogleg:false,bend:null,pin:null,kit:'shape',kitStep:'cats',sheet:'open'};
  const el=$('#course-canvas'),panel=$('#main-panel'),dlg=$('#dialog');
  let meterStart=null,renderKey='',objectiveKey='',activeDialog='',lastPointer=null,editGroup=null,noticeTimer=0,tipIndex=0,lastFrame=0,lastClock=0,lastSave=0,audioCtx=null,pinch=null;
  let reportHole=0,reportTopic=null,reportStamp="",eventStamp="";
  let ratingRevision=-1,courseScore,seenDiversion=G.roundDiversion,incidentStamp="";
  let guidedBuild=false;
  let impactStart=null,lockedPower=0;
  const contacts=new Map();
  const tips=[
    'Use the property map to scout a new hole. Mark a tee and pin on the plan, or click a meadow to work up close.',
    'Drag with the right mouse button to move across the property. On a touchscreen, slide two fingers together.',
    'Choose your power before you swing. Strike anywhere in the green zone for straight contact.',
    'Golfers eat at the clubhouse before they tee off, so nobody gets hungry until the back nine. One or two huts around the turn and later holes is plenty.',
    'Your first business can open at five holes. Click club funds to set its price. At nine, the tournament desk shows how many entries you need to break even.',
    'A higher green fee earns more per visit, but fewer golfers will line up.',
    'Use the grid to line up a path. Click and drag to lay several tiles at once.',
    'The scorecard keeps your best score on every hole. Willow bend is waiting.',
    'Made an especially expensive pond? The undo button refunds your last edit.'
  ];
  function setTip(msg){$('#tip').textContent=msg}
  function notify(msg){
    if(!msg)return;const n=$('#notice');n.textContent=msg;n.classList.add('visible');
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('visible'),3300);
  }
  window.FairSound=k=>sound(k);
  function sound(kind){
    if(!S.sound)return;
    // Before the first tap the browser holds every sound back and would then play them all at once.
    if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      audioCtx??=new AC();audioCtx.resume().catch(()=>{});
      const sets={snap:[1240,520],build:[370,490],award:[440,550,660,880],swing:[240,130],putt:[620,910],click:[390],dig:[98,74],error:[170,132]};
      const values=sets[kind]||sets.click,now=audioCtx.currentTime;
      for(const [i,f] of values.entries()){
        const o=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=now+i*.052;
        o.type=kind==='swing'?'triangle':'sine';o.frequency.setValueAtTime(f,t);
        gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+.12);
        o.connect(gain);gain.connect(audioCtx.destination);o.start(t);o.stop(t+.13);
      }
    }catch{}
  }
  // Recorded golf sounds (assets/sounds): one per club, four putts in turn, the ball dropping in the cup and a crowd's gasp when it stops in gimme range. They load
  // when a round starts. `wait` is how long until the ball is hit, so each clip's loudest moment lands on contact.
  const CLIPS={driver:.5,iron:.5,wedge:.45,putt1:.35,putt2:.35,putt3:.35,putt4:.35,holed:.7,close:.5,gimme1:.75,gimme2:.75,gimme3:.75,gimme4:.75},clips={};let putts=0,gimmes=Math.floor(Math.random()*4);
  // On a gimme the crowd moans, then a playing partner concedes it as the moan fades ("take it away", "that's good", "nice, pick it up", "that's good for me", in turn).
  const CONCEDE=1.55;
  const clipAsked=new Set();
  // The practice hole asks for its one club early; a round loads the rest.
  function loadGolfSounds(only){
    if(!S.sound||!only&&!S.round)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const want=(only||Object.keys(CLIPS)).filter(id=>!clipAsked.has(id));if(!want.length)return;want.forEach(id=>clipAsked.add(id));
    try{audioCtx??=new AC()}catch{return}
    for(const id of want)fetch('assets/sounds/'+id+'.mp3?v='+(window.FairBuild?.['ui.js']||'')).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((yes,no)=>audioCtx.decodeAudioData(b,yes,no))).then(buffer=>{
      const d=buffer.getChannelData(0);let peak=0;for(let i=1;i<d.length;i++)if(Math.abs(d[i])>Math.abs(d[peak]))peak=i;
      clips[id]={buffer,peak:/^(holed|close|gimme)/.test(id)?0:peak/buffer.sampleRate};
    }).catch(()=>{});
  }
  function golfSound(id,wait=0){
    const clip=clips[id];if(!S.sound||!clip)return !S.sound;
    try{
      audioCtx.resume().catch(()=>{});
      const source=audioCtx.createBufferSource(),gain=audioCtx.createGain(),early=wait-clip.peak;
      source.buffer=clip.buffer;gain.gain.value=CLIPS[id];source.connect(gain);gain.connect(audioCtx.destination);
      source.start(audioCtx.currentTime+Math.max(0,early),Math.max(0,-early));return true;
    }catch{return false}
  }
  // The round's own sounds, meter and timing, for the practice hole (practice.js).
  window.FairSwing={load:ids=>loadGolfSounds(ids),hit:(id,wait)=>golfSound(id,wait)||sound('swing'),meter:()=>meterStyle(),half:()=>G.diff().zone*.5,sweep:()=>1200*G.diff().speed};
  function nav(which){
    for(const id of ['course','club','score']){
      const btn=$('#nav-'+id),selected=id===which;btn.classList.toggle('active',selected);
      if(selected)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
    }
  }
  // Grounds-crew interface (body.crew): full-bleed map, grounds kit, shot strip.
  const crew=()=>document.body.classList.contains('crew');
  const narrow=()=>window.matchMedia('(max-width:700px)').matches;
  const KITS=[['shape','Shape land'],['plant','Plant'],['facility','Place facilities'],['route','Route a hole']];
  // Clear tile sits with the ground tools, though it still works one tile at a time, like scenery.
  function kitOf(id){const t=A.tools[id];return id==='erase'?'shape': t.tab==='terrain'?(t.prop?'plant':'shape'):'facility'}
  function kitArt(k){
    if(k==='shape')return 'fairway';if(k==='route')return 'green';if(k==='facility')return 'bench';
    return Object.keys(A.tools).find(id=>kitOf(id)==='plant'&&A.toolAllowed(S.terrain,id))||'oak';
  }
  function brushButtons(){return '<div class="brush-options" aria-label="Brush size">'+[1,2,3].map(n=>'<button data-brush="'+n+'" aria-label="'+n+' by '+n+' tile brush" aria-pressed="'+(editor.brush===n)+'" class="'+(editor.brush===n?'active':'')+'">'+n+'×'+n+'</button>').join('')+'</div>'}
  // Route a hole, as the same picture tiles as the other tabs.
  function routeTiles(plan=false){
    const next=G.nextLand(),built=S.holes.length;
    const tile=(act,art,name,small,o={})=>'<button class="kit-tile route-tile'+(o.cls?' '+o.cls:'')+'" data-act="'+act+'"'+(o.off?' disabled':'')+' aria-label="'+name+', '+small+'" title="'+o.hint+'"><canvas width="80" height="50" data-art="'+art+'" aria-hidden="true"></canvas><strong>'+name+'</strong><small>'+small+'</small></button>';
    return '<div class="kit-scroller"><div class="kit-tools">'+
      tile('new-hole','routeAdd','Add a hole',built>=G.MAX_HOLES?'All built':landFull()?'Needs land':cash(G.HOLE_COST),{cls:'add-hole',off:built>=G.MAX_HOLES,hint:'Place a tee and a flag. Your crew builds the hole.'})+
      tile('choose-reroute','routeBend','Reroute a\u00a0hole','$350',{hint:'Move the tee and flag of a hole you already have.'})+
      (next?tile('expand-land','landMore','Purchase more\u00a0land',cash(next.cost),{hint:'Buy the land next door. It gives you room for up to '+next.size+' holes.'}):tile('expand-land','landMore','Purchase more\u00a0land','All yours',{off:true,hint:'You own the whole property.'}))+
      (plan?tile('property','planSheet','Course view','Back',{hint:'Return to the course.'}):tile('property','planSheet','Property map',built+' of '+S.landSize+' holes',{hint:'See the whole property from above.'}))+'</div></div>';
  }
  // The property map's panel: the same tiles as Route a hole, so a hole can start right on the map.
  function planKit(){
    const yards=S.holes.reduce((n,h)=>n+h.yards,0).toLocaleString('en-US');
    return '<div class="kit plan-kit"><div class="pk-about"><b>Property map</b><span>'+S.holes.length+' of '+S.landSize+' holes · '+yards+' yd</span><label class="hole-jump"><span class="sr">Find a hole</span><select id="hole-jump"><option value="">Find a hole</option>'+S.holes.map((h,i)=>'<option value="'+i+'">'+String(h.id).padStart(2,'0')+' · '+safe(h.name)+'</option>').join('')+'</select></label></div>'+
      '<div class="kit-body">'+routeTiles(true)+'</div><p class="pk-tip">Add a hole, then pick its tee and green right here. Tap anywhere else to fly there.</p></div>';
  }
  function crewKit(){
    const counted=editor.kit==='shape'||editor.kit==='route'?new Set():new Set(window.FairCourseScore.attractions(G).items.filter(i=>i.counts).map(i=>i.kind));
    const kit=editor.kit||'shape',armed=editor.armed&&!editor.pan;
    const cats='<div class="kit-cats">'+KITS.map(([k,l])=>'<button data-kit="'+k+'" class="kit-cat'+(kit===k?' active':'')+(k==='route'?' route':'')+'" aria-pressed="'+(kit===k)+'"><canvas width="48" height="30" data-art="'+kitArt(k)+'" aria-hidden="true"></canvas><span>'+l+'</span><i aria-hidden="true">›</i></button>').join('')+'</div>';
    let body,ctx='';
    if(kit==='route'&&editor.pickReroute){
      // Pick which hole to reroute, with the property map open so the numbers match.
      body='<div class="kit-route kit-pick"><b>Which hole? <small>$350</small></b>'+S.holes.map((h,i)=>{const closed=G.disasters.book.active?.hole===h.id;return '<button class="secondary pick-hole" data-redo-pick="'+i+'" '+(closed?'disabled title="Repair this hole first"':'')+' aria-label="Reroute hole '+h.id+', '+safe(h.name)+'">'+h.id+'</button>'}).join('')+'<button class="secondary" data-act="cancel-pick">Cancel</button></div>';
    }else if(kit==='route'){
      body=routeTiles();
    }else{
      const tools=Object.keys(A.tools).filter(id=>kitOf(id)===kit&&A.toolAllowed(S.terrain,id)&&(id!=='mow'||G.away.worn().length));
      if(kit==='shape')tools.splice(tools.indexOf('rough')+1,0,tools.splice(tools.indexOf('erase'),1)[0]);
      body='<div class="kit-scroller"><button class="kit-arrow prev" data-kit-scroll="-1" aria-label="Show earlier items" tabindex="-1">‹</button><div class="kit-tools">'+tools.map(id=>{const t=A.tools[id],name=A.toolName(S.terrain,id),am=A.amenities[id],st=am?G.amenityStatus(id):null,on=editor.tool===id&&armed;
        return '<button class="kit-tile'+(on?' selected':'')+'" data-tool="'+id+'" aria-pressed="'+on+'" aria-label="'+safe(name)+', '+cash(t.cost)+(am?' per building':' per tile')+(t.rating?', adds '+t.rating+' to your course rating':'')+(am&&!st.owned&&!st.unlocked?', locked, '+safe(st.next):'')+'" title="'+safe(buildHint(id)+(am&&!st.owned&&!st.unlocked?' '+st.next+'.':''))+'"><canvas width="80" height="50" data-art="'+id+'" aria-hidden="true"></canvas>'+(t.rating?'<i class="kit-plus'+(counted.has(id)?' on':'')+'" aria-hidden="true">'+(counted.has(id)?'✓':'★+'+t.rating)+'</i>':'')+'<strong>'+safe(name)+'</strong><small>'+(am?.campaign&&st.unlocked?'Paid':t.prize?'Prize':cash(t.cost))+(am?' · '+(st.site?G.buildLeft(st.site).short.replace(' left',''):st.owned?'Built':!st.unlocked?'Locked':A.buildDays[id]?G.buildTime(id)+' days':'Unlocked'):A.buildDays[id]?G.buildTime(id)<1?' · '+G.buildTime(id)+' day':' · 1 day':'')+'</small>'+(am&&!st.owned&&!st.unlocked?'<i class="kit-prog" aria-hidden="true"><b style="width:'+Math.round(st.share*100)+'%"></b></i>':'')+'</button>'}).join('')+'</div><button class="kit-arrow next" data-kit-scroll="1" aria-label="Show more items" tabindex="-1">›</button></div>';
      if(kit==='shape'&&!(armed&&editor.tool==='erase'))ctx='<div class="kit-ctx"><span>Brush</span>'+brushButtons()+'<button class="kit-icon" data-act="undo" title="Undo last edit" aria-label="Undo last edit">'+ico('undo')+'</button></div>';
      else if(armed){
        const am=A.amenities[editor.tool],st=am?G.amenityStatus(editor.tool):null;
        ctx='<div class="kit-ctx"><small>'+safe(am?(st.site?'Under construction. '+G.buildLeft(st.site).long+'. ':st.owned?'Already built. ':st.unlocked?'Unlocked. ':'Locked. '+st.next+'. ')+'Needs '+am.width+' × '+am.height+' dry tiles.'+(am.campaign?(st.owned?'':st.unlocked?' It’s already paid for.':' The campaign runs from the Clubhouse.'):(st.owned?'':' Takes '+G.buildTime(editor.tool)+' days to build.')+' Upkeep '+cash(am.upkeep)+'/day.'+(st.owned?'':' Adds '+A.tools[editor.tool].rating+(A.tools[editor.tool].rating===1?' point':' points')+' to your course rating.')):editor.tool==='erase'?'Tap a tile to clear it. Things you bought come back at 30%.':buildHint(editor.tool))+'</small><button class="kit-icon" data-act="undo" title="Undo last edit" aria-label="Undo last edit">'+ico('undo')+'</button></div>';
      }
    }
    const tool=A.tools[editor.tool];
    const strip='<div class="kit-strip"><button class="kit-handle" data-act="kit-open" aria-label="Open the grounds kit">Grounds kit <i aria-hidden="true">▴</i></button>'+
      '<span class="kit-active">'+(armed?'<canvas width="40" height="25" data-art="'+editor.tool+'" aria-hidden="true"></canvas><b>'+safe(A.toolName(S.terrain,editor.tool))+'</b><small>'+cash(tool.cost)+'</small>':'<b>Move around</b>')+'</span>'+
      (armed&&kitOf(editor.tool)==='shape'&&editor.tool!=='erase'?brushButtons():'')+(armed?'<button class="kit-icon" data-act="undo" aria-label="Undo last edit">'+ico('undo')+'</button><button class="kit-done" data-act="move-mode">Done</button>':'')+'</div>';
    const head='<div class="kit-head"><b>Grounds kit</b>'+(editor.kitStep==='tools'?'<button class="kit-back" data-act="kit-back">‹ All tools</button>':'')+
      '<button class="kit-move'+(armed?'':' active')+'" data-act="move-mode" aria-pressed="'+!armed+'">'+ico('hand')+'<span>Move around</span></button><button class="kit-close" data-act="kit-close" aria-label="Close the grounds kit">▾</button></div>';
    const sheet='<div class="kit-sheet">'+head+cats+'<div class="kit-body">'+body+ctx+'</div></div>';
    if(editor.hole)return '<div class="kit route-mode" data-sheet="'+editor.sheet+'" data-step="'+editor.kitStep+'">'+sheet+routeKit()+'</div>';
    return '<div class="kit" data-sheet="'+editor.sheet+'" data-step="'+editor.kitStep+'">'+sheet+strip+'</div>';
  }
  // Route state for the panel and the map, straight from the game's own rules (G.checkHole).
  function routeCheck(){
    if(!editor.hole||!editor.draft||!editor.pin)return null;
    return G.checkHole(editor.draft,editor.pin,editor.redo,editor.bend);
  }
  function routeKit(){
    const tee=!!editor.draft,bendStep=tee&&editor.dogleg&&!editor.bend,pin=!!editor.pin,cur=!tee?'tee':bendStep?'bend':'green';
    const check=routeCheck(),valid=!!check?.ok;
    const step=(id,label,done)=>'<span class="rs-step'+(done?' done':cur===id?' cur':'')+'">'+(done?'<i aria-hidden="true">✓</i>':'')+label+'</span>';
    const yd=check?check.yards:0,par=yd<226?3:yd<440?4:5;
    const id=editor.redo<0?S.holes.length+1:S.holes[editor.redo].id,cost=editor.redo<0?G.HOLE_COST:350;
    let hint,warn=false,heads=false;
    const nine=id%9===0,two=A.homeBases().length>1,ring=(two?'a ring by the clubhouse or lodge':'the ring by the clubhouse')+(id<=18?' for +2 rating':'');
    if(editor.routeMsg){hint=editor.routeMsg;warn=true}
    else if(cur==='tee')hint=nine?'Choose a tee. If you can, finish in '+ring+'.':id===19?'Choose a tee near the clubhouse'+(two?' or lodge':'')+'. The second course starts from '+(two?'the closer one':'there')+' once 27 holes are open.':id%9===1&&id>1&&A.comesHome(S.holes[id-2])?'Choose a tee by the '+A.homeName(S.holes[id-2].pin)+', a short walk from hole '+(id-1)+'’s green.':'Choose a grassy tile for the tee.';
    else if(cur==='bend')hint='Tap where the fairway turns, at least 100 yd from the tee.';
    else if(!pin)hint=editor.bend?'Place the flag at least 60 yd past the bend'+(nine?', ideally in '+ring:'')+'.':'Place the flag at least '+G.MIN_HOLE_YD+' yd from the tee'+(nine?', ideally in '+ring:'')+'.';
    else if(valid){
      const {notes,home}=G.routeNotes(editor.draft,editor.pin,editor.redo,editor.bend);heads=notes.length>0;
      hint=yd+' yd · Par '+par+'. '+(home?'Comes home to the '+home.at+(home.points?', +'+home.points+' rating':'')+'. ':'')+(heads?notes.map(n=>n.text).join(' ')+' You can still build it.':'Tap to move the flag, or confirm the route.');
    }
    else{hint=yd+' yd · '+check.fix;warn=true}
    const showDogleg=editor.dogleg||valid||(!guidedBuild&&S.guideDone!==false);
    return '<div class="route-kit'+(valid?' valid':'')+'"><div class="rs-row"><button class="kit-handle rs-handle" data-act="kit-open" aria-label="Open the grounds kit">Grounds kit <i aria-hidden="true">▴</i></button><span class="rs-title">Hole '+id+' <small>'+cash(cost)+'</small></span><span class="rs-steps">'+step('tee','Tee',tee)+(editor.dogleg?step('bend','Bend',!!editor.bend):'')+step('green','Green',valid)+'</span>'+
      '<p class="rs-hint'+(warn?' warn':'')+(heads?' heads':valid?' ok':'')+'" role="status" aria-live="polite">'+safe(hint)+'</p>'+
      (showDogleg?'<button class="kit-icon rs-shape" data-act="'+(editor.dogleg?'hole-straight':'hole-dogleg')+'" aria-pressed="'+editor.dogleg+'">'+(editor.dogleg?'Dogleg on':'Dogleg')+'</button>':'')+
      '<button class="kit-icon" data-act="route-undo" aria-label="Undo the last step" '+(tee?'':'disabled')+'>'+ico('undo')+'</button><button class="kit-icon" data-act="cancel-hole">Cancel</button>'+
      '<button class="primary navy rs-confirm'+(valid?' ready':'')+'" data-act="route-confirm" '+(valid?'':'disabled aria-disabled="true"')+'>Confirm route</button></div></div>';
  }
  // Points the way the wind pushes the ball on screen, so it follows the camera's rotation.
  function windArrow(wind){
    return '<svg class="wind-arrow" viewBox="0 0 11 11" role="img" aria-label="toward the '+wind.direction+'" style="transform:rotate('+Math.round(view.screenAngle(wind.x,wind.y))+'deg)"><path d="M0 4h6V1h1v1h1v1h1v1h1v1h1v1h-1v1H9v1H8v1H7v1H6V7H0z"/></svg>';
  }
  // Keyboard help sits in the swing meter's row until the meter needs it. Touch screens don't show it.
  const KEYS='<p class="ss-keys" aria-hidden="true"><span><kbd>←</kbd><kbd>→</kbd> aim</span><span><kbd>↑</kbd><kbd>↓</kbd> power</span><span><kbd>1</kbd> to <kbd>4</kbd> club</span><span><kbd>P</kbd> at the pin</span><span><kbd>Space</kbd> swing</span></p>';
  // After the ball is holed, the next hole starts by itself in three seconds. Esc, or moving the map, stops the count.
  let onward=null;
  function nextLabel(){const r=S.round,text=r.hole===r.end?'Finish round':'Next hole';return text+(onward&&!onward.held&&onward.key===r.hole+':'+r.strokes?' <small class="ss-count">'+Math.max(1,Math.ceil(onward.left/1000))+'</small>':'')}
  function onwardTick(delta){
    const r=S.round;
    if(!r||r.status!=='holed'||view.flight||G.requests.active==='school'){onward=null;return}
    const key=r.hole+':'+r.strokes;if(onward?.key!==key)onward={key,left:3000,held:false,shown:0};
    if(onward.held||window.FairFeedPanel.snapping||view.overview||lastPointer||G.celebrationPending()||document.querySelector('dialog[open]'))return;
    onward.left-=delta*1000;
    if(onward.left<=0){onward=null;stepRound();return}
    const n=Math.ceil(onward.left/1000);if(n!==onward.shown){onward.shown=n;const b=panel.querySelector('[data-act=advance]');if(b)b.innerHTML=nextLabel()}
  }
  function holdOnward(){if(!onward||onward.held)return false;onward.held=true;const b=panel.querySelector('[data-act=advance]');if(b)b.innerHTML=nextLabel();return true}
  function crewShot(){
    const r=S.round,h=S.holes[r.hole],flight=view.flight,ball=flight?.from||r.ball;
    const dist=far(A.distance(ball,h.pin),G.lieAt(ball)==='green'),lie=A.lies[G.lieAt(ball)]||'Rough';
    const club=flight?.club||r.club,power=flight?.power??r.power,wind=A.windAt(S);
    const head='<div class="ss-hole"><b>Hole '+h.id+' · Par '+h.par+'</b><small>'+safe(lie)+' · '+dist+(wind?' · <span class="ss-wind" title="Blowing toward the '+wind.direction+'">'+(wind.gust?'Gusts ':'Wind ')+wind.mph+' mph'+windArrow(wind)+'</span>':'')+'</small></div>';
    if(G.requests.active==='school')return '<div class="shot-strip">'+head+'<p class="ss-note">School fundraiser today. Your round resumes tomorrow.</p></div>';
    if(r.status==='holed'&&!flight)return '<div class="shot-strip done">'+head+'<p class="ss-note"><b>'+safe(G.scoreName(r.strokes,h.par))+'</b> '+safe(r.message)+'</p><button class="primary navy ss-go" data-act="advance">'+nextLabel()+'</button><button class="plain-link ss-leave" data-act="leave-round">Leave round</button></div>';
    const busy=meterStart!==null||!!flight,disabled=busy?'disabled':'',hard=S.swingMode==='three',powerSweep=hard&&(!busy||impactStart===null);
    const offset=G.aimOffset(),direction=offset===0?'At pin':Math.abs(offset)+'° '+(offset<0?'L':'R');
    const prompt=flight?'Ball in play':!busy?'Start swing':powerSweep?'Lock power':'Strike ball';
    const meter='<div class="ss-meter'+(busy&&!flight?' on':'')+'"><div class="swing-meter '+(powerSweep?'power-sweep':hard?'tight-contact':'')+'"'+(hard?'':' style="'+meterStyle()+'"')+'>'+(powerSweep?'<i id="swing-target" style="left:'+power+'%"></i>':'')+'<span id="meter-dot" style="left:'+(hard&&!powerSweep?100:0)+'%"></span></div></div>';
    return '<div class="shot-strip">'+head+
      '<select id="club-select" class="ss-club" aria-label="Club" '+disabled+'>'+A.clubs.map(c=>'<option value="'+c.id+'" '+(club===c.id?'selected':'')+'>'+c.name+'</option>').join('')+'</select>'+
      '<div class="ss-aim"><button class="kit-icon" data-act="aim-left" '+disabled+' aria-label="Aim left (A)">←</button><span>'+direction+'</span><button class="kit-icon" data-act="aim-right" '+disabled+' aria-label="Aim right (D)">→</button></div>'+
      '<div class="ss-power"><input id="power" type="range" min="3" max="100" value="'+power+'" aria-label="Target power" '+disabled+'><span id="power-value">'+powerLabel()+'</span></div>'+meter+KEYS+
      '<button class="primary navy ss-go" data-act="swing" '+(flight?'disabled':'')+'>'+prompt+'</button>'+
      '<div class="ss-more"><select id="swing-mode" aria-label="Swing difficulty" '+disabled+'><option value="two" '+(!hard?'selected':'')+'>Two-click</option><option value="three" '+(hard?'selected':'')+'>Three-click</option></select><button class="plain-link" data-act="leave-round">Leave round</button></div></div>';
  }
  function header(title,icon){return '<div class="panel-title">'+ico(icon)+'<h2>'+title+'</h2><span class="grip" aria-hidden="true"></span></div>'}
  const landFull=()=>S.landSize<G.MAX_HOLES&&S.holes.length>=S.landSize;
  function addHoleButton(){
    return '<button class="add-hole" data-act="new-hole" '+(S.holes.length>=G.MAX_HOLES?'disabled':'')+'>'+ico('flag')+'<span>Add a hole</span><small>'+(landFull()?'Needs land':cash(G.HOLE_COST))+'</small></button>';
  }
  function landButton(){
    const next=G.nextLand();
    if(!next)return '<div class="land-open">'+ico('map')+'<span>Full property open</span><small>'+A.estates[36].width+' × '+A.estates[36].height+' tiles</small></div>';
    return '<button class="expand-land" data-act="expand-land">'+ico('map')+'<span>Purchase more land</span><small>'+cash(next.cost)+'</small></button>';
  }
  function propertyPanel(){
    const name=S.landSize>18?S.landSize+'-hole grounds':S.landSize===18?'Full 18-hole grounds':S.landSize===13?'13-hole grounds':'Front nine grounds';
    const yards=S.holes.reduce((total,h)=>total+h.yards,0).toLocaleString('en-US');
    return header('Property map','map')+'<div class="property-body"><div class="property-title"><h3>'+name+'</h3><span>'+S.holes.length+' holes open · '+yards+' yd</span></div><p>Select a spot on the plan to zoom in. Choose “Add a hole” to place its tee and green directly on the map.</p><div class="plan-legend"><span><i class="key-tee"></i>Tee</span><span><i class="key-pin">1</i>Green</span><span><i class="key-route"></i>Route</span><span><i class="key-boundary"></i>Previous boundary</span></div><label class="hole-jump">Find a hole<select id="hole-jump"><option value="">Choose a hole</option>'+S.holes.map((h,i)=>'<option value="'+i+'">'+String(h.id).padStart(2,'0')+' · '+safe(h.name)+'</option>').join('')+'</select></label><div class="property-actions">'+addHoleButton()+(S.landSize===36?'':landButton())+'</div></div>';
  }
  function designPanel(){
    if(crew())return view.overview&&!editor.hole&&!editor.pickReroute?planKit():crewKit();
    if(editor.hole){
      const first=!editor.draft,bendStep=!first&&editor.dogleg&&!editor.bend;
      const title=first?'Place the tee':bendStep?'Place the bend':'Place the flag';
      const copy=first?'Pick a grassy tile where golfers will start this hole.'+(editor.dogleg?' Then you\u2019ll pick where the fairway turns.':''):
        bendStep?'Pick the corner where the fairway turns, at least 100 yards out. Golfers will aim here off the tee.':
        editor.bend?'Pick a grassy tile around the corner, at least 60 yards past the bend. The crew will cut the fairway along both legs.':
        'Pick a grassy tile at least 95 yards away. The crew will cut a fairway and a putting green.';
      const steps='<li class="'+(first?'current':'')+'">Choose the tee box</li>'+(editor.dogleg?'<li class="'+(bendStep?'current':'')+'">Choose the bend</li>':'')+'<li class="'+(!first&&!bendStep?'current':'')+'">Choose the pin position</li>';
      const shape=editor.dogleg?'<button class="secondary full" data-act="hole-straight">Make it a straight hole</button>':'<button class="secondary full" data-act="hole-dogleg">Make it a dogleg</button>';
      return header(editor.redo<0?'Add a hole':'Reroute hole','flag')+'<div class="panel-copy"><div class="step-label">Hole '+String(editor.redo<0?S.holes.length+1:S.holes[editor.redo].id).padStart(2,'0')+' · '+cash(editor.redo<0?G.HOLE_COST:350)+'</div><h3>'+title+'</h3><p>'+copy+'</p><ol class="hole-instructions">'+steps+'</ol>'+(editor.redo<0?'':'<p>The new pin commits the $350 reroute. The hole keeps its number and name. Its best score resets.</p>')+shape+'<button class="secondary full" data-act="cancel-hole">Cancel construction</button></div>';
    }
    if(view.overview)return propertyPanel();
    const tools=Object.entries(A.tools).filter(([id,v])=>v.tab===editor.tab&&A.toolAllowed(S.terrain,id)).map(([id,v])=>[id,{...v,name:A.toolName(S.terrain,id),hint:buildHint(id)}]);
    const effect=editor.tool==='kiosk'?'snack service':A.tools[editor.tool]?.landmark?A.tools[editor.tool].name.toLowerCase()+' reactions':'scenery appeal';
    const sceneryHint=editor.tool==='erase'?'Select a tile to clear it.':editor.tool==='restroom'?'Hover on dry ground to see what a new restroom would cover.':'Blue shows existing '+effect+'. Gold shows the tiles this placement would add.';
    const amenity=A.amenities[editor.tool],status=amenity?G.amenityStatus(editor.tool):null;
    const reserved=G.projectFunds(editor.tool);
    const placementHint=amenity?(status.site?'Under construction. ':status.owned?'Already built. ':status.unlocked?'Unlocked. ':'Locked. '+status.requirement+'. ')+status.progress+'. Reserve '+amenity.width+' × '+amenity.height+' dry tiles. Upkeep '+cash(amenity.upkeep)+'/day.'+(reserved?' Members raised '+cash(reserved)+' toward it, already in club funds.':''):sceneryHint;
    const brushRow=editor.tab==='terrain'?'<div class="brush-row"><span>Brush size</span><div class="brush-options" aria-label="Brush size">'+[1,2,3].map(n=>'<button data-brush="'+n+'" aria-label="'+n+' by '+n+' tile brush" aria-pressed="'+(editor.brush===n)+'" class="'+(editor.brush===n?'active':'')+'">'+n+'×'+n+'</button>').join('')+'</div></div>':'<p class="scenery-hint">'+safe(placementHint)+'</p>';
    return header('Course designer','tools')+'<div class="palette-body"><button class="move-mode'+(editor.armed?'':' active')+'" data-act="move-mode" aria-pressed="'+!editor.armed+'"><span class="ico" data-icon="hand" aria-hidden="true"></span><span><strong>Move around</strong><small>'+(editor.armed?'Tap here to stop building':'Click and drag to look around. Pick a terrain or scenery item below to build.')+'</small></span></button><div class="tabs" aria-label="Tool categories">'+['terrain','scenery'].map(t=>'<button data-tab="'+t+'" class="'+(editor.tab===t?'active':'')+'" aria-pressed="'+(editor.tab===t)+'">'+(t==='terrain'?'Terrain':'Scenery')+'</button>').join('')+'</div><div class="tool-grid">'+tools.map(([id,t])=>'<button class="tile '+(editor.tool===id&&editor.armed&&!editor.pan?'selected':'')+'" data-tool="'+id+'" aria-label="'+t.name+', '+cash(t.cost)+(A.amenities[id]?' per building':' per tile')+'" aria-pressed="'+(editor.tool===id&&editor.armed&&!editor.pan)+'" title="'+safe(t.hint+(A.amenities[id]?' '+G.amenityStatus(id).progress:''))+'"><canvas width="80" height="50" data-art="'+id+'" aria-hidden="true"></canvas><strong>'+t.name+'</strong><small>'+cash(t.cost)+'</small>'+(A.amenities[id]?'<small>'+ (G.amenityStatus(id).owned?'Built':G.amenityStatus(id).unlocked?'Unlocked':'Locked')+'</small>':'')+'</button>').join('')+'</div>'+brushRow+'<div class="add-wrap"><button class="secondary full" data-act="choose-reroute">Reroute a hole</button>'+addHoleButton()+landButton()+'</div></div>';
  }
  // Distances read in feet on the green (and for putts) and in yards everywhere else.
  function far(tiles,green){const yd=tiles*A.YARDS;return green?Math.round(yd*3)+' ft':Math.round(yd)+' yd'}
  // Two-click meter: green is straight contact, sand-colored is a pull or push, the red ends are mishits.
  function meterStyle(){const D=G.diff(),z=D.zone*50,m=Math.min(1,D.mis)*50;return 'background:linear-gradient(90deg,#c7684f 0 '+(50-m)+'%,#e5cd97 '+(50-m)+'% '+(50-z)+'%,#7fa65f '+(50-z)+'% '+(50+z)+'%,#e5cd97 '+(50+z)+'% '+(50+m)+'%,#c7684f '+(50+m)+'%)'}
  function powerLabel(){
    const r=S.round;
    const pr=G.projected(),green=G.lieAt(r.ball)==='green'||r.club==='putter',roll=(pr.roll||0)*A.YARDS;const brk=r.club==='putter'?Math.round(Math.abs(pr.bend||0)*A.YARDS*3):0;return r.power+'% · '+far(A.distance(r.ball,pr),green)+(r.club!=='putter'&&roll>=3?' + '+far((pr.roll||0),false)+' roll':'')+(brk>=1?' · breaks '+brk+' ft '+(pr.bend>0?'right':'left'):'');
  }
  function roundPanel(){
    if(crew())return crewShot();
    const r=S.round,h=S.holes[r.hole],flight=view.flight,ball=flight?.from||r.ball;
    const dist=far(A.distance(ball,h.pin),G.lieAt(ball)==='green'),lie=A.lies[G.lieAt(ball)]||'Rough';
    const club=flight?.club||r.club,power=flight?.power??r.power;
    const wind=A.windAt(S),weather=wind?'<p class="round-note">'+(wind.gust?'Gusts':'Wind')+' · '+wind.mph+' mph toward the '+wind.direction+'</p>':'';
    if(G.requests.active==='school')return header('Round on hold','flag')+'<div class="panel-copy"><h3>School fundraiser</h3><p>Your ball and score are saved. Play resumes tomorrow.</p></div>';
    let controls='';
    if(flight){
      controls='<div class="round-dist"><b>Ball in play</b><span>'+flight.power+'% power</span></div><p>Follow the shot to its landing spot.</p>';
    }else if(r.status==='holed'){
      controls='<h3>'+safe(G.scoreName(r.strokes,h.par))+'</h3><p>'+safe(r.message)+'</p><button class="primary yellow round-button" style="margin-top:13px" data-act="advance">'+ico('flag')+(r.hole===r.end?'Finish round':'Next hole')+'</button>';
    }else{
      const busy=meterStart!==null||flight,disabled=busy?'disabled':'';
      const offset=G.aimOffset(),direction=offset===0?'At pin':Math.abs(offset)+'° '+(offset<0?'left':'right');
      const hard=S.swingMode==='three',powerSweep=hard&&(!busy||impactStart===null);
      const prompt=!busy?'Start swing':powerSweep?'Lock power':'Strike ball';
      const setup=r.strokes===0?(hard?'Aim on the map, start your swing, lock power, then strike at center.':'Aim on the map. Adjust power to the yardage you want, then start your swing.'):r.message;
      const note=!busy?setup:powerSweep?'Lock power when the marker reaches your target.':hard?'Strike as the marker crosses the center.':'Strike anywhere in the green zone. The marker comes around again.';
      controls='<div class="field-row"><label for="swing-mode">Swing difficulty</label><select id="swing-mode" '+disabled+'><option value="two" '+(!hard?'selected':'')+'>Two-click · relaxed</option><option value="three" '+(hard?'selected':'')+'>Three-click · challenging</option></select></div>'+
        '<div class="field-row"><label for="club-select">Club</label><select id="club-select" '+disabled+'>'+A.clubs.map(c=>'<option value="'+c.id+'" '+(club===c.id?'selected':'')+'>'+c.name+'</option>').join('')+'</select></div>'+
        '<div class="aim-controls"><button class="secondary" data-act="aim-left" '+disabled+' title="Aim left (A)">Aim left</button><strong>'+direction+'</strong><button class="secondary" data-act="aim-right" '+disabled+' title="Aim right (D)">Aim right</button></div>'+
        '<label class="field-row" for="power"><span>Target power</span><span id="power-value">'+powerLabel()+'</span></label><input id="power" type="range" min="3" max="100" value="'+power+'" '+disabled+'>'+
        '<div class="field-row"><b>'+(powerSweep?'Power':'Contact')+'</b><small>'+(powerSweep?'Lock at the mark':hard?lockedPower+'% locked':'Strike in the green zone')+'</small></div>'+
        '<div class="swing-meter '+(powerSweep?'power-sweep':hard?'tight-contact':'')+'"'+(hard?'':' style="'+meterStyle()+'"')+'>'+(powerSweep?'<i id="swing-target" style="left:'+power+'%"></i>':'')+'<span id="meter-dot" style="left:'+(hard&&!powerSweep?100:0)+'%"></span></div>'+
        '<button class="primary yellow round-button" data-act="swing" '+(flight?'disabled':'')+'>'+ico('teeoff')+prompt+'</button><p class="round-note">'+safe(note||'Follow the ball.')+'</p>';
    }
    return header('Play a round','flag')+'<div class="panel-copy"><div class="round-head"><span class="step-label">Hole '+String(h.id).padStart(2,'0')+' · Par '+h.par+'</span><span class="step-label">'+h.yards+' yd</span></div><h3>'+safe(h.name)+'</h3><div class="round-dist"><span>'+safe(lie)+'</span><span>'+dist+' to pin</span></div>'+weather+controls+'<button class="plain-link" data-act="leave-round">Leave round</button></div>';
  }
  function paintTools(target){
    target.querySelectorAll('canvas[data-art]').forEach(c=>{const ctx=c.getContext('2d');window.FairArt.icon(ctx,c.dataset.art,c.width,c.height)});
    window.FairIcons.paint(target);
  }
  // The facilities and plant rows scroll sideways on wider screens. Arrows and a fade show
  // when more items sit off either edge, and the row keeps its place when the kit redraws.
  function kitScrollSync(left){
    const row=panel.querySelector('.kit-tools'),wrap=row?.parentElement;
    if(!row||!wrap?.classList.contains('kit-scroller'))return;
    if(left)row.scrollLeft=left;
    const sel=row.querySelector('.kit-tile.selected');
    if(sel){const a=sel.offsetLeft-row.offsetLeft,pad=40;if(a<row.scrollLeft+pad)row.scrollLeft=a-pad;else if(a+sel.offsetWidth>row.scrollLeft+row.clientWidth-pad)row.scrollLeft=a+sel.offsetWidth-row.clientWidth+pad}
    const update=()=>{const more=row.scrollWidth-row.clientWidth>2;wrap.classList.toggle('can-prev',more&&row.scrollLeft>2);wrap.classList.toggle('can-next',more&&row.scrollLeft+row.clientWidth<row.scrollWidth-2)};
    if(!row.dataset.sync){row.dataset.sync='1';row.addEventListener('scroll',update,{passive:true});
    row.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>=Math.abs(e.deltaY)||row.scrollWidth<=row.clientWidth)return;e.preventDefault();row.scrollLeft+=e.deltaY},{passive:false});}
    update();requestAnimationFrame(update);
  }
  function panelRender(force=false){
    const r=S.round;
    let key=r?['round',r.hole,r.club,r.ball.x,r.ball.y,r.status,r.strokes,r.message,r.aim.x,r.aim.y,G.requests.active,S.swingMode,meterStart!==null,meterStart!==null&&impactStart!==null,!!view?.flight].join('|'):['build',S.terrain,editor.tab,editor.tool,editor.brush,editor.pan,editor.armed,editor.hole,!!editor.draft,editor.dogleg,!!editor.bend,S.holes.length,S.landSize,view.overview,S.totalVisits,S.charter.members,G.projectFunds(editor.tool),!!G.away?.worn().length,Object.values(S.props).filter(p=>p&&A.amenities[p.kind]).length].join('|');
    key+='|'+(crew()?[!!editor.pickReroute,editor.kit,editor.kitStep,editor.sheet,!!editor.pin,editor.pin?.x,editor.pin?.y,editor.bend?.x,editor.bend?.y,editor.draft?.x,editor.draft?.y,editor.routeMsg,editor.hole&&editor.pin?S.cash>=(editor.redo<0?G.HOLE_COST:350):0,editor.redo].join(','):'');
    if(!force&&key===renderKey)return;
    const sameTab=panel.dataset.palette===editor.tab;
    const scroll=sameTab?(panel.querySelector(".tool-grid")?.scrollTop||0):0;
    const kitRow=panel.querySelector('.kit-tools'),kitScroll=kitRow&&panel.dataset.kitRow===editor.kit?kitRow.scrollLeft:0;
    panel.dataset.palette=editor.tab;renderKey=key;
    panel.innerHTML=r?roundPanel():designPanel();paintTools(panel);
    const palette=panel.querySelector(".tool-grid");if(palette)palette.scrollTop=scroll;
    panel.dataset.kitRow=editor.kit||'';kitScrollSync(kitScroll);
  }
  function objective(){
    const e=$('#objective'),g=G.goal(),r=S.round;
    const key=r?['r',r.hole,r.strokes,r.scores.length].join():g?[g.text,g.value,g.plan&&g.note,g.left,G.club.unlocked()].join():'done';
    if(objectiveKey===key)return;objectiveKey=key;
    if(r){
      const score=r.scores.reduce((n,v)=>n+v.strokes-v.par,0);
      e.innerHTML='<div class="goal-top">'+ico('score')+'<span>Your score</span><span class="reward">'+fmtScore(score)+'</span></div><h3>'+r.strokes+' '+(r.strokes===1?'stroke':'strokes')+' on this hole</h3><div class="progress-row"><div class="progress-track"><span style="width:'+100*r.scores.length/(r.end-r.start+1)+'%"></span></div><small>'+r.scores.length+' / '+(r.end-r.start+1)+' played</small></div>';
    }else if(g){
      e.innerHTML='<div class="goal-top">'+ico('trophy')+'<button class="plain-link" data-objectives>Club objectives</button><span class="reward">'+(g.plan?'':'+'+cash(g.reward)+(g.each?' each':!G.club.unlocked()&&!g.now?' at 9 holes':''))+'</span></div><h3>'+g.text+'</h3><div class="progress-row"><div class="progress-track" role="progressbar" aria-label="Club objective progress" aria-valuenow="'+g.value+'" aria-valuemin="0" aria-valuemax="'+g.target+'"><span style="width:'+100*g.value/g.target+'%"></span></div><small>'+goalCount(g)+'</small></div>';
    }else e.innerHTML='<div class="goal-top">'+ico('trophy')+'<button class="plain-link" data-objectives>Club objectives</button></div><h3>Every objective complete</h3><div class="progress-row"><small>Your course is an 18-hole club.</small></div>';
    window.FairIcons.paint(e);
  }
  const goalCount=g=>g.plan?g.note:g.money?cash(g.value)+' / '+cash(g.target):g.value.toLocaleString('en-US')+' / '+g.target.toLocaleString('en-US');
  // The committee's weekly goal sits at the top of the objectives.
  function weekHtml(){
    const g=G.weekly?.current();if(!g)return '';
    return '<section class="wk-card'+(g.done?' done':'')+'"><div class="wk-top"><span>This week’s goal</span><span>'+(g.done?'Next one on day '+g.next:g.left+(g.left===1?' day left':' days left'))+'</span></div><h3>'+safe(g.text)+'</h3>'+
      '<div class="wk-row"><div class="progress-track" role="progressbar" aria-label="Weekly goal progress" aria-valuenow="'+g.value+'" aria-valuemin="0" aria-valuemax="'+g.target+'"><span style="width:'+100*g.value/g.target+'%"></span></div><small>'+goalCount(g)+'</small><b>'+(g.done?'Paid '+cash(g.reward):cash(g.reward))+'</b></div><p>'+(g.done?'Nice work. '+(g.count===1?'That’s your first weekly goal.':'That’s '+g.count+' weekly goals finished.'):safe(g.how))+'</p></section>';
  }
  let goalTab='next';
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-goal-tab]');if(!b)return;goalTab=b.dataset.goalTab;refreshObjectives();$('[data-goal-tab="'+goalTab+'"]')?.focus({preventScroll:true});sound('click')});
  function refreshObjectives(){
    const wk=$('#objective-week'),html=weekHtml();if(wk&&wk.dataset.html!==html){wk.innerHTML=html;wk.dataset.html=html}
    const box=$('#objective-rows');if(!box)return;const all=G.objectives(),open=all.filter(g=>!g.done),done=all.filter(g=>g.done),groups=window.FairObjectives.GROUPS;
    // Something from each group, nearest to done first, then the smallest award.
    const near=(a,b)=>b.value/b.target-a.value/a.target||(a.reward||0)-(b.reward||0),next=groups.map(([id])=>open.filter(g=>g.group===id).sort(near)[0]).filter(Boolean);
    const shelf=[['next','Try next',next],...groups.map(([id,name])=>[id,name,open.filter(g=>g.group===id||!g.group&&id==='run')]),['done','Done',done]],tab=shelf.find(x=>x[0]===goalTab)||shelf[0];
    const page='<div class="cf-filter ob-tabs" role="group" aria-label="Kind of objective">'+shelf.map(([id,name,l])=>'<button data-goal-tab="'+id+'" aria-pressed="'+(id===tab[0])+'">'+name+(id==='next'?'':' <small>'+l.length+'</small>')+'</button>').join('')+'</div>'+
      (tab[2].length?'<ul class="ob-list">'+tab[2].map(g=>'<li'+(g.done?' class="done"':'')+'><div><b>'+safe(g.text)+'</b>'+(g.how&&!g.done?'<p>'+safe(g.how)+'</p>':'')+(g.done?'':'<div class="progress-row"><div class="progress-track" role="progressbar" aria-label="Progress" aria-valuenow="'+g.value+'" aria-valuemin="0" aria-valuemax="'+g.target+'"><span style="width:'+100*g.value/g.target+'%"></span></div><small>'+goalCount(g)+'</small></div>')+'</div><span class="ob-pay">'+(g.reward?cash(g.reward):'')+'<small>'+(g.done?'Done':g.now||G.club.unlocked()||!g.reward?'':'at 9 holes')+'</small></span></li>').join('')+'</ul>':'<p>'+(tab[0]==='done'?'Nothing finished yet. It won’t take long.':'All done here.')+'</p>')+'<p class="ob-sum">'+done.length+' of '+all.length+' finished</p>';
    if(box.dataset.rows!==page){const x=box.querySelector('.ob-tabs')?.scrollLeft||0;box.innerHTML=page;box.dataset.rows=page;const t=box.querySelector('.ob-tabs');t.scrollLeft=x}
  }
  $('#objective').addEventListener('click',e=>{
    if(!e.target.closest('[data-objectives]'))return;
    modal('objectives','Club objectives','trophy',''+(S.rescue?'<div class="nx-link"><span><b>The rescue plan</b>'+(G.clubs.left()?G.clubs.left()+' of 4 jobs to go':'All four jobs done')+'</span><button class="primary yellow" data-next="plan">Open the plan</button></div>':'')+(S.next&&!G.clubs.finished()?'<div class="nx-link"><span><b>The road to the casino</b>'+G.clubs.road().filter(x=>!x.done).length+' steps to go</span><button class="secondary" data-next="road-open">See the steps</button></div>':'')+'<div id="objective-week"></div><p>Finish these in any order. '+(G.club.unlocked()?'Each award goes straight into club funds.':'Small awards pay right away. The committee holds the bigger ones until you open nine holes.')+'</p><div id="objective-rows"></div>');
    dlg.dataset.page='objectives';refreshObjectives();
  });
  let previewId=0,previewTimer=0,inboxVersion=-1;
  function hideMessage(){clearTimeout(previewTimer);$('#message-preview').hidden=true}
  function openMessages(){
    const items=G.inbox.messages;
    const rows=items.map(m=>{
      const label=m.action==='notices'?'Open noticeboard':m.action==='operations'?'View club operations':m.action==='marketing'?'Open marketing':m.action==='disaster'?'Open disaster report':m.action==='casino'?'Open the casino plan':m.action==='starvisit'?'See the visit':'Read hole feedback';
      return '<article class="club-text"><small>Day '+m.day+' · '+safe(m.time)+(m.read?'':' · New')+'</small><h3>'+safe(m.sender)+'</h3><p>'+safe(m.text)+'</p><button class="secondary" data-message-action="'+safe(m.action)+'">'+label+'</button>'+
        (m.action==='disaster'&&G.disasters.book.active?.day===m.day?' <button class="secondary" data-dialog="show-incident">Show damage on course</button>':'')+'</article>';
    }).join('');
    modal('messages','Club messages','club',rows||'<p>Your staff will text you here when golfers report a recurring problem, funds run low, or a new opportunity arrives.</p>');
    items.forEach(m=>m.read=true);inboxVersion=G.inbox.sequence;
    hideMessage();G.save();updateBadge();
  }
  function updateBadge(){
    feedBadge();
    const count=G.inbox.messages.filter(m=>!m.read).length;
    $('#unread').hidden=!count;$('#unread').textContent=count;
    $('#messages').setAttribute('aria-label','Club messages, '+count+' unread');
  }
  function updateMessages(){
    updateBadge();
    if(activeDialog==='messages'&&inboxVersion!==G.inbox.sequence){openMessages();return}
    const m=G.inbox.messages.find(m=>!m.read&&m.popup!==false&&m.id>(G.inbox.previewedId||0)&&m.day===S.day&&Number.isFinite(m.minute)&&S.minutes-m.minute<=120);
    if(!m||m.id===previewId||dlg.open)return;
    if(m.action!=='disaster'&&Date.now()-(G.inbox.lastPreviewAt||0)<90000)return;
    G.inbox.previewedId=m.id;G.inbox.lastPreviewAt=Date.now();G.save();
    previewId=m.id;hideMessage();
    $('#message-from').textContent=m.sender;$('#message-text').textContent=m.text;
    $('#message-preview').hidden=false;previewTimer=setTimeout(hideMessage,8000);
  }
  $('#messages').onclick=openMessages;$('#read-message').onclick=openMessages;$('#dismiss-message').onclick=hideMessage;
  function currentCourseScore(){
    const revision=G.changed+':'+S.day+':'+S.holes.length;
    if(ratingRevision!==revision){
      courseScore=window.FairCourseScore.calculate(G);
      ratingRevision=revision;
      try{if(!courseScore.locked)window.FairTrack?.rating(courseScore.total)}catch{}
      try{if(!courseScore.locked)G.ratingReached(courseScore.total)}catch{}
    }
    return courseScore;
  }
  function update(){
    if(typeof guideSync==='function')queueMicrotask(guideSync);
    {const ad=document.getElementById('disaster-alert');if(G.disasterAlertPending()&&ad&&!ad.open)queueMicrotask(()=>openDisasterAlert())}
    updateMessages();
    const req=G.requests,incident=G.disasters.book.active;
    const incidentButton=$('#course-incident');
    incidentButton.hidden=!incident;
    if(incident)incidentButton.textContent=(incident.repair?'Repairs in progress':'Course damage')+' · Hole '+incident.hole;
    if(seenDiversion!==G.roundDiversion){
      seenDiversion=G.roundDiversion;meterStart=null;impactStart=null;view.flight=null;view.approach=null;
      if(S.round)centerHole();
      notify('The damaged hole closed. Your completed scores were kept.');
    }
    if(req.active==='school')meterStart=null;
    $('#noticeboard').textContent=req.offer?'New request · '+G.offers[req.offer].name:req.booking?(req.booking.postponed?'Postponed · ':'Booked · ')+G.offers[req.booking.id].name:req.active?'Today · '+G.offers[req.active].name:'Club noticeboard';
    $('#open-label').textContent=S.night?'Opens at 8 AM':req.active==='school'?'School outing · private':req.active==='wildlife'&&S.minutes<720?'Opens at noon':incident?.closures.length?'Hole '+incident.hole+' closed':'Course open';
    if(activeDialog==='notices'&&Number(dlg.dataset.noticeDay)!==S.day)notices();
    window.FairBoard.set($('#cash'),cash(S.cash));window.FairBoard.set($('#guests'),S.night?0:S.guests.length);
    const score=currentCourseScore();
    if(score.locked){const r=$('#course-rating');delete r.dataset.tiles;r.classList.remove('tiles');r.textContent=score.estimate!=null?'Est. '+score.estimate:'At 9 holes';window.FairLessons.estimate(score)}else window.FairBoard.set($('#course-rating'),score.total);
    $('#manage-funds').setAttribute('aria-label','Manage club funds, '+cash(S.cash));
    const event=G.club.book.active||G.club.book.history[0],badge=$('#event-board');
    badge.hidden=!event||(!G.club.book.active&&event.endDay!==S.day);
    if(!badge.hidden)badge.querySelector('span').textContent=(event.endDay?'Results · ':'Leaderboard · ')+G.club.formats[event.kind].name;
    $('#read-course-score').setAttribute('aria-label',score.estimate!=null?'Gus’s estimate of the course rating, '+score.estimate+' out of 100. Open details':score.locked?'Course rating opens at nine holes. Open details':(score.provisional?'Provisional course rating, ':'Course rating, ')+score.total+' out of 100. Open breakdown');
    $('#hole-total').textContent=S.holes.length+' holes';$('#par-total').textContent='Par '+S.holes.reduce((v,h)=>v+h.par,0);
    {const i=$('.clock [data-icon]'),n=S.night?'moon':'sun';if(i&&i.dataset.icon!==n){i.dataset.icon=n;window.FairIcons.paint(i.parentNode)}}
    $('#day').textContent='Day '+S.day;window.FairBoard.set($('#clock-time'),G.formatTime(),{flip:false});
    $('#pause .ico').dataset.icon=S.paused?'play':'pause';$('#pause').classList.toggle('active',S.paused);$('#pause').setAttribute('aria-label',S.paused?'Resume simulation':'Pause simulation');$('#pause').title=S.paused?'Resume simulation':'Pause simulation';
    for(const b of document.querySelectorAll('[data-speed]')){const sel=!S.paused&&Number(b.dataset.speed)===S.speed;b.classList.toggle('active',sel);b.setAttribute('aria-pressed',sel)}
    $('#undo').disabled=!!S.round||!S.undo.length||editor.hole;
    $('#grid').classList.toggle('active',S.grid);$('#grid').setAttribute('aria-pressed',S.grid);
    $('#pan').disabled=view.overview;$('#grid').disabled=view.overview;
    $('#pan').classList.toggle('active',editor.pan);$('#pan').setAttribute('aria-pressed',editor.pan);
    el.classList.toggle('panning',editor.pan||(!editor.armed&&!editor.hole&&!S.round&&!view.overview));
    el.classList.toggle('planning',view.overview&&!editor.hole);
    el.setAttribute('aria-label',view.overview?'Property routing map. Use the arrow keys to choose land and Enter to zoom in or place a tee or flag.':'Interactive isometric course. Use the arrow keys to choose a tile and Enter to build or aim.');
    $('#camera-bar').hidden=view.overview;$('#plan-size').hidden=!view.overview;
    $('#plan-size').textContent=A.bounds.width+' × '+A.bounds.height+' tiles';
    const switcher=$('#property-map');
    switcher.querySelector('span').textContent=view.overview?'Course view':'Property map';
    switcher.setAttribute('aria-pressed',view.overview);switcher.title=view.overview?'Return to the course (M)':'Open the property map (M)';
    switcher.disabled=!!view.flight||meterStart!==null;
    $('#camera-angle').textContent=view.angle+'°';
    $('#zoom-label').textContent=Math.round(view.zoom*100)+'%';$('#zoom-in').disabled=view.zoom>=2.5;$('#zoom-out').disabled=view.zoom<=view.minimumZoom()+.001;
    $('#view-label').textContent=view.overview?'Routing plan':S.round?'On the course':editor.hole?'Hole designer':S.paused?'Course paused':'Course view';
    $('#view-label').previousElementSibling.style.backgroundColor=S.paused?'#e8c37c':'';
    const tool=A.tools[editor.tool];
    const coverage=tool?.tab==='scenery'&&editor.tool!=='erase'?(editor.tool==='kiosk'?'Snack reach '+A.sceneryRange.snack:editor.tool==='restroom'?'Restroom reach '+A.sceneryRange.restroom:tool.landmark?'Reaction range '+A.sceneryRange.landmark:'Scenery range '+A.sceneryRange.view)+' tiles':'';
    const note=view.overview&&!editor.hole?'Select land to zoom in':S.round?(editor.pan?'Pan map':'Aim your shot'):editor.pan?'Pan map':!editor.armed&&!editor.hole?'Move around':editor.hole?(!editor.draft?'Place tee':editor.dogleg&&!editor.bend?'Place bend':'Place flag'):A.toolName(S.terrain,editor.tool)+' · '+cash(A.tools[editor.tool].cost)+(A.amenities[editor.tool]?'/building':'/tile')+(coverage?' · '+coverage:'');
    $('#tool-chip span').textContent=note;$('#tool-chip .ico').dataset.icon=view.overview&&!editor.hole?'map':editor.pan||!editor.armed&&!editor.hole&&!S.round?'hand':editor.hole||S.round?'flag':'cursor';
    $('#start-round span').textContent=S.round?'Round in play':'Play a round';$('#start-round').disabled=!!S.round||req.active==='school';
    $('#sound .ico').dataset.icon=S.sound?'on':'off';$('#sound').setAttribute('aria-label',S.sound?'Mute sound':'Turn sound on');$('#sound').title=S.sound?'Mute sound':'Turn sound on';$('#sound').setAttribute('aria-pressed',S.sound);
    const saveMessage=G.saveOk?'Autosaved':'Save unavailable';$('#save-state span').textContent=saveMessage;
    $('#save-state').title=G.saveOk?'Course saved in this browser':'This browser could not save your progress';
    if(dlg.open&&dlg.dataset.page){
      if(dlg.dataset.page==='course-rating')refreshCourseScore();
      if(dlg.dataset.page==='disaster')refreshDisaster();
      if(dlg.dataset.page==='feedback')refreshFeedback();
      if(dlg.dataset.page==='objectives')refreshObjectives();
      if(dlg.dataset.page==='marketing')refreshMarketing();
      if(dlg.dataset.page==='operations')clubhouse.updateOperations(dlg);
      if(dlg.dataset.page==='facilities')refreshFacilities();
      if(dlg.dataset.page==='events')refreshEvents();
      if(dlg.dataset.page==='casino')refreshCasino();
      if(dlg.dataset.page==='feed'&&$('#feed-content'))window.FairFeedPanel.refresh($('#feed-content'));
    }
    panelRender();objective();window.FairIcons.paint();loadGolfSounds();
  }
  const view=new window.CourseView(el,{editor:()=>editor,planInsets:()=>{
    if(!crew())return null;
    const r=s=>document.querySelector(s)?.getBoundingClientRect(),top=Math.max(r('.crew-plate')?.bottom||0,r('.crew-top')?.bottom||0,document.body.classList.contains('m-layout')?r('.map-top')?.bottom||0:0),dock=r('.crew-dock');
    // Only what the panel really covers: it's hidden before a round on a signature course, and on phones the map already ends above it in a round.
    return {top:top+12,bottom:dock?.height?Math.max(28,el.getBoundingClientRect().bottom-dock.top)+12:40,left:16,right:document.body.classList.contains('m-layout')?16:66};
  },meterStart:()=>meterStart,swinging:(shot,wait)=>golfSound(shot.club==='putter'?'putt'+(1+putts++%4):shot.club,wait)||sound(shot.club==='putter'?'putt':'swing'),landed:shot=>{
    if(shot.holed&&golfSound(shot.gimme?'close':'holed')){if(shot.gimme)golfSound('gimme'+(1+gimmes++%4),CONCEDE);if(shot.prize)sound('award')}
    else if(shot.holed||shot.prize)sound('award');else if(shot.penalty)sound('error');notify(shot.prize?'You won the '+shot.prize.prizeName.toLowerCase()+'! '+shot.message:shot.message);update();
  }});
  window.FairEggs?.init({G,view,notify:t=>notify(t)});
  function centerHole(){
    if(!S.round)return;
    view.frameHole(S.round.ball,S.holes[S.round.hole].pin);
  }
  function propertyMap(){
    if(view.flight||meterStart!==null)return;
    editor.pan=false;view.setOverview(!view.overview);update();
  }
  function expandLand(){
    const next=G.nextLand();
    if(!next)return;
    if(!G.expandLand()){notify('This land costs '+cash(next.cost)+'.');return}
    closeDialog();
    editor.pan=false;view.landBought=performance.now();view.setOverview(true);sound('award');
    setTip('The '+next.width+' × '+next.height+' property is open, with room for '+next.size+' holes. The new land is the yellow part past the dashed line. Choose a spot to zoom in, or use “Add a hole” to route straight from this plan.');
    notify(next.label+' open. Purchase price: '+cash(next.cost)+'.');update();
    if(landForHole){landForHole=false;newHole()}
  }
  // From Add a hole on a full property, the offer says why it's showing, and buying goes straight to placing the hole.
  let landForHole=false;
  function landOffer(forHole=false){
    landForHole=forHole;
    const next=G.nextLand();if(!next)return;
    const reserved=G.projectFunds('land'),short=next.cost-S.cash;
    modal('land',forHole?'Your land is full':next.name,'map',(forHole?'<p>All '+S.holes.length+' holes your land can hold are built, so there’s no room for hole '+(S.holes.length+1)+' yet. Buy the next parcel and you can place it right away.</p>':'')+'<h3>'+next.width+' × '+next.height+' grounds · '+next.size+'-hole capacity</h3><p>Purchase price <b>'+cash(next.cost)+'</b>. Club funds <b>'+cash(S.cash)+'</b>.</p>'+(reserved?'<p>Members raised <b>'+cash(reserved)+'</b> toward land. It\'s already in club funds.</p>':'')+'<p>'+(short>0?'Save another '+cash(short)+' to buy this parcel.':'After purchase, the club will have '+cash(-short)+' left. Hole construction is billed separately.')+'</p><div class="actions"><button class="secondary" data-dialog="close">Back to course</button><button class="primary yellow" data-dialog="purchase-land" '+(short>0?'disabled':'')+'>Buy for '+cash(next.cost)+'</button></div>');
  }
  function notices(){
    const req=G.requests,f=G.offers[req.offer],scheduled=req.booking;
    let body='';
    if(f){
      const ticket=' data-request="'+req.offer+'" data-issued="'+req.issued+'"';
      body='<div class="step-label">'+f.from+' · Reply on day '+req.issued+'</div><h3>'+f.name+'</h3><p>'+f.terms+'</p><div class="actions"><button class="primary yellow" data-answer="yes"'+ticket+'>'+f.label+'</button><button class="secondary" data-answer="no"'+ticket+'>Decline</button></div>';
    }else if(scheduled||req.active){
      const id=scheduled?.id||req.active;
      body='<div class="step-label">'+(scheduled?.postponed?'Postponed until every hole is open':scheduled?.at&&scheduled.day===S.day?'Tees off today at '+G.formatTime(scheduled.at):scheduled?'Booked for day '+scheduled.day:'In effect today')+'</div><h3>'+G.offers[id].name+'</h3><p>'+G.offers[id].terms.replace(/tomorrow/g,scheduled?.postponed?'the morning it reopens':scheduled&&scheduled.day!==S.day?'on day '+scheduled.day:'today').replace(/now /g,'')+'</p>';
    }else if(!G.club.unlocked())body='<h3>Community requests open at nine holes</h3><p>'+S.holes.length+' of 9 holes open. Your first invitation will arrive by club text.</p>';
    else body='<h3>No requests today</h3><p>Local groups bring new proposals every few days.</p>';
    if(req.raised)body+='<p>Raised for the school: <b>'+cash(req.raised)+'</b></p>';
    if(req.history.length)body+='<h3>Recent decisions</h3>'+req.history.map(r=>'<p>Day '+r.day+' · '+safe(r.message)+'</p>').join('');
    // Club curiosities: easter eggs found by tapping scenery, with blanks for the rest.
    const cur=window.FairEggs?.curiosities();
    if(cur)body+='<h3>Club curiosities · '+cur.found+' of '+cur.total+' found</h3><p class="egg-hint">'+(cur.found?'Keep tapping around the grounds in Move around mode.':'Some of the scenery here has a mind of its own. Try tapping it in Move around mode.')+'</p><ul class="egg-list">'+cur.list.map(i=>'<li class="'+(i.found?'found':'')+'">'+(i.found?'★ ':'')+safe(i.name)+'</li>').join('')+'</ul>'+(cur.lostBalls?'<p>Lost balls found in trees: <b>'+cur.lostBalls+'</b></p>':'');
    modal('notices','Club noticeboard','club',body);dlg.dataset.noticeDay=S.day;
  }
  $('#noticeboard').addEventListener('click',notices);
  if(!window.FairSignature?.active)window.FairClubs.setup({G,open:modal,sound,update,notify,tip:t=>setTip(t),sample:()=>callSample||(msPreview&&msDlg.open&&!!msData),
    // The choice screens live in the celebration window. Closing it settles the celebration that opened it.
    done(){if(msDlg.open)closeMilestone('close')},
    call(){
      const was=msDlg.open;stopConfetti?.();stopConfetti=null;closeDialog();callSample=was&&msPreview;if(!was){msData=null;msPreview=true}
      msDlg.innerHTML=window.FairClubs.callHtml(G,callSample);window.FairClubs.paint(G,msDlg);if(!msDlg.open)msDlg.showModal();
      msDlg.scrollTop=0;msDlg.querySelector('[data-next="take"]').focus({preventScroll:true});msDlg.scrollTop=0;sound('click');
    },
    error(t){notify(t)},repairs(){awayHoles()},mow(){mowTool()},
    step(id){closeDialog();if(id==='land')landOffer();else if(id==='hole')newHole();else if(id==='rating')courseScoreDialog();else casinoDialog();update()}});
  window.FairSuggest.setup({G,open:modal});window.FairSignature?.setup({G,open:modal,sound,tee(from,to){closeDialog();sigSeen=true;startRound(from);if(S.round){S.round.end=to;G.save();update()}sigNote()}});$('#tell-gus').addEventListener('click',()=>window.FairSuggest.box());
  // What the new hole did for the green fee, on clubs whose fee grows with the course.
  function feeLine(f){return !f||f.to===f.from?'':f.moved?' Your green fee goes up to '+cash(f.to)+'.':' Golfers would now pay about '+cash(f.to)+'. Your green fee is '+cash(f.fee)+'.'}
  const MORE=()=>S.feeGrows?'Next up: keep building toward nine holes. Golfers pay a little more with each one.':'Next up: keep building toward nine holes.';
  const goingRate=()=>G.growing()?'<p class="fair-fee">Golfers expect to pay about '+cash(G.fairFee())+' for '+S.holes.length+' holes. Each new hole up to nine raises that.</p>':'';
  // One hole, one charge: the classic flow commits on the flag tap, the grounds-crew flow on Confirm route.
  function commitHole(pt){
    const guided=guideActive()&&S.holes.length===3;
    if(view.site)endSite();
    const redo=editor.redo>=0?S.holes[editor.redo]:null,prior=window.FairSite?.before(G);
    const result=G.makeHole(editor.draft,pt,editor.redo,editor.bend);
    if(result.error){sound('error');if(crew()&&editor.hole){editor.routeMsg=result.error;update()}else notify(result.error);return false}
    const finishedLesson=guidedBuild;resetBuild();view.hover=null;sound('award');const msg='Hole '+result.h.id+' is open! '+result.h.yards+' yd, par '+result.h.par+(result.h.dogleg?', dogleg '+result.h.dogleg:'')+'.'+feeLine(result.fee)+(A.comesHome(result.h)?' It finishes at the '+A.homeName(result.h.pin)+(result.h.id<=18?', worth 2 rating points':'')+'.':'')+(result.award?' Club award +'+cash(result.award)+'.':'');
      if(guided){S.guideDone=true;G.save();guideSync()}
      // The hole is already built and paid for; the crew plays over it, then the news comes out.
      buildSite(result.h,redo,prior,()=>{
      // The first hole's news is on its own card (openOpening), so it isn't announced twice.
      if(G.celebrationNow()?.id==='hole4'){openingTip=(result.award?'Club award +'+cash(result.award)+'. ':'')+MORE();setTip('Hole '+result.h.id+' is ready.');update()}
      else if(guided){guideFinish(result.h);update()}else{notify(msg);setTip(msg);update()}
      if(finishedLesson)modal('built','Your new hole is open','flag','<h3>'+safe(result.h.name)+'</h3><p>'+result.h.yards+' yards · Par '+result.h.par+(result.h.dogleg?' · Dogleg '+result.h.dogleg:'')+'. Take a practice round to see how the hole plays, or return to the designer to add paths and scenery.</p><div class="actions"><button class="primary yellow" data-play="'+(result.h.id-1)+'">Play this hole</button><button class="secondary" data-dialog="close">Keep designing</button></div>');
      });
    return true;
  }
  // The construction crew (construction.js): about 20 seconds of work drawn over the new hole. Skippable, and
  // it ends early if another hole starts or someone edits the same ground.
  let siteDone=null,openingTip='';
  function buildSite(h,old,prior,done){
    if(!prior||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
    if(!startSite(h,(old?'Rebuilding':'Building')+' hole '+h.id,done,()=>window.FairSite.create({G,view,hole:h,old,prior})))return;
    setTip(old?'The crew is rebuilding hole '+h.id+'.':'The crew is on it. Hole '+h.id+' opens when they’re done.');update();
  }
  function startSite(h,label,done,make){
    siteDone=done;G.setBuilding(h.id);editor.sheet='closed';document.body.classList.add('building');update();
    // The dock changes height as routing closes, so measure it once that has settled.
    const b=$('#main-panel').getBoundingClientRect();
    view.frameBetween(h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin],narrow()?96:124,Math.max(0,view.el.getBoundingClientRect().bottom-b.top)+48);
    try{view.site=make()}catch(e){console.error(e);view.site=null;siteDone=null;G.setBuilding(null);document.body.classList.remove('building');done();return false}
    const chip=document.createElement('div');chip.id='site-chip';chip.className='guide-chip site-chip';chip.setAttribute('role','status');
    chip.innerHTML='<span><b>'+label+'</b> · <i></i><u><em></em></u></span><button type="button">Skip</button>';
    chip.querySelector('button').onclick=()=>{sound('click');endSite()};document.body.append(chip);return true;
  }
  // ?milestone-preview=hole4: the ribbon cutting and card on the newest hole. Changes nothing.
  function previewOpening(){
    const h=S.holes.at(-1),done=()=>openMilestone('hole4');if(!h||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
    startSite(h,'Opening hole '+h.id,done,()=>window.FairSite.ceremony({G,view,hole:h}));
  }
  function siteSync(){
    const site=view.site;if(!site)return;
    if(site.over&&!site.ceremony&&!S.round&&G.celebrationNow()?.id==='hole4'){
      // A club's first hole gets a ribbon cutting on the spot before its card opens.
      const h=S.holes.find(h=>h.id===site.id);
      if(h){view.site=window.FairSite.ceremony({G,view,hole:h});$('#site-chip b').textContent='Opening hole '+h.id;return}
    }
    if(site.over||S.round){endSite();return}
    const chip=$('#site-chip'),name=site.phase(),i=chip.querySelector('i');
    if(i.textContent!==name){i.textContent=name;if(site.time>1)sound(site.sound?.(name)||'dig')}
    chip.querySelector('em').style.width=Math.min(100,site.time/site.total*100)+'%';
  }
  // Facilities take days to build. Each worksite on the course gets its crew (facility-site.js) for as long as it stands,
  // and they stay a moment to cheer when it opens.
  let worksAt=-1,worksPrior=null;
  function worksSync(){
    if(view.works.some(w=>w.over))view.works=view.works.filter(w=>!w.over);
    if(worksAt===G.revision)return;const loading=worksAt<0;worksAt=G.revision;
    const id=p=>(p.makes||p.kind)+(p.to||'')+A.key(p.x,p.y)+'/'+(p.startDay??p.builtDay)+'/'+(p.startMinute??p.builtMinute),now=[...Object.values(S.props).filter(p=>p?.kind==='worksite'||(p?.kind==='casino'&&p.variant===1)),...G.upgrades.jobs().filter(j=>j.kind!=='grill')],want=new Map(now.map(p=>[id(p),p])),keep=[];
    for(const w of view.works){
      if(want.has(w.id)||w.done){keep.push(w);want.delete(w.id);continue}
      const p=S.props[A.key(w.prop.x,w.prop.y)];if(p?.kind===w.kind){w.finish();keep.push(w)}
    }
    for(const [key,p] of want)try{const w=window.FairFacilitySite.create({G,view,prop:{...p},prior:worksPrior,fresh:!loading&&S.day===(p.startDay??p.builtDay)&&S.minutes-(p.startMinute??p.builtMinute)<3});w.id=key;keep.push(w)}catch(e){console.error(e)}
    view.works=keep;worksPrior=null;
  }
  function endSite(){
    if(!view.site)return;view.site=null;G.setBuilding(null);document.body.classList.remove('building');$('#site-chip')?.remove();
    const done=siteDone;siteDone=null;done?.();update();
  }
  G.onMapChange(r=>{if(view.site?.touches(r))endSite()});
  // Guided build: new clubs open hole 4 with the real tools instead of a card tour. The step comes from
  // the current state (no tee, no valid flag, ready), so cancelling or coming back to a draft lands on the
  // right step. S.guideDone is only ever false for clubs started after this shipped.
  let guideLast='',guideHoldUntil=0;
  const lessons=window.FairLessons;
  function guideActive(){return crew()&&(S.guideDone===false&&S.holes.length===3&&lessons.at!=='hello'||lessons.building>4)&&!S.terrainPending&&!G.namePending()&&!G.logoPending()&&!S.round}
  function guideStep(){if(!editor.hole||editor.redo>=0)return 'add';if(!editor.draft)return 'tee';if(editor.dogleg&&!editor.bend)return 'flag';return routeCheck()?.ok?'confirm':'flag'}
  const GUIDE_TIPS={add:'You’ve got three holes. Let’s build the fourth. Tap Add a hole.',tee:'Choose a grassy tile for the tee.',flag:'Place the flag at least 95 yd from the tee.',confirm:'That works. Confirm the route to open hole 4.'};
  function guideSync(){
    const on=guideActive(),step=on?guideStep():'';
    document.body.classList.toggle('guiding',on);
    for(const k of ['add','tee','flag','confirm'])document.body.classList.toggle('guide-'+k,step===k);
    let chip=document.getElementById('guide-chip');
    // The strip always says what to do now. Off the path (another tab, a closed sheet), it offers the way back.
    const lost=step==='add'&&!(editor.kit==='route'&&editor.kitStep==='tools'&&editor.sheet==='open')&&!view.overview,line=lessons.strip(step,lost);
    if(line&&!chip){chip=document.createElement('div');chip.id='guide-chip';chip.className='guide-chip';chip.setAttribute('role','group');chip.setAttribute('aria-label','Gus’s guide');chip.addEventListener('click',e=>{const b=e.target.closest('[data-guide]');if(b?.dataset.guide==='skip')skipGuide();if(b?.dataset.guide==='show'){sound('click');lessons.show()}});document.body.append(chip)}
    if(chip){chip.hidden=!line||window.FairTour?.active?.();if(line&&chip.dataset.k!==line.key){chip.innerHTML='<canvas class="gc-face" width="48" height="48" aria-hidden="true"></canvas><span role="status">'+line.text+'</span>'+(line.show?'<button type="button" class="gc-show" data-guide="show">Show me</button>':'')+'<button type="button" class="gc-off" data-guide="skip" aria-label="Turn off Gus’s guide" title="Turn off Gus’s guide">×</button>';window.FairStory.portrait(chip.querySelector('canvas').getContext('2d'),true);chip.dataset.k=line.key}}
    if(on&&step!==guideLast&&performance.now()>guideHoldUntil){guideLast=step;if(!lessons.on)setTip(GUIDE_TIPS[step])}
    if(!on)guideLast='';
    // The goal stays on hole 4 until its opening card is answered, not just until the route is confirmed.
    const opening=S.holes.length===4&&G.celebrationNow()?.id==='hole4';
    window.FairCrew?.gus?.goal?.(on&&S.holes.length>3?'Open hole '+(S.holes.length+1):on||opening?'Open hole 4':null,on?'At nine holes your club gets its 0 to 100 course rating, and you can host tournaments. Your first business can open at five.':null,opening||on&&S.holes.length>3);
    document.body.classList.toggle('gus-strip',!!line);
  }
  function skipGuide(){if(lessons.on){lessons.ask();return}S.guideDone=true;G.save();if(!editor.hole){editor.kitStep='cats';editor.sheet='open'}guideSync();setTip('Guide skipped. Tap Add a hole whenever you’re ready. How to play is in the Menu.');update()}
  function guideFinish(h){
    S.guideDone=true;G.save();guideHoldUntil=performance.now()+5200;guideSync();
    const card=document.createElement('div');card.className='guide-done';card.setAttribute('role','status');
    card.innerHTML='<b>Hole '+h.id+' is open!</b><span>'+h.yards+' yd, par '+h.par+(h.dogleg?', dogleg '+h.dogleg:'')+'.</span>';
    document.body.append(card);window.FairCrew?.gus?.hold?.(5000);
    setTimeout(()=>{card.classList.add('out');setTimeout(()=>card.remove(),400);setTip(MORE())},5000);
  }
  // Secondary controls get one line from Gus the first time a new owner uses them.
  function firstUse(key,text){if(S.guideDone===undefined)return;S.seen=S.seen||{};if(S.seen[key])return;S.seen[key]=1;G.save();setTip(text)}
  // Signature courses (signature.js): play only, so the page is a round, a card before it and a card after it.
  const SIG=window.FairSignature?.active?window.FairSignature:null;
  let sigSeen=false;
  function sigNote(){if(SIG&&S.round&&!S.round.strokes)setTip(SIG.note(S.round.hole))}
  // After a pass with the mower: how far along that hole is.
  function mowed(group){
    view.mower=null;if(!group?.mown||group.told)return;
    const id=group.mownHole;if(!G.away.worn().some(h=>h.id===id))return;
    notify('Hole '+id+' is '+Math.min(99,Math.round(G.away.share(id)/G.away.RULES.enough*100))+'% cleared.');
  }
  function mowTool(){closeDialog();resetBuild();if(view.overview)view.setOverview(false);editor.kit='shape';editor.kitStep='tools';editor.tab='terrain';editor.tool='mow';editor.brush=3;editor.armed=true;editor.sheet='closed';setTip(A.toolHint(S.terrain,'mow'));update()}
  function resetBuild(){guidedBuild=false;editor.routeMsg='';editor.pickReroute=false;editor.hole=false;editor.redo=-1;editor.draft=null;editor.pin=null;editor.dogleg=false;editor.bend=null;editor.pan=false;editor.armed=false}
  // With holes past 18, a round is one course or the other, so ask which.
  function playRound(){
    if(S.round||S.holes.length<9||SIG){startRound();return}
    const away='<button class="secondary course-pick" data-sig="open"><b>Signature courses</b><small>Play a famous layout and win something for your club</small></button>';
    if(S.holes.length<=18){
      modal('course-pick','Where to?','flag','<div class="course-picks"><button class="secondary course-pick" data-play-course="0"><b>'+safe(S.name)+'</b><small>'+S.holes.length+' holes · Par '+S.holes.reduce((n,h)=>n+h.par,0)+' · '+S.holes.reduce((n,h)=>n+h.yards,0).toLocaleString('en-US')+' yd</small></button>'+away+'</div>');return;
    }
    const par=l=>l.reduce((n,h)=>n+h.par,0),yd=l=>l.reduce((n,h)=>n+h.yards,0).toLocaleString('en-US'),one=S.holes.slice(0,18),two=S.holes.slice(18);
    const row=(at,name,l)=>'<button class="secondary course-pick" data-play-course="'+at+'"><b>'+name+'</b><small>Holes '+l[0].id+(l.length>1?' to '+l[l.length-1].id:'')+' · Par '+par(l)+' · '+yd(l)+' yd</small></button>';
    modal('course-pick','Which course?','flag','<div class="course-picks">'+row(0,'First course',one)+row(18,'Second course',two)+away+'</div>');
  }
  function startRound(index=0,single=false){
    firstUse('round','Your scorecard is in the Menu. Open it any time to see how the round is going.');
    if(G.requests.active==='school'){notify('The course is reserved for the school today.');return}
    if(S.round){notify('Finish your current round first.');return}
    if(S.night){G.sunrise();setTimeout(()=>notify('You wait for sunrise. The course is open.'),0)}
    if(!G.startRound(index,single)){notify('That hole is closed for repairs.');return}
    closeDialog();resetBuild();centerHole();setTip('Pick a landing spot, choose your club, set your power, then strike in the green zone.');sound('click');update();
  }
  function meter(now){
    const hard=S.swingMode==='three';
    if(hard&&impactStart!==null){
      const pace=(S.round.club==='putter'?1050:1120-lockedPower*4.4)*G.diff().speed;
      return 1-A.clamp((now-impactStart)/pace,0,1);
    }
    const D=G.diff(),club=S.round?.club,sweep=hard?950:club==='driver'?1050:club==='iron'?1200:club==='wedge'?1300:1400;
    return 1-Math.abs(((now-meterStart)/(sweep*D.speed))%2-1);
  }
  function swing(){
    if(G.requests.active==='school')return;
    if(view.overview&&S.round)centerHole();
    if(!S.round||view.flight||S.round.status!=='aim')return;
    const now=performance.now();
    if(meterStart===null){view.approach=null;impactStart=null;meterStart=now;update();return}
    const hard=S.swingMode==='three';
    if(hard&&impactStart===null){lockedPower=Math.max(1,Math.round(meter(now)*100));impactStart=now;update();return}
    const timing=(meter(now)*2-1)*(hard?-1:1),windup=window.FairMotion.backswing(now-meterStart,S.round.club);meterStart=null;
    impactStart=null;const shot=G.hit(timing,hard?lockedPower:undefined);if(shot){view.animateShot(shot,windup);update()}
  }
  function stepRound(){
    const result=G.advance();meterStart=null;view.approach=null;
    if(SIG){if(result){view.fit();update();SIG.results(result)}else{centerHole();update();sigNote()}return}
    if(result){view.reset();setTip('Your scorecard keeps the best result for each hole. There’s always time for one more.');update();resultsDialog(result)}
    else{centerHole();update()}
  }
  function newHole(index=-1){
    if(index>=0&&G.disasters.book.active?.hole===S.holes[index]?.id){notify('Repair this hole before rerouting it.');return}
    if(index>=0&&(S.round||G.club.book.active)){notify('Finish the round or tournament before rerouting.');return}
    if(index>=0){
      if(S.cash<350){notify('Rerouting costs $350.');return}
      closeDialog();resetBuild();editor.hole=true;editor.redo=index;editor.sheet='closed';view.setOverview(true);
      setTip('Choose a replacement tee and pin. Cancel any time before placing the pin.');update();return;
    }
    if(landFull()){landOffer(true);return}
    if(S.cash<G.HOLE_COST){notify('You need '+cash(G.HOLE_COST)+' to add a hole.');return}
    resetBuild();editor.hole=true;setTip('Pick a grassy starting tile, then put the flag at least 95 yards away.');if(!crew())notify('Choose a tee location on the course.');update();
  }
  const houseHit=p=>{const b=view.houseBox(),q=view.forScreen(p);return !!b&&q.x>=b.x0&&q.x<=b.x1&&q.y>=b.y0&&q.y<=b.y1};
  function tapSound(kind){if(!window.FairEggs?.building(kind))sound('click')}
  function openBuilding(p){if(p.makes)sound('click');else tapSound(p.kind);if(p.kind==='casino')casinoDialog();else facilitiesDialog(p.makes?'site:'+p.makes:p.kind)}
  function openClubhouse(){tapSound('clubhouse');if(crew())crewToday();else clubDialog()}
  // A tool's hint, with the build time a superintendent would get.
  const buildHint=id=>{const t=A.toolHint(S.terrain,id);return A.buildDays[id]&&G.away?.book.super?t.replace(/ Takes [^.]* to build\./,' Takes '+(G.buildTime(id)<1?'less than a day':G.buildTime(id)+' days')+' to build.'):t};
  // Work has started: when it opens, and what it will do for the rating then.
  function buildNotice(kind){
    const day=G.buildLeft({kind:'worksite',makes:kind,startDay:S.day,startMinute:S.minutes,days:G.buildTime(kind)}).day,n=day-S.day,pts=A.tools[kind].rating;
    return 'The crew is on it. '+A.toolName(S.terrain,kind)+' opens '+(!n?'later today':n===1?'tomorrow':'in '+n+' days, on day '+day)+(pts?'. It’ll be worth '+pts+(pts===1?' point':' points')+' in your course rating.':'.')+(S.paused?' The clock is paused.':'');
  }
  // Says what a landmark or facility just did for the course rating.
  function extraNotice(kind,before,was){
    const now=window.FairCourseScore.attractions(G).items.find(i=>i.kind===kind),old=before.items.find(i=>i.kind===kind),pts=now.points+(now.points===1?' point':' points');
    if(old.counts)return now.name+' placed. You already have one, so it won’t add more to your rating.';
    if(!now.counts)return now.name+' placed, but it’s too far from a hole to count. Within '+A.sceneryRange.landmark+' tiles of one it adds '+pts+' to your rating.';
    const total=currentCourseScore().total;
    if(total===null)return now.name+' placed. It adds '+pts+' to your course rating, which opens at nine holes.';
    return now.name+' placed. '+(total>was?'Your course rating went from '+was+' to '+total+'.':currentCourseScore().sum>90?'That’s worth '+pts+' in your rating, and points past 90 count half.':'It adds '+pts+' to your course rating.');
  }
  function onMapPoint(p,group,moving=false){
    if(editor.pan)return;
    if(SIG&&!S.round)return;
    if(view.overview&&!editor.hole){
      if(moving)return;
      if(!A.valid(p.x,p.y)){notify('Choose a spot inside the property outline.');return}
      view.workAt(p);update();return;
    }
    if(S.round){
      if(!moving&&meterStart===null&&!view.flight&&S.round.status==='aim'){G.aim(p.x,p.y);panelRender(true);update()}
      return;
    }
    if(editor.hole){
      if(moving)return;
      const pt={x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5};
      if(editor.draft&&editor.dogleg&&!editor.bend){
        const bendErr=G.validBend(editor.draft,pt);
        if(bendErr){sound('error');editor.routeMsg=bendErr;if(!crew())notify(bendErr);update();return}
        editor.routeMsg='';editor.bend=pt;sound('click');notify('Bend placed. Now choose the flag position around the corner.');update();return;
      }
      const err=G.validEndpoint(pt.x,pt.y,editor.redo);
      if(err){sound('error');editor.routeMsg=err;if(!crew())notify(err);update();return}
      editor.routeMsg='';
      if(!editor.draft){editor.draft=pt;sound('click');if(!crew())notify(editor.dogleg?'Tee placed. Now choose where the fairway bends.':'Tee placed. Now choose the flag position.');update();return}
      if(crew()){
        // Grounds-crew routing previews the green first. Nothing is charged until Confirm route.
        editor.pin=pt;const ck=routeCheck();sound(ck?.ok?'click':'error');update();return;
      }
      commitHole(pt);return;
    }
    // A roof can rise past the edge of the property, so look for a building before checking the ground.
    const building=!moving&&!editor.armed&&!editor.hole?window.FairFacilities.at(view,S,p):null;
    if(!building&&!A.valid(p.x,p.y)){if(!moving)notify('Choose a tile inside the course.');return}
    // Tapping a novelty item or a tree in Move around mode sets off its easter egg (eggs.js).
    // It comes first so an item standing in front of the clubhouse still gets the tap.
    if(!moving&&!editor.armed&&!editor.hole&&window.FairEggs?.tap(p,building?view.forScreen(building).y:undefined))return;
    // Then buildings: tapping one opens its books.
    if(building){openBuilding(building);return}
    // In Move around mode a tap anywhere on the drawn clubhouse (roof and walls included) opens it.
    if(!moving&&!editor.armed&&!editor.hole)if(houseHit(p)){openClubhouse();return}
    const mowing=editor.armed&&editor.tool==='mow';
    if(!moving&&editor.tool!=='erase'&&A.amenityAt(S,p.x,p.y)){openBuilding(A.amenityAt(S,p.x,p.y));return}
    if(!moving&&A.houseArea(p.x,p.y)){openClubhouse();return}
    if(!moving&&!mowing&&A.protectedArea(S,p.x,p.y)){
      const h=S.holes.find(h=>A.distance(h.pin,p)<1.35||A.distance(h.tee,p)<.8);
      if(h){holeDialog(h);return}
    }
    if(!editor.armed)return;
    const size=editor.tab==='terrain'?editor.brush:1,points=A.brushCells(p.x,p.y,size);
    if(!moving&&A.buildDays[editor.tool])worksPrior=window.FairSite.before(G);
    let added=false,error='',refund=0,refunded='';
    const extra=!moving&&A.tools[editor.tool]?.rating?editor.tool:'',extrasBefore=moving?null:window.FairCourseScore.attractions(G),totalBefore=extra?currentCourseScore().total:null;
    for(const pt of points){
      const before=S.props[A.key(Math.floor(pt.x)+.5,Math.floor(pt.y)+.5)];
      const result=G.place(editor.tool,pt.x,pt.y,group);
      if(result.ok){added=true;if(result.refund){refund+=result.refund;refunded=A.toolName(S.terrain,before.makes||before.kind)}}
      else if(result.error&&!error)error=result.error;
    }
    if(added){if(!window.FairEggs?.placed(editor.tool)&&!moving)sound('build');update()}
    if(mowing&&added)view.mower={x:p.x,y:p.y};
    if(group.cleared?.length){
      const ids=group.cleared.splice(0),all=!G.away.worn().length;sound('award');group.told=true;
      notify(all?'Hole '+ids.at(-1)+' is clear, and so is the whole course.':'Hole '+ids.at(-1)+' is clear. The crew tidied up the edges.');
      if(all){view.mower=null;resetBuild();update()}
      return;
    }
    const lostPoints=refund&&extrasBefore?extrasBefore.points-window.FairCourseScore.attractions(G).points:0;
    if(refund)notify(refunded+' removed. '+cash(refund)+' back to club funds (30% of its price) to rebuild it somewhere else.'+(lostPoints>0?' Your course rating drops '+lostPoints+(lostPoints===1?' point':' points')+' until you do.':''));
    else if(added&&A.buildDays[editor.tool])notify(buildNotice(editor.tool));
    else if(added&&extra)notify(extraNotice(extra,extrasBefore,totalBefore));
    else if(!added&&!moving){if(error)sound('error');notify(error||(editor.tool==='mow'?'This tile is already clear.':'')||'This tile already has '+A.toolName(S.terrain,editor.tool).toLowerCase()+'.')}

  }
  function artCanvas(kind,width,height){return '<canvas width="'+width+'" height="'+height+'" data-art="'+kind+'" aria-hidden="true"></canvas>'}
  function modal(which,title,icon,body){
    delete dlg.dataset.page;activeDialog=which;dlg.dataset.win=which;nav(which==='club'?'club':which==='score'?'score':'course');
    // Only the clubhouse and scorecard become full screens; every other dialog keeps the centered paper card.
    if(crew()&&(which==='club'||which==='score'))dlg.dataset.crew=which;else delete dlg.dataset.crew;
    if(crew()&&which==='club')body='<div class="cc-wrap"><div class="cc-scene"><div class="cc-dim" data-club-shrink></div><div class="cc-stage"><canvas id="cc-art" width="524" height="428" aria-hidden="true"></canvas><div class="cc-pins" hidden></div><button class="cc-grow" aria-label="Look inside the clubhouse" title="Look inside"><i aria-hidden="true"></i></button></div></div><div class="cc-ledger">'+body+'</div></div>';
    $('#dialog-content').innerHTML='<div class="dialog-title">'+ico(icon)+'<h2 id="dialog-heading">'+title+'</h2><button class="dialog-close" data-dialog="close" aria-label="Close dialog">'+ico('close')+'</button></div><div class="dialog-body">'+body+'</div>';
    paintTools(dlg);if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
    const art=$('#cc-art');if(art)clubScene(art);
  }
  function finishWelcome(){
    if(activeDialog==='welcome'&&S.welcomePending){S.welcomePending=false;G.save();firstPraiseLater()}
  }
  // About 20 seconds into a brand new game, a golfer pipes up so players see that golfers talk.
  const PRAISE=['Nice spot for a club.','Ooh, I like what they’re doing here.','Nice little course. Can’t wait to see more holes.'];
  function firstPraiseLater(){
    if(S.firstPraise)return;
    setTimeout(function tryPraise(){
      if(S.firstPraise)return;
      const t=S.day*1440+S.minutes,g=S.guests.find(g=>g.hole!=null&&!G.chatter.live(g))||S.guests[0];
      if(!g||dlg.open||S.paused){setTimeout(tryPraise,3000);return}
      g.chatMoment={text:PRAISE[Math.floor(Math.random()*PRAISE.length)],icon:'heart',delay:t,until:t+12,topic:'praise'};
      S.firstPraise=true;G.save();
    },20000);
  }
  dlg.addEventListener('cancel',event=>{if(shrinkRoom&&dlg.querySelector('.cc-scene.open')){event.preventDefault();shrinkRoom();return}if(S.terrainPending)event.preventDefault();else finishWelcome()});
  function closeDialog(){finishWelcome();if(dlg.open)dlg.close();activeDialog='';nav('course')}
  dlg.addEventListener('close',()=>{if(!dlg.open){activeDialog='';nav('course')}});
  const clubNames=['Bogey Pines','The Divot Ranch','Shady Acres','Pine Hollow','Fore Seasons','The Mulligan Club','Fairway to Heaven','The Sand Trap'];
  function suggestedName(){
    try{const setup=JSON.parse(localStorage.getItem('cymgolf-onboarding-v1'));if(typeof setup?.name==='string'&&setup.name.trim())return setup.name.trim().slice(0,50)}catch{}
    return S.name&&S.name!==G.CLUB_NAME?S.name:'';
  }
  // Make it your club: one screen for the name and the crest, kept in sync as the player types.
  let crestSeed=0;
  function nameDialog(){
    crestSeed=S.logo?.seed||window.FairLogo.newSeed();
    modal('name','Make it your club','flag','<div class="club-make"><div class="cm-crest"><canvas id="logo-big" width="64" height="64" aria-hidden="true"></canvas><p id="logo-desc"></p></div>'+
      '<div class="name-field"><label for="club-name-input">Club name</label><input id="club-name-input" maxlength="50" autocomplete="off" enterkeyhint="done" placeholder="e.g. Pine Hollow" value="'+safe(suggestedName())+'">'+
      '<p class="name-error" id="club-name-error" role="alert" hidden>Give your club a name first.</p>'+
      '<div class="cm-tries"><button class="secondary" data-name-random="1">Random name</button><button class="secondary" data-crest-again="1">Try another crest</button></div></div></div>'+
      '<div class="actions"><button class="primary yellow" data-name-save="1">Open my club</button></div>');
    const input=$('#club-name-input');input.focus();input.select();
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveName()}});
    input.addEventListener('input',()=>{$('#club-name-error').hidden=true;paintCrestPreview()});
    input.addEventListener('focus',()=>setTimeout(()=>input.scrollIntoView({block:'center'}),250));
    paintCrestPreview();
  }
  function paintCrestPreview(){
    const big=$('#logo-big'),input=$('#club-name-input');if(!big||!input)return;
    const preview={logo:{seed:crestSeed},name:input.value.trim()||'Your Club',terrain:S.terrain};
    window.FairLogo.paint(big,preview);
    const d=window.FairLogo.design(crestSeed,preview.name,S.terrain);$('#logo-desc').textContent=window.FairLogo.describe(d).replace(/^./,c=>c.toUpperCase())+'.';
  }
  function logoDialog(){
    if(!S.logo)G.setLogo(window.FairLogo.newSeed());
    modal('logo','Your club logo','flag','<div class="logo-reveal"><canvas id="logo-big" width="64" height="64"></canvas><p id="logo-desc"></p></div>'+
      '<p>Every club needs a crest. Like it? Keep it. Not quite you? Roll another.</p><div class="logo-actions"><button class="secondary" data-logo="again">Try another</button><button class="primary" data-logo="keep">Keep this logo</button></div>');
    paintLogo();
  }
  function paintLogo(){
    const big=$('#logo-big');if(big){window.FairLogo.paint(big,S);const d=window.FairLogo.design(S.logo.seed,S.name,S.terrain);$('#logo-desc').textContent=window.FairLogo.describe(d).replace(/^./,c=>c.toUpperCase())+'.'}
    const small=$('#club-logo');if(small){small.hidden=!S.logo;if(S.logo)window.FairLogo.paint(small,S)}
  }
  function afterSetupStep(){
    if(G.namePending())nameDialog();
    else if(G.logoPending())logoDialog();
    else if(G.charterPending())charterDialog();
    else if(S.welcomePending){
      // The practice hole replaced the old welcome dialog; point new owners at their next hole instead.
      S.welcomePending=false;G.save();closeDialog();
      const nextUp=()=>{
        firstPraiseLater();
        setTip('Next up: build hole '+(S.holes.length+1)+'. Tap Add a hole to pick a tee and a flag.');
        if(crew()){editor.kit='route';editor.kitStep='tools';editor.sheet='open';update()}
        setTimeout(()=>{const b=document.querySelector('.add-hole');if(b){b.classList.add('nudge');setTimeout(()=>b.classList.remove('nudge'),9000)}},300);
      };
      // First play in the grounds-crew layout gets a one-time spotlight tour before anything else.
      // New clubs get the guided build of hole 4 instead of the old spotlight tour.
      if(crew()&&!S.tourDone){S.tourDone=true;S.guideDone=false;lessons.begin();firstPraiseLater();editor.kit='route';editor.kitStep='tools';editor.sheet='open';update();guideSync()}else nextUp();
    }
    else closeDialog();
    update();
  }
  function saveName(){
    if(G.setName($('#club-name-input').value)){if(crestSeed)G.setLogo(crestSeed,true);crestSeed=0;paintLogo();$('#course-name').textContent=S.name;document.title='CymGolf | '+S.name;afterSetupStep()}
    else{$('#club-name-error').hidden=false;$('#club-name-input').focus()}
  }
  function startOverDialog(){
    const name=safe(S.name||'this club');
    modal('start-over',S.rescue?'Start this rescue over?':'Start a new club?','flag',S.rescue?'<p>This takes <b>'+name+'</b> back to the day you took it on, overgrown and in debt. Your other club isn’t touched. There’s no undo.</p><div class="actions"><button class="primary yellow" data-dialog="close">Keep going</button><button class="secondary danger" data-start-over="confirm">Start it over</button></div>':'<p>This permanently deletes <b>'+name+'</b>, including its course, club funds, members, scorecards and history. There’s no undo.</p><div class="actions"><button class="primary yellow" data-dialog="close">Keep '+name+'</button><button class="secondary danger" data-start-over="confirm">Delete and start over</button></div>');
  }
  function charterDialog(){
    modal('charter','Public course or private club?','trophy','<p>With nine holes open, it’s time to decide how your club runs from here on. This choice lasts for this saved game.</p><div class="welcome-options"><section><h3>Public course</h3><p>Welcome paying visitors. Keep setting green fees and earn per visit. Public tee times run every 12 minutes and can book up to four golfers.</p><button class="primary yellow" data-charter="public">Run a public course</button></section><section><h3>Private club</h3><p>'+(S.rescue?'Start with the '+window.FairClubs.here.members+' members who never left, paying $20 per game day. More join as the place improves. This is the harder way to save it, since it loses money at first.':'Start with 30 members paying $20 per game day, or $600 daily.')+' Dues are collected when you open and each morning. Membership adjusts with the club rating, up to 60 members. You can change the dues once every 10 days.</p><p>Regular members play without green fees. Members book foursomes on a seven-minute tee sheet. Daily upkeep increases by $120, and members judge scenery and cart paths more strictly.</p><button class="primary yellow" data-charter="private">Open a private club</button></section></div><p>Clubhouse businesses, tournaments and community events remain available under either charter. The game clock waits for your decision.</p>');
  }
  // A short story screen before the landscape choice, once per new game.
  let storySeen=false;
  function storyScreen(){
    if(window.FairStory){closeDialog();for(const id of [...Object.keys(A.terrains),'random'])new Image().src=landPic(id);window.FairStory.open(()=>{storySeen=true;if(window.FairPractice)window.FairPractice.open(()=>terrainPicker());else terrainPicker()});return}
    modal('story','Welcome to CymGolf','flag','<div class="story"><p class="story-lead">You’re the new owner of a golf course.</p>'+
      '<p>You control everything about the club, even the course itself.</p>'+
      '<ol class="story-loop"><li>Delightful holes</li><li>More golfers</li><li>More money</li><li>Upgrades</li><li>Higher rating</li></ol>'+
      '<div class="story-goal"><span class="story-score">100<small>/100</small></span><p><b>Your goal</b>A perfect course rating.</p></div>'+
      '<button class="primary yellow" data-story="start">Let’s build</button></div>');
    dlg.querySelector('.dialog-close').remove();
    dlg.querySelector('[data-story]').focus();
  }
  // Real pictures of each landscape's opening holes, taken in the game. Fetched during Gus's welcome so they're there in time.
  const landPic=id=>'assets/lands/'+id+'.webp?v='+(window.FairBuild?.['ui.js']||'');
  function terrainPicker(){
    const card=(id,name,extra='')=>'<button class="land-card'+extra+'" data-terrain="'+id+'"><span class="land-pic"><img src="'+landPic(id)+'" alt="" width="720" height="360"></span><b>'+safe(name)+'</b></button>';
    const choices=Object.entries(A.terrains).map(([id,terrain])=>card(id,terrain.name)).join('')+card('random','Surprise me',' surprise');
    modal('terrain','Where are we building?','flag','<div class="land-grid">'+choices+'</div>');
    dlg.querySelector('.dialog-close').remove();
    dlg.querySelector('[data-terrain]').focus();
  }
  function welcome(){
    const r=S.round,h=S.holes[r?.hole||0],school=G.requests.active==='school';
    const buildable=!r&&S.cash>=G.HOLE_COST&&S.holes.length<S.landSize;
    const reason=r?'Finish or leave your round to build.':S.holes.length>=S.landSize?'Your current property is fully routed.':'Construction costs '+cash(G.HOLE_COST)+'.';
    modal('welcome','Welcome to CymGolf','flag',
      '<p class="welcome-intro">'+(S.terrain?'You’re starting in '+safe(A.terrains[S.terrain].name)+'. ':S.mapSeed?'Your new landscape has its own hills, water and woodland. ':'')+'Your club has '+S.holes.length+' playable holes and '+cash(S.cash)+' in the bank. Golfers pay green fees as you shape the course. Reach nine holes to host tournaments and open clubhouse businesses.</p>'+
      '<div class="welcome-options"><section><h3>Take a swing</h3><p>'+ (school?'The school has reserved the course today.':r?'Pick up your saved round on '+safe(h.name)+'.':'Try '+safe(h.name)+', a '+h.yards+'-yard par '+h.par+'. Aim on the map and set your power. The relaxed swing takes two clicks.')+'</p><button class="primary yellow" data-dialog="intro-play" '+(school?'disabled':'')+'>'+(r?'Resume round':'Play one hole')+'</button></section>'+
      '<section><h3>Design a hole</h3><p>'+(buildable?'Choose a tee and a flag on the property map. Opening the hole costs '+cash(G.HOLE_COST)+'. You can cancel before placing the flag.':reason)+'</p><button class="secondary" data-dialog="intro-build" '+(buildable?'':'disabled')+'>Build a hole</button></section></div>'+
      '<p>Progress saves in this browser. Open How to play (?) to revisit this guide.</p><div class="actions"><button class="plain-link" data-dialog="close">Explore on my own</button></div>');
  }
  function difficultyHtml(){
    const cur=G.diff().id,notes={casual:'Wide sweet spot, forgiving putts, light wind.',club:'A real swing and real putting. The default.',tour:'Tight timing, firm greens and a stiff breeze.'};
    return '<h3>Difficulty</h3><div class="difficulty-row" role="group" aria-label="Difficulty">'+Object.values(G.DIFFICULTY).map(d=>'<button class="sc-opt" data-difficulty="'+d.id+'" aria-pressed="'+(cur===d.id)+'">'+d.name+'</button>').join('')+'</div><p class="difficulty-note">'+notes[cur]+' It only changes your own shots.</p>';
  }
  // How to play: one topic at a time. Each row is a picture, a name and one sentence; keep it that way.
  // Every panel is laid out in the same grid cell, so switching topics never moves the buttons below.
  let helpTab='';
  const KEYED=matchMedia('(hover:hover) and (pointer:fine)');
  function helpDialog(tab){
    const priv=S.charter?.mode==='private',next=G.nextLand(),keyed=KEYED.matches;
    helpTab=typeof tab==='string'?tab:S.round?'play':'build';
    const row=(art,name,text)=>'<li>'+art+'<div><b>'+name+'</b><p>'+text+'</p></div></li>',pic=k=>'<canvas width="104" height="64" data-art="'+k+'" aria-hidden="true"></canvas>';
    const key=(keys,what)=>'<li><span>'+keys.split(' ').map(k=>k==='to'||k==='or'?k:'<kbd>'+k+'</kbd>').join(' ')+'</span>'+what+'</li>';
    const panels={
      build:['Build','<ul class="hp-rows">'+
        row(pic('routeAdd'),'Add a hole','Pick a spot for the tee, then one for the flag. Each hole costs '+cash(G.HOLE_COST)+'.')+
        row(pic('fairway'),'Shape the land','Paint fairways, sand and water, or raise a hill. Undo gives your money back.')+
        row(pic(kitArt('plant')),'Dress it up','Trees and landmarks beside a hole raise your course rating.')+
        row(pic('routeBend'),'Change your mind','Reroute any hole for $350.')+
        row(pic('landMore'),'Get more land',next?'You have room for '+S.landSize+' holes. '+cash(next.cost)+' gets you room for '+next.size+'.':'You own all of it. Room for '+S.landSize+' holes.')+'</ul>'],
      run:['Run the club','<ul class="hp-rows">'+
        row(ico('funds'),priv?'Set your dues':'Set your green fee',priv?'Members pay dues every day. Set them in the Clubhouse.':'Golfers pay it when they check in. Set it in the Clubhouse.')+
        row(ico('grill'),'Open businesses','The first comes at five holes, another at seven and the rest at nine.')+
        row(ico('guests'),'Listen to golfers','Read Golfer feedback in the Clubhouse and fix what they mention.')+
        row(ico('trophy'),'Host events','From nine holes you can run tournaments and take bookings.')+
        row(ico('rating'),'Chase 100','Course rating shows your score and your best next move.')+'</ul>'],
      play:['Play golf','<ol class="hp-rows hp-steps"><li><div><b>Aim</b><p>Tap the course where you want to hit it.</p></div></li><li><div><b>Pick a club and power</b><p>The dotted line shows where the ball should land and roll.</p></div></li><li><div><b>Swing</b><p>Start the swing, then strike when the marker is in the green.</p></div></li></ol>'+
        '<p class="hp-note">Water and out of bounds cost a stroke. Inside 3 feet is a gimme.</p>'+difficultyHtml()]
    };
    if(SIG){delete panels.build;delete panels.run;if(helpTab!=='keys')helpTab='play'}
    if(keyed)panels.keys=['Keys','<div class="hp-keys"><section><h3>Playing a hole</h3><ul>'+key('← →','Aim')+key('↑ ↓','Power')+key('Shift','Bigger steps')+key('1 to 4','Pick a club')+key('P','Aim at the pin')+key('Space','Swing, strike')+key('Esc','Stay on this hole')+'</ul></section>'+
      '<section><h3>Anywhere else</h3><ul>'+key('Space','Pause')+key('M','Property map')+key('+ −','Zoom')+key('Q E','Turn the view')+key('H','Move around')+key('G','Grid')+key('Esc','Cancel')+'</ul></section></div>'];
    if(!panels[helpTab])helpTab='build';
    modal('help','How to play','help','<div class="hp-tabs" role="tablist" aria-label="Topics">'+Object.entries(panels).map(([id,[name]])=>'<button role="tab" id="hp-t-'+id+'" aria-controls="hp-'+id+'" data-help-tab="'+id+'">'+name+'</button>').join('')+'</div>'+
      '<div class="hp-panels">'+Object.entries(panels).map(([id,[,html]])=>'<div class="hp-panel" role="tabpanel" id="hp-'+id+'" aria-labelledby="hp-t-'+id+'">'+html+'</div>').join('')+'</div>'+
      '<div class="actions hp-actions"><button class="primary yellow" data-dialog="close">Back to the course</button><button class="secondary" data-start-over="ask">'+(S.rescue?'Start this rescue over':'Start a new club')+'</button></div>');
    showHelp(helpTab);
  }
  function showHelp(id){
    helpTab=id;
    dlg.querySelectorAll('[data-help-tab]').forEach(b=>{const on=b.dataset.helpTab===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
    dlg.querySelectorAll('.hp-panel').forEach(p=>p.classList.toggle('on',p.id==='hp-'+id));
  }
  let pressed=null;document.addEventListener('pointerdown',e=>{pressed=e.target},true);
  dlg.addEventListener('keydown',e=>{
    const b=e.target.closest?.('[data-help-tab]'),d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!b||!d)return;
    const all=[...dlg.querySelectorAll('[data-help-tab]')],to=all[(all.indexOf(b)+d+all.length)%all.length];e.preventDefault();showHelp(to.dataset.helpTab);to.focus();
  });
  function clubScene(canvas){
    if(window.FairClubScene){const plant=kitArt('plant');clubRoom(canvas,{plant:A.toolAllowed(S.terrain,'oak')?'oak':plant,atm:!!G.club.book.outlets.atm?.owned,scale:view.camera?.().scale,links:S.terrain==='links',shop:!!G.club.book.outlets.shop?.owned,grill:!!G.club.book.outlets.grill?.owned,chef:!!G.upgrades.level('grill'),policy:S.disasters?.protection?.insurance!==undefined,plaque:!!window.FairSignature?.has('plaque'),plaque2:!!window.FairSignature?.has('plaque2'),plaque3:!!window.FairSignature?.has('plaque3'),plaque4:!!window.FairSignature?.has('plaque4'),live:()=>({shop:G.club.book.outlets.shop?.owned,atm:G.club.book.outlets.atm?.owned,grill:G.club.book.outlets.grill?.owned,chef:G.upgrades.level('grill'),night:!!S.night,policy:S.disasters?.protection?.insurance!==undefined,...clubLife()})});return}
    const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,art=window.FairArt;c.imageSmoothingEnabled=false;
    c.fillStyle='#8fbf63';c.fillRect(0,0,W,H);
    for(let i=0;i<60;i++){c.fillStyle=i%2?'#86b75a':'#9ac86c';c.fillRect((i*53)%W,(i*37)%H,6,2)}
    c.fillStyle='#d8c39a';c.beginPath();c.moveTo(W*.5-10,H);c.quadraticCurveTo(W*.52,H*.8,W*.5,H*.66);c.lineTo(W*.5+16,H*.66);c.quadraticCurveTo(W*.55,H*.8,W*.5+22,H);c.fill();
    if(!art)return;
    const plant=kitArt('plant');
    [[30,70],[320,60],[44,200],[300,210],[150,40],[250,36]].forEach(([x,y],i)=>art.draw(c,i%2?plant:(A.toolAllowed(S.terrain,'oak')?'oak':plant),x,y,1.4,i%4));
    art.draw(c,'clubhouse',W*.5,H*.7,2.4,0);
    [[W*.34,H*.86,1],[W*.39,H*.9,4],[W*.68,H*.84,7]].forEach(([x,y,v],i)=>art.draw(c,'golfer',x,y,1.6,v,{action:'rest',heading:i?2.5:.6,phase:0}));
  }
  // What the room shows about this club: a crowd that grows with it, a trophy for each objective, the rating, and the
  // buildings on the scale model. Worked out at most once a second, since the picture asks every frame.
  let lifeAt=0,life={};
  function clubLife(){
    const now=performance.now();if(lifeAt&&now-lifeAt<1000)return life;lifeAt=now;
    const score=S.holes.length>=9?currentCourseScore():null;
    return life={crowd:S.night?0:3+Math.floor(S.charter?.mode==='private'?S.charter.members/9:S.guests.length/6),trophies:G.objectives().filter(g=>g.done).length,built:window.FairFacilities.built(G).length,rating:score&&!score.locked?Math.round(score.total):0,awards:G.upgrades.held().length,photos:window.FairStarPhoto.list(G).slice(0,2).map(([id])=>window.FairStarPhoto.image(G,view,id))};
  }
  // The clubhouse picture opens to fill the screen (tap it, or the corner button) and shrinks back with Esc, the X or a
  // tap outside. Open, the things in the room lead to the clubhouse pages, and on phones the picture drags.
  let shrinkRoom=null;
  function clubRoom(canvas,opts){
    const stage=canvas.closest('.cc-stage'),scene=stage?.parentElement,pins=stage?.querySelector('.cc-pins'),grow=stage?.querySelector('.cc-grow');let spots=[],drag=null,moved=false;
    lifeAt=0;shrinkRoom=null;
    const room=window.FairClubScene.mount(canvas,{...opts,placed(list){spots=list;for(const p of list){const b=pins.querySelector('[data-pin="'+p.id+'"]');if(b)b.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)'}}});
    if(!stage)return;
    const go=id=>{if(id==='objectives'){closeDialog();$('#objective [data-objectives]')?.click();return}pins.querySelector('[data-pin="'+id+'"]')?.click()};
    const set=on=>{
      if(on===scene.classList.contains('open'))return;sound('click');scene.classList.toggle('open',on);room.open(on);pins.hidden=!on;
      grow.setAttribute('aria-label',on?'Close the big picture':'Look inside the clubhouse');grow.title=on?'Close':'Look inside';
      if(on&&!pins.firstChild)pins.innerHTML=window.FairClubScene.pins.filter(([id])=>id==='starvisit'?window.FairStarPhoto.list(G).length:id!=='facilities'||window.FairFacilities.any(G)).map(([id,label])=>'<button data-pin="'+id+'"'+(id==='objectives'?'':' data-dialog="'+id+'"')+'>'+label+'</button>').join('');
      shrinkRoom=on?()=>set(false):null;grow.focus({preventScroll:true});
    };
    grow.onclick=e=>{e.stopPropagation();set(!scene.classList.contains('open'))};
    scene.querySelector('.cc-dim').onclick=e=>{e.stopPropagation();set(false)};
    pins.addEventListener('click',e=>{if(e.target.dataset.pin==='objectives'){e.stopPropagation();go('objectives')}});
    canvas.onpointerdown=e=>{moved=false;if(!shrinkRoom)return;drag={x:e.clientX,y:e.clientY,far:0};canvas.setPointerCapture?.(e.pointerId)};
    canvas.onpointermove=e=>{
      if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.far+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;if(drag.far>8)moved=true;room.slide(dx,dy);return}
      if(shrinkRoom)canvas.style.cursor=hit(e)?'pointer':'';
    };
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
    // The things themselves can be tapped too, not only their labels.
    const hit=e=>{const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=null,near=1;for(const p of spots){if(!pins.querySelector('[data-pin="'+p.id+'"]'))continue;const d=Math.hypot(x-p.x,y-p.my)/p.r;if(d<near){near=d;best=p.id}}return best};
    canvas.onclick=e=>{e.stopPropagation();if(!shrinkRoom){set(true);return}if(moved)return;const id=hit(e);if(id)go(id)};
  }
  function crewToday(){
    const priv=S.charter?.mode==='private';
    const row=(k,v)=>'<div class="cc-row"><dt>'+k+'</dt><dd>'+window.FairBoard.html(String(v),false)+'</dd></div>';
    const fee=priv?'<button class="primary navy full" data-act="crew-fee" aria-expanded="false">Set member dues</button><div class="cc-fee" hidden>'+window.FairDues.html(G)+'</div>':
      '<button class="primary navy full" data-act="crew-fee" aria-expanded="false">Set green fee</button><div class="cc-fee" hidden><label for="fee">Green fee per golfer <output id="fee-value">'+cash(S.fee)+'</output></label><input id="fee" type="range" min="8" max="100" step="1" value="'+S.fee+'">'+goingRate()+'<button class="secondary" data-dialog="fee">Save fee</button><p id="fee-response" role="status"></p></div>';
    const entry=(id,t,d)=>'<button class="cc-entry" data-dialog="'+id+'"><b>'+t+'</b><small>'+d+'</small><i aria-hidden="true">›</i></button>';
    const nine=S.holes.length>=9;
    const soon=!nine&&window.FairMilestone?'<p class="cc-next">'+(S.holes.length<5?'<b>At five holes:</b> your first business.':S.holes.length<6?'<b>At six holes:</b> your first tee sponsor.':S.holes.length<7?'<b>At seven holes:</b> a second business.':'<b>At nine holes:</b> tournaments, your course rating and more.')+'</p><details class="cc-soon"><summary>Unlocks at 9 holes <small>('+S.holes.length+' of 9 open)</small></summary><ul>'+window.FairMilestone.unlocksFor(S.terrain).map(u=>'<li>'+safe(u[1])+'</li>').join('')+'</ul></details>':'';
    modal('club','Clubhouse','club',clubTabs('today')+'<div class="cc-today"><h3>Today <small>Day '+S.day+'</small></h3><dl class="cc-rows">'+
      row('Club funds',cash(S.cash))+row('Today\u2019s visits',S.visits)+row('Rounds played',S.rounds)+(priv?row('Members',S.charter.members)+row('Dues per member',cash(S.charter.dues))+row('Dues collected today',cash(G.club.book.today.dues||0)):row('Green fee',cash(S.fee)))+'</dl>'+fee+
      '<div class="cc-entries">'+entry('feed','CymFeed',G.feed.unread()?G.feed.unread()+' new':'What golfers are posting')+entry('operations','Operations','Staff, businesses and finances')+(window.FairFacilities.any(G)?entry('facilities','Facilities','What each building earns and costs'):'')+entry('marketing','Marketing',!nine?'Opens at 9 holes':G.marketing.book.now?window.FairMarketing.CAMPAIGNS[G.marketing.book.now.id].name+' is on':priv?'Bring in more members':'Bring in more golfers')+(G.visits.book.log.length?entry('starvisit','Visiting stars','Verdicts and signed photos'):'')+entry('feedback','Golfer feedback','What golfers say about each hole')+entry('events','Events',nine?'Tournaments and bookings':'Tournaments open at 9 holes')+entry('course-rating','Course rating',nine?'Your score out of 100':'Opens at 9 holes')+entry('disaster','Disasters',G.disasters.book.active?'Something needs attention':'All clear')+(casinoShown()?entry('casino','Casino',({locked:'The last big thing to build',ready:'The town might go for it',campaign:'Vote on day '+G.casino.book.voteDay,failed:'The vote failed',won:'You won. Settle the money',signed:'Under way',open:G.casino.book.dark?'Dark until you refill it':'Open every night'})[G.casino.book.phase]):'')+'</div>'+soon+'</div>');
    dlg.dataset.page='today';
  }
  let scoreView='round';
  function scoreRows(){
    if(S.round){
      const rows=S.round.scores.map(v=>({h:S.holes[v.index],par:v.par,strokes:v.strokes}));
      if(S.round.status!=='holed'){const h=S.holes[S.round.hole];rows.push({h,par:h.par,strokes:S.round.strokes,live:true})}
      return {rows,label:'Round in progress'};
    }
    const r=S.history.find(r=>r.scores&&r.scores.length);
    if(r)return {rows:r.scores.map(v=>({h:S.holes[v.index]||{id:v.index+1},par:v.par,strokes:v.strokes})),label:'Day '+r.day+(r.single?' · single hole':' · last round')};
    return {rows:[],label:''};
  }
  function crewScoreBody(bests){
    const {rows,label}=scoreRows(),done=rows.filter(r=>!r.live);
    const par=done.reduce((n,r)=>n+r.par,0),tot=done.reduce((n,r)=>n+r.strokes,0),rel=tot-par;
    const relText=!done.length?'':rel===0?'Even par':Math.abs(rel)+(rel>0?' over par':' under par');
    const R=G.holeRatings(),hcpOf=h=>R.rows.find(x=>x.id===h.id)?.hcp;
    let right;
    if(scoreView==='bests')right='<div class="sc-bests">'+bests+'</div>';
    else if(scoreView==='holes')right=holeRatingsHtml(R);
    else if(!rows.length)right='<div class="sc-empty"><p>No rounds yet. Play your course and your card fills in here.</p><button class="primary navy" data-dialog="crew-play">Play a round</button></div>';
    else{
      const chunks=[];for(let i=0;i<rows.length;i+=9)chunks.push(rows.slice(i,i+9));
      const wide=chunks.map((ch,ci)=>'<table class="sc-wide"><tr><th>Hole</th>'+ch.map(r=>'<td>'+r.h.id+'</td>').join('')+(ci===chunks.length-1?'<td class="sc-tot">Total</td>':'')+'</tr><tr><th>Par</th>'+ch.map(r=>'<td>'+r.par+'</td>').join('')+(ci===chunks.length-1?'<td class="sc-tot">'+(done.length?par:'–')+'</td>':'')+'</tr>'+(R.ready?'<tr class="sc-hcp"><th>HCP</th>'+ch.map(r=>'<td>'+(hcpOf(r.h)??'–')+'</td>').join('')+(ci===chunks.length-1?'<td class="sc-tot"></td>':'')+'</tr>':'')+'<tr><th>Strokes</th>'+ch.map(r=>'<td'+(r.live?' class="live" title="In progress"':'')+'>'+(r.live?(r.strokes||'·'):r.strokes)+'</td>').join('')+(ci===chunks.length-1?'<td class="sc-tot">'+(done.length?tot:'–')+'</td>':'')+'</tr></table>').join('');
      const tall='<table class="sc-tall"><thead><tr><th>Hole</th><th>Par</th>'+(R.ready?'<th>HCP</th>':'')+'<th>Strokes</th></tr></thead><tbody>'+rows.map(r=>'<tr'+(r.live?' class="live"':'')+'><td>'+r.h.id+'</td><td>'+r.par+'</td>'+(R.ready?'<td class="sc-hcp">'+(hcpOf(r.h)??'–')+'</td>':'')+'<td>'+(r.live?(r.strokes||'·')+' …':r.strokes)+'</td></tr>').join('')+'</tbody><tfoot><tr><td>Total</td><td>'+par+'</td>'+(R.ready?'<td></td>':'')+'<td>'+tot+'</td></tr></tfoot></table>';
      right='<p class="sc-label">'+label+'</p>'+wide+tall+(relText?'<p class="sc-rel"><span>'+relText+'</span></p>':'');
    }
    const left='<div class="sc-left"><div class="sc-crest"><canvas id="sc-crest" width="64" height="64" aria-hidden="true"></canvas></div><b>'+safe(S.name)+'</b><canvas id="sc-vista" width="120" height="60" aria-hidden="true"></canvas><small>'+safe(A.terrains[S.terrain]?.name||'')+' · '+S.holes.length+' holes</small></div>';
    const bar='<div class="sc-bar"><b>Scorecard</b><button class="sc-opt" data-score-view="round" aria-pressed="'+(scoreView==='round')+'">This round</button><button class="sc-opt" data-score-view="holes" aria-pressed="'+(scoreView==='holes')+'">Hole ratings</button><button class="sc-opt" data-score-view="bests" aria-pressed="'+(scoreView==='bests')+'">Personal bests</button><button class="primary navy" data-dialog="close">Back to course</button></div>';
    return '<div class="sc-card">'+left+'<div class="sc-right">'+right+'</div></div>'+bar;
  }
  function holeRatingsHtml(R){
    const vs=d=>d==null?'–':Math.abs(d)<.05?'E':(d>0?'+':'−')+Math.abs(d).toFixed(1);
    const note=!R.eighteen?'Average score is everyone who has played each hole lately. Hole handicaps rank the holes from hardest (1) to easiest (18) once all 18 holes are open.'
      :(R.settled?'':(R.waiting===1?'One hole has':R.waiting+' holes have')+' fewer than '+R.need+' scores, so their length helps set the handicap for now. ')+'Handicap 1 is the hardest hole against par. Odd numbers are on the front nine, even on the back.'+(R.second&&!R.secondReady?' The second course gets its own handicaps once all 18 of its holes are open.':'');
    const body=R.rows.map(r=>'<tr><td>'+r.id+'</td><td>'+r.par+'</td><td>'+r.yards+'</td><td>'+(r.avg==null?'–':r.avg.toFixed(1))+'</td><td class="'+(r.diff==null?'':r.diff>.05?'hr-over':r.diff<-.05?'hr-under':'')+'">'+vs(r.diff)+'</td><td>'+r.n+'</td><td class="sc-hcp">'+(r.hcp??'–')+'</td></tr>').join('');
    return '<p class="sc-label">Hole ratings</p><div class="hr-wrap"><table class="hr-table"><thead><tr><th>Hole</th><th>Par</th><th>Yards</th><th>Avg score</th><th>Vs par</th><th>Scores</th><th>HCP</th></tr></thead><tbody>'+body+'</tbody></table></div><p class="hr-note">'+note+'</p>';
  }
  function paintScoreArt(){
    const crest=$('#sc-crest');if(crest&&S.logo)window.FairLogo.paint(crest,S);
    const v=$('#sc-vista');if(v&&window.FairVista)window.FairVista.paint(v,S.terrain);
  }
  window.FairUI={
    course(){closeDialog();update()},
    clubhouse(){crewToday()},
    scorecard(){scoreDialog()},
    center(){if(S.round)centerHole()},
    overview(){return !!view.overview},
    current(){return dlg.open&&activeDialog==='club'?'club':dlg.open&&activeDialog==='score'?'score':'course'}
  };
  // The casino (casino.js, casino-panel.js). Its tab shows from a full 18, so there's something to aim for.
  const casinoShown=()=>S.holes.length>=18||G.casino.book.phase!=='locked';
  let casinoHtml='';
  function casinoDialog(note=''){
    casinoHtml=window.FairCasinoPanel.panel(G);
    modal('club','Clubhouse','club',clubTabs('casino')+'<div id="casino-content">'+casinoHtml+'</div><p id="casino-response" role="status" tabindex="-1">'+safe(note)+'</p>');
    dlg.dataset.page='casino';window.FairCasinoPanel.paint(dlg);casinoFloor(dlg);
  }
  // The animated casino floor. It reads the casino's state every frame, so a redrawn panel keeps the same canvas.
  function casinoFloor(root){
    const cv=root.querySelector('[data-cz-floor]');if(!cv||!window.FairCasinoScene)return;
    const plant=A.toolAllowed(S.terrain,'oak')?'oak':kitArt('plant');
    window.FairCasinoScene.mount(cv,()=>{const c=G.casino.book;return {priv:G.casino.private(),dark:!!c.dark,stakes:c.stakes,guests:c.nights?.[0]?.guests||90,plant}});
  }
  function refreshCasino(){
    const html=window.FairCasinoPanel.panel(G),box=dlg.querySelector('#casino-content');if(!box||html===casinoHtml)return;
    const act=document.activeElement?.dataset?.casino,sold=box.querySelector('details')?.open;
    const floor=box.querySelector('[data-cz-floor]');casinoHtml=html;box.innerHTML=html;window.FairCasinoPanel.paint(box);
    const slot=box.querySelector('[data-cz-floor]');if(slot&&floor){floor.setAttribute('aria-label',slot.getAttribute('aria-label'));slot.replaceWith(floor)}else casinoFloor(box);
    if(sold&&box.querySelector('details'))box.querySelector('details').open=true;
    if(act)box.querySelector('[data-casino="'+act+'"]')?.focus({preventScroll:true});
  }
  const czDlg=$('#casino-alert');
  czDlg.addEventListener('cancel',e=>e.preventDefault());
  function openCasinoAlert(){
    const id=G.casino.pending();if(!id)return;
    czDlg.innerHTML=window.FairCasinoPanel.alertHtml(G,id);window.FairCasinoPanel.scene(czDlg.querySelector('.da-scene'),id,G.casino.private());
    if(!czDlg.open)czDlg.showModal();czDlg.scrollTop=0;
    czDlg.querySelector('.da-choice:not([disabled]),.cz-later button')?.focus({preventScroll:true});sound(id==='approved'?'award':'click');
  }
  // Every casino button, in the Clubhouse and on the full-screen decisions.
  function casinoAction(value,alert){
    const K=G.casino,[act,arg]=value.split(':');let error='',said='';
    if(act==='start'){error=K.start(arg);said='The campaign has started.'}
    else if(act==='promise')error=K.promise(arg);
    else if(act==='act'){error=K.act(arg);said='Done. Support went up.'}
    else if(act==='debate')error=K.debate(arg);
    else if(act==='walk'){error=K.walkAway();said='You can come back to it any time.'}
    else if(act==='sign'){error=K.sign(arg==='partner')}
    else if(act==='refill'){error=K.refill();said='The bankroll is full again.'}
    else if(act==='stakes'){error=K.setStakes(arg);said=({low:'Low',medium:'Medium',high:'High'})[arg]+' stakes it is, starting '+(S.night?'tomorrow night.':'tonight.')}
    else if(act==='sell'){error=K.sell();said='Sold.'}
    else if(act==='later')K.clearAlert();
    else if(act==='place'){
      closeDialog();if(view.overview)view.setOverview(false);resetBuild();
      editor.kit='facility';editor.tab='scenery';editor.tool='casino';editor.armed=true;editor.pan=false;editor.brush=1;editor.sheet='closed';editor.kitStep='tools';
      if(K.book.site==='near')view.focusOn(A.HOUSE,1);
      setTip('Tap the course to set the casino down. It covers 5 × 5 tiles, and the outline turns red where it can’t go.');update();return;
    }
    if(alert&&error){const box=czDlg.querySelector('.da-error');box.textContent=error;box.hidden=false;return}
    if(!error){G.save();sound(['sign','start','refill','sell'].includes(act)?'award':'click')}
    if(alert){czDlg.close();if(act==='sign'||act==='debate')casinoDialog(said);update();return}
    refreshCasino();const out=dlg.querySelector('#casino-response');if(out)out.textContent=error||said;update();
  }
  czDlg.addEventListener('click',e=>{const b=e.target.closest('[data-casino]');if(b&&!b.disabled)casinoAction(b.dataset.casino,true)});
  document.addEventListener('click',e=>{if(e.target.closest('[data-open-casino]'))casinoDialog()});
  function clubTabs(current){
    if(crew())return '<div class="club-tabs crew-tabs" role="group" aria-label="Clubhouse sections">'+[['today','Today'],['operations','Operations'],...(window.FairFacilities.any(G)?[['facilities','Facilities']]:[]),['marketing','Marketing'],['feed','CymFeed'],['feedback','Golfer feedback'],['events','Events'],['course-rating','Course rating'],['disaster','Disasters'],...(casinoShown()?[['casino','Casino']]:[])].map(([id,label])=>'<button data-dialog="'+id+'" aria-pressed="'+(current===id)+'"'+(id==='disaster'&&G.disasters.book.active?' class="needs" title="Something needs attention"':'')+'>'+label+(id==='feed'&&current!=='feed'&&G.feed.unread()?' <span class="cf-new">'+G.feed.unread()+'</span>':'')+'</button>').join('')+'</div>'+(current!=='today'?'<button class="cc-back" data-dialog="today">‹ Back to clubhouse</button>':'');
    return '<div class="club-tabs" role="group" aria-label="Clubhouse sections">'+[['course-rating','Course rating'],['feedback','Golfer feedback'],['operations','Club operations'],['marketing','Marketing'],['events','Tournaments'],['disaster','Disasters']].map(([id,label])=>'<button data-dialog="'+id+'" aria-pressed="'+(current===id)+'">'+label+'</button>').join('')+'</div>';
  }
  function refreshDisaster(force=false){
    const mount=$('#incident-content');if(!mount)return;
    const d=G.disasters,inc=d.book.active;
    const stamp=[S.day,inc?.day,inc?.repair?.daysLeft,inc?.deferred,Math.round(inc?.revenueLost||0),
      ...['standard','emergency'].map(id=>S.cash>=(d.quote(id)?.cost||0)),
      ...Object.entries(window.FairDisasters.protection).map(([id,opt])=>[d.book.protection[id],S.cash>=(opt.cost??opt.daily)].join(':'))].join('/');
    if(!force&&incidentStamp===stamp)return;
    const opened=[...mount.querySelectorAll('details[open]')].map(el=>el.id);
    const focused=mount.contains(document.activeElement)?document.activeElement:null;
    const top=dlg.scrollTop;
    mount.innerHTML=window.FairDisasterPanel.build(G,safe);incidentStamp=stamp;mount.querySelectorAll('[data-protect-art]').forEach(c=>{const x=c.getContext('2d');if(c.dataset.protectArt==='guard'){window.FairGuard.card(x,c.width,c.height,S.terrain==='links');return}window.FairArt?.icon(x,c.dataset.protectArt,c.width,c.height);if(c.dataset.protectArt==='fence'){x.imageSmoothingEnabled=false;x.save();x.translate(104,88);x.scale(2,2);window.FairBoar.draw(x,0,0,{pose:'stand',heading:2.2});x.restore()}});
    for(const id of opened)$('#'+id).open=true;
    if(focused){
      const selector=focused.dataset.repair?'[data-repair="'+focused.dataset.repair+'"]':
        focused.dataset.protect?'[data-protect="'+focused.dataset.protect+'"]':
        focused.dataset.dialog?'[data-dialog="'+focused.dataset.dialog+'"]':
        focused.parentElement?.id?'#'+focused.parentElement.id+' > summary':'';
      if(selector)mount.querySelector(selector)?.focus({preventScroll:true});
    }
    dlg.scrollTop=top;
  }
  function disasterDialog(){
    modal('club','Clubhouse','club',clubTabs('disaster')+'<div id="incident-content"></div><p id="incident-response" role="status" tabindex="-1"></p>');
    dlg.dataset.page='disaster';refreshDisaster(true);
  }
  // Full-screen disaster announcement. Real incidents hold the clock until a
  // choice is made; ?disaster-preview=<type> shows one without touching the save.
  const alertDlg=$('#disaster-alert');let alertPreview=null,alertAt=0;
  alertDlg.addEventListener('cancel',e=>e.preventDefault());
  function openDisasterAlert(preview=null){
    const incident=preview||G.disasters.book.active;if(!incident)return;
    alertPreview=preview;
    alertDlg.innerHTML=window.FairDisasterAlert.html(G,incident,!!preview);
    // The picture is the real course, rendered with the damage in place.
    const book=G.disasters.book,real=book.active;
    if(preview)book.active=preview;
    let shot;try{shot=view.snapshot(incident.center,{scale:4.2,width:768})}finally{book.active=real}
    const cv=alertDlg.querySelector('.da-scene');cv.width=shot.width;cv.height=shot.height;cv.getContext('2d').drawImage(shot,0,0);
    if(!alertDlg.open)alertDlg.showModal();
    if(window.FairIncidentStory.has(incident.id,incident))gusOpens();
    else alertDlg.querySelector('.da-choice:not([disabled])')?.focus({preventScroll:true});
    sound('error');
  }
  // Gus's two-moment stories. Focus goes to his line and the buttons wait half a second, so a tap or key meant for the
  // course can't answer for the player.
  // Once an answer lands, the rest of a double tap is dropped instead of reaching the course behind the window.
  function dropTaps(){let until=Infinity;const stop=e=>{if(performance.now()<until){e.stopPropagation();e.preventDefault()}},types=['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','dblclick'];for(const t of types)addEventListener(t,stop,{capture:true,passive:false});requestAnimationFrame(()=>{until=performance.now()+350;setTimeout(()=>{for(const t of types)removeEventListener(t,stop,{capture:true})},400)})}
  function gusOpens(){
    alertAt=performance.now();alertDlg.scrollTop=0;window.FairStory.portrait(alertDlg.querySelector('.gs-say canvas').getContext('2d'));
    alertDlg.querySelector('#da-heading').focus({preventScroll:true});
  }
  function openFollowUp(){
    const incident=G.disasters.book.active;if(!G.disasters.followPending())return;
    view.feedbackSpot=null;alertPreview=null;alertDlg.innerHTML=window.FairIncidentStory.followUp(G,incident);
    const hole=S.holes.find(h=>h.id===incident.hole),far=['event','till'].includes(incident.story.branch),at=far?hole?.tee||incident.center:['short','corner','newpin','clean'].includes(incident.story.branch)?hole.pin:incident.center;
    const shot=view.snapshot(at,{scale:far?3.2:incident.story.branch==='short'||incident.story.branch==='route'?2.8:4.2,width:768}),cv=alertDlg.querySelector('.da-scene');
    cv.width=shot.width;cv.height=shot.height;cv.getContext('2d').drawImage(shot,0,0);
    if(!alertDlg.open)alertDlg.showModal();
    gusOpens();sound('click');
  }
  alertDlg.addEventListener('click',e=>{
    const a=e.target.closest('[data-story-answer]');if(!a||performance.now()-alertAt<500)return;
    const id=a.dataset.storyAnswer,incident=G.disasters.book.active,facts=G.incidentFacts(),error=G.answerIncident(id);
    if(error&&G.disasters.followPending()){const box=alertDlg.querySelector('.da-error');box.textContent=error;box.hidden=false;return}
    dropTaps();alertDlg.close();if(error)return;
    sound('click');setTip(id==='reopen'?window.FairIncidentStory.closing(incident):window.FairIncidentStory.after(id,facts,incident.hole));
    if(!S.round)view.focusOn(!['shorten','postpone','fee','pause'].includes(id)?incident.center:S.holes.find(h=>h.id===incident.hole).tee,1.5);
    update();
  });
  alertDlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-alert-choice]');if(!b||b.disabled)return;
    if(alertDlg.querySelector('.gs')&&performance.now()-alertAt<500)return;
    const mode=b.dataset.alertChoice;
    if(alertPreview){alertDlg.close();alertPreview=null;history.replaceState(null,'',location.pathname);return}
    const error=G.disasters.repair(mode);
    if(error){const box=alertDlg.querySelector('.da-error');box.textContent=error;box.hidden=false;return}
    const gus=!!G.disasters.story();if(gus)dropTaps();
    G.announceDisaster();alertDlg.close();sound('click');
    notify(gus?(mode==='defer'?'Repairs deferred.':mode==='emergency'?'Emergency crew booked.':mode==='standard'?'Standard repair booked.':(t=>t.charAt(0).toUpperCase()+t.slice(1)+'.')(window.FairIncidentStory.record(mode)))+' Gus will report back.':mode==='defer'?'Repairs deferred. You can schedule them any time in the Clubhouse.':mode==='emergency'?'Emergency crew booked. The damage will be fixed by the next opening.':'Standard repairs booked.');
    showIncident();
  });
  // Gus's report after real days away (away.js). The clock holds until the player picks what to do.
  const awDlg=$('#away-alert');
  awDlg.addEventListener('cancel',e=>e.preventDefault());
  function openAway(){
    const v=G.away.view();if(!v)return;
    awDlg.innerHTML=window.FairAway.html(G,v);
    const worst=[...S.holes].sort((a,b)=>G.away.wearOf(b.id)-G.away.wearOf(a.id))[0],at=v.stage>=4?S.holes[0].pin:v.stage?worst.pin:courseCenter();
    const shot=view.snapshot({x:at.x-.8,y:at.y-.8},{scale:v.stage?2.6:1.6,width:768}),cv=awDlg.querySelector('.da-scene');
    cv.width=shot.width;cv.height=shot.height;cv.getContext('2d').drawImage(shot,0,0);
    window.FairStory.portrait(awDlg.querySelector('.aw-gus canvas').getContext('2d'));
    if(!awDlg.open)awDlg.showModal();
    awDlg.scrollTop=0;awDlg.querySelector('[data-away]:not([disabled])')?.focus({preventScroll:true});requestAnimationFrame(()=>awDlg.scrollTop=0);
    sound('click');
  }
  awDlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-away]');if(!b||b.disabled)return;
    const pick=b.dataset.away;
    if(pick==='all'){
      const r=G.away.fix();if(r.error){const box=awDlg.querySelector('.da-error');box.textContent=r.error;box.hidden=false;return}
      G.away.close();awDlg.close();sweep(r.ids,'The course is back in shape. That was '+G.money(r.cost)+'.');return;
    }
    G.away.close();awDlg.close();sound('click');update();
    if(pick==='holes')awayHoles();
    if(pick==='wait')notify('The crew is on it. You can still pay to fix holes any time in Club operations.');
  });
  function awayHoles(){
    modal('repairs','Course repairs','club',window.FairAway.holesHtml(G));
  }
  function fixCourse(ids){
    const r=G.away.fix(ids);if(r.error){notify(r.error);return}
    closeDialog();sweep(r.ids,r.ids.length>1?'The course is back in shape. That was '+G.money(r.cost)+'.':'Hole '+r.ids[0]+' is back in shape. That was '+G.money(r.cost)+'.');
  }
  // A mower drives each hole and the ground comes back behind it.
  function sweep(ids,done){
    const holes=S.holes.filter(h=>ids.includes(h.id)),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish=()=>{for(const h of holes)G.away.mowed(h.id);view.mower=null;view.terrain.invalidate(null);G.away.busy=false;if(S.round)centerHole();update();sound('build');notify(done)};
    if(calm||!holes.length){finish();return}
    if(holes.length===1){const h=holes[0];view.frameHole(h.tee,h.pin)}else view.fit();
    G.away.busy=true;update();
    const each=holes.length===1?1700:Math.max(330,Math.min(750,5200/holes.length));let n=0,start=performance.now();
    const step=now=>{
      if(!G.away.busy)return;
      const h=holes[n];if(!h){finish();return}
      const k=Math.min(1,(now-start)/each),pts=G.away.lineOf(h),lens=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1])),all=lens.reduce((a,b)=>a+b,0);
      let d=k*all,i=0;while(i<lens.length-1&&d>lens[i]){d-=lens[i];i++}
      const a=pts[i],b=pts[i+1],f=lens[i]?d/lens[i]:0;
      view.mower={x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f};
      if(k>=1){const r=G.away.region(h.id);G.away.mowed(h.id);view.terrain.invalidate(r);n++;start=now}
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // Clubhouse controversies, in the disaster alert's layout. A real one holds the clock until a choice is made;
  // ?controversy-preview=<id> shows one with sample numbers and changes nothing.
  const ctDlg=$('#controversy-alert');let ctPreview=null;
  ctDlg.addEventListener('cancel',e=>e.preventDefault());
  function openControversy(preview=null){
    const st=preview?{id:preview}:G.controversy.pending();if(!st)return;
    ctPreview=preview;
    const v=G.controversy.view(st.id,!!preview);
    ctDlg.innerHTML=window.FairControversy.html(G,v,!!preview);
    // Each story has its own little isometric scene (controversy-art.js); fall back to a course snapshot.
    const cv=ctDlg.querySelector('.da-scene');
    if(!window.FairControversyArt?.paint(cv,st.id)){
      const where=v.where||(st.id==='range'&&Object.values(S.props).find(p=>p?.kind==='drivingRange'))||courseCenter();
      let shot;try{shot=view.snapshot(where,{scale:3.2,width:768})}catch(e){shot=null}
      if(shot){cv.width=shot.width;cv.height=shot.height;cv.getContext('2d').drawImage(shot,0,0)}else cv.remove();
    }
    if(!ctDlg.open)ctDlg.showModal();
    ctDlg.scrollTop=0;ctDlg.querySelector('.da-choice:not([disabled])')?.focus({preventScroll:true});
    sound('click');
  }
  ctDlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-contro-choice]');if(!b||b.disabled)return;
    if(ctPreview){ctDlg.close();ctPreview=null;history.replaceState(null,'',location.pathname);return}
    const error=G.controversy.decide(b.dataset.controChoice);
    if(error){const box=ctDlg.querySelector('.da-error');box.textContent=error;box.hidden=false;return}
    ctDlg.close();sound('click');
    notify('Decision made. You’ll see how it went in a few game days, in Messages and the Clubhouse.');
    update();
  });
  // Nine-hole celebration. ?milestone-preview=nine shows it without touching the save.
  const msDlg=$('#milestone-alert');let msPreview=false,stopConfetti=null,callSample=false;
  msDlg.addEventListener('cancel',e=>{e.preventDefault();closeMilestone()});
  function courseCenter(){
    const pts=S.holes.flatMap(h=>[h.tee,h.pin]);if(!pts.length)return {x:0,y:0};
    return {x:pts.reduce((a,p)=>a+p.x,0)/pts.length,y:pts.reduce((a,p)=>a+p.y,0)/pts.length};
  }
  const mcDlg=document.querySelector('#moment-card');let toastBusy=false;
  function openMomentCard(data,preview=false){
    const extra={},B=G.club;
    if(data.id==='firstBusiness'){
      const o=(id,label,note)=>({id,label,price:cash(B.outlets[id].setup),off:S.cash<B.outlets[id].setup,note});
      extra.both=S.holes.length>=7;
      extra.choices=[o('shop','Pro shop','Balls and gloves at check-in. Cheaper to open.'),o('grill','Clubhouse grill','Breakfast now. At nine holes it can send lunch out by drone.')];
    }
    if(data.id==='firstSponsor'){
      // The tee that pays best, asked now so the offer matches today's course.
      const best=S.holes.filter(h=>!B.sponsorAt(h.id)).map(h=>({h,deal:B.sponsorOffer(h)})).sort((a,b)=>b.deal.fee-a.deal.fee)[0];
      if(best)Object.assign(extra,{sponsor:best.deal.name,fee:cash(best.deal.fee),hole:best.h.id,accept:'Sign for '+cash(best.deal.fee)});
    }
    // A passed vote can go straight to picking a spot for the building.
    // Your own hole in one can go straight to CymFeed.
    if(data.id==='ace'&&!preview&&!SIG&&data.hole)extra.accept='Snap it for CymFeed';
    if(data.id==='vote'&&data.passed&&!preview&&crew()&&A.amenities[data.project]&&S.cash>=A.tools[data.project].cost)extra.accept='Pick a spot';
    const answer=pick=>{
      if(preview)history.replaceState(null,'',location.pathname);else G.closeCelebration();
      if(pick&&data.id==='ace'){const h=S.holes.find(h=>h.id===data.hole);window.FairFeedPanel.snap({ace:true,hole:h,at:h?.pin})}
      else if(pick&&data.id==='vote'){if(view.overview)view.setOverview(false);resetBuild();editor.kit='facility';editor.tool=data.project;editor.tab=A.tools[data.project].tab;editor.armed=true;editor.sheet='closed';setTip(buildHint(data.project));sound('click')}
      else if(pick&&!preview){
        const r=data.id==='firstBusiness'?B.openOutlet(pick):B.signSponsor(extra.hole);
        if(r.ok){sound('award');const m=data.id==='firstBusiness'?B.outletName(pick)+' is open for business. Set its price in Club operations.':extra.sponsor+' signed for hole '+extra.hole+'. '+extra.fee+' is in your club funds.';notify(m);setTip(m)}
        else{sound('error');notify(r.error)}
      }
      update()};
    if(data.id==='firstBusiness'&&!preview&&lessons.at==='business'){lessons.business(extra.choices,extra.both,answer);return}
    if(data.id==='firstSponsor'&&!preview&&lessons.at==='money'){lessons.sponsor(extra,answer);return}
    window.FairMoments.card(mcDlg,{...data,...extra,preview},answer);
  }
  let msData=null;
  function previewData(id){
    // A course with fewer than four holes previews a sample hole 4 over the middle of the course.
    const h=S.holes[3]||{id:4,yards:297,par:4};
    if(id==='hole4')return {id,day:S.day,preview:true,hole:h.id,yards:h.yards,par:h.par};
    if(id==='eighteen'){const holes=Array.from({length:18},(_,i)=>({id:i+1,par:S.holes[i]?.par||[4,3,5,4,4,3,4,5,4][i%9]}));return {id,day:S.day,preview:true,yards:6420,par:holes.reduce((a,x)=>a+x.par,0),holes}}
    if(id==='thirtysix'){const holes=Array.from({length:18},(_,i)=>({id:i+19,par:[4,4,3,5,4,3,4,4,5][i%9]}));return {id,day:S.day,preview:true,yards:6610,par:holes.reduce((a,x)=>a+x.par,0),holes}}
    if(id==='rescued')return {id,day:S.day,preview:true,days:41,visits:1630};
    if(id==='whatsnext')return {id,day:S.day,preview:true};
    if(id==='rating100')return {id,day:S.day,preview:true,days:38,visits:Math.max(1240,S.totalVisits||0)};
    return {id:'nine',day:S.day,award:4000,preview:true};
  }
  // Hole 4's grand opening: a card over the live course, after the ribbon cutting.
  const opDlg=document.querySelector('#opening-card');
  opDlg.addEventListener('cancel',e=>{e.preventDefault();closeMilestone('close')});
  function openOpening(data,preview){
    msPreview=preview;msData=data;opDlg.innerHTML=window.FairMilestone.openingHtml(G,data);opDlg.showModal();
    window.FairMilestone.countUp(opDlg);opDlg.querySelector('[data-milestone="play"]').focus({preventScroll:true});sound('award');
    if(!preview)try{window.FairTrack?.hole4('opened')}catch{}
  }
  function openMilestone(preview=false){
    const data=preview?previewData(preview):G.celebrationNow();if(!data)return;
    if(data.id==='hole4'){openOpening(data,!!preview);return}
    msPreview=!!preview;msData=data;
    msDlg.innerHTML=data.id==='nine'?window.FairMilestone.html(G,data):window.FairMilestone.screenHtml(G,data);window.FairIcons.paint(msDlg);
    const shot=view.snapshot(courseCenter(),{scale:data.id==='thirtysix'?.7:data.id==='eighteen'?1.05:1.5,width:768});
    const cv=msDlg.querySelector('.ms-scene');cv.width=shot.width;cv.height=shot.height;cv.getContext('2d').drawImage(shot,0,0);
    if(data.id==='casino'){
      // Opening night: the real course, after dark, around the casino.
      const at=G.casino.prop()||courseCenter(),width=768,night=view.snapshot({x:at.x-1.6,y:at.y-1.6},{scale:2.4,width,marks:[at]});
      window.FairCasinoPanel.nightScene(cv,night,night.marks[0],2.4*night.width/width,G.casino.private()?2:0);
    }
    if(!msDlg.open)msDlg.showModal();
    stopConfetti?.();stopConfetti=window.FairMilestone.animate(msDlg.querySelector('.ms-confetti'),data);
    window.FairMilestone.countUp(msDlg);
    msDlg.querySelector('[data-milestone="close"]')?.focus({preventScroll:true});
    msDlg.scrollTop=0;requestAnimationFrame(()=>msDlg.scrollTop=0);
    sound('build');
  }
  function closeMilestone(next){
    stopConfetti?.();stopConfetti=null;msDlg.close();opDlg.close();
    const data=msData,wasPreview=msPreview;msData=null;callSample=false;
    if(!wasPreview&&['rating100','whatsnext'].includes(data?.id)&&!S.next)G.clubs.choose(null);
    if(!wasPreview&&data?.id==='hole4')try{window.FairTrack?.hole4(next==='play'?'play_chosen':'build_chosen')}catch{}
    if(msPreview){msPreview=false;history.replaceState(null,'',location.pathname)}else G.closeCelebration();
    update();if(next==='operations')operationsDialog();if(next==='casino')casinoDialog();
    if(next==='play'&&!wasPreview&&data&&!G.celebrationPending()){
      if(data.id==='hole4'){const i=S.holes.findIndex(h=>h.id===data.hole);startRound(i<0?3:i,true)}else startRound(data.id==='thirtysix'?18:0,false);
    }
  }
  for(const d of [msDlg,opDlg])d.addEventListener('click',e=>{const b=e.target.closest('[data-milestone]');if(b)closeMilestone(b.dataset.milestone)});
  function showIncident(){
    const incident=G.disasters.book.active;
    if(!incident){disasterDialog();return}
    closeDialog();resetBuild();view.workAt(incident.center);
    view.feedbackSpot={...incident.center,until:performance.now()+11000};
    setTip(incident.story&&!incident.story.answer&&window.FairIncidentStory.going(incident.story.choice)||window.FairDisasters.types[incident.id].headline.replace(/([^.!?])$/,'$1.')+' '+G.disasters.location(incident)+'.');
    el.focus({preventScroll:true});update();
  }
  function refreshCourseScore(){
    const mount=$('#course-score-content');
    if(mount?.score===currentCourseScore())return;
    mount.innerHTML=window.FairCourseScore.build(courseScore);
    mount.score=courseScore;
  }
  function courseScoreDialog(){
    modal('club','Clubhouse','club',clubTabs('course-rating')+'<div id="course-score-content"></div>'+
      '<div class="actions"><button class="secondary" data-dialog="feedback" data-course-reviews>Read golfer reviews</button>'+
      '<button class="secondary" data-dialog="operations">Review club finances</button></div>');
    dlg.dataset.page='course-rating';refreshCourseScore();
  }
  function refreshFeedback(force=false){
    const mount=$('#report-content');if(!mount)return;
    const stamp=[reportHole,reportTopic,G.feedback.book.serial,G.revision,S.fee].join('/');
    if(!force&&reportStamp===stamp)return;
    const focused=mount.contains(document.activeElement)?document.activeElement.dataset:null;
    const topic=focused?.topic,action=focused?.dialog;
    const scrolled=dlg.scrollTop;
    mount.innerHTML=window.FairReport.build(G.feedback.report(reportHole),reportTopic,safe);
    reportStamp=stamp;window.FairIcons.paint(mount);
    if(topic!==undefined)mount.querySelector('[data-topic="'+topic+'"]')?.focus({preventScroll:true});
    else if(action)mount.querySelector('[data-dialog="'+action+'"]')?.focus({preventScroll:true});
    dlg.scrollTop=scrolled;
  }
  function clubDialog(holeId=0){
    reportHole=holeId;reportTopic=null;reportStamp='';
    const options='<option value="0">Whole course</option>'+S.holes.map(h=>'<option value="'+h.id+'"'+(holeId===h.id?' selected':'')+'>Hole '+h.id+' · '+safe(h.name)+'</option>').join('');
    modal('club','Clubhouse','club',clubTabs('feedback')+'<div class="report-scope"><label for="feedback-hole">Course or hole</label><select id="feedback-hole">'+options+'</select></div><div id="report-content"></div>');
    dlg.dataset.page='feedback';refreshFeedback(true);
  }
  function operationsDialog(){
    firstUse('funds','Club funds pay for new holes and upgrades. Green fees and club businesses bring money back in.');
    modal('club','Clubhouse','club',clubTabs('operations')+clubhouse.operations());dlg.dataset.page='operations';
  }
  // Facilities: what each building on the course earns and costs. Tapping one on the map puts it first.
  let facilityFocus=null,facilityHtml='';
  function facilitiesDialog(kind=null){
    facilityFocus=kind;facilityHtml=window.FairFacilities.html(G,kind);
    modal('club','Clubhouse','club',clubTabs('facilities')+'<div id="facilities-content">'+facilityHtml+'</div>');
    dlg.dataset.page='facilities';paintTools(dlg);
  }
  function refreshFacilities(){
    const box=$('#facilities-content'),html=window.FairFacilities.html(G,facilityFocus);if(!box||html===facilityHtml)return;
    const at=document.activeElement,act=box.contains(at)?at.dataset.facilityShow?'show':at.dataset.facilityPick:null,top=dlg.scrollTop;
    facilityHtml=html;box.innerHTML=html;paintTools(box);
    if(act)box.querySelector(act==='show'?'[data-facility-show]':'[data-facility-pick="'+act+'"]')?.focus({preventScroll:true});dlg.scrollTop=top;
  }
  dlg.addEventListener('click',e=>{
    const pick=e.target.closest('[data-facility-pick]');if(pick){tapSound(pick.dataset.facilityPick);facilityFocus=pick.dataset.facilityPick;refreshFacilities();$('#facilities-content .fc')?.scrollIntoView({block:'nearest'});return}
    const buy=e.target.closest('[data-upgrade],[data-polish]');
    if(buy){
      const kind=buy.dataset.upgrade||buy.dataset.polish,done=buy.dataset.upgrade?G.upgrades.start(kind):G.upgrades.polish(kind);
      if(done.error){sound('error');notify(done.error)}
      else{sound(buy.dataset.upgrade?'dig':'award');notify(buy.dataset.upgrade?done.step.name+' under way. '+(done.step.days===1?'It takes a day.':'It takes '+done.step.days+' days.'):G.upgrades.name(kind)+' looks new again.');update();refreshFacilities()}
      return;
    }
    const b=e.target.closest('[data-facility-show]');if(!b)return;
    const p=Object.values(S.props).find(p=>p?.kind===b.dataset.facilityShow);if(!p)return;
    closeDialog();view.workAt(p);el.focus({preventScroll:true});update();
  });
  let marketStamp='';
  function refreshMarketing(force=false){
    const mount=$('#marketing-content');if(!mount)return;
    const stamp=G.marketing.stamp();if(!force&&stamp===marketStamp)return;
    const focus=mount.contains(document.activeElement)?document.activeElement.dataset.campaign:null,top=dlg.scrollTop;
    mount.innerHTML=G.marketing.html(safe);marketStamp=stamp;
    if(focus)mount.querySelector('[data-campaign="'+focus+'"]')?.focus({preventScroll:true});dlg.scrollTop=top;
  }
  function marketingDialog(){
    modal('club','Clubhouse','club',clubTabs('marketing')+'<div id="marketing-content" class="mk"></div>');
    dlg.dataset.page='marketing';refreshMarketing(true);
  }
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-campaign]');if(!b||b.disabled)return;
    const r=G.marketing.launch(b.dataset.campaign);sound(r.error?'error':'build');refreshMarketing(true);
    $('#campaign-response').textContent=r.error||r.name+' starts tomorrow. You paid '+cash(r.cost)+'.';update();
  });
  function refreshEvents(force=false){
    const mount=$('#event-content');if(!mount)return;
    const stamp=clubhouse.eventStamp();if(!force&&stamp===eventStamp)return;
    const focus=mount.contains(document.activeElement)?document.activeElement.id:null,top=dlg.scrollTop;
    mount.innerHTML=clubhouse.tournaments();eventStamp=stamp;window.FairIcons.paint(mount);
    if(focus)document.getElementById(focus)?.focus({preventScroll:true});dlg.scrollTop=top;
  }
  function eventsDialog(){
    modal('club','Clubhouse','club',clubTabs('events')+'<div id="event-content"></div>');
    dlg.dataset.page='events';refreshEvents(true);
  }
  function changeFacility(id,buy){
    const B=G.club,o=B.book.outlets[id],cfg=B.outlets[id];if(!o||!cfg)return;
    const top=dlg.scrollTop;
    const result=buy?B.openOutlet(id):{ok:B.setTrading(id,!o.trading)};
    if(!result.ok){$('#club-response').textContent=result.error||'That change is unavailable.';return}
    operationsDialog();update();
    $('#club-response').textContent=buy?G.club.outletName(id)+' is open for business.':o.trading?G.club.outletName(id)+' has resumed service.':'Service paused. Today’s staffing is already booked.';
    document.getElementById(buy?'price-'+id:'trade-'+id)?.focus({preventScroll:true});dlg.scrollTop=top;sound(buy?'build':'click');
  }
  function scoreDialog(){
    const rows=S.holes.map((h,i)=>'<tr><td><span class="hole-num">'+String(i+1).padStart(2,'0')+'</span>'+safe(h.name)+(G.disasters.closed(h.id)?' <small class="hole-closed">Closed</small>':'')+'</td><td>'+h.par+'</td><td>'+h.yards+'</td><td>'+(S.best[h.id]??'·')+'</td><td><button class="tee-link" data-play="'+i+'" '+(S.round||G.disasters.closed(h.id)?'disabled':'')+' aria-label="Play '+safe(h.name)+'">Play</button> <button class="tee-link" data-redo="'+i+'" '+(G.disasters.book.active?.hole===h.id?'disabled':'')+' aria-label="Reroute '+safe(h.name)+'">Reroute</button></td></tr>').join('');
    const history=S.history.slice(0,4).map(r=>'<div class="feedback-entry">Day '+r.day+' · '+(r.single?'Single hole':r.scores.length+'-hole round')+'<small>'+r.total+' strokes · '+fmtScore(r.total-r.par)+'</small></div>').join('');
    const scoreBody='<h3>'+safe(S.name)+'</h3><p>'+S.holes.length+' holes · Par '+S.holes.reduce((n,h)=>n+h.par,0)+' · '+S.holes.reduce((n,h)=>n+h.yards,0).toLocaleString('en-US')+' yards</p><table class="score-table"><thead><tr><th>Hole</th><th>Par</th><th>Yds</th><th>Best</th><th></th></tr></thead><tbody>'+rows+'</tbody></table><h3>Recent rounds</h3>'+(history||'<p>Your first finished round will appear here.</p>')+(!S.round?'<div class="actions"><button class="primary yellow" data-dialog="full-round">'+ico('teeoff')+'Play a round</button></div>':'');
    if(crew()){modal('score','Scorecard','score',crewScoreBody(scoreBody));paintScoreArt();return}
    modal('score','Scorecard','score',scoreBody);
  }
  function guestDialog(g){
    const h=S.holes[g.hole];if(!h)return;
    const character=window.FairRegulars.get(g);
    modal('guest',safe(g.name),'course','<div class="subhead">'+safe(G.feedback.profile(g).name)+(g.eventId&&G.club.book.active?' · '+safe(G.club.formats[G.club.book.active.kind].name):'')+'</div><h3>“'+safe(G.thought(g).text)+'”</h3>'+(character?'<p>'+safe(character.bio)+'</p><p><button class="primary yellow" data-follow-golfer="'+safe(String(g.id))+'">Follow</button></p>':'')+'<p>'+(g.phase.startsWith('putt')?'On the practice putting green.':g.phase.startsWith('range')?'Warming up before the opening tee.':'Playing hole '+h.id+', '+safe(h.name)+'.')+'</p>'+(g.teeGroupSize?'<p>'+G.formatTime(g.teeTime)+' tee time · '+g.teeGroupSize+' '+(g.teeGroupSize===1?'golfer':'golfers')+'</p>':'')+'<div class="dialog-stats"><div class="dialog-stat"><small>Lie</small><b>'+safe(A.lies[A.material(S,g.ball.x,g.ball.y)]||'Rough')+'</b></div><div class="dialog-stat"><small>Shots on hole</small><b>'+g.swings+'</b></div><div class="dialog-stat"><small>Holes played</small><b>'+g.legs+'</b></div></div><button class="secondary" data-hole-report="'+h.id+'">Read hole feedback</button>');
  }
  // CymFeed (feed.js and feed-panel.js): the page, and Snap a moment from the camera tools, the Menu or a hole in one.
  function feedDialog(){modal('club','Clubhouse','club',clubTabs('feed')+'<div id="feed-content"></div>');dlg.dataset.page='feed';window.FairFeedPanel.open($('#feed-content'),true);feedBadge()}
  function feedBadge(){
    if(!G.feed)return;const n=G.feed.unread(),b=$('#cm-feed b'),p=$('#open-feed');
    if(b){b.hidden=!n;b.textContent=n}
    if(!p||p.dataset.count===String(n))return;
    const more=p.dataset.count!=null&&n>+p.dataset.count,c=p.querySelector('.cf-new');p.dataset.count=n;c.hidden=!n;c.textContent=n>9?'9+':n;
    p.setAttribute('aria-label','Open CymFeed'+(n?', '+n+(n===1?' new post':' new posts'):''));
    if(more){p.classList.remove('buzz');void p.offsetWidth;p.classList.add('buzz')}
  }
  if(!SIG){
    window.FairFeedPanel.setup({G,view,sound,modal:(id,title,body,ready)=>{modal(id,title,'view',body);ready(dlg)},close:closeDialog,clear(){closeDialog();if(view.overview)view.setOverview(false);if(!S.round)resetBuild();update()},club:()=>({...clubLife(),plant:S.terrain==='desert'?'palm':'oak'}),
      followStar(){closeDialog();resetBuild();if(S.paused)G.clock('pause');follow('star');update()},
      posted(){feedDialog();update()},told(text,b){const r=b?.closest('.cf-post')?.querySelector('.cf-acts');if(r){r.querySelector('.cf-told')?.remove();const m=document.createElement('span');m.className='cf-told';m.setAttribute('role','status');m.textContent=text;r.append(m)}else notify(text)}});
    dlg.addEventListener('click',e=>{const box=$('#feed-content');if(box?.contains(e.target))window.FairFeedPanel.click(e,box);else if(activeDialog==='snap')window.FairFeedPanel.composeClick(e)});
    dlg.addEventListener('close',()=>{if(!dlg.open&&window.FairFeedPanel.writing)setTimeout(()=>{if(!dlg.open)window.FairFeedPanel.drop()},0)});
    $('#snap').onclick=()=>window.FairFeedPanel.snap();document.addEventListener('click',e=>{if(e.target.closest('#cm-feed,#open-feed'))feedDialog()});
  }else $('#snap').hidden=true;
  // A star from the helicopter who plays three holes (starvisit.js): the page, and a camera that stays with them.
  function starDialog(){const top=dlg.open&&activeDialog==='starvisit'?dlg.scrollTop:0;modal('starvisit','Visiting stars','trophy',window.FairStarPanel.html(G));window.FairStarPanel.paint(dlg);window.FairStarPhoto.paint(dlg,G,view);dlg.scrollTop=top}
  // Follow: the camera stays with a star ('star') or one of the regulars (their guest id) until it's stopped or dragged.
  let following=false,trail='',lastCut=0;
  const followed=()=>following&&following!=='star'&&following!=='tv'?S.guests.find(g=>g.id===following)||null:null;
  function starSpot(){const g=G.visits.golfer();if(g)return window.FairMotion.guestAt(g,S,G.phaseProgress,view.worldTime)||g;const h=G.venues.helicopter(G.minuteProgress);return h?h.play||!h.vip?h.pad:A.padSpot(S,h.pad):null}
  function followSpot(){if(following==='star')return starSpot();const g=following==='tv'?window.FairBroadcast.director(G,performance.now()):followed();if(g&&following==='tv'&&G.club.book.active?.finale==='watch')return S.holes[g.hole].pin;return g&&(window.FairMotion.guestAt(g,S,G.phaseProgress,view.worldTime)||g)}
  function follow(who){following=who;lastCut=0;const p=who&&followSpot();if(who&&!p){following=false;return}const g=followed();trail=g?.name||'';if(g?.regular)G.tally('follows');if(p){if(view.overview)view.setOverview(false);view.focusOn(p,Math.max(view.zoom,narrow()?2.4:1.5))}sound('click')}
  const followStar=()=>follow(following?false:'star');
  function whereabouts(g){const h=S.holes[g.hole],tee=!g.swings;return g.phase.startsWith('putt')?'On the putting green':g.phase.startsWith('range')?'Warming up on the range':!h?'Just arriving':g.phase==='transfer'?'On the way to hole '+h.id:g.phase==='regroup'?'Finished hole '+h.id:'Hole '+h.id+(tee?', on the tee':', '+g.swings+(g.swings===1?' shot':' shots')+' so far')}
  // Watching the televised open: a strip along the bottom with the golfer, the score and the announcers.
  const tvGolfer=()=>window.FairBroadcast.director(G,performance.now());let tvBar=null,tvStamp='';
  function tvSync(hide){
    const L=window.FairBroadcast.live(S),on=following==='tv'&&!hide,g=on&&tvGolfer(),t=g&&window.FairBroadcast.third(G,g);document.body.classList.toggle('on-air',!!t);
    if(L&&!L.over&&S.seen?.tv!==L.event.id&&!hide&&!S.round){S.seen=S.seen||{};S.seen.tv=L.event.id;G.save();setTip('We’re on television. There’s a blimp over my course and a truck on my grass, and everybody keeps telling me to act natural.')}
    if(!t){if(tvBar)tvBar.hidden=true;tvStamp='';return}
    if(!tvBar){tvBar=document.createElement('div');tvBar.id='tv-bar';tvBar.className='tv-bar';tvBar.setAttribute('role','region');tvBar.setAttribute('aria-label','Live broadcast');tvBar.innerHTML='<i>Live 19</i><div><p class="tv-who"><b></b><em></em><span></span></p><p class="tv-info"></p><p class="tv-say"></p></div>';document.body.append(tvBar)}
    const say=window.FairBroadcast.commentary(G,g,performance.now()),stamp=[t.name,t.par,t.pos,t.info,say?.text].join('|');tvBar.hidden=false;if(stamp===tvStamp)return;tvStamp=stamp;
    tvBar.querySelector('b').textContent=t.name;tvBar.querySelector('em').textContent=t.par;tvBar.querySelector('.tv-who span').textContent=t.pos;tvBar.querySelector('.tv-info').textContent=t.info;tvBar.querySelector('.tv-say').innerHTML=say?'<b>'+safe(say.who)+':</b> '+safe(say.text):'';
  }
  if(!SIG)window.FairFinale.setup({G,update,sound,clear(){closeDialog();resetBuild();if(view.overview)view.setOverview(false)},follow(){follow('tv')},back(){if(view.zoom>2.5)view.focusOn(window.FairBroadcast.podium(G)||{x:10,y:8},2)},look(p){following=false;const t=(S.cameraTurn||0)*Math.PI/2,up=Math.PI*1.25-t,far=narrow()?.9:1.5;view.closeUp({x:p.x+Math.cos(up)*far,y:p.y+Math.sin(up)*far},narrow()?4.2:5.6)},play:id=>window.FairEggs.crowd(id)});
  function finaleSync(now){
    const L=window.FairBroadcast.live(S);if(L&&!crowdAsked){crowdAsked=true;window.FairEggs.crowd()}
    window.FairFinale.frame(now,!document.querySelector('dialog[open]')&&!view.site&&!view.flight&&!S.round&&!editor.hole&&!G.away.pending&&!G.away.busy&&!lessons.open&&!window.FairTour.active()&&!window.FairFeedPanel.snapping,following==='tv'&&!S.round?tvGolfer()?.id:null);
  }
  let crowdAsked=false;
  function starSync(delta){
    if(following){const p=followSpot(),tv=following==='tv',gone=!p&&following!=='star'||S.night;if(tv&&gone&&!S.round&&!G.tv.hold())setTip(S.night?'That’s it for today’s coverage. They’ll pick it up in the morning.':'The broadcast’s over. They’re handing out the trophy by the big board.');if(gone&&trail&&!S.round)setTip(trail+(S.night?' went home with everybody else.':' is done for the day.'));if(!p||S.round||view.overview||editor.hole||view.site||S.night)following=false;else if(tv&&window.FairBroadcast.third(G,tvGolfer())?.cut!==lastCut){lastCut=window.FairBroadcast.third(G,tvGolfer())?.cut;G.club.book.active?.finale==='watch'?view.closeUp(p,narrow()?4:5.6):view.focusOn(p,narrow()?2.3:2)}else view.drift(p,1-Math.exp(-delta*(tv?7:5)));if(!following)trail=''}
    view.followed=followed()?.id??null;
    const fan=followed(),hide=S.night||view.overview||view.site||S.round||editor.hole||S.terrainPending||window.FairTour.active()||lessons.open||document.body.classList.contains('guiding')||!!document.querySelector('dialog[open]'),tv=window.FairBroadcast.live(S);tvSync(hide);
    // An ordinary visitor only gets the chip while you're following, so it can be stopped.
    const heli=following==='star'&&!G.visits.golfer()&&G.visits.status()?.stage!=='landing'?G.venues.helicopter(G.minuteProgress):null;
    window.FairStarPanel.chip({G,following,guest:heli?.star&&!heli.play?{star:heli.star,name:heli.name,text:heli.leaving?'Flying home':heli.vip?'By the helipad':'At the helipad'}:null,golfer:fan&&{g:fan,text:whereabouts(fan)},live:tv&&!tv.over?{text:window.FairBroadcast.leadLine(S,true)}:G.tv?.now()&&!G.tv.now().seen&&{soon:true,text:(w=>w[0].toUpperCase()+w.slice(1))(G.tv.when())+' · '+G.tv.ready()+'/4 ready'},hide,
      onOpen:()=>{sound('click');if($('#star-chip').dataset.stage==='tvsoon')eventsDialog();else starDialog()},onFollow:()=>fan||following==='star'?follow(false):following==='tv'?follow(false):tv&&!tv.over&&!G.visits.golfer()?follow('tv'):followStar(),onClose:()=>{const v=G.visits.book.visit,t=G.tv?.now();if($('#star-chip').dataset.stage==='tvsoon'){if(t)t.seen=true}else if(v)v.seen=true;sound('click');G.save()}});
  }
  function golfersDialog(){
    const where=g=>g.phase.startsWith('putt')?'Putting green':g.phase.startsWith('range')?'Warming up':S.holes[g.hole]?'Hole '+S.holes[g.hole].id:'Arriving';
    const list=(S.night?[]:S.guests).slice().sort((a,b)=>(a.phase.startsWith('putt')||a.phase.startsWith('range')?-1:a.hole)-(b.phase.startsWith('putt')||b.phase.startsWith('range')?-1:b.hole));
    const known=list.filter(g=>window.FairRegulars.get(g)),row=g=>'<button class="golfer-row" data-watch-golfer="'+safe(String(g.id))+'"><span class="gr-name"><b>'+safe(g.name)+'</b><small>“'+safe(G.thought(g).text)+'”</small></span><span class="gr-where">'+where(g)+'</span></button>';
    const rows=list.filter(g=>!known.includes(g)).map(row).join(''),fans=known.map(g=>'<div class="gr-known">'+row(g)+'<button class="primary yellow" data-follow-golfer="'+safe(String(g.id))+'" aria-label="Follow '+safe(g.name)+'">Follow</button></div>').join('');
    modal('golfers','Golfers on the course','guests','<p>'+(S.night?'Everyone’s gone home. The club opens at 8:00 AM.':S.guests.length?S.guests.length+' '+(S.guests.length===1?'golfer is':'golfers are')+' here right now. Tap one to find them on the course.':'Nobody is on the course right now. Golfers arrive through the day once the clock is running.')+'</p>'+(fans?'<h3>Your regulars</h3><div class="golfer-list known">'+fans+'</div>'+(rows?'<h3>Everyone else</h3>':''):'')+(rows?'<div class="golfer-list">'+rows+'</div>':'')+'<div class="actions"><button class="secondary" data-dialog="feedback">Read golfer feedback</button></div>');
  }
  function holeDialog(h){
    modal('hole','Hole '+String(h.id).padStart(2,'0'),'flag','<h3>'+safe(h.name)+'</h3>'+(G.disasters.closed(h.id)?'<p class="hole-closed">Closed for disaster repairs.</p>':'')+'<p>Par '+h.par+' · '+h.yards+' yards</p><p style="margin-top:8px">Your best score: '+(S.best[h.id]?S.best[h.id]+' strokes':'Unplayed')+'</p><div class="actions"><button class="primary yellow" data-play="'+S.holes.indexOf(h)+'" '+(G.disasters.closed(h.id)?'disabled':'')+'>'+ico('teeoff')+'Play this hole</button><button class="secondary" data-redo="'+S.holes.indexOf(h)+'" '+(G.disasters.book.active?.hole===h.id?'disabled':'')+'>Reroute · $350</button><button class="secondary" data-hole-report="'+h.id+'">Read hole feedback</button></div>');
  }
  function resultsDialog(r){
    const rel=r.total-r.par,heading=rel<0?Math.abs(rel)+' under par':rel>0?rel+' over par':'Even par';
    modal('result','Round complete','trophy','<h3>'+heading+'</h3><p>'+r.total+' strokes across '+r.scores.length+' '+(r.scores.length===1?'hole':'holes')+'.</p>'+window.FairSuggest.roundHtml(r)+'<table class="score-table"><thead><tr><th>Hole</th><th>Par</th><th>Strokes</th></tr></thead><tbody>'+r.scores.map(v=>'<tr><td>'+safe(S.holes[v.index].name)+'</td><td>'+v.par+'</td><td>'+v.strokes+'</td></tr>').join('')+'</tbody></table><div class="actions"><button class="primary yellow" data-dialog="close">Back to the course</button><button class="secondary" data-dialog="score">View scorecard</button></div>');window.FairSuggest.paint(dlg);
  }
  function leaveDialog(){
    modal('leave','Leave this round?','flag','<p>Your completed holes keep their best scores. The current round will end here.</p><div class="actions"><button class="primary yellow" data-dialog="close">Keep playing</button><button class="secondary" data-dialog="quit">Leave round</button></div>');
  }
  dlg.addEventListener('click',e=>{
    // The clubhouse and scorecard windows are see-through around their panels, so a click there goes back to the
    // course like the dimmed edge does. The press has to start there too, or letting go of a slider would close it.
    if(dlg.dataset.crew&&!narrow()&&pressed===e.target&&e.target.matches?.('.cc-wrap,.dialog-body,#dialog-content')){closeDialog();return}
    if(e.target===dlg&&pressed===dlg){const r=dlg.getBoundingClientRect();if(!S.terrainPending&&(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom))closeDialog();return}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.suggest){if(!b.disabled)window.FairSuggest.click(b);return}
    if(b.dataset.starHole!=null){if(!b.disabled&&G.visits.setPick(Number(b.dataset.starHole))){sound('click');starDialog()}return}
    if(b.dataset.followGolfer!=null){const g=S.guests.find(o=>String(o.id)===b.dataset.followGolfer);closeDialog();if(g){follow(g.id);view.quoteNext=0}update();return}
    if(b.dataset.starOpen!=null){starDialog();return}
    if(b.dataset.casino){if(!b.disabled)casinoAction(b.dataset.casino,false);return}
    if(b.dataset.watchGolfer!=null){const g=S.guests.find(o=>String(o.id)===b.dataset.watchGolfer);closeDialog();if(g){const pose=window.FairMotion.guestAt(g,S,G.phaseProgress,view.worldTime);view.workAt(pose||g);setTip(g.name+(g.phase.startsWith('putt')?' is on the putting green.':g.phase.startsWith('range')?' is warming up on the range.':' is on hole '+(S.holes[g.hole]?.id??g.hole+1)+'.')+' Tap them for details.')}update();return}
    if(b.dataset.story){storySeen=true;closeDialog();if(window.FairPractice)window.FairPractice.open(()=>terrainPicker());else terrainPicker();return}
    if(b.dataset.terrain){if(G.startTerrain(b.dataset.terrain))afterSetupStep();return}
    if(b.dataset.scoreView){scoreView=b.dataset.scoreView;scoreDialog();return}
    if(b.dataset.difficulty){if(meterStart===null&&!view.flight){G.setDifficulty(b.dataset.difficulty);helpDialog('play');update();dlg.querySelector('[data-difficulty="'+b.dataset.difficulty+'"]')?.focus()}return}
    if(b.dataset.helpTab){showHelp(b.dataset.helpTab);return}
    if(b.dataset.act==='crew-fee'){const f=dlg.querySelector('.cc-fee');f.hidden=!f.hidden;b.setAttribute('aria-expanded',String(!f.hidden));if(!f.hidden)f.querySelector('input:not(:disabled)')?.focus();return}
    if(b.dataset.logo==='again'){G.setLogo(window.FairLogo.newSeed());sound('click');paintLogo();return}
    if(b.dataset.logo==='keep'){G.setLogo(S.logo.seed,true);paintLogo();sound('click');afterSetupStep();return}
    if(b.dataset.nameRandom){const input=$('#club-name-input'),options=clubNames.filter(n=>n!==input.value);input.value=window.FairNames?FairNames.random(S.terrain,input.value):options[Math.floor(Math.random()*options.length)];$('#club-name-error').hidden=true;paintCrestPreview();sound('click');return}
    if(b.dataset.crestAgain){crestSeed=window.FairLogo.newSeed();paintCrestPreview();sound('click');return}
    if(b.dataset.nameSave){saveName();return}
    if(b.dataset.startOver==='ask'){startOverDialog();return}
    if(b.dataset.startOver==='confirm'){G.startOver();return}
    if(b.dataset.repair||b.dataset.protect){
      const error=b.dataset.repair?G.disasters.repair(b.dataset.repair):G.disasters.invest(b.dataset.protect);
      refreshDisaster(true);update();
      const response=$('#incident-response');
      response.textContent=error||(b.dataset.repair==='defer'?'Repairs deferred.':'Club records updated.');
      response.focus({preventScroll:true});return;
    }
    if(b.dataset.charter){if(G.chooseCharter(b.dataset.charter))afterSetupStep();return}
    if(b.dataset.answer){const err=G.decideRequest(b.dataset.request,Number(b.dataset.issued),b.dataset.answer==='yes');notices();update();if(err){const msg=document.createElement('p');msg.setAttribute('role','alert');msg.textContent=err;dlg.querySelector('.actions')?.before(msg)}return}
    if(b.dataset.dialog==='purchase-land'){expandLand();update();return}
    if(b.hasAttribute('data-redo')){newHole(Number(b.dataset.redo));return}
    if(b.dataset.playCourse!=null){startRound(Number(b.dataset.playCourse));return}
    if(b.hasAttribute('data-play')){startRound(Number(b.dataset.play),true);return}
    if(b.hasAttribute('data-topic')){reportTopic=Number(b.dataset.topic);refreshFeedback(true);return}
    if(b.hasAttribute('data-hole-report')){clubDialog(Number(b.dataset.holeReport));return}
    if(b.dataset.assessment){
      const error=G.proposeAssessment(b.dataset.assessmentProject,Number(b.dataset.assessment));
      update();
      const response=$('#assessment-response');
      response.textContent=error||'Ballot open. Votes are counted tomorrow morning.';
      response.focus({preventScroll:true});
      return;
    }
    if(b.dataset.sponsor){
      const id=Number(b.dataset.sponsor),result=G.club.signSponsor(id);
      update();
      $('#sponsor-response').textContent=result.ok?'Sponsorship signed for hole '+id+'. The fee is in your club funds.':result.error;
      $('#sponsor-response').tabIndex=-1;$('#sponsor-response').focus({preventScroll:true});
      if(result.ok)sound('award');
      return;
    }
    if(b.dataset.awayFix){fixCourse(b.dataset.awayFix==='all'?null:[Number(b.dataset.awayFix)]);return}
    if(b.dataset.openOutlet){changeFacility(b.dataset.openOutlet,true);return}
    if(b.dataset.trade){changeFacility(b.dataset.trade,false);return}
    if(b.dataset.result){clubhouse.selectResult(Number(b.dataset.result));refreshEvents(true);return}
    if(b.dataset.messageAction){
      const target=b.dataset.messageAction;
      if(target==='notices')notices();else if(target==='operations')operationsDialog();else if(target==='marketing')marketingDialog();else if(target==='disaster')disasterDialog();else if(target==='casino')casinoDialog();else if(target==='starvisit')starDialog();else clubDialog(Number(target.slice(5)));
      return;
    }
    switch(b.dataset.dialog){
      case 'hire-marshal':{
        const error=G.hireMarshal();operationsDialog();update();
        $('#club-response').textContent=error||'The course marshal is on duty.';
        break;
      }
      case 'hire-super':{
        const error=G.away.hireSuper();if(!error&&G.paceBuilds())G.save();operationsDialog();update();
        $('#club-response').textContent=error||(G.away.book.super?'The superintendent is on staff. New buildings go up 30% faster.':'The superintendent has moved on.');
        break;
      }
      case 'welcome':welcome();break;
      case 'today':crewToday();break;
      case 'casino':casinoDialog();break;
      case 'crew-play':closeDialog();$('#start-round').click();break;
      case 'intro-play':
        if(S.round){closeDialog();centerHole();update()}else startRound(0,true);
        break;
      case 'intro-build':
        closeDialog();view.setOverview(true);newHole();guidedBuild=editor.hole;break;
      case 'events':if(dlg.dataset.page!=='events')eventsDialog();break;
      case 'host-event':{
        const result=clubhouse.host();
        if(!result.ok){notify(result.error);refreshEvents(true);break}
        sound('award');if(result.tv){setTip('Television! In two days! I need to iron the flags.');refreshEvents(true);update();dlg.scrollTop=0;break}
        setTip(G.club.formats[result.event.kind].name+' is in play. Open the leaderboard on the course to follow the field.');
        update();$('#watch-event')?.focus({preventScroll:true});break;
      }
      case 'plan-event':clubhouse.plan();refreshEvents(true);$('#event-format')?.focus({preventScroll:true});break;
      case 'event-resume':if(S.paused)G.clock('pause');update();break;
      case 'watch-event':{
        const g=clubhouse.watching();if(!g)break;
        if(G.club.book.active.kind==='televised'&&!S.night){closeDialog();if(S.paused)G.clock('pause');follow('tv');update();break}
        closeDialog();const pose=window.FairMotion.guestAt(g,S,G.phaseProgress,view.worldTime);
        view.workAt(pose||g);setTip(g.name+' is on hole '+(g.hole+1)+'. Gold markers identify the tournament field.');el.focus({preventScroll:true});update();break;
      }
      case 'show-incident':showIncident();break;
      case 'disaster':if(dlg.dataset.page!=='disaster')disasterDialog();break;
      case 'course-rating':if(dlg.dataset.page!=='course-rating')courseScoreDialog();break;
      case 'feedback':if(dlg.dataset.page!=='feedback')clubDialog(b.hasAttribute('data-course-reviews')?0:reportHole);break;
      case 'operations':if(dlg.dataset.page!=='operations')operationsDialog();break;
      case 'starvisit':starDialog();break;
      case 'feed':if(dlg.dataset.page!=='feed')feedDialog();break;
      case 'facilities':if(dlg.dataset.page!=='facilities')facilitiesDialog();break;
      case 'marketing':if(dlg.dataset.page!=='marketing')marketingDialog();break;
      case 'find-spot':{
        const r=G.feedback.report(reportHole),info=window.FairReport.describe(r,reportTopic??r.priority),p={x:Number(b.dataset.x),y:Number(b.dataset.y)};
        closeDialog();view.workAt(p);view.feedbackSpot={...p,until:performance.now()+11000};
        setTip('Hole '+info.h.id+' · '+info.h.name+'. '+info.action);notify('Hole '+info.h.id+' · '+info.title);el.focus({preventScroll:true});update();break;
      }
      case 'close':closeDialog();break;
      case 'score':scoreDialog();break;
      case 'full-round':playRound();break;
      case 'fee':G.setFee(Number($('#fee').value));$('#fee-response').textContent='Green fee set to '+cash(S.fee)+'.';sound('build');update();break;
      case 'dues':{
        const r=G.setDues(Number($('#dues').value));
        if(r.error){$('#dues-response').textContent=r.error;sound('error');break}
        $('#dues').disabled=b.disabled=true;$('#dues-response').textContent='Dues are now '+cash(r.dues)+', starting tomorrow morning. You can change them again on day '+r.next+'.';
        sound('build');update();break;
      }
      case 'quit':G.stopRound();meterStart=null;view.flight=null;closeDialog();if(SIG){sigSeen=false;view.fit()}else view.reset();update();break;
    }
  });
  dlg.addEventListener('change',e=>{
    const id=e.target.dataset.outletPrice;
    if(id&&G.club.setPrice(id,Number(e.target.value))){$('#club-response').textContent=G.club.outletName(id)+' price set to '+cash(Number(e.target.value))+'.';update();return}
    if(e.target.id==='assessment-project'){clubhouse.selectAssessmentProject(e.target.value);update();return}
    if(e.target.id==='event-format'){clubhouse.selectFormat(e.target.value);refreshEvents(true);return}
    if(e.target.id==='event-fee'){clubhouse.selectFee(Number(e.target.value));refreshEvents(true);return}
    if(e.target.id==='feedback-hole'){reportHole=Number(e.target.value);reportTopic=null;refreshFeedback(true)}
  });
  dlg.addEventListener('input',e=>{
    if(e.target.id==='fee')$('#fee-value').textContent=cash(Number(e.target.value));
    if(e.target.id==='dues'){const v=Number(e.target.value);$('#dues-value').textContent=cash(v);$('#dues-forecast').innerHTML=window.FairDues.forecast(G,v)}
  });
  panel.addEventListener('click',e=>{const b=e.target.closest('[data-kit-scroll]');if(!b)return;const row=b.parentElement.querySelector('.kit-tools');if(row)row.scrollBy({left:+b.dataset.kitScroll*Math.max(120,row.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
  addEventListener('resize',()=>kitScrollSync(0));
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.tab){editor.tab=b.dataset.tab;editor.tool=Object.keys(A.tools).find(k=>A.tools[k].tab===editor.tab&&A.toolAllowed(S.terrain,k));editor.armed=false;update();return}
    if(b.dataset.redoPick!=null){editor.pickReroute=false;editor.pickOpened=false;newHole(Number(b.dataset.redoPick));return}
    if(b.dataset.kit){editor.kit=b.dataset.kit;editor.kitStep='tools';editor.sheet='open';if(editor.armed&&kitOf(editor.tool)!==editor.kit)editor.armed=false;sound('click');update();return}
    if(b.dataset.brush){editor.brush=Number(b.dataset.brush);editor.pan=false;setTip('Brush size is '+editor.brush+' by '+editor.brush+'. You pay only for tiles that change.');update();return}
    if(b.dataset.tool){
      if(editor.armed&&editor.tool===b.dataset.tool){editor.armed=false;setTip('Back to moving around. Click and drag to look at the course.');sound('click');update();return}
      resetBuild();editor.tool=b.dataset.tool;editor.armed=true;if(editor.tool==='mow')editor.brush=3;if(crew()){editor.tab=A.tools[editor.tool].tab;editor.sheet='closed'}setTip(buildHint(editor.tool)+' Click or drag to place it. Press Esc or tap Move around when you\u2019re done.');sound('click');update();return}
    switch(b.dataset.act){
      case 'choose-reroute':if(crew()){if(S.round||G.club.book.active){notify('Finish the round or tournament before rerouting.');break}editor.pickReroute=true;editor.pickOpened=!view.overview;if(!view.overview)$('#property-map').click();setTip('Pick the hole to reroute. Its number matches the green on the map.');update()}else scoreDialog();break;
      case 'cancel-pick':editor.pickReroute=false;if(editor.pickOpened&&view.overview)$('#property-map').click();editor.pickOpened=false;update();break;
      case 'new-hole':newHole();editor.sheet='closed';update();break;
      case 'expand-land':landOffer();break;
      case 'cancel-hole':resetBuild();update();break;
      case 'kit-open':editor.sheet='open';editor.kitStep='cats';update();break;
      case 'kit-close':editor.sheet='closed';update();break;
      case 'kit-back':editor.kitStep='cats';update();break;
      case 'property':$('#property-map').click();break;
      case 'undo':$('#undo').click();break;
      case 'route-undo':editor.routeMsg='';if(editor.pin)editor.pin=null;else if(editor.bend)editor.bend=null;else if(editor.draft)editor.draft=null;sound('click');update();break;
      case 'route-confirm':{const ck=routeCheck();if(!ck)break;if(!ck.ok){sound('error');update();break}commitHole(editor.pin);break}
      case 'move-mode':editor.armed=false;editor.pan=false;setTip('Click and drag to look around. Pick a terrain or scenery item to build.');update();break;
      case 'hole-dogleg':editor.routeMsg='';editor.dogleg=true;editor.bend=null;editor.pin=null;update();break;
      case 'hole-straight':editor.routeMsg='';editor.dogleg=false;editor.bend=null;editor.pin=null;update();break;
      case 'aim-left':case 'aim-right':G.nudgeAim(b.dataset.act==='aim-left'?-1:1);update();panel.querySelector('[data-act="'+b.dataset.act+'"]')?.focus({preventScroll:true});break;
      case 'swing':swing();break;
      case 'advance':stepRound();break;
      case 'leave-round':leaveDialog();break;
    }
  });
  panel.addEventListener('change',e=>{if(e.target.id==='hole-jump'&&e.target.value!==''){
    const h=S.holes[Number(e.target.value)];if(h){view.frameHole(h.tee,h.pin,...G.holeLine(h).slice(1,-1));update()}
  }else if(e.target.id==='swing-mode'&&meterStart===null&&!view.flight){S.swingMode=e.target.value==='three'?'three':'two';G.save();update();if(typed)$('#swing-mode')?.focus({preventScroll:true})}else if(e.target.id==='club-select'){G.setClub(e.target.value);update()}else if(e.target.id==='power'){G.save();if(!typed)e.target.blur()}});
  panel.addEventListener('input',e=>{if(e.target.id==='power'){G.setPower(Number(e.target.value));$('#power-value').textContent=powerLabel();const target=$('#swing-target');if(target)target.style.left=S.round.power+'%';view.draw(performance.now())}});
  $('#nav-course').onclick=()=>{closeDialog();view.reset();update()};$('#nav-club').onclick=courseScoreDialog;$('#read-course-score').onclick=courseScoreDialog;$('#nav-score').onclick=scoreDialog;$('#help').onclick=()=>helpDialog();
  $('#manage-funds').onclick=operationsDialog;$('#see-golfers').onclick=golfersDialog;if($('#cm-golfers'))$('#cm-golfers').onclick=golfersDialog;$('#event-board').onclick=eventsDialog;
  $('#start-round').onclick=()=>playRound();
  $('#course-incident').onclick=disasterDialog;
  $('#sound').onclick=()=>{S.sound=!S.sound;window.FairClubs?.pickSound(S.sound);G.save();sound('click');update()};
  $('#next-tip').onclick=()=>{tipIndex=(tipIndex+1)%tips.length;setTip(tips[tipIndex])};
  const CLOCK_TIP='The clock runs your club day. Pause any time, or speed it up to 2× or 4× when you’re waiting on golfers.';
  $('#pause').onclick=()=>{G.clock('pause');firstUse('clock',CLOCK_TIP);update()};
  document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{G.clock(Number(b.dataset.speed));firstUse('clock',CLOCK_TIP);update()});
  $('#property-map').onclick=()=>{propertyMap();firstUse('map','The property map shows all your land. Tap anywhere on it to fly there.')};
  function zoom(delta,anchor){view.setZoom(view.zoom+delta,anchor);update()}
  function rotate(delta){view.rotate(delta);update()}
  $('#rotate-left').onclick=()=>rotate(-1);$('#rotate-right').onclick=()=>rotate(1);
  $('#zoom-out').onclick=()=>zoom(-.25);$('#zoom-in').onclick=()=>zoom(.25);
  $('#zoom-label').onclick=()=>{view.reset();update()};
  $('#fit').onclick=()=>{view.fit();update()};
  $('#undo').onclick=()=>{notify(G.undo());sound('click');update()};
  $('#grid').onclick=()=>{S.grid=!S.grid;G.save();update();view.draw(performance.now())};
  $('#pan').onclick=()=>{editor.pan=!editor.pan;if(editor.pan)editor.armed=false;if(editor.pan)setTip('Drag the course to look around. Click a golfer to see how the round is going.');update()};
  const cursor=p=>{view.hover=p;view.draw(performance.now())};
  function finishEdit(){
    if(editGroup){G.endEdit(editGroup);mowed(editGroup);editGroup=null;update()}
  }
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==1&&e.button!==2)return;
    e.preventDefault();el.focus({preventScroll:true});el.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(contacts.size===2){finishEdit();const [a,b]=[...contacts.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom:view.zoom,x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};lastPointer=null;return}
    const move=!editor.armed&&!editor.hole&&!S.round&&!view.overview&&!editor.pan&&e.button===0&&!e.shiftKey;
    const pan=e.button!==0||e.shiftKey||editor.pan||move;
    const visitor=!view.overview&&!S.round&&!editor.hole&&e.button===0?view.guestAt(e.clientX,e.clientY,!editor.pan):null;
    lastPointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan,inspect:move,didMove:false,applied:false,visitor};
    const p=view.point(e.clientX,e.clientY);view.hover=p;
    if(!view.overview&&!pan&&!editor.hole&&!S.round){
      editGroup=G.beginEdit();
      if(e.pointerType!=='touch'&&!visitor){onMapPoint(p,editGroup);lastPointer.applied=true}
    }
  });
  el.addEventListener('pointermove',e=>{
    if(contacts.has(e.pointerId))contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&contacts.size>=2){
      if(view.overview)return;
      const [a,b]=[...contacts.values()],x=(a.x+b.x)*.5,y=(a.y+b.y)*.5,r=el.getBoundingClientRect();
      view.pan.x+=x-pinch.x;view.pan.y+=y-pinch.y;pinch.x=x;pinch.y=y;
      view.setZoom(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(10,pinch.distance),{x:x-r.left,y:y-r.top});update();return;
    }
    const p=view.point(e.clientX,e.clientY);view.hover=p;
    if(!lastPointer||lastPointer.id!==e.pointerId)return;
    const q=lastPointer,dx=e.clientX-q.x,dy=e.clientY-q.y;
    if(Math.hypot(e.clientX-q.startX,e.clientY-q.startY)>4)q.didMove=true;
    if(q.didMove)holdOnward();
    if(!view.overview&&q.pan&&q.didMove){following=false;view.pan.x+=dx;view.pan.y+=dy;view.clampPan()}
    else if(editGroup&&q.didMove){
      if(!q.applied){onMapPoint(view.point(q.startX,q.startY),editGroup,true);q.applied=true}
      const len=Math.hypot(dx,dy),steps=Math.min(60,Math.max(1,Math.ceil(len/Math.max(4,view.camera().scale*4))));
      for(let i=1;i<=steps;i++){const t=i/steps;onMapPoint(view.point(q.x+dx*t,q.y+dy*t),editGroup,true)}
    }
    q.x=e.clientX;q.y=e.clientY;
  });
  function release(e,cancel){
    contacts.delete(e.pointerId);
    if(pinch){if(contacts.size<2)pinch=null;lastPointer=null;finishEdit();return}
    const q=lastPointer;if(!q||q.id!==e.pointerId)return;
    if(!cancel&&q.visitor&&!q.didMove)guestDialog(q.visitor);
    else if(!cancel&&q.inspect&&!q.didMove)onMapPoint(view.point(e.clientX,e.clientY),null);
    else if(!cancel&&!q.pan&&!q.applied&&!q.didMove)onMapPoint(view.point(e.clientX,e.clientY),editGroup||G.beginEdit());
    finishEdit();lastPointer=null;if(e.pointerType==='touch')view.hover=null;
  }
  el.addEventListener('pointerup',e=>release(e,false));el.addEventListener('pointercancel',e=>release(e,true));
  el.addEventListener('pointerleave',()=>{if(!lastPointer)view.hover=null});el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{
    if(view.overview)return;
    e.preventDefault();const r=el.getBoundingClientRect();
    if(Math.abs(e.deltaY)>1)zoom(e.deltaY>0?-.1:.1,{x:e.clientX-r.left,y:e.clientY-r.top});
  },{passive:false});
  // Keys for playing a hole. They work wherever the focus is, so dragging the power slider or clicking a
  // button doesn't switch the keyboard off. Returns true when the key was used.
  let typed=false;
  document.addEventListener('pointerdown',()=>{typed=false},true);
  document.addEventListener('click',e=>{if(S.round&&e.detail>0&&!document.querySelector('dialog[open]'))e.target.closest?.('button')?.blur()});
  function roundKey(e,k){
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||window.FairTour?.active?.())return false;
    const t=e.target,tag=t.tagName,go=k===' '||k==='enter',r=S.round;typed=true;
    if(tag==='TEXTAREA'||tag==='INPUT'&&t.type!=='range')return false;
    // A menu picked with the keyboard keeps its own arrows, and a button reached with Tab still answers to Space.
    if(tag==='SELECT'&&(go||k.startsWith('arrow')||k.length===1&&/\d|[a-z]/.test(k)))return false;
    if(go&&tag==='BUTTON'&&!['swing','advance'].includes(t.dataset.act)&&t.matches(':focus-visible'))return false;
    if(k==='escape'&&meterStart===null&&holdOnward()){e.preventDefault();return true}
    if(go){e.preventDefault();if(e.repeat)return true;if(tag==='BUTTON')t.blur();if(r.status==='holed'&&!view.flight){if(G.requests.active!=='school')stepRound()}else swing();return true}
    const aim={arrowleft:-1,a:-1,arrowright:1,d:1}[k],power={arrowup:1,w:1,arrowdown:-1,s:-1}[k],club=A.clubs[Number(k)-1];
    if(!aim&&!power&&!club&&k!=='p'&&k!=='c')return false;
    e.preventDefault();if(meterStart!==null||view.flight||r.status!=='aim'||G.requests.active==='school')return true;
    if(view.overview)centerHole();
    if(tag==='INPUT')t.blur();
    if(aim){for(let i=0;i<(e.shiftKey?5:1);i++)G.nudgeAim(aim)}
    else if(power)G.setPower(r.power+power*(e.shiftKey?5:1));
    else if(k==='p'){const pin=S.holes[r.hole].pin;G.aim(pin.x,pin.y)}
    else if(!e.repeat){const i=club?Number(k)-1:(A.clubs.findIndex(c=>c.id===r.club)+1)%A.clubs.length;G.setClub(A.clubs[i].id)}
    panelRender(true);update();return true;
  }
  document.addEventListener('keydown',e=>{
    if(dlg.open)return;
    const k=e.key.toLowerCase();
    if(S.round&&roundKey(e,k))return;
    if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
    if(k==='escape'){if(meterStart!==null)meterStart=null;else resetBuild();update();return}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key===' '&&(e.target===document.body||e.target===el)){e.preventDefault();if(e.repeat)return;if(S.round)swing();else $('#pause').click();return}
    if(k==='q'||k==='e'){if(!e.repeat&&!view.overview)rotate(k==='q'?-1:1);return}
    if(k==='m'){propertyMap();return}if(k==='g'){$('#grid').click();return}if(k==='h'){$('#pan').click();return}
    if(k==='+'||k==='='){e.preventDefault();zoom(.25);return}if(k==='-'){e.preventDefault();zoom(-.25);return}
    if(e.target!==el)return;
    if(k.startsWith('arrow')){
      e.preventDefault();const r=el.getBoundingClientRect(),p=view.hover||S.round?.ball||view.point(r.left+r.width/2,r.top+r.height/2);
      const offsets={arrowup:[-1,-1],arrowdown:[1,1],arrowleft:[-1,1],arrowright:[1,-1]},d=offsets[k];
      const b=A.bounds,planStep={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]},step=view.overview?planStep[k]:view.worldStep(...d);
      const x=A.clamp(Math.floor(p.x)+.5+step[0],b.minX+.5,b.maxX-.5),y=A.clamp(Math.floor(p.y)+.5+step[1],b.minY+.5,b.maxY-.5);
      const q=view.forScreen({x,y});if(!view.overview&&(q.x<16||q.x>view.width-16||q.y<45||q.y>view.height-20))view.focusOn({x,y});cursor({x,y});
    }else if(k==='enter'){
      e.preventDefault();const group=G.beginEdit(),r=el.getBoundingClientRect();
      const p=view.hover||S.round?.aim||view.point(r.left+r.width/2,r.top+r.height/2);
      onMapPoint(p,group);G.endEdit(group);mowed(group);update();
    }
  });
  window.addEventListener('blur',()=>{finishEdit();lastPointer=null;contacts.clear();pinch=null});
  window.addEventListener('pagehide',()=>{finishEdit();G.save()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){finishEdit();G.save()}else{const r=G.backFromAway();if(r&&!r.quiet)update()}lastClock=performance.now()});
  const sunset=$('#sunset-light');
  let lightingKey='';
  function updateSunset(){
    const late=S.night?A.clamp(1-window.FairNight.past(S)/4,0,1):1,lighting=S.minutes+':'+view.overview+':'+late.toFixed(2);
    if(lightingKey===lighting)return;
    lightingKey=lighting;
    const progress=view.overview?0:A.clamp((S.minutes-990)/89,0,1)*late;
    sunset.style.opacity=String(progress*.88);
    sunset.style.setProperty('--sun-top',(7+progress*19)+'%');
    sunset.style.setProperty('--sun-left',(82+progress*8)+'%');
  }
  lessons.setup({G,view,update,sync:guideSync,sound,tip:t=>setTip(t),notify,score:()=>currentCourseScore(),ratingDialog:()=>courseScoreDialog(),openFeed(){S.seen=S.seen||{};S.seen.cymfeed=1;feedDialog()},openGoals(){$('#objective [data-objectives]')?.click()},
    fullKit(){if(!editor.hole){editor.kitStep='cats';editor.sheet='open'}},
    // From hole 5 the camera starts at the last green, so the short walk is the easy choice.
    editing:()=>editor.hole,addHole(){closeDialog();newHole();editor.sheet='closed';if(editor.hole&&S.holes.length>3)view.workAt(S.holes.at(-1).pin);update()},
    attractions:()=>window.FairCourseScore.attractions(G),tool:()=>view.overview?{kit:'',armed:false}:{kit:editor.kitStep==='tools'||editor.armed?editor.kit:'',armed:editor.armed&&editor.tool},
    putAway(){resetBuild();if(crew()){editor.kitStep='cats';editor.sheet='open'}update()},
    openPlants(){closeDialog();resetBuild();if(view.overview)view.setOverview(false);editor.kit='plant';editor.kitStep='tools';editor.sheet='open';update()},
    arm(kind){closeDialog();resetBuild();if(view.overview)view.setOverview(false);editor.kit='facility';editor.kitStep='tools';editor.tab=A.tools[kind].tab;editor.tool=kind;editor.armed=true;editor.brush=1;editor.sheet='closed';update()},
    look(h,mark){const pts=h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin];view.frameBetween(pts,narrow()?96:124,narrow()?340:260);if(!mark)return;
      // The ring goes on open ground beside the hole, where the job is, not on the fairway.
      const st=G.feedback.survey.holes().find(p=>p.h.id===h.id).stations,props=A.props(S);let spot=null;
      for(let k=0;k<st.length-1&&!spot;k++){
        const i=Math.max(0,Math.min(st.length-2,Math.floor(st.length/2)+(k%2?-1:1)*Math.ceil(k/2))),a=st[i],b=st[i+1],L=Math.hypot(b.x-a.x,b.y-a.y)||1;
        for(const d of [2.6,-2.6,3,-3]){const x=Math.floor(a.x-(b.y-a.y)/L*d)+.5,y=Math.floor(a.y+(b.x-a.x)/L*d)+.5;if(!spot&&A.valid(x,y)&&['rough','fescue','heather'].includes(A.material(S,x,y))&&!props.some(p=>Math.abs(p.x-x)<.6&&Math.abs(p.y-y)<.6))spot={x,y}}
      }
      if(spot)view.feedbackSpot={...spot,until:performance.now()+20000}},
    openRoute(){closeDialog();resetBuild();if(view.overview)view.setOverview(false);editor.kit='route';editor.kitStep='tools';editor.sheet='open';update()}});
  // One bad minute is logged and the game carries on, rather than the whole screen stopping for good.
  function tickClock(delta){try{return G.tick(S.night?delta:delta*lessons.pace*(SIG?1:window.FairFinale.pace()))}catch(e){console.error(e);return false}}
  function frame(now){
    if(!lastClock)lastClock=now;
    const delta=(now-lastClock)/1000;lastClock=now;
    if(!document.hidden&&SIG){
      // Nothing here but golf. The ace card is the one celebration that can open.
      if(G.celebrationPending()&&!view.flight&&!mcDlg.open&&!dlg.open){const now=G.celebrationNow();if(now?.tier==='card')openMomentCard(now)}
      else if(!sigSeen&&!S.round&&!view.flight&&!dlg.open&&!mcDlg.open){sigSeen=true;SIG.intro()}
    }else if(!document.hidden){
      if(G.namePending()&&!dlg.open&&!S.round)nameDialog();
      else if(G.charterPending()&&!dlg.open&&!S.round)charterDialog();
      if(G.away.pending){if(!awDlg.open&&!dlg.open&&!G.logoPending())openAway()}
      else if(G.away.busy);
      else if(view.site);
      else if(G.disasterAlertPending()&&!alertDlg.open&&!G.logoPending())openDisasterAlert();
      else if(G.celebrationPending()&&!lessons.open&&!lessons.first&&!msDlg.open&&!opDlg.open&&!mcDlg.open&&!alertDlg.open&&!G.logoPending()){
        // Cards are small enough to show mid-round (a hole in one, say); full screens wait for the round to end.
        const now=G.celebrationNow();if(now?.tier==='card'){if(!dlg.open)openMomentCard(now)}else if(!S.round)openMilestone();
      }
      // Gus's follow-up on a disaster. It holds the clock, so it opens on its own line, between shots if a round is going.
      if(G.disasters.followPending()&&!alertDlg.open&&meterStart===null&&!view.flight&&!msDlg.open&&!opDlg.open&&!mcDlg.open&&!awDlg.open&&!ctDlg.open&&!czDlg.open&&!view.site&&!G.away.pending&&!G.away.busy&&!G.logoPending())openFollowUp();
      // Gus explains divots the first time a few are in view.
      if(view.divotsSeen>=3&&!S.seen?.divots&&!S.round&&!editor.hole&&!view.overview&&!view.site&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('gus-strip')&&!document.body.classList.contains('guiding')){
        S.seen=S.seen||{};S.seen.divots=1;G.save();setTip('Those scrapes on the fairway are divots, turf that golfers knock loose. About a fifth of them grow back every night.');
      }
      if(!toastBusy&&!view.site&&!awDlg.open&&!G.away.busy&&!msDlg.open&&!opDlg.open&&!mcDlg.open&&!alertDlg.open&&!ctDlg.open&&!G.logoPending()){const t=G.toastNow();if(t?.id==='secondBusiness'&&lessons.on)G.closeToast();else if(t){toastBusy=true;window.FairMoments.toast(t,()=>{toastBusy=false;G.closeToast()})}}
      if(G.casinoPending()&&!czDlg.open&&!ctDlg.open&&!alertDlg.open&&!msDlg.open&&!opDlg.open&&!mcDlg.open&&!awDlg.open&&!dlg.open&&!view.site&&!G.away.pending&&!G.away.busy&&!G.disasterAlertPending()&&!G.celebrationPending()&&!G.controversyPending()&&!G.logoPending()&&!S.round)openCasinoAlert();
      if(!toastBusy&&!S.night&&G.casino.book.morning&&!dlg.open&&!czDlg.open&&!ctDlg.open&&!alertDlg.open&&!msDlg.open&&!mcDlg.open&&!awDlg.open&&!S.round&&!view.overview&&!editor.hole){
        const r=G.casino.seen();if(r&&S.day-r.day<=1){toastBusy=true;window.FairCasinoPanel.morning(G,r,casinoDialog,()=>{toastBusy=false})}
      }
      // On its own, never an else of the toast check: a story holds the clock, so it always has to open.
      if(G.controversyPending()&&!ctDlg.open&&!alertDlg.open&&!msDlg.open&&!opDlg.open&&!mcDlg.open&&!awDlg.open&&!dlg.open&&!view.site&&!G.away.pending&&!G.away.busy&&!G.disasterAlertPending()&&!G.celebrationPending()&&!G.logoPending()&&!S.round)openControversy();
      siteSync();worksSync();
      lessons.frame(now,![dlg,msDlg,opDlg,mcDlg,alertDlg,awDlg,ctDlg,czDlg].some(d=>d.open)&&!view.site&&!S.round&&!S.terrainPending&&!G.namePending()&&!G.logoPending()&&!G.away.pending&&!G.away.busy&&!G.disasterAlertPending()&&!window.FairTour.active()&&!G.charterPending()&&(!G.celebrationPending()||lessons.at==='business'||lessons.first));
      if(openingTip&&lessons.on)openingTip='';
      if(openingTip&&!S.round&&!G.celebrationPending()&&!opDlg.open){setTip(openingTip);openingTip=''}
    }
    if(!document.hidden){
      // Gus's lesson about the first green fee needs golfers, so it never waits for morning.
      if(S.night&&lessons.pace>1&&G.sunrise())update();
      if(activeDialog!=='welcome'&&!lessons.open&&!window.FairTour.active()&&!window.FairFeedPanel.snapping&&tickClock(delta))update();
      if(!SIG){finaleSync(now);starSync(delta);window.FairFeedPanel.develop(!view.moving&&!lastPointer&&!S.round&&!view.overview&&!view.site&&!editor.hole&&!window.FairFeedPanel.snapping,following);if(!S.seen?.cymfeed&&G.feed.unread()>=3&&S.holes.length>=4&&!S.round&&!editor.hole&&!lessons.on&&!document.querySelector('dialog[open]')){S.seen=S.seen||{};S.seen.cymfeed=1;G.save();setTip('The golfers have a feed now. It’s called CymFeed, it’s on the phone up top, and I’ve been told not to read the comments.')}}
      if(!SIG)window.FairNight.card({G,skip:()=>{sound('click');if(G.sunrise())update()},hide:view.overview||view.site||S.round||editor.hole||S.terrainPending||window.FairTour.active()||lessons.open||!!document.querySelector('dialog[open]')});
      if(S.night&&S.guideDone!==undefined&&!S.seen?.night&&!S.round&&!editor.hole&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('guiding'))firstUse('night','We close at six and open at eight. The golfers go home, but you can still build. New work starts in the morning.');
      onwardTick(delta);
      if(meterStart!==null){const dot=$('#meter-dot');if(dot)dot.style.left=(meter(now)*100)+'%'}
      const interval=view.overview||S.paused&&!view.approach?64:1000/30;
      if(now-lastFrame>=interval||view.flight||view.mowing||lastPointer||meterStart!==null){view.draw(now);updateSunset();lastFrame=now}
      if(now-lastSave>6500){G.save();lastSave=now}
    }
    requestAnimationFrame(frame);
  }
  $('#course-name').textContent=S.name;
  paintLogo();
  $('#club-logo').onclick=()=>{if(S.logo&&!S.round&&!SIG)logoDialog()};
  if(S.name&&!SIG)document.title='CymGolf | '+S.name;
  G.save();
  if(SIG){if(S.round){centerHole();sigNote()}else view.fit()}
  else if(S.round){centerHole();setTip('Your round is saved. Pick your line and use the swing meter to continue.')}
  else if(S.landSize>9)setTip('The '+(S.landSize>18?S.landSize+'-hole':S.landSize===18?'full 18-hole':'13-hole')+' property is open. Use the property map to find a hole or scout the next one.');
  else if(S.holes.length===4&&G.celebrationNow()?.id==='hole4'){
    // Reloaded while the crew was working: the hole is built, so show it with its opening card.
    setTip('Hole 4 is ready.');const h=S.holes[3];view.frameBetween(h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin],narrow()?96:124,narrow()?340:260);
  }
  else if(S.holes.length<9)setTip('Next up: build hole '+(S.holes.length+1)+'. Tap Add a hole to pick a tee and a flag.');
  update();
  if(S.rescue&&S.day<3)setTip('Open the menu for the rescue plan. To cut back a hole yourself, pick Mow and drag along it.');
  if(S.terrainPending)storyScreen();
  else if(G.namePending()||G.logoPending()||G.charterPending()||S.welcomePending)afterSetupStep();
  // Preview and local hosts only: ?lab=1 adds the controls for trying the disaster stories (disaster-lab.js), for this tab.
  if(!SIG&&!/(^|\.)cymgolf\.com$/.test(location.hostname)){let on=new URLSearchParams(location.search).has('lab');try{if(on){sessionStorage.removeItem('cymgolf.lab');history.replaceState(null,'',location.pathname)}on=on||!!sessionStorage.getItem('cymgolf.lab')}catch{}
    if(on){const x=document.createElement('script');x.src='disaster-lab.js';document.body.append(x)}}
  {const pv=new URLSearchParams(location.search).get('disaster-preview'),T=window.FairDisasters.types;
    if(pv&&T[pv]){const fake=G.disasters.previewIncident(pv);if(fake)openDisasterAlert(fake)}
    {const id=new URLSearchParams(location.search).get('milestone-preview');if(id==='hole4')previewOpening();else if(['nine','eighteen','rating100','whatsnext','rescued'].includes(id))openMilestone(id)}
    {const id=new URLSearchParams(location.search).get('moment-preview');if(window.FairMoments?.DEFS.includes(id)){
      const sample={id,day:S.day,hole:5,yards:id==='thirteen'?3940:176,strokes:id==='eagle'?3:1,par:5,rating:Number(id.slice(6))||80,net:842,winners:['Rick Alvarez'],name:id==='campaign'?'Local ad':id==='vote'?'the turn bar':id==='repaired'?'':'Club Championship',count:100,members:50,passed:true,yes:9,no:6,amount:id==='award'?5000:3500,short:0,next:57,line:'Golfers went from 48 to 57 a day.',days:7,text:'Serve 25 grill meals this week',names:id==='award'?['Welcome 100 golfers']:'The turn bar',cost:480,...(id==='upgraded'?{name:'Rooftop deck',at:'The turn bar',top:true}:{}),...(id.startsWith('critic')?{gained:id==='critic'?1:0,lost:0,held:2,results:[{kind:'bar',award:'Best Burger at the Turn',mine:82,theirs:71,won:true,had:id!=='critic',club:'The Gilded Goose',says:'The burger arrived before my regrets.'},{kind:'pool',award:'Best Cannonball',mine:58,theirs:64,won:false,had:false,club:'Lake Wobble Golf Club',says:'It needs an upgrade to compete.'}]}:{})};
      if(window.FairMoments.tierOf(id)==='card')openMomentCard(sample,true);else{toastBusy=true;window.FairMoments.toast(sample,()=>{toastBusy=false;history.replaceState(null,'',location.pathname)})}}}
    const cp=new URLSearchParams(location.search).get('controversy-preview');if(cp&&window.FairControversy.ids.includes(cp))openControversy(cp);
    // Preview and local builds only: ?away=<days> pretends the player was gone that long.
    const aw=Number(new URLSearchParams(location.search).get('away'));
    if(aw>0&&!/(^|\.)cymgolf\.com$/.test(location.hostname)){history.replaceState(null,'',location.pathname);G.away.arrive(aw)}
    // Preview and local builds only: ?controversy-start=<id> opens that story for real in this save.
    // Preview and local builds only: ?casino=<ready|debate|approved|rejected> jumps the campaign to that point.
    const cz=new URLSearchParams(location.search).get('casino');
    if(cz&&!/(^|\.)cymgolf\.com$/.test(location.hostname)&&G.casino.force(cz)){history.replaceState(null,'',location.pathname);if(cz==='ready')casinoDialog()}
    // Preview and local builds only: ?star=<id>&verdict=<loved|mixed|not> flies a star in to play right now. &ahead=1 gives two days' notice.
    // Preview and local hosts only: ?feed=open shows CymFeed, ?feed=ace celebrates a hole in one on the third.
    {const q=new URLSearchParams(location.search).get('feed');if(q&&!SIG&&!/(^|\.)cymgolf\.com$/.test(location.hostname)){history.replaceState(null,'',location.pathname);if(q==='open')feedDialog();else if(q==='ace'){const h=S.holes.find(h=>h.par===3)||S.holes[0];view.focusOn(h.pin,1.8);G.celebrate('ace',{hole:h.id,yards:h.yards},{repeat:true})}}}
    {const q=new URLSearchParams(location.search),id=q.get('star');if(id&&!SIG&&!/(^|\.)cymgolf\.com$/.test(location.hostname)){history.replaceState(null,'',location.pathname);const e=G.visits.force(id,q.get('verdict'),!!q.get('ahead'),q.get('back'));if(e)notify(e);else{S.paused=false;const p=Object.values(S.props).find(p=>p?.kind==='helipad');view.focusOn(p,1.4)}update()}}
    const cs=new URLSearchParams(location.search).get('controversy-start');
    if(cs&&!/(^|\.)cymgolf\.com$/.test(location.hostname)&&G.controversy.force(cs)){history.replaceState(null,'',location.pathname)}}
  requestAnimationFrame(frame);
})();
