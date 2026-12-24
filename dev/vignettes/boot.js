/* Runs before any game file. Gives this page its own throwaway storage, so the player's
   save on this address is never read or written, and makes Math.random repeatable. */
(() => {
  'use strict';
  // Development only: refuse to run on the live site even if this folder is ever deployed there.
  if(/(^|\.)cymgolf\.com$/.test(location.hostname)){location.replace('/');throw new Error('Not available here.')}
  const box=new Map();
  const memory={getItem:k=>box.has(String(k))?box.get(String(k)):null,setItem:(k,v)=>{box.set(String(k),String(v))},
    removeItem:k=>{box.delete(String(k))},clear:()=>box.clear(),key:i=>[...box.keys()][i]??null,get length(){return box.size}};
  Object.defineProperty(window,'localStorage',{value:memory,configurable:true});
  if(window.localStorage!==memory)throw new Error('Vignettes need isolated storage and this browser refused it.');
  const seed=n=>{let x=n%2147483647||1;Math.random=()=>{x=x*16807%2147483647;return x/2147483647}};
  seed(4242);
  window.VignetteBoot={seed};
})();
