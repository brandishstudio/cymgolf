(window.FairBuild||={})['actors.js']='sig9003';
/* Presentation of a golfer in world coordinates. One tile projects to an
   11 × 5.5 half-diamond. Sprite distances are measured in ground pixels. */
(() => {
  'use strict';
  const A=window.FairWorld;
  const unit=11*Math.SQRT2, guestScale=1, playerScale=1.12;
  const impact=.56, top=.40;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const between=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  function heading(from,to,fallback=0){
    if(!from||!to||distance(from,to)<.0001)return fallback;
    return Math.atan2(to.y-from.y,to.x-from.x);
  }
  const bearings=32;
  function bearingIndex(angle){return (Math.round(angle*bearings/(2*Math.PI))%bearings+bearings)%bearings}
  // Local +forward points down the target line. The ball lies to the
  // right of a right-handed golfer. These are also the rig's contact points.
  const contacts={driver:[1.25,7.55],iron:[.55,6.8],wedge:[.12,6.25],putter:[.2,5.65]};
  function contact(club){return contacts[club]||contacts.iron}
  // A left-handed golfer stands on the other side of the ball (the rig is mirrored across the target line).
  function stance(ball,angle,club,scale,lefty=false){
    const facing=bearingIndex(angle)*2*Math.PI/bearings;
    const [lead,r]=contact(club),reach=lefty?-r:r,c=Math.cos(facing),s=Math.sin(facing);
    return {x:ball.x-(c*lead-s*reach)*scale/unit,y:ball.y-(s*lead+c*reach)*scale/unit};
  }
  function paced(t,edge){
    // Ramp into and out of a route at constant cruising speed in the middle.
    t=clamp(t);const k=1/(1-edge);
    if(t<edge)return k*t*t/(2*edge);
    if(t>1-edge)return 1-k*(1-t)*(1-t)/(2*edge);
    return k*(t-edge/2);
  }
  const routes=new WeakMap();
  let terrainRevision=-1,passable,greenTile,wetTile,buildings,cartBlock;
  // Carts keep off greens: a ride may only touch the green it starts or ends on, and the golfer walks that part.
  const PUTTING=new Set(['green','fringe']);
  const onPutting=(game,p)=>PUTTING.has(A.material(game.s,p.x,p.y));
  function routeBetween(from,to,ride=false,entry,exit,preferPath=ride){
    const game=window.FairGame,b=A.bounds;
    if(terrainRevision!==game.revision){
      terrainRevision=game.revision;passable=new Int8Array(b.width*b.height);greenTile=new Int8Array(b.width*b.height);wetTile=new Int8Array(b.width*b.height);
      // Which club building stands on each tile, so golfers and carts go around it. Golfers walk onto the range and up to
      // huts, restrooms and landmarks, so only carts keep off those.
      buildings=new Uint8Array(b.width*b.height);cartBlock=new Uint8Array(b.width*b.height);let n=0,m=0;
      for(const p of Object.values(game.s.props)){
        const kind=p&&(p.makes||p.kind);if(!kind||p.kind!=='drivingRange'&&A.amenities[kind]||!(kind==='drivingRange'||kind==='kiosk'||kind==='restroom'||A.tools[kind]?.landmark))continue;
        m=m%255+1;for(const q of A.amenities[kind]?A.amenityCells(kind,p.x,p.y):[p])if(A.valid(q.x,q.y))cartBlock[(Math.floor(q.y)-b.minY)*b.width+Math.floor(q.x)-b.minX]=m;
      }
      for(const p of Object.values(game.s.props))if(p&&A.amenities[p.makes||p.kind]&&p.kind!=='drivingRange'){
        n++;for(const q of A.amenityCells(p.makes||p.kind,p.x,p.y))if(A.valid(q.x,q.y))buildings[(Math.floor(q.y)-b.minY)*b.width+Math.floor(q.x)-b.minX]=n;
      }
    }
    const index=p=>(Math.floor(p.y)-b.minY)*b.width+Math.floor(p.x)-b.minX;
    const center=i=>({x:b.minX+i%b.width+.5,y:b.minY+Math.floor(i/b.width)+.5});
    const start=index(from),end=index(to);
    // Greens and ponds have rounded edges, so a tile counts if any part of it is green or water.
    const near=[[0,0],[.34,.34],[-.34,.34],[.34,-.34],[-.34,-.34]];
    const edges=[...near,[.46,.46],[-.46,.46],[.46,-.46],[-.46,-.46],[.46,0],[-.46,0],[0,.46],[0,-.46]];
    const any=(p,test,pts=edges)=>pts.some(([dx,dy])=>A.valid(p.x+dx,p.y+dy)&&test(A.material(game.s,p.x+dx,p.y+dy)));
    function isGreen(i){
      if(!greenTile[i]){const p=center(i);greenTile[i]=A.valid(p.x,p.y)&&any(p,m=>PUTTING.has(m),near)?1:-1}
      return greenTile[i]>0;
    }
    function wet(i){
      if(!wetTile[i]){const p=center(i);wetTile[i]=any(p,m=>m==='water')&&!game.s.bridges?.[A.key(p.x,p.y)]?1:-1}
      return wetTile[i]>0;
    }
    // The green (with its fringe) that the ride starts or ends on, found by flood fill.
    const allowed=new Set();
    if(ride)for(const seed of [start,end]){
      const sp=center(seed);if(!A.valid(sp.x,sp.y)||!isGreen(seed)&&!onPutting(game,seed===start?from:to))continue;
      const queue=[seed];allowed.add(seed);
      for(let k=0;k<queue.length&&k<400;k++){
        const n=queue[k],p=center(n);
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const x=p.x+dx,y=p.y+dy;if(!A.valid(x,y))continue;
          const m=n+dy*b.width+dx;if(allowed.has(m)||!isGreen(m))continue;
          allowed.add(m);queue.push(m);
        }
      }
    }
    let strict=true,ford=false;
    function open(x,y){
      if(!A.valid(x,y))return false;
      const i=(Math.floor(y)-b.minY)*b.width+Math.floor(x)-b.minX;
      if(i===start)return true;
      if(game.disasters?.blocked({x,y}))return false;
      if(i===end)return true;
      if(buildings[i]&&buildings[i]!==buildings[start]&&buildings[i]!==buildings[end])return false;
      if(ride&&cartBlock[i]&&cartBlock[i]!==cartBlock[start]&&cartBlock[i]!==cartBlock[end])return false;
      if(!passable[i]){
        const p=center(i);passable[i]=A.houseArea(p.x,p.y)?-1:A.material(game.s,p.x,p.y)==='water'?-2:1;
      }
      if(passable[i]===-2&&ford)return true;
      if(passable[i]<0)return false;
      if(ride&&strict&&(isGreen(i)&&!allowed.has(i)||wet(i)))return false;
      return true;
    }
    function clear(a,b){
      const len=distance(a,b),steps=Math.ceil(len*(ride?5:2.5));
      // A cart is wider than a walker, so check either side of its line too.
      const side=ride&&len>.0001?[0,.3,-.3]:[0],nx=len?-(b.y-a.y)/len:0,ny=len?(b.x-a.x)/len:0;
      for(let k=1;k<steps;k++){const t=k/steps;for(const o of side)if(!open(mix(a.x,b.x,t)+nx*o,mix(a.y,b.y,t)+ny*o))return false}
      return true;
    }
    const link=preferPath?game.feedback.survey.pathLink(from,to):null;
    const inside=(map,i)=>map[i]&&map[i]!==map[start]&&map[i]!==map[end];
    const underBuilding=p=>{if(!A.valid(p.x,p.y))return false;const i=index(p);return inside(buildings,i)||ride&&inside(cartBlock,i)||A.houseArea(p.x,p.y)&&i!==start&&i!==end};
    // Every stretch counts, not only the junctions: the way onto the path and off it can cross a building too.
    const crosses=(u,v)=>{const n=Math.ceil(distance(u,v)*5);for(let k=1;k<n;k++)if(underBuilding(between(u,v,k/n)))return true;return underBuilding(v)};
    // Where only the way on or off crosses something, keep to the path and go around on that stretch.
    let legs=null;
    if(link){const stops=[from,...link.nodes,to];legs=[from];for(let k=1;k<stops.length&&legs;k++){const u=stops[k-1],v=stops[k];
      if(!crosses(u,v))legs.push(v);else if(k===1||k===stops.length-1){const way=routeBetween(u,v,ride,undefined,undefined,false).points;if(way.some((q,j)=>j&&crosses(way[j-1],q)))legs=null;else legs.push(...way.slice(1).map(({x,y})=>({x,y})))}else legs=null}}
    const paved=link&&legs&&(!game.disasters?.book.active||
      (clear(from,link.nodes[0]||to)&&clear(link.nodes.at(-1)||from,to)))?link:null;
    let waypoints=paved?legs:[from,to];
    let shuttle=false,forded=false;
    if(!paved&&!clear(from,to)&&A.valid(from.x,from.y)&&A.valid(to.x,to.y)){
      // Find dry tiles only when the direct walk crosses a pond or building.
      const moves=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      const search=()=>{
        const parents=new Int16Array(b.width*b.height).fill(-1),queue=[start];parents[start]=start;
        for(let k=0;k<queue.length&&parents[end]<0;k++){
          const n=queue[k],p=center(n);
          for(const [dx,dy] of moves){
            const x=p.x+dx,y=p.y+dy,next=n+dy*b.width+dx;
            if(!open(x,y)||parents[next]>=0)continue;
            if(dx&&dy&&(!open(x,p.y)||!open(p.x,y)))continue;
            parents[next]=n;queue.push(next);
          }
        }
        return parents;
      };
      // Carts take the cheapest route: greens and pond edges are allowed only at a steep cost, so a cart
      // crosses a creek at its narrowest point when there's no other way and otherwise goes around.
      const weighted=()=>{
        strict=false;
        const n=b.width*b.height,cost=new Float64Array(n).fill(Infinity),parents=new Int16Array(n).fill(-1);
        const heap=[[0,start]];cost[start]=0;parents[start]=start;
        const push=e=>{heap.push(e);let i=heap.length-1;while(i){const u=(i-1)>>1;if(heap[u][0]<=heap[i][0])break;[heap[u],heap[i]]=[heap[i],heap[u]];i=u}};
        const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
        const soft=i=>i!==start&&i!==end&&(isGreen(i)&&!allowed.has(i)||wet(i));
        while(heap.length){
          const [c,u]=pop();if(c>cost[u])continue;if(u===end)break;
          const p=center(u);
          for(const [dx,dy] of moves){
            const x=p.x+dx,y=p.y+dy;if(!open(x,y))continue;
            if(dx&&dy&&(!open(x,p.y)||!open(p.x,y)))continue;
            const v=u+dy*b.width+dx,step=(dx&&dy?1.414:1)*(passable[v]===-2?60:soft(v)?14:1);
            if(c+step<cost[v]){cost[v]=c+step;parents[v]=u;push([c+step,v])}
          }
        }
        strict=true;return parents;
      };
      let parents=ride?weighted():search();
      // With no dry route at all (a creek and no bridge), cross the water at its narrowest point.
      if(ride&&parents[end]<0){ford=true;parents=weighted();ford=false}
      if(parents[end]>=0){
        const tiles=[to];for(let n=parents[end];n!==start;n=parents[n]){tiles.push(center(n));if(ride&&wet(n))forded=true}
        tiles.push(from);tiles.reverse();waypoints=[from];
        for(let i=0;i<tiles.length-1;){
          let j=tiles.length-1;while(j>i+1&&!clear(tiles[i],tiles[j]))j--;
          waypoints.push(tiles[j]);i=j;
        }
      }else if(ride)forded=true;
      if(parents[end]<0&&game.disasters?.book.active){
        // If the only bridge is out, the grounds crew shuttles groups around the affected parcel.
        const steps=Math.ceil(distance(from,to)*4);
        shuttle=Array.from({length:steps},(_,i)=>between(from,to,i/steps)).some(p=>game.disasters.blocked(p));
      }
    }
    // Ease a cart out of its parking position and into the next tee.
    const bearing=heading(from,to);
    if(ride&&waypoints.length===2&&distance(from,to)>3){
      const reach=Math.min(1.3,distance(from,to)*.19);
      const control=(p,angle,sign)=>{
        const delta=Math.atan2(Math.sin(angle-bearing),Math.cos(angle-bearing)),turn=bearing+clampTurn(delta,.80);
        return {x:p.x+sign*Math.cos(turn)*reach,y:p.y+sign*Math.sin(turn)*reach};
      };
      const a=control(from,entry??bearing,1),z=control(to,exit??bearing,-1);
      if(open(a.x,a.y)&&open(z.x,z.y)&&clear(from,a)&&clear(a,z)&&clear(z,to))waypoints=[from,a,z,to];
    }
    const pts=[{...from,length:0}];
    const append=p=>{const last=pts[pts.length-1],d=distance(last,p);if(d>.00001)pts.push({...p,length:last.length+d})};
    for(let i=1;i<waypoints.length-1;i++){
      const a=waypoints[i-1],b=waypoints[i],c=waypoints[i+1],ab=distance(a,b),bc=distance(b,c);
      const r=Math.min(ride?1.10:.40,ab*.42,bc*.42);
      if(r<.02){append(b);continue}
      const enter=between(b,a,r/ab),leave=between(b,c,r/bc);
      if(!clear(enter,leave)){append(b);continue}
      append(enter);
      for(let n=1;n<=6;n++){const t=n/6;append(between(between(enter,b,t),between(b,leave,t),t))}
    }
    append(to);
    // forded: no dry cart route exists (a creek with no bridge), so the cart has to cross water.
    const path={points:pts,length:pts[pts.length-1].length,bearing,shuttle,forded};
    if(ride&&path.length>0){
      // Park at the edge of the green or the water: the golfer walks the last few steps.
      // Walk the stretch near each end that touches the green, ignoring gaps under a tile across its ragged edge.
      const step=.1,n=Math.ceil(path.length/step),put=[];
      const offLimits=q=>{const m=A.material(game.s,q.x,q.y);return PUTTING.has(m)||(m==='water'&&!game.s.bridges?.[A.key(q.x,q.y)])};
      for(let k=0;k<=n;k++)put.push(offLimits(onPath(path,Math.min(path.length,k*step))));
      let a=-1,z=n+1;
      {for(let k=0,gap=0;k<=n&&gap<10;k++){if(put[k]){a=k;gap=0}else gap++}}
      {for(let k=n,gap=0;k>=0&&gap<10;k--){if(put[k]){z=k;gap=0}else gap++}}
      // firstOff: where the route first reaches green or water after leaving its starting spot.
      let s0=0;while(s0<=n&&put[s0])s0++;
      let s1=s0;while(s1<=n&&!put[s1])s1++;
      path.firstOff=s1<=n?s1*step:path.length;
      if(a>=0||z<=n){
        path.walkUntil=a>=0?Math.min(path.length,(a+2)*step):0;
        path.walkFrom=Math.max(path.walkUntil,z<=n?(z-2)*step:path.length);
      }
    }
    return path;
  }
  function clampTurn(a,limit){return Math.max(-limit,Math.min(limit,a))}
  function onPath(path,d){
    const pts=path.points;if(pts.length===1)return {...pts[0],heading:path.bearing};
    let lo=1,hi=pts.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(pts[mid].length<d)lo=mid+1;else hi=mid}
    const a=pts[lo-1],b=pts[lo];return {...between(a,b,clamp((d-a.length)/(b.length-a.length))),heading:heading(a,b)};
  }
  function routeForTravel(route,lefty=false){
    let both=routes.get(route);if(!both){both=[];routes.set(route,both)}
    let path=both[lefty?1:0];
    if(!path||path.revision!==window.FairGame.revision){
      const from=stance(route.from,route.entry,route.startClub,guestScale,lefty),to=stance(route.to,route.exit,route.endClub,guestScale,lefty);
      path=routeBetween(from,to,route.ride,route.entry,route.exit,route.stage==='transfer');
      path.revision=window.FairGame.revision;both[lefty?1:0]=path;
    }
    return path;
  }
  // Each golfer's look, stable for the visit (and for a regular, every visit): about one in nine is
  // left-handed, plus a body type, an outfit style and a color pick for the rig.
  function lookFor(g){
    if(g.star)return {lefty:false,build:0,style:0,tone:0};
    let h=typeof g.regular==='string'?[...g.regular].reduce((a,ch)=>Math.imul(a^ch.charCodeAt(0),16777619)>>>0,2166136261):Math.imul((g.id|0)+0x9e37,2654435761)>>>0;
    h=Math.imul(h^(h>>>15),2246822519)>>>0;h=(h^(h>>>13))>>>0;
    return {lefty:h%9===0,build:(h>>>4)%6,style:(h>>>8)%8,tone:(h>>>12)%997};
  }
  function travelDistance(path,t,riding){
    const progress=riding?paced(t,Math.min(.15,.7/Math.max(path.length,.1))):clamp(t);
    return path.length*progress;
  }
  function traveler(path,t,riding,seed,travelOffset=0,scale=guestScale){
    if(path.shuttle){
      const p=t<.5?path.points[0]:path.points.at(-1);
      return {x:p.x,y:p.y,heading:path.bearing,action:'rest',phase:0};
    }
    const d=travelDistance(path,t,riding),at=onPath(path,d);
    const near=onPath(path,Math.max(0,d-.18)),ahead=onPath(path,Math.min(path.length,d+.30));
    const direction=heading(near,ahead,at.heading),delta=ahead.heading-near.heading;
    const onFoot=riding&&path.walkFrom!=null&&(d<path.walkUntil||d>path.walkFrom);
    if(onFoot)riding=false;
    return {x:at.x,y:at.y,heading:direction,steer:riding?clampTurn(Math.atan2(Math.sin(delta),Math.cos(delta)),.52):0,
      action:riding?'ride':'walk',phase:(travelOffset+d)/(riding?1.05:.70*scale)+seed};
  }
  // Per-golfer animation memory for the drawn view only (never saved, never read by the simulation):
  // when they arrived at the end of a walk, the heading they arrived on, and the last drawn heading.
  const memory=new Map(),MINUTE_MS=1000/1.18,BEARING=2*Math.PI/bearings;
  // The engine's travel pace in tiles per game minute (see normalSpeed in engine.js).
  const pace=(state,route)=>{const riding=state.holes.length>=9&&state.terrain!=='links',transfer=route.stage==='transfer';return riding?(transfer?3.6:2.7):state.terrain==='links'&&state.holes.length>=9?(transfer?2.2:1.5):route.ride?1.26:transfer?.78:.5};
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  function remember(g,clock){
    if(!(clock>0)||typeof g.id!=='number')return null;
    let m=memory.get(g.id);if(!m){m={clock};memory.set(g.id,m)}
    if(clock<m.clock-1)return null;m.clock=clock;return m;
  }
  // Keep the drawn facing steady near the boundary between two of the 32 rendered bearings.
  function steady(m,h){
    if(!m)return h;
    if(m.heading==null||Math.abs(wrap(h-m.heading))>BEARING*.7)m.heading=h;
    return m.heading;
  }
  // After the last step: turn to face the ball (a pivot on the spot for a big turn, folded into
  // the setup for a small one), step into the stance and lower the club, then waggle at address.
  // Settle timings for a golfer who just walked up: a pivot only for a big turn, then the setup, then a beat at address.
  function settleTimes(m,angle,lefty){
    const facing=angle+(lefty?-1:1)*Math.PI/2,turn=wrap(facing-m.arrivedHeading),size=Math.abs(turn);
    const pivot=size<.45?0:Math.min(560,200+240*size),setup=480;
    return {turn,pivot,setup,end:pivot+setup+160};
  }
  function settle(m,clock,at,angle,club,ball,lefty){
    const since=clock-m.arrivedAt,{turn,pivot,setup,end}=settleTimes(m,angle,lefty),progress=clamp(since/(pivot+setup));
    if(since<pivot){
      const k=smooth(since/pivot);
      return {...at,heading:m.arrivedHeading+turn*k,action:'walk',amp:.25,phase:m.arrivedPhase+since/430,ball,bag:true,settle:progress};
    }
    if(since<pivot+setup)return {...at,heading:angle,action:'setup',club,phase:(since-pivot)/setup,ball,bag:true,settle:progress};
    return null;
  }
  function guestAt(g,state,fraction,clock){
    const look=lookFor(g),pose=guestPose(g,state,fraction,clock,look.lefty);
    if(pose){pose.lefty=look.lefty;pose.build=look.build;pose.style=look.style;pose.tone=look.tone}
    return pose;
  }
  function guestPose(g,state,fraction,clock,lefty){
    const hole=state.holes[g.hole];if(!hole)return null;
    const prior={x:g.priorX??g.x,y:g.priorY??g.y};
    const m=remember(g,clock);
    if(distance(prior,g)>.0001){
      const route=g.travel;
      if(route){
        const len=distance(route.from,route.to);
        // On the final, shorter leg of a walk, keep walking pace and arrive early instead of creeping.
        const leg=distance(prior,g),last=distance(g,route.to)<.0001&&!route.ride,speed=pace(state,route);
        const k=last&&leg<speed?Math.min(1,fraction*speed/Math.max(leg,.0001)):fraction;
        const position=between(prior,g,k);
        const t=len>.0001?distance(route.from,position)/len:1;
        const path=routeForTravel(route,lefty);
        const pose=traveler(path,t,route.ride,g.id*.31,route.odometer||0);
        if(route.stage==='walk'&&!route.toCup)pose.ball=route.to;
        if(pose.action==='walk'){
          const d=travelDistance(path,t,false),left=path.length-d;
          // Shorter first and last steps, so the golfer sets off and arrives on planted feet.
          pose.amp=Math.min(1,.25+d/.45,left/.5);
          if(m){
            if(m.route!==route){m.route=route;m.arrivedAt=null}
            if(t>=1&&m.arrivedAt==null){m.arrivedAt=clock;m.arrivedHeading=m.heading??pose.heading;m.arrivedPhase=pose.phase;m.walkedIn=route.stage==='walk'&&!route.toCup}
            if(t<1)pose.heading=steady(m,pose.heading);
          }
          if(t>=1&&m&&m.arrivedAt!=null&&m.walkedIn){
            const ball=route.to,angle=heading(ball,hole.pin,route.exit),club=window.FairGame.guestClub(ball,hole.pin);
            const at=stance(ball,angle,club,guestScale,lefty);
            return settle(m,clock,at,angle,club,ball,lefty)||{...at,heading:angle,action:'address',club,phase:clock/1850+g.id*.37,ball,bag:true,settle:1};
          }
          if(t>=1){pose.amp=0;if(m&&m.arrivedHeading!=null)pose.heading=m.arrivedHeading}
        }
        return pose;
      }
      const ride=g.phase==='transfer'&&state.holes.length>=9&&state.terrain!=='links';
      return traveler(routeBetween(prior,g,ride),fraction,ride,g.id*.31);
    }
    if(g.phase==='puttPractice'&&g.puttVisit){
      const {from,to}=g.puttVisit,angle=heading(from,to);
      const elapsed=3-g.wait+fraction;
      const cycle=Math.max(0,elapsed)%1;
      const ball=cycle<.86?ballAt(from,to,'putter',clamp((cycle-.3)/.52)):null;
      return {...stance(from,angle,'putter',guestScale,lefty),heading:angle,
        action:elapsed<0?'address':'swing',club:'putter',phase:cycle,ball};
    }
    if(g.phase==='rangePractice'&&g.practice){
      const {from,to,duration,bay}=g.practice,angle=heading(from,to);
      const elapsed=duration-g.wait+fraction;
      const swing=Math.max(0,elapsed)/2%1;
      const pose=stance(from,angle,'iron',guestScale,lefty);
      const flight=clamp((swing-.36)/.56);
      const ball=swing<.93?ballAt(from,to,'iron',flight,bay%2?.25:-.25):null;
      return {...pose,heading:angle,action:elapsed<0?'address':'swing',club:'iron',phase:swing,ball};
    }
    if(g.phase==='rangeQueue'||(g.phase==='transfer'&&distance(g,hole.tee)>.4)){
      return {x:g.x,y:g.y,heading:heading(g,hole.tee),action:'rest',club:'iron',phase:0};
    }
    if(g.phase==='regroup'||g.teeHold){
      const angle=heading(g,hole.pin,g.lastHeading),side=g.id%2?1:-1;
      const offset=.32+(g.id%4)*.13;
      return {x:g.x-Math.sin(angle)*side*offset,y:g.y+Math.cos(angle)*side*offset,
        heading:angle,action:'rest',club:'putter',phase:0};
    }
    if(g.preShot?.type==='read'){
      const elapsed=clamp((g.preShot.duration-g.wait+fraction)/g.preShot.duration);
      const side=Math.min(3,Math.floor(elapsed*4)),angle=heading(g.ball,hole.pin)+side*Math.PI/2;
      return {x:g.ball.x-.67*Math.cos(angle),y:g.ball.y-.67*Math.sin(angle),heading:angle,
        club:'putter',action:'rest',phase:0,ball:g.ball};
    }
    const striking=g.phase==='shot'&&g.from&&g.to;
    const ball=striking?g.from:g.ball,target=striking?(g.landing||g.to):hole.pin;
    const angle=heading(ball,target,g.lastHeading??heading(g,hole.pin));
    const club=striking&&g.shotClub?g.shotClub:window.FairGame.guestClub(ball,hole.pin);
    const at=stance(ball,angle,club,guestScale,lefty);
    // A walk that ends exactly on a minute boundary is first seen here, standing still: count it as the arrival.
    const tr=g.travel;
    if(m&&tr&&m.route===tr&&m.arrivedAt==null&&tr.stage==='walk'&&!tr.toCup&&!tr.ride){
      m.arrivedAt=clock;m.arrivedHeading=m.heading??heading(tr.from,tr.to);m.arrivedPhase=0;m.walkedIn=true;
    }
    // The bag stays down from the end of the walk until the golfer sets off again.
    const walked=!!(m&&m.arrivedAt!=null&&m.walkedIn);
    if(!striking){
      if(walked){const s=settle(m,clock,at,angle,club,ball,lefty);if(s)return s}
      return {...at,heading:angle,action:'address',club,phase:clock/1850+g.id*.37,ball,bag:walked,settle:1};
    }
    const duration=g.shotDuration||2,cycle=clamp((duration-g.wait+fraction)/duration);
    // The swing leads, then the airborne ball and the finish overlap. The ball leaves exactly at impact.
    const strikeAt=club==="putter"?.33:.41,strikeMs=strikeAt*duration*MINUTE_MS;
    // If the shot starts before the golfer has finished stepping into address, finish that first
    // and start the backswing late (and quicker), so impact still lands when the ball leaves.
    let late=0;
    if(walked&&m&&cycle<strikeAt){
      if(m.shotFor!==g.swings){m.shotFor=g.swings;m.shotStart=clock-cycle*duration*MINUTE_MS}
      const left=m.arrivedAt+settleTimes(m,angle,lefty).end-m.shotStart;
      late=clamp(left/strikeMs,0,.6);
      if(cycle/strikeAt<late){const s2=settle(m,clock,at,angle,club,ball,lefty);return s2||{...at,heading:angle,action:'address',club,phase:0,ball,bag:true,settle:1}}
    }
    const u=late?(cycle/strikeAt-late)/(1-late):cycle/strikeAt;
    const swing=cycle<strikeAt?guestBackswing(u,club):Math.min(1,impact+(cycle-strikeAt)*(club==='putter'?1.08:1.6));
    const flight=clamp((cycle-strikeAt)/(.96-strikeAt));
    return {...at,heading:angle,action:'swing',club,phase:swing,ball:ballAt(ball,target,club,flight,g.shotCurve||0),bag:walked,settle:1};
  }
  // Guests' swing rhythm up to impact (u runs 0 to 1): an unhurried takeaway, a held top so the
  // shape registers, then a quick downswing into the ball. Putts keep an even pendulum.
  function guestBackswing(u,club){
    if(club==='putter')return impact*u;
    if(u<.55)return top*smooth(u/.55);
    // Hold with the shaft level; the change of direction belongs to the downswing.
    if(u<.82)return top+.006*(u-.55)/.27;
    const k=(u-.82)/.18;return mix(top+.006,impact,k*k);
  }
  function backswing(elapsed,club){
    const t=clamp(elapsed/(club==='putter'?320:530));return top*t*t*(3-2*t);
  }
  function launch(shot,start,windup){
    const putt=shot.club==='putter',yards=distance(shot.from,shot.to)*A.YARDS;
    const take=(1-clamp(windup/top))*(putt?160:270),down=putt?115:155;
    const air=putt?Math.max(390,Math.min(950,340+yards*15)):Math.max(1000,Math.min(4200,900+yards*9));
    return {...shot,start,windup,take,down,air,release:take+down,duration:take+down+air,heading:heading(shot.from,shot.aim||shot.to),struck:false};
  }
  function playerStroke(f,now){
    const age=Math.max(0,now-f.start),progress=clamp((age-f.release)/f.air);
    let phase;
    if(age<f.take)phase=mix(f.windup,top,age/f.take);
    else if(age<f.release)phase=mix(top,impact,(age-f.take)/f.down);
    else phase=mix(impact,1,clamp((age-f.release)/(f.club==='putter'?315:655)));
    return {...stance(f.from,f.heading,f.club,playerScale),heading:f.heading,action:'swing',club:f.club,phase,
      ball:f.path&&f.club==='putter'?pathAt(f.from,f.path,progress):ballAt(f.from,f.to,f.club,progress,f.curve||0,f.land),contact:age>=f.release,done:age>=f.duration};
  }
  // A putt follows its curved path, quick at first and slowing to a stop.
  function pathAt(from,pts,t){
    const total=pts[pts.length-1].along||1,want=total*(1-(1-clamp(t))*(1-clamp(t)));let prev={...from,along:0};
    for(const q of pts){if(q.along>=want){const k=(want-prev.along)/((q.along-prev.along)||1);return {x:prev.x+(q.x-prev.x)*k,y:prev.y+(q.y-prev.y)*k,height:0}}prev=q}
    return {x:prev.x,y:prev.y,height:0};
  }
  function ballAt(from,to,club,t,curve=0,land=null){
    t=clamp(t);
    // With a landing spot, fly to it, take a short hop, then roll out to where the ball stopped.
    if(land&&club!=='putter'&&distance(land,to)>.02){
      const air=distance(from,land),peak=Math.min(78,6+air*(club==='wedge'?7:club==='driver'?5.3:6));
      if(t<=.8){const k=t/.8,point=between(from,land,k);
        if(air>.01){const bend=Math.sin(Math.PI*k)*Math.min(.4,air*.035)*curve;point.x-=(land.y-from.y)/air*bend;point.y+=(land.x-from.x)/air*bend}
        return {...point,height:4*peak*k*(1-k)}}
      const k=(t-.8)/.2,along=1-(1-k)*(1-k),hop=k<.3?.12*peak*4*(k/.3)*(1-k/.3):0;
      return {...between(land,to,along),height:hop};
    }
    const tiles=distance(from,to);let along,height=0;
    if(club==='putter')along=1-(1-t)*(1-t);
    else{
      const carry=club==='wedge'?.94:club==='driver'?.83:.88;
      const peak=Math.min(78,6+tiles*(club==='wedge'?7:club==='driver'?5.3:6));
      if(t<=.84){const k=t/.84;along=carry*k;height=4*peak*k*(1-k)}
      else if(t<=.94){const k=(t-.84)/.10;along=mix(carry,(1+carry)/2,k);height=(club==='wedge'?.09:.15)*peak*4*k*(1-k)}
      else{const k=(t-.94)/.06;along=mix((1+carry)/2,1,1-(1-k)*(1-k))}
    }
    const point=between(from,to,along);
    if(club!=='putter'&&tiles>.01&&t<.84){
      const bend=Math.sin(Math.PI*t/.84)*Math.min(.4,tiles*.035)*curve;
      point.x-=(to.y-from.y)/tiles*bend;point.y+=(to.x-from.x)/tiles*bend;
    }
    return {...point,height};
  }
  window.FairMotion=Object.freeze({lookFor,guestScale,playerScale,bearings,bearingIndex,contact,stance,heading,guestAt,routeBetween,routeForTravel,travelDistance,onPath,traveler,backswing,launch,playerStroke});
})();
