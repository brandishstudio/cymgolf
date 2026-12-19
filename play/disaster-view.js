(() => {
  'use strict';
  const A=window.FairWorld;
  function draw(context,game,ground,diamond,line,clock,items,depth,turn){
    const d=game.disasters, incident=d.book.active;
    if(!incident)return;
    const cells=d.tiles(),def=window.FairDisasters.types[incident.id];
    for(const tile of cells){
      const {x,y,effect}=tile,p=ground(x,y);
      const color=effect==='bridge'?'#549fa7':def.color;
      if(effect!=='droppings')diamond(context,x,y,color,true);
      if(effect==='water'||effect==='bridge'){
        for(let i=0;i<3;i++){
          const phase=(Math.floor(clock/260)+i)%4;
          line(context,p.x-6+i*3+phase,p.y-2+i*2,p.x-2+i*3+phase,p.y-2+i*2,'#86c7c0');
        }
      }else{
        for(let i=0;i<7;i++){
          const a=A.hash(x*10,y*10,850+i), b=A.hash(x*10,y*10,880+i);
          const q=ground(x+(a-.5)*.82,y+(b-.5)*.86);
          context.fillStyle=effect==='droppings'?'#474935':a>.58?'#b88759':'#4c372b';
          context.fillRect(Math.round(q.x),Math.round(q.y),a>.58?3:2,1+(b>.76));
        }
        if(effect==='crater'){line(context,p.x-8,p.y-1,p.x,p.y-5,'#a16c4c',2);line(context,p.x,p.y-5,p.x+8,p.y-1,'#794832',2)}
      }
      if(effect==='bridge')for(let i=0;i<3;i++){
        const dx=i*4-5,dy=i%2===0?1:-2;
        line(context,p.x+dx-2,p.y+dy,p.x+dx+2,p.y+dy+2,'#774c30',2);
      }
    }
    const center=ground(incident.center.x,incident.center.y);
    if(incident.id==='prank'){
      context.save();
      context.beginPath();
      for(const tile of cells){
        const x=Math.floor(tile.x),y=Math.floor(tile.y);
        const path=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(([a,b])=>ground(a,b));
        context.moveTo(path[0].x,path[0].y);
        path.slice(1).forEach(p=>context.lineTo(p.x,p.y));context.closePath();
      }
      context.clip();
      for(const ratio of [1,.78]){
        context.beginPath();context.ellipse(center.x,center.y,17*ratio,8*ratio,-.18,0,Math.PI*2);
        context.lineWidth=1.7;context.strokeStyle='#302c26';context.stroke();
      }
      context.restore();
    }
    if(incident.id==='lightning'){
      const source=incident.fallen||incident.center;
      const a=ground(source.x,source.y),b=ground(incident.center.x+.66,incident.center.y+.32);
      line(context,a.x,a.y-2,b.x,b.y,'#382c26',5);
      line(context,a.x,a.y-3,b.x,b.y-1,'#826149',2);
      for(let n=1;n<=3;n++){
        const x=a.x+(b.x-a.x)*n/4,y=a.y+(b.y-a.y)*n/4;
        line(context,x,y,x+4,y-5,n===1?'#916f4c':'#394830',2);
      }
    }
    if(!incident.repair&&['boar','goose'].includes(incident.id)){
      for(let i=0;i<Math.min(3,cells.length);i++){
        const tile=cells[i],t=clock/780+i*2,x=tile.x+Math.sin(t)*.34,y=tile.y+Math.cos(t)*.30;
        items.push({kind:incident.id==='boar'?'incident-boar':'incident-goose',x,y,depth:depth(x,y)+.18,phase:t});
      }
    }
    if(incident.repair){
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
    if(item.kind==='incident-crew'){
      art.draw(c,'golfer',x,y,1,6,{action:'rest',heading:item.heading,phase:0});
      c.fillStyle='#f3be58';c.fillRect(x-3,y-19,6,3);
      line(c,x+2,y-9,x+7,y-3+step*2,'#b27a4f',1);
      c.fillStyle='#ced7ba';c.fillRect(x+6,y-4+step*2,3,2);
    }else if(item.kind==='incident-goose'){
      c.fillStyle='#587455';c.fillRect(x-4,y,9,2);
      c.fillStyle='#f6f5dd';c.fillRect(x-4,y-4,8,4);c.fillRect(x+2,y-8-step,2,6);
      c.fillStyle='#343335';c.fillRect(x+2,y-9-step,3,2);c.fillStyle='#d39b57';c.fillRect(x+5,y-8-step,2,1);
      c.fillStyle='#544843';c.fillRect(x-1+step,y,1,2);
    }else{
      c.fillStyle='#473628';c.fillRect(x-5,y-6,10,5);c.fillRect(x+3,y-5,5,4);c.fillRect(x-3+step,y-2,2,3);c.fillRect(x+2-step,y-2,2,3);
      c.fillStyle='#896047';c.fillRect(x-4,y-7,7,2);c.fillRect(x+3,y-8,2,3);c.fillRect(x+7,y-4,2,2);
      c.fillStyle='#ecd4aa';c.fillRect(x+6,y-2,2,1);
    }
  }
  window.FairDisasterView={draw,actor};
})();
