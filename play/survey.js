(window.FairBuild||={})['survey.js']='sig9004';
/* Physical conditions along the holes. Rebuilt after a course edit, independent
   of past reviews. Distances stay in tiles until displayed in yards. */
(() => {
  'use strict';
  const A=window.FairWorld,dist=A.distance,limit=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const blend=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const treeTypes=new Set(['oak','pine','birch','cypress','palm']);
  const pavedSteps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  function lineFor(h){return h.points?h.points.map(([x,y])=>({x,y})):[h.tee,h.pin]}
  function crossing(a,b,c,d){
    const u=b.x-a.x,v=b.y-a.y,w=d.x-c.x,z=d.y-c.y,det=u*z-v*w;
    if(Math.abs(det)<.00001)return false;
    const t=((c.x-a.x)*z-(c.y-a.y)*w)/det,k=((c.x-a.x)*v-(c.y-a.y)*u)/det;
    return t>=0&&t<=1&&k>=0&&k<=1?{x:a.x+u*t,y:a.y+v*t}:null;
  }
  function create(state){
    let landscape=null,plans=null;
    const links=new Map(),snackSites=new Map();
    function invalidate(){landscape=null;plans=null;links.clear();snackSites.clear()}
    function terrain(x,y){return A.material(state,x,y)}
    function land(){
      if(landscape)return landscape;
      const props=A.props(state),trees=new Map(),huts=[],flowers=new Map(),landmarks=[];
      const restrooms=[{x:9.65,y:6.65,kind:'restroom'}];
      for(const p of props){
        if(treeTypes.has(p.kind)&&!window.FairGame?.disasters?.fallenAt(p))trees.set(A.key(p.x,p.y),p);
        if(A.tools[p.kind]?.landmark)landmarks.push(p);
        if(p.kind==='kiosk')huts.push(p);
        if(p.kind==='restroom')restrooms.push(p);
        if(A.amenities[p.kind]||['flowers','bench','piggy','waterfall','duckling','windmill','flamingo','saucer','gumball','beacon','rock','reeds'].includes(p.kind))flowers.set(A.key(p.x,p.y),p);
      }
      // Anything the owner planted or placed for looks, on every landscape. Food, restrooms and buildings don't count.
      const planted=new Map();
      for(const p of props)if(state.props[A.key(p.x,p.y)]&&!A.amenities[p.kind]&&!['kiosk','restroom','worksite'].includes(p.kind))planted.set(A.key(p.x,p.y),p);
      const cells=new Set(A.basePathCells);
      for(const [k,surface] of Object.entries(state.tiles)){
        if(surface==='path')cells.add(k);else cells.delete(k);
      }
      const nodes=new Map();
      for(const key of cells){
        const [i,j]=key.split(',').map(Number),x=i+.5,y=j+.5;
        if(!A.valid(x,y)||A.houseArea(x,y)||window.FairGame?.disasters?.blocked({x,y}))continue;
        if(state.holes.filter((h,i)=>i>=3||h.rerouted).some(h=>A.pinSurface(x,y,h)))continue;
        // Follow the drawn line of a painted path, which runs off-center on diagonals.
        nodes.set(key,{x,y,...(state.tiles[key]==='path'?A.pathPoint(state,key):null),i,j,neighbors:[],group:-1});
      }
      for(const p of nodes.values())for(const [dx,dy] of pavedSteps){
        const q=nodes.get((p.i+dx)+','+(p.j+dy));if(!q)continue;
        // Painted tiles that touch at a corner are drawn joined, so they count as joined.
        const painted=state.tiles[p.i+','+p.j]==='path'&&state.tiles[q.i+','+q.j]==='path';
        if(dx&&dy&&!painted&&!nodes.has((p.i+dx)+','+p.j)&&!nodes.has(p.i+','+(p.j+dy)))continue;
        p.neighbors.push(q);
      }
      const sizes=[];
      for(const p of nodes.values())if(p.group<0){
        const id=sizes.length,queue=[p];p.group=id;
        for(let i=0;i<queue.length;i++)for(const q of queue[i].neighbors)if(q.group<0){q.group=id;queue.push(q)}
        sizes.push(queue.length);
      }
      landscape={trees,huts,restrooms,flowers,planted,nodes,sizes,landmarks};return landscape;
    }
    function nearby(map,p,r){
      const result=[];
      for(let y=Math.floor(p.y-r);y<=p.y+r;y++)for(let x=Math.floor(p.x-r);x<=p.x+r;x++){
        const q=map.get(x+','+y);if(q&&dist(p,q)<=r)result.push(q);
      }
      return result;
    }
    function dry(a,b){
      const n=Math.max(1,Math.ceil(dist(a,b)*2));
      for(let i=1;i<n;i++){const p=blend(a,b,i/n),mat=terrain(p.x,p.y);if(mat==='water'||mat==='outside'||A.houseArea(p.x,p.y)||window.FairGame?.disasters?.blocked(p))return false}
      return true;
    }
    function landmarkAt(p,seen){
      let closest=null,radius=A.sceneryRange.landmark;
      for(const item of land().landmarks){
        if(seen.includes(item.kind))continue;
        const d=dist(item,p);
        if(d<=radius){radius=d;closest=item}
      }
      return closest;
    }
    function snackReach(p,hut){
      return dist(p,hut)<=A.sceneryRange.snack&&dry(p,hut);
    }
    function serviceRange(kind){
      return kind==='kiosk'?A.sceneryRange.snack:kind==='restroom'?A.sceneryRange.restroom:0;
    }
    function restroomAt(p){
      return !!land().restrooms.find(site=>dist(p,site)<=A.sceneryRange.restroom&&dry(p,site));
    }
    function coverageTiles(origin,kind){
      const service=serviceRange(kind),result=[];
      const r=service||(A.tools[kind].landmark?A.sceneryRange.landmark:A.sceneryRange.view);
      for(let y=Math.ceil(origin.y-r-.5);y<=origin.y+r-.5;y++){
        for(let x=Math.ceil(origin.x-r-.5);x<=origin.x+r-.5;x++){
          const p={x:x+.5,y:y+.5};
          if(!A.valid(p.x,p.y)||dist(p,origin)>r)continue;
          if(service&&(A.houseArea(p.x,p.y)||terrain(p.x,p.y)==='water'||!dry(p,origin)))continue;
          result.push(p);
        }
      }
      return result;
    }
    function existingCoverage(kind){
      const map=land(),group=serviceRange(kind)||A.tools[kind].landmark?kind:'scenicView';
      map.coverage??=new Map();
      if(!map.coverage.has(group)){
        const covered=new Map();
        const sources=group==='scenicView'?map.flowers.values():group==='kiosk'?map.huts:group==='restroom'?map.restrooms:map.landmarks.filter(p=>p.kind===kind);
        for(const item of sources)for(const p of coverageTiles(item,kind))covered.set(A.key(p.x,p.y),p);
        map.coverage.set(group,covered);
      }
      return map.coverage.get(group);
    }
    function snackAt(p){
      for(const hut of land().huts)if(snackReach(p,hut))return hut;
      return null;
    }
    function pathAt(p){
      const map=land(),node=map.nodes.get(A.key(p.x,p.y));
      return !!node&&map.sizes[node.group]>=3;
    }
    function pathLink(from,to){
      const direct=dist(from,to);if(direct<.7)return null;
      const key=[from.x,from.y,to.x,to.y].map(v=>Math.round(v*4)).join(',');
      if(links.has(key))return links.get(key);
      const map=land(),candidates=p=>nearby(map.nodes,p,3.45).filter(q=>map.sizes[q.group]>=3&&dry(p,q)).sort((a,b)=>dist(a,p)-dist(b,p));
      const start=candidates(from),finish=candidates(to);
      let pair=null,best=Infinity;
      for(const a of start)for(const b of finish){
        if(a.group!==b.group||a===b||dist(a,b)<Math.min(1.4,direct*.34))continue;
        const score=dist(from,a)+dist(to,b)+.15*dist(a,b);
        if(score<best){pair=[a,b];best=score}
      }
      let route=null;
      if(pair){
        const [a,b]=pair,parents=new Map([[a,null]]),queue=[a];
        for(let i=0;i<queue.length&&!parents.has(b);i++)for(const q of queue[i].neighbors)if(!parents.has(q)){parents.set(q,queue[i]);queue.push(q)}
        if(parents.has(b)){
          const nodes=[];for(let q=b;q;q=parents.get(q))nodes.push({x:q.x,y:q.y});nodes.reverse();
          const pavement=nodes.reduce((v,p,i)=>v+(i?dist(p,nodes[i-1]):0),0);
          const length=dist(from,a)+pavement+dist(b,to);
          if(length<=direct*1.65+1.5)route={nodes,length,share:pavement/length};
        }
      }
      links.set(key,route);return route;
    }
    function treeAt(p){return land().trees.get(A.key(p.x,p.y))}
    function treeOnShot(from,to,club){
      const range=dist(from,to);if(range<1.4||club==='putter')return null;
      const ux=(to.x-from.x)/range,uy=(to.y-from.y)/range,seen=new Set();
      const steps=Math.ceil(range/.72),trees=land().trees;
      for(let i=1;i<=steps;i++)for(const tree of nearby(trees,blend(from,to,i/steps),1.45)){
        if(seen.has(tree))continue;seen.add(tree);
        const dx=tree.x-from.x,dy=tree.y-from.y,along=dx*ux+dy*uy,t=along/range;
        if(along<.72||t>1.04||Math.abs(dx*uy-dy*ux)>.52*tree.scale+.16)continue;
        const elevation=Math.max(0,Math.sin(Math.PI*t))*(club==='wedge'?1.55:1.12)*(.63+range*.15);
        if(elevation<1.07*tree.scale)return {tree,along};
      }
      return null;
    }
    function inspect(h,index,lines){
      const line=lines[index],legs=line.slice(1).map((p,i)=>dist(line[i],p)),length=legs.reduce((n,l)=>n+l,0);
      // From 27 holes the second course has its own start. Each course starts from the clubhouse or the golf lodge, whichever is closer.
      const split=state.holes.length>=27,opens=!index||(split&&index===18);
      const incoming=!opens?state.holes[index-1].pin:{...A.startBase(h.tee,state).door};
      const link=pathLink(incoming,h.tee),walk=dist(incoming,h.tee);
      const n=Math.max(7,Math.min(34,Math.ceil(length*1.2))),map=land();
      let leg=0,start=0,risk=0,choice=0,forced=0,blocked=0,framed=0,clean=0,sidePath=0,details=0,dressed=0;
      let treeSpot=null,hardSpot=null;
      const stations=[],food=[];
      for(let i=0;i<n;i++){
        const d=length*(.06+.88*i/(n-1));
        while(leg<legs.length-1&&start+legs[leg]<d){start+=legs[leg];leg++}
        const a=line[leg],b=line[leg+1],len=legs[leg]||1,q=blend(a,b,(d-start)/len),nx=-(b.y-a.y)/len,ny=(b.x-a.x)/len;
        let danger=0,clear=0,groomed=0;
        for(const side of [-1.9,-.95,0,.95,1.9]){
          const x=q.x+nx*side,y=q.y+ny*side,mat=terrain(x,y);
          const obstruction=nearby(map.trees,{x,y},.72).length>0;
          if(mat==='water'||mat==='outside')danger+=1;
          else if(mat==='bunker')danger+=.72;
          else if(mat==='heather'||mat==='fescue')danger+=.4;
          else if(obstruction)danger+=.83;
          else{clear++;if(['fairway','green','tee','fringe'].includes(mat))groomed++}
        }
        const inside=nearby(map.trees,q,1.13),edges=nearby(map.trees,q,4.6).filter(p=>dist(p,q)>2.05);
        if(inside.length){blocked++;treeSpot??=inside[0]}
        if(edges.length)framed++;
        if(nearby(map.flowers,q,A.sceneryRange.view).length)details++;
        if(nearby(map.planted,q,A.sceneryRange.view).length)dressed++;
        if(nearby(map.nodes,q,2.15).some(p=>map.sizes[p.group]>=4))sidePath++;
        risk+=danger/5;clean+=groomed/5;
        if(danger>.4&&clear>=2)choice++;
        if(clear<2){forced++;hardSpot??=q}
        stations.push(q);food.push(!!snackAt(q));
      }
      const shortWay=dist(h.tee,h.pin),bend=limit((length/Math.max(1,shortWay)-1)*9,0,1);
      const crossings=[];let crossPoint=null;
      lines.forEach((other,j)=>{
        if(j===index)return;
        for(let i=1;i<line.length;i++)for(let k=1;k<other.length;k++){
          const at=crossing(line[i-1],line[i],other[k-1],other[k]);
          if(at&&!crossings.includes(state.holes[j].id)){crossings.push(state.holes[j].id);crossPoint??=at}
        }
      });
      const parRun=index>=2&&!(split&&(index===18||index===19))&&state.holes[index-1].par===h.par&&state.holes[index-2].par===h.par&&
        Math.abs(state.holes[index-1].yards-h.yards)<45&&Math.abs(state.holes[index-2].yards-h.yards)<45;
      const share=link?.share||0;
      const layout=limit(92-Math.max(0,walk-4)*2.5*(1-.57*share)-Math.min(34,crossings.length*24)-(parRun?13:0)-Math.max(0,.55-clean/n)*19);
      const paths=limit((walk<3.5?77:walk<7?61:43)+share*(walk<3.5?12:42)+sidePath/n*13);
      const trees=limit(72+framed/n*23+Math.min(5,details/n*12)-blocked/n*91);
      const difficulty=limit(14+risk/n*67+choice/n*22+forced/n*40+blocked/n*39+bend*8+Math.min(14,h.yards/43),3,98);
      const mid=stations[Math.floor(n*.62)];
      return {h,incoming,walk,link,share,sidePath:sidePath/n,layout,paths,trees,framed:framed/n,dressed:dressed/n,blocked:blocked/n,difficulty,forced:forced/n,
        choices:choice/n,crossings,crossPoint,parRun,stations,food,length,treeSpot,hardSpot,mid,foodPoint:mid};
    }
    function holes(){
      if(plans)return plans;
      const lines=state.holes.map(lineFor);
      plans=state.holes.map((h,i)=>inspect(h,i,lines));
      let gap=0,holesWithoutRestroom=0;
      for(const plan of plans){
        if(plans.length>=27&&plan.h.id===19){gap=0;holesWithoutRestroom=0}
        const walkPoints=[plan.incoming,...(plan.link?.nodes||[]),plan.h.tee],samples=[];
        for(let i=1;i<walkPoints.length;i++){
          const a=walkPoints[i-1],b=walkPoints[i],n=Math.max(1,Math.ceil(dist(a,b)/1.8));
          for(let k=1;k<=n;k++)samples.push(blend(a,b,k/n));
        }
        const service=[...samples,...plan.stations],available=[...samples.map(p=>!!snackAt(p)),...plan.food];
        plan.restroom=service.some(restroomAt)||restroomAt(plan.h.pin);
        holesWithoutRestroom=plan.restroom?0:holesWithoutRestroom+1;
        plan.restroomGap=holesWithoutRestroom;
        let previous=plan.incoming,longest=0,opportunities=0;plan.service=[];
        for(let i=0;i<service.length;i++){
          const p=service[i],step=dist(previous,p);gap+=step;previous=p;
          plan.service.push({p,step,served:available[i]});
          if(gap>longest){longest=gap;plan.foodPoint=p}
          if(available[i]){gap=0;opportunities++}
        }
        gap+=dist(previous,plan.h.pin);
        plan.snackGap=Math.max(longest,gap);plan.hasStop=opportunities>0;
        plan.snacks=limit(94-Math.max(0,plan.snackGap-12)*2.35,18,96);
      }
      return plans;
    }
    function snackSite(holeId=0){
      if(snackSites.has(holeId))return snackSites.get(holeId);
      const plans=holes(),stops=plans.flatMap(plan=>plan.service),candidates=new Map(),map=land();
      for(const plan of plans){
        if(holeId&&plan.h.id!==holeId)continue;
        for(const [i,station] of plan.stations.entries()){
          if(i%2)continue;
          const next=plan.stations[Math.min(i+1,plan.stations.length-1)],dx=next.x-station.x,dy=next.y-station.y,len=Math.hypot(dx,dy)||1;
          for(const side of [-1.6,1.6]){
            const x=Math.floor(station.x-dy/len*side)+.5,y=Math.floor(station.y+dx/len*side)+.5,k=A.key(x,y);
            if(candidates.has(k)||!A.valid(x,y)||A.protectedArea(state,x,y)||map.trees.has(k)||snackAt({x,y}))continue;
            if(['water','bunker','path'].includes(terrain(x,y)))continue;
            candidates.set(k,{x,y,hole:plan.h.id});
          }
        }
      }
      function missed(candidate){
        let gap=0,cost=0;
        for(const {p,step,served} of stops){
          cost+=Math.min(step,Math.max(0,gap+step-14));gap+=step;
          const within=candidate&&snackReach(p,candidate);
          if((served||within)&&gap>=10)gap=0;
        }
        return cost;
      }
      const current=missed(null);let best=null,saving=.05;
      for(const p of candidates.values()){
        const gain=current-missed(p);if(gain>saving){saving=gain;best=p}
      }
      snackSites.set(holeId,best);return best;
    }
    function shotScene(from,to){
      const map=land(),looks=[.16,.5,.84];let framed=0,blocked=0;
      for(const t of looks){
        const p=blend(from,to,t),around=nearby(map.trees,p,4.6);
        if(around.some(tree=>dist(p,tree)<1.13))blocked++;
        if(around.some(tree=>dist(p,tree)>2.05))framed++;
      }
      return {blocked:blocked/looks.length,framed:framed/looks.length};
    }
    return {invalidate,holes,pathLink,pathAt,landmarkAt,coverageTiles,existingCoverage,snackReach,snackAt,snackSite,treeAt,treeOnShot,shotScene};
  }
  window.FairSurvey=Object.freeze({create,crossing});
})();
