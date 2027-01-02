(window.FairBuild||={})['disaster-view.js']='sig200';
(() => {
  'use strict';
  const A=window.FairWorld;
  // Damage outlines. Instead of one square per damaged tile, each patch is a
  // smooth blob: nearby tiles melt together (a metaball field), the edge is a
  // little ragged, and a softer rim blends into the grass around it.
  const SUB=5,cache=new Map();
  // Smooth value noise in 0..1.
  function smooth(x,y,seed){
    const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const h=(a,b)=>A.hash(a,b,seed);
    return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v;
  }
  function blob(cells,seed){
    const key=seed+':'+cells.map(t=>Math.floor(t.x)+','+Math.floor(t.y)).join(';');
    if(cache.has(key))return cache.get(key);
    const centers=cells.map(t=>({x:Math.floor(t.x)+.5,y:Math.floor(t.y)+.5}));
    const out={core:[],edge:[]};
    if(centers.length){
      const xs=centers.map(c=>c.x),ys=centers.map(c=>c.y),step=1/SUB;
      // Pull the outline toward a rounded shape around the patch's middle.
      const mid={x:xs.reduce((a,b)=>a+b,0)/xs.length,y:ys.reduce((a,b)=>a+b,0)/ys.length};
      const reach=Math.max(.9,...centers.map(c=>Math.hypot(c.x-mid.x,c.y-mid.y)))+.35;
      const x0=Math.floor(Math.min(...xs))-1,x1=Math.ceil(Math.max(...xs))+1,y0=Math.floor(Math.min(...ys))-1,y1=Math.ceil(Math.max(...ys))+1;
      for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
        const px=x+step/2,py=y+step/2;let f=0;
        for(const c of centers){const d2=(px-c.x)**2+(py-c.y)**2;if(d2<1.69){const v=1-d2/1.69;f+=v*v}}
        // Ragged edge: smooth low-frequency wobble plus a little grain.
        const n=(smooth(px*1.4,py*1.4,seed)-.5)*.75+(smooth(px*4,py*4,seed+9)-.5)*.22;
        const r=Math.hypot(px-mid.x,py-mid.y)/reach,v=f+n-.7*Math.max(0,r*r-.45);
        if(v>=.6)out.core.push([x,y]);else if(v>=.42)out.edge.push([x,y]);
      }
    }
    if(cache.size>12)cache.delete(cache.keys().next().value);
    cache.set(key,out);return out;
  }
  function fillCells(context,ground,list){
    const step=1/SUB;context.beginPath();
    for(const [x,y] of list){
      const a=ground(x,y),b=ground(x+step,y),c=ground(x+step,y+step),d=ground(x,y+step);
      context.moveTo(a.x,a.y);context.lineTo(b.x,b.y);context.lineTo(c.x,c.y);context.lineTo(d.x,d.y);context.closePath();
    }
  }
  // Fresh sod: laid in strips, a little brighter than the fairway around it.
  function sod(context,ground,cells,seed){
    const shape=blob(cells,seed),strips=[[],[]];
    for(const p of shape.core)strips[Math.abs(Math.floor(p[0]*1.25+1e-6))%2].push(p);
    context.save();context.globalAlpha=.55;context.fillStyle='#4f8f3f';fillCells(context,ground,shape.edge);context.fill();
    context.globalAlpha=1;
    strips.forEach((list,i)=>{if(!list.length)return;context.fillStyle=i?'#7cc257':'#69b04a';fillCells(context,ground,list);context.fill()});
    context.restore();
  }
  // What the crew puts out for a disaster story: stakes round marked ground, the drop area and signs along a detour.
  function sign(c,p,text,color){
    const x=Math.round(p.x),y=Math.round(p.y),w=text.length*4+5;c.fillStyle='#14100c55';c.fillRect(x-3,y,8,2);c.fillStyle='#634839';c.fillRect(x-1,y-10,2,11);
    c.fillStyle='#14100c';c.fillRect(x-Math.ceil(w/2)-1,y-19,w+2,11);c.fillStyle=color;c.fillRect(x-Math.ceil(w/2),y-18,w,9);window.FairDisasterView.tiny(c,text,x-Math.ceil(w/2)+3,y-16,'#14100c');
  }
  const FONT={A:'010101111101101',D:'110101101101110',E:'111100110100111',G:'011100101101011',N:'110101101101101',O:'111101101101111',P:'111101111100100',R:'110101110101101',T:'111010010010010',U:'101101101101111'};
  function tiny(c,text,x,y,color){c.fillStyle=color;[...text].forEach((ch,k)=>{const bits=FONT[ch];if(bits)for(let i=0;i<15;i++)if(bits[i]==='1')c.fillRect(x+k*4+i%3,y+Math.floor(i/3),1,1)})}
  function marks(c,game,ground,line,incident,items,depth){
    const hole=game.s.holes.find(h=>h.id===incident.hole),put=(p,paint)=>items.push({kind:'incident-mark',x:p.x,y:p.y,depth:depth(p.x,p.y)+.05,paint});
    if(incident.drop){
      const live=incident.filled?incident.tiles:game.disasters.tiles().filter(t=>t.effect!=='dry'),near=live.length?live:[],m={x:near.reduce((n,t)=>n+t.x,0)/(near.length||1),y:near.reduce((n,t)=>n+t.y,0)/(near.length||1)},seen=new Set();
      if(near.length)for(let k=0;k<12;k++){const a=k/12*Math.PI*2;let r=.4;for(const t of near){const d=Math.hypot(t.x-m.x,t.y-m.y),da=Math.abs(((Math.atan2(t.y-m.y,t.x-m.x)-a+Math.PI*3)%(Math.PI*2))-Math.PI);if(da<.5)r=Math.max(r,d)}const p={x:m.x+Math.cos(a)*(r+.75),y:m.y+Math.sin(a)*(r+.75)},key=Math.round(p.x*2)+','+Math.round(p.y*2);if(seen.has(key))continue;seen.add(key);put(p,(cc,q)=>{cc.fillStyle='#14100c55';cc.fillRect(q.x,q.y,3,1);cc.fillStyle='#fff';cc.fillRect(q.x-1,q.y-6,2,7);cc.fillStyle='#3f6fb0';cc.fillRect(q.x-1,q.y-6,2,2)})}
      const d=incident.drop,box=[[-.62,-.45],[.62,-.45],[.62,.45],[-.62,.45]].map(([x,y])=>ground(d.x+x,d.y+y));box.forEach((a,i)=>line(c,a.x,a.y,box[(i+1)%4].x,box[(i+1)%4].y,'#fffbe8',1));
      put({x:d.x-.55,y:d.y-.4},(cc,q)=>sign(cc,q,'DROP','#fffbe8'));
    }
    if(hole&&(incident.story?.choice==='around'&&hole.temp||incident.slow)){
      put({x:hole.tee.x+.9,y:hole.tee.y-.5},(cc,q)=>sign(cc,q,'DETOUR','#f5a12c'));
      const pts=(hole.points||[]).map(([x,y])=>({x,y}));if(incident.story?.choice==='around')for(let i=1;i<pts.length;i++)for(let t=.2;t<.95;t+=.27){const a=pts[i-1],b=pts[i],L=Math.hypot(b.x-a.x,b.y-a.y);if(L<2)continue;const p={x:a.x+(b.x-a.x)*t-(b.y-a.y)/L*.9,y:a.y+(b.y-a.y)*t+(b.x-a.x)/L*.9};if(Math.min(Math.hypot(p.x-hole.pin.x,p.y-hole.pin.y),Math.hypot(p.x-hole.tee.x,p.y-hole.tee.y))<1.6)continue;put(p,(cc,q)=>{cc.fillStyle='#14100c55';cc.fillRect(q.x-2,q.y,6,1);cc.fillStyle='#d9731c';cc.fillRect(q.x-2,q.y-1,5,2);cc.fillRect(q.x-1,q.y-4,3,3);cc.fillStyle='#fffbe8';cc.fillRect(q.x-1,q.y-3,3,1);cc.fillStyle='#f5a12c';cc.fillRect(q.x,q.y-6,1,2)})}
    }
  }
  function draw(context,game,ground,diamond,line,clock,items,depth,turn){
    const d=game.disasters, incident=d.book.active,fresh=d.sod();
    if(fresh.length)sod(context,ground,fresh,(incident?.filled?incident.day*7+incident.hole:d.book.turf.day*7+d.book.turf.hole));
    if(!incident)return;
    const cells=d.tiles(),def=window.FairDisasters.types[incident.id];
    // Soft patches, drawn once per color group (bridge water is its own color).
    for(const [color,group] of [[def.color,cells.filter(t=>!['droppings','bridge','dry'].includes(t.effect))],['#c9b264',cells.filter(t=>t.effect==='dry')],['#549fa7',cells.filter(t=>t.effect==='bridge')]]){
      if(!group.length)continue;
      const shape=blob(group,incident.day*7+incident.hole+(color===def.color?0:color==='#c9b264'?90:50));
      context.save();context.fillStyle=color;
      context.globalAlpha=.5;fillCells(context,ground,shape.edge);context.fill();
      context.globalAlpha=1;fillCells(context,ground,shape.core);context.fill();
      context.restore();
    }
    for(const tile of cells){
      const {x,y,effect}=tile,p=ground(x,y);
      if(effect==='water'||effect==='bridge'){
        for(let i=0;i<3;i++){
          const phase=(Math.floor(clock/260)+i)%4;
          line(context,p.x-6+i*3+phase,p.y-2+i*2,p.x-2+i*3+phase,p.y-2+i*2,'#86c7c0');
        }
      }else if(effect==='dry'){
        for(let i=0;i<6;i++){const q=ground(x+(A.hash(x*10,y*10,870+i)-.5)*.9,y+(A.hash(x*10,y*10,890+i)-.5)*.9);context.fillStyle=i%2?'#a98f4a':'#e0cd86';context.fillRect(Math.round(q.x),Math.round(q.y),1,2)}
      }else{
        for(let i=0;i<7;i++){
          const a=A.hash(x*10,y*10,850+i), b=A.hash(x*10,y*10,880+i);
          const q=ground(x+(a-.5)*.82,y+(b-.5)*.86);
          context.fillStyle=effect==='droppings'?'#474935':a>.58?'#b88759':'#4c372b';
          context.fillRect(Math.round(q.x),Math.round(q.y),a>.58?3:2,1+(b>.76));
        }
        // Cracks are scattered, not one per tile, so they don't form a grid.
        if(effect==='crater'&&A.hash(x*7,y*7,861)>.45){
          const o=ground(x+(A.hash(x,y,862)-.5)*.6,y+(A.hash(x,y,863)-.5)*.6),len=4+A.hash(x,y,864)*6,tilt=(A.hash(x,y,865)-.5)*6;
          line(context,o.x-len,o.y+tilt*.3,o.x,o.y-3,'#a16c4c',2);line(context,o.x,o.y-3,o.x+len*.8,o.y-tilt*.4,'#794832',2);
        }
      }
      if(effect==='bridge')for(let i=0;i<3;i++){
        const dx=i*4-5,dy=i%2===0?1:-2;
        line(context,p.x+dx-2,p.y+dy,p.x+dx+2,p.y+dy+2,'#774c30',2);
      }
    }
    const center=ground(incident.center.x,incident.center.y);
    marks(context,game,ground,line,incident,items,depth);
    if(incident.id==='prank'){
      context.save();
      const shape=blob(cells.filter(t=>t.effect!=='droppings'&&t.effect!=='bridge'),incident.day*7+incident.hole);
      fillCells(context,ground,shape.core.concat(shape.edge));
      context.clip();
      for(const ratio of [1,.78]){
        context.beginPath();context.ellipse(center.x,center.y,17*ratio,8*ratio,-.18,0,Math.PI*2);
        context.lineWidth=1.7;context.strokeStyle='#302c26';context.stroke();
      }
      context.restore();
    }
    if(incident.id==='lightning'){
      const source=incident.fallen||incident.center;
      let dx=incident.center.x+.66-source.x,dy=incident.center.y+.32-source.y,len=Math.hypot(dx,dy);
      if(len<.2){dx=-1;dy=.3;len=Math.hypot(dx,dy)}
      const reach=Math.max(len,1.8),a=ground(source.x,source.y),b=ground(source.x+dx/len*reach,source.y+dy/len*reach);
      // A jagged stump where the tree stood, the trunk lying across the turf and its crown at the far end.
      context.fillStyle='#3a2a20';context.fillRect(Math.round(a.x)-3,Math.round(a.y)-6,6,6);
      context.fillStyle='#6e4c34';context.fillRect(Math.round(a.x)-3,Math.round(a.y)-8,2,2);context.fillRect(Math.round(a.x)+1,Math.round(a.y)-9,2,3);
      context.fillStyle='#f0d9a8';context.fillRect(Math.round(a.x)-1,Math.round(a.y)-7,2,1);
      line(context,a.x,a.y-1,b.x,b.y+1,'#2a201b55',7);
      line(context,a.x,a.y-2,b.x,b.y,'#6b4a33',5);
      line(context,a.x,a.y-3,b.x,b.y-1,'#b08559',2);
      for(let n=1;n<=3;n++){
        const x=a.x+(b.x-a.x)*n/4,y=a.y+(b.y-a.y)*n/4;
        line(context,x,y,x+4,y-5,n===1?'#916f4c':'#394830',2);
      }
      const crown=[[0,0,5,'#2f5a2c'],[-4,-1,3,'#3d6e35'],[4,0,3,'#2f5a2c'],[1,-3,3,'#4e8540'],[-2,2,3,'#3d6e35'],[3,2,2,'#4e8540'],[-1,-1,2,'#6aa356']];
      for(const [dx,dy,r,col] of crown){context.fillStyle=col;context.fillRect(Math.round(b.x+dx-r),Math.round(b.y+dy-r*.7),r*2,Math.round(r*1.4))}
      context.fillStyle='#a8341e';context.fillRect(Math.round(b.x)+2,Math.round(b.y)-3,1,1);
    }
    // Geese stay until somebody cleans up: all of today if the crew's been called, and for as long as the cup's been moved.
    const geese=incident.id==='goose'&&incident.story&&!incident.filled&&!incident.story.answer;
    if(cells.length&&(geese||!incident.repair&&['boar','goose'].includes(incident.id))){
      // Spread round the middle of the damage, so each one has room to turn.
      const mid=incident.center||cells[0],put=(g,kind,dx=0,dy=0)=>{const x=mid.x+dx+g.x,y=mid.y+dy+g.y;items.push({...g,kind,x,y,depth:depth(x,y)+.18,heading:g.heading+turn*Math.PI/2})};
      if(incident.id==='goose')for(let i=0;i<Math.min(3,cells.length);i++)put(window.FairGoose.stroll(clock,i),'incident-goose',Math.cos(i*2.1+.4)*1.05,Math.sin(i*2.1+.4)*1.05);
      else for(const g of window.FairBoar.family(clock))put(g,'incident-boar');
    }
    if(incident.repair&&cells.length&&!(incident.story&&!incident.story.answer&&['drop','around','detour','cup'].includes(incident.story.choice))){
      const tile=cells[Math.floor(clock/3100)%cells.length],t=clock/470;
      const x=tile.x+.4,y=tile.y+.18;
      items.push({kind:'incident-crew',x,y,depth:depth(x,y)+.18,phase:t,heading:turn*Math.PI/2});
    }
    for(const id of incident.closures){
      const p=ground(game.s.holes[id-1].tee.x,game.s.holes[id-1].tee.y);
      line(context,p.x-8,p.y+1,p.x-8,p.y-8,'#634839',2);
      line(context,p.x+7,p.y+1,p.x+7,p.y-8,'#634839',2);
      context.fillStyle='#c86042';context.fillRect(p.x-9,p.y-8,18,5);
      context.fillStyle='#fff0ce';for(let i=-7;i<8;i+=6)context.fillRect(p.x+i,p.y-7,3,3);
    }
  }
  function actor(c,p,item,art,line){
    const x=Math.round(p.x),y=Math.round(p.y),step=Math.sin(item.phase*5)>0?1:0;
    if(item.kind==='incident-mark'){item.paint(c,{x,y});return}
    if(item.kind==='incident-crew'){
      art.draw(c,'golfer',x,y,1,6,{action:'rest',heading:item.heading,phase:0});
      c.fillStyle='#f3be58';c.fillRect(x-3,y-19,6,3);
      line(c,x+2,y-9,x+7,y-3+step*2,'#b27a4f',1);
      c.fillStyle='#ced7ba';c.fillRect(x+6,y-4+step*2,3,2);
    }else if(item.kind==='incident-goose'){
      window.FairGoose.draw(c,x,y,item);
    }else window.FairBoar.draw(c,x,y,item);
  }

  // Protections the club has bought show up on the course: gates
  // at the front of the clubhouse plaza, a camera on the clubhouse corner,
  // drains beside water near the holes and wildlife fencing between the water
  // and the greens. Spots are worked out from the course and cached.
  let spotKey='',spots=null,checked=0;
  function protectionSpots(s){
    const own=s.disasters?.protection||{};
    if(!['gate','camera','drainage','fence'].some(k=>own[k]!==undefined))return [];
    // The course rarely changes, so only look for changes twice a second.
    const now=performance.now();if(spots&&now-checked<500)return spots;checked=now;
    const key=Object.keys(own).sort().join(',')+'|'+s.landSize+'|'+s.holes.map(h=>[h.tee.x,h.tee.y,h.pin.x,h.pin.y].join(',')).join(';')+'|'+Object.keys(s.props||{}).length+'|'+Object.keys(s.tiles||{}).length;
    if(key===spotKey)return spots;
    spotKey=key;spots=[];
    const taken=[],props=A.props(s);
    const free=(x,y,{path=false,gap=1.1,clear=.9}={})=>{
      if(!A.valid(x,y)||A.houseArea(x,y)||A.practiceGreenAt(s,x,y)||A.amenityAt(s,x,y))return false;
      const mat=A.material(s,x,y);
      if(['water','green','tee','bunker','outside'].includes(mat)||(!path&&mat==='path'))return false;
      if(s.holes.some(h=>A.distance({x,y},h.tee)<2||A.distance({x,y},h.pin)<2.2))return false;
      if(props.some(p=>Math.abs(p.x-x)<.9&&Math.abs(p.y-y)<.9))return false;
      // Keep clear of trees standing in front, which would hide a low item.
      if(clear>.9&&props.some(p=>A.distance(p,{x,y})<clear&&p.x+p.y>=x+y-.5))return false;
      return !taken.some(t=>A.distance(t,{x,y})<gap);
    };
    const near=(target,opt,reach=4)=>{
      for(let r=0;r<=reach;r+=.5)for(let a=0;a<16;a++){
        const x=Math.floor(target.x+Math.cos(a/16*Math.PI*2)*r)+.5,y=Math.floor(target.y+Math.sin(a/16*Math.PI*2)*r)+.5;
        if(free(x,y,opt))return {x,y};
        if(!r)break;
      }
      return null;
    };
    const add=(kind,spot,variant=0,scale=1)=>{if(spot){taken.push(spot);spots.push({kind,x:spot.x,y:spot.y,variant,scale})}};
    const H=A.HOUSE;
    let gate=null;
    if(own.gate!==undefined){
      // On the cart path a few steps out from the plaza, where it leaves the clubhouse.
      const B=A.bounds;let best=null;
      for(let y=Math.floor(H.y);y<H.y+9;y++)for(let x=Math.floor(H.x-7);x<H.x+7;x++){
        const c={x:x+.5,y:y+.5},d=A.distance(c,H);
        if(d<5.2||d>7.5||A.material(s,c.x,c.y)!=='path'||!free(c.x,c.y,{path:true}))continue;
        const score=Math.abs(d-6)+Math.abs(c.x-H.x)*.15;if(!best||score<best.score)best={...c,score};
      }
      gate=best?{x:best.x,y:best.y}:near({x:H.x+.4,y:H.y+5.5},{path:true,gap:1.6});add('gate',gate,0,.5);
    }
    if(own.camera!==undefined)add('securityCam',near({x:9.95,y:4.55},{path:true},2.5),0,.55);
    // Water edges near the holes, closest first.
    const shore=[];
    if(own.drainage!==undefined||own.fence!==undefined){
      const B=A.bounds;
      for(let y=B.minY+1;y<B.maxY-1;y++)for(let x=B.minX+1;x<B.maxX-1;x++){
        const cx=x+.5,cy=y+.5;
        if(A.material(s,cx,cy)==='water'||!A.valid(cx,cy))continue;
        if(![[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>A.material(s,cx+i,cy+j)==='water'))continue;
        const green=Math.min(...s.holes.map(h=>A.distance({x:cx,y:cy},h.pin)));
        if(green<9)shore.push({x:cx,y:cy,green});
      }
      shore.sort((a,b)=>a.green-b.green||A.hash(a.x,a.y,512)-A.hash(b.x,b.y,512));
    }
    if(own.fence!==undefined){
      let n=0;for(const p of shore){if(n>=3)break;if(free(p.x,p.y,{gap:4.5,clear:3.4})){add('fence',p,n?1:0,.5);n++}}
      // Courses without water by the greens get fencing along the back of a few greens instead.
      for(const h of s.holes){if(n>=2)break;const dx=h.pin.x-h.tee.x,dy=h.pin.y-h.tee.y,d=Math.hypot(dx,dy)||1;const spot=near({x:h.pin.x+dx/d*3.4,y:h.pin.y+dy/d*3.4},{gap:4.5,clear:3.4},1.5);if(spot){add('fence',spot,n?1:0,.5);n++}}
    }
    if(own.drainage!==undefined){
      let n=0;
      for(const p of shore.slice().sort((a,b)=>A.hash(a.x,a.y,77)-A.hash(b.x,b.y,77))){if(n>=2)break;if(free(p.x,p.y,{gap:6,clear:3.4})){add('drain',p,1,.55);n++}}
      if(!n){const h=s.holes[0];add('drain',near({x:(h.tee.x+h.pin.x)/2+1.6,y:(h.tee.y+h.pin.y)/2},{clear:2.6},3),1,.55)}
    }
    return spots;
  }
  function protections(game,items,depth){
    for(const p of protectionSpots(game.s))items.push({...p,depth:depth(p.x,p.y)+(p.kind==='drain'?-.3:.05)});
  }
  window.FairDisasterView={draw,actor,tiny,protections,protectionSpots};
})();
