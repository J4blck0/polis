// Modul Domov: úvodná stránka (dátum a čas, dnešná a zajtrajšia služba, najbližšia lehota, sviatok, východ a západ slnka, veľké menu).
(function (root) {
  const DAYS = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
  const MONTHS = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
  const p2 = n => String(n).padStart(2, '0');
  const DAYMS = 86400000;

  // Poradové číslo dňa v roku (1. január = 1).
  const dayOfYear = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / DAYMS) + 1;
  // ISO číslo týždňa (týždeň začína pondelkom; týždeň 1 obsahuje 4. január).
  function isoWeek(y, m, d) {
    const t = new Date(Date.UTC(y, m, d)), wd = (t.getUTCDay() + 6) % 7;   // po = 0
    t.setUTCDate(t.getUTCDate() - wd + 3);                                  // štvrtok tohto týždňa
    const y1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((t - y1) / DAYMS - 3 + ((y1.getUTCDay() + 6) % 7)) / 7);
  }
  // Posun miestneho času voči UTC v hodinách: stredoeurópsky letný čas od poslednej nedele v marci do poslednej nedele v októbri.
  function lastSun(y, m) { const l = new Date(Date.UTC(y, m + 1, 0)); return l.getUTCDate() - l.getUTCDay(); }
  function utcOffset(y, m, d) {
    const a = Date.UTC(y, 2, lastSun(y, 2), 1), b = Date.UTC(y, 9, lastSun(y, 9), 1), t = Date.UTC(y, m, d, 12);
    return t >= a && t < b ? 2 : 1;
  }
  // Východ a západ slnka (algoritmus Almanac, presnosť na pár minút). Vráti minúty od polnoci miestneho času, null pri polárnom dni či noci.
  const rad = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
  function sunTimes(y, m, d, lat, lon) {
    const N = dayOfYear(y, m, d), lngH = lon / 15, off = utcOffset(y, m, d);
    const one = rising => {
      const t = N + ((rising ? 6 : 18) - lngH) / 24;
      const M = 0.9856 * t - 3.289;
      const L = mod(M + 1.916 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 282.634, 360);
      let RA = mod(Math.atan(0.91764 * Math.tan(L * rad)) / rad, 360);
      RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90; RA /= 15;
      const sinD = 0.39782 * Math.sin(L * rad), cosD = Math.cos(Math.asin(sinD));
      const cosH = (Math.cos(90.833 * rad) - sinD * Math.sin(lat * rad)) / (cosD * Math.cos(lat * rad));
      if (cosH > 1 || cosH < -1) return null;
      const H = (rising ? 360 - Math.acos(cosH) / rad : Math.acos(cosH) / rad) / 15;
      const UT = mod(H + RA - 0.06571 * t - 6.622 - lngH, 24);
      return Math.round(mod(UT + off, 24) * 60);
    };
    return { rise: one(true), set: one(false) };
  }
  const hm = min => `${Math.floor(min / 60)}:${p2(min % 60)}`;
  const dur = min => `${Math.floor(min / 60)} h ${p2(min % 60)} min`;
  const dniText = n => n === 0 ? 'dnes' : n === 1 ? 'zajtra' : n >= 2 && n <= 4 ? `o ${n} dni` : `o ${n} dní`;
  const LAT = 48.7, LON = 19.15;   // stred Slovenska (orientačne)

  // Nezaplatenka (bloková pokuta nezaplatená na mieste): vykonateľnosť 15 dní, DNES SA RÁTA AKO 1. DEŇ (zadávateľ).
  // Ak 15. deň vyjde na víkend alebo sviatok, posúva sa na najbližší pracovný deň.
  const NEZAPL_DNI = 15;
  function nezaplatenka(T, L) {
    let t = T + (NEZAPL_DNI - 1) * DAYMS;
    while (L.isOff(t)) t += DAYMS;
    return t;
  }
  const api = { nezaplatenka, dayOfYear, isoWeek, utcOffset, sunTimes, hm, dur, dniText, DAYS, MONTHS, LAT, LON };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ===== zobrazenie =====
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const TILES = [
    { m: 'sluzby', name: 'Plán služieb', desc: 'Kalendár a časy', icon: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>' },
    { m: 'lehoty', name: 'Lehoty', desc: 'Doručenky a spisy', icon: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>' },
    { m: 'zakony', name: 'Zákony', desc: 'Pokuty a sadzobník', icon: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>' },
    { m: 'kalk', name: 'Pomôcky', desc: 'Prevody a výpočty', icon: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>' }
  ];
  const MAIL = 'info@sluzobnapomocka.sk';
  let timer = null;

  // ctx: { go(modul), lehoty: pole uložených lehôt, Lehoty, Sluzby }
  api.render = function (view, esc, ctx) {
    clearInterval(timer);
    const L = ctx.Lehoty, S = ctx.Sluzby, now = new Date();
    const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
    const T = L.todayUTC(), isoOf = t => new Date(t).toISOString().slice(0, 10);

    const hol = L.holidayName(T), nh = L.nextHoliday(T + (hol ? DAYMS : 0));
    const nzT = nezaplatenka(T, L), nzShift = nzT !== T + (NEZAPL_DNI - 1) * DAYMS;
    const nzpCard = `<div class="dv-line"><b>Vykonateľnosť BP</b><span>${L.fmtD(nzT)}${L.fmt(nzT).split('.')[2]}<br><small>15 dní od dnes${nzShift ? ' · posun na pracovný deň' : ''}</small></span></div>`;
    const svc = off => { const e = S.getDay(isoOf(T + off * DAYMS)); return e && e.t ? S.label(e) : null; };
    const svcRow = (lab, v, off) => `<div class="dv-sv"><small>${lab}</small><b>${v ? esc(v) : '<span class="muted">nezadané</span>'}</b></div>`;

    // najbližšia otvorená lehota
    const open = (ctx.lehoty || []).map(x => { x = Object.assign({}, x, { kind: x.kind || 'doruc' }); return { x, end: L.endOf(x), closed: L.isClosed(x) }; })
      .filter(o => !o.closed).sort((a, b) => a.end - b.end);
    const near = open[0], left = near ? L.daysLeft(near.end, T) : 0;
    const lehotaCard = !open.length ? `<div class="dv-line"><b>Lehoty</b><span class="muted">žiadna otvorená</span></div>` :
      `<div class="dv-line"><b>Najbližšia lehota</b><span class="${left < 0 ? 'bad' : left <= 2 ? 'warn' : ''}">${esc(near.x.name || '')}<br><small>${L.fmtD(near.end)} · ${left < 0 ? `po lehote o ${-left} d` : dniText(left)}${open.length > 1 ? ` · otvorených ${open.length}` : ''}</small></span></div>`;

    const sun = sunTimes(y, mo, d, LAT, LON);
    const sunCard = sun.rise == null ? '' : `<div class="dv-line"><b>Slnko</b><span>vychádza ${hm(sun.rise)} · zapadá ${hm(sun.set)}<br><small>deň trvá ${dur(sun.set - sun.rise)} · orientačne</small></span></div>`;
    const mk = dt => `${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`, tom = new Date(y, mo, d + 1);
    const men = root.Meniny && root.Meniny[mk(now)], menT = root.Meniny && root.Meniny[mk(tom)];   // 29. 2. v kalendári nie je
    const menCard = men || menT ? `<div class="dv-line"><b>Meniny</b><span>${men ? esc(men) : '–'}${menT ? `<br><small>zajtra: ${esc(menT)}</small>` : ''}</span></div>` : '';

    // Kontakt: len odkaz mailto (bez servera a bez formulára); do správy ide len číslo verzie, žiadne dáta z appky
    const ver = typeof VERSION !== 'undefined' ? VERSION : '';
    const mailto = `mailto:${MAIL}?subject=${encodeURIComponent('Služobná pomôcka – nahlásenie problému')}&body=${encodeURIComponent(`Popíš, čo nefunguje (nepíš osobné údaje):\n\n\n\n---\nVerzia appky: ${ver}`)}`;
    view.innerHTML = `
      <div class="card dv-hero">
        <div class="dv-time" id="dvt">${p2(now.getHours())}:${p2(now.getMinutes())}<small id="dvs">${p2(now.getSeconds())}</small></div>
        <div class="dv-date">${DAYS[now.getDay()][0].toUpperCase() + DAYS[now.getDay()].slice(1)} ${d}. ${MONTHS[mo]} ${y}</div>
        <div class="dv-sub">${isoWeek(y, mo, d)}. týždeň (${isoWeek(y, mo, d) % 2 ? 'nepárny' : 'párny'}) · ${dayOfYear(y, mo, d)}. deň v roku${hol ? `<br><b class="hol">Sviatok: ${esc(hol)}</b>` : [0, 6].includes(now.getDay()) ? '<br>víkend' : ''}</div>
      </div>
      <div class="dv-tiles">${TILES.map(t => `<button class="card dv-tile" data-go="${t.m}">${ico(t.icon)}<b>${t.name}</b><small>${t.desc}</small></button>`).join('')}</div>
      <div class="card dv-info">
        <div class="dv-two">${svcRow('Dnes', svc(0))}${svcRow('Zajtra', svc(1))}</div>
        ${lehotaCard}
        ${nh ? `<div class="dv-line"><b>Najbližší sviatok</b><span>${esc(nh.name)}<br><small>${L.fmtD(nh.t)} · ${dniText(Math.round((nh.t - T) / DAYMS))}</small></span></div>` : ''}
        ${menCard}
        ${nzpCard}
        ${sunCard}
      </div>
      <div class="card dv-contact"><b>Nefunguje niečo? Máš nápad?</b>
        <p>Napíš na <a href="${mailto}">${MAIL}</a></p>
        <a class="btn sec" href="${mailto}">Napísať e-mail</a>
        <small>Do správy nepíš osobné údaje. Appka o tebe nič neodosiela.</small></div>`;
    view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => ctx.go(b.dataset.go));
    // živé hodiny; po zmene dňa sa stránka prekreslí
    timer = setInterval(() => {
      const t = document.getElementById('dvt'); if (!t) { clearInterval(timer); return; }
      const n = new Date(); t.firstChild.nodeValue = `${p2(n.getHours())}:${p2(n.getMinutes())}`; document.getElementById('dvs').textContent = p2(n.getSeconds());
      if (n.getDate() !== d) api.render(view, esc, ctx);
    }, 1000);
  };
  api.stop = () => clearInterval(timer);

  root.Domov = api;
})(typeof self !== 'undefined' ? self : this);
