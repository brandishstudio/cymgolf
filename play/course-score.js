(() => {
  'use strict';
  const clamp=n=>Math.max(0,Math.min(100,n));
  const count=(n,unit)=>n+' '+unit+(n===1?'':'s');

  function calculate(game) {
    const {s,feedback}=game;
    const report=feedback.report(),reviewCount=report.recent.length;
    const confidence=Math.min(1,report.people/8,reviewCount/12);
    const blend=(actual,design,weight=confidence)=>design+((actual??design)-design)*weight;
    const topic=key=>{
      const row=report.rows.find(item=>item.key===key);
      return blend(row.observed,row.expected,confidence*.7);
    };

    const designPace=topic('layout');
    const pace=blend(report.teeWait===null?null:clamp(100-report.teeWait*5),designPace);
    const incident=game.disasters?.book.active;
    const repairImpact=incident?(incident.closures.length?Math.min(28,6+110/s.holes.length):6*game.disasters.condition(incident.hole)):0;
    const playability=clamp(designPace*.45+topic('challenge')*.40+pace*.15-repairImpact);
    const service=topic('snacks')*.65+topic('paths')*.35;

    const days=(s.finished||[]).filter(day=>Number.isFinite(day.operatingIncome)&&day.operatingCost>0).slice(0,7);
    const income=days.reduce((sum,day)=>sum+day.operatingIncome,0);
    const costs=days.reduce((sum,day)=>sum+day.operatingCost,0);
    const net=days.length?(income-costs)/days.length:null;
    const reserves=Math.max(0,s.cash)/Math.max(1,game.upkeep());
    const coverage=days.length?clamp(50+(income/costs-1)*80):50;
    const finances=coverage*.70+clamp(reserves/7*100)*.30;

    const factors=[
      {name:'Golfer reviews',weight:30,value:blend(report.reviewScore,report.designScore),
        detail:reviewCount?count(reviewCount,'recent hole review')+' from '+count(report.people,'golfer')+'. Each golfer has an equal say.':'Estimated from the course design while golfers finish their first holes.'},
      {name:'Layout & challenge',weight:25,value:playability,
        detail:'Routing, shot options and a fair test for different skill levels.'+
          (incident?' Disaster damage on hole '+incident.hole+' is affecting play.':'')+(report.teeWait===null?'':' Recent groups waited '+report.teeWait.toFixed(1)+' minutes on average to hit safely.')},
      {name:'Scenery',weight:15,value:topic('trees'),
        detail:'Trees, sightlines and landmarks golfers encounter along the holes.'},
      {name:'On-course service',weight:10,value:service,
        detail:'Snack access, food deliveries and cart paths between holes.'},
      {name:'Financial health',weight:20,value:finances,
        detail:(net===null?'Operating results start with the next day close.':game.money(net)+' net per day across '+count(days.length,'closed day')+'.')+' Cash covers '+reserves.toFixed(1)+' days of upkeep.'}
    ];

    // The rating opens at nine holes and starts with a ceiling of 50. The ceiling rises
    // 4 points for each hole past nine and 2 points for each day since the ninth hole opened.
    const raw=Math.round(factors.reduce((sum,factor)=>sum+factor.value*factor.weight/100,0));
    const locked=s.holes.length<9,since=Number.isFinite(s.ratingSince)?s.ratingSince:s.day;
    const cap=Math.min(100,50+4*Math.max(0,s.holes.length-9)+2*Math.max(0,s.day-since));
    return {
      total:locked?null:Math.min(raw,cap),raw,cap,locked,capped:!locked&&raw>cap,
      provisional:confidence<1||!days.length,
      factors
    };
  }

  function build(score) {
    const weak=score.factors.reduce((a,b)=>a.value<=b.value?a:b);
    const factors=score.factors.map(factor=>{
      const value=Math.round(factor.value);
      return '<li class="course-factor"><div class="course-factor-title"><h3>'+factor.name+'</h3><span>'+value+'/100</span></div>'+
        '<meter min="0" max="100" value="'+value+'" aria-label="'+factor.name+'"></meter>'+
        '<p>'+factor.detail+' <span class="course-weight">'+factor.weight+'% of score</span></p></li>';
    }).join('');
    if(score.locked)return '<section class="rating-brief"><div class="rating-number"><strong>9</strong><small>holes</small></div><div><h3>Course rating opens at nine holes</h3><p>'+
      'Open nine holes to get your first official rating. New courses start out at 50 or lower, and the ceiling rises as you add holes and stay open. Here is how the course is shaping up so far.</p></div></section><ul class="course-factors">'+factors+'</ul>';
    const ceiling=score.capped?' New courses earn their rating over time. Today\u2019s ceiling is '+score.cap+'. It goes up 4 for every hole past nine and 2 for every day you stay open, up to 100.':'';
    return '<section class="rating-brief"><div class="rating-number"><strong>'+score.total+'</strong><small>/ 100</small></div><div><h3>'+
      (score.provisional?'Provisional course rating':'Overall course rating')+'</h3><p>'+
      (score.provisional?'The rating is provisional until 12 hole reviews from at least eight golfers and one closed day.':'Lowest score: '+weak.name.toLowerCase()+'.')+ceiling+
      '</p></div></section><ul class="course-factors">'+factors+'</ul>'+
      '<p class="course-score-note">Financial health weighs cash reserves and whether regular income covers upkeep, staffing and supplies. Construction, awards, assessments and one-off events stay outside operating results.</p>';
  }
  window.FairCourseScore={calculate,build};
})();
