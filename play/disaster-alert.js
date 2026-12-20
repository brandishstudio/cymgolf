/* Full-screen disaster announcement. When a disaster starts, the clock holds
   (G.disasterAlertPending) until the player picks emergency repair, standard
   repair or defer. Each disaster has its own pixel-art scene, drawn here on a
   192 x 96 canvas. */
(() => {
  'use strict';
  const W=192,H=96;
  function rng(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296}}

  function scene(canvas,id,major,seed=1){
    canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d'),r=rng(seed*7+id.length);
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
    const ell=(cx,cy,rx,ry,col)=>{c.fillStyle=col;for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/ry)**2)));c.fillRect(Math.round(cx-w),Math.round(cy+y),w*2,1)}};
    const line=(x0,y0,x1,y1,col)=>{c.fillStyle=col;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))|0;for(let i=0;i<=n;i++)c.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1)};
    const stormy=id==='lightning'||id==='flood';
    // Sky, tree line and striped fairway.
    for(let y=0;y<36;y++)rect(0,y,W,1,stormy?['#5d6470','#666e7a','#707885','#7a828e'][y/9|0]:['#9fd0e0','#acd7e4','#b9dee8','#c6e5ec'][y/9|0]);
    if(!stormy){rect(150,6,10,6,'#fff3c4');rect(148,8,14,2,'#fff3c4')}
    for(let x=0;x<W;x+=6){const h=6+((x*37)%7);ell(x+3,36-h/2,4,h/2|0,stormy?'#2f4a38':'#3c6b43')}
    rect(0,36,W,H-36,'#6aa84f');
    for(let y=38;y<H;y+=8)rect(0,y,W,4,'#73b257');
    const green=(cx,cy,rx,ry)=>{ell(cx,cy,rx+2,ry+1,'#5f9e46');ell(cx,cy,rx,ry,'#86c46a')};
    const flag=(x,y,tilt=0,col='#d9534a')=>{line(x,y,x+tilt,y-18,'#f3f0e6');rect(x+tilt+1,y-18,7,4,col);rect(x-1,y,3,1,'#2d2d2d')};
    const cloud=(x,y,col)=>{ell(x,y,14,5,col);ell(x+9,y-3,9,5,col);ell(x-8,y-2,7,4,col)};

    if(id==='sinkhole'){
      green(150,52,24,7);flag(156,52);
      const rx=major?36:30,ry=major?15:12;
      ell(84,68,rx+5,ry+3,'#7a5232');ell(84,68,rx+2,ry+1,'#5a3a22');ell(84,69,rx-2,ry-2,'#2a1c14');ell(84,71,rx-9,ry-5,'#120c09');
      for(let i=0;i<10;i++){const a=r()*Math.PI*2,len=8+r()*10;line(84+Math.cos(a)*(rx+4),68+Math.sin(a)*(ry+3),84+Math.cos(a)*(rx+4+len),68+Math.sin(a)*(ry+3+len/3),'#4a3020')}
      for(let i=0;i<7;i++)rect(70+r()*30,58+r()*8,2,2,'#7a5232');
      flag(108,72,-9,'#e0a040');rect(52,62,3,3,'#ffffff');rect(53,63,1,1,'#cfcfcf');
    }else if(id==='boar'){
      for(let i=0;i<(major?11:7);i++){const x=14+r()*164,y=46+r()*44;ell(x,y,6+r()*6,2+r()*2,'#7a5232');ell(x,y-1,4,1,'#5a3a22')}
      const boar=(x,y,dir)=>{ell(x,y,8,4,'#4a3324');rect(x-7,y-5,14,2,'#3a281c');rect(x+dir*8,y-2,dir*5,4,'#4a3324');rect(x+dir*12,y-1,dir*2,2,'#c48a6a');rect(x+dir*10,y+1,dir*1+(dir<0?1:0),2,'#f3ead6');
        for(const lx of [-5,-2,3,6])rect(x+lx,y+3,2,3,'#2a1c14');rect(x+dir*9,y-4,1,1,'#120c09');line(x-dir*8,y-2,x-dir*11,y-4,'#3a281c')};
      boar(52,66,1);boar(104,78,-1);boar(146,60,1);if(major){boar(28,84,1);boar(170,82,-1)}
      green(170,46,16,5);flag(172,46);
    }else if(id==='prank'){
      green(98,66,66,20);flag(150,60,14,'#d9534a');
      for(const [cx,cy,rx,ry] of [[80,68,26,9],[104,64,20,7]].concat(major?[[130,72,22,8]]:[])){
        for(let t=0;t<64;t++){const a=t/64*Math.PI*2;rect(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,2,1,'#5a3a22');rect(cx+Math.cos(a)*(rx-3),cy+Math.sin(a)*(ry-1),2,1,'#5a3a22')}
      }
      rect(36,44,6,14,'#5a3a22');ell(39,38,12,10,'#3c6b43');
      for(let i=0;i<5;i++)line(30+i*4,32+i,28+i*4,48+(i%2)*3,'#ffffff');
      rect(166,74,6,2,'#ffffff');rect(167,68,4,6,'#f08a2a');rect(168,66,2,2,'#f08a2a');rect(167,71,4,1,'#ffffff');
    }else if(id==='lightning'){
      cloud(60,10,'#4a505c');cloud(130,8,'#454b56');cloud(96,14,'#3e434d');
      line(98,16,92,30,'#fff8c0');line(92,30,100,34,'#fff8c0');line(100,34,94,52,'#fff8c0');line(99,16,93,30,'#ffe680');line(101,34,95,52,'#ffe680');
      rect(88,52,4,24,'#2a1c14');rect(95,54,4,22,'#3a281c');line(92,54,95,54,'#ff9a40');line(91,56,96,58,'#ff7030');
      ell(84,50,8,6,'#2f4a38');ell(102,52,7,5,'#2f4a38');if(major)ell(110,78,12,3,'#1a1410');
      ell(92,76,16,4,'#2a2420');for(let i=0;i<5;i++)ell(96+i*3,46-i*7,3+i,2+i/2|0,['#8a8a8a','#9a9a9a','#a8a8a8','#b6b6b6','#c4c4c4'][i]);
      rect(124,70,10,4,'#5a3a22');rect(126,66,2,4,'#5a3a22');
    }else if(id==='flood'){
      cloud(50,10,'#565d68');cloud(140,9,'#525964');
      for(let i=0;i<70;i++){const x=r()*W,y=r()*H;line(x,y,x-2,y+5,'#c8d8e8')}
      ell(96,72,major?86:70,major?20:16,'#4c8fb0');ell(96,72,(major?86:70)-6,(major?20:16)-4,'#5aa0c0');
      for(let i=0;i<9;i++){const x=40+r()*110,y=62+r()*18;rect(x,y,6,1,'#9fd3e8')}
      ell(56,70,10,3,'#e0c886');
      rect(118,58,30,3,'#7a5232');for(const x of [120,130,140,146])rect(x,61,2,6,'#5a3a22');
      const duck=(x,y)=>{ell(x,y,4,2,'#f3ead6');rect(x+3,y-4,3,3,'#2f6a4a');rect(x+6,y-3,2,1,'#e8a040')};duck(80,74);duck(92,78);
      green(176,46,12,4);flag(178,46);
    }else if(id==='irrigation'){
      for(let i=0;i<(major?9:6);i++){const x=20+r()*150,y=56+r()*34;ell(x,y,10+r()*8,3,'#5aa0c0');ell(x,y,6,1,'#9fd3e8')}
      const spray=(x,y,h)=>{rect(x-1,y,3,2,'#6a6a6a');for(let i=0;i<h;i++){rect(x-(i%3===0?1:0),y-i,2,1,i%4?'#d6f0fa':'#ffffff')}for(let a=0;a<14;a++){const t=a/14;rect(x+Math.sin(t*6)*8*t,y-h+t*h*.6+(a%2),1,1,'#bfe6f4')}ell(x,y-h,4,2,'#e8f7fc')};
      spray(54,70,28);spray(104,62,34);spray(150,76,26);if(major){spray(30,84,30);spray(176,60,22)}
      green(172,44,14,4);flag(174,44);
    }else{
      green(98,68,70,20);flag(146,62,0,'#d9534a');
      const goose=(x,y,dir,honk)=>{ell(x,y,7,4,'#b8b2a4');ell(x,y-1,6,3,'#d8d2c4');rect(x+dir*5,y-9,2,8,'#1a1a1a');rect(x+dir*5,y-11,dir*4+(dir<0?0:0),3,'#1a1a1a');rect(x+dir*8,y-10,dir*2,1,'#e8a040');rect(x+dir*5,y-6,1,2,'#ffffff');
        rect(x-2,y+3,1,3,'#2a2a2a');rect(x+2,y+3,1,3,'#2a2a2a');if(honk){line(x+dir*11,y-13,x+dir*15,y-15,'#ffffff');line(x+dir*11,y-10,x+dir*16,y-10,'#ffffff')}};
      const flock=major?8:6;for(let i=0;i<flock;i++)goose(40+i*18+(i%2)*6,62+((i*7)%14),i%3?1:-1,i===2);
      for(let i=0;i<18;i++)rect(38+r()*120,58+r()*24,1,1,'#3a5a20');
    }
    // A little vignette.
    c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,0,W,1);c.fillRect(0,H-1,W,1);c.fillRect(0,0,1,H);c.fillRect(W-1,0,1,H);
  }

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
    const money=G.money,{def,emergency,standard,where,status}=details(G,incident,preview),cash=G.s.cash;
    const card=(mode,title,plan,when)=>{
      const short=!preview&&cash<plan.cost;
      return '<button class="da-choice da-'+mode+'" data-alert-choice="'+mode+'"'+(short?' disabled':'')+'><b>'+title+'</b><span class="da-price">'+money(plan.cost)+'</span>'+
        '<small>'+when+(plan.covered?' · Insurance pays '+money(plan.covered):'')+'</small>'+(short?'<em>Need '+money(plan.cost-cash)+' more</em>':'')+'</button>';
    };
    return '<div class="da-banner"><span class="da-flash">Breaking</span> Day '+incident.day+' · '+G.formatTime(incident.minute)+(preview?' · Preview':'')+'</div>'+
      '<canvas class="da-scene" width="192" height="96" aria-hidden="true"></canvas>'+
      '<div class="da-body"><div class="da-tag'+(incident.severity==='Major'?' da-major':'')+'">'+incident.severity+' · '+def.name+'</div>'+
      '<h2 id="da-heading">'+def.headline+'</h2><p class="da-where">'+where+'</p><p>'+def.text+'</p><p class="da-impact">'+def.impact+(/closed/i.test(def.impact)?'':' '+status)+'</p>'+
      '<h3 class="da-ask">What should the grounds crew do?</h3><div class="da-choices">'+
      card('emergency','Emergency repair',emergency,'Fixed by tomorrow’s opening')+
      card('standard','Standard repair',standard,standard.days+' game days')+
      '<button class="da-choice da-defer" data-alert-choice="defer"><b>Defer for now</b><span class="da-price">$0 now</span><small>Damage stays. Schedule repairs later in the Clubhouse.</small></button>'+
      '</div><p class="da-note">'+(preview?'This is a preview. Nothing changes in your game.':'The game is paused until you decide.')+'</p><p class="da-error" role="alert" hidden></p></div>';
  }
  window.FairDisasterAlert=Object.freeze({scene,html});
})();
