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
    const skin=skins[v%skins.length],cap=outfit?outfit.cap:caps[v%caps.length];
    m.solid(layer(0,-1.35,.85,.83),layer(0,-.35,1.1,1.05),skin);
    m.solid(layer(0,-.4,1.25,1.3),layer(-.12,1.55,1.55,1.38),skin);
    m.dot(at(1.24,0,.37),.5,skin);m.dot(at(-.23,1.24,.24),.38,skin);m.dot(at(-.23,-1.24,.24),.38,skin);
    m.dot(at(1.12,.79,.69),.24,'635344');m.dot(at(1.12,-.79,.69),.24,'635344');
    m.box(at(-1.04,0,.22),.95,2.22,1.25,yaw,'715846');
    const hat=outfit?outfit.hat||(outfit.hard?'hard':'cap'):look.hat,hair=hairs[(v*3+1)%hairs.length];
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
    }else m.solid(layer(-.12,1.05,1.46,1.38),layer(-.26,2.0,1.06,1.06),hair);
  }
  function shoeAt(m,at,yaw){
    const toe=turn(at,.45,0,.09,yaw);
    m.jacket(toe,[1.27,.70],yaw,offset(toe,0,0,.42),[1.27,.71],yaw,sole);
    m.jacket(offset(toe,0,0,.40),[1.21,.70],yaw,turn(toe,-.28,0,.99,yaw),[.73,.52],yaw,shoe);
  }
  // Keys specify the grip, shaft direction, chest turn, weight shift and trail heel.
  // The impact key has the shaft vector exactly on the ball for each club.
  const fullSwing=[
    [0,    .35,3.10,6.80,   0,.56,-.83,    1.54,0,0],
    [.13,-1.06,3.30,7.18,  -.79,.39,-.48,  1.78,-.18,0],
    [.27,-2.90,2.20,10.65, -.78,.04,.64,   2.20,-.44,0],
    [.40,-3.30,.82,14.38,   .74,-.20,.65,  2.60,-.57,0],
    [.46,-2.83,2.02,11.82, -.39,.12,.91,   2.12,-.16,.03],
    [.505,-1.76,3.14,9.18, -.94,.29,.14,   1.68,.18,.13],
    [.56, .35,3.10,6.80,    0,.56,-.83,    1.17,.46,.28],
    [.64,2.31,3.36,8.10,    .90,.40,-.15,   .84,.65,.43],
    [.74,3.40,2.48,11.73,   .70,.01,.72,    .55,.85,.73],
    [.87,2.42,.10,14.76,   -.55,-.42,.72,   .27,.95,1],
    [1,  1.98,-.70,14.26,  -.85,-.40,.32,   .17,.95,1]
  ];
  function swingPose(club,t){
    const [lead,reach]=window.FairMotion.contact(club),grip=[lead+.20,3.05,6.75];
    const base=[-.20,reach-grip[1],.35-grip[2]],length=Math.hypot(...base),unit=base.map(v=>v/length);
    if(club==='putter'){
      let s;if(t<=.40)s=-Math.sin(t/.40*Math.PI/2);else if(t<=.56)s=-Math.cos((t-.40)/.16*Math.PI/2);else s=.95*Math.sin(clamp((t-.56)/.28,0,1)*Math.PI/2);
      const hands=offset(grip,.72*s,0,.08*Math.abs(s));
      return {hands,tip:[lead+s*2.7,reach,.35+.26*s*s],yaw:1.58-.08*s,shift:.08*s,heel:0};
    }
    let i=1;while(i<fullSwing.length-1&&fullSwing[i][0]<t)i++;
    const a=fullSwing[i-1],b=fullSwing[i],frac=clamp((t-a[0])/(b[0]-a[0]),0,1);
    const resolve=k=>{
      const address=k[0]===0||k[0]===.56;
      return {g:address?grip:[k[1],k[2],k[3]],v:address?unit:k.slice(4,7)};
    };
    const ka=resolve(a),kb=resolve(b),amount=club==='wedge'?.64:club==='iron'?.90:1;
    const hands=blend(grip,blend(ka.g,kb.g,frac),amount),v=blend(ka.v,kb.v,frac);
    // A pitch has a shorter arm arc and keeps its shaft on the same contact line.
    const vector=blend(unit,v,amount),l=Math.hypot(...vector)||1;
    return {hands,tip:hands.map((p,i)=>p+vector[i]*length/l),yaw:mix(1.54,mix(a[7],b[7],frac),amount),shift:mix(a[8],b[8],frac)*amount,heel:mix(a[9],b[9],frac)*amount};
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
    const w=Math.sqrt(girth),shorts=!outfit&&look.shorts;
    if(shorts){
      const hem=blend(hip,knee,.82);m.tube(hip,hem,1.08*w,.86*w,pants);
      m.tube(hem,knee,.7,.66,skins[skinIndex%skins.length]);m.tube(knee,offset(ankle,0,0,1.07),.66,.5,skins[skinIndex%skins.length]);
    }else{m.tube(hip,knee,1.02*w,.72*w,pants);m.tube(knee,offset(ankle,0,0,1.07),.72*w,.55*w,pants)}
    m.tube(offset(ankle,0,0,1.30),offset(ankle,0,0,.72),.52,.51,'d9dfc6');shoeAt(m,ankle,yaw);
  }
  function arm(m,shoulder,elbow,hand,shirt,skin,gloved){
    m.tube(shoulder,elbow,.80,.52,skin);m.tube(elbow,hand,.52,.37,skin);
    m.tube(shoulder,blend(shoulder,elbow,.57),1.00,.81,shirt);m.dot(hand,.54,gloved?glove:skin);
  }
  function body(m,waist,chest,hipYaw,chestYaw,v){
    const shirt=outfit?outfit.shirt:shirts[v%shirts.length],pants=outfit?outfit.pants:trousers[v%trousers.length];
    const torso=outfit?outfit.vest||shirt:look.vest?vests[v%vests.length]:shirt,G=girth,W=Math.pow(girth,.8),C=Math.pow(girth,.65);
    m.jacket(offset(waist,0,0,-.65),[1.15*G,1.65*W],hipYaw,offset(waist,0,0,.55),[1.28*G,1.66*W],hipYaw,pants);
    m.jacket(offset(waist,0,0,.26),[1.33*G,1.68*W],hipYaw,offset(waist,0,0,.72),[1.33*G,1.72*W],hipYaw,'495b54');
    m.jacket(offset(waist,0,0,.67),[1.33*G*1.03,1.69*W],hipYaw,chest,[1.39*C,2.10*C],chestYaw,torso);
    m.jacket(chest,[1.38*C,2.08*C],chestYaw,offset(chest,0,0,.79),[.83,1.23],chestYaw,torso);
    const collar=turn(chest,.30,0,.79,chestYaw);m.box(collar,1.46,1.59,.45,chestYaw,'e8e4c9');
    m.tube(turn(collar,.59,0,-.81,chestYaw),turn(collar,.71,0,-.05,chestYaw),.21,.22,'e1dac0');
  }
  function bag(m,bottom,top,v){
    const color=['a87851','698b80','75859b'][v%3];
    m.tube(bottom,top,1.04,1.24,color);m.tube(blend(bottom,top,.72),blend(bottom,top,.82),1.21,1.22,'cdb88e');
    for(const [f,s,z] of [[-.45,.25,2.3],[.17,-.28,1.47],[.55,.16,1.95]]){
      const end=offset(top,f*1.5,s,z);m.tube(offset(top,f,s,-.1),end,.18,.17,metal);m.tube(end,offset(end,-.54,.08,.16),.30,.28,steel);
    }
  }
  function golfer(m,v,action,t,club,amp,bagDown){
    const shirt=outfit?outfit.shirt:shirts[v%shirts.length],skin=skins[v%skins.length],pants=outfit?outfit.pants:trousers[v%trousers.length];m.shadow(4.15,1.48);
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
      const A=amp??1,a=t*tau,wave=Math.sin(a)*A,bob=-.24*Math.cos(2*a)*A,hipYaw=.18*wave,chestYaw=-.22*wave;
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
    const swinging=action==='swing',setting=action==='setup',pose=swingPose(club,swinging?t:0),waggle=swinging||setting?0:Math.sin(t*tau);
    // Setup: from standing feet-together (the end of the walk) the trail foot steps out, the hips hinge and the club lowers.
    const set=setting?t*t*(3-2*t):1,lower=setting?clamp((t-.3)/.7,0,1):1,low=lower*lower*(3-2*lower);
    if(bagDown){
      // Putting: the bag stays on the shoulder, never set down on the green.
      const k=club==='putter'?0:setting?clamp(t/.45,0,1):1;
      bag(m,blend([-.97,-2,4.8],[-5.2,-2.6,.3],k),blend([-2.05,-1.41,10.48],[-6.7,-3.7,4.4],k),v);
    }
    const shift=pose.shift,heel=pose.heel,hipYaw=mix(1.57,pose.yaw,.60),chestYaw=pose.yaw;
    const waist=[shift,mix(0,-.55,set),mix(6.24,6.02,set)+.49*heel],chest=[shift*1.3,mix(.27,1.51,set)-1.17*heel,mix(10.66,10.16,set)+1.18*heel+.09*waggle];
    const spread=(club==='putter'?1.55:club==='wedge'?1.77:2.16)*mix(.46,1,set);
    for(const side of [-1,1]){
      const trail=side>0,sign=trail?-1:1,heelLift=trail?heel:0,stepUp=setting&&trail?.95*Math.sin(Math.PI*clamp(t/.6,0,1)):0;
      const hip=turn(waist,0,side*1.03,-.28,hipYaw),knee=[sign*spread*.74+shift*.75,mix(0,.30,set)+heelLift*.48,mix(3.53,3.62,set)+heelLift*.55+stepUp*.6];
      const foot=[sign*spread+(trail?heel*.43:0),mix(0,.04,set),heelLift*.82+stepUp];
      limbs(m,hip,knee,foot,pants,mix(0,1.57-sign*(trail?-.10:.37),set)-heelLift*.50);
    }
    body(m,waist,chest,hipYaw,chestYaw,v);
    const carryHands=[.3,1.1,7.2],carryTip=[1.4,2.8,.4];
    const hands=blend(carryHands,offset(pose.hands,0,0,.07*waggle),low),tip=blend(carryTip,offset(pose.tip,.17*waggle,0,Math.abs(waggle)*.21),low);
    for(const side of [-1,1]){
      const shoulder=turn(chest,0,side*1.72*Math.pow(girth,.4),0,chestYaw),hand=offset(hands,-side*.26,-side*.16,side<0?.27:-.12);
      const elbow=offset(blend(shoulder,hand,.53),side>0?-.76:.15,.40,side>0?-.45:-.19);
      arm(m,shoulder,elbow,hand,shirt,skin,side<0);
    }
    const headYaw=t>.62&&swinging?mix(1.51,.02,clamp((t-.62)/.30,0,1)):1.59;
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
      const skin=skins[v%skins.length],shirt=outfit?outfit.shirt:shirts[v%shirts.length],pants=outfit?outfit.pants:trousers[v%trousers.length];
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
    const steps=mode==='swing'?50:mode==='walk'?16:mode==='ride'?10:mode==='park'?1:mode==='setup'?10:8;
    const p=anim.phase||0,frame=mode==='swing'||mode==='setup'?Math.round(clamp(p,0,1)*steps):Math.floor(((p%1+1)%1)*steps);
    const steer=mode==='ride'?Math.round(clamp(anim.steer||0,-.52,.52)*4):0;
    // Walk stride amplitude in quarters (shortened first and last steps), and whether the bag is set down.
    const amp=mode==='walk'?Math.round(clamp(anim.amp??1,0,1)*4)/4:1,bagDown=!!anim.bag&&(mode==='swing'||mode==='address'||mode==='setup'||mode==='rest');
    // Per-golfer look: left-handed (mirrored), body type, outfit style and a wider color pick.
    const person=kind==='golfer'||kind==='caddie',lefty=person&&!!anim.lefty,build=person?((anim.build|0)%BUILDS.length+BUILDS.length)%BUILDS.length:0;
    const style=kind==='golfer'?((anim.style|0)%STYLES.length+STYLES.length)%STYLES.length:0,tone=kind==='golfer'&&anim.tone!=null?Math.abs(anim.tone|0)%997:v,carry=anim.carry!==false;
    const key=[kind,tone,mode,direction,frame,steer,(mode==='swing'||mode==='address'||mode==='rest'||mode==='setup')?club:'',amp,bagDown?1:0,lefty?1:0,build,style,carry?1:0].join('/');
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
      depth.fill(-Infinity);pixels.fill(0);const model=new Model(direction*tau/window.FairMotion.bearings,lefty?-1:1,BUILDS[build][0]);
      look=STYLES[style];girth=BUILDS[build][1];skinIndex=tone;carrying=carry;
      if(kind==='cart'||kind==='beverageCart')cart(model,v,mode==='ride',frame/steps,steer/4,kind==='beverageCart');else{outfit=kind==='caddie'?CADDIE:kind==='vip'?SUIT:kind==='dealer'?DEALER:null;golfer(model,tone,mode,frame/steps,club,amp,bagDown);outfit=null}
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
