// Kupón autoškoly (starý test): kód = prvé písmená prvých štyroch otázok, k nemu 27 správnych odpovedí A/B/C.
// Údaje podľa tahákov od zadávateľa (PDF „Tahák – KUPÓN MÔJ“, 35 kupónov, 12/2026). Kód „KchVV“ z PDF sa zapisuje KChVV.
(function (root) {
  const DATA = {
  "DMVA": 'ACBABCBBCCACBACCBABABCACBBA',
  "ChAVV": 'CACCCBABCACBBAABBCBACBBBABC',
  "ChVOV": 'BCBCACCBBACAABCBACAACCACAAA',
  "HSVV": 'AABCBCABCABAACBCAABBACCCCAC',
  "KChVV": 'ABBBACBACBBBBBBBAABCABBBCAC',
  "MNVV": 'BBBCCCCBABBCCBBBCBABCACAACA',
  "NNNP": 'AABABBBAAACBBBBCAABBCCACCCA',
  "NDPV": 'BBBABAACABBABBBCCAACCABAABB',
  "EZPV": 'ACCBBABBBCCABCBCCAACBAABCBC',
  "PANA": 'BACCBBBABBBABCBBBACBBBABCBC',
  "HZVV": 'CBCCAAACABAAABAAABCBAABAACB',
  "MAAV": 'CCBBCCABBACCCBACABACAAAAACB',
  "ESVP": 'ACACACBACBBACCCBCACCBBACAAA',
  "NVVV": 'BACAABACABBCACCBABACACBCBAC',
  "ChPAV": 'ACBAABCAACABAABAABAABACBACB',
  "ChATV": 'CCBCCAACBBBACCCAACAACBBBACC',
  "VMVO": 'ACBCBAABCCACCCCBAACCCCABACA',
  "KZVV": 'ACBCAABCBCCCBACBCAABABBCCAA',
  "AMAV": 'AAAACABACBCBACBCCBCBCCBACCC',
  "KVVN": 'CACBAABCBAABBBACBCCCAACBCBB',
  "HZOV": 'CABBBABACABCAABBACBCACBCACB',
  "ChVVV": 'CAACBABBACABABACBABBCACBABC',
  "ZAVO": 'AABAAACBCCCBACBAACBCBCABABA',
  "DEVM": 'ACCAACBACAAABCBCABCCABCABBA',
  "KHAN": 'ACBACACBCABAACBBBCACCACBCCA',
  "KUOV": 'CCAAAABCCCBBABCBABAAAABCBCC',
  "KMVM": 'CAAACBCACCBBBBCACBBBBAABABC',
  "ZVAP": 'ACBABAACACBCABABBBBBCCCBACB',
  "KAVV": 'CABBCBABBCACCCBBAABCCCABACB',
  "NVPP": 'ACCBCCBBABBAAACCBACABACAABA',
  "VVVV": 'ACCBCBABCCCBCBBCCBACCBCCCCA',
  "ZVVN": 'BAABACBBCABCBBCBCAABBCBCAAC',
  "DAVV": 'CCBABCCCCACBCBABCCCACBCCCBB',
  "ZPVV": 'BCCAAACCBAAABCAACCACAABCCCA',
  "ChNVT": 'BAACABACABACCBBBBAABCBAAAAC'
  };
  // Skupiny odpovedí ako v tahaku: 7 + 8 + 8 + 4 = 27
  const GROUPS = [7, 8, 8, 4];
  function tokens(code) {   // „Ch“ je jedno písmeno
    const out = []; for (let i = 0; i < code.length; i++) { if (code[i] === 'C' && code[i + 1] === 'h') { out.push('Ch'); i++; } else out.push(code[i]); }
    return out;
  }
  const CODES = Object.keys(DATA).map(c => ({ code: c, tok: tokens(c), ans: DATA[c] }));
  // Kupóny, ktoré začínajú danými písmenami (prefix = pole písmen, napr. ['D','M'])
  function match(prefix) { return CODES.filter(c => prefix.every((p, i) => c.tok[i] === p)); }
  // Písmená, z ktorých sa dá vybrať ďalej (po zvolenom prefixe), zoradené, s počtom kupónov
  function options(prefix) {
    const m = match(prefix), i = prefix.length, o = {};
    m.forEach(c => { if (c.tok[i]) o[c.tok[i]] = (o[c.tok[i]] || 0) + 1; });
    return Object.keys(o).sort((a, b) => a.localeCompare(b, 'sk')).map(k => ({ letter: k, n: o[k] }));
  }
  function groups(ans) { const out = []; let p = 0; GROUPS.forEach(g => { out.push(ans.slice(p, p + g).split('')); p += g; }); return out; }
  const api = { DATA, CODES, GROUPS, tokens, match, options, groups };
  if (typeof module !== 'undefined') module.exports = api; else root.Kupon = api;
})(typeof self !== 'undefined' ? self : this);
