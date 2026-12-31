(window.FairBuild||={})['board.js']='sig9003';
/* Scoreboard number tiles. FairBoard.html(text) gives a row of tiles; FairBoard.set(el, text) updates a live one
   and flips only the digits that changed. Screen readers get the plain number. */
(() => {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tile = (ch, flip) => '<i class="' + (/[.,:]/.test(ch) ? 'thin' : ch === ' ' ? 'gap' : /[0-9AP]/.test(ch) ? 'num' : '') + (flip ? ' flip' : '') + '">' + esc(ch) + '</i>';
  const row = (text, old = null) => {
    // Digits line up from the right, so $9,990 to $10,010 flips what really changed.
    const shift = old == null ? 0 : old.length - text.length;
    return [...text].map((ch, i) => tile(ch, old != null && old[i + shift] !== ch)).join('');
  };
  const html = (text, money = false) => '<span class="tiles' + (money ? ' money' : '') + '" role="img" aria-label="' + esc(text) + '">' + row(String(text)) + '</span>';
  function set(el, text, { flip = true } = {}) {
    text = String(text); if (el.dataset.tiles === text) return;
    const old = el.dataset.tiles; el.dataset.tiles = text; el.classList.add('tiles'); el.classList.toggle('long', text.length > 8);
    el.innerHTML = row(text, flip && old ? old : null);
  }
  window.FairBoard = Object.freeze({ html, set });
})();
