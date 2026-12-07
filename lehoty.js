// Logika lehôt (čistá, bez DOM) – použiteľná v prehliadači aj v Node na testy.
(function (root) {
  const DAY = 86400000;
  const d0 = (y, m, d) => new Date(Date.UTC(y, m, d));

  function easter(y) { // Gregoriánsky algoritmus
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return d0(y, mo - 1, da);
  }

  // Dni pracovného pokoja v SR (štátne sviatky a dni pracovného pokoja)
  function holidays(y) {
    const fixed = [[0,1],[0,6],[4,1],[4,8],[6,5],[7,29],[8,15],[10,1],[10,17],[11,24],[11,25],[11,26]];
    const set = new Set(fixed.map(([m, d]) => d0(y, m, d).getTime()));
    const e = easter(y);
    set.add(e.getTime() - 2 * DAY); // Veľký piatok
    set.add(e.getTime() + 1 * DAY); // Veľkonočný pondelok
    return set;
  }

  // Názvy dní pracovného pokoja (pre úvodnú stránku).
  const HNAMES = { '0-1': 'Deň vzniku Slovenskej republiky', '0-6': 'Zjavenie Pána (Traja králi)', '4-1': 'Sviatok práce', '4-8': 'Deň víťazstva nad fašizmom',
    '6-5': 'Sviatok svätého Cyrila a Metoda', '7-29': 'Výročie SNP', '8-15': 'Sviatok Panny Márie Sedembolestnej', '10-1': 'Sviatok všetkých svätých',
    '10-17': 'Deň boja za slobodu a demokraciu', '11-24': 'Štedrý deň', '11-25': 'Prvý sviatok vianočný', '11-26': 'Druhý sviatok vianočný' };
  function holidayName(t) {
    const x = new Date(t), y = x.getUTCFullYear();
    if (!holidays(y).has(t)) return null;
    const e = easter(y).getTime();
    if (t === e - 2 * DAY) return 'Veľký piatok';
    if (t === e + DAY) return 'Veľkonočný pondelok';
    return HNAMES[x.getUTCMonth() + '-' + x.getUTCDate()] || null;
  }
  // Najbližší deň pracovného pokoja od fromT (vrátane); { t, name }.
  function nextHoliday(fromT) {
    for (let t = fromT, i = 0; i < 400; t += DAY, i++) { const n = holidayName(t); if (n) return { t, name: n }; }
    return null;
  }

  function isOff(t) {
    const dt = new Date(t), wd = dt.getUTCDay();
    return wd === 0 || wd === 6 || holidays(dt.getUTCFullYear()).has(t);
  }

  function parse(s) { const [y, m, d] = s.split('-').map(Number); return d0(y, m - 1, d).getTime(); }
  function fmt(t) { const x = new Date(t); return `${x.getUTCDate()}.${x.getUTCMonth() + 1}.${x.getUTCFullYear()}`; }

  // STARÁ funkcia (už sa nepoužíva, ostáva pre test.js): deň doručenia sa nezapočítava, posun na pracovný deň.
  // Lehota v dňoch / týždňoch / mesiacoch. Ak koniec padne na deň pokoja, posúva sa na najbližší pracovný deň.
  function deadline(deliveredISO, amount, unit) {
    const start = parse(deliveredISO);
    let end;
    if (unit === 'mesiace') {
      const x = new Date(start);
      let y = x.getUTCFullYear(), m = x.getUTCMonth() + amount, d = x.getUTCDate();
      y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
      const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      end = d0(y, m, Math.min(d, last)).getTime(); // ak chýba deň v mesiaci, posledný deň mesiaca
    } else {
      end = start + amount * (unit === 'týždne' ? 7 : 1) * DAY;
    }
    let shifted = false;
    while (isOff(end)) { end += DAY; shifted = true; }
    return { end, shifted };
  }

  function daysLeft(endT, todayT) { return Math.round((endT - todayT) / DAY); }
  function todayUTC() { const n = new Date(); return d0(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); }

  function isHoliday(t) { return holidays(new Date(t).getUTCFullYear()).has(t); }

  // Koniec lehoty bez posunu na pracovný deň (zadávateľ: „do 14 dní je do 14 dní“; rozhoduje posledná služba).
  // Deň pridelenia SA RÁTA ako 1. deň lehoty (zadávateľ): pridelené 1.12. + 14 dní = koniec 14.12.
  function calEnd(dateISO, amount, unit) {
    const start = parse(dateISO);
    if (unit === 'mesiace') {
      const x = new Date(start); let y = x.getUTCFullYear(), m = x.getUTCMonth() + amount;
      y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
      return d0(y, m, Math.min(x.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())).getTime() - DAY;
    }
    return start + (amount * (unit === 'týždne' ? 7 : 1) - 1) * DAY;
  }

  // Koniec lehoty položky. Doručenka: mode 'dni' | 'obratom' | 'datum'. Spis: 30 dní od pridelenia, alebo posledné predĺženie.
  function endOf(x) {
    if (x.kind === 'spisy') {
      if (x.ext && x.ext.length) return parse(x.ext[x.ext.length - 1].to);
      return calEnd(x.date, x.amount || 30, x.unit || 'dni');
    }
    if (x.mode === 'obratom') return parse(x.date);
    if (x.mode === 'datum') return parse(x.until);
    return calEnd(x.date, x.amount, x.unit || 'dni');
  }

  // Stav doručenky: 'vyb' (vybavujem), 'dor' (doručená), 'ned' (nedoručená). Staré záznamy mali len done.
  function stateOf(x) { return x.st || (x.done ? 'dor' : 'vyb'); }
  function isClosed(x) { return x.kind === 'spisy' ? !!x.done : stateOf(x) !== 'vyb'; }

  // Typy služieb, počas ktorých sa dá vybaviť doručenka / spis.
  const WORK = ['D', 'N', '8', 'NC'];
  const isWork = (getDay, t) => { const e = getDay(new Date(t).toISOString().slice(0, 10)); return !!(e && WORK.includes(e.t)); };
  // Posledná služba v intervale [fromT, endT] (od konca dozadu); null ak žiadna.
  function lastWork(endT, fromT, getDay) {
    for (let t = endT; t >= fromT; t -= DAY) if (isWork(getDay, t)) return t;
    return null;
  }
  // Posledná DENNÁ služba v intervale [fromT, endT]; null ak žiadna.
  // (zadávateľ: ak posledná služba pred koncom nie je denná, ukázať aj poslednú dennú.)
  function lastDay(endT, fromT, getDay) {
    for (let t = endT; t >= fromT; t -= DAY) { const e = getDay(new Date(t).toISOString().slice(0, 10)); if (e && e.t === 'D') return t; }
    return null;
  }
  const typeAt = (getDay, t) => { const e = getDay(new Date(t).toISOString().slice(0, 10)); return e ? e.t : null; };
  // Najbližšia služba od fromT (max. 62 dní dopredu); null ak žiadna.
  function nextWork(fromT, getDay) {
    for (let t = fromT, i = 0; i < 62; t += DAY, i++) if (isWork(getDay, t)) return t;
    return null;
  }
  const WDS = ['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'];
  function fmtD(t) { const x = new Date(t); return `${WDS[x.getUTCDay()]} ${x.getUTCDate()}.${x.getUTCMonth() + 1}.`; }

  const api = { holidayName, nextHoliday, isHoliday, deadline, daysLeft, todayUTC, fmt, fmtD, parse, isOff, easter, calEnd, endOf, stateOf, isClosed, lastWork, lastDay, typeAt, nextWork, WORK };
  if (typeof module !== 'undefined') module.exports = api; else root.Lehoty = api;
})(typeof self !== 'undefined' ? self : this);
