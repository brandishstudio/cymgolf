/* The scenes. Times are milliseconds from the first frame. Positions are course tiles.
   pixels: how many output pixels one course pixel covers (a golfer pixel is half that). Keep it even. */
(() => {
  'use strict';
  const BALL={x:24.9,y:9.4},PIN={x:21.7,y:5.1};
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
    }
  ];
})();
