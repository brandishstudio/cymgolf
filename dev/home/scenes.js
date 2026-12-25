/* The homepage clips. Times are milliseconds; positions are course tiles. Every clip ends where it starts. */
(() => {
  'use strict';
  const HERO=12000;
  // Lunch: where it lands, when the drone lets go, how long it falls (ms) and from how high (pixels).
  const DROP={x:13.35,y:23.3},REL=2300,FALL=420,TOP=27,POND={x:15.0,y:13.4},LETGO=2900;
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
    },
    {
      // Lunch by drone: the vignette's delivery, then a goose makes off with it.
      id:'drone',length:9400,world:52000,turn:0,size:{w:375,h:264},bubbleDrop:6,
      camera:{on:{x:12.9,y:23.0},x:.5,y:.72,pixels:4},
      cast:(golfer,{person,thing,clamp})=>{
        const go=(t,a,b)=>clamp((t-a)/(b-a),0,1),grab=6750;
        return [
          person({x:11.95,y:22.75,look:{build:0,style:2,tone:27},hands:[[0,0,'lookUp'],[2950,240,'glance'],[8700,500,'lookUp']],faces:[[0,0,-.75],[2950,300,.3],[7300,900,-.35],[8700,500,-.75]]}),
          thing(t=>{const k=(t-REL)/FALL,after=t-REL-FALL,hop=clamp(after/230,0,1);
            return {...DROP,action:'prop',heading:0,prop:t<REL||t>=grab?'none':'parcel',height:k<1?TOP*(1-k*k):7*hop*(1-hop),tilt:k<1?0:.22*hop,buried:after>=230,puff:after/420}}),
          thing(t=>{const inn=go(t,5300,grab),out=go(t,grab+150,9000),x=t<grab+150?DROP.x+.52+3.1*(1-inn):DROP.x+.52+3.4*out,y=t<grab+150?DROP.y-.4-2.3*(1-inn):DROP.y-.4-2.6*out;
            return {x,y,action:'prop',heading:0,prop:t<5300||t>=9000?'none':'goose',left:t<grab+150,carry:t>=grab,phase:(inn+out*1.2)*9}})
        ];
      },
      drone:t=>{const s=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},come=1-Math.pow(1-Math.max(0,Math.min(1,t/1400)),2.2),down=s((t-700)/1300),away=Math.max(0,(t-REL-260)/1500)**2;
        return {x:DROP.x+3.4*(1-come)+5*away,y:DROP.y-3.4*(1-come)-5*away,height:46-(46-TOP-7.5)*down+34*away,loaded:t<REL}},
      lines:[{by:0,at:3500,until:6500,text:'Still faster than the clubhouse.'}]
    },
    {
      // The geese have unionized: a picket line around the flag.
      id:'geese',build(G){for(let x=0;x<5;x++)for(let y=19;y<22;y++)G.s.props[x+','+y]=null},length:9000,world:31000,turn:0,size:{w:375,h:264},bubbleDrop:6,
      camera:{on:{x:5.1,y:18.8},x:.66,y:.68,pixels:4},plainFlag:true,
      cast:(golfer,{person,thing})=>{
        const pin={x:5.1,y:18.8},list=[
          person({x:2.95,y:20.05,look:{build:3,style:3,tone:10},club:'putter',hands:[[0,0,'easy'],[6900,300,'glance'],[8300,400,'easy']],faces:[[0,0,-.35]]})
        ];
        ['HONK',null,'BREAD',null].forEach((sign,i)=>list.push(thing(t=>{const at=q=>{const X=(Math.cos(q)*20-3)/11,Y=(8+Math.sin(q)*7)/5.5;return {x:pin.x+(Y+X)/2,y:pin.y+(Y-X)/2}},a=t/9000*Math.PI*2+i*Math.PI/2+.4,p=at(a),n=at(a+.05);
          return {...p,action:'prop',heading:0,prop:'goose',sign,left:(n.x-p.x)-(n.y-p.y)<0,phase:t/9000*18*Math.PI*2/5+i*1.3}})));
        const mess=[];for(let i=0;i<13;i++){const a=i*2.4,r=7+(i*5)%9;mess.push([Math.cos(a)*r*1.5,31+Math.sin(a)*r*.62,i%3?2:1,1,i%2?'#5d5134':'#6f6140'])}
        list.push(thing(()=>({x:pin.x-2.82,y:pin.y-2.82,action:'prop',heading:0,prop:'ground',marks:mess})));
        return list;
      },
      lines:[{by:0,at:2300,until:6500,text:'What do they even want?'}]
    },
    {
      // Someone took a victory lap: donuts around the flag, tire tracks and a friend's verdict.
      id:'lap',length:9000,world:31000,turn:0,size:{w:375,h:264},bubbleDrop:6,
      camera:{on:{x:5.1,y:18.8},x:.60,y:.70,pixels:4},
      cast:(golfer,{person,thing,clamp})=>{
        const pin={x:5.1,y:18.8},R=1.32,pts=[[11.6,14.6],[9.2,15.8],[7.4,16.9]];
        for(let k=0;k<=30;k++){const a=-1.02-k/12*Math.PI*2*.8;pts.push([pin.x+Math.cos(a)*R,pin.y+Math.sin(a)*R])}
        const last=pts.at(-1);pts.push([last[0]+1.3,last[1]+.9],[8.6,20.6],[11.2,19.6],[14,18.2]);
        const road=trail(pts),T0=300,T1=5600,far=t=>{const k=clamp((t-T0)/(T1-T0),0,1);return k*road.length};
        const tracks=[];for(let d=0;d<road.length;d+=.045){const p=road.at(d);for(const s of [-.2,.2]){const x=p.x-Math.sin(p.heading)*s-pin.x,y=p.y+Math.cos(p.heading)*s-pin.y;tracks.push([d,(x-y)*11,(x+y)*5.5])}}
        const back=2.35;
        return [
          person({x:3.35,y:19.55,look:{build:1,style:5,tone:30},hands:[[0,0,'easy']],faces:[[0,0,-.4],[5200,500,.1],[8300,500,-.4]]}),
          thing(t=>{const d=far(t)-.35,fade=t>8200?Math.ceil((9000-t)/200)/4:1;return {x:pin.x-back,y:pin.y-back,action:'prop',heading:0,prop:'ground',alpha:Math.min(1,fade),marks:tracks.filter(q=>q[0]<d).map(q=>[q[1],q[2]+back*11,1,1,'#7a5c3c'])}}),
          thing(t=>t<T0||t>=T1?{x:-90,y:-90,action:'prop',heading:0,prop:'none'}:{...road.at(far(t)),action:'ride',phase:far(t),variant:0,as:'cart'})
        ];
      },
      lines:[{by:0,at:5150,until:8300,text:'He shot 112.'}]
    },
    {
      // From three holes to legendary: the same land, built out to 18 holes.
      id:'legend',length:12000,world:31000,turn:0,size:{w:618,h:404},camera:{on:{x:14.5,y:14.5},x:.5,y:.5,pixels:1},lines:[],
      // Holes 4 to 18 as tee and flag, then facilities and scenery by the hole they follow.
      HOLES:[[11.5,26,2.5,23.5],[28.5,7.5,27,16.5],[26.5,2.5,17.5,0.5],[-1,6.5,3.5,14],[18.5,26,28,26.5],[10,-3.5,15.5,3.5],[20.5,29.5,11.5,30],[19,10,12,15.5],[28.5,21.5,32.5,13.5],[-2,11,-9.5,15.5],[30.5,31,32,22],[-8,18.5,1.5,17.5],[18.5,33.5,27.5,32.5],[10,-9,16.5,-2.5],[39.5,13.5,35,21.5]],
      EXTRAS:[[5,'flamingo'],[7,'gumball'],[9,'bar'],[10,'drivingRange'],[11,'windmill'],[12,'beacon'],[13,'spa'],[16,'lodge'],[18,'saucer']],
      SPOTS:{"drivingRange":[14.5,33.5],"lodge":[26.5,19.5],"spa":[25.5,5.5],"bar":[15.5,26.5],"flamingo":[18.5,17.5],"beacon":[9.5,18.5],"windmill":[17.5,8.5],"saucer":[4.5,10.5],"gumball":[12.5,11.5]},
      START:900,STEP:270,
      build(G,A){
        const s=G.s,keep=()=>JSON.stringify({holes:s.holes,tiles:s.tiles,props:s.props});
        s.landSize=18;A.openGrounds(18);s.cash=1e7;this.stages=[{at:null,state:keep()}];
        this.HOLES.forEach(([a,b,c,d],i)=>{
          const r=G.makeHole({x:a,y:b},{x:c,y:d});if(!r.ok)console.log('hole',i+4,JSON.stringify(r));
          // Nothing tall in front of a flag.
          for(let x=-2;x<=3;x++)for(let y=-2;y<=3;y++)s.props[A.key(c+x,d+y)]=null;
          this.stages.push({at:{x:c,y:d},state:keep()});
          for(const [after,kind] of this.EXTRAS)if(after===i+4){
            const [x,y]=this.SPOTS[kind],cells=A.amenities[kind]?A.amenityCells(kind,x,y):[];
            for(const q of cells)for(const [m,n] of [[0,0],[1,0],[0,1],[1,1]])s.props[A.key(q.x+m,q.y+n)]=null;
            for(const [m,n] of [[1,0],[0,1],[1,1],[2,1],[1,2],[2,2]])s.props[A.key(x+m,y+n)]=null;
            s.props[A.key(x,y)]={x,y,kind,scale:1,variant:0,builtDay:0,builtMinute:0};
            this.stages.push({at:{x,y},state:keep(),big:cells.length>0});
          }
        });
        this.show=-1;
      },
      stageAt(t){return Math.max(0,Math.min(this.stages.length-1,Math.floor((t-this.START)/this.STEP)+1))},
      holesAt(t){return JSON.parse(this.stages[this.stageAt(t)].state).holes.length},
      step(t,n,G,A,view){
        const i=this.stageAt(t);if(i===this.show)return;this.show=i;
        Object.assign(G.s,JSON.parse(this.stages[i].state));view.terrain.invalidate(null);view.lastRevision=null;this.count=G.s.holes.length;
      },
      cast(golfer,{person,thing}){
        const self=this,list=[];
        // Carts on the road from the first day.
        for(const k of [0,1])list.push(thing(t=>{const d=(t/12000+k)/2*ROAD.length;return {...ROAD.at(d),action:'ride',phase:d,variant:k,as:'cart'}}));
        // Golfers show up as each green opens.
        const when=h=>{let q=h-4;for(const [after] of self.EXTRAS)if(after<h)q++;return self.START+q*self.STEP+250};
        const add=(x,y,face,look,from)=>{const p=person({x,y,look,club:'putter',hands:[[0,0,'easy']],faces:[[0,0,face]]});list.push(thing(t=>t<from?{x:-90,y:-90,action:'prop',heading:0,prop:'none'}:p.at(t)))};
        self.HOLES.forEach(([, ,c,d],i)=>{const look={build:i%6,style:(i*3)%8,tone:i*7+3};
          if(i%4!==3)add(c+.75,d-.5,2.6,look,when(i+4));
          if(i%3===0)add(c-.2,d+.9,-1.2,{build:(i+2)%6,style:(i+5)%8,tone:i*11+20},when(i+4))});
        return list;
      },
      hud(c,t,o,view){
        // A puff of dust where something new just landed.
        const i=this.show,st=this.stages[i],age=t-this.START-(i-1)*this.STEP;
        if(st.at&&age<260){const X=o.w/2+(st.at.x-st.at.y)*11,Y=o.h/2+(st.at.x+st.at.y-29)*5.5,k=age/260,R=(st.big?34:16)*(.45+.55*k);
          c.fillStyle='#fff6d8';for(let a=0;a<14;a++){const w=a/14*Math.PI*2,z=k<.5?3:2;c.fillRect(Math.round(X+Math.cos(w)*R),Math.round(Y+Math.sin(w)*R*.5),z,z)}}
        const done=i/(this.stages.length-1),h=this.count,day=Math.round(3+done*57),rate=Math.round(52+(100-52)*Math.max(0,(h-9)/9));
        const w=150,x=14,y=o.h-74;panel(c,x,y,w,60);
        label(c,x+12,y+22,h+' holes');label(c,x+12,y+45,h<9?'Day '+day:'Rating '+rate+'/100',h<9?'#5a6a55':'#c2801a');
        // Dissolve back to day one so the loop has no jump.
        if(t===0&&!this.first){const k=document.createElement('canvas');k.width=o.w;k.height=o.h;k.getContext('2d').drawImage(c.canvas,0,0);this.first=k}
        const k=(t-11400)/600;if(k>0&&this.first)for(let yy=0;yy<o.h;yy+=8)for(let xx=0;xx<o.w;xx+=8){const q=Math.sin(xx*12.9898+yy*78.233)*43758.5453;if(q-Math.floor(q)<k*1.05)c.drawImage(this.first,xx,yy,8,8,xx,yy,8,8)}
      }
    },
    {
      // All three at once, side by side: geese on hole 1, lunch in the pond, a victory lap on hole 3.
      id:'pano',length:12000,world:31000,turn:0,size:{w:1800,h:500},bubbleDrop:6,plainFlag:true,
      camera:{on:{x:14.4,y:13.1},x:.5,y:.50,pixels:3},
      build(G){for(let x=0;x<5;x++)for(let y=19;y<22;y++)G.s.props[x+','+y]=null;for(let x=22;x<26;x++)for(let y=3;y<7;y++)G.s.props[x+','+y]=null},
      cast:(golfer,{person,thing,clamp})=>{
        const L=12000,one={x:5.1,y:18.8},three={x:21.7,y:5.1},hide={x:-90,y:-90,action:'prop',heading:0,prop:'none'};
        const list=[
          person({x:7.55,y:16.75,look:{build:3,style:3,tone:10},club:'putter',hands:[[0,0,'easy'],[7600,300,'glance'],[9600,400,'easy']],faces:[[0,0,2.4]]}),
          person({x:14.0,y:15.5,look:{build:0,style:2,tone:27},hands:[[0,0,'lookUp'],[3500,240,'lookDown'],[11000,500,'lookUp']],faces:[[0,0,-.75],[3500,300,-1.0],[11000,500,-.75]]}),
          person({x:22.9,y:8.4,look:{build:1,style:5,tone:30},hands:[[0,0,'easy']],faces:[[0,0,2.6],[3600,400,-1.7],[11200,500,2.6]]})
        ];
        ['HONK',null,'BREAD',null].forEach((sign,i)=>list.push(thing(t=>{const at=q=>{const X=(Math.cos(q)*20-3)/11,Y=(8+Math.sin(q)*7)/5.5;return {x:one.x+(Y+X)/2,y:one.y+(Y-X)/2}},a=t/L*Math.PI*2+i*Math.PI/2+.4,p=at(a),n=at(a+.05);
          return {...p,action:'prop',heading:0,prop:'goose',sign,left:(n.x-p.x)-(n.y-p.y)<0,phase:t/L*24*Math.PI*2/5+i*1.3}})));
        // Lunch: falls, splashes, bobs for a while, then goes under.
        list.push(thing(t=>{const k=(t-LETGO)/FALL,after=t-LETGO-FALL;return t<LETGO||t>10200?hide:{...POND,action:'prop',heading:0,prop:'parcel',height:k<1?TOP*(1-k*k):Math.round(Math.sin(after/420)),tilt:k<1?0:.22,buried:k>=1,puff:9}}));
        for(const at of [LETGO+FALL,10150])list.push(thing(t=>{const k=(t-at)/620;return k<0||k>1?hide:{x:POND.x+.02,y:POND.y+.02,action:'prop',heading:0,prop:'splash',k}}));
        // The cart comes up the path, laps the flag and leaves by the far side.
        const R=1.32,pts=[[22.6,19.6],[20.5,17.4],[21.6,13.1],[20.9,9.4]];
        for(let k=0;k<=26;k++){const a=2.3-k/12*Math.PI*2*.8;pts.push([three.x+Math.cos(a)*R,three.y+Math.sin(a)*R])}
        const last=pts.at(-1);pts.push([last[0]+1.1,last[1]-.9],[26,1.6],[30,-3.4]);
        const road=trail(pts),T0=1200,T1=8200,far=t=>clamp((t-T0)/(T1-T0),0,1)*road.length,tracks=[];
        for(let d=0;d<road.length;d+=.045){const p=road.at(d);if(Math.hypot(p.x-three.x,p.y-three.y)>5)continue;for(const q of [-.2,.2]){const x=p.x-Math.sin(p.heading)*q-three.x,y=p.y+Math.cos(p.heading)*q-three.y;tracks.push([d,(x-y)*11,(x+y)*5.5])}}
        const back=2.35;
        list.push(thing(t=>{const d=far(t)-.35;return {x:three.x-back,y:three.y-back,action:'prop',heading:0,prop:'ground',alpha:t>11200?Math.max(0,Math.ceil((12000-t)/200)/4):1,marks:tracks.filter(q=>q[0]<d).map(q=>[q[1],q[2]+back*11,1,1,'#7a5c3c'])}}));
        list.push(thing(t=>t<T0||t>=T1?hide:{...road.at(far(t)),action:'ride',phase:far(t),variant:0,as:'cart'}));
        return list;
      },
      drone:t=>{const s=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},come=1-Math.pow(1-Math.max(0,Math.min(1,t/2000)),2.2),down=s((t-1200)/1400),away=Math.max(0,(t-LETGO-260)/1500)**2;
        return {x:POND.x+5*(1-come)+5*away,y:POND.y-5*(1-come)-5*away,height:56-(56-TOP-7.5)*down+34*away,loaded:t<LETGO}},
      lines:[{by:1,at:4100,until:7000,text:'I asked for it dry.'},{by:0,at:7600,until:10200,text:'What do they even want?'},{by:2,at:8400,until:11200,text:'He shot 112.'}]
    }
  ];
})();
