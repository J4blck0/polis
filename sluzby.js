// Modul Plán služieb: mesačný kalendár, plánovanie deň po dni cez vyskakovacie okno.
// Okno dňa: Denná, Nočná, 8-hodinová, Voľno, Iné (Dovolenka, PN, Rehabilitácia, Služobné voľno, OČR).
// 8-hodinová sa vždy pýta na druh: Streľby, Telesná, Administratíva, Iné (vlastný text).
(function (root) {
  const TYPES = [
    { id: 'D', code: 'D', name: 'Denná', c: '#f2b01e', fg: '#222' },
    { id: 'N', code: 'N', name: 'Nočná', c: '#3f51b5', fg: '#fff' },
    { id: '8', code: '8', name: '8-hodinová', c: '#00a0a0', fg: '#fff' },
    { id: 'V', code: 'V', name: 'Voľno', c: '#2e9e5b', fg: '#fff' },
    { id: 'DOV', code: 'DOV', name: 'Dovolenka', c: '#5c9ded', fg: '#fff' },
    { id: 'PN', code: 'PN', name: 'PN', c: '#d9534f', fg: '#fff' },
    { id: 'RE', code: 'RE', name: 'Rehabilitácia', c: '#8d6e63', fg: '#fff' },
    { id: 'SV', code: 'SV', name: 'Služobné voľno', c: '#6d8f2f', fg: '#fff' },
    { id: 'OCR', code: 'OČR', name: 'OČR', c: '#c2407e', fg: '#fff' },
    // staré typy (už sa neponúkajú; S/T/A sa pri načítaní menia na 8-hodinovú)
    { id: 'NC', code: 'NČ', name: 'Nadčas', c: '#e67e22', fg: '#fff', old: true }
  ];
  const MAIN = ['D', 'N', '8', 'V'];
  const OTHER = ['DOV', 'PN', 'RE', 'SV', 'OCR'];
  const SUB8 = [{ id: 'S', name: 'Streľby' }, { id: 'T', name: 'Telesná' }, { id: 'A', name: 'Administratíva' }, { id: 'X', name: 'Iné' }];
  // Základné časy služieb (len typy s časom).
  const DEF_TIME = { D: ['07:00', '19:00'], N: ['19:00', '07:00'], '8': ['07:30', '15:30'] };
  const hasTime = t => !!DEF_TIME[t];
  // Predvolený čas typu: vlastný (uložený používateľom) alebo základný. defs = { D: ['06:00','18:00'], … }
  const okT = v => typeof v === 'string' && /^\d\d:\d\d$/.test(v);
  const defTime = (t, defs) => { const d = defs && defs[t]; return DEF_TIME[t] && Array.isArray(d) && okT(d[0]) && okT(d[1]) ? [d[0], d[1]] : DEF_TIME[t]; };
  // Uloží (alebo pri základnom čase zruší) vlastný predvolený čas typu.
  function setDefTime(defs, t, from, to) {
    if (!DEF_TIME[t] || !okT(from) || !okT(to)) return defs;
    if (from === DEF_TIME[t][0] && to === DEF_TIME[t][1]) delete defs[t]; else defs[t] = [from, to];
    return defs;
  }

  const MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
  const WD = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
  const WDLONG = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
  const p2 = n => String(n).padStart(2, '0');
  const iso = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`;
  const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const typeOf = id => TYPES.find(t => t.id === id) || { id, code: id, name: id, c: '#999', fg: '#fff' };

  // Mriežka mesiaca, týždeň začína pondelkom; prázdne bunky = null.
  function monthGrid(y, m) {
    const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
    const cells = Array(first).fill(null);
    for (let d = 1; d <= daysIn(y, m); d++) cells.push(iso(y, m, d));
    while (cells.length % 7) cells.push(null);
    return cells;
  }

  // Staré záznamy: Streľby/Telesná/Administratíva boli samostatné typy -> 8-hodinová s druhom.
  function migrate(data) {
    Object.keys(data).forEach(k => {
      const e = data[k];
      if (e && (e.t === 'S' || e.t === 'T' || e.t === 'A')) { e.sub = e.t; e.t = '8'; }
      if (e && e.sub === 'X' && e.subTxt && e.n === undefined) e.n = e.subTxt;   // vlastný druh 8-hodinovej je aj poznámka v kalendári
      if (e && DEF_TIME[e.t] && !(e.from && e.to)) [e.from, e.to] = DEF_TIME[e.t];   // čas má byť pod každou službou
    });
    return data;
  }

  const subName = e => { const s = SUB8.find(x => x.id === e.sub); return !s ? '' : s.id === 'X' ? (e.subTxt || 'Iné') : s.name; };
  // Krátky kód do bunky kalendára.
  const code = e => e.t === '8' && e.sub && e.sub !== 'X' ? '8' + e.sub : typeOf(e.t).code;
  // Celý popis dňa (napr. „8-hodinová – Streľby 07:30–15:30“).
  const label = e => !e || !e.t ? 'nezadané' : `${typeOf(e.t).name}${e.t === '8' && e.sub ? ' – ' + subName(e) : ''}${e.from && e.to ? ` ${e.from}–${e.to}` : ''}`;

  function summary(data, y, m) {
    const prefix = `${y}-${p2(m + 1)}-`, out = { counts: {}, sub8: {}, overtime: 0 };
    Object.keys(data).filter(k => k.startsWith(prefix)).forEach(k => {
      const e = data[k];
      if (e.t) out.counts[e.t] = (out.counts[e.t] || 0) + 1;
      if (e.t === '8') { const n = e.sub ? subName(e) : 'bez druhu'; out.sub8[n] = (out.sub8[n] || 0) + 1; }
      if (e.ot > 0) out.overtime += e.ot;
    });
    return out;
  }

  function setDay(data, key, patch) {
    const e = Object.assign({}, data[key] || {}, patch);
    Object.keys(e).forEach(k => { if (e[k] === undefined) delete e[k]; });
    if (!e.t && !(e.ot > 0) && !e.n) delete data[key]; else data[key] = e;
    return data;
  }
  // Nastaví typ dňa. Čas: ak deň už mal rovnaký typ s časom, ostane; inak základný čas typu. Nadčas a poznámka ostávajú.
  function setType(data, key, t, extra, defs) {
    const old = data[key] || {};
    let from = '', to = '';
    if (hasTime(t)) [from, to] = old.t === t && old.from && old.to ? [old.from, old.to] : defTime(t, defs);
    const patch = { t, from, to, sub: undefined, subTxt: undefined };
    if (t === '8' && extra) { patch.sub = extra.sub; patch.subTxt = extra.sub === 'X' ? (extra.subTxt || '').trim() || undefined : undefined; }
    // Vlastný text pri „8-hodinová → Iné“ sa uloží aj ako poznámka (je vidno v kalendári); pri zmene druhu zmizne s ním.
    if (patch.subTxt) patch.n = patch.subTxt; else if (old.subTxt && old.n === old.subTxt) patch.n = undefined;
    return setDay(data, key, patch);
  }
  function setTime(data, key, from, to) { return setDay(data, key, { from, to }); }

  // Hromadné mazanie: odstráni dni a vráti ich pôvodné záznamy (na „Vrátiť späť“).
  function removeDays(data, keys) { const gone = {}; keys.forEach(k => { if (data[k]) { gone[k] = data[k]; delete data[k]; } }); return gone; }
  function restoreDays(data, gone) { Object.keys(gone).forEach(k => { data[k] = gone[k]; }); return data; }
  // Dni mesiaca, ktoré majú čo mazať (služba, nadčas alebo poznámka).
  function filledDays(data, y, m) { const p = `${y}-${p2(m + 1)}-`; return Object.keys(data).filter(k => k.startsWith(p) && data[k] && (data[k].t || data[k].ot > 0 || data[k].n)).sort(); }

  // Prvý deň mesiaca bez služby (na pokračovanie plánovania); ak sú všetky vyplnené, prvý deň.
  function firstEmptyDay(data, y, m) {
    for (let d = 1; d <= daysIn(y, m); d++) { const e = data[iso(y, m, d)]; if (!e || !e.t) return iso(y, m, d); }
    return iso(y, m, 1);
  }
  // Posun o deň v rámci mesiaca; mimo mesiac vráti null.
  function stepDay(key, delta) {
    const y = +key.slice(0, 4), m = +key.slice(5, 7) - 1, d = +key.slice(8) + delta;
    return d < 1 || d > daysIn(y, m) ? null : iso(y, m, d);
  }
  // Časy na rýchly výber pre typ: základný + vlastný predvolený + staršie uložené (bez duplicít).
  function timesFor(t, custom, defs) {
    const out = hasTime(t) ? [DEF_TIME[t]] : [];
    if (hasTime(t)) { const d = defTime(t, defs); if (!out.some(x => x[0] === d[0] && x[1] === d[1])) out.push(d); }
    (custom || []).filter(c => c.t === t).forEach(c => { if (!out.some(x => x[0] === c.from && x[1] === c.to)) out.push([c.from, c.to]); });
    return out;
  }

  const api = { TYPES, MAIN, OTHER, SUB8, DEF_TIME, defTime, setDefTime, monthGrid, migrate, summary, setDay, setType, setTime, removeDays, restoreDays, filledDays, firstEmptyDay, stepDay, timesFor, label, code, iso };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ===== zobrazenie =====
  const KEY = 'sluzby.v1', PK = 'sluzby.pre.v1', DK = 'sluzby.def.v1';
  let mem = {};
  const jget = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const load = () => migrate(jget(KEY, null) || mem);
  const save = d => { mem = d; jset(KEY, d); };
  const now = new Date();
  // pop = { k: deň, wiz: plánovanie mesiaca, step: '' | 'other' | '8', panel: '' | 'time' | 'extra', sub8: vybraný druh pri „Iné“ }
  const S = { y: now.getFullYear(), m: now.getMonth(), pop: null, del: null, undo: null };   // del = { sel: [kľúče] } v režime hromadného mazania; undo = { gone, n, timer }
  let ASK = null;
  api.getDay = key => load()[key] || null;   // pre lehoty
  api.lastPlanned = () => { const d = load(); return Object.keys(d).filter(k => d[k].t).sort().pop() || null; };
  api.KEYS = [KEY, PK, DK];                       // všetky kľúče modulu (na úplné zmazanie dát)
  api.reset = () => { mem = {}; S.pop = null; S.del = null; S.undo = null; };

  const pill = (e, big) => { const t = typeOf(e.t); return `<b style="background:${t.c};color:${t.fg}">${code(e)}${e.from && e.to ? `<small>${e.from}<br>${e.to}</small>` : ''}</b>`; };

  api.render = function (view, esc, ask) {
    if (ask) ASK = ask;
    const data = load();
    const todayKey = iso(now.getFullYear(), now.getMonth(), now.getDate());
    const cells = monthGrid(S.y, S.m), sum = summary(data, S.y, S.m);
    const monthKey = `${S.y}-${p2(S.m + 1)}`;
    const filled = Object.keys(data).some(k => k.startsWith(monthKey + '-') && data[k].t);

    const cell = k => {
      if (!k) return '<div class="sc empty"></div>';
      const e = data[k] || {}, d = +k.slice(8);
      const t0 = Date.UTC(S.y, S.m, d), off = Lehoty.isOff(t0), hol = Lehoty.isHoliday(t0);
      return `<button class="sc ${k === todayKey ? 'today' : ''} ${S.pop && S.pop.k === k ? 'sel' : ''} ${S.del && S.del.sel.includes(k) ? 'pick' : ''}" data-d="${k}" title="${esc(label(e) + (e.n && e.n !== e.subTxt ? ' · ' + e.n : ''))}">
        <i class="${hol ? 'hol' : off ? 'we' : ''}">${d}</i>
        ${e.n ? `<u>${esc(e.n)}</u>` : ''}
        ${e.t ? pill(e) : '<b class="none"></b>'}</button>`;
    };
    const sub8 = Object.keys(sum.sub8).map(n => `${esc(n)} ${sum.sub8[n]}`).join(', ');

    view.innerHTML = `
    <div class="mh"><button class="btn sm" id="pm" aria-label="Predchádzajúci mesiac">◀</button><b>${MONTHS[S.m]} ${S.y}</b><button class="btn sm" id="nm" aria-label="Ďalší mesiac">▶</button><button class="btn sm" id="tm">Dnes</button></div>
    <div class="cal">${WD.map(w => `<div class="wd">${w}</div>`).join('')}${cells.map(cell).join('')}</div>
    ${S.del ? delBar(data) : `<div class="row wizrow"><button class="btn" id="wiz">${filled ? '▶ Doplniť mesiac deň po dni' : '▶ Naplánovať mesiac deň po dni'}</button><button class="btn" id="dmode" style="flex:none" ${filled ? '' : 'disabled'}>🗑 Vymazať</button></div>`}
    <div class="card"><b>Súhrn: ${MONTHS[S.m]}</b><div class="sumg">${TYPES.filter(t => sum.counts[t.id]).map(t => `<span><i style="background:${t.c}"></i>${t.name}: <b>${sum.counts[t.id]}</b>${t.id === '8' && sub8 ? ` <small>(${sub8})</small>` : ''}</span>`).join('') || '<small>Zatiaľ nič naplánované.</small>'}</div></div>
    ${S.pop ? sheet(data, esc) : ''}
    ${S.undo ? `<div class="snack" id="undo"><span>Vymazané: ${S.undo.n}</span><button id="undob">Vrátiť späť</button></div>` : ''}`;

    const go = n => { S.m += n; if (S.m < 0) { S.m = 11; S.y--; } if (S.m > 11) { S.m = 0; S.y++; } S.pop = null; S.del = null; api.render(view, esc); };
    document.getElementById('pm').onclick = () => go(-1);
    document.getElementById('nm').onclick = () => go(1);
    document.getElementById('tm').onclick = () => { S.y = now.getFullYear(); S.m = now.getMonth(); S.pop = pop(todayKey, false); api.render(view, esc); };
    const rer = () => api.render(view, esc), $ = id => document.getElementById(id);
    const wiz = $('wiz'); if (wiz) wiz.onclick = () => { S.pop = pop(firstEmptyDay(data, S.y, S.m), true); rer(); };
    const dm = $('dmode'); if (dm) dm.onclick = () => { S.del = { sel: [] }; S.pop = null; rer(); };
    if (S.del) {
      const all = filledDays(data, S.y, S.m);
      $('dall').onclick = () => { S.del.sel = S.del.sel.length === all.length ? [] : all.slice(); rer(); };
      $('dcancel').onclick = () => { S.del = null; rer(); };
      $('dgo').onclick = async () => {
        const sel = S.del.sel.filter(k => data[k]), n = sel.length;
        if (!n) return;
        const q = `Vymazať ${n} ${n === 1 ? 'označenú službu' : n < 5 ? 'označené služby' : 'označených služieb'}?`;
        if (!(ASK ? await ASK(q, 'Vymazať') : confirm(q))) return;
        const d = load(), gone = removeDays(d, sel); save(d);
        if (S.undo && S.undo.timer) clearTimeout(S.undo.timer);
        S.undo = { gone, n, timer: setTimeout(() => { S.undo = null; const el = document.getElementById('undo'); if (el) el.remove(); }, 8000) };
        S.del = null; rer();
      };
    }
    const ub = $('undob'); if (ub) ub.onclick = () => { clearTimeout(S.undo.timer); save(restoreDays(load(), S.undo.gone)); S.undo = null; rer(); };
    view.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const k = b.dataset.d;
      if (S.del) { if (data[k] && filledDays(data, S.y, S.m).includes(k)) { const i = S.del.sel.indexOf(k); if (i < 0) S.del.sel.push(k); else S.del.sel.splice(i, 1); rer(); } return; }
      S.pop = pop(k, false); rer();
    });
    if (S.pop) bindSheet(view, esc);
  };
  const pop = (k, wiz) => ({ k, wiz, step: '', panel: '', sub8: '' });

  function delBar(data) {
    const all = filledDays(data, S.y, S.m), n = S.del.sel.length;
    return `<div class="card delbar"><b>Označ služby, ktoré chceš vymazať</b><p class="note" style="margin:4px 0 8px">Ťukni na dni v kalendári. Označené: <b>${n}</b> z ${all.length}.</p>
      <div class="row"><button class="btn sm" id="dall">${n === all.length ? 'Zrušiť označenie' : 'Označiť všetko'}</button><button class="btn sm danger" id="dgo" ${n ? '' : 'disabled'}>Vymazať (${n})</button><button class="btn sm" id="dcancel">Zrušiť</button></div></div>`;
  }

  function tbtn(t, attr, small, cur) {
    const x = typeOf(t);
    return `<button class="pbtn ${cur ? 'cur' : ''}" ${attr} style="background:${x.c};color:${x.fg}">${x.name}${small ? `<small>${small}</small>` : ''}</button>`;
  }

  function sheet(data, esc) {
    const P = S.pop, k = P.k, e = data[k] || {}, dt = new Date(k + 'T00:00:00Z'), d = +k.slice(8), n = daysIn(S.y, S.m);
    const custom = jget(PK, []), defs = jget(DK, {});
    const timeOf = t => e.t === t && e.from && e.to ? `${e.from}–${e.to}` : DEF_TIME[t] ? defTime(t, defs).join('–') : '';
    let body;
    if (P.step === '8') {
      body = `<p class="sq">8-hodinová – o čo ide?</p>
      <div class="pgrid">${SUB8.map(s => `<button class="pbtn alt ${(e.t === '8' && e.sub === s.id) || P.sub8 === s.id ? 'cur' : ''}" data-s8="${s.id}">${s.name}</button>`).join('')}</div>
      ${P.sub8 === 'X' ? `<div class="row"><input id="s8t" maxlength="30" placeholder="napr. školenie" value="${esc(e.t === '8' && e.sub === 'X' ? e.subTxt || '' : '')}"><button class="btn sm pri" id="s8ok" style="flex:none">OK</button></div>` : ''}
      <button class="btn sm wide" id="bk8">‹ Späť na výber služby</button>`;
    } else {
      body = `<div class="pgrid">
        ${MAIN.map(t => tbtn(t, `data-t="${t}"`, timeOf(t), e.t === t)).join('')}
        <button class="pbtn other ${OTHER.includes(e.t) ? 'cur' : ''}" id="oth">Iné ${P.step === 'other' ? '▴' : '▾'}${OTHER.includes(e.t) ? `<small>${typeOf(e.t).name}</small>` : ''}</button>
      </div>
      ${P.step === 'other' ? `<div class="pgrid sub">${OTHER.map(t => tbtn(t, `data-t="${t}"`, '', e.t === t)).join('')}</div>` : ''}`;
    }
    const tools = `<div class="row tools2">
        <button class="btn sm ${P.panel === 'time' ? 'pri' : ''}" id="ptime" ${hasTime(e.t) ? '' : 'disabled'}>🕒 Zmeniť čas</button>
        <button class="btn sm ${P.panel === 'extra' ? 'pri' : ''}" id="pextra">📝 Poznámka</button></div>`;
    const panel = P.panel === 'time' && hasTime(e.t) ? `<div class="mre">
        <div class="chips">${timesFor(e.t, custom, defs).map(([f, t], i) => `<button data-tm="${f}|${t}" class="${e.from === f && e.to === t ? 'on' : ''}">${f}–${t}</button>`).join('')}</div>
        <div class="row"><div><label for="tf">Od</label><input id="tf" type="time" value="${e.from || ''}"></div><div><label for="tt">Do</label><input id="tt" type="time" value="${e.to || ''}"></div></div>
        <label class="chk"><input type="checkbox" id="sp"> Nastaviť ako predvolený čas pre ${typeOf(e.t).name}</label>
        <button class="btn" id="usetime">Použiť čas</button>
        ${Object.keys(defs).length ? `<button class="btn sm wide" id="rsttime">↺ Vrátiť pôvodné časy (${Object.keys(DEF_TIME).map(t => `${typeOf(t).code} ${DEF_TIME[t].join('–')}`).join(', ')})</button>` : ''}</div>`
      : P.panel === 'extra' ? `<div class="mre">
        <label for="nt">Poznámka (krátka sa zobrazí v kalendári, napr. DBA)</label><input id="nt" maxlength="80" value="${esc(e.n || '')}">
        <button class="btn" id="useextra">Uložiť</button></div>` : '';
    return `<div class="modal" id="md"><div class="sheet">
      <div class="shh"><b>${WDLONG[dt.getUTCDay()]} ${d}. ${S.m + 1}. ${S.y}</b><button class="icon" id="sx" aria-label="Zavrieť">✕</button></div>
      ${P.wiz ? `<div class="pbar"><i style="width:${Math.round(d / n * 100)}%"></i></div><p class="note" style="margin:4px 0">Deň ${d} z ${n}</p>` : ''}
      <p class="note" style="margin:2px 0 8px">Teraz: <b>${esc(label(e))}</b>${e.n && e.n !== e.subTxt ? ` · ${esc(e.n)}` : ''}</p>
      ${body}${P.step === '8' ? '' : tools + panel}
      <div class="row foot">${P.wiz ? '<button class="btn sm" id="bk">◀ Späť</button><button class="btn sm" id="sk">Preskočiť ▶</button>' : ''}<button class="btn sm" id="clr">Vymazať deň</button></div>
    </div></div>`;
  }

  // Pri plánovaní deň po dni ostane „Iné“ rozbalené aj na ďalšom dni, kým ho používateľ sám nezavrie (dovolenka na viac dní).
  const nextPop = (nx) => Object.assign(pop(nx, true), { step: S.pop.step === 'other' ? 'other' : '' });
  function advance(view, esc) {
    if (S.pop.wiz) { const nx = stepDay(S.pop.k, 1); S.pop = nx ? nextPop(nx) : null; } else S.pop = null;
    api.render(view, esc);
  }

  function bindSheet(view, esc) {
    const P = S.pop, k = P.k, md = document.getElementById('md'), $ = id => document.getElementById(id);
    const rer = () => api.render(view, esc), on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    md.onclick = ev => { if (ev.target === md) { S.pop = null; rer(); } };
    on('sx', () => { S.pop = null; rer(); });
    view.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      if (t === '8') { P.step = '8'; P.panel = ''; P.sub8 = ''; return rer(); }
      save(setType(load(), k, t, undefined, jget(DK, {}))); advance(view, esc);
    });
    on('oth', () => { P.step = P.step === 'other' ? '' : 'other'; rer(); });
    view.querySelectorAll('[data-s8]').forEach(b => b.onclick = () => {
      const s = b.dataset.s8;
      if (s === 'X') { P.sub8 = 'X'; rer(); const i = $('s8t'); if (i) i.focus(); return; }
      save(setType(load(), k, '8', { sub: s }, jget(DK, {}))); advance(view, esc);
    });
    on('s8ok', () => { save(setType(load(), k, '8', { sub: 'X', subTxt: $('s8t').value }, jget(DK, {}))); advance(view, esc); });
    const s8t = $('s8t'); if (s8t) s8t.onkeydown = ev => { if (ev.key === 'Enter') $('s8ok').click(); };
    on('bk8', () => { P.step = ''; P.sub8 = ''; rer(); });
    on('ptime', () => { P.panel = P.panel === 'time' ? '' : 'time'; rer(); });
    on('pextra', () => { P.panel = P.panel === 'extra' ? '' : 'extra'; rer(); });
    view.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { const [f, t] = b.dataset.tm.split('|'); save(setTime(load(), k, f, t)); rer(); });
    on('usetime', () => {
      const from = $('tf').value, to = $('tt').value;
      if (!from || !to) return;
      save(setTime(load(), k, from, to));
      if ($('sp').checked) jset(DK, setDefTime(jget(DK, {}), load()[k].t, from, to));
      P.panel = ''; rer();
    });
    on('rsttime', () => { localStorage.removeItem(DK); rer(); });
    on('useextra', () => {
      save(setDay(load(), k, { n: $('nt').value.trim() })); P.panel = ''; rer();
    });
    on('bk', () => { const pv = stepDay(k, -1); if (pv) { S.pop = nextPop(pv); rer(); } });
    on('sk', () => advance(view, esc));
    on('clr', () => { const d = load(); delete d[k]; save(d); advance(view, esc); });
  }

  root.Sluzby = api;
})(typeof self !== 'undefined' ? self : this);
