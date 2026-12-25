/* CrazyGames only. Starts their SDK before the game loads, because club saves go through its data module,
   then loads the game's scripts in order. If the SDK can't start, the game still runs and saves in the browser. */
(() => {
  'use strict';
  const FILES = /*FILES*/[];
  let sdk = null;
  const quietly = fn => { try { return fn() } catch (e) { return undefined } };
  // Same calls as localStorage. Players who aren't signed in are kept in localStorage by the SDK itself.
  window.PortalStore = {
    getItem(k) { return sdk ? sdk.data.getItem(k) : localStorage.getItem(k) },
    setItem(k, v) { if (sdk) sdk.data.setItem(k, v); else localStorage.setItem(k, v) },
    removeItem(k) { if (sdk) sdk.data.removeItem(k); else localStorage.removeItem(k) }
  };
  window.PortalMuted = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function start() {
    const S = window.CrazyGames?.SDK; if (!S || /(^|\.)(cymgolf\.com|workers\.dev)$/.test(location.hostname)) return;
    try {
      await Promise.race([S.init(), wait(12000).then(() => { throw new Error('SDK timed out') })]);
      if (S.environment === 'disabled' || S.environment === 'uninitialized') return;
      S.data.getItem('cymgolf.check');   // throws if the Progress Save option is off
      sdk = S;
    } catch (e) { console.warn('CrazyGames SDK unavailable, saving in this browser.', e?.message || e?.code || '') }
    const heard = s => { window.PortalMuted = !!s?.muteAudio };
    quietly(() => { heard(S.game.settings); S.game.addSettingsChangeListener(heard) });
    quietly(() => S.game.loadingStart());
  }
  // Tell CrazyGames when someone is playing (on the course or the practice hole) and about the big moments.
  function report() {
    const S = window.CrazyGames?.SDK; if (!sdk || !S?.game) return;
    let playing = false, cheered = null;
    quietly(() => S.game.loadingStop());
    const look = () => {
      const G = window.FairGame, open = [...document.querySelectorAll('dialog[open]')];
      const now = !!G && (open.length ? open.every(d => d.id === 'practice') : !G.s.paused);
      if (now !== playing) { playing = now; quietly(() => now ? S.game.gameplayStart() : S.game.gameplayStop()) }
      const big = open.find(d => d.id === 'opening-card' || d.id === 'milestone-alert') || null;
      if (big && big !== cheered) quietly(() => S.game.happytime()); cheered = big;
    };
    look(); setInterval(look, 400);
  }
  const load = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.async = false; t.onload = ok; t.onerror = () => no(new Error(src)); document.body.append(t) });
  start().then(() => Promise.all(FILES.map(load))).then(() => {
    report(); const c = document.getElementById('portal-loading'); if (c) c.remove();
  }).catch(e => { console.error(e); const c = document.querySelector('#portal-loading p'); if (c) c.textContent = 'That didn’t load. Refresh to try again.' });
})();
