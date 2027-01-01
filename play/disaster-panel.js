(window.FairBuild||={})['disaster-panel.js']='sig174';
(() => {
  'use strict';
  const {types,protection,count}=window.FairDisasters;
  function build(game,safe){
    const d=game.disasters,incident=d.book.active,cash=game.money;
    let main='<section class="incident-summary"><h3>No active incidents</h3><p>When damage is found, the groundskeeper will text you here and mark the affected area on the course.</p></section>';
    if(incident){
      const def=types[incident.id];
      const status=incident.closures.length?'Hole '+incident.hole+' is closed. Groups skip it and tournament bookings wait until it reopens.':'The hole stays open with temporary playing conditions.';
      const intro='<div class="incident-meta">Day '+incident.day+' · '+game.formatTime(incident.minute)+' · '+incident.severity+'</div><h3>'+def.headline+'</h3><p><b>'+safe(d.location(incident))+'</b></p>'+
        (incident.story&&incident.id!=='sinkhole'?'<p>'+def.text+'</p>'+(incident.closures.length?'<p>Hole '+incident.hole+' is closed. Groups skip it.</p>':''):incident.filled?'<p>The hole is filled and the sod is down. Hole '+incident.hole+' stays closed for now.</p>':'<p>'+def.text+'</p><p>'+def.impact+' '+status+'</p>')+(window.FairIncidentStory.status(game,incident)?'<p><b>'+safe(window.FairIncidentStory.status(game,incident))+'</b></p>':'')+
        '<p>Estimated revenue lost so far <b>'+cash(incident.revenueLost)+'</b></p>'+
        '<button class="secondary" data-dialog="show-incident">Show damage on course</button>';
      const choices=['emergency','standard'].map(id=>{
        const plan=d.quote(id);
        return '<article><h4>'+(id==='emergency'?'Emergency repairs':'Standard repairs')+'</h4>'+
          '<p><b>'+cash(plan.cost)+'</b> · '+(id==='emergency'?'Ready at next opening':count(plan.days,'game day'))+'</p>'+
          (plan.covered?'<p>Insurance pays '+cash(plan.covered)+'.</p>':'')+
          '<button class="secondary" data-repair="'+id+'" '+(game.s.cash<plan.cost?'disabled':'')+'>Schedule repairs</button></article>';
      }).join('');
      const repair=incident.repair;
      const progress=repair?'<div class="incident-progress"><h4>'+(incident.story&&incident.id!=='sinkhole'?'The crew’s progress':repair.mode==='emergency'?'Emergency crew on site':'Standard repairs in progress')+'</h4><p>'+
        (incident.story&&incident.id!=='sinkhole'?(repair.daysLeft>0?'Finished on day '+(game.s.day+repair.daysLeft)+' at 8:00 AM':'Finished'):incident.filled?'Filled and sodded on day '+incident.filled:(incident.story&&!incident.story.answer?'Ready':incident.closures.length?'Reopens':'Repairs finish')+' on day '+(game.s.day+repair.daysLeft)+' at 8:00 AM')+'. '+cash(repair.cost)+' paid.</p>'+
        '<progress max="'+repair.days+'" value="'+(repair.days-repair.daysLeft)+'" aria-label="Repair progress"></progress></div>':
        '<div class="incident-choices">'+choices+'<article><h4>Defer repairs</h4><p>$0 now. Damage and any closure stay in effect.</p>'+
        '<button class="secondary" data-repair="defer" '+(incident.deferred?'disabled':'')+'>'+(incident.deferred?'Repairs deferred':'Defer for now')+'</button></article></div>';
      main='<section class="incident-summary">'+intro+progress+'</section>';
    }
    const defenses=Object.entries(protection).map(([id,option])=>{
      const on=d.book.protection[id]!==undefined,afford=game.s.cash>=(option.cost??option.daily);
      const price=option.daily?cash(option.daily)+' per game day':cash(option.cost)+' once';
      return '<article>'+'<canvas class="protect-art" data-protect-art="'+({insurance:'policy',gate:'gate',camera:'securityCam',patrol:'guard',drainage:'drain',fence:'fence'}[id]||id)+'" width="160" height="100" aria-hidden="true"></canvas>'+'<h4>'+option.name+'</h4><p>'+option.detail+'</p><p><b>'+price+'</b>'+(on?' · Active':'')+'</p>'+
        '<button class="secondary" data-protect="'+id+'" '+((on&&!option.daily)||(!on&&!afford)?'disabled':'')+'>'+
        (on?(option.daily?'Cancel plan':'Installed'):option.daily?'Start plan':'Install')+'</button></article>';
    }).join('');
    const history=d.book.history.map(event=>'<tr><td>Day '+event.day+'<br>Hole '+event.hole+' · '+safe(event.holeName)+'</td><td>'+
      types[event.id].name+'<br>'+event.severity+(event.story?'<br><small>'+[event.story.choice,event.story.answer].filter(Boolean).map(x=>window.FairIncidentStory.record(x,game.s.charter?.mode==='private')).join(', then ')+'</small>':'')+'</td><td>'+cash(event.expense)+(event.covered?'<br>'+cash(event.covered)+' covered':'')+'</td><td>'+
      count(event.recovery,'day')+'</td><td>'+cash(event.revenueLost)+'</td></tr>').join('');
    const protectionOpen='<details id="incident-protection"><summary>Insurance and prevention</summary><p>Protection reduces risk. Insurance is based on coverage in force when an incident starts.</p><div class="incident-defenses">'+defenses+'</div></details>';
    const log='<details id="incident-history"><summary>Disaster history</summary>'+
      (history?'<div class="incident-table"><table class="score-table"><thead><tr><th scope="col">Discovered</th><th scope="col">Incident</th><th scope="col">Repairs paid</th><th scope="col">Recovery</th><th scope="col">Est. revenue lost</th></tr></thead><tbody>'+history+'</tbody></table></div><p>Lost revenue is estimated from recent golf and on-course sales. Membership dues are excluded.</p>':'<p>Completed incidents will appear here.</p>')+'</details>';
    return main+protectionOpen+log;
  }
  window.FairDisasterPanel={build};
})();
