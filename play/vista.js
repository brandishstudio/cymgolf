(window.FairBuild||={})['vista.js']='sig9004';
/* Small pixel postcards of each landscape for the landscape picker. */
(() => {
  'use strict';
  const W=120,H=60;
  const SCENES={
    countryside:{sky:['#bfe0f0','#d8eef3'],hills:[['#9cc77a',30,9,.07],['#86b763',38,6,.11]],ground:'#7fae5a',
      water:{x:70,y:46,w:30,h:6,c:'#6fb4c2'},props:[['oak',16,46,.8],['birch',32,44,.7],['hawthorn',52,47,.7],['reeds',72,48,.7],['oak',104,47,.85],['flowers',88,52,.7]]},
    mountain:{sky:['#a9d2ea','#cfe6f1'],peaks:[['#8e9aa6',8,14,40],['#7b8794',46,6,50],['#97a3ae',90,16,40]],snow:true,ground:'#6f9e52',
      water:{x:0,y:50,w:120,h:3,c:'#78bfd0'},props:[['pine',12,47,.85],['pine',26,45,.7],['rock',46,49,.7],['pine',84,46,.8],['pine',100,48,.9],['birch',62,46,.65]]},
    coast:{sky:['#bfe3f2','#e0f1f5'],sea:{y:34,c:'#4f9fb5',c2:'#6fb8c8'},cliff:true,ground:'#8cb35f',
      props:[['cypress',30,44,.85],['cypress',58,46,.7],['rock',80,50,.7],['flowers',44,51,.7]]},
    desert:{sky:['#f6d9a8','#fbe9c8'],dunes:[['#e2b779',30,7,.06],['#d6a865',40,5,.09]],ground:'#e3c38a',
      water:{x:44,y:45,w:30,h:7,c:'#5fb3c0'},props:[['palm',40,45,.8],['palm',78,46,.75],['cactus',16,49,.8],['creosote',100,50,.7],['cactus',108,47,.6]]},
    links:{sky:['#c9dde6','#e3edf0'],sea:{y:30,c:'#5b93a8',c2:'#7aacbc'},dunes:[['#b8b47a',34,8,.1],['#a9a86c',42,6,.14]],ground:'#9fb36a',
      props:[['marram',18,46,.8],['gorse',36,49,.75],['marram',62,45,.7],['gorse',86,48,.8],['marram',104,47,.75]],flag:[74,48]}
  };
  function hills(ctx,[c,base,amp,f],seed){
    ctx.fillStyle=c;for(let x=0;x<W;x++){const y=Math.round(base-amp*(.5+.5*Math.sin(x*f+seed)));ctx.fillRect(x,y,1,H-y)}
  }
  function paint(canvas,id){
    canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    if(id==='random'){
      ctx.fillStyle='#2f5a2c';ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#f2c14e';ctx.font='bold 40px "DM Sans",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ['?','?','?'].forEach((q,i)=>{ctx.globalAlpha=i===1?1:.45;ctx.fillText(q,30+i*30,H/2+2+(i===1?-3:3))});ctx.globalAlpha=1;return;
    }
    const s=SCENES[id];if(!s)return;
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,s.sky[0]);g.addColorStop(1,s.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(s.peaks)s.peaks.forEach(([c,x,top,w])=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-w/2,44);ctx.lineTo(x,top);ctx.lineTo(x+w/2,44);ctx.fill();
      ctx.fillStyle='#f4f6f2';ctx.beginPath();ctx.moveTo(x-6,top+7);ctx.lineTo(x,top);ctx.lineTo(x+6,top+7);ctx.lineTo(x+2,top+5);ctx.lineTo(x-2,top+8);ctx.fill()});
    if(s.sea){ctx.fillStyle=s.sea.c;ctx.fillRect(0,s.sea.y,W,H-s.sea.y);ctx.fillStyle=s.sea.c2;for(let i=0;i<9;i++)ctx.fillRect((i*29)%W,s.sea.y+3+(i*7)%12,6,1)}
    if(s.cliff){ctx.fillStyle='#9a8466';ctx.beginPath();ctx.moveTo(0,38);ctx.lineTo(92,38);ctx.lineTo(104,60);ctx.lineTo(0,60);ctx.fill();
      ctx.fillStyle=s.ground;ctx.beginPath();ctx.moveTo(0,38);ctx.lineTo(90,38);ctx.lineTo(95,44);ctx.lineTo(0,44);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillRect(100,52,8,1);ctx.fillRect(106,49,4,1)}
    (s.hills||[]).forEach((h,i)=>hills(ctx,h,i*2.1));
    (s.dunes||[]).forEach((h,i)=>hills(ctx,h,i*1.7+1));
    if(!s.cliff){ctx.fillStyle=s.ground;ctx.fillRect(0,47,W,H-47);if(s.sea&&id==='links'){}}
    if(s.water){const w=s.water;ctx.fillStyle=w.c;ctx.beginPath();ctx.ellipse(w.x+w.w/2,w.y+w.h/2,w.w/2,w.h/2,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(w.x+w.w/2-4,w.y+w.h/2-1,5,1)}
    if(id==='mountain'){ctx.fillStyle=s.ground;ctx.fillRect(0,53,W,H-53)}
    const art=window.FairArt;if(!art)return;
    const items=s.props.slice();if(s.flag)items.push(['flag',...s.flag,.8]);
    items.sort((a,b)=>a[2]-b[2]).forEach(([k,x,y,sc],i)=>art.draw(ctx,k,x,y,sc,i%4));
    if(!s.flag)art.draw(ctx,'flag',id==='coast'?14:id==='desert'?62:id==='mountain'?72:90,id==='desert'?50:id==='coast'?43:52,.7,1);
  }
  window.FairVista=Object.freeze({paint});
})();
