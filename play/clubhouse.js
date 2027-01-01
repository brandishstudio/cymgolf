(window.FairBuild||={})['clubhouse.js']='sig197';
// The member dues slider, used on the Clubhouse page and in Operations. Rules are in engine.js (setDues).
window.FairDues={
  forecast(G,dues){const cash=n=>G.money(n),n=G.membersAt(dues),now=G.s.charter.dues;
    return (dues===now?'At '+cash(dues)+', membership is heading for about ':'At '+cash(dues)+', membership would settle around ')+'<b>'+n+'</b>, or <b>'+cash(n*dues)+'</b> a day.'},
  html(G){
    const cash=n=>G.money(n),i=G.duesInfo(),off=i.open?'':' disabled';
    return '<div class="dues-line"><label for="dues">Dues per member, per day <output id="dues-value">'+cash(i.dues)+'</output></label><input id="dues" type="range" min="'+i.min+'" max="'+i.max+'" step="1" value="'+i.dues+'"'+off+'>'+
      '<p class="dues-forecast" id="dues-forecast">'+this.forecast(G,i.dues)+'</p><button class="secondary" data-dialog="dues"'+off+'>Save dues</button>'+
      '<p class="dues-note" id="dues-response" role="status">'+(i.open?'Members like steady dues. Once you change them, you wait '+i.wait+' days to do it again.':'You can change dues again on day '+i.next+'.')+'</p></div>'}
};
(() => {
  'use strict';
  const A=window.FairWorld;
  function create(G,safe,ico){
    const s=G.s,B=G.club,book=B.book,cash=G.money;
    let format='invitational',fee=B.formats.invitational.prices[1],planning=false,resultId=null;
    const text=(root,id,value)=>{const el=root.querySelector('#'+id);if(el&&el.textContent!==String(value))el.textContent=value};
    const span=(id,value)=>/^club-(cash|income|upkeep)$/.test(id)?'<b id="'+id+'" class="tiles money" data-tiles="'+safe(value)+'">'+[...String(value)].map(c=>'<i'+(/[.,]/.test(c)?' class="thin"':'')+'>'+c+'</i>').join('')+'</b>':'<b id="'+id+'">'+safe(value)+'</b>';
    function facility(id){
      const cfg=B.outlets[id],o=book.outlets[id],name=B.outletName?B.outletName(id):cfg.name,desc=B.outletDescription?B.outletDescription(id):cfg.description;
      if(!B.outletOpen(id))return '<article class="facility"><h3>'+name+'</h3><p>'+desc+'</p><b>'+B.outletLock(id)+' · '+s.holes.length+' open</b></article>';
      const blocked=B.outletBlock(id);
      if(blocked)return '<article class="facility"><h3>'+name+'</h3><p>'+desc+'</p><b>'+blocked+'</b></article>';
      const head='<header><span class="retail-icon">'+ico(cfg.icon)+'</span><div><h3>'+name+'</h3><small>'+(o.owned?(o.trading?'Open today':'Service paused'):'Available to open')+'</small></div></header>';
      const rates='<p class="facility-cost">'+(cfg.supply?cash(cfg.supply)+' '+cfg.costName+(id==='atm'?' per withdrawal · ':' per sale · '):'')+cash(cfg.wages)+' '+(id==='atm'?'servicing':id==='caddie'?'caddie pay':'staffing')+' per open day</p>';
      if(!o.owned)return '<article class="facility">'+head+'<p>'+desc+'</p>'+rates+'<button class="secondary buy-facility" data-open-outlet="'+id+'" id="open-'+id+'" '+(s.cash<cfg.setup?'disabled':'')+'>'+ (id==='cart'?'Hire Maya':id==='atm'?'Install the ATM':'Open '+name.toLowerCase())+' · '+cash(cfg.setup)+'</button></article>';
      const capacity=id==='caddie'?'<p id="caddie-capacity">'+B.activeCaddies()+' / '+cfg.capacity+' caddies out</p>':id==='rental'?'<p id="rental-capacity">'+B.activeRentals()+' / '+cfg.capacity+' carts out</p>':
        id==='lessons'?'<p id="lesson-capacity">'+o.todayUnits+' / '+cfg.capacity+' lessons booked today</p>':'';
      const prices=cfg.prices.map(price=>'<option value="'+price+'" '+(o.price===price?'selected':'')+'>'+cash(price)+'</option>').join('');
      return '<article class="facility">'+head+'<p>'+desc+'</p>'+rates+'<div class="retail-price"><label for="price-'+id+'">'+(cfg.priceLabel||cfg.unit+' price')+'</label><select id="price-'+id+'" data-outlet-price="'+id+'">'+prices+'</select></div>'+
        capacity+'<div class="retail-line"><span>Sales today</span>'+span('sales-'+id,cash(book.today[id]))+'</div><div class="retail-line"><span>'+(id==='atm'?'Withdrawals':'Orders')+' today</span>'+span('orders-'+id,o.todayUnits)+'</div><div class="retail-line" title="After fit-out, supplies and staffing paid to date"><span>Lifetime net</span>'+span('net-'+id,cash(B.netToDate(id)))+'</div>'+
        '<button class="plain-link" data-trade="'+id+'" id="trade-'+id+'">'+(o.trading?'Pause service':'Resume service')+'</button></article>';
    }
    function journal(){
      const entries=s.log.slice(0,5).map(m=>'<div class="feedback-entry">'+safe(m.text)+'<small>'+safe(m.name)+'</small></div>').join('');
      const last=s.finished[0];
      return (last?'<p>Last day closed at '+cash(last.income-last.expenses)+' net.</p>':'')+(entries||'<p>Club updates appear here as the day progresses.</p>');
    }
    function sponsorRows(){
      if(!B.sponsorsOpen())return '<p>Your first tee sponsor comes calling at six holes.</p>';
      const free=B.sponsorFree();
      return '<div class="facility-grid">'+s.holes.map(hole=>{
        const active=B.sponsorAt(hole.id),deal=active||B.sponsorOffer(hole);
        return '<article class="facility"><h4>Hole '+hole.id+' · '+safe(hole.name)+'</h4><p>'+safe(deal.name)+' · '+cash(deal.fee)+'</p>'+
          (active?'<p>Active through day '+(deal.until-1)+'</p>':!free?'<p>One sponsor at a time until nine holes</p>':'<button class="secondary" data-sponsor="'+hole.id+'">Accept seven-day deal</button>')+'</article>';
      }).join('')+'</div>';
    }
    // The superintendent keeps the course in shape while the owner is away.
    function superCard(){
      const a=G.away,R=a.RULES,on=a.book.super;
      return '<article class="facility"><h3>Superintendent</h3><p>Runs the crew when you’re not here. The course holds up about three days longer, then wears down 40% slower, and catch-up work goes twice as fast. New facilities, snack huts and restrooms also go up 30% faster.</p>'+
        (on?'<p>On staff. '+cash(R.superWages)+' per day</p><button class="secondary" data-dialog="hire-super">Let go</button>':
          B.unlocked()?'<button class="secondary" id="hire-super" data-dialog="hire-super"'+(s.cash<R.superCost?' disabled':'')+'>Hire superintendent · '+cash(R.superCost)+'</button><p>'+cash(R.superWages)+' per day</p>':'<p>Opens at nine holes</p>')+'</article>';
    }
    function repairs(){return G.away.worn().length?'<section class="feedback-entry" id="away-repairs"><h3>Course repairs</h3>'+window.FairAway.holesHtml(G)+'</section>':''}
    function marshalCard(){
      return '<article class="facility"><h3>Course marshal</h3><p>Monitors tee backups, nudges slow groups, and waves faster groups through at a safe tee.</p>'+
        (G.marshal.hired?'<p id="marshal-status">'+safe(G.marshal.status)+'</p><p>'+cash(G.marshalWages)+' per day</p>':
          B.unlocked()?'<button class="secondary" id="hire-marshal" data-dialog="hire-marshal">Hire marshal · '+cash(G.marshalCost)+'</button><p>'+cash(G.marshalWages)+' per day</p>':'<p>Opens at nine holes</p>')+'</article>';
    }
    const memberCharge=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
    let selectedProject='land';
    function selectAssessmentProject(id){selectedProject=id}
    function assessmentPanel(){
      const {active,last,nextDay}=G.assessments;
      const lastName=last?.name?' · '+safe(last.name):'';
      const result=last?'<p><b>Last vote'+lastName+'</b> · '+(last.cancelled?'Cancelled. The project was completed before the vote.':
        cash(last.amount)+' '+(last.passed?'passed':'failed')+' · '+last.yes+' yes, '+last.no+' no.')+'</p>':'';
      const projects=G.assessmentProjects();
      const funded=projects.filter(p=>G.projectFunds(p.id)>0).map(p=>safe(p.name)+' '+cash(G.projectFunds(p.id)));
      const reserves=funded.length?'<p><b>Raised by assessment</b> · '+funded.join(' · ')+'. The money is in club funds, and later votes only ask for the rest.</p>':'';
      if(active){
        return '<p><b>'+cash(active.amount)+' vote open'+(active.name?' · '+safe(active.name):'')+'</b> · '+active.members+' eligible members. Results on day '+active.closeDay+'.</p>'+result+reserves;
      }
      if(s.day<nextDay)return result+reserves+'<p>Next proposal available on day '+nextDay+'.</p>';
      const project=projects.find(p=>p.id===selectedProject)||projects[0];
      const select='<label for="assessment-project">Project</label> <select id="assessment-project">'+projects.map(p=>
        '<option value="'+p.id+'" '+(p===project?'selected':'')+'>'+safe(p.name)+(p.complete?' · Complete':p.eligible?'':' · Locked')+'</option>').join('')+'</select>';
      let details='<p>Project cost <b>'+cash(project.cost)+'</b></p>';
      if(project.complete)details+='<p>This project is already complete.</p>';
      else if(!project.eligible)details+='<p>Unlock with '+safe(project.requirement)+'.</p>';
      else{
        const amounts=G.assessmentOptions(project.id);
        if(!amounts.length)details+='<p>This project is fully funded.</p>';
        else{
          const {satisfaction,reason}=G.assessmentSupport(project.id,amounts[0]);
          details+='<p>Member satisfaction <b>'+satisfaction.toFixed(1)+' / 5</b>. '+safe(reason)+'</p>';
          const options=amounts.map(amount=>{
            const estimate=G.assessmentSupport(project.id,amount);
            return '<article class="facility"><h4>'+cash(amount)+'</h4><p>About '+memberCharge.format(estimate.perMember)+' per member</p><p>'+Math.round(estimate.support*100)+'% estimated support</p>'+
              '<button class="secondary" data-assessment="'+amount+'" data-assessment-project="'+project.id+'" aria-label="Call vote for '+cash(amount)+' for '+safe(project.name)+'">Call vote</button></article>';
          }).join('');
          details+='<div class="facility-grid">'+options+'</div>';
        }
      }
      return result+reserves+select+details;
    }
    // Clubhouse controversies: what was decided, and how it went three days later.
    function stories(){
      const list=G.controversy?.log?.()||[];if(!list.length)return '';
      return '<section class="feedback-entry club-stories"><h3>Club stories</h3>'+list.map(x=>'<article><h4>'+safe(x.kicker)+'</h4><p><b>Day '+x.day+':</b> '+safe(x.choice||'')+'</p>'+
        (x.report?x.report.lines.map(l=>'<p>'+safe(l)+'</p>').join(''):'<p class="muted">Results on day '+x.due+'.</p>')+'</article>').join('')+'</section>';
    }
    function venueTakings(){
      return window.FairFacilities.any(G)?'<p><button class="secondary" data-dialog="facilities">See what each facility earns</button></p>':'';
    }
    function operations(){
      const amenities='<section><h3>Course amenities</h3><p>Unlock these in Scenery with golfer arrivals or private members. The bigger ones open with a full 18. Income rises with golfer reviews, and most of it follows daily visits or membership, whichever is higher. Limits apply per building.</p>'+venueTakings()+'<div class="feedback-entry">'+Object.entries(A.amenities).map(([id,a])=>{
        const status=G.amenityStatus(id);
        if(a.campaign)return '<p><b>'+a.name+'</b> · '+(status.owned?'Built':'The stretch goal')+'<br>'+(status.owned?'See the Casino section of the Clubhouse':status.next)+'.</p>';
        return '<p><b>'+a.name+'</b> · '+(status.site?'Under construction. '+G.buildLeft(status.site).long:status.owned?'Built':status.unlocked?'Available in Scenery':'Locked')+'<br>'+status.progress+'<br>Build '+cash(a.cost)+', '+G.buildTime(id)+' days · Upkeep '+cash(a.upkeep)+'/day · '+(a.venue?(a.capacity?'Up to '+a.most+'/day':a.most):'Up to '+cash(a.capacity*a.rate)+'/day gross')+'</p>';
      }).join('')+'</div></section>';
      const fees=s.charter?.mode==='private'?'<section class="green-fees"><h3>Private membership</h3><p><b>'+s.charter.members+'</b> members pay '+cash(s.charter.dues)+' each per game day. Collected today '+cash(book.today.dues)+'.</p>'+window.FairDues.html(G)+'<p>Foursomes tee off on a seven-minute schedule when there’s room. Membership adjusts daily with the club rating. Private service adds $120 to daily upkeep. Members expect better scenery and cart paths.</p></section>':'<section class="green-fees"><h3>Green fee</h3>'+(G.lowered()?'<p><b>Golfers pay '+cash(G.incidentFacts().cut)+' until hole '+G.disasters.book.active.hole+' reopens.</b> It follows the fee you set here.</p>':'')+'<p>Every 12 minutes, up to four golfers can book a tee time. Higher green fees can mean fewer seats sold.</p>'+(G.growing()?'<p class="fair-fee">Golfers expect to pay about '+cash(G.fairFee())+' for '+s.holes.length+' holes. Each new hole up to nine raises that.</p>':'')+'<div class="fee-line"><label><span class="field-row"><span>Per golfer</span><span id="fee-value">'+cash(s.fee)+'</span></span><input id="fee" type="range" min="8" max="100" step="1" value="'+s.fee+'" aria-label="Green fee per golfer"></label><button class="secondary" data-dialog="fee">Set fee</button></div><p id="fee-response" aria-live="polite"></p></section>';
      const ledger='<section class="receipts"><h3>Today’s takings</h3><dl>'+Object.entries(B.receiptNames).filter(([k])=>!(B.links()&&k==='rental'&&!book.outlets.rental.owned)).map(([k])=>'<div><dt>'+B.receiptLabel(k)+'</dt><dd id="receipt-'+k+'">'+cash(book.today[k])+'</dd></div>').join('')+'</dl><small>Other income includes awards, refunds and earlier unitemized receipts.</small><p>Disaster repairs today '+span('disaster-expenses',cash(s.disasterRepairExpenses||0))+'</p></section>';
      return '<div class="ops-heading"><h3>'+ (s.charter?.mode==='private'?'Private club':s.charter?.mode==='public'?'Public course':'Club operations')+'</h3><span>Day <b id="club-day">'+s.day+'</b> · <b id="club-visits">'+s.visits+'</b> visits today</span></div>'+
        '<div class="dialog-stats"><div class="dialog-stat"><small>Club funds</small>'+span('club-cash',cash(s.cash))+'</div><div class="dialog-stat"><small>Today’s income</small>'+span('club-income',cash(s.income))+'</div><div class="dialog-stat"><small>Daily upkeep</small>'+span('club-upkeep',cash(G.upkeep()))+'</div></div>'+repairs()+window.FairOpsCharts.render(G)+
        '<div class="facility-grid">'+facility('cart')+facility('shop')+facility('atm')+facility('grill')+facility('drone')+(B.links()?facility('caddie')+(B.book.outlets.rental.owned?facility('rental'):''):facility('rental'))+facility('lessons')+marshalCard()+superCard()+'</div><p class="retail-response" id="club-response" role="status"></p><div class="ops-bottom">'+fees+ledger+'</div>'+
        (s.charter.mode==='private'?'<section class="feedback-entry"><h3>Member assessments</h3><p>Choose a project and ask members to help pay for it. A majority must vote yes. Approved funds go straight into club funds.</p><p id="assessment-response" role="status" tabindex="-1"></p><div id="assessment-panel">'+assessmentPanel()+'</div></section>':'')+
        '<details class="club-journal"><summary>Tee box sponsorships</summary><p>Get paid upfront for seven days of signage. Busier holes earn more. Crowding nearby tees with signs can lower scenery reviews.</p><p id="sponsor-response" role="status"></p><div id="sponsor-offers">'+sponsorRows()+'</div></details>'+
        stories()+        amenities+'<details class="club-journal"><summary>Club journal</summary><p class="ops-snacks">Lifetime on-course snack sales '+span('snack-sales',cash(s.soldSnacks||0))+'</p><div id="ops-journal">'+journal()+'</div></details>';
    }
    let lastJournal=null;
    function updateOperations(root){
      window.FairOpsCharts.update(G,root);
      text(root,'club-day',s.day);text(root,'club-visits',s.visits);for(const [id,v] of [['club-cash',s.cash],['club-income',s.income],['club-upkeep',G.upkeep()]]){const el=root.querySelector('#'+id);if(el)window.FairBoard.set(el,cash(v))}
      const assessment=root.querySelector('#assessment-panel');
      if(assessment){
        const html=assessmentPanel();
        if(assessment.innerHTML!==html&&assessment.dataset.panel!==html){
          const focused=document.activeElement;
          assessment.innerHTML=html;assessment.dataset.panel=html;
          if(focused?.id==='assessment-project')assessment.querySelector('#assessment-project')?.focus({preventScroll:true});
        }
      }
      text(root,'marshal-status',G.marshal.status);
      const hire=root.querySelector('#hire-marshal');if(hire)hire.disabled=s.cash<G.marshalCost;
      const sup=root.querySelector('#hire-super');if(sup)sup.disabled=s.cash<G.away.RULES.superCost;
      text(root,'caddie-capacity',B.activeCaddies()+' / '+B.outlets.caddie.capacity+' caddies out');
      text(root,'rental-capacity',B.activeRentals()+' / '+B.outlets.rental.capacity+' carts out');
      text(root,'lesson-capacity',book.outlets.lessons.todayUnits+' / '+B.outlets.lessons.capacity+' lessons booked today');
      const offers=root.querySelector('#sponsor-offers');
      if(offers?.parentElement.open){
        const rows=sponsorRows();
        if(offers.dataset.rows!==rows){offers.innerHTML=rows;offers.dataset.rows=rows}
      }
      text(root,'snack-sales',cash(s.soldSnacks||0));text(root,'disaster-expenses',cash(s.disasterRepairExpenses||0));
      for(const id of Object.keys(B.receiptNames))text(root,'receipt-'+id,cash(book.today[id]));
      for(const [id,o] of Object.entries(book.outlets)){
        const buy=root.querySelector('#open-'+id);if(buy)buy.disabled=s.cash<B.outlets[id].setup;
        text(root,'sales-'+id,cash(book.today[id]));text(root,'orders-'+id,o.todayUnits);text(root,'net-'+id,cash(B.netToDate(id)));
      }
      if(lastJournal!==s.log[0]){lastJournal=s.log[0];const box=root.querySelector('#ops-journal');if(box)box.innerHTML=journal()}
    }
    function selectFormat(kind){if(!Object.hasOwn(B.formats,kind))return;format=kind;fee=B.formats[kind].prices[1]}
    function selectFee(price){if(B.formats[format].prices.includes(price))fee=price}
    function plan(){resultId=null;planning=true}
    function selectResult(id){if(book.history.some(e=>e.id===id)){resultId=id;planning=false}}
    function host(){const result=B.host(format,fee);if(result.ok){planning=false;resultId=null;if(result.tv)selectFormat('championship')}return result}
    function displayed(){
      if(book.active)return book.active;
      if(resultId)return book.history.find(e=>e.id===resultId);
      if(!planning&&book.history[0]?.endDay===s.day)return book.history[0];
      return null;
    }
    function eventStamp(){
      const event=displayed();if(event)return [event.id,event.scoresPosted,event.endDay||0,s.paused].join('/');
      const q=B.quote(format,fee);
      return ['plan',book.tv?book.tv.day+':'+G.tv.tasks().map(t=>t.done+t.how).join():'',format,fee,s.day,q.low,q.high,q.reason,book.history[0]?.id||0].join('/');
    }
    function pastEvents(){
      if(!book.history.length)return '';
      return '<section class="event-history"><h3>Past tournaments</h3>'+book.history.map(e=>'<button id="past-'+e.id+'" data-result="'+e.id+'"><span>'+safe(B.formats[e.kind].name)+' <small>· Day '+e.endDay+'</small></span><b>'+cash(B.eventNet(e))+' net</b></button>').join('')+'</section>';
    }
    // The televised open, once it's booked: when it is and what the network would like done first.
    function ahead(){
      if(!book.tv)return '';const T=G.tv,list=T.tasks(),each=cash(T.RULES.each);
      return '<section class="tv-prep"><div class="tv-prep-top"><h3>Televised open '+T.when()+'</h3><b>'+T.ready()+' of '+list.length+' ready</b></div><p>'+(book.tv.day-s.day>1?'The trucks get here the day before. ':book.tv.day>s.day?'Channel 19 is setting up now. ':'')+'The field tees off at 9:00 AM on day '+book.tv.day+', and '+(G.splitCourses()?'the first course':'the course')+' is closed to everyone else until it’s over. Each job below adds '+each+' to the broadcast fee.</p><ul>'+list.map(t=>'<li class="'+(t.done?'done':'')+'"><i aria-hidden="true">'+(t.done?'✓':'')+'</i><span><b>'+safe(t.text)+(t.done?' <em>Done</em>':'')+'</b><small>'+(t.done?'Worth '+each+'.':safe(t.how))+'</small></span></li>').join('')+'</ul></section>';
    }
    function planner(){
      const f=B.formats[format],q=B.quote(format,fee);
      const options=Object.entries(B.formats).filter(([,item])=>item.prices.length).map(([id,item])=>'<option value="'+id+'" '+(id===format?'selected':'')+'>'+item.name+' · '+item.holes+' holes</option>').join('');
      const prices=f.prices.map(p=>'<option value="'+p+'" '+(p===fee?'selected':'')+'>'+cash(p)+'</option>').join('');
      return ahead()+'<div class="meet-title"><span class="meet-icon">'+ico('trophy')+'</span><div><h3>'+(book.tv?'Other tournaments':'Host a tournament')+'</h3><p>Golfers play your course for the prize purse. You set the entry fee.</p></div></div>'+
        '<div class="event-columns"><section class="event-options"><div class="event-field"><label for="event-format">Tournament</label><select id="event-format">'+options+'</select></div><div class="event-field"><label for="event-fee">Entry per golfer</label><select id="event-fee">'+prices+'</select></div><p>Stroke play on holes 1 to '+f.holes+'. Up to '+f.capacity+' golfers start on different tees. Course reputation and the entry fee affect turnout.</p></section>'+
        '<section class="event-budget"><h3>Event budget</h3><dl><div><dt>Expected field</dt><dd>'+q.low+'–'+q.high+' golfers</dd></div><div><dt>Entry fees</dt><dd>'+cash(q.low*fee)+' to '+cash(q.high*fee)+'</dd></div>'+(f.tv?'<div><dt>Broadcast fee</dt><dd>'+cash(q.tv)+'</dd></div>':'')+'<div><dt>Hosting costs</dt><dd>'+cash(f.hosting)+'</dd></div><div><dt>Prize purse</dt><dd>'+cash(f.purse)+'</dd></div><div class="event-total"><dt>Projected net</dt><dd>'+cash(q.lowNet)+' to '+cash(q.highNet)+'</dd></div></dl></section></div>'+
        '<div class="booking-foot"><p>'+safe(q.reason||((f.tv?'The broadcast fee rises with your course rating, and grandstand tickets are on top. ':'Break even with '+q.breakEven+' entries. ')+(f.tv?'It tees off two days after you book it. Hosting and purse are paid now.':'Hosting and purse are paid when the field registers.')))+'</p><button class="primary yellow" id="host-event" data-dialog="host-event" '+(q.reason?'disabled':'')+'>'+ico('trophy')+(f.tv?'Book for ':'Host for ')+cash(q.cost)+'</button></div>'+pastEvents();
    }
    function board(event){
      const done=!!event.endDay,f=B.formats[event.kind],ranked=B.leaders(event),winners=done?B.winners(event):[];
      let last=null,rank=0;
      const rows=ranked.map((r,i)=>{
        const thru=r.cards.length,diff=r.strokes-r.par;
        if(last!==diff)rank=i+1;last=diff;
        const tied=thru>0&&ranked.some(o=>o!==r&&o.cards.length&&o.strokes-o.par===diff);
        const rankText=thru?((tied?'T':'')+rank):'·',relative=!thru?'·':diff===0?'E':diff>0?'+'+diff:String(diff);
        return '<tr'+(done&&rank===1?' class="winning-row"':'')+'><td>'+rankText+'</td><th scope="row">'+safe(r.name)+'</th><td>'+(done?'F':thru||('Tee '+r.start))+'</td><td>'+relative+'</td><td>'+(thru?r.strokes:'·')+'</td>'+(done?'<td>'+cash(r.prize||0)+'</td>':'')+'</tr>';
      }).join('');
      let subtitle=event.finished+' of '+event.field.length+' golfers have finished. '+(s.paused?'The course clock is paused.':'Scores update when a golfer finishes a hole.');
      if(done)subtitle=winners.join(' and ')+(winners.length===1?' won the ':' tied for first and share the ')+cash(event.purse)+' purse.';
      return '<div class="meet-title"><span class="meet-icon">'+ico('trophy')+'</span><div><small>'+(done?'Final results · Day '+event.endDay:'Live leaderboard · Day '+event.day)+'</small><h3>'+f.name+'</h3><p>'+safe(subtitle)+'</p></div></div>'+
        '<div class="event-totals"><div><small>Entry fees</small><b>'+cash(event.entries)+'</b></div>'+(event.tv?'<div><small>TV and tickets</small><b>'+cash(event.tv+event.gate)+'</b></div>':'')+'<div><small>Hosting and purse</small><b>'+cash(event.hosting+event.purse)+'</b></div><div><small>Event net</small><b>'+cash(B.eventNet(event))+'</b></div></div>'+
        '<table class="leaderboard"><thead><tr><th>Pos</th><th>Golfer</th><th>Thru</th><th>To par</th><th>Strokes</th>'+(done?'<th>Prize</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table>'+
        (done?'<div class="actions"><button id="plan-event" class="secondary" data-dialog="plan-event">Plan next tournament</button></div>':'<div class="board-foot"><small>Play carries over if the course closes for the day.</small><div class="actions">'+(s.paused?'<button class="secondary" data-dialog="event-resume" id="event-resume">Resume play</button>':'')+'<button class="secondary" data-dialog="watch-event" id="watch-event">'+(event.kind==='televised'?'Watch the broadcast':'Watch on course')+'</button></div></div>');
    }
    function tournaments(){const e=displayed();return e?board(e):planner()}
    function watching(){
      const event=book.active;if(!event)return null;
      const row=B.leaders(event).find(r=>r.cards.length<event.holes);
      return row?s.guests.find(g=>g.id===row.guest&&g.eventId===event.id):null;
    }
    return {operations,updateOperations,selectAssessmentProject,selectFormat,selectFee,plan,selectResult,host,tournaments,eventStamp,watching};
  }
  window.FairClubhouse=Object.freeze({create});
})();
