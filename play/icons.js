(window.FairBuild||={})['icons.js']='sig196';
(() => {
  'use strict';
  const dark='#294833',deep='#183b2b',leaf='#76a85c',light='#c3d880',cream='#fff3c7',gold='#f4bf5e',copper='#c17a42',coral='#e67e54';
  const colorKeys=new Set(['logo','funds','guests','rating','trophy','sun','moon','keeper','teeoff','golfbag','grill','bevcart','drone','phone']);
  const cache={};
  function make(name){
    if(cache[name])return cache[name];
    const c=document.createElement('canvas');const size=name==='keeper'?48:name==='logo'?32:name==='trophy'?24:18;
    c.width=c.height=size;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    const rect=(x,y,w,h,col=dark)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
    const line=(x0,y0,x1,y1,col=dark,weight=1)=>{const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let e=dx+dy;for(let i=0;i<80;i++){rect(x0,y0,weight,weight,col);if(x0===x1&&y0===y1)break;const e2=e*2;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}};
    const rows=(parts,col)=>parts.forEach(([x,y,w,h])=>rect(x,y,w,h,col));
    if(name==='drone'){
      line(4,5,13,12);line(13,5,4,12);
      for(const [x,y] of [[3,4],[12,4],[3,11],[12,11]]){rect(x-1,y,6,2,leaf);rect(x+1,y-1,2,4,dark)}
      rect(6,7,6,4,deep);rect(8,8,2,2,gold);rect(7,12,4,4,copper);
    }else if(name==='logo'){
      rows([[1,23,3,4],[4,21,5,8],[9,20,12,11],[18,21,8,9],[24,23,5,6],[28,24,3,3]],'#385e3c');
      rows([[1,22,4,3],[4,20,5,6],[9,19,12,9],[18,20,8,7],[24,22,5,4],[28,23,3,2]],'#9ac96b');
      rows([[6,21,5,2],[10,20,7,2],[3,23,6,1],[20,23,4,1]],'#c6de80');
      rect(10,23,7,2,'#607f48');rect(11,3,2,21,'#f9e7ac');rect(13,4,1,19,'#648565');
      rows([[13,4,6,8],[19,5,4,6],[23,6,3,4],[26,7,3,2]],'#e78750');
      rows([[13,4,5,2],[18,5,4,2],[22,6,3,1]],'#ffc16a');rect(12,2,2,2,'#ffe9b8');
      rows([[20,18,4,6],[19,19,6,4]],'#ffefbf');rect(22,22,3,1,'#b3bc80');rect(18,24,6,1,'#73874e');
    }else if(name==='camera'){
      rect(1,5,16,10);rect(6,3,6,2);rect(2,6,14,8,cream);rect(6,6,6,8);rect(5,7,8,6);rect(7,7,4,6,leaf);rect(6,8,6,4,leaf);rect(7,8,2,2,cream);rect(14,7,1,1);
    }else if(name==='phone'){
      // A phone with CymFeed open: a face, a picture and a few lines.
      rows([[5,0,9,18],[4,1,11,16]],'#14100c');rows([[6,1,7,16],[5,2,9,14]],'#e9edf2');rect(13,3,1,12,'#a9b4c2');
      rect(6,3,7,11,'#2b4f86');rect(7,4,2,2,'#ffe39a');rect(10,4,2,1,'#fff');rect(7,7,5,3,'#7cc06a');rect(7,7,5,1,'#8fd0e8');rect(7,11,5,1,'#fff');rect(7,13,3,1,'#9fc0ea');rect(8,15,3,1,'#14100c');
    }else if(name==='feed'){
      rect(1,2,16,11);rect(2,3,14,9,cream);rect(4,13,3,3);rect(4,12,3,2,cream);rect(4,5,7,1);rect(4,7,10,1);rect(4,9,5,1);rect(12,4,2,2,leaf);
    }else if(name==='keeper'){
      // Gus himself (story.js), close up.
      rect(0,0,48,48,'#cfe0a4');window.FairStory?.portrait(g,true);
    }else if(name==='funds'){
      for(const [x,y] of [[6,3],[2,8],[7,9]]){
        rows([[x+1,y,7,1],[x,y+1,9,5],[x+1,y+6,7,1]],'#936a32');
        rows([[x+1,y+1,7,4],[x+2,y,5,1]],'#e8ae48');rect(x+2,y+1,4,1,'#ffe39a');rect(x+1,y+4,7,1,'#c68735');rect(x+3,y+2,1,1,'#f9d273');
      }
    }else if(name==='guests'){
      rows([[3,2,4,4],[2,3,6,2],[1,9,8,6],[2,7,6,7]],'#476d49');rect(3,3,4,2,'#a5bc74');rect(3,7,3,5,'#83a55f');
      rows([[10,4,4,4],[9,5,6,2],[8,10,8,6],[10,9,4,7]],'#335d47');rect(10,5,4,2,'#d8bd8e');rect(10,10,4,4,'#65a78b');rect(11,8,2,2,'#e5c899');
    }else if(name==='golfbag'){
      line(7,2,8,10,'#56665d');line(11,2,10,9,'#56665d');rect(4,1,4,2,'#79948e');rect(10,1,4,2,'#a3b0a1');
      rect(4,7,9,9,deep);rect(5,6,7,2,deep);rect(5,9,6,5,'#68916a');rect(6,10,3,4,'#8faf78');
      rect(9,8,3,2,gold);rect(10,11,4,4,'#966139');rect(11,11,2,2,'#d2a05e');rect(4,15,9,1,'#553f2e');
    }else if(name==='bevcart'){
      rect(1,2,13,2,'#387758');for(const x of [3,7,11])rect(x,2,2,2,cream);
      rect(3,4,1,5,deep);rect(11,4,1,5,deep);rect(2,8,5,4,'#5b9386');rect(2,7,5,1,cream);
      rect(2,11,14,2,deep);rect(12,9,4,2,'#488661');rect(4,13,3,2,'#38423c');rect(12,13,3,2,'#38423c');
    }else if(name==='grill'){
      rect(2,8,14,3,'#633e30');rect(3,10,12,2,'#a85d42');rect(5,12,8,1,'#693d31');line(6,13,4,16,'#455444');line(12,13,14,16,'#455444');
      rect(2,7,14,2,'#415443');rect(4,7,2,1,cream);rect(8,7,2,1,cream);rect(12,7,2,1,cream);
      rect(5,3,1,3,'#96a58a');rect(6,2,1,2,'#96a58a');rect(10,3,1,3,'#97a98c');rect(11,1,1,2,'#97a98c');
    }else if(name==='rating'){
      const star=[[8,1,2,2],[7,3,4,3],[2,6,14,2],[3,8,12,2],[5,10,8,2],[4,12,4,3],[10,12,4,3],[4,15,2,1],[12,15,2,1]];
      rows(star,'#a87939');rows([[8,2,2,3],[7,5,4,3],[3,6,12,2],[5,8,8,2],[6,10,6,2],[5,12,3,2],[10,12,3,2]],'#f2bd52');rect(7,6,3,2,'#ffe39a');
    }else if(name==='trophy'){
      rows([[6,3,12,8],[7,11,10,2],[9,13,6,2],[11,15,2,3],[8,18,8,2],[6,20,12,2],[2,5,4,2],[2,6,2,5],[3,10,4,2],[18,5,4,2],[20,6,2,5],[17,10,4,2]],'#765b32');
      rows([[7,4,10,6],[8,10,8,2],[10,12,4,2],[11,14,2,4],[8,19,8,1]],'#e2aa40');rect(8,4,2,5,'#ffdc7c');rect(10,5,5,2,'#efbe54');rect(14,7,2,4,'#b78336');rect(7,20,10,1,'#b98b43');
    }else if(name==='sun'){
      rows([[6,5,6,8],[5,6,8,6],[8,1,2,2],[8,15,2,2],[1,8,2,2],[15,8,2,2],[3,3,2,2],[13,3,2,2],[3,13,2,2],[13,13,2,2]],'#bd863e');rect(6,6,6,6,'#f4c866');rect(7,6,3,2,'#ffe49a');
    }else if(name==='moon'){
      rows([[6,2,6,1],[4,3,8,2],[3,5,7,2],[2,7,7,4],[3,11,7,2],[4,13,11,2],[6,15,7,1],[13,11,3,2]],'#bd863e');rows([[6,3,4,2],[4,5,5,2],[3,7,5,4],[4,11,6,2],[6,13,7,1]],'#ffe49a');rect(13,4,2,2,'#fff3c7');
    }else if(name==='teeoff'){
      rows([[4,4,8,1],[3,5,10,2],[2,7,12,3],[3,10,10,2],[5,12,6,1]],deep);
      rows([[5,5,6,1],[4,6,8,2],[3,8,10,2],[5,10,7,2]],'#ffefce');rect(8,9,3,2,'#a4b7a0');rect(6,8,1,1,'#b8c5a6');rect(6,13,5,1,deep);rect(8,14,2,3,deep);
    }else{
      const p=(x,y,w,h)=>rect(x,y,w,h,'#000'),l=(a,b,c,d,t=1)=>line(a,b,c,d,'#000',t);
      if(name==='course'||name==='flag'){p(4,2,2,13);rows([[6,3,7,2],[6,5,5,1],[6,6,3,1],[2,15,8,1]],'#000')}
      else if(name==='club'){l(2,8,8,2,2);l(9,2,15,8,2);p(3,8,2,7);p(13,8,2,7);p(3,14,12,2);p(7,10,4,5);p(12,3,2,3)}
      else if(name==='score'){p(3,2,12,2);p(3,2,2,14);p(13,2,2,14);p(3,14,12,2);p(6,5,6,1);p(6,8,2,2);p(10,8,2,2);p(6,11,2,1);p(10,11,2,1)}
      else if(name==='help'){p(5,3,7,2);p(3,5,2,2);p(11,5,2,3);p(9,8,3,2);p(7,9,2,3);p(7,14,2,2)}
      else if(name==='on'||name==='off'){p(2,6,4,6);l(5,6,9,2,2);l(5,10,9,14,2);p(9,3,2,12);if(name==='on'){l(12,6,14,8);l(14,9,12,11);l(14,3,17,7);l(17,10,14,14)}else{l(12,6,16,11);l(16,6,12,11)}}
      else if(name==='save'){p(3,3,10,2);p(3,3,2,12);p(4,14,11,2);p(13,5,2,10);p(11,3,3,2);p(6,4,5,4);p(7,10,5,4)}
      else if(name==='tools'){l(3,14,13,4,2);p(11,3,3,2);p(14,2,2,3);l(2,3,12,13,2);l(3,2,5,4,2);l(11,12,13,14,2)}
      else if(name==='view'){l(1,9,7,5);l(8,5,16,9);l(1,9,8,13);l(9,13,16,9);p(7,7,3,4)}
      else if(name==='map'){l(2,4,6,2,2);l(6,2,10,4,2);l(10,4,15,2,2);l(2,14,6,12,2);l(6,12,10,14,2);l(10,14,15,12,2);p(2,4,2,11);p(6,3,1,10);p(10,5,1,9);p(15,3,2,10)}
      else if(name==='grid'){for(const pos of [2,8,14]){p(pos,2,1,13);p(2,pos,13,1)}}
      else if(name==='hand'){p(4,5,2,6);p(7,2,2,9);p(10,3,2,8);p(13,5,2,7);l(1,8,5,14,2);p(6,10,8,5);p(7,15,6,1)}
      else if(name==='undo'){l(2,7,6,3,2);l(2,7,6,11,2);p(5,7,6,2);l(10,7,14,10,2);p(14,11,2,3);p(10,14,4,2)}
      else if(name==='minus'){p(4,8,10,2)}
      else if(name==='plus'){p(4,8,10,2);p(8,4,2,10)}
      else if(name==='fit'){for(const [x,y,dx,dy] of [[2,2,1,1],[15,2,-1,1],[2,15,1,-1],[15,15,-1,-1]]){l(x,y,x+4*dx,y,2);l(x,y,x,y+4*dy,2)}p(8,8,2,2)}
      else if(name==='pause'){p(4,3,4,12);p(11,3,4,12)}
      else if(name==='play'){for(let i=0;i<9;i++)p(4+i,3+Math.floor(i/2),1,12-Math.floor(i/2)*2)}
      else if(name==='cursor'){for(let i=0;i<9;i++)p(3,2+i,i+1,1);p(3,11,4,3);l(7,9,11,15,2)}
      else if(name==='close'){l(4,4,13,13,2);l(13,4,4,13,2)}
      else if(name==='check'){l(2,9,6,13,2);l(6,13,15,4,2)}
      else if(name==='leaf'){for(let i=0;i<9;i++)p(3+i,5-Math.min(2,i>>2),2,Math.min(7,i+2));l(3,14,13,4,2)}
      else if(name==='round'){p(3,4,12,1);p(2,5,2,6);l(3,10,7,14,2);l(9,14,14,9,2);p(14,5,2,5)}
      else if(name==='refresh'){l(3,9,5,5,2);p(5,4,7,2);l(11,4,14,7,2);p(13,4,2,5);p(11,8,4,1);l(14,10,12,14,2);p(6,14,6,2);l(3,11,6,14,2)}
    }
    return cache[name]=c.toDataURL();
  }
  function paint(root=document){
    root.querySelectorAll('[data-icon]').forEach(el=>{
      const n=el.dataset.icon;
      if(el.dataset.drawn===n)return;el.dataset.drawn=n;
      const url='url('+make(n)+')';if(colorKeys.has(n)){el.classList.add('colored');el.style.backgroundImage=url;el.style.removeProperty('--glyph')}
      else {el.classList.remove('colored');el.style.backgroundImage='';el.style.setProperty('--glyph',url)}
    });
  }
  window.FairIcons={paint};
})();
