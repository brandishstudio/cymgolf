/* Loads after actors.js and before view.js. The course view asks FairMotion.guestAt for every
   golfer's pose; here the scene answers instead. Everything else passes through untouched. */
(() => {
  'use strict';
  const real=window.FairMotion,art=window.FairArt,hook={pose:null,draw:null};
  window.FairMotion=Object.freeze({...real,guestAt:(g,...rest)=>g.vignette?hook.pose(g):real.guestAt(g,...rest)});
  window.VignetteMotion={real,art,hook};
  window.FairGame.startTerrain('countryside');
  window.FairGame.s.guests=[];
})();
