(window.FairBuild||={})['starphoto.js']='sig9004';
/* Signed photos of the visiting stars who loved the course: posed on one of the player's own holes, with a line and a
   signature. Drawn when they're looked at, so the save only holds who, when and where (starvisit.js, book.photos).
   The handwriting is the public Hershey script lettering, baked in by bake_sign.py. */
window.FairStarPhoto = (() => {
  'use strict';
  const G0 = /*GLYPHS*/{"A": "CWCWEVHSKOOHRBRWQTOQMOJMHMGNGPHRJTMVPWUW", "B": "BYODPEPHOLNOMQKTIVGWFWEVESFNGKHIJFLDNCQBTBVCWEWGVIUJSKPL OLPLSMTNUPUSTUSVQWNWLVKT", "C": "DXPHPIQJSJUIVGVEUCSBPBMCKEIHHJGNGRHUIVKWMWPVRTSR", "D": "CZPBNCMELIKOJRITGVEWCWBVBTCSESGTIVLWOWRVTTVPWKWGVDUCSBPBNDNFOIQLSNVPXQ", "E": "DXRFRGSHUHVGVEUCRBNBKCJEJHKJLKOLLLIMHNGPGSHUIVLWOWRVTTUR", "F": "DXNHLHJGIEJCMBPBTCWCYB TCRJPPNTLVJWHWFVETERFQHQJR MLVL", "G": "CZCWEVIRLMMJNFNCMBLBKCJEJHKJMKQKTJUIVGVMURTTRVOWKWHVFTEREP", "H": "BZIIGHFFFEGCIBJBLCMEMGLKJQHUFWDWCVCT INRKTJWHYFZDZCYBXBVDTHRNQSQVRWSWUVVUXR", "I": "EVSRQPOMNKMHMENCOBQBRCSESHRMPROTMVKWIWGVFTFRGQIQKR", "J": "FUPZNWLRKLKFLCNBPBQCRFRIQNNWL]K`JbHcGbG`H]JZLXOVST", "K": "BZIIGHFFFEGCIBJBLCMEMGLKJQHUFWDWCVCT ZEZCYBXBVCTERHPJNKLK NKOMOTPVQWRWTVUUWR", "L": "EXINKNOMRKTIUGUDTBRBQCPEOJNOMRLTJVHWFWEVETFSHSJTMVPWRWUVWT", "M": "<]AI?H>F>E?CABBBDCEEEGDLCPAW CPFHHDICKBLBNCOEOGNLMPKW MPPHRDSCUBVBXCYEYGXLVSVVWWXWZV[U]R", "N": "AYFIDHCFCEDCFBGBICJEJGILHPFW HPKHMDNCPBRBTCUEUGTLRSRVSWTWVVWUYR", "O": "DYPBMCKEIHHJGNGRHUIVKWMWPVRTTQUOVKVGUDTCRBPBNDNGOJQMSOVQXR", "P": "B[ODPEPHOLNOMQKTIVGWFWEVESFNGKHIJFLDNCQBVBXCYDZFZIYKXLVMSMQLPK", "Q": "DZQHPJOKMLKLJJJHKEMCPBSBUCVEVIULSOOSLUJVGWEWDVDTESGSITLVOWRWUVWT", "R": "B[ODPEPHOLNOMQKTIVGWFWEVESFNGKHIJFLDNCQBUBWCXDYFYIXKWLUMRMOLPMQOQTRVTWVVWUYR", "S": "DXDWFVHTKPMMOIPFPCOBNBMCLELGMIOKRMTOUQUSTUSVPWLWIVGTFRFP", "T": "DWNHLHJGIEJCMBPBTCWCYB TCRJPPNTLVJWHWFVETERFQHQJR", "U": "AYFIDHCFCEDCFBGBICJEJGIKHNGRGTHVJWLWNVOUQQTIVB TISMRSRVSWTWVVWUYR", "V": "BYGIEHDFDEECGBHBJCKEKGJKINHRHUIWKWMVPSRPTLUIVEVCUBTBSCRERGSJULWM", "W": "?[DIBHAFAEBCDBEBGCHEHHGW QBGW QBOW ]B[CXFUJRPOW", "X": "BZJHHHGGGEHCJBLBNCOEOHMQMTNVPWRWTVUTURTQRQ YEYCXBVBTCREPHLQJTHVFWDWCVCT", "Y": "BYGIEHDFDEECGBHBJCKEKGJKINHRHTIVJWLWNVPTRQSOUI WBUIRSPYN^LbJcIbI`J]LZOWRUWR", "Z": "DYQHPJOKMLKLJJJHKEMCPBSBUCVEVIULSPPSLVJWGWFVFTGSJSLTMUNWNZM]L_JbHcGbG`H]JZMWPUVR", "a": "HXQQPONNLNJOIPHRHTIVKWMWOVPTRNQSQVRWSWUVVUXR", "b": "IWIRKONJOHPEPCOBMCLEKIJPJVKWLWNVPTQQQNRRSSUSWR", "c": "ITPPPOONMNKOJPIRITJVLWOWRUTR", "d": "HXQQPONNLNJOIPHRHTIVKWMWOVPTVB RNQSQVRWSWUVVUXR", "e": "JTKUMTNSOQOONNMNKOJQJTKVMWOWQVRUTR", "f": "KSKROMQJRHSESCRBPCOEMMJVG]F`FbGcIbJ_KVLWNWPVQUSR", "g": "HWQQPONNLNJOIPHRHTIVKWMWOVPU RNPUL`KbIcHbH`I]LZOXQWTUWR", "h": "IXIRKONJOHPEPCOBMCLEKIJOIW IWJTKRMOONQNRORQQTQVRWSWUVVUXR", "i": "LSOIOJPJPIOI LRNNLTLVMWNWPVQUSR", "j": "LSOIOJPJPIOI LRNNH`GbEcDbD`E]HZKXMWPUSR", "k": "IWIRKONJOHPEPCOBMCLEKIJOIW IWJTKRMOONQNRORQPRMR MROSPVQWRWTVUUWR", "l": "KSKRMOPJQHRERCQBOCNEMILPLVMWNWPVQUSR", "m": "AZARCOENFOFPETDW ETFRHOJNLNMOMPLTKW LTMROOQNSNTOTQSTSVTWUWWVXUZR", "n": "FXFRHOJNKOKPJTIW JTKRMOONQNRORQQTQVRWSWUVVUXR", "o": "HVNNLNJOIPHRHTIVKWMWOVPUQSQQPONNMOMQNSPTSTUSVR", "p": "GVGRIOJMIQCc IQJOLNNNPOQQQSPUOVMW IVKWNWQVSUVR", "q": "HWQQPONNLNJOIPHRHTIVKWMWOV RNQQOVL]K`KbLcNbO_OXQWTUWR", "r": "IVIRKOLMLOOOPPPROUOVPWQWSVTUVR", "s": "JUJRLOMMMOORPTPVNW JVLWPWRVSUUR", "t": "KTKRMOOK RBLTLVMWOWQVRUTR LJSJ", "u": "HWHRJNHTHVIWKWMVOTQQ RNPTPVQWRWTVUUWR", "v": "HWHRJNISIVJWKWNVPTQQQN QNRRSSUSWR", "w": "EZHNFPESEUFWHWJVLT NNLTLVMWOWQVSTTQTN TNURVSXSZR", "x": "FVFRHOJNLNMOMVNWQWTUVR SORNPNOOKVJWHWGV", "y": "HWHRJNHTHVIWKWMVOTQQ RNL`KbIcHbH`I]LZOXQWTUWR", "z": "HVHRJOLNNNPPPROTMVJWLXMZM]L`KbIcHbH`I]LZOXSUVR", ".": "ISNUMVNWOVNU", ",": "ITLWKVLUMVMWLYJ[", "!": "ITQBPCNO QCNO QBRCNO LUKVLWMVLU", "?": "DYKFLGKHJGJFKDLCOBSBVCWEWGVIUJOLMMMONPPP SBUCVEVGUITJRK LUKVLWMVLU", "'": "ITQDPCQBRCRDQFOH"}/*GLYPHS*/, W = 360, H = 440, B = 14, PW = W - B * 2, PH = 298, n = ch => ch.charCodeAt(0) - 78;
  // How each of them signs: the note, the name, its size, slant and ink, and how they stand.
  const HAND = {
    dot: { note: 'Best lawn in the business.', name: 'Dot Pumphrey', size: 1.75, slant: -.05, ink: '#5b3a8c', anim: { action: 'cheer', phase: .5 }, dot: true },
    magnus: { note: 'Tae my favourite wee course.', name: 'Magnus', size: 2.55, slant: -.07, ink: '#1c2f63', anim: { action: 'cheer', phase: .5 }, line: true },
    odette: { note: 'Fine.', name: 'O.', size: 3, slant: 0, ink: '#17181c', anim: { action: 'walk', amp: 0, phase: 0 } }
  };
  const width = (t, k) => [...t].reduce((w, ch) => w + (ch === ' ' ? 13 : G0[ch] ? n(G0[ch][1]) - n(G0[ch][0]) : 0), 0) * k;
  function write(c, text, x, y, k, slant, ink, thick) {
    c.save(); c.translate(x, y); c.rotate(slant); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; let at = 0;
    for (const ch of text) {
      const g = G0[ch]; if (!g) { at += 13 * k; continue } const l = n(g[0]), r = n(g[1]); c.beginPath();
      for (const s of g.slice(2).split(' ')) for (let i = 0; i + 1 < s.length; i += 2) c[i ? 'lineTo' : 'moveTo'](at + (n(s[i]) - l) * k, n(s[i + 1]) * k);
      c.stroke(); at += (r - l) * k;
    }
    c.restore();
  }
  const kept = new Map();
  // The hole as it looks now, at midday with nobody on it.
  function backdrop(G, view, hole) {
    const s = G.s, was = [s.night, s.minutes, s.guests, s.celebrations]; s.night = null; s.minutes = 720; s.guests = [];
    try { return view.snapshot({ x: hole.pin.x, y: hole.pin.y - .4 }, { scale: 2.6, width: 660 }) } finally { [s.night, s.minutes, s.guests, s.celebrations] = was }
  }
  function image(G, view, id) {
    const p = G.visits.book.photos?.[id], hand = HAND[id]; if (!p || !hand) return null; const key = [id, p.day, p.hole].join(); if (kept.has(key)) return kept.get(key);
    const out = document.createElement('canvas'); out.width = W; out.height = H; const c = out.getContext('2d'), hole = G.s.holes.find(h => h.id === p.hole) || G.s.holes[0];
    c.fillStyle = '#f8f4e8'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(B, B, PW, PH); c.clip(); c.imageSmoothingEnabled = false;
    const back = backdrop(G, view, hole), k = Math.min(back.width / PW, back.height / PH), w = PW * k, h = PH * k; c.drawImage(back, (back.width - w) / 2, (back.height - h) / 2, w, h, B, B, PW, PH);
    c.fillStyle = '#1c3a2433'; c.beginPath(); c.ellipse(W * .36, B + PH - 34, 58, 15, 0, 0, 7); c.fill();
    c.translate(Math.round(W * .36), B + PH - 34); c.scale(10, 10); window.FairGolfArt.draw(c, 'star', 0, 0, 1, 0, { carry: false, heading: .5, ...hand.anim, star: id }); c.restore();
    c.strokeStyle = '#0000002e'; c.strokeRect(B + .5, B + .5, PW - 1, PH - 1);
    const nk = Math.min(1.25, (W - 48) / width(hand.note, 1)); write(c, hand.note, 24, PH + B + 24, nk, -.02, hand.ink, 2);
    const sw = width(hand.name, hand.size), sk = Math.min(hand.size, (W - 90) / sw * hand.size), sx = W - 26 - width(hand.name, sk), sy = H - 42; write(c, hand.name, sx, sy, sk, hand.slant, hand.ink, 3.4);
    c.strokeStyle = hand.ink; c.lineWidth = 3.4; c.lineCap = 'round';
    if (hand.line) { c.beginPath(); c.moveTo(sx + 6, H - 9); c.quadraticCurveTo(W * .6, H - 17, W - 20, H - 24); c.stroke() }
    // Dot signs off with a little golf ball.
    if (hand.dot) { c.lineWidth = 2; c.beginPath(); c.arc(34, H - 36, 11, 0, 7); c.stroke(); for (const [x, y] of [[-4, -5], [2, -6], [6, -1], [0, -1], [-6, 1], [3, 4], [-3, 5]]) { c.beginPath(); c.arc(34 + x, H - 36 + y, .7, 0, 7); c.stroke() } }
    kept.set(key, out); return out;
  }
  // The newest first.
  const list = G => Object.entries(G.visits.book.photos || {}).filter(([id]) => HAND[id]).sort((a, b) => b[1].day - a[1].day);
  function paint(root, G, view) { for (const c of root.querySelectorAll('canvas[data-photo]')) { const i = image(G, view, c.dataset.photo); if (i) { c.width = W; c.height = H; c.getContext('2d').drawImage(i, 0, 0) } } }
  return Object.freeze({ image, list, paint, HAND, size: [W, H] });
})();
