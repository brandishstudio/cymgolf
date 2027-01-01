(window.FairBuild||={})['world.js']='sig192';
/* The course is simulated in tiles. The renderer projects these same coordinates. */
(() => {
  'use strict';
  const YARDS = 21, HOUSE = {x:7.6,y:5.65};
  function parcel(minX,minY,width,height) {
    return Object.freeze({minX,minY,maxX:minX+width,maxY:minY+height,width,height});
  }
  const starter=parcel(0,0,29,26);
  // Starting grounds hold 9 holes. Two land purchases grow the property to
  // 13 holes and then the full 18. Two more add a second course: 27 holes to the west and
  // 36 to the north (the sea is on the east side of the coast and links). Each parcel contains the one before it.
  const estates={9:parcel(-14,-13,58,52),13:parcel(-21,-19,72,65),18:parcel(-29,-26,87,78),27:parcel(-60,-26,118,78),36:parcel(-60,-58,118,110)};
  // The land past the first 18 is only generated once a club buys it.
  let extent=estates[18];
  let grounds=estates[9];
  // A signature course (signature.js) brings its own land, ground and wind in place of a generated landscape.
  let own=null;
  function setOwn(o){own=o;grounds=extent=o.parcel}
  function openGrounds(size){if(own)return;grounds=estates[size]||estates[9];extent=size>18?estates[36]:estates[18]}
  const key = (x,y) => Math.floor(x) + ',' + Math.floor(y);
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function hash(x,y,seed=0) {
    let n=Math.imul(x+135,374761393)+Math.imul(y-257,668265263)+Math.imul(seed+1,69069);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function originalLand(x,y) {
    const i=Math.floor(x),j=Math.floor(y),W=starter.width,H=starter.height;
    if(i<0||j<0||i>=W||j>=H)return false;
    if(i+j<3||(W-1-i)+j<3||i+H-1-j<4||W+H-2-i-j<4)return false;
    if((i===0&&(j<6||j>20))||(j===0&&(i<6||i>22)))return false;
    return !((i===W-1&&(j<4||j>20))||(j===H-1&&(i<5||i>21)));
  }
  function valid(x,y,b=grounds) {
    const i=Math.floor(x)-b.minX,j=Math.floor(y)-b.minY;
    if(i<0||j<0||i>=b.width||j>=b.height)return false;
    if(own&&!own.inside(i+b.minX,j+b.minY))return false;
    const oppositeX=b.width-1-i,oppositeY=b.height-1-j;
    return i+j>=3&&oppositeX+j>=4&&i+oppositeY>=4&&oppositeX+oppositeY>=5;
  }
  function curve(points) {
    const line=[];
    for(let j=0;j<points.length-1;j++) {
      const a=points[Math.max(j-1,0)], b=points[j], c=points[j+1], d=points[Math.min(points.length-1,j+2)];
      for(let i=0;i<6;i++) {
        const t=i/6,t2=t*t,t3=t2*t;
        const v=k=>0.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3);
        line.push([v(0),v(1)]);
      }
    }
    return [...line,points.at(-1)];
  }
  function lineGeom(points) {
    const bounds=[Infinity,Infinity,-Infinity,-Infinity],segments=[];
    for(let i=0;i<points.length;i++) {
      const [x,y]=points[i];
      bounds[0]=Math.min(bounds[0],x); bounds[1]=Math.min(bounds[1],y);
      bounds[2]=Math.max(bounds[2],x); bounds[3]=Math.max(bounds[3],y);
      if(i) {
        const [a,b]=points[i-1], dx=x-a, dy=y-b;
        segments.push([a,b,dx,dy,1/(dx*dx+dy*dy || 1)]);
      }
    }
    return {segments,bounds};
  }
  function nearLine(x,y,line,width) {
    const b=line.bounds;
    if(x<b[0]-width || y<b[1]-width || x>b[2]+width || y>b[3]+width) return false;
    const w2=width*width;
    for(const [a,b,dx,dy,inv] of line.segments) {
      const t=clamp(((x-a)*dx+(y-b)*dy)*inv,0,1);
      if((x-a-t*dx)**2+(y-b-t*dy)**2 < w2) return true;
    }
    return false;
  }
  const holes = [
    {name:'Meadow run',par:3,tee:{x:8.7,y:10.7},pin:{x:5.1,y:18.8},points:[[8.7,10.7],[7.2,13.3],[6.4,16],[5.1,18.8]]},
    {name:'Willow bend',par:4,tee:{x:8.4,y:21.6},pin:{x:19.6,y:21},points:[[8.4,21.6],[11.8,21.6],[15.1,23],[17.2,22.8],[19.6,21]]},
    {name:'The lookout',par:4,tee:{x:23.8,y:19.5},pin:{x:21.7,y:5.1},points:[[23.8,19.5],[23.5,16.5],[24.1,13.6],[24.3,10.8],[22,7.8],[21.7,5.1]]}
  ].map((h,i)=>({...h,id:i+1,yards:Math.round(curve(h.points).reduce((sum,p,i,line)=>sum+(i?Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0),0)*YARDS)}));
  const courses=holes.map(h=>lineGeom(curve(h.points)));
  const paths=[
    [[7.2,5.7],[9.9,7.6],[9.8,10.3],[9.5,13.7],[8.9,16.2],[8.2,19.1],[7.2,21.1]],
    [[7.2,21.1],[10,19.3],[14.6,19.5],[18.6,18.5],[20.7,17.6],[22,19.2],[23.9,20.7]],
    [[9.5,7.4],[11.8,7.9],[13.7,7],[16.5,5.8],[19.2,5.9],[20,7.2],[20.9,9.3],[21.4,13.1],[20.1,16.6],[20.7,17.6]],
    [[6.5,1.5],[6.5,3.2],[7.2,5.7]]
  ].map(p=>lineGeom(curve(p)));
  const sand=[
    [4.25,16.7,1.65,0.7,-.45],[7.6,19.3,1.22,.64,.25],
    [13,23.6,1.4,.7,-.2],[18.2,20,1.52,.72,-.56],
    [23.6,7,1.6,.7,.5],[25.4,13.9,.9,1.7,.4],
    [20.5,4.15,1.1,.58,-.25]
  ];
  function inOval(x,y,cx,cy,rx,ry,angle=0,wobble=0) {
    const dx=x-cx,dy=y-cy;
    if(Math.abs(dx)>rx+ry || Math.abs(dy)>rx+ry) return false;
    const c=Math.cos(angle),s=Math.sin(angle),a=(dx*c+dy*s)/rx,b=(-dx*s+dy*c)/ry;
    return a*a+b*b < 1+wobble*(Math.sin(3*dx+.5*dy)+.65*Math.sin(dx-3.1*dy));
  }
  const outerPonds=[
    [-6.6,21.7,2.8,2.2,.46],[35.6,6.3,3.4,2.15,-.49],[8.6,-8.3,2.4,1.55,.22],
    [30.5,32.7,2.45,1.55,.55],[-20.3,7,3.8,2.1,.32],[47.6,30,3.3,2.45,-.3],
    [26.3,-19.2,3.7,1.8,-.5],[-7.8,44.5,3.5,2.35,.18]
  ];
  // Most of the outer property is open meadow. Index pond candidates by tile
  // so the renderer can sample shoreline pixels without searching the estate.
  const pondCells=new Map();
  for(const spec of outerPonds){
    const [x,y,rx,ry]=spec,r=Math.ceil(Math.max(rx,ry)*1.25)+1;
    for(let j=Math.floor(y)-r;j<=Math.floor(y)+r;j++)for(let i=Math.floor(x)-r;i<=Math.floor(x)+r;i++){
      const k=(j+50)*160+i+60;
      const list=pondCells.get(k)||[];list.push(spec);pondCells.set(k,list);
    }
  }
  function outerWater(x,y) {
    const specs=pondCells.get((Math.floor(y)+50)*160+Math.floor(x)+60);
    return !!specs&&specs.some(p=>inOval(x,y,...p,.10));
  }
  function openMeadow(i,j){
    if(landscape)return false;
    const outsideStarter=i<0||j<0||i>=starter.width||j>=starter.height;
    return outsideStarter&&!pondCells.has((j+50)*160+i+60);
  }
  function lake(x,y) {
    if(x>8&&x<21&&y>8&&y<18.2) {
      return inOval(x,y,14.4,12.9,3.85,2.9,-.6,.11)||inOval(x,y,16.0,14.6,3.0,1.8,.5,.09)||inOval(x,y,12.45,13.8,1.9,2.05,.1,.10);
    }
    return outerWater(x,y);
  }
  function pinSurface(x,y,h) {
    if(own)return Math.abs(x-h.tee.x)<.6&&Math.abs(y-h.tee.y)<.5?'tee':null;
    if(inOval(x,y,(h.home||h.pin).x,(h.home||h.pin).y,1.57,1.18,-.26,.09)) return 'green';
    if(Math.abs(x-h.tee.x)<.77 && Math.abs(y-h.tee.y)<.65) return 'tee';
    return null;
  }
  function originalMaterial(x,y,layouts) {
    if(x<0||y<0||x>=starter.width||y>=starter.height)return outerWater(x,y)?'water':'rough';
    for(const h of holes){if(layouts?.[h.id-1]?.rerouted)continue;const special=pinSurface(x,y,h);if(special)return special}
    if(lake(x,y))return 'water';
    for(const b of sand) if(inOval(x,y,...b,.18)) return 'bunker';
    for(const p of paths) if(nearLine(x,y,p,.29))return 'path';
    if(inOval(x,y,7.9,6.1,2.9,1.85,.05,.02)) return 'path';
    for(let i=0;i<courses.length;i++){
      if(layouts?.[i]?.rerouted)continue;
      const width=1.64+.33*Math.sin(x*.7+y*.65+i)+.16*Math.sin(y*1.2-x*.34);
      if(nearLine(x,y,courses[i],width))return 'fairway';
      if(nearLine(x,y,courses[i],width+.42))return 'fringe';
    }
    return 'rough';
  }
  const terrains=Object.freeze({
    countryside:{name:'Rolling countryside', description:'Gentle hills, oak and birch woods, hawthorn hedgerows and reed-fringed ponds. Look for rabbits, ducks and foxes.',
      height:5, trees:.24, ponds:9, creek:true, sand:.79, wind:5},
    mountain:{name:'Mountain valley', description:'Pine and aspen slopes, granite outcrops and a creek. Deer cross the fairways and hawks circle overhead.',
      height:13, trees:.39, ponds:3, creek:true, sand:.86, wind:8},
    coast:{name:'Coastal cliffs', description:'Rocky headlands, wind-bent cypress and coastal scrub above the sea. Gulls ride the breeze and deer wander the fairways.',
      height:8, trees:.065, ponds:1, shore:32, sand:.78, wind:12},
    desert:{name:'Desert oasis', description:'Fan palms around a spring-fed oasis, with cactus, creosote and dry washes beyond. Watch for lizards, jackrabbits and hawks.',
      height:6, trees:.018, ponds:1, sand:.59, wind:8},
    links:{name:'Irish Links', description:'Tall marram dunes, golden gorse and no trees, with the ocean on one side. Watch for hares, rabbits, gulls and heavy gusts.',
      height:5, trees:.009, ponds:0, shore:31, sand:.80, wind:14}
  });
  // What grows and lives in each landscape. The build menu, the generated
  // scenery, ambient wildlife and wildlife incidents all read these rules.
  const NATURAL=new Set(['oak','pine','birch','flowers','rock','reeds','bush','hawthorn','cypress','palm','cactus','creosote','gorse','marram']);
  const LEGACY_NATURAL=['oak','pine','birch','flowers','rock','reeds'];
  const flora=Object.freeze({
    countryside:{natural:['oak','birch','hawthorn','flowers','rock','reeds'],wildlife:['rabbit','duck','fox'],incidents:['boar','goose'],
      names:{flowers:['Wildflowers','Scatter meadow flowers such as ox-eye daisies and poppies.']}},
    mountain:{natural:['pine','birch','rock','flowers','reeds'],wildlife:['deer','hawk'],incidents:['boar','goose'],
      names:{birch:['Aspen grove','Plant quaking aspen, the white-barked tree of mountain meadows.'],rock:['Granite boulders','Set weathered granite alongside the fairway.'],flowers:['Alpine wildflowers','Add columbine and paintbrush color to a mountain meadow.']}},
    coast:{natural:['cypress','bush','rock','flowers','reeds'],wildlife:['gull','deer'],incidents:['boar','goose'],
      names:{bush:['Coastal scrub','Low, salt-tolerant shrubs that hug the bluffs.'],rock:['Sea rocks','Craggy headland stone weathered by spray.'],flowers:['Sea thrift','Pink cushions of thrift that flower on the cliff tops.']}},
    desert:{natural:['palm','cactus','creosote','rock','flowers','reeds'],wildlife:['lizard','hawk','jackrabbit'],incidents:['goose'],surfacesHidden:['heather'],
      names:{flowers:['Desert wildflowers','Globemallow and desert marigold for a splash of spring color.'],reeds:['Oasis reeds','Plant reeds where the spring meets the pond.']}},
    links:{natural:['gorse','marram','rock','flowers'],wildlife:['hare','rabbit','gull'],incidents:['goose'],
      names:{flowers:['Dune wildflowers','Bird’s-foot trefoil and wild thyme that carpet the fixed dunes.'],rock:['Stone outcrop','A low outcrop of weathered coastal stone.']}}
  });
  function toolAllowed(terrain,id){
    if(id==='pot')return terrain==='links';
    if(tools[id]?.prize)return !!window.FairSignature?.has(id);
    const rules=flora[terrain];
    if(NATURAL.has(id))return rules?rules.natural.includes(id):LEGACY_NATURAL.includes(id);
    return !rules?.surfacesHidden?.includes(id);
  }
  function toolName(terrain,id){return flora[terrain]?.names?.[id]?.[0]||tools[id]?.name||id}
  function toolHint(terrain,id){return flora[terrain]?.names?.[id]?.[1]||tools[id]?.hint||''}
  function incidentAllowed(terrain,id){
    const rules=flora[terrain];
    return !rules||!['boar','goose'].includes(id)||rules.incidents.includes(id);
  }
  function chooseTerrain(choice,seed){
    const ids=Object.keys(terrains);
    if(choice==='random')return ids[Math.floor(hash(seed,19,495)*ids.length)];
    return ids.includes(choice)?choice:null;
  }
  let landscape=null;
  function shoreX(y){if(own)return own.shoreX(y);return landscape?.shore==null?null:landscape.shore+Math.sin(y*.18+landscape.phase)*1.65}
  function oceanAt(x,y){
    return (own||landscape?.shore!=null)&&shoreX(y)!=null&&(x-shoreX(y))*(own?.side||1)>0;
  }
  function windAt(s){
    if(!s.terrain||!landscape?.profile)return null;
    if(own)return own.wind(s);
    const {profile,seed}=landscape, period=Math.floor(s.minutes/35);
    const strength=hash(s.day,period,seed+311);
    const gust=s.terrain==='links'&&strength>.70;
    const mph=gust?Math.round(24+hash(period,s.day,seed+313)*12):Math.round(2+strength*profile.wind);
    // Coastal wind usually blows inland from the ocean on the east side.
    const angle=profile.shore==null?hash(s.day,period,seed+317)*2*Math.PI:Math.PI+(hash(s.day,period,seed+317)-.5)*1.3;
    const direction=['east','southeast','south','southwest','west','northwest','north','northeast'][(Math.round(angle/(Math.PI/4))+8)%8];
    return {x:Math.cos(angle),y:Math.sin(angle),mph,gust,direction};
  }
  const legacyProps={};
  function smoothNoise(x,y,seed){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const a=u*u*(3-2*u),b=v*v*(3-2*v);
    return (1-b)*(hash(i,j,seed)*(1-a)+hash(i+1,j,seed)*a)+
      b*(hash(i,j+1,seed)*(1-a)+hash(i+1,j+1,seed)*a);
  }
  // Irish Links dunes: tall ridges that run parallel to the shore with low
  // corridors between them. The starter holes, paths and clubhouse sit in
  // carved-out corridors, and saddles let new holes cross from one valley
  // to the next. Heights are cached on a grid because the renderer samples
  // terrain per pixel.
  const DUNE_HEIGHT=16, DUNE_PERIOD=16, DUNE_HALF_WIDTH=4.5;
  let duneGrid=null;
  function lineDistance(x,y,line){
    let best=Infinity;
    for(const [a,b,dx,dy,inv] of line.segments){
      const t=clamp(((x-a)*dx+(y-b)*dy)*inv,0,1);
      best=Math.min(best,Math.hypot(x-a-t*dx,y-b-t*dy));
    }
    return best;
  }
  const smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  function rawDune(x,y){
    const {seed,phase}=landscape;
    const u=x+3.4*Math.sin(y*.11+phase)+4*(smoothNoise(x/11,y/11,seed+61)-.5);
    const t=((u/DUNE_PERIOD)%1+1)%1, d=Math.abs(t-.5)*DUNE_PERIOD;
    const ridge=d<DUNE_HALF_WIDTH?(1-(d/DUNE_HALF_WIDTH)**2)**2:0;
    const along=.45+.85*smoothNoise(x/7,y/8,seed+67);
    const hummocks=.25+.75*smoothNoise(x/3.2,y/3.2,seed+71);
    const corridor=Math.min(...courses.map(c=>lineDistance(x,y,c)),...paths.map(p=>lineDistance(x,y,p)+.8));
    const clear=smoothstep(3,6.5,corridor)*smoothstep(4,8.5,Math.hypot(x-HOUSE.x,y-HOUSE.y));
    return DUNE_HEIGHT*ridge*along*(.75+.25*hummocks)*clear+.8*hummocks*clear;
  }
  function buildDunes(){
    duneGrid=null;
    if(landscape?.id!=='links')return;
    const b=extent,w=b.width+3,h=b.height+3,grid=new Float32Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)grid[j*w+i]=rawDune(b.minX-1+i,b.minY-1+j);
    duneGrid={grid,w,h,x0:b.minX-1,y0:b.minY-1};
  }
  function duneHeight(x,y){
    if(!duneGrid)return 0;
    const {grid,w,h,x0,y0}=duneGrid,gx=x-x0,gy=y-y0,i=Math.floor(gx),j=Math.floor(gy);
    if(i<0||j<0||i>=w-1||j>=h-1)return 0;
    const u=gx-i,v=gy-j,at=(a,b)=>grid[b*w+a];
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
  }
  function baseMaterial(x,y,layouts){
    if(own)return own.material(x,y);
    if(!landscape)return originalMaterial(x,y,layouts);
    if(oceanAt(x,y))return 'water';
    const old=originalMaterial(x,y,layouts);
    if(['green','tee','fairway','fringe','path'].includes(old))return old;
    if(naturalClearance(x,y))return old==='bunker'?'bunker':'rough';
    if(duneGrid){
      const dune=duneHeight(x,y);
      // Marram covers the dune faces, with wind-scoured sand blowouts on the tallest crests.
      // Kept to the taller faces so the links still has plenty of playable turf between the ridges.
      if(dune>10&&smoothNoise(x/2.6,y/2.6,landscape.seed+77)>.76)return 'bunker';
      if(dune>6.5)return 'fescue';
    }
    const {seed,ponds,creek,wetness}=landscape;
    if(ponds.some(p=>inOval(x,y,...p,.1)))return 'water';
    if(creek&&Math.abs(x-creek.x-Math.sin(y*.15+creek.phase)*4)<creek.width)return 'water';
    if(landscape.id==='desert'&&Math.abs(x-4-Math.sin(y*.13+landscape.phase)*3)<.85)return 'bunker';
    const patch=smoothNoise(x/7,y/7,seed+73);
    if(patch>(landscape.profile?.sand??.70))return 'bunker';
    if(landscape.id!=='desert'&&patch<.21+wetness*.08)return 'heather';
    if(patch<(landscape.id==='links'?.31:.36))return 'fescue';
    return 'rough';
  }
  function naturalClearance(x,y){
    return Math.hypot(x-HOUSE.x,y-HOUSE.y)<4||
      courses.some(c=>nearLine(x,y,c,2.6))||paths.some(p=>nearLine(x,y,p,1));
  }
  function generatedTree(id,variety){
    if(id==='countryside')return variety<.48?'oak':variety<.78?'birch':'hawthorn';
    if(id==='mountain')return variety<.8?'pine':'birch';
    if(id==='coast')return variety<.62?'cypress':'bush';
    if(id==='desert')return variety<.55?'creosote':'cactus';
    // Saves made before landscapes keep the original mixed woodland.
    return variety<.35?'birch':variety<.68?'pine':'oak';
  }
  function generatedAccent(id,grove){
    if(id==='countryside')return grove>.6?'rock':grove<.32?'flowers':'hawthorn';
    if(id==='mountain')return grove>.42?'rock':'flowers';
    if(id==='coast')return grove>.48?'rock':grove<.3?'flowers':'bush';
    if(id==='desert')return grove>.55?'rock':grove<.3?'flowers':'cactus';
    return grove>.56?'rock':grove<.3?'flowers':'bush';
  }
  function configureLandscape(seed,id,options={}){
    duneGrid=null;
    if(!seed)return;
    const r=n=>hash(n,seed,seed);
    const profile=terrains[chooseTerrain(id,seed)];
    landscape={id,profile,seed,wetness:r(0),woodland:profile?.trees??(.10+r(1)*.26),
      amplitude:profile?profile.height*(.76+r(2)*.48):3+r(2)*7,
      phase:r(3)*Math.PI*2,ponds:[],shore:profile?.shore,
      creek:(profile?profile.creek:r(4)>.45)?{x:profile?-4+r(5)*8:-8+r(5)*48,phase:r(6)*6,width:.35+r(7)*.6}:null};
    if(own){
      landscape.ponds=[];landscape.creek=null;for(const k of Object.keys(baseProps))delete baseProps[k];
      own.scenery(add);return;
    }
    if(options.dunes!==false)buildDunes();
    const pondCount=profile?.ponds??(3+Math.floor(r(8)*10));
    for(let n=0;n<pondCount;n++){
      const nearCourse=profile&&n===0;
      landscape.ponds.push([nearCourse?14+r(10)*2:-25+r(n*7+10)*79,nearCourse?12+r(11)*2:-22+r(n*7+11)*70,
        1.4+r(n*7+12)*4.8,1.1+r(n*7+13)*3.2,r(n*7+14)*Math.PI]);
    }
    for(const k of Object.keys(baseProps))delete baseProps[k];
    Object.assign(baseProps,legacyProps);
    for(const [k,p] of Object.entries(baseProps)){
      if(!['cart','bench'].includes(p.kind)||(p.kind==='cart'&&landscape?.id==='links'))delete baseProps[k];
    }
    // Ponds for the land past the first 18, kept clear of it so the older ground never changes.
    if(extent!==estates[18]&&landscape.ponds.length){
      const old=estates[18],wide=extent;
      for(let n=0;n<14;n++){
        const x=wide.minX+4+r(n*7+610)*(wide.width-8),y=wide.minY+4+r(n*7+611)*(wide.height-8),rx=1.6+r(n*7+612)*4.2,ry=1.2+r(n*7+613)*2.8;
        if((x>old.minX-9&&y>old.minY-9)||oceanAt(x+rx+2,y)||n>=Math.max(3,Math.min(9,pondCount+2)))continue;
        landscape.ponds.push([x,y,rx,ry,r(n*7+614)*Math.PI]);
      }
    }
    const b=extent;
    for(let y=b.minY;y<b.maxY;y++)for(let x=b.minX;x<b.maxX;x++){
      const px=x+.25+r(x*277+y*19+31)*.5,py=y+.25+r(x*131+y*37+41)*.5;
      if(!valid(px,py,b)||naturalClearance(px,py))continue;
      const type=baseMaterial(px,py),chance=hash(x,y,seed+21);
      const grove=smoothNoise(x/9,y/9,seed+23);
      if(type==='water'){
        if(!oceanAt(px,py)&&chance<.18)add(px,py,'reeds',.7+chance,seed+x+y);
      }else if(id==='links'){
        // Gorse grows in thick patches on the fixed dunes; marram binds the faces.
        const gorseField=smoothNoise(x/6,y/6,seed+91),dune=duneHeight(px,py);
        if(gorseField>.62&&chance<.42)add(px,py,'gorse',.7+grove*.4,seed+x+y);
        else if(dune>3.5&&chance>.80)add(px,py,'marram',.75+grove*.35,seed+x+y);
        else if(chance<.012)add(px,py,grove>.72?'rock':'flowers',.6+grove*.3,seed+x+y);
      }else if(id==='desert'&&landscape.ponds.some(p=>inOval(px,py,p[0],p[1],p[2]+2.6,p[3]+2.6,p[4]))){
        // Fan palms crowd the wet ground around the spring.
        if(chance<.38)add(px,py,'palm',.8+grove*.35,seed+x+y);
        else if(chance<.46)add(px,py,'reeds',.7+chance,seed+x+y);
      }else if(chance<landscape.woodland*grove*1.7||(id==='desert'&&chance<.05)){
        const variety=hash(x,y,seed+29);
        const kind=generatedTree(id,variety);
        if(kind)add(px,py,kind,.65+grove*.5,seed+x+y);
      }else if(chance>(id==='mountain'?.88:.94)){
        const kind=generatedAccent(id,grove);
        if(kind)add(px,py,kind,.65+grove*.3,seed+x+y);
      }
    }
  }
  // How far along its path a ground animal is after e seconds of its 20-second
  // appearance, as a share of the path, plus whether it is moving or paused.
  // Deer walk, stop to graze, then walk on. Rabbits and hares hop in bursts and
  // sit for a moment. Lizards dash and freeze. Foxes trot steadily.
  function gaitAt(animal,e){
    const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
    if(animal==='deer'){
      const walked=Math.min(e,8)+Math.max(0,e-12);
      return {share:walked/16,moving:e<8||e>12,graze:e>=8.6&&e<=11.6};
    }
    if(animal==='rabbit'||animal==='hare'||animal==='jackrabbit'){
      const sit=e>=7&&e<10,active=e<7?e:e<10?7:e-3,period=.85,hop=Math.floor(active/period),f=(active%period)/period;
      const inHop=!sit&&f<.55,done=hop+(inHop?ease(f/.55):f<.55?0:1);
      return {share:Math.min(1,done/20),moving:inHop};
    }
    if(animal==='lizard'){
      const period=2.2,k=Math.floor(e/period),f=(e%period)/period,dash=f<.45;
      return {share:Math.min(1,(k+(dash?ease(f/.45):1))/9),moving:dash};
    }
    return {share:e/20,moving:true};
  }
  // When each animal is about, by game clock (the course is open 8 AM to 6 PM).
  // Values are the chance an appearance happens. Deer and foxes come out early and
  // late, rabbits and hares favor the edges of the day, lizards and hawks like the
  // midday heat, ducks and gulls are around all day.
  const ACTIVE={
    deer:[[480,1],[570,1],[630,0],[930,0],[990,1],[1080,1]],
    fox:[[480,.85],[600,.85],[660,0],[900,0],[960,.85],[1080,.85]],
    rabbit:[[480,1],[600,1],[690,.25],[870,.25],[960,1],[1080,1]],
    hare:[[480,1],[600,1],[690,.25],[870,.25],[960,1],[1080,1]],
    jackrabbit:[[480,1],[570,1],[660,.1],[900,.1],[990,1],[1080,1]],
    lizard:[[480,0],[570,0],[660,1],[990,1],[1050,0],[1080,0]],
    hawk:[[480,.3],[630,1],[930,1],[1020,.4],[1080,.4]]
  };
  function activityAt(animal,minutes){
    const curve=ACTIVE[animal];if(!curve)return 1;
    const m=clamp(minutes,curve[0][0],curve.at(-1)[0]);
    for(let i=1;i<curve.length;i++){const [m0,v0]=curve[i-1],[m1,v1]=curve[i];if(m<=m1)return v0+(v1-v0)*((m-m0)/((m1-m0)||1))}
    return curve.at(-1)[1];
  }
  // Each appearance decides once, at its start, whether it happens, so an animal
  // never vanishes halfway across when the clock moves on.
  const appearances=new Map();
  function appears(animal,index,visit,minutes,seed){
    const key=animal+':'+index+':'+visit;
    if(!appearances.has(key)){
      appearances.set(key,hash(index,visit,seed+77)<activityAt(animal,minutes));
      if(appearances.size>200)appearances.delete(appearances.keys().next().value);
    }
    return appearances.get(key);
  }
  function wildlifeAt(s,time){
    if(!landscape?.profile)return [];
    const {seed}=landscape;
    const seconds=time/1000;
    return (flora[landscape.id]?.wildlife||[]).flatMap((animal,index)=>{
      const cycle=38+index*11;
      const offset=seconds+cycle*hash(index,4,seed),elapsed=offset%cycle,visit=Math.floor(offset/cycle);
      if(elapsed>=20||s.night&&!window.FairNight.wild(animal)||!appears(animal,index,visit,s.minutes??720,seed))return [];
      const flock=animal==='deer'?3:animal==='gull'||animal==='duck'?2:1;
      const airborne=animal==='hawk'||animal==='gull';
      const shift=(hash(index,9,seed)-.5)*4;
      const place=(e,n)=>{
        if(animal==='duck'){
          const pond=own?.wild.pond||landscape.ponds[0],t=seconds-elapsed+e;
          return {x:pond[0]+Math.sin(t*.23+n)*pond[2]*.35,y:pond[1]+Math.cos(t*.23+n)*pond[3]*.35,moving:true,dist:t*.4};
        }
        if(airborne){
          const pr=e/20;
          if(own)return {x:own.wild.sky[0]+Math.cos(pr*6.28+n*.2)*9,y:own.wild.sky[1]+Math.sin(pr*6.28+n*.2)*9,moving:true,dist:e*2};
          return {x:(animal==='gull'?30:18)+Math.cos(pr*6.28+n*.2)*7,y:13+Math.sin(pr*6.28+n*.2)*7,moving:true,dist:e*2};
        }
        // Each deer in a herd starts a beat later than the one ahead of it.
        const g=gaitAt(animal,Math.max(0,e-n*.35)),pr=g.share;
        const x=3+pr*20-n*.85+(own?own.wild.x:0);
        const y=(own?own.wild.y:0)+(animal==='deer'?11+shift+Math.sin(pr*4)*3+n*.55:animal==='fox'?14+shift+Math.sin(pr*3)*2:17+shift+Math.sin(pr*5)*2+n*.55);
        return {x,y,moving:g.moving,graze:g.graze,dist:pr*20};
      };
      return Array.from({length:flock},(_,n)=>{
        const now=place(elapsed,n),next=place(Math.min(20,elapsed+.08),n),prev=place(Math.max(0,elapsed-.08),n);
        return {animal,x:now.x,y:now.y,height:airborne?22+n*5:0,phase:seconds*8+n,moving:now.moving,graze:!!now.graze,dist:now.dist,
          vx:next.x-prev.x,vy:next.y-prev.y,key:animal+index+'-'+n};
      }).filter(p=>{
        const surface=material(s,p.x,p.y);
        return surface!=='outside'&&(airborne||(animal==='duck'?surface==='water':surface!=='water'&&!houseArea(p.x,p.y)));
      });
    });
  }
  function generatedElevations(){
    if(own)return own.elevations();
    const result={},b=extent,{seed,phase,amplitude}=landscape;
    for(let y=b.minY-1;y<=b.maxY+1;y++)for(let x=b.minX-1;x<=b.maxX+1;x++){
      const home=clamp((Math.hypot(x-HOUSE.x,y-HOUSE.y)-3)/5,0,1);
      const z=amplitude*(Math.sin(x*.075+phase)*.55+Math.cos(y*.09-phase)*.45)+
        (smoothNoise(x/18,y/18,seed+45)-.5)*3;
      const dunes=duneHeight(x,y);
      const coastal=landscape.id==='coast'?8*clamp((x-24)/4,0,1):0;
      result[key(x,y)]=oceanAt(x,y)?-3:Math.round((z+dunes+coastal)*home*100)/100;
    }
    return result;
  }
  // Narrow original paths cross some tiles without touching their centers.
  const basePathCells=new Set();
  for(const path of paths)for(const [x,y,dx,dy] of path.segments){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*5));
    for(let i=0;i<=n;i++){
      const px=x+dx*i/n,py=y+dy*i/n;
      if(baseMaterial(px,py)==='path')basePathCells.add(key(px,py));
    }
  }
  // Painted cart paths are drawn as one flowing line through their tiles, the same width as the
  // original paths, instead of filling each tile. The line moves off the tile centers to take the
  // steps out of a diagonal. Routing, quotes and the survey ask what is at the exact center of a
  // tile, so that one point always answers path, wherever the line runs.
  const PATH_HALF=.3,BRIDGE_HALF=.36,PATH_SHIFT=.33,TURF=new Set(['rough','fairway','fringe','fescue','heather']);
  const SIDES=[[1,0],[0,1],[-1,0],[0,-1]],DIAGONALS=[[1,1],[-1,1],[-1,-1],[1,-1]];
  let net=null,netLine=new Map(),netTiles=null,netRevision=null;
  function pathNet(s){
    const revision=window.FairGame?.revision??null;
    if(net&&netTiles===s.tiles&&netRevision===revision)return net;
    netTiles=s.tiles;netRevision=revision;net=new Map();netLine=new Map();
    const nodes=new Map();
    for(const [k,paint] of Object.entries(s.tiles))if(paint==='path'){
      const [i,j]=k.split(',').map(Number);nodes.set(k,{i,j,x:i+.5,y:j+.5,half:s.bridges?.[k]?BRIDGE_HALF:PATH_HALF,links:[],join:null});
    }
    if(!nodes.size)return net;
    const at=(i,j)=>nodes.get(i+','+j);
    for(const n of nodes.values()){
      for(const [dx,dy] of SIDES){const o=at(n.i+dx,n.j+dy);if(o)n.links.push(o)}
      for(const [dx,dy] of DIAGONALS){const o=at(n.i+dx,n.j+dy);if(o&&!at(n.i+dx,n.j)&&!at(n.i,n.j+dy))n.links.push(o)}
      if(n.links.length<2)n.join=joinBasePath(s,n);
    }
    // Three passes of averaging with the neighbors on either side; ends and junctions stay put.
    for(const n of nodes.values()){n.px=n.x;n.py=n.y}
    for(let pass=0;pass<3;pass++){
      for(const n of nodes.values()){
        const ends=n.join?[...n.links.map(o=>[o.px,o.py]),n.join]:n.links.map(o=>[o.px,o.py]);
        n.nx=n.px;n.ny=n.py;
        if(ends.length===2){n.nx=n.px*.5+(ends[0][0]+ends[1][0])*.25;n.ny=n.py*.5+(ends[0][1]+ends[1][1])*.25}
      }
      for(const n of nodes.values()){
        const dx=n.nx-n.x,dy=n.ny-n.y,far=Math.hypot(dx,dy),k=far>PATH_SHIFT?PATH_SHIFT/far:1;
        n.px=n.x+dx*k;n.py=n.y+dy*k;
      }
    }
    const put=(i,j,piece)=>{const k=i+','+j;let list=net.get(k);if(!list)net.set(k,list=[]);list.push(piece)};
    const segment=(ax,ay,bx,by,half)=>{
      const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,piece=[ax,ay,dx,dy,l?1/l:0,half*half];
      for(let j=Math.floor(Math.min(ay,by)-half);j<=Math.floor(Math.max(ay,by)+half);j++)
        for(let i=Math.floor(Math.min(ax,bx)-half);i<=Math.floor(Math.max(ax,bx)+half);i++)put(i,j,piece);
    };
    const bend=(a,n,b)=>{
      let ox=a[0],oy=a[1];
      for(let q=1;q<=6;q++){
        const t=q/6,u=1-t,x=u*u*a[0]+2*u*t*n.px+t*t*b[0],y=u*u*a[1]+2*u*t*n.py+t*t*b[1];
        segment(ox,oy,x,y,n.half);ox=x;oy=y;
      }
    };
    for(const n of nodes.values()){
      const ends=n.links.map(o=>[(n.px+o.px)/2,(n.py+o.py)/2]);if(n.join)ends.push(n.join);
      netLine.set(n.i+','+n.j,ends.length===2?{x:n.px*.5+(ends[0][0]+ends[1][0])*.25,y:n.py*.5+(ends[0][1]+ends[1][1])*.25}:{x:n.px,y:n.py});
      if(!ends.length)segment(n.px,n.py,n.px,n.py,n.half+.08);
      else if(ends.length===1)segment(n.px,n.py,ends[0][0],ends[0][1],n.half);
      else for(let a=0;a<ends.length;a++)for(let b=a+1;b<ends.length;b++)bend(ends[a],n,ends[b]);
      // Four tiles in a square (a wide brush) make a paved area, so fill the middle.
      if(at(n.i+1,n.j)&&at(n.i,n.j+1)&&at(n.i+1,n.j+1))for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]])
        put(n.i+dx,n.j+dy,[n.i+.5,n.j+.5]);
    }
    return net;
  }
  // Where the drawn path passes through a painted tile, for carts and walkers that follow it.
  function pathPoint(s,k){pathNet(s);return netLine.get(k)}
  // The end of a painted path runs on to meet an original path beside it.
  function joinBasePath(s,n){
    let best=null,near=1.25;
    for(const p of paths)for(const [a,b,dx,dy,inv] of p.segments){
      const t=clamp(((n.x-a)*dx+(n.y-b)*dy)*inv,0,1),x=a+t*dx,y=b+t*dy,d=Math.hypot(x-n.x,y-n.y);
      if(d<near&&!(s.tiles[key(x,y)]&&s.tiles[key(x,y)]!=='path')){near=d;best=[x,y]}
    }
    if(best)return near>.05?best:null;
    for(const [dx,dy] of SIDES)if(!s.tiles[key(n.x+dx,n.y+dy)]&&baseMaterial(n.x+dx,n.y+dy,s.holes)==='path')return [n.x+dx,n.y+dy];
    return null;
  }
  function pathAt(s,x,y){
    const list=pathNet(s).get(key(x,y));if(!list)return false;
    for(const p of list){
      if(p.length===2){if(x>=p[0]&&x<=p[0]+1&&y>=p[1]&&y<=p[1]+1)return true;continue}
      const t=clamp(((x-p[0])*p[2]+(y-p[1])*p[3])*p[4],0,1);
      if((x-p[0]-t*p[2])**2+(y-p[1]-t*p[3])**2<p[5])return true;
    }
    return false;
  }
  // The ground showing beside a slim path: the original ground, unless the nearest neighboring tile
  // was painted with turf (a path laid through a painted fairway keeps fairway on both sides).
  function shoulderMaterial(s,x,y){
    if(s.bridges?.[key(x,y)])return 'water';
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    let paint=null,near=9;
    for(const [dx,dy] of [...SIDES,...DIAGONALS]){
      const beside=s.tiles[(i+dx)+','+(j+dy)];if(!TURF.has(beside))continue;
      const d=Math.hypot(dx>0?1-u:dx<0?u:0,dy>0?1-v:dy<0?v:0);
      if(d<near){near=d;paint=beside}
    }
    const base=baseMaterial(x,y,s.holes);
    return base==='path'?base:paint||base;
  }
  // Painted surfaces get rounded corners so square tiles read as natural shapes.
  const SMOOTH=new Set(['bunker','fairway','green','water','rough']);
  // Pot bunkers keep the original tighter corners; turf and water use wider curves. Other sand is in sandMaterial.
  const cornerRadius=(i,j,paint)=>(paint==='bunker'?.38:.47)+.025*Math.sin(i*1.7+j*2.3);
  function paintedMaterial(s,x,y){
    const i=Math.floor(x),j=Math.floor(y),paint=s.tiles[key(x,y)];
    if(paint==='path')return (x-i===.5&&y-j===.5)||pathAt(s,x,y)?'path':shoulderMaterial(s,x,y);
    if(!SMOOTH.has(paint))return paint;
    const u=x-i,v=y-j;
    // Painted turf runs right up to a slim path, which shows the same turf on its sides.
    const sameSurfaceAt=(a,b)=>{const t=s.tiles[key(a,b)]||baseMaterial(a,b,s.holes);return t===paint||(TURF.has(paint)&&(t==='path'&&s.tiles[key(a,b)]==='path'||paintedSand(s,key(a,b))))};
    const left=sameSurfaceAt(i-.5,j+.5),right=sameSurfaceAt(i+1.5,j+.5);
    const top=sameSurfaceAt(i+.5,j-.5),bottom=sameSurfaceAt(i+.5,j+1.5);
    const underlying=s.bridges?.[key(x,y)]?'water':baseMaterial(x,y,s.holes);
    const grass=underlying===paint?'rough':underlying;
    const inset=.025+.012*Math.sin(x*2.1+y*1.7);
    let inside=(left||u>inset)&&(right||u<1-inset)&&(top||v>inset)&&(bottom||v<1-inset);
    const radius=cornerRadius(i,j,paint);
    const dx=u<.5?radius-u:u-(1-radius),dy=v<.5?radius-v:v-(1-radius);
    if(!(u<.5?left:right)&&!(v<.5?top:bottom)&&dx>0&&dy>0){
      inside=inside&&dx*dx+dy*dy<radius*radius;
    }
    return inside?paint:grass;
  }
  // Fills the inside corner where two painted neighbors meet, so diagonal
  // edges and L shapes curve instead of stepping.
  function filletMaterial(s,x,y,current){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const cx=u<.5?0:1,cy=v<.5?0:1,dx=Math.abs(u-cx),dy=Math.abs(v-cy);
    if(dx>=.5||dy>=.5)return null;
    const sideX=s.tiles[key(i+(cx?1.5:-.5),j+.5)],sideY=s.tiles[key(i+.5,j+(cy?1.5:-.5))];
    const surface=(paint,a,b)=>paint||baseMaterial(a,b,s.holes);
    const a=surface(sideX,i+(cx?1.5:-.5),j+.5),b=surface(sideY,i+.5,j+(cy?1.5:-.5));
    if(a!==b||a===current||!SMOOTH.has(a)||(!SMOOTH.has(sideX)&&!SMOOTH.has(sideY)))return null;
    const r=cornerRadius(i,j,a);
    return dx<r&&dy<r&&Math.hypot(r-dx,r-dy)>r?a:null;
  }
  // Painted sand. Tiles that touch become one trap: each tile's coverage is blurred into the ones
  // around it, a slow noise makes the rim uneven like the original bunkers, and the edge is where
  // the result crosses SAND_EDGE. Tile centers never change hands, so quotes and lies stay put.
  const SAND_EDGE=.37,SAND_SOFT=.72,SAND_STEPS=48;
  const normal=x=>{const t=1/(1+.3275911*Math.abs(x)),e=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x);return x<0?-e:e};
  const SAND_WEIGHTS=Array.from({length:SAND_STEPS},(_,n)=>{const u=(n+.5)/SAND_STEPS,w=SAND_SOFT*Math.SQRT2;return [-2,-1,0,1,2].map(o=>(normal((o+1-u)/w)-normal((o-u)/w))/2)});
  let sandMap=null,sandTiles=null,sandRevision=null;
  function sandNet(s){
    const revision=window.FairGame?.revision??null;
    if(sandMap&&sandTiles===s.tiles&&sandRevision===revision)return sandMap;
    sandTiles=s.tiles;sandRevision=revision;sandMap=new Map();
    for(const [k,paint] of Object.entries(s.tiles))if(paint==='bunker'&&!s.pots?.[k]){
      const [i,j]=k.split(',').map(Number);
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const q=(i+di)+','+(j+dj);if(!sandMap.has(q))sandMap.set(q,null)}
    }
    return sandMap;
  }
  const paintedSand=(s,k)=>s.tiles[k]==='bunker'&&!s.pots?.[k];
  const SAND_MID=[-2,-1,0,1,2].map(o=>(normal((o+.5)/(SAND_SOFT*Math.SQRT2))-normal((o-.5)/(SAND_SOFT*Math.SQRT2)))/2);
  const sandNoise=(x,y)=>(smoothNoise(x/1.9,y/1.9,41)-.5)*.36+(smoothNoise(x/.8,y/.8,43)-.5)*.09;
  function sandCell(s,x,y){
    const k='c'+x+','+y;let v=sandMap.get(k);
    if(v===undefined){const paint=s.tiles[x+','+y];v=paint?paintedSand(s,x+','+y)?1:0:baseMaterial(x+.5,y+.5,s.holes)==='bunker'?1:0;sandMap.set(k,v)}
    return v;
  }
  // Small traps count for more, so one tile still makes a proper bunker.
  function sandWeight(s,x,y){
    if(!sandCell(s,x,y))return 0;
    const k='w'+x+','+y;let v=sandMap.get(k);
    if(v===undefined){let c=0;for(let b=0;b<5;b++)for(let a=0;a<5;a++)c+=SAND_MID[a]*SAND_MID[b]*sandCell(s,x+a-2,y+b-2);v=Math.max(1,.47/c);sandMap.set(k,v);sandMap.set('t'+x+','+y,clamp((.68-c)/.2,0,1))}
    return v;
  }
  function sandAround(s,i,j,mine){
    const near=new Float32Array(25),thin=new Float32Array(25);let mid=0,slim=0;
    for(let b=0;b<5;b++)for(let a=0;a<5;a++){const w=near[b*5+a]=sandWeight(s,i+a-2,j+b-2);const m=w*SAND_MID[a]*SAND_MID[b];mid+=m;if(w){thin[b*5+a]=w*sandMap.get('t'+(i+a-2)+','+(j+b-2));slim+=m*(thin[b*5+a]/w)}}
    mid+=sandNoise(i+.5,j+.5)*(1-.8*(mid?slim/mid:0));
    // Only as much of a push at the center as the tile needs to keep its own ground.
    return {near,thin,hold:mine?Math.max(0,SAND_EDGE+.09-mid):Math.min(0,SAND_EDGE-.09-mid)};
  }
  // 'bunker', the ground beside the trap inside a sand tile, or null where painted sand has no say.
  function sandMaterial(s,x,y){
    const i=Math.floor(x),j=Math.floor(y),k=i+','+j,mine=paintedSand(s,k);
    const net=sandNet(s);
    if(!net.has(k)){if(!mine)return null;net.set(k,null)}
    const paint=s.tiles[k];
    if(!mine){
      if(paint&&!TURF.has(paint)&&paint!=='path')return null;
      if(!paint&&!TURF.has(baseMaterial(x,y,s.holes)))return null;
    }
    let cell=net.get(k);if(!cell){cell=sandAround(s,i,j,mine);net.set(k,cell)}
    const near=cell.near;
    const u=x-i,v=y-j,wx=SAND_WEIGHTS[Math.floor(u*SAND_STEPS)],wy=SAND_WEIGHTS[Math.floor(v*SAND_STEPS)];
    let sum=0,slim=0;for(let b=0;b<5;b++){let row=0,t=0;for(let a=0;a<5;a++){row+=near[b*5+a]*wx[a];t+=cell.thin[b*5+a]*wx[a]}sum+=row*wy[b];slim+=t*wy[b]}
    const r=((u-.5)*(u-.5)+(v-.5)*(v-.5))*4,hold=r<1?(1-r)*(1-r):0;
    // Thin sand keeps a steadier rim, or the wobble would cut it into pieces.
    sum+=sandNoise(x,y)*(1-.8*(sum>1e-4?slim/sum:0))+hold*cell.hold;
    if(sum>SAND_EDGE)return 'bunker';
    if(!mine)return null;
    // Outside the rim, carry on whatever is on the nearest side.
    let turf=null,far=9;
    for(const [dx,dy] of [...SIDES,...DIAGONALS]){
      const q=(i+dx)+','+(j+dy),beside=s.tiles[q];if(paintedSand(s,q))continue;
      const d=Math.hypot(dx>0?1-u:dx<0?u:0,dy>0?1-v:dy<0?v:0);
      if(d<far){far=d;turf=TURF.has(beside)?beside:null}
    }
    return turf||baseMaterial(x,y,s.holes);
  }
  function smoothedMaterial(s,x,y){
    const paint=paintedMaterial(s,x,y);
    // A path can cut across the corner of a tile it wasn't painted on: diagonal steps and joins.
    if(paint!=='path'&&pathAt(s,x,y)&&TURF.has(paint||baseMaterial(x,y,s.holes)))return 'path';
    if(paint!=='path'){const sand=sandMaterial(s,x,y);if(sand)return sand}
    return filletMaterial(s,x,y,paint||baseMaterial(x,y,s.holes))||paint;
  }
  function material(s,x,y) {
    if(!valid(x,y))return 'outside';
    if(s.tempGreen&&inOval(x,y,s.tempGreen.x,s.tempGreen.y,.95,.72,-.26,.05))return 'green';
    for(let i=0;i<s.holes.length;i++){if(i<3&&!s.holes[i].rerouted)continue;const special=pinSurface(x,y,s.holes[i]);if(special)return special}
    const paint=smoothedMaterial(s,x,y);
    return paint || baseMaterial(x,y,s.holes);
  }
  function brushCells(x,y,size=1) {
    const cells=[],n=clamp(Math.floor(size),1,3),startX=Math.floor(x)-Math.floor((n-1)/2),startY=Math.floor(y)-Math.floor((n-1)/2);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)cells.push({x:startX+i+.5,y:startY+j+.5});
    return cells;
  }
  function houseArea(x,y) {
    return x>5.3&&x<9.55&&y>4.25&&y<7.15;
  }
  const PRACTICE_GREEN_RADIUS=1.42;
  function practiceGreenAt(s,x,y){
    const green=s.practiceGreen;
    return !!green&&Math.hypot(x-green.x,y-green.y)<PRACTICE_GREEN_RADIUS;
  }
  function practicePins(green){
    return [[0,0],[-.68,0],[0,-.68],[.68,0],[0,.68]].map(([x,y])=>({x:green.x+x,y:green.y+y}));
  }
  function findPracticeGreen(s,range){
    const homeSites=[[4.2,7.5],[10.4,5.2],[5.1,2.4],[9.5,2.7],[12,5.6],[3.2,4.9]];
    const last=s.holes[17];
    const lastRoute=last&&lineGeom(last.points||[[last.tee.x,last.tee.y],[last.pin.x,last.pin.y]]);
    const clear=([x,y])=>{
      if(lastRoute&&nearLine(x,y,lastRoute,5))return false;
      if(houseArea(x,y)||s.holes.some(h=>distance({x,y},h.tee)<2.35||distance({x,y},h.pin)<2.9))return false;
      const cells=brushCells(x,y,3).filter(p=>distance(p,{x,y})<PRACTICE_GREEN_RADIUS+.3);
      return cells.every(p=>valid(p.x,p.y)&&!houseArea(p.x,p.y)&&!amenityAt(s,p.x,p.y)&&
        !s.tiles[key(p.x,p.y)]&&!s.props[key(p.x,p.y)]&&['rough','fescue','heather'].includes(material(s,p.x,p.y)));
    };
    function around(anchor,radius){
      const sites=[];
      for(let y=Math.floor(anchor.y-radius);y<=anchor.y+radius;y++)for(let x=Math.floor(anchor.x-radius);x<=anchor.x+radius;x++){
        if(distance(anchor,{x:x+.5,y:y+.5})<=radius)sites.push([x+.5,y+.5]);
      }
      return sites.sort(([ax,ay],[bx,by])=>distance(anchor,{x:ax,y:ay})-distance(anchor,{x:bx,y:by}));
    }
    const site=(range?around(range,8).find(clear):null)||[...homeSites,...around(HOUSE,10)].find(clear);
    return site?{x:site[0],y:site[1]}:null;
  }
  function protectedArea(s,x,y) {
    if(houseArea(x,y)||practiceGreenAt(s,x,y)||amenityAt(s,x,y))return true;
    return s.holes.some(h=>Math.hypot(x-h.pin.x,y-h.pin.y)<1.43 || h.home&&Math.hypot(x-h.home.x,y-h.home.y)<1.43 || Math.hypot(x-h.tee.x,y-h.tee.y)<.88);
  }
  const baseProps={};
  function add(x,y,kind,scale,variant=0) {
    baseProps[key(x,y)]={x,y,kind,scale,variant};
  }
  const full=estates[18];
  for(let j=full.minY;j<full.maxY;j++)for(let i=full.minX;i<full.maxX;i++){
    const x=i+.25+.5*hash(i,j,8),y=j+.24+.52*hash(i,j,5);
    if(!valid(x,y,full)||houseArea(x,y)||Math.hypot(x-HOUSE.x,y-HOUSE.y)<3.25)continue;
    const ground=baseMaterial(x,y), n=hash(i,j,3);
    if(ground==='water'){
      if(!lake(x-.7,y) || !lake(x,y+.7)){if(n<.48)add(x,y,'reeds',.68+n*.33,i+j)}
      continue;
    }
    if(ground!=='rough')continue;
    const original=originalLand(x,y);
    const boundary=original?Math.min(x,y,starter.width-x,starter.height-y):Math.min(x-full.minX,y-full.minY,full.maxX-x,full.maxY-y);
    const grove=(Math.sin(x*.62+y*.23)+Math.sin(y*.92-x*.24))*.5;
    const woodland=Math.sin(x*.24+y*.08)+Math.cos(y*.32-x*.13)+.47*Math.sin(x*.42+y*.33);
    const density=original?(boundary<2.6?.56:.12+.10*grove):(boundary<1.6?.40:woodland>1.2?.31:woodland>.5?.12:.019);
    const nearPin=holes.some(h=>Math.hypot(x-h.pin.x,y-h.pin.y)<2.6||Math.hypot(x-h.tee.x,y-h.tee.y)<1.8);
    if(n<density&&!nearPin) {
      const type=hash(i,j,12);
      add(x,y,type<.45?'pine':type<.83?'oak':'birch',.69+hash(i,j,17)*.4,Math.floor(20*hash(i,j,88)));
    } else if(n>(original?.90:.96)) add(x,y,n>.975?'rock':n>.94?'bush':'flowers',.55+hash(i,j,1)*.45,i+j);
  }
  add(9.7,7.55,'cart',.88,1);
  add(10.5,7.85,'cart',.77,2);
  add(9.9,10.9,'bench',.82,0);
  add(7.9,20.15,'bench',.77,1);
  add(19.8,7.45,'bench',.80,0);
  add(11.5,15.8,'reeds',.78,0);
  add(11.2,14.9,'rock',.85,1);
  add(17.5,16.05,'reeds',.83,2);
  add(18.3,15.4,'rock',.73,1);
  Object.assign(legacyProps,baseProps);
  // Out and in: a 9th or 18th green this close to the clubhouse "comes home" (course-score.js, feedback.js).
  // Where a round can start and finish: the clubhouse and, once it's open, the golf lodge.
  const CLUBHOUSE={kind:'clubhouse',name:'clubhouse',x:HOUSE.x,y:HOUSE.y,door:{x:HOUSE.x+1.65,y:HOUSE.y+1.70}};
  let baseList=null,baseProp=null,baseRevision;
  // Dry, open ground beside the helipad, where visitors stand and head out from.
  function padSpot(s,pad){
    return [[1.95,.7],[.7,1.95],[1.95,-.7],[-.7,1.95],[-1.95,.7],[-.7,-1.95]].map(([u,v])=>({x:pad.x+u,y:pad.y+v})).find(p=>valid(p.x,p.y)&&material(s,p.x,p.y)!=='water'&&!amenityAt(s,p.x,p.y)&&!s.props[key(p.x,p.y)]&&!baseProps[key(p.x,p.y)])||{x:pad.x+1.3,y:pad.y+1.1};
  }
  function homeBases(s=window.FairGame?.s){
    if(!s?.props||own)return [CLUBHOUSE];
    const revision=window.FairGame?.revision??null;
    if(baseList&&baseProp===s.props&&baseRevision===revision)return baseList;
    baseProp=s.props;baseRevision=revision;baseList=[CLUBHOUSE];
    const lodge=Object.values(s.props).find(p=>p?.kind==='lodge');
    if(lodge){
      // Golfers gather in front if there's room, otherwise on the nearest side with dry, open ground.
      const spots=[[0,2.1],[2.1,0],[1.2,2.1],[2.1,1.2],[-1.2,2.1],[2.1,-1.2],[-2.1,0],[0,-2.1]].map(([dx,dy])=>({x:lodge.x+dx,y:lodge.y+dy}));
      const dry=p=>valid(p.x,p.y)&&!['water','outside'].includes(material(s,p.x,p.y))&&!houseArea(p.x,p.y)&&!amenityAt(s,p.x,p.y);
      const open=p=>dry(p)&&!s.props[key(p.x,p.y)]&&!baseProps[key(p.x,p.y)]&&!['green','fringe','bunker','tee'].includes(material(s,p.x,p.y))&&!s.holes.some(h=>Math.hypot(h.tee.x-p.x,h.tee.y-p.y)<1.3);
      baseList.push({kind:'lodge',name:'golf lodge',x:lodge.x,y:lodge.y,door:spots.find(open)||spots.find(dry)||spots[0]});
    }
    return baseList;
  }
  const nearest=(p,list,at)=>list.reduce((a,b)=>Math.hypot(p.x-at(b).x,p.y-at(b).y)<Math.hypot(p.x-at(a).x,p.y-at(a).y)?b:a);
  // Two parked carts near its door, only on open grass or path.
  let cartSpots=null,cartsFor=null;
  function lodgeCarts(s,base){
    if(cartsFor===base)return cartSpots;cartsFor=base;
    const {x,y}=base.door,free=p=>valid(p.x,p.y)&&['rough','fairway','path','fescue','heather'].includes(material(s,p.x,p.y))&&!amenityAt(s,p.x,p.y)&&!s.props[key(p.x,p.y)]&&!baseProps[key(p.x,p.y)]&&!s.holes.some(h=>Math.hypot(h.tee.x-p.x,h.tee.y-p.y)<1.2);
    return cartSpots=[[1.1,.35],[1.9,.1],[-1.1,.35],[-1.9,.1],[.2,1.2],[1,1.2]].map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(free).slice(0,2);
  }
  // The one a green finishes beside, and the one a first tee starts from.
  const homeBase=(p,s)=>nearest(p,homeBases(s),b=>b),startBase=(tee,s)=>nearest(tee,homeBases(s),b=>b.door);
  const homeName=(p,s)=>homeBase(p,s).name;
  const HOME_YD=180,homeYards=(p,s)=>{const b=homeBase(p,s);return Math.round(Math.hypot(p.x-b.x,p.y-b.y)*YARDS)};
  const comesHome=(h,s)=>!!h&&h.id%9===0&&homeYards(h.pin,s)<=HOME_YD;
  const sceneryRange={view:3.35,landmark:3.5,snack:2.65,restroom:4.5};
  const scenicHint=`Within ${sceneryRange.view} tiles of the hole’s route, this improves the scenery rating.`;
  const landmarkHint=` Raises your course rating when it stands within ${sceneryRange.landmark} tiles of a hole, and golfers who pass it will talk about it.`;
  const tools={
    mow:{name:'Mow',cost:2,tab:'terrain',hint:'Drag along a hole to cut back the overgrowth, greens and bunkers included.'},
    fairway:{name:'Fairway',cost:60,tab:'terrain',hint:'Short, striped grass gives golfers a clean lie.'},
    rough:{name:'Rough',cost:20,tab:'terrain',hint:'Natural grass slows the ball and costs little to maintain.'},
    bunker:{name:'Bunker',cost:90,tab:'terrain',hint:'A sand trap rewards golfers who place their shots well.'},
    pot:{name:'Pot bunker',cost:140,tab:'terrain',hint:'A small, deep links bunker with a steep sod face. Hard to escape, and its face sometimes throws the ball straight back.'},
    water:{name:'Water',cost:150,tab:'terrain',hint:'A water hazard adds risk. A splash costs a stroke.'},
    path:{name:'Cart path',cost:35,tab:'terrain',hint:'Connect holes with rounded cart paths. Land costs $35 per tile. Over water, a wooden bridge is built automatically for $180 per tile. Hover to preview the total brush cost. Clear a bridge to restore the water.'},
    green:{name:'Green',cost:100,tab:'terrain',hint:'Smooth turf lets golfers use a putter.'},
    oak:{name:'Oak tree',cost:120,tab:'terrain',prop:true,hint:'A shade tree adds character and can catch a shot.'},
    pine:{name:'Pine tree',cost:95,tab:'terrain',prop:true,hint:'Plant a tall evergreen to frame a fairway.'},
    flowers:{name:'Flowers',cost:45,tab:'terrain',prop:true,hint:'A burst of color improves the view for visiting golfers.'},
    bench:{name:'Bench',cost:80,tab:'scenery',hint:scenicHint},
    kiosk:{name:'Snack hut',cost:350,tab:'scenery',hint:`Relieves hunger when a golfer passes within ${sceneryRange.snack} tiles and can reach the hut on dry ground. Golfers eat at the clubhouse first, so huts matter from the back nine on. Earns $3 per snack once 9 holes are open.`},
    restroom:{name:'Restroom',cost:450,tab:'scenery',hint:`Free to use. Serves golfers within ${sceneryRange.restroom} tiles who can reach it on dry ground.`},
    erase:{name:'Clear tile',cost:15,tab:'scenery',hint:'Clears the selected tile and returns it to rough. Clearing scenery you bought is free and gives back 30% of its price, so you can rebuild it somewhere else. Removing scenery also removes its benefit. Range: 1 selected tile.'}
  };
  const additions=[
    ['hill','Raise hill',75,'terrain','Lift the ground in a rounded mound. Repeat to build height.'],
    ['valley','Carve valley',75,'terrain','Lower the ground into a hollow. Downhill shots carry farther.'],
    ['level','Level ground',40,'terrain','Ease the ground back toward its original height.'],
    ['fringe','First cut',45,'terrain','Lay a short collar of grass between fairway and rough.'],
    ['fescue','Tall fescue',35,'terrain','Golden, wiry grass takes distance off a shot.'],
    ['heather','Heather',55,'terrain','Flowering purple scrub makes for a tricky recovery.'],
    ['piggy','Giant piggy bank',550,'scenery','Give your fairway a very well-funded mascot.'+landmarkHint],
    ['waterfall','Waterfall',420,'scenery','Place a cascading rock pool on dry ground or in water.'+landmarkHint],
    ['windmill','Windmill',310,'scenery','A miniature windmill with turning sails.'+landmarkHint],
    ['duckling','Giant rubber duck',260,'scenery','Float a giant yellow duck on a pond or park it on the lawn.'+landmarkHint],
    ['flamingo','Flamingo fountain',390,'scenery','A pink flamingo spits a stream of water into its own pool.'+landmarkHint],
    ['saucer','Lost flying saucer',610,'scenery','Someone from out of town missed the landing area.'+landmarkHint],
    ['gumball','Giant gumball machine',325,'scenery','A glass globe full of candy the size of golf balls. Display only.'+landmarkHint],
    ['beacon','Links lighthouse',475,'scenery','A striped lighthouse sweeps its lamp over the fairway.'+landmarkHint],
    ['birch','Birch grove',110,'terrain','Frame the hole with a pale-trunked birch.'],
    ['rock','Boulders',60,'terrain','Cluster weathered stone alongside the fairway.'],
    ['reeds','Reeds',35,'terrain','Plant a tuft of reeds along the bank or in shallow water.'],
    ['hawthorn','Hawthorn',70,'terrain','A hedgerow shrub with white spring blossom and red haws.'],
    ['bush','Shrub',45,'terrain','A low shrub that softens the edge of the rough.'],
    ['cypress','Monterey cypress',130,'terrain','A wind-sculpted cypress that leans away from the sea.'],
    ['palm','Fan palm',140,'terrain','A shaggy California fan palm, at home where the oasis keeps the ground wet.'],
    ['cactus','Cactus',65,'terrain','Columnar and barrel cactus. Spiny, slow growing and very desert.'],
    ['creosote','Creosote bush',40,'terrain','The olive-green shrub that covers the open desert.'],
    ['gorse','Gorse',50,'terrain','A spiny, golden-flowered shrub. Lose a ball in here and it stays lost.'],
    ['marram','Marram grass',30,'terrain','Tall dune grass whose roots hold the sand in place.'],
    ['sigstone','Standing stone',0,'scenery','Your prize from Mourneview Links, for shooting 80 or better. Put it anywhere you like.'],
    ['sigboat','Old rowing boat',0,'scenery','Your prize from Mourneview Links, for hitting the 4th green from the tee. Somebody has planted it up.'],
    ['sigpuffin','Carved puffin',0,'scenery','Your prize from Abandon Dunes, for shooting 78 or better. Carved from a log that washed up.'],
    ['sigbuoy','Old bell buoy',0,'scenery','Your prize from Abandon Dunes, for hitting the 6th green from the tee. The bell still works.'],
    ['sigdog','Chainsaw-carved dog',0,'scenery','Your prize from Black Mutt Ranch, for shooting 75 or better. Somebody did all that with a chainsaw.'],
    ['sigwagon','Old hay wagon',0,'scenery','Your prize from Black Mutt Ranch, for hitting the 13th green from the tee. It isn’t going anywhere.'],
    ['sigacorn','Golf ball acorn',0,'scenery','Your prize from Moraga Country Club, for shooting 78 or better. A squirrel has already tried to bury it.'],
    ['sigbench','Old oak bench',0,'scenery','Your prize from Moraga Country Club, for hitting the 7th green from the tee. Sit down. You earned it.']
  ];
  for(const [id,name,cost,tab,hint] of additions)tools[id]={name,cost,tab,hint,prop:tab==='scenery'||['birch','rock','reeds','hawthorn','bush','cypress','palm','cactus','creosote','gorse','marram'].includes(id)};
  for(const id of ['sigstone','sigboat','sigpuffin','sigbuoy','sigdog','sigwagon','sigacorn','sigbench'])tools[id].prize=true;
  // Landmarks and club facilities add whole points to the course rating (course-score.js, attractions()).
  // A landmark has to stand near a hole; a facility counts wherever it's built.
  const ratingPoints={duckling:1,windmill:1,gumball:1,flamingo:1,waterfall:1,beacon:2,piggy:2,saucer:2,bar:2,drivingRange:2,ballroom:3,spa:3,lodge:4,par3:1,grandstand:1,helipad:1};
  for(const kind of ['duckling','windmill','gumball','flamingo','waterfall','beacon','piggy','saucer'])Object.assign(tools[kind],{landmark:true,rating:ratingPoints[kind]});
  const amenities={
    bar:{name:'The turn bar',cost:3500,golfers:50,members:20,width:3,height:3,upkeep:45,rate:8,capacity:30,description:'A terrace bar earns from post-round refreshments.'},
    drivingRange:{name:'Driving range',cost:6000,golfers:100,members:30,width:5,height:3,upkeep:80,rate:12,capacity:35,description:'Practice bays earn bucket fees from golfers and members.'},
    ballroom:{name:'Grand ballroom',cost:12500,golfers:175,members:40,width:3,height:3,upkeep:125,rate:18,capacity:45,description:'Host receptions and private functions as club demand grows.'},
    spa:{name:'Lakeside spa',cost:16000,golfers:250,members:45,width:3,height:3,upkeep:160,rate:22,capacity:40,description:'Earn from treatments, saunas and quiet afternoons.'},
    lodge:{name:'Golf lodge',cost:22000,golfers:400,members:50,width:3,height:3,upkeep:220,rate:30,capacity:40,description:'Guest suites bring overnight golf income. Golfers can start and finish rounds here too, so a second course doesn’t have to come back to the clubhouse.'},
    // These open with a full 18, or once 18 holes have been open for ten days. How each one earns is in venues.js.
    pool:{name:'Swimming pool',cost:18000,holes:18,width:3,height:3,upkeep:150,rate:20,capacity:45,venue:true,most:'$900',description:'Busiest in the afternoon. Private clubs also draw about 6 more members.'},
    courts:{name:'Tennis and pickleball',cost:15000,holes:18,width:5,height:3,upkeep:105,rate:17,capacity:40,venue:true,most:'$680',description:'Brings in people who don\u2019t golf, so it earns the same on a slow golf day. Private clubs also draw about 4 more members.'},
    simulator:{name:'Indoor simulator',cost:20000,holes:18,width:3,height:3,upkeep:140,rate:25,capacity:30,venue:true,most:'$750',description:'Earns in the evening after the course closes, and 50% more while a hole is closed for repairs.'},
    par3:{name:'Par-3 course',cost:30000,holes:18,days:10,width:7,height:5,upkeep:200,rate:14,capacity:80,venue:true,most:'$1,120',description:'Families play it all day, and groups your first tee has no room for play here instead of leaving.'},
    grandstand:{name:'Championship grandstand',cost:40000,holes:18,days:10,width:5,height:3,upkeep:180,rate:0,capacity:0,venue:true,most:'a big TV payday each season',description:'Host the televised open once every 14 days for a broadcast fee of $12,000 or more. Sells tickets at your other tournaments too.'},
    helipad:{name:'Helipad',cost:50000,holes:18,days:10,width:3,height:3,upkeep:250,rate:0,capacity:0,venue:true,most:'$4,000 a visit',description:'Every two or three days a VIP drops in, tips $1,500 to $4,000 and complains about something.'},
    // The stretch goal. It has to be won and paid for first (casino.js), so placing it charges nothing.
    casino:{name:'Casino',cost:150000,width:5,height:5,upkeep:0,rate:0,capacity:0,venue:true,campaign:true,most:'its own bankroll, win or lose',description:'The stretch goal. Win a vote, settle the money and open the doors.'}
  };
  // How many days each one takes to build, a day being the ten hours the club is open. Until then it's a 'worksite' prop
  // (makes: what it will be), so nothing that looks for the finished building finds it.
  const buildDays={kiosk:1,restroom:1,bar:2,drivingRange:3,courts:3,helipad:3,simulator:4,pool:4,spa:5,ballroom:6,grandstand:6,lodge:7,par3:7};
  function amenityCells(kind,x,y){
    const a=amenities[kind],cells=[],left=Math.floor(x)-Math.floor(a.width/2),top=Math.floor(y)-Math.floor(a.height/2);
    for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++)cells.push({x:left+i+.5,y:top+j+.5});
    return cells;
  }
  function amenityAt(s,x,y){
    return Object.values(s.props).find(p=>{
      const a=p&&amenities[p.makes||p.kind];
      return a&&Math.abs(Math.floor(x)-Math.floor(p.x))<=Math.floor(a.width/2)&&Math.abs(Math.floor(y)-Math.floor(p.y))<=Math.floor(a.height/2);
    });
  }
  const takes=kind=>buildDays[kind]?' Takes '+(buildDays[kind]===1?'a day':buildDays[kind]+' days')+' to build.':'';
  for(const kind of ['kiosk','restroom'])tools[kind].hint+=takes(kind);
  for(const [kind,a] of Object.entries(amenities)){
    tools[kind]={name:a.name,cost:a.cost,tab:'scenery',prop:true,rating:ratingPoints[kind],
      hint:a.campaign?a.description+' Needs 27 holes and a course rating of 85 to start. One per club.':a.holes?a.description+' Opens '+(a.days?'once 18 holes have been open for '+a.days+' days':'with 18 holes')+'. Costs $'+a.cost.toLocaleString('en-US')+'. Needs '+a.width+' × '+a.height+' dry tiles.'+takes(kind)+' Upkeep $'+a.upkeep+'/day. One per club.':
        a.description+' Unlock with 9 holes and either '+a.golfers+' lifetime golfer arrivals or '+a.members+' private members. Costs $'+a.cost.toLocaleString('en-US')+'. Reserve '+a.width+' × '+a.height+' dry tiles.'+takes(kind)+' Upkeep $'+a.upkeep+'/day. Gross income up to $'+a.rate*a.capacity+'/day, based on daily golfers or membership and club rating. The day it opens is prorated. '+scenicHint+' One per club.'};
  }
  function elevation(s,x,y){
    const z=s.elevation;if(!z)return 0;
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const at=(a,b)=>z[a+','+b]||0;
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
  }
  // Steepest rise across a tile, in elevation units.
  function slopeAt(s,x,y){
    const i=Math.floor(x),j=Math.floor(y),z=s.elevation||{},at=(a,b)=>z[a+','+b]||0;
    return Math.max(Math.abs(at(i+1,j)-at(i,j)),Math.abs(at(i,j+1)-at(i,j)),Math.abs(at(i+1,j+1)-at(i,j+1)),Math.abs(at(i+1,j+1)-at(i+1,j)));
  }
  const clubs=[
    {id:'driver',name:'Driver',yards:255}, {id:'iron',name:'7 iron',yards:158},
    {id:'wedge',name:'Wedge',yards:82}, {id:'putter',name:'Putter',yards:30}
  ];
  const lies={fescue:'Tall fescue',heather:'Heather',fairway:'Fairway',rough:'Rough',fringe:'First cut',green:'Green',tee:'Tee box',bunker:'Bunker',water:'Water',path:'Cart path',outside:'Out of bounds',bush:'Bush',pot:'Pot bunker'};
  function props(s) {
    return Object.values({...baseProps,...s.props}).filter(p=>p&&valid(p.x,p.y)&&!practiceGreenAt(s,p.x,p.y));
  }
  window.FairWorld={NIGHT:60,padSpot,HOUSE_DOOR:CLUBHOUSE.door,buildDays,setOwn,own:()=>own,HOME_YD,homeYards,comesHome,homeBases,homeBase,startBase,homeName,lodgeCarts,terrains,flora,NATURAL,toolAllowed,toolName,toolHint,incidentAllowed,duneHeight,slopeAt,chooseTerrain,windAt,activityAt,wildlifeAt,oceanAt,shoreX,PRACTICE_GREEN_RADIUS,practicePins,practiceGreenAt,findPracticeGreen,amenities,amenityCells,amenityAt,configureLandscape,generatedElevations,elevation,get bounds(){return grounds},get W(){return grounds.width},get H(){return grounds.height},starter,estates,openGrounds,originalLand,openMeadow,YARDS,HOUSE,key,hash,clamp,distance,valid,holes,pinSurface,baseMaterial,paintedMaterial,smoothedMaterial,pathPoint,SMOOTH,material,baseProps,props,brushCells,protectedArea,houseArea,sceneryRange,tools,clubs,lies,basePathCells};
})();
