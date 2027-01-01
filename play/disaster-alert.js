(window.FairBuild||={})['disaster-alert.js']='sig169';
/* Full-screen disaster announcement. When a disaster starts, the clock holds
   (G.disasterAlertPending) until the player picks emergency repair, standard
   repair or defer. The picture is a snapshot of the real course view, centered
   on the damage (view.snapshot in view.js), so it matches the game exactly. */
(() => {
  'use strict';
  // Data for the announcement. For a real incident it reads the live quotes;
  // for a preview it estimates them the same way without touching the save.
  function details(G,incident,preview){
    const def=window.FairDisasters.types[incident.id],d=G.disasters;
    let emergency,standard;
    if(preview){
      const est=Math.round(def.cost*(incident.severity==='Major'?1.7:1)/10)*10;
      emergency={cost:Math.round(est*1.65/10)*10,covered:0,days:1};standard={cost:est,covered:0,days:incident.days};
    }else{emergency=d.quote('emergency');standard=d.quote('standard')}
    const closed=incident.closures?.length;
    return {def,emergency,standard,where:preview?'Hole '+incident.hole+' · '+incident.holeName+' · '+def.area:d.location(incident),
      status:closed?'Hole '+incident.hole+' is closed until it is repaired. Groups skip it.':'The hole stays open with temporary conditions until it is repaired.'};
  }
  function html(G,incident,preview){
    if(window.FairIncidentStory.has(incident.id,incident))return window.FairIncidentStory.announce(G,incident,preview,details(G,incident,preview));
    const money=G.money,{def,emergency,standard,where,status}=details(G,incident,preview),cash=G.s.cash;
    const card=(mode,title,plan,when)=>{
      const short=!preview&&cash<plan.cost;
      return '<button class="da-choice da-'+mode+'" data-alert-choice="'+mode+'"'+(short?' disabled':'')+'><b>'+title+'</b><span class="da-price">'+money(plan.cost)+'</span>'+
        '<small>'+when+(plan.covered?' · Insurance pays '+money(plan.covered):'')+'</small>'+(short?'<em>Need '+money(plan.cost-cash)+' more</em>':'')+'</button>';
    };
    return '<div class="da-banner"><span class="da-flash">Breaking</span> Day '+incident.day+' · '+G.formatTime(incident.minute)+(preview?' · Preview':'')+'</div>'+
      '<canvas class="da-scene" role="img" aria-label="The damage on the course"></canvas>'+
      '<div class="da-body"><div class="da-tag'+(incident.severity==='Major'?' da-major':'')+'">'+incident.severity+' · '+def.name+'</div>'+
      '<h2 id="da-heading">'+def.headline+'</h2><p class="da-where">'+where+'</p><p>'+def.text+'</p><p class="da-impact">'+def.impact+(/closed/i.test(def.impact)?'':' '+status)+'</p>'+
      '<h3 class="da-ask">What should the grounds crew do?</h3><div class="da-choices">'+
      card('emergency','Emergency repair',emergency,'Fixed by tomorrow’s opening')+
      card('standard','Standard repair',standard,standard.days+' game days')+
      '<button class="da-choice da-defer" data-alert-choice="defer"><b>Defer for now</b><span class="da-price">$0 now</span><small>Damage stays. Schedule repairs later in the Clubhouse.</small></button>'+
      '</div><p class="da-note">'+(preview?'This is a preview. Nothing changes in your game.':'The game is paused until you decide.')+'</p><p class="da-error" role="alert" hidden></p></div>';
  }
  window.FairDisasterAlert=Object.freeze({html});
})();
