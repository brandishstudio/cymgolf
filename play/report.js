(window.FairBuild||={})['report.js']='sig9003';
/* The clubhouse notebook. All quotes and counts come from saved hole reviews. */
(() => {
  'use strict';
  const G=window.FairGame,F=window.FairFeedback,A=window.FairWorld;
  const percent=n=>Math.round(n*100)+'%',yd=n=>F.yards(n).toLocaleString('en-US')+' yd';
  const rating=n=>n===null?'<span class="unrated" aria-label="Awaiting feedback">·</span>':F.stars(n).toFixed(1);
  const sum=(rows,key)=>rows.reduce((v,r)=>v+(r.notes[key]||0),0);
  const plural=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
  const holeName=h=>'Hole '+h.id+' · '+h.name;
  function describe(report,index){
    const key=F.topics[index].key;
    const site=key==='snacks'?G.feedback.survey.snackSite(report.holeId):null;
    const votes=new Map();
    for(const r of report.recent)if(r.scores[index]!==null){
      const row=votes.get(r.hole)||{sum:0,count:0};row.sum+=r.scores[index];row.count++;votes.set(r.hole,row);
    }
    function priority(item){
      const row=votes.get(item.plan.h.id);if(!row)return item.scores[index];
      const weight=.55*row.count/(row.count+3);
      return item.scores[index]*(1-weight)+row.sum/row.count*weight;
    }
    const low=report.plans.reduce((a,b)=>priority(a)<=priority(b)?a:b);
    const plan=(site&&report.plans.find(x=>x.plan.h.id===site.hole)?.plan)||low.plan;
    const h=plan.h,reviews=report.recent.filter(r=>r.hole===h.id);
    let title='',fact='',action='',evidence='',point=plan.mid;
    if(key==='layout'){
      point=h.tee;
      const walked=reviews.filter(r=>r.notes.transfer>0),actualWalk=walked.length?sum(walked,'transfer')/walked.length:0;
      const prev=h.id===1?'the clubhouse':'the previous green';
      fact='The next tee is '+yd(plan.walk)+' from '+prev+'.';
      if(plan.crossings.length){
        title='Separate the lines of play';fact='This fairway crosses '+plan.crossings.map(id=>'hole '+id).join(' and ')+'.';
        action='Give the crossing fairways separate landing areas. For the next hole, trace both shot lines on the property map before setting the tee.';
        point=plan.crossPoint||plan.mid;
      }else if(plan.parRun){
        title='Give the next hole a different look';fact='Three consecutive holes have the same par and come within 45 yards of this length.';
        action='Try a shorter par 3 or a longer two-shot hole in the next stretch.';
      }else if(plan.walk>7||(walked.length>=2&&actualWalk>8)){
        title='Shorten the trip to the tee';action='Connect the previous green to this tee with a continuous cart path. Route future tees closer to the green golfers just left.';
        point={x:(plan.incoming.x+h.tee.x)/2,y:(plan.incoming.y+h.tee.y)/2};
      }else{
        title='This stretch flows well';action='Keep the walk from this green to the following tee short when adding new holes.';
      }
      if(walked.length)evidence='Golfers actually traveled '+yd(actualWalk)+' on average to reach this tee.';
    }else if(key==='snacks'){
      title=site?'A better place for a snack hut':plan.snackGap>18?'Bring food closer to the route':'Snack stops cover this stretch';
      fact='By this green, golfers can travel up to '+yd(plan.snackGap)+' without passing a reachable hut.';
      action=site?'Put a hut at the marked spot. It catches hungry golfers on the route and gives them a chance to spend $3.':
        plan.snackGap>18?'Look for dry land just off the route where a golfer from the previous green can reach the counter.':'Check later holes for longer gaps before buying another hut.';
      point=site||plan.foodPoint;
      const wanted=reviews.filter(r=>r.notes.foodDue);
      if(wanted.length)evidence='Golfers wanted a snack on '+plural(wanted.length,'visit')+' and bought one on '+wanted.filter(r=>r.notes.bought).length+'.';
    }else if(key==='paths'){
      point=plan.link?.nodes[Math.floor(plan.link.nodes.length/2)]||{x:(plan.incoming.x+h.tee.x)/2,y:(plan.incoming.y+h.tee.y)/2};
      title=plan.share>=.55?'A connected ride to the tee':plan.link?'Close the gaps near the tee':'Connect the green and the tee';
      fact=plan.link?'A continuous path covers '+percent(plan.share)+' of this transfer.':'There is no connected cart path between the two ends of this transfer.';
      action=plan.share>=.55?'This link serves golfers well. Keep the entrances open as you add trees and hazards.':'Lay a continuous strip of cart path on dry ground from near the last green to this tee.';
      if(h.id===1&&plan.share<.55)action='Lay a continuous strip of cart path from the clubhouse entrance to the first tee.';
      const traveled=sum(reviews,'transfer');if(traveled>.1)evidence='On their way to this tee, golfers spent '+percent(Math.min(1,sum(reviews,'paved')/traveled))+' of their travel distance on pavement.';
    }else if(key==='trees'){
      const lastHit=[...reviews].reverse().find(r=>r.notes.clipSpot&&G.feedback.survey.treeAt(r.notes.clipSpot));
      point=lastHit?.notes.clipSpot||plan.treeSpot||plan.mid;
      if(lastHit){
        title='A tree is catching shots';fact='A golfer clipped the marked tree during play. The center is crowded along '+percent(plan.blocked)+' of the planned line.';
        action='Try clearing this tree and watch the next few groups. Trees on the edges can still frame the fairway.';
      }else if(plan.blocked>.09){
        title='Open up the line of play';fact='Trees crowd the center on '+percent(plan.blocked)+' of the sampled shot line.';action='Clear a tree from the marked line first. Keep trees out on the flanks to frame the hole.';
      }else if(plan.framed>.35){
        title='The trees frame the hole';fact='Edge trees frame '+percent(plan.framed)+' of the hole. The center is open along '+percent(1-plan.blocked)+' of the shot line.';action='Keep the landing area clear when adding scenery.';
      }else{
        title='There’s room for trees on the edges';fact=percent(1-plan.blocked)+' of the sampled shot line has room down the middle.';action='Plant a few trees two or three tiles off the fairway center to frame the approach.';
      }
      if(reviews.length)evidence=plural(sum(reviews,'clips'),'shot')+' clipped a tree in '+plural(reviews.length,'recent visit')+' to this hole.';
    }else if(key==='challenge'){
      point=plan.hardSpot||plan.mid;
      const newer=reviews.filter(r=>r.group===0),skilled=reviews.filter(r=>r.group===2);
      const toughForNew=newer.length>=2&&newer.filter(r=>r.notes.challenge==='hard').length>newer.length/2;
      const easyForSkilled=skilled.length>=2&&skilled.filter(r=>r.notes.challenge==='easy').length>skilled.length/2;
      if(toughForNew&&easyForSkilled){
        title='Give the two groups different ways in';action='Leave one generous landing area. Guard the shorter line to the pin with a bunker so experienced golfers have a reason to take it on.';
      }else if(plan.forced>.17||plan.difficulty>68||toughForNew){
        title='Give golfers a safer landing area';action='Open a strip of fairway around the main trouble so newer golfers can play for position.';
      }else if(plan.choices<.23||plan.difficulty<39||easyForSkilled){
        title='Give the bold golfer a decision';action='Place a bunker off one side of the landing area. Leave room on the other side for the safer shot.';
      }else{
        title='This hole gives golfers options';action='Keep the safer side open. More skilled players can take on the hazard for a better approach.';
      }
      fact=percent(plan.choices)+' of the hole offers a choice between trouble and a playable side. '+percent(plan.forced)+' has fewer than two clear landing lanes.';
      const full=reviews.filter(r=>r.notes.full),d=reviews.map(r=>r.notes.challenge);if(d.length)evidence=d.filter(v=>v==='easy').length+' found it too easy, '+d.filter(v=>v==='fair').length+' about right, and '+d.filter(v=>v==='hard').length+' too hard.';
      if(full.length)evidence+=' Full-hole scores averaged '+(sum(full,'strokes')/full.length).toFixed(1)+' strokes on this par '+h.par+'.';
    }else{
      title=low.scores[index]<64?'Revisit the green fee':'The green fee fits the course';
      fact='The current green fee is '+G.money(G.s.fee)+' for '+plural(G.s.holes.length,'hole')+'.';
      action=low.scores[index]<64?'Try a lower fee, then watch what newly admitted golfers say after playing.':'Compare what golfers paid with how they rated the round before raising the fee.';
      const paid=report.recent.filter(r=>r.notes.fee!==null);
      if(paid.length)evidence='The fees recorded in these reviews averaged '+G.money(sum(paid,'fee')/paid.length)+'.';
    }
    return {key,h,point,title,fact,action,evidence};
  }
  function voices(report,safe){
    if(!report.recent.length)return '';
    const ordered=[...report.recent].reverse(),items=[ordered[0]];
    const another=ordered.find(r=>r.guest!==items[0].guest&&r.reason!==items[0].reason);if(another)items.push(another);
    return '<section class="field-voices"><h3>Heard on the course</h3><div>'+items.map(r=>
      '<figure><blockquote>“'+safe([G.feedback.quote(r),G.feedback.landmarkQuote(r)].filter(Boolean).join(' '))+'”</blockquote><figcaption>'+safe(r.name)+' · '+safe(F.groups[r.group].name)+' · Hole '+r.hole+'</figcaption></figure>'
    ).join('')+'</div></section>';
  }
  function styles(report){
    const prefs=['Prefers a forgiving landing','Enjoys a little strategy','Looks for risk and reward'];
    return '<div class="golfer-styles">'+F.groups.map((p,i)=>{
      const rows=report.recent.filter(r=>r.group===i),easy=rows.filter(r=>r.notes.challenge==='easy').length,hard=rows.filter(r=>r.notes.challenge==='hard').length;
      const counts=[easy,rows.length-easy-hard,hard],opinions=['Too easy','About right','Too hard'];
      const max=Math.max(...counts),leaders=opinions.filter((_,n)=>counts[n]===max);
      return '<div><b>'+p.name+'</b><span>'+(rows.length?(leaders.length===1?leaders[0]:'Mixed reviews')+' · '+plural(rows.length,'review'):prefs[i])+'</span></div>';
    }).join('')+'</div>';
  }
  function build(report,selected,safe){
    const index=selected??report.priority,info=describe(report,index),hasVotes=report.recent.length>0;
    const n=report.recent.length,scope=report.holeId?'this hole':'the course';
    const summary=hasVotes?(n===report.window?'Latest ':'')+plural(n,'hole review')+' from '+plural(report.people,'golfer')+'. Each golfer has an equal say.':'Based on the current layout. Golfer reviews appear as they finish holes.';
    const trend=report.trend===null?'':report.trend===0?'Steady':(report.trend>0?'↑ ':'↓ ')+Math.abs(report.trend).toFixed(1);
    const trendNote=trend?'<span class="report-trend">'+trend+' vs. previous '+report.window+' reviews</span>':'';
    const rows=report.rows.map((row,i)=>'<tr'+(i===index?' class="selected"':'')+'><th scope="row"><button data-topic="'+i+'" aria-pressed="'+(i===index)+'">'+safe(row.label)+'</button></th><td>'+rating(row.observed)+'</td><td>'+rating(row.expected)+'</td></tr>').join('');
    const location=info.key==='value'?'Course-wide':holeName(info.h);
    const target=info.key==='value'?'<button class="report-action" data-dialog="operations">Adjust green fee <span aria-hidden="true">›</span></button>':'<button class="report-action" data-dialog="find-spot" data-x="'+info.point.x+'" data-y="'+info.point.y+'" data-hole="'+info.h.id+'">Show this spot <span aria-hidden="true">›</span></button>';
    return '<section class="rating-brief"><div class="rating-number"><i class="ico" data-icon="rating" aria-hidden="true"></i>'+window.FairBoard.html(report.rating.toFixed(1))+'<small>/ 5</small></div><div><h3>'+(hasVotes?'Golfer rating':'Course estimate')+'</h3><p>'+summary+'</p>'+trendNote+'</div></section>'+
      '<div class="report-columns"><section class="report-ledger"><h3>What golfers care about</h3><table class="topic-table"><thead><tr><th scope="col">Factor</th><th scope="col">Golfers</th><th scope="col">Design</th></tr></thead><tbody>'+rows+'</tbody></table><p class="report-caption">Design estimates reflect the current course. Golfer scores come from play.</p></section>'+
      '<section class="field-detail" aria-label="Selected factor"><span class="field-location">'+safe(location)+'</span><h3>'+safe(info.title)+'</h3><p>'+safe(info.fact)+'</p><p>'+safe(info.action)+'</p>'+target+(info.evidence?'<p class="field-evidence">'+safe(info.evidence)+'</p>':'')+'</section></div>'+
      (info.key==='challenge'?'<section class="style-detail"><h3>How '+scope+' plays by skill level</h3>'+styles(report)+'</section>':'')+voices(report,safe);
  }
  window.FairReport=Object.freeze({build,describe});
})();
