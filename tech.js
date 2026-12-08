// Technický test (autoškola, starý test): 5 testov po 27 správnych odpovedí A/B/C.
// Údaje z fotky tahaku od zadávateľa (12/2026). Fotka je tlačená a miestami nečitateľná; zadávateľ prepis skontroloval a potvrdil,
// že odpovede sú správne. Ak by sa niektorá znova spochybnila, zapíš ju do UNCERTAIN (zobrazí sa čiarkovane).
(function (root) {
  const DATA = {
  1: 'CBCCAAACABAAABAAABCBAABAACB',
  2: 'CCBBCCABBACCCBACABACAAAAACB',
  3: 'ACACACBACBBACCCBCACCBBACAAA',
  4: 'BACAABACABBCACCBABACACBCBAC',
  5: 'ACBAABCAACABAABAABAABACBACB'
  };
  const UNCERTAIN = {};   // číslo testu -> čísla otázok s neistým čítaním; zadávateľ celý prepis skontroloval podľa originálu (12/2026), preto prázdne
  const TESTS = Object.keys(DATA).map(Number);
  const answers = n => (DATA[n] || '').split('');
  const uncertain = (n, q) => (UNCERTAIN[n] || []).indexOf(q) >= 0;
  const api = { DATA, UNCERTAIN, TESTS, answers, uncertain };
  if (typeof module !== 'undefined') module.exports = api; else root.Tech = api;
})(typeof self !== 'undefined' ? self : this);
