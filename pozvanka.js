// Pozvánkový kód: zábrana proti náhodným návštevníkom (nie šifrovanie; súbory appky sú verejné).
// V kóde je len SHA-256 odtlačok kódu so soľou.
// Zmena kódu pre NOVÝCH ľudí: vypočítať odtlačok (`node tools/pozvanka_hash.js NOVYKOD`), vložiť do HASH a nahrať. Tí, čo už vstúpili, ostanú prihlásení.
// Odhlásiť VŠETKÝCH (napr. unikol kód): okrem HASH zvýšiť EPOCH o 1; každý potom zadá nový kód. Ľudia, čo vstúpili skôr (uložený starý odtlačok), sa počítajú ako epocha 0.
(function (root) {
  const SALT = 'sp-pozvanka-v1:', HASH = '6d9743a6d87979b9c5c64d4108e20c2c9dc466dc96819f5eb1bfe9169c0cf070', KEY = 'pozvanka.v1', EPOCH = 0;
  // Čistý SHA-256 (rovnaký výsledok všade, aj bez crypto.subtle na http)
  function sha256(str) {
    const b = unescape(encodeURIComponent(str)), K = [], H = [];
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    let pc = 0; const isP = c => { for (let i = 2; i * i <= c; i++) if (c % i === 0) return false; return true; };
    const fr = x => ((x - Math.floor(x)) * 4294967296) | 0;
    for (let c = 2; pc < 64; c++) if (isP(c)) { if (pc < 8) H[pc] = fr(Math.pow(c, 1 / 2)); K[pc++] = fr(Math.pow(c, 1 / 3)); }
    const w = []; const l = b.length * 8; let s = b + '\x80'; while (s.length % 64 !== 56) s += '\0';
    for (let i = 0; i < s.length; i++) w[i >> 2] = (w[i >> 2] || 0) | (s.charCodeAt(i) << (24 - (i % 4) * 8));
    w[w.length] = (l / 4294967296) | 0; w[w.length] = l | 0;
    for (let j = 0; j < w.length;) {
      const v = w.slice(j, j += 16), o = H.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = v[i - 15], w2 = v[i - 2], a = o[0], e = o[4];
        const t1 = o[7] + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & o[5]) ^ (~e & o[6])) + K[i] + (v[i] = i < 16 ? v[i] : (v[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + v[i - 7] + (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & o[1]) ^ (a & o[2]) ^ (o[1] & o[2]));
        o.unshift((t1 + t2) | 0); o[4] = (o[4] + t1) | 0; o.pop();
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + o[i]) | 0;
    }
    return H.map(x => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
  }
  const norm = c => String(c == null ? '' : c).trim().toLowerCase();
  const hashOf = code => sha256(SALT + norm(code));
  const valid = code => hashOf(code) === HASH;
  // Čo sa uloží v telefóne po správnom kóde, a či uložená hodnota ešte stačí (pôvodná verzia ukladala priamo odtlačok = epocha 0)
  const grant = () => 'e' + EPOCH;
  const granted = v => { if (!v) return false; const m = /^e(\d+)$/.exec(String(v)); return (m ? Number(m[1]) : 0) >= EPOCH; };
  const api = { sha256, hashOf, valid, grant, granted, HASH, KEY, EPOCH };
  if (typeof module !== 'undefined') module.exports = api; else root.Pozvanka = api;
})(typeof self !== 'undefined' ? self : this);
