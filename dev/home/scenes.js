/* The homepage clips. Times are milliseconds; positions are course tiles. Every clip ends where it starts. */
(() => {
  'use strict';
  const HERO=12000;
  // Panels in the game's current look: cream paper, navy ink, a hard offset shadow and Fairway lettering.
  function panel(c,x,y,w,h){c.fillStyle='#1f342655';c.fillRect(x+3,y+3,w,h);c.fillStyle='#1f3659';c.fillRect(x,y,w,h);c.fillStyle='#f7f0db';c.fillRect(x+2,y+2,w-4,h-4)}
  function label(c,x,y,text,color='#1f3659'){c.font='14px Fairway';c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(text,x,y)}
  // Smooth line through points, walked by distance.
  function trail(pts){
    const out=[];for(let i=0;i<pts.length-1;i++){const [a,b,c,d]=[pts[Math.max(0,i-1)],pts[i],pts[i+1],pts[Math.min(pts.length-1,i+2)]];
      for(let k=0;k<12;k++){const t=k/12,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);out.push([f(0),f(1)])}}
    out.push(pts[pts.length-1]);const at=[0];for(let i=1;i<out.length;i++)at.push(at[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]));
    const find=d=>{d=Math.max(0,Math.min(at.at(-1)-1e-6,d));let i=1;while(at[i]<d)i++;const t=(d-at[i-1])/(at[i]-at[i-1]);return {x:out[i-1][0]+(out[i][0]-out[i-1][0])*t,y:out[i-1][1]+(out[i][1]-out[i-1][1])*t}};
    return {length:at.at(-1),at:d=>{const p=find(d),a=find(d-.25),b=find(d+.35);return {...p,heading:Math.atan2(b.y-a.y,b.x-a.x)}}};
  }
  const ROAD=trail([[22.4,19.8],[20.7,17.6],[20.3,16.4],[21.3,13.1],[20.9,9.3],[20,7.2],[19.2,5.9],[16.5,5.8],[13.7,7],[11.8,7.9],[10.4,8.0],[9.85,10.3],[9.5,13.7],[8.9,16.2],[8.2,19.1],[7.5,20.7],[8.6,20.2],[10,19.3],[14.6,19.5],[18.6,18.5]]);
  window.VignetteScenes=[
    {
      id:'hero',length:HERO,world:31000,turn:0,size:{w:786,h:440},bubbleDrop:6,
      camera:{on:{x:9.2,y:11.4},x:.5,y:.37,pixels:2},
      cast:(golfer,{person,thing,repeater,putter,smooth,clamp})=>{
        const pond={x:2.0,y:8.4};
        const cast=[
          repeater({ball:{x:8.55,y:11.15},lands:pond,club:'iron',swing:900,shot:2.5,gone:3010,recover:3500,recoverFor:300,face:.55,turn:3850,turnFor:260,drop:8700,back:8900,look:{build:3,style:1,tone:4}},HERO),
          thing(t=>({...pond,action:'prop',heading:0,prop:'splash',k:(t-3010)/900})),
          // Watching from behind, not impressed.
          person({x:8.75,y:12.75,look:{build:1,style:2,tone:30},bag:true,hands:[[0,0,'easy'],[8900,300,'easy']],faces:[[0,0,-1.75],[2300,300,-2.5],[3700,350,-1.75]]}),
          putter({ball:{x:5.9,y:18.1},pin:{x:5.1,y:18.8},hit:5200,back:11000,L:HERO,look:{build:4,style:0,tone:12}}),
          person({x:4.5,y:17.6,look:{build:2,style:3,tone:23},bag:false,hands:[[0,0,'easy']],faces:[[0,0,.7]]}),
          putter({ball:{x:12.3,y:5.0},pin:{x:12.9,y:5.4},hit:2400,back:9000,L:HERO,look:{build:0,style:7,tone:41}})
        ];
        // Three geese doing laps of the first fairway.
        for(let i=0;i<3;i++)cast.push(thing(t=>{const a=-(t/HERO*2+i*.23)*Math.PI,at=q=>({x:6.75+Math.cos(q)*1.15,y:13.5+Math.sin(q)*1.15}),p=at(a),n=at(a-.05);
          return {...p,action:'prop',heading:0,prop:'goose',left:(n.x-p.x)-(n.y-p.y)<0,phase:t/HERO*24*Math.PI*2/5+i*1.3}}));
        // Two carts on the same road, half a lap apart, so the last frame matches the first.
        for(const k of [0,1])cast.push(thing(t=>{const d=(t/HERO+k)/2*ROAD.length;return {...ROAD.at(d),action:'ride',phase:d,variant:k,as:'cart'}}));
        return cast;
      },
      drone:t=>{const k=(t-4300)/6200;return k>0&&k<1?{x:11-13*k,y:5.5+7*k,height:38+Math.sin(k*9)*2,loaded:true}:{x:-40,y:-40,height:0,loaded:false}},
      lines:[{by:0,at:4350,until:8500,text:"We're not counting that one."}]
    },
    {
      // Play it: a pitch to the flag with the game's current swing meter.
      id:'play',length:6000,world:31000,turn:0,size:{w:375,h:264},
      camera:{on:{x:21.7,y:5.1},x:.60,y:.44,pixels:4},
      cast:(golfer,{repeater})=>[repeater({ball:{x:22.45,y:8.75},lands:{x:21.8,y:5.2},club:'wedge',swing:1000,shot:2,gone:1e9,recover:3300,recoverFor:300,face:.2,turn:3550,turnFor:250,drop:4700,back:4500,look:{build:0,style:0,tone:7}},6000)],
      lines:[],
      hud(c,t,o){
        const hit=1000+.41*2*1000/1.18,w=168,h=66,x=o.w-w-12,y=o.h-h-22,k=Math.max(0,Math.min(1,(t-700)/(hit-700)));
        panel(c,x,y,w,h);const on=t>=700&&t<4500;
        label(c,x+12,y+21,t<700||t>=4500?'Tap to swing':t<hit?'Tap to strike':t<2800?'Pure.':'8 ft from the pin');
        const bx=x+12,by=y+33,bw=w-24,z=.075*bw,m=.35*bw,mid=bx+bw/2;
        c.fillStyle='#c7684f';c.fillRect(bx,by,bw,15);c.fillStyle='#e5cd97';c.fillRect(Math.round(mid-m),by,Math.round(2*m),15);c.fillStyle='#7fa65f';c.fillRect(Math.round(mid-z*1.6),by,Math.round(z*3.2),15);
        c.strokeStyle='#86916f';c.strokeRect(bx-.5,by-.5,bw+1,16);
        const dot=Math.round(bx+(on?k*.505:0)*bw);c.fillStyle='#fff3c0';c.fillRect(dot+2,by-3,1,21);c.fillStyle='#263e30';c.fillRect(dot-1,by-3,3,21);
      }
    },
    {
      // Design it: the real tools on real land. Route a hole, cut a bunker, lay a cart path.
      id:'design',length:7600,world:31000,turn:0,size:{w:375,h:264},
      camera:{on:{x:26.9,y:22.6},x:.5,y:.5,pixels:3},cast:()=>[],lines:[],
      editor:{tab:'terrain',tool:'fairway',armed:false,brush:1,pan:false,hole:false,draft:null,redo:-1,bend:null,pin:null},
      build(G,A){G.s.cash=1e6;this.done=0;for(let x=27;x<33;x++)for(let y=21;y<26;y++)G.s.props[x+','+y]=null;for(let x=22;x<27;x++)for(let y=20;y<26;y++)if(!(x===26&&y===20))G.s.props[x+','+y]=null;for(const k of ['30,20','31,20','27,20','27,21'])G.s.props[k]=null},
      step(t,n,G,A,view){
        const e=this.editor,tee={x:25.3,y:24.4},pin={x:29.2,y:21.4},s=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
        const once=(i,at,f)=>{if(t>=at&&this.done===i){this.done++;f()}};
        const paint=(kind,x,y)=>{const g=G.beginEdit(),r=G.place(kind,x+.5,y+.5,g);if(r?.error)console.log(kind,x,y,r.error);G.endEdit(g)};
        view.hover=null;
        if(t<500){this.now=['hole','Route a hole','Pick a tee, then a flag']}
        else if(t<1900){e.hole=true;const k=s((t-800)/900);e.draft=tee;view.hover={x:tee.x+(pin.x-tee.x)*k,y:tee.y+(pin.y-tee.y)*k}}
        once(0,1900,()=>{e.hole=false;e.draft=null;const r=G.makeHole(tee,pin);if(!r.ok)console.log('hole',JSON.stringify(r))});
        const SAND=[[27,20],[27,21],[26,21]],ROAD=[[24,21],[24,22],[23,22],[23,23],[23,24]];
        if(t>=2700&&t<3840){this.now=['bunker','Bunker','Guard the green'];e.armed=true;e.tool='bunker';const i=Math.min(SAND.length-1,Math.max(0,Math.floor((t-2700)/380)));view.hover={x:SAND[i][0]+.5,y:SAND[i][1]+.5}}
        SAND.forEach((p,i)=>once(1+i,2700+(i+1)*380,()=>paint('bunker',...p)));
        if(t>=4200&&t<6000){this.now=['path','Cart path','Connect it all'];e.tool='path';const i=Math.min(ROAD.length-1,Math.max(0,Math.floor((t-4200)/360)));view.hover={x:ROAD[i][0]+.5,y:ROAD[i][1]+.5}}
        ROAD.forEach((p,i)=>once(4+i,4200+(i+1)*360,()=>paint('path',...p)));
        if(t>=6100){e.armed=false;this.now=['fairway','Hole 4 is open','Now go play it']}
      },
      hud(c,t,o){
        const [icon,a,b]=this.now,x=12,y=o.h-22-50;panel(c,x,y,206,50);
        const im=this.tiles?.[icon]||(()=>{const k=document.createElement('canvas');k.width=48;k.height=38;window.FairArt.icon(k.getContext('2d'),icon,48,38);return (this.tiles||={})[icon]=k})();c.drawImage(im,x+6,y+6);label(c,x+62,y+21,a);label(c,x+62,y+39,b,'#5a6a55');
      }
    },
    {
      // Run it: the game's clubhouse with the roof off.
      id:'run',length:9000,turn:0,size:{w:375,h:264},cast:()=>[],lines:[],
      build(){
        window.VignetteBoot.seed(97);const el=this.el=document.createElement('canvas');el.style.cssText='position:absolute;left:-2000px;width:411px';document.body.append(el);
        // The clubhouse animates itself, so hold its frame callback and call it at our own times.
        let next=null;const raf=window.requestAnimationFrame,now=performance.now;
        const hold=f=>{window.requestAnimationFrame=g=>{next=g;return 1};performance.now=()=>0;f();window.requestAnimationFrame=raf;performance.now=now};
        this.tick=u=>hold(()=>next(u));
        hold(()=>window.FairClubScene.mount(el,{plant:'oak',atm:true,shop:true,grill:true,scale:3}));
        this.last=0;this.base=6000;for(let u=0;u<=6000;u+=1000/60)this.tick(u);
      },
      paint(c,t,o){
        for(;this.last<=t;this.last+=1000/60)this.tick(this.base+this.last);
        c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.drawImage(this.el,(this.el.width-o.w)/2+(this.dx||0),(this.dy||60),o.w,o.h,0,0,o.w,o.h);
      },
      hud(c,t,o){
        const SALES=[[700,14,'Burger'],[1900,38,'Pro shop'],[3000,52,'Green fee'],[4300,9,'Cold drink'],[5400,52,'Green fee'],[6600,14,'Burger'],[7700,26,'Lesson']];
        let cash=4218;for(const [at,n] of SALES)if(t>=at)cash+=Math.round(n*Math.min(1,(t-at)/350));
        const x=12,y=o.h-22-40;panel(c,x,y,142,40);c.fillStyle='#e2a93a';c.beginPath();c.arc(x+20,y+20,8,0,7);c.fill();c.fillStyle='#f5cf6a';c.beginPath();c.arc(x+19,y+19,6,0,7);c.fill();c.fillStyle='#b97f1e';c.fillRect(x+19,y+15,2,9);
        c.font='21px Fairway';c.fillStyle='#1f3659';c.fillText('$'+cash.toLocaleString('en-US'),x+38,y+27);
        const s=SALES.filter(q=>t>=q[0]&&t<q[0]+1050).at(-1);if(s){const k=(t-s[0])/1050,up=Math.round(Math.min(1,k*5)*8);c.globalAlpha=k>.8?(1-k)*5:1;const text='+$'+s[1]+'  '+s[2];c.font='14px Fairway';const w=Math.ceil(c.measureText(text).width)+20;panel(c,x,y-30-up+6,w,26);label(c,x+10,y-30-up+23,text,'#3e7a3a');c.globalAlpha=1}
      }
    }
  ];
})();
