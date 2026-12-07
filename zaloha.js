// Záloha a obnova dát appky (čistá logika, testovateľná v Node).
// Záloha = JSON so všetkými kľúčmi dát appky (bez PIN-u). Dáta nikam neodchádzajú; súbor si ukladá používateľ.
(function (root) {
  const APP = 'sluzobna-pomocka', FMT = 1;
  const LAST = 'zaloha.last.v1';   // kedy bola posledná záloha (ISO dátum)

  // get(k) vráti surový reťazec z úložiska alebo null.
  function make(get, keys, nowISO) {
    const data = {};
    keys.forEach(k => { const v = get(k); if (v != null) data[k] = v; });
    return JSON.stringify({ app: APP, format: FMT, created: nowISO, data }, null, 1);
  }

  // Overí text zálohy. Vráti { ok, data, created, count } alebo { ok:false, err }.
  function parse(text, allowed) {
    let o;
    try { o = JSON.parse(String(text || '').trim()); } catch (e) { return { ok: false, err: 'Toto nie je súbor zálohy (neplatný formát).' }; }
    if (!o || o.app !== APP || typeof o.data !== 'object' || !o.data) return { ok: false, err: 'Toto nie je záloha Služobnej pomôcky.' };
    if (o.format > FMT) return { ok: false, err: 'Záloha je z novšej verzie appky. Najprv aktualizuj appku.' };
    const data = {};
    for (const k of Object.keys(o.data)) {
      if (!allowed.includes(k)) continue;              // cudzie kľúče (a PIN) sa ignorujú
      const v = o.data[k];
      if (typeof v !== 'string') return { ok: false, err: 'Záloha je poškodená.' };
      try { JSON.parse(v); } catch (e) { return { ok: false, err: 'Záloha je poškodená.' }; }
      data[k] = v;
    }
    return { ok: true, data, created: o.created || '', count: Object.keys(data).length };
  }

  // Obnova nahradí všetky dáta appky obsahom zálohy (kľúče, ktoré v zálohe nie sú, sa zmažú).
  function restore(set, del, allowed, data) {
    allowed.forEach(k => { if (k in data) set(k, data[k]); else del(k); });
  }

  // Koľko dní od poslednej zálohy (null = nikdy).
  function daysSince(lastISO, todayISO) {
    if (!lastISO) return null;
    return Math.round((Date.parse(todayISO.slice(0, 10)) - Date.parse(lastISO.slice(0, 10))) / 86400000);
  }

  const fileName = nowISO => `sluzobna-pomocka-zaloha-${nowISO.slice(0, 10)}.json`;
  const api = { APP, LAST, make, parse, restore, daysSince, fileName };
  if (typeof module !== 'undefined') module.exports = api; else root.Zaloha = api;
})(typeof self !== 'undefined' ? self : this);
