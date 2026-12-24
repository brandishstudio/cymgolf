/* The scenes. Times are milliseconds from the first frame. Positions are course tiles.
   pixels: how many output pixels one course pixel covers (a golfer pixel is half that). Keep it even. */
(() => {
  'use strict';
  const BALL={x:24.9,y:9.4},PIN={x:21.7,y:5.1};
  // Scene 2: where the parcel lands, when the drone lets go, how long it falls (ms) and from how high (pixels).
  const DROP={x:13.45,y:23.3},RELEASE=2300,FALL=460,HOVER=35;
  window.VignetteScenes=[
    {
      id:'posting',title:"1. I'm not posting this round",
      length:7000,world:31000,turn:0,
      camera:{on:BALL,x:.405,y:.66,pixels:20},
      cast:golfer=>[golfer({
        ball:BALL,lands:{x:PIN.x+.13,y:PIN.y+.12},club:'iron',walk:.5,
        swing:1500,shot:2.3,recover:3450,recoverFor:300,
        face:-.25,turn:3850,turnFor:260,
        look:{build:3,style:0,tone:0}
      })],
      lines:[{by:0,at:4300,text:"I don't care what Jason says. I'm not posting this round."}]
    },
    {
      id:'drone',title:'2. Drone delivery',
      length:5400,world:52000,turn:0,
      camera:{on:DROP,x:.63,y:.66,pixels:20},
      cast:(golfer,{person,thing,clamp})=>[
        person({x:11.75,y:22.75,look:{build:0,style:2,tone:27},
          hands:[[0,0,'easy'],[250,350,'lookUp'],[2820,240,'glance']],
          faces:[[0,0,-.75],[2820,300,.3]]}),
        thing(t=>{
          const k=(t-RELEASE)/FALL,after=t-RELEASE-FALL,hop=clamp(after/230,0,1);
          return {...DROP,action:'prop',heading:0,prop:t<RELEASE?'none':'parcel',height:k<1?(HOVER-3.5)*(1-k*k):7*hop*(1-hop),
            tilt:k<1?0:.22*hop,buried:after>=230,puff:after/420};
        })
      ],
      drone:t=>{
        const s=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},come=1-Math.pow(1-Math.max(0,Math.min(1,t/1500)),2.2),down=s((t-900)/1300),go=Math.max(0,(t-RELEASE-260)/1500);
        const away=go*go;
        return {x:DROP.x+3*(1-come)+5*away,y:DROP.y-3*(1-come)-5*away,height:55-(55-HOVER-4)*down+34*away,loaded:t<RELEASE};
      },
      lines:[{by:0,at:3350,text:'Still faster than the clubhouse.'}]
    },
    {
      id:'double',title:'3. Make it a double',
      length:5600,world:31000,turn:0,
      camera:{on:{x:28.2,y:10.7},x:.43,y:.64,pixels:20},
      cast:(golfer,{person,thing,smooth,clamp})=>{
        // The cart rolls left across the frame; the driver sits on the near side. Her outstretched hand
        // and the golfer's meet at one spot, worked out from the two poses.
        const U=11*Math.SQRT2,H=Math.PI*3/4,face=-Math.PI/4,stop={x:28.55,y:9.75};
        const put=(o,h,f,s)=>({x:o.x+(f*Math.cos(h)-s*Math.sin(h))/U,y:o.y+(f*Math.sin(h)+s*Math.cos(h))/U});
        const hand=put(stop,H,1.7*1.15,-5.5*1.15),at=put(hand,face,-3.9-.4,1.45),ball={x:at.x-.02,y:at.y+.86};
        const GIVE=1950;
        return [
          person({...at,ball,look:{build:5,style:3,tone:7},
            hands:[[0,0,'easy'],[1450,380,'reach'],[2080,280,'hold'],[2480,260,'sip'],[3020,260,'holdDown']],
            faces:[[0,0,face+1.9],[700,350,face],[2200,300,face+.7],[3020,320,face+2.15]],
            holds:t=>({inL:t>=GIVE?'cup':null})}),
          thing(t=>{
            const k=clamp(t/1300,0,1),left=3.4*Math.pow(1-k,2);
            const out=Math.round(12*(smooth((t-1380)/380)-smooth((t-GIVE-120)/320)))/12;
            return {x:stop.x+left*.7071,y:stop.y-left*.7071,action:k<1?'ride':'park',heading:H,phase:-left*1.6+20,as:'beverageCart',
              act:{out,inL:t>=1300&&t<GIVE?'cup':null}};
          }),
          thing(()=>({x:ball.x+.05,y:ball.y+.05,action:'prop',heading:0,prop:'blades',stems:[[-4,5,-1],[-3,3,0],[-1,1,0],[2,2,1],[3,6,0],[5,4,1]]}))
        ];
      },
      lines:[{by:0,at:3500,text:'Make it a double.'}]
    },
    {
      id:'caddy',title:'4. The caddy knows',
      length:5200,world:31000,turn:0,
      bubbleDrop:5,camera:{on:{x:6.75,y:17.45},x:.6,y:.66,pixels:18},
      cast:(golfer,{person,thing})=>{
        const he={x:7.1,y:17.05},caddie={x:6.55,y:17.95},to=Math.atan2(18.8-he.y,5.1-he.x),toHim=Math.atan2(he.y-caddie.y,he.x-caddie.x);
        return [
          person({...he,look:{build:1,style:5,tone:30},hands:[[0,0,'easy'],[2250,300,'glance']],faces:[[0,0,to],[2050,300,toHim+Math.PI+.1]]}),
          person({...caddie,as:'caddie',carries:false,variant:5,look:{build:0},hands:[[0,0,'loose'],[1050,420,'offer']],faces:[[0,0,to-.5],[650,450,toHim-.1]],
            holds:t=>({inR:t>=1100?'ball':null})}),
          thing(()=>({x:caddie.x-.42,y:caddie.y+.12,action:'act',as:'golfer',heading:-.3,phase:0,act:{only:'bag'}}))
        ];
      },
      lines:[{by:1,at:3000,text:"That's the third ball, sir."}]
    },
    {
      // Desert: a golfer slips off the second fairway and trusts a very thin cactus.
      id:'nature',title:'5. Nature calls',
      length:10800,world:31000,turn:0,bubbleDrop:6,
      camera:{on:{x:21.9,y:26.1},x:.47,y:.66,pixels:18},
      build(G,A){
        for(let x=12;x<30;x++)for(let y=17;y<34;y++)G.s.props[x+','+y]=null;
        const put=(kind,x,y,variant,scale=1)=>{G.s.props[A.key(x,y)]={x,y,kind,scale,variant}};
        put('cactus',22.42,26.02,2);put('cactus',23.6,25.1,1);put('cactus',20.3,27.6,3);put('cactus',19.2,26.3,0);put('rock',21.2,28.6,1);put('creosote',25.2,24.2,0);
      },
      cast:(golfer,{person,thing,smooth,mix,wrap,clamp})=>{
        const from={x:19.7,y:23.1},spot={x:21.67,y:26.13},right=-Math.PI/4,look={build:3,style:0,tone:374};
        const go=700,arrive=2550,reach=Math.hypot(spot.x-from.x,spot.y-from.y),way=Math.atan2(spot.y-from.y,spot.x-from.x);
        const stand=person({...from,look,carries:false,hands:[[0,0,'easy'],[250,200,'glance']],faces:[[0,0,.9],[150,250,way]]});
        const there=person({...spot,look,carries:false,
          hands:[[0,0,'loose'],[3950,250,'belt'],[5300,300,'relief'],[8650,160,'hips'],[9500,350,'relief']],
          faces:[[0,0,way],[2600,260,right+2.3],[3150,320,right-.5],[3680,260,right]],
          holds:t=>({drop:Math.round(20*clamp((t-4350)/260,0,1)**2)/20,squat:Math.round(12*smooth((t-4720)/480))/12,look:Math.round(8*smooth((t-9500)/350))/8*1.35})});
        const he=thing(t=>{
          if(t<go)return stand.at(t);if(t>=arrive)return there.at(t);
          const k=(t-go)/(arrive-go),d=reach*k;return {x:mix(from.x,spot.x,k),y:mix(from.y,spot.y,k),action:'walk',phase:d/.70,amp:Math.min(1,k*8,(1-k)*8),carry:false,heading:way,...look,lefty:false};
        });
        const stop={x:19.55,y:22.75},H=right;
        return [he,
          thing(()=>({x:from.x-.75,y:from.y+.35,action:'act',as:'golfer',heading:-.3,phase:0,act:{only:'bag'}})),
          thing(t=>{const k=clamp((t-7050)/1500,0,1),left=5*(1-k)**2.2;return {x:stop.x-left*.7071,y:stop.y+left*.7071,action:'ride',heading:H,phase:-left*1.4+20,variant:1,as:'cart'}}),
          thing(t=>({x:spot.x+.03,y:spot.y+.03,action:'prop',heading:0,prop:'notes',from:12,notes:t>8700?[]:[7250,7900].map((at,i)=>[(t-at)/1100,i%2?-9:-6])}))
        ];
      },
      lines:[{by:0,at:5550,until:7300,drop:12,text:'Nobody can see me back here.'},{by:2,at:8800,dx:-9,text:'We can see you, Bob.'}]
    }
  ];
})();
