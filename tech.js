// Technický test (autoškola, starý test): 5 testov po 27 správnych odpovedí A/B/C.
// Údaje z fotky tahaku od zadávateľa (12/2026). Fotka je tlačená a miestami nečitateľná, preto je v UNCERTAIN zoznam odpovedí,
// pri ktorých si čítanie nie je isté (rozmazané písmeno C/G alebo preškrtnutý a prepísaný údaj). Treba ich skontrolovať podľa originálu.
(function (root) {
  const DATA = {
  1: 'CBCCAAACABAAABAAABCBAABAACB',
  2: 'CCBBCCABBACCCBACABACAAAAACB',
  3: 'ACACACBACBBACCCBCACCBBACAAA',
  4: 'BACAABACABBCACCBABACACBCBAC',
  5: 'ACBAABCAACABAABAABAABACBACB'
  };
  const UNCERTAIN = {3: [6, 13, 14, 15, 19, 20], 4: [1, 22, 24, 27]};   // číslo testu -> čísla otázok
  const TESTS = Object.keys(DATA).map(Number);
  const answers = n => (DATA[n] || '').split('');
  const uncertain = (n, q) => (UNCERTAIN[n] || []).indexOf(q) >= 0;
  const api = { DATA, UNCERTAIN, TESTS, answers, uncertain };
  if (typeof module !== 'undefined') module.exports = api; else root.Tech = api;
})(typeof self !== 'undefined' ? self : this);
