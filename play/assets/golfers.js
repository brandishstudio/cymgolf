(window.FairBuild||={})['assets/golfers.js']='sig9003';
/* Small orthographic pixel sprites, posed in 3D before projection. The same
   ground axes as the course keep a shoe, clubhead or wheel on its line. */
(() => {
  'use strict';
  const tau=Math.PI*2, detail=2;let width=76, height=78, anchorX=38, anchorY=64;
  const sheets=[], cache=new Map(), sheetSide=8, capacity=768;
  let depth=new Float32Array(width*height);const palettes=new Map();
  let image, pixels, allocated=0;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
  const turn=(p,f,s,z,yaw)=>[p[0]+f*Math.cos(yaw)-s*Math.sin(yaw),p[1]+f*Math.sin(yaw)+s*Math.cos(yaw),p[2]+z];
  const points=Array.from({length:8},(_,i)=>[Math.cos(i*tau/8),Math.sin(i*tau/8)]);
  function palette(hex){
    if(palettes.has(hex))return palettes.get(hex);
    const n=parseInt(hex,16),out=[.68,.82,.96,1.08].map(k=>{
      const c=i=>Math.min(255,Math.round(((n>>i)&255)*k));
      return (c(0)<<16|c(8)<<8|c(16)|0xff000000)>>>0;
    });palettes.set(hex,out);return out;
  }
  class Model {
    // mirror -1 draws a left-handed figure (the side axis is flipped); tall stretches the figure upward.
    constructor(angle,mirror=1,tall=1){
      this.right=(Math.cos(angle)-Math.sin(angle))*Math.SQRT1_2;
      this.front=(Math.cos(angle)+Math.sin(angle))*Math.SQRT1_2;
      this.mirror=mirror;this.tall=tall;
    }
    project(p){return this.raw([p[0],p[1]*this.mirror,p[2]])}
    raw([f,s,z]){
      z*=this.tall;const east=this.right*f-this.front*s,toward=this.front*f+this.right*s;
      return [anchorX+detail*east,anchorY+detail*(toward*.5-z),toward+z*.5];
    }
    shadow(rx,ry){
      const cx=anchorX+detail*.9,cy=anchorY+detail*.45;
      for(let y=Math.floor(cy-ry*detail);y<=cy+ry*detail;y++)for(let x=Math.floor(cx-rx*detail);x<=cx+rx*detail;x++){
        const d=((x-cx)/(rx*detail))**2+((y-cy)/(ry*detail))**2;
        if(d<1)pixels[y*width+x]=d<.60?0x69405a39:0x38445d3c;
      }
    }
    triangle(a,b,c,color){
      const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
      if(Math.abs(det)<.005)return;
      const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const lo=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hi=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      for(let y=lo;y<=hi;y++)for(let x=left;x<=right;x++){
        const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;
        if(u<-.005||v<-.005||u+v>1.005)continue;
        const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),i=y*width+x;
        if(z>=depth[i]){depth[i]=z;pixels[i]=color}
      }
    }
    face(poly,material){
      // A mirrored figure flips each face's winding, so reverse it to keep the outside facing out.
      if(this.mirror<0)poly=poly.map(([f,s,z])=>[f,-s,z]).reverse();
      const [a,b,c]=poly,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
      const sideways=this.right*nx-this.front*ny,toward=this.front*nx+this.right*ny;
      if(toward+nz*.5<-.001)return;
      const light=(-.45*sideways+.26*toward+.85*nz)/(Math.hypot(nx,ny,nz)||1);
      const color=palette(material)[light>.58?3:light>.12?2:light>-.35?1:0],p=poly.map(pt=>this.raw(pt));
      for(let i=1;i<p.length-1;i++)this.triangle(p[0],p[i],p[i+1],color);
    }
    solid(bottom,top,material){
      for(let i=0;i<bottom.length;i++){
        const j=(i+1)%bottom.length;this.face([bottom[i],bottom[j],top[j],top[i]],material);
      }
      this.face(top,material);this.face([...bottom].reverse(),material);
    }
    box(p,length,breadth,h,yaw,material){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const ring=z=>corners.map(([f,s])=>turn(p,f*length/2,s*breadth/2,z,yaw));
      this.solid(ring(0),ring(h),material);
    }
    ring(p,fore,side,yaw){return points.map(([f,s])=>turn(p,f*fore,s*side,0,yaw))}
    jacket(a,ar,ay,b,br,by,material){this.solid(this.ring(a,...ar,ay),this.ring(b,...br,by),material)}
    tube(a,b,r1,r2,material){
      const u=this.project(a),v=this.project(b),dx=v[0]-u[0],dy=v[1]-u[1],length=dx*dx+dy*dy,rad=Math.max(r1,r2)*detail;
      const left=Math.max(0,Math.floor(Math.min(u[0],v[0])-rad)),right=Math.min(width-1,Math.ceil(Math.max(u[0],v[0])+rad));
      const lo=Math.max(0,Math.floor(Math.min(u[1],v[1])-rad)),hi=Math.min(height-1,Math.ceil(Math.max(u[1],v[1])+rad)),colors=palette(material);
      for(let y=lo;y<=hi;y++)for(let x=left;x<=right;x++){
        const t=length?clamp(((x+.5-u[0])*dx+(y+.5-u[1])*dy)/length,0,1):0;
        const r=mix(r1,r2,t),ax=(x+.5-u[0]-dx*t)/(detail*r),ay=(y+.5-u[1]-dy*t)/(detail*r),d=ax*ax+ay*ay;
        if(d>1)continue;
        const bulge=Math.sqrt(1-d),z=mix(u[2],v[2],t)+bulge*r,i=y*width+x;
        if(z<depth[i])continue;
        depth[i]=z;const light=-.46*ax-.58*ay+.28*bulge;pixels[i]=colors[light>.65?3:light>.04?2:light>-.38?1:0];
      }
    }
    dot(p,r,material){this.tube(p,p,r,r,material)}
  }
  const shirts=['d16b4f','4e9cae','8ba748','e3ab4c','9d74aa','50a18b','c88d69','6c9ec0','ae9060','e6e2d6','d9849b','3f6e8f','b5c95a'];
  const skins=['daa578','ac7854','c58c64','e8ba89','b27c57','8a5a3c','f0c9a0'];
  const trousers=['637669','566a70','536359','667576','c3ae84','3f4f6e','e4e0d2','8e4a42','7d8b5f'];
  const caps=['f3e4ba','dd9472','e5ddd0','f2cb76','f5e9cd','9fbcac','2f3f5c','c8503f'];
  const hairs=['3b2a20','6b4a2e','a8794a','d8c08a','8f8a82','e6e1d6','2a2422'];
  const vests=['2f3f5c','6f2f3a','4a6b4a','c9b48a','3d3d3d','e8e2cf'];
  // Body types (height, girth) and outfit styles (hat, shorts, vest). A golfer's look comes from
  // FairMotion.lookFor, so each golfer keeps theirs.
  const BUILDS=[[1,1],[1.11,.86],[.89,1.06],[1,1.42],[1.05,.8],[.94,1.24]];
  const STYLES=[{hat:'cap'},{hat:'cap',shorts:1},{hat:'visor',vest:1},{hat:'bucket',shorts:1},{hat:'none'},{hat:'cap',vest:1},{hat:'visor',shorts:1},{hat:'bucket'}];
  let look=STYLES[0],girth=1,skinIndex=0,carrying=true;
  // Caddies on the links wear all-white jumpsuits and caps.
  let outfit=null;const CADDIE={shirt:'f7f6ef',pants:'eeede4',cap:'f7f6ef'};
  // The helicopter's passenger: a dark suit and silver hair.
  // Casino staff: white shirt, black vest colors, no hat.
  const DEALER={shirt:'2a2630',pants:'1f1d26',hat:'none'};
  const SUIT={shirt:'2d3646',pants:'232a36',cap:'d8d3c6'};
  const shoe='f4ebd4',sole='4e635c',metal='c4d0ca',steel='657974',leather='3c504c',glove='f6ebd4';
  function head(m,p,yaw,v,tilt=0){
    const pitch=Math.cos(tilt),dip=Math.sin(tilt),at=(f,s,z)=>turn(p,f*pitch+z*dip,s,z*pitch-f*dip,yaw);
    const layer=(f,z,lf,ls)=>points.map(([u,w])=>at(f+u*lf,w*ls,z));
    const skin=outfit?.skin||skins[v%skins.length],cap=outfit?outfit.cap:caps[v%caps.length];
    m.solid(layer(0,-1.35,.85,.83),layer(0,-.35,1.1,1.05),skin);
    m.solid(layer(0,-.4,1.25,1.3),layer(-.12,1.55,1.55,1.38),skin);
    m.dot(at(1.24,0,.37),.5,skin);m.dot(at(-.23,1.24,.24),.38,skin);m.dot(at(-.23,-1.24,.24),.38,skin);
    m.dot(at(1.12,.79,.69),.24,'635344');m.dot(at(1.12,-.79,.69),.24,'635344');
    m.box(at(-1.04,0,.22),.95,2.22,1.25,yaw,outfit?.hair||'715846');
    const hat=outfit?outfit.hat||(outfit.hard?'hard':'cap'):look.hat,hair=outfit?.hair||hairs[(v*3+1)%hairs.length],O=outfit||{};
    if(O.name)features(m,at,layer,O,hair,yaw);
    if(hat==='cap'){
      m.solid(layer(-.1,1.28,1.64,1.52),layer(-.2,2.35,1.16,1.24),cap);
      m.solid(layer(1.08,1.15,1.74,1.53),layer(1.04,1.57,1.71,1.50),cap);
      m.box(at(-1.55,0,1.30),.4,1.26,.34,yaw,'8d9278');
    }else if(hat==='hard'){
      // Construction hard hat: a wide brim, a round shell and a ridge down the middle.
      m.solid(layer(.12,1.0,2.05,1.86),layer(.12,1.32,2.0,1.82),cap);
      m.solid(layer(-.06,1.3,1.66,1.58),layer(-.1,2.35,1.32,1.26),cap);m.solid(layer(-.1,2.3,1.32,1.26),layer(-.12,2.85,.7,.66),cap);
      m.box(at(-.05,0,1.5),2.3,.5,1.5,yaw,cap);
    }else if(hat==='flat'){
      // A tweed flat cap: soft crown pulled forward over a short peak.
      m.solid(layer(-.1,1.22,1.62,1.54),layer(.2,1.95,1.6,1.5),cap);m.solid(layer(.2,1.9,1.6,1.5),layer(.1,2.3,1.05,1.05),cap);
      m.solid(layer(1.0,1.12,1.5,1.3),layer(1.0,1.45,1.46,1.26),cap);
    }else if(hat==='visor'){
      m.solid(layer(-.12,1.25,1.5,1.42),layer(-.24,2.05,1.04,1.06),hair);
      m.solid(layer(-.1,1.28,1.66,1.54),layer(-.1,1.62,1.66,1.54),cap);
      m.solid(layer(1.08,1.15,1.74,1.53),layer(1.04,1.50,1.71,1.50),cap);
    }else if(hat==='bucket'){
      m.solid(layer(-.06,1.30,1.62,1.52),layer(-.1,2.25,1.30,1.24),cap);
      m.solid(layer(.02,1.12,2.05,1.95),layer(.02,1.42,1.98,1.88),cap);
    }else if(hat==='back'){
      // A cap worn backward: hair at the brow and the bill down the neck.
      m.box(at(1.05,0,1.05),.7,1.9,.5,yaw,hair);m.solid(layer(-.1,1.28,1.64,1.52),layer(-.1,2.35,1.2,1.24),cap);m.solid(layer(-1.35,.75,1.5,1.4),layer(-1.25,1.25,1.5,1.4),cap);
    }else if(hat==='straw'){
      // A wide straw hat with a ribbon.
      m.solid(layer(0,1.15,2.75,2.6),layer(0,1.42,2.7,2.55),cap);m.solid(layer(-.05,1.4,1.62,1.54),layer(-.05,1.95,1.56,1.48),O.bow||'3f8a8c');m.solid(layer(-.05,1.95,1.56,1.48),layer(-.05,2.75,1.3,1.24),cap);
    }else if(hat==='band'){
      m.solid(layer(-.1,1.05,1.56,1.5),layer(-.1,1.55,1.6,1.54),cap);m.solid(layer(-.16,1.5,1.58,1.52),layer(-.26,2.35,1.05,1.05),hair);
    }else if(hat==='aviator'){
      // A leather flying cap with ear flaps and goggles pushed up.
      m.solid(layer(-.12,1.0,1.58,1.5),layer(-.2,2.3,1.08,1.06),cap);for(const s of [-1,1])m.tube(at(-.25,s*1.36,1.1),at(-.05,s*1.3,-.9),.5,.36,cap);
      m.tube(at(1.36,-.62,1.62),at(1.36,.62,1.62),.46,.46,'c9a24a');m.dot(at(1.62,-.62,1.62),.42,'9ed6e4');m.dot(at(1.62,.62,1.62),.42,'9ed6e4');
    }else m.solid(layer(-.12,1.05,1.46,1.38),layer(-.26,2.0,1.06,1.06),hair);
  }
  // Hair, beards, glasses and scarves for the visiting stars (stars.js).
  function features(m,at,layer,O,hair,yaw){
    if(O.curls)for(const [f,s,z,r] of [[-1.2,.95,.7,.85],[-1.2,-.95,.7,.85],[-1.6,0,.9,.95],[-1.35,.7,-.35,.75],[-1.35,-.7,-.35,.75],[-.3,1.45,.75,.6],[-.3,-1.45,.75,.6]])m.dot(at(f,s,z),r,hair);
    if(O.bob){m.solid(layer(-.42,-1.15,1.3,1.62),layer(-.3,1.3,1.42,1.56),hair);m.box(at(1.02,0,1.0),.7,2.1,.6,yaw,hair)}
    if(O.pony){m.dot(at(-1.7,0,1.1),.55,O.shirt);m.tube(at(-1.9,0,1.1),at(-2.9,.15,-.3),.66,.72,hair);m.tube(at(-2.9,.15,-.3),at(-2.7,.25,-2.3),.72,.28,hair)}
    if(O.braid){for(let i=0;i<5;i++)m.dot(at(-1.6-.12*i,.1*(i%2),.2-i*.95),.72-i*.06,hair);m.dot(at(-2.1,0,-4.5),.42,O.trim||O.cap)}
    if(O.beard){m.solid(layer(.28,-2.0,.95,.85),layer(.22,-.35,1.36,1.24),O.beard);m.tube(at(1.4,-.55,-.2),at(1.4,.55,-.2),.36,.36,O.beard)}
    if(O.mustache)m.tube(at(1.36,-.66,-.18),at(1.36,.66,-.18),.33,.33,O.mustache);
    if(O.shades){m.tube(at(1.26,-.92,.66),at(1.26,.92,.66),.42,.42,O.shades);for(const s of [-1,1])m.tube(at(1.1,s*1.08,.7),at(-.2,s*1.34,.7),.2,.2,O.shades)}
    if(O.glasses)for(const s of [-1,1]){m.dot(at(1.3,s*.68,.62),.47,O.glasses);m.dot(at(1.62,s*.68,.62),.3,'dff2f6');m.tube(at(1.1,s*1.08,.7),at(-.2,s*1.34,.7),.17,.17,O.glasses)}
    if(O.scarf){m.tube(at(.7,-.6,-1.95),at(.7,.6,-1.95),.62,.62,O.scarf);m.tube(at(-.8,.7,-1.9),at(-2.6,1.2,-2.5),.5,.42,O.scarf)}
    if(O.bow){for(const s of [-1,1])m.dot(at(1.35,s*.55,-1.95),.46,O.bow);m.dot(at(1.5,0,-1.95),.3,'2f6a6c')}
  }
  // How a star takes a good result. t runs 0 to 1 over the gesture.
  function celebrate(m,v,t,shirt,skin,pants){
    const how=outfit?.cheer||'pump',up=Math.sin(Math.min(1,t*1.6)*Math.PI/2),beat=Math.sin(t*tau*2),dip=how==='bow'?Math.sin(Math.PI*clamp(t*1.15,0,1)):0,low=how==='pump'?.35*Math.max(0,-beat):0;
    const waist=[-.5*dip,0,6.2-low],chest=[.13+3.1*dip,0,10.75-low-1.5*dip];
    for(const s of [-1,1])limbs(m,[0,s*.98,6.1-low],[.3+low*1.2,s*1.12,3.45],[how==='pump'?-s*.9:0,s*1.25,.04],pants,-.12*s);
    let L=[.4,-2.1,7.1],R=[.55,2.1,7.1],le=[.1,-2,8.7],re=[.1,2,8.7];
    if(how==='pump'){R=[2.5,1.55,10.6+1.1*beat];re=[.7,2.5,8.9+.4*beat]}
    if(how==='arms'){L=[.4,-3.7,15.6+.5*beat];R=[.4,3.7,15.6-.5*beat];le=[.2,-3.2,12.6];re=[.2,3.2,12.6]}
    if(how==='tip'){R=[2.2,1.2,mix(8,15.2,up)];re=[1.3,2.9,mix(8.8,12.2,up)]}
    if(how==='shrug'){L=[1.5,-3.6,10.2+.4*up];R=[1.5,3.6,10.2+.4*up];le=[.1,-2.7,8.8];re=[.1,2.7,8.8]}
    if(how==='bow'){R=[2.4+1.2*dip,-.6,9.2-dip];re=[1.4+1.6*dip,2.1,8.9-dip];L=[-1.9,-1.8,8.6+1.6*dip];le=[-.7,-2.2,8.8]}
    const wide=1.72*Math.pow(girth,.4);arm(m,offset(chest,0,-wide,0),le,L,shirt,skin,true);arm(m,offset(chest,0,wide,0),re,R,shirt,skin,false);
    body(m,waist,chest,0,0,v);head(m,[chest[0]+.2,0,13.85-low-2.2*dip+(how==='shrug'?-.35*up:0)],0,v,.55*dip);
  }
  function shoeAt(m,at,yaw){
    const toe=turn(at,.45,0,.09,yaw);
    m.jacket(toe,[1.27,.70],yaw,offset(toe,0,0,.42),[1.27,.71],yaw,sole);
    m.jacket(offset(toe,0,0,.40),[1.21,.70],yaw,turn(toe,-.28,0,.99,yaw),[.73,.52],yaw,shoe);
  }
  // A tour swing, key by key. Model axes: f toward the target, s toward the ball, z up; a yaw of 1.57
  // faces the ball. Turn and tilt follow published motion-capture numbers for a tour driver swing: at the
  // top the shoulders have turned about 115 degrees and the hips about 42, with the shaft level and pointing
  // at the target; through impact the hips lead, open about 50 degrees, and the upper body stays behind the ball.
  // g grip, v shaft direction (null for the ones that meet the ball), le and te elbow bends (lead, trail).
  const fullSwing=[
    {t:0,   g:null,             v:null,             hip:1.57,chest:1.54,shift:0,   lean:.30, dip:-.22,heel:0,  le:[.15,.40,-.19],te:[-.55,.35,-.50]},
    {t:.10, g:[-1.15,3.45,7.05],v:[-.86,.33,-.38],  hip:1.70,chest:2.00,shift:-.16,lean:.30, dip:.10, heel:0,  le:[.12,.35,-.15],te:[-.60,.25,-.55]},
    {t:.20, g:[-3.05,2.70,9.55],v:[-.42,-.06,.90],  hip:1.95,chest:2.70,shift:-.34,lean:.34, dip:.45, heel:0,  le:[.05,.25,-.05],te:[-.75,-.10,-.75]},
    {t:.30, g:[-3.35,1.10,12.45],v:[.30,-.26,.91],  hip:2.18,chest:3.22,shift:-.42,lean:.36, dip:.72, heel:0,  le:[0,.15,.10],   te:[-.85,-.55,-.95]},
    {t:.40, g:[-2.95,.10,14.10],v:[1,-.06,.03],      hip:2.30,chest:3.55,shift:-.38,lean:.36, dip:.85, heel:0,  le:[-.10,.15,.15],te:[-1.05,-.75,-1.05]},
    {t:.45, g:[-3.05,.75,12.90],v:[.42,-.42,.80],   hip:1.90,chest:3.10,shift:.18, lean:.55, dip:.60, heel:.03,le:[0,.15,.10],   te:[-.85,-.60,-1.0]},
    {t:.50, g:[-1.95,2.45,9.30],v:[-.76,-.06,.65],  hip:1.32,chest:2.25,shift:.58, lean:.88, dip:0,   heel:.12,le:[.05,.25,0],    te:[-.55,-.10,-.95]},
    {t:.53, g:[-.75,3.10,7.55], v:[-.90,.36,-.20],  hip:1.02,chest:1.72,shift:.76, lean:1.05,dip:-.40,heel:.20,le:[.10,.30,0],    te:[-.45,.10,-.65]},
    {t:.56, g:null,             v:null,             hip:.72, chest:1.18,shift:.90, lean:1.18,dip:-.62,heel:.28,le:[.15,.25,0],    te:[-.35,.25,-.35]},
    {t:.61, g:[2.15,3.30,7.35], v:[.80,.48,-.36],   hip:.52, chest:.95, shift:.96, lean:1.15,dip:-.62,heel:.40,le:[.10,.25,-.15],te:[-.10,.30,-.20]},
    {t:.67, g:[3.75,2.45,8.85], v:[.97,.10,.20],    hip:.34, chest:.68, shift:1.0, lean:.92, dip:-.50,heel:.58,le:[.10,-.20,-.35],te:[.10,.30,0]},
    {t:.76, g:[3.15,.35,12.30], v:[.30,-.32,.90],   hip:.12, chest:.20, shift:1.05,lean:.42, dip:-.20,heel:.84,le:[.55,-.75,-.75],te:[.85,.25,-.10]},
    {t:.87, g:[.55,-1.45,14.60],v:[-.60,.34,.72],   hip:-.04,chest:-.18,shift:1.08,lean:.05, dip:.05, heel:1,  le:[1.05,-1.0,-.80],te:[1.45,-.15,-.10]},
    {t:1,   g:[-1.10,-1.60,14.55],v:[.56,.72,-.41], hip:-.10,chest:-.36,shift:1.10,lean:-.05,dip:.10, heel:1,  le:[1.20,-1.05,-.75],te:[1.70,-.25,-.10]}
  ];
  // Every number runs through its keys on a smooth curve and eases out wherever it changes direction,
  // so the club slows into the top and the finish instead of turning sharp corners.
  const swingNumbers=k=>[...k.g,...k.v,k.hip,k.chest,k.shift,k.lean,k.dip,k.heel,...k.le,...k.te];
  function swingAt(rows,t){
    const n=fullSwing.length;let i=1;while(i<n-1&&fullSwing[i].t<t)i++;
    const t0=fullSwing[i-1].t,t1=fullSwing[i].t,h=t1-t0,u=clamp((t-t0)/h,0,1),u2=u*u,u3=u2*u;
    const slope=(j,c)=>{if(j===0||j===n-1)return 0;const a=(rows[j][c]-rows[j-1][c])/(fullSwing[j].t-fullSwing[j-1].t),b=(rows[j+1][c]-rows[j][c])/(fullSwing[j+1].t-fullSwing[j].t);return a*b<=0?0:2*a*b/(a+b)};
    return rows[i].map((v,c)=>(2*u3-3*u2+1)*rows[i-1][c]+(u3-2*u2+u)*h*slope(i-1,c)+(3*u2-2*u3)*v+(u3-u2)*h*slope(i,c));
  }
  function swingPose(club,t,back=1){
    const [lead,reach]=window.FairMotion.contact(club),grip=[lead+.20,3.05,6.75];
    const base=[-.20,reach-grip[1],.35-grip[2]],length=Math.hypot(...base),unit=base.map(v=>v/length);
    if(club==='putter'){
      let s;if(t<=.40)s=-Math.sin(t/.40*Math.PI/2);else if(t<=.56)s=-Math.cos((t-.40)/.16*Math.PI/2);else s=.95*Math.sin(clamp((t-.56)/.28,0,1)*Math.PI/2);
      const hands=offset(grip,.72*s,0,.08*Math.abs(s));
      return {hands,tip:[lead+s*2.7,reach,.35+.26*s*s],yaw:1.58-.08*s,hip:1.57,shift:.08*s,lean:0,dip:0,heel:0,le:[.15,.40,-.19],te:[-.76,.40,-.45]};
    }
    // The keys that touch the ball take their grip and shaft from this club, so contact is exact.
    const rows=fullSwing.map(k=>swingNumbers(k.g?{...k,v:k.v.map(n=>n/Math.hypot(...k.v))}:{...k,g:grip,v:unit})),start=rows[0];
    // A pitch travels the same path but turns back early, arms level and shaft up, and stops in front of the chest.
    let now;
    if(club!=='wedge'&&back<.99&&t<.56){
      // A shorter backswing turns around early and goes straight into the downswing.
      const top=mix(.16,.40,back);if(t<=.40)now=swingAt(rows,top*t/.40);else{const w=(t-.40)/.16,a=swingAt(rows,top),b=swingAt(rows,mix(.44,.56,w));now=a.map((v,i)=>mix(v,b[i],smooth(clamp(w*1.6,0,1))))}
    }else if(club!=='wedge')now=swingAt(rows,t);
    else if(t<=.40)now=swingAt(rows,.215*t/.40);
    else if(t<.56){const w=(t-.40)/.16,a=swingAt(rows,.215),b=swingAt(rows,mix(.485,.56,w));now=a.map((v,i)=>mix(v,b[i],smooth(clamp(w*1.7,0,1))))}
    else now=swingAt(rows,.56+.17*smooth(clamp((t-.56)/.34,0,1)*.5+.5)*2-.17);
    // Irons stop a touch short of the driver's turn, and a pitch keeps the body quieter.
    const amount=club==='wedge'?.86:club==='iron'?.95:1,n=now.map((v,i)=>mix(start[i],v,amount));
    const vector=n.slice(3,6),l=Math.hypot(...vector)||1,hands=n.slice(0,3);
    return {hands,tip:hands.map((p,i)=>p+vector[i]*length/l),hip:n[6],yaw:n[7],shift:n[8],lean:n[9],dip:n[10],heel:n[11],le:n.slice(12,15),te:n.slice(15,18)};
  }
  function clubDraw(m,grip,tip,club,yaw=0){
    const gripEnd=blend(grip,tip,.24);
    m.tube(grip,tip,.44,.39,'70867f');
    m.tube(offset(grip,0,0,.20),offset(tip,0,0,.20),.24,.21,metal);m.tube(grip,gripEnd,.43,.37,leather);
    if(club==='driver'){
      m.jacket(offset(tip,-.12,0,-.17),[.72,.60],yaw,offset(tip,-.09,0,.38),[.69,.55],yaw,'405c5a');
      m.dot(offset(tip,-.24,0,.37),.27,'8fa6a0');
    }else m.box(offset(tip,0,0,-.12),club==='putter'?.61:.53,club==='putter'?1.78:1.22,.52,yaw,steel);
  }
  function limbs(m,hip,knee,ankle,pants,yaw){
    const w=Math.sqrt(girth),shorts=outfit?outfit.shorts||outfit.skirt||outfit.kilt:look.shorts,bare=outfit?.skin||skins[skinIndex%skins.length];
    if(shorts){
      const hem=blend(hip,knee,.82);m.tube(hip,hem,1.08*w,.86*w,pants);
      m.tube(hem,knee,.7,.66,bare);m.tube(knee,offset(ankle,0,0,1.07),.66,.5,bare);if(outfit?.kilt)m.tube(offset(ankle,0,0,2.4),offset(ankle,0,0,1),.72,.6,'e9e2cf');
    }else{m.tube(hip,knee,1.02*w,.72*w,pants);m.tube(knee,offset(ankle,0,0,1.07),.72*w,.55*w,pants)}
    m.tube(offset(ankle,0,0,1.30),offset(ankle,0,0,.72),.52,.51,'d9dfc6');shoeAt(m,ankle,yaw);
  }
  function arm(m,shoulder,elbow,hand,shirt,skin,gloved){
    m.tube(shoulder,elbow,.80,.52,skin);m.tube(elbow,hand,.52,.37,skin);
    if(outfit?.sleeveless)m.dot(shoulder,.86,skin);else m.tube(shoulder,blend(shoulder,elbow,.57),1.00,.81,shirt);m.dot(hand,.54,gloved?glove:skin);
  }
  function body(m,waist,chest,hipYaw,chestYaw,v){
    const shirt=outfit?outfit.shirt:shirts[v%shirts.length],pants=outfit?outfit.pants:trousers[v%trousers.length];
    const torso=outfit?outfit.vest||shirt:look.vest?vests[v%vests.length]:shirt,G=girth,W=Math.pow(girth,.8),C=Math.pow(girth,.65);
    m.jacket(offset(waist,0,0,-.65),[1.15*G,1.65*W],hipYaw,offset(waist,0,0,.55),[1.28*G,1.66*W],hipYaw,pants);
    m.jacket(offset(waist,0,0,.26),[1.33*G,1.68*W],hipYaw,offset(waist,0,0,.72),[1.33*G,1.72*W],hipYaw,'495b54');
    m.jacket(offset(waist,0,0,.67),[1.33*G*1.03,1.69*W],hipYaw,chest,[1.39*C,2.10*C],chestYaw,torso);
    m.jacket(chest,[1.38*C,2.08*C],chestYaw,offset(chest,0,0,.79),[.83,1.23],chestYaw,torso);
    const collar=turn(chest,.30,0,.79,chestYaw),O=outfit;m.box(collar,1.46,1.59,O?.neck?.9:.45,chestYaw,O?.neck||O?.trim||'e8e4c9');
    if(O?.skirt||O?.kilt){
      // A skort or a kilt, flared a little.
      const hem=[waist[0],waist[1],waist[2]-2.55],w=O.kilt?1.18:1.06;m.jacket(hem,[1.75*w*Math.sqrt(G),2.25*w*W],hipYaw,offset(waist,0,0,.2),[1.32*G,1.7*W],hipYaw,O.kilt||O.skirt);
      if(O.plaid)for(const s of [-1.5,-.5,.5,1.5])m.tube(turn(hem,1.7*w*Math.sqrt(G)*(1-.09*s*s),s*1.1,.1,hipYaw),turn(waist,1.34*G*(1-.09*s*s),s*.82,.1,hipYaw),.17,.15,O.plaid);
    }
    if(O?.dots)for(const [z,s] of [[.2,-1],[.2,.4],[.45,-.2],[.45,1.2],[.7,-1.2],[.7,.5],[.95,-.4]])for(const side of [1,-1])m.dot(turn(blend(waist,chest,z),side*1.36*C,s,.1,mix(hipYaw,chestYaw,z)),.36,O.dots);
    if(O?.trim)m.tube(turn(chest,1.2,-1.5,.5,chestYaw),turn(waist,1.35,1.2,.9,hipYaw),.3,.34,O.trim);
    if(!O?.neck)m.tube(turn(collar,.59,0,-.81,chestYaw),turn(collar,.71,0,-.05,chestYaw),.21,.22,'e1dac0');
  }
  function bag(m,bottom,top,v){
    const color=['a87851','698b80','75859b'][v%3];
    m.tube(bottom,top,1.04,1.24,color);m.tube(blend(bottom,top,.72),blend(bottom,top,.82),1.21,1.22,'cdb88e');
    for(const [f,s,z] of [[-.45,.25,2.3],[.17,-.28,1.47],[.55,.16,1.95]]){
      const end=offset(top,f*1.5,s,z);m.tube(offset(top,f,s,-.1),end,.18,.17,metal);m.tube(end,offset(end,-.54,.08,.16),.30,.28,steel);
    }
  }
  function golfer(m,v,action,t,club,amp,bagDown){
    const shirt=outfit?outfit.shirt:shirts[v%shirts.length],skin=outfit?.skin||skins[v%skins.length],pants=outfit?outfit.pants:trousers[v%trousers.length];m.shadow(4.15,1.48);
    if(action==='cheer'){celebrate(m,v,t,shirt,skin,pants);return}
    if(action==='rest'){
      const waist=[0,0,6.22],chest=[.13,0,10.80],breathe=Math.sin(t*tau)*.10;
      if(bagDown)bag(m,[-1.1,-2.9,.3],[-2.2,-3.9,4.4],v);
      for(const side of [-1,1]){
        limbs(m,[0,side*.94,6.20],[.10,side*1.05,3.48],[0,side*1.10,.04],pants,-.10*side);
        arm(m,[.12,side*1.67*Math.pow(girth,.4),10.81],[.25,side*1.95,8.62],side<0?[.55,-2.10,7.12]:[1.49,2.44,7.32],shirt,skin,side<0);
      }
      body(m,waist,chest,0,0,v);head(m,[.20,0,13.77+breathe],0,v);
      clubDraw(m,[1.49,2.44,7.32],[2.23,2.83,.34],club);return;
    }
    if(action==='walk'){
      // amp shortens the stride for the first and last steps; at 0 the golfer stands with feet planted.
      const W=outfit?.walk,A=(amp??1)*(W?.stride??1),a=t*tau,wave=Math.sin(a)*A,bob=-.24*Math.cos(2*a)*A*(W?.bounce??1),swag=W?.sway??1,hipYaw=.18*wave*swag,chestYaw=-.22*wave*swag;
      const waist=[0,0,6.24+bob],chest=[.27,0,10.66+bob*.6];
      for(const side of [-1,1]){
        const step=(t+(side<0?.5:0))%1,swing=clamp((step-.53)/.47,0,1);
        const stride=A*(step<.53?1-2*step/.53:-1+2*swing*swing*(3-2*swing)),lift=A*Math.sin(swing*Math.PI);
        const foot=[2.89*stride,side*1.00,.06+1.52*lift];
        const hip=turn(waist,0,side*1.02,-.3,hipYaw),knee=[.43+stride*1.42+1.25*lift,side*.99,3.53+bob+.63*lift];
        limbs(m,hip,knee,foot,pants,-.07*side);
        const sh=turn(chest,0,side*1.74*Math.pow(girth,.4),-.02,chestYaw),el=[-.21-stride*1.22,side*2.02,8.75+bob];
        const hand=[.37-stride*2.05,side*2.06,7.27+bob+.45*Math.abs(stride)];
        arm(m,sh,el,hand,shirt,skin,side<0);
      }
      body(m,waist,chest,hipYaw,chestYaw,v);
      if(carrying){
        const bottom=[-2.0,.97,4.8+bob],top=[-1.41,2.05,10.48+bob-.20*wave];bag(m,bottom,top,v);
        m.tube(turn(chest,1.19,-.93,.16,chestYaw),turn(waist,1.01,1.18,.87,hipYaw),.25,.27,'d3bc8e');
      }
      head(m,[.45,0,13.75+bob*.5],-.07*wave,v);return;
    }
    const swinging=action==='swing',setting=action==='setup',pose=swingPose(club,swinging?t:0,outfit?.swing?.back??1),waggle=swinging||setting?0:Math.sin(t*tau);
    // Setup: from standing feet-together (the end of the walk) the trail foot steps out, the hips hinge and the club lowers.
    const set=setting?t*t*(3-2*t):1,lower=setting?clamp((t-.3)/.7,0,1):1,low=lower*lower*(3-2*lower);
    if(bagDown){
      // Putting: the bag stays on the shoulder, never set down on the green.
      const k=club==='putter'?0:setting?clamp(t/.45,0,1):1;
      bag(m,blend([-.97,-2,4.8],[-5.2,-2.6,.3],k),blend([-2.05,-1.41,10.48],[-6.7,-3.7,4.4],k),v);
    }
    const shift=pose.shift,heel=pose.heel,hipYaw=pose.hip,chestYaw=pose.yaw,lean=pose.lean*set;
    const waist=[shift,mix(0,-.55,set),mix(6.24,6.02,set)+.49*heel],chest=[shift*1.3-lean,mix(.27,1.51,set)-1.17*heel,mix(10.66,10.16,set)+1.18*heel+.09*waggle];
    const spread=(club==='putter'?1.55:club==='wedge'?1.77:club==='driver'?2.52:2.22)*mix(.46,1,set);
    for(const side of [-1,1]){
      const trail=side>0,sign=trail?-1:1,heelLift=trail?heel:0,stepUp=setting&&trail?.95*Math.sin(Math.PI*clamp(t/.6,0,1)):0;
      const hip=turn(waist,0,side*1.03,-.28,hipYaw),knee=[sign*spread*.74+shift*.75+(trail?heel*.85:Math.min(0,shift)*.6),mix(0,.30,set)+heelLift*.48,mix(3.53,3.62,set)+heelLift*.55+stepUp*.6];
      const slip=trail&&swinging&&outfit?.swing?.slide?smooth(clamp((t-.54)/.26,0,1)):0,foot=[sign*spread+(trail?heel*.43:0)+slip*1.7,mix(0,.04,set)-slip*2.3,(heelLift*.82+stepUp)*(1-.6*slip)];
      limbs(m,hip,knee,foot,pants,mix(0,1.57-sign*(trail?-.10:.37),set)-heelLift*.50);
    }
    body(m,waist,chest,hipYaw,chestYaw,v);
    const carryHands=[.3,1.1,7.2],carryTip=[1.4,2.8,.4];
    const hands=blend(carryHands,offset(pose.hands,0,0,.07*waggle),low),tip=blend(carryTip,offset(pose.tip,.17*waggle,0,Math.abs(waggle)*.21),low);
    for(const side of [-1,1]){
      const shoulder=turn(chest,0,side*1.72*Math.pow(girth,.4),side*pose.dip*set,chestYaw),bend=side>0?pose.te:pose.le,hand=offset(hands,-side*.26,-side*.16,side<0?.27:-.12);
      const elbow=offset(blend(shoulder,hand,.53),...bend);
      arm(m,shoulder,elbow,hand,shirt,skin,side<0);
    }
    const headYaw=t>.62&&swinging?mix(1.51,.02,smooth(clamp((t-.60)/.30,0,1))):1.59;
    head(m,[chest[0]+.12,chest[1]+mix(.18,.80,set),mix(13.75,12.94,set)+1.40*heel+.09*waggle],headYaw,v,.43*(1-heel)*set);
    clubDraw(m,hands,tip,club);
  }
  function wheel(m,f,s,r,phase,steer){
    const at=(dx,dy,z)=>turn([f,s,0],dx,dy,z,steer);
    const ring=(side,radius)=>points.map(([a,b])=>at(a*radius,side,r-b*radius));
    m.solid(ring(-.62,r),ring(.62,r),'374745');
    const face=Math.sign(s)*.66;
    m.solid(ring(face-.07,r*.54),ring(face+.07,r*.54),'abb9a4');
    for(const a of [-phase*tau,-phase*tau+Math.PI]){
      m.tube(at(0,face+Math.sign(s)*.10,r),at(Math.cos(a)*r*.43,face+Math.sign(s)*.10,r+Math.sin(a)*r*.43),.17,.19,'62756a');
    }
    m.dot(at(Math.cos(-phase*tau+.52)*r*.73,face+Math.sign(s)*.10,r+Math.sin(-phase*tau+.52)*r*.73),.22,'c6bea0');
  }
  function cart(m,v,moving,phase,steer,service){
    const trim=service?'17684c':['c47453','80946e','6f9a9d'][v%3],b=moving?Math.sin(phase*4*Math.PI)*.13:0;
    const at=(f,s,z)=>[f,s,z+b];m.shadow(9.6,3.1);
    for(const f of [-5.05,5.40])for(const s of [-3.65,3.65])wheel(m,f,s,1.83,phase,f>0?steer:0);
    m.box(at(0,0,1.95),14.9,7.3,.74,0,'53685e');m.box(at(.2,0,2.62),15.0,7.9,.8,0,'c1cfb5');
    m.box(at(-4.8,0,3.28),4.5,7.7,1.84,0,trim);m.box(at(5.25,0,3.26),4.60,7.7,1.86,0,trim);
    m.box(at(5.27,0,5.11),4.56,7.62,.28,0,'d4d9bd');
    m.box(at(7.29,0,2.64),.62,8.20,.65,0,'5e746b');
    for(const s of [-2.55,2.55]){
      m.box(at(7.56,s,4.07),.23,1.42,.59,0,'f6e4ae');m.box(at(-7.06,s,3.66),.19,1.03,.45,0,'d07856');
    }
    m.box(at(-2.32,0,4.62),3.06,6.74,.89,0,'e5d4a7');m.box(at(-3.89,0,5.17),.76,6.55,2.34,0,'deca9d');
    for(const s of [-3.35,3.35]){
      m.tube(at(-4.69,s,4.6),at(-4.44,s,13.28),.22,.22,'83978b');
      m.tube(at(4.92,s,5.25),at(3.39,s,13.28),.22,.22,'a1b2a6');
    }
    // Open cab, paired headlamps at the nose, golf bags on the rear rack.
    const ring=[];for(const [co,si] of points)ring.push(at(2.0+.43*co,-1.72+1.04*si,6.88+.84*co));
    m.tube(at(3.82,-1.72,4.05),at(2.0,-1.72,6.88),.24,.24,steel);
    for(let i=0;i<ring.length;i++)m.tube(ring[i],ring[(i+1)%ring.length],.21,.21,leather);
    m.box(at(-7.87,.56,2.90),2.30,5.02,.48,0,'697f73');if(service){
      m.box(at(-7.2,.35,3.2),3.8,6.7,3.8,0,'337f79');
      m.box(at(-7.2,.35,7),4.0,6.9,.55,0,'fff3c6');
      for(const side of [-2,0,2])m.box(at(-6.9,side,7.55),.8,.8,1.9,0,'e79d4b');
    }else bag(m,at(-7.58,.60,3.65),at(-8.22,.73,8.65),v);
    if(moving||service){
      const skin=outfit?.skin||skins[v%skins.length],shirt=outfit?outfit.shirt:shirts[v%shirts.length],pants=outfit?outfit.pants:trousers[v%trousers.length];
      const waist=at(-2.42,-1.48,5.73),chest=at(-2.05,-1.49,8.92);body(m,waist,chest,0,0,v);
      for(const side of [-1,1]){
        const hip=offset(waist,0,side*.63,0),knee=at(.04,-1.50+side*.65,5.45),foot=at(.71,-1.51+side*.65,3.6);
        m.tube(hip,knee,.69,.62,pants);m.tube(knee,foot,.59,.47,pants);shoeAt(m,foot,0);
        const hand=at(1.92,-1.73+side*.93,7.21),elbow=at(-.47,-1.54+side*1.37,7.56);
        arm(m,offset(chest,0,side*1.37,0),elbow,hand,shirt,skin,side<0);
      }
      head(m,at(-1.86,-1.49,10.63),0,v);
      if(service)m.box(at(-3.35,-1.48,9.1),1.2,1.25,2.6,0,'553b2c');
    }
    const canopy=(length,breadth,z)=>[[length-.7,breadth],[-length+.7,breadth],[-length,breadth-.7],[-length,-breadth+.7],[-length+.7,-breadth],[length-.7,-breadth],[length,-breadth+.7],[length,breadth-.7]].map(([f,s])=>at(f-.48,s,z));
    m.solid(canopy(6.65,4.58,13.04),canopy(6.78,4.64,13.61),'819383');
    m.solid(canopy(6.81,4.67,13.60),canopy(6.50,4.40,14.25),service?'368366':'efdfa8');
    if(service)for(const f of [-4,0,4])m.box(at(f,0,14.26),1.35,8.45,.18,0,'fff2c5');
  }
  function allocate(key){
    let slot;
    if(allocated<capacity)slot=allocated++;
    else{const oldest=cache.keys().next().value;slot=cache.get(oldest);cache.delete(oldest)}
    cache.set(key,slot);return slot;
  }
  function draw(ctx,kind,x,y,scale,variant,pose){
    const v=((Math.trunc(variant||0)%12)+12)%12;
    const anim=pose&&typeof pose==='object'?pose:{action:kind==='cart'?'park':'address',heading:.25+(v%3)*.65,phase:0};
    const mode=anim.action,club=anim.club||'iron';
    const direction=window.FairMotion.bearingIndex(anim.heading||0);
    const steps=mode==='swing'?50:mode==='walk'?16:mode==='ride'?10:mode==='park'?1:mode==='setup'?10:mode==='cheer'?16:8;
    const p=anim.phase||0,frame=mode==='swing'||mode==='setup'||mode==='cheer'?Math.round(clamp(p,0,1)*steps):Math.floor(((p%1+1)%1)*steps);
    const steer=mode==='ride'?Math.round(clamp(anim.steer||0,-.52,.52)*4):0;
    // Walk stride amplitude in quarters (shortened first and last steps), and whether the bag is set down.
    const amp=mode==='walk'?Math.round(clamp(anim.amp??1,0,1)*4)/4:1,bagDown=!!anim.bag&&(mode==='swing'||mode==='address'||mode==='setup'||mode==='rest');
    // Per-golfer look: left-handed (mirrored), body type, outfit style and a wider color pick.
    const star=anim.star?window.FairStars[anim.star]:null,person=kind==='golfer'||kind==='caddie',lefty=person&&!!anim.lefty,build=person?((anim.build|0)%BUILDS.length+BUILDS.length)%BUILDS.length:0;
    const style=kind==='golfer'?((anim.style|0)%STYLES.length+STYLES.length)%STYLES.length:0,tone=kind==='golfer'&&anim.tone!=null?Math.abs(anim.tone|0)%997:v,carry=anim.carry!==false;
    const key=[kind,star?anim.star:'',tone,mode,direction,frame,steer,(mode==='swing'||mode==='address'||mode==='rest'||mode==='setup')?club:'',amp,bagDown?1:0,lefty?1:0,build,style,carry?1:0].join('/');
    let slot=cache.get(key),fresh=slot===undefined;
    if(fresh)slot=allocate(key);else{cache.delete(key);cache.set(key,slot)}
    const sheetIndex=Math.floor(slot/(sheetSide*sheetSide)),sx=(slot%sheetSide)*width,sy=(Math.floor(slot/sheetSide)%sheetSide)*height;
    if(!sheets[sheetIndex]){
      const sheet=document.createElement('canvas');sheet.width=width*sheetSide;sheet.height=height*sheetSide;
      sheets[sheetIndex]={sheet,ctx:sheet.getContext('2d')};
    }
    const atlas=sheets[sheetIndex];
    if(fresh){
      if(!image){image=atlas.ctx.createImageData(width,height);pixels=new Uint32Array(image.data.buffer)}
      depth.fill(-Infinity);pixels.fill(0);const model=new Model(direction*tau/window.FairMotion.bearings,lefty?-1:1,star?star.tall:BUILDS[build][0]);
      look=STYLES[style];girth=star?star.girth:BUILDS[build][1];skinIndex=tone;carrying=carry;
      if(kind==='cart'||kind==='beverageCart'){outfit=star;cart(model,v,mode==='ride',frame/steps,steer/4,kind==='beverageCart');outfit=null}else{outfit=star?star:kind==='caddie'?CADDIE:kind==='vip'?SUIT:kind==='dealer'?DEALER:null;golfer(model,tone,mode,frame/steps,club,amp,bagDown);outfit=null}
      look=STYLES[0];girth=1;carrying=true;
      atlas.ctx.putImageData(image,sx,sy);
    }
    const k=scale/detail,old=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(atlas.sheet,sx,sy,width,height,x-anchorX*k,y-anchorY*k,width*k,height*k);
    ctx.imageSmoothingEnabled=old;
  }
  // Other figures and machines built from the same model kit (construction.js). Each frame is
  // rendered once into its own small canvas. size is [width, height, anchorX, anchorY] in half pixels.
  const extras=new Map();
  function sprite(key,size,heading,paint,wear=null){
    const direction=window.FairMotion.bearingIndex(heading||0);key+='/'+direction;
    let out=extras.get(key);
    if(out){extras.delete(key);extras.set(key,out);return out}
    const keep=[width,height,anchorX,anchorY,depth,pixels,outfit,look,girth,skinIndex,carrying];
    [width,height,anchorX,anchorY]=size;depth=new Float32Array(width*height).fill(-Infinity);
    out=document.createElement('canvas');out.width=width;out.height=height;out.ax=anchorX;out.ay=anchorY;
    const oc=out.getContext('2d'),data=oc.createImageData(width,height);pixels=new Uint32Array(data.data.buffer);
    try{outfit=wear;look=STYLES[0];girth=1;carrying=false;paint(new Model(direction*tau/window.FairMotion.bearings),kit)}
    finally{[width,height,anchorX,anchorY,depth,pixels,outfit,look,girth,skinIndex,carrying]=keep}
    oc.putImageData(data,0,0);extras.set(key,out);
    if(extras.size>520)extras.delete(extras.keys().next().value);
    return out;
  }
  const kit={tau,clamp,mix,blend,offset,turn,points,skins,wheel,limbs,arm,body,head,golfer,setSkin:v=>{skinIndex=v}};
  function stamp(ctx,img,x,y,scale=1){
    const k=scale/detail,old=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,x-img.ax*k,y-img.ay*k,img.width*k,img.height*k);ctx.imageSmoothingEnabled=old;
  }
  window.FairGolfArt=Object.freeze({draw,sprite,stamp});
})();
