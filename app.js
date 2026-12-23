// Verzia appky: zvýš pri každej zmene spolu s ?v= v index.html (inak prehliadač ukazuje staré súbory).
const VERSION = 68;            // číslo zostavenia (cache, ?v= v index.html, C v sw.js)
const MAJOR = 1;               // veľká verzia: pri veľkom update zvýšiť na 2 (zobrazuje sa 2.57 atď.)
const VER = MAJOR + "." + VERSION;   // zobrazené číslo verzie
const view = document.getElementById('view');
const titleEl = document.getElementById('title');
const KEY = 'lehoty.v1';

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } },
  set(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
};
let mem = [];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));


// ===== Záloha a obnova =====
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const localISO = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
const hasData = () => backupKeys().some(k => { const v = lsGet(k); return v && v !== '{}' && v !== '[]'; });
const BK_DAYS = 14;   // po koľkých dňoch pripomenúť zálohu
function bkDot() {
  const ds = Zaloha.daysSince(lsGet(Zaloha.LAST), localISO());
  document.querySelector('#bkbtn .dot').hidden = !(hasData() && (ds == null || ds >= BK_DAYS));
}
async function saveFile(name, text) {   // vráti true, ak sa súbor uložil
  try {
    if (window.claude && window.claude.use) {
      const dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename: name, data: text }); return true; }
      return false;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return true;
  } catch (e) { return false; }
}
const MAIL = 'info@sluzobnapomocka.sk';
// Kontakt: len odkaz mailto (bez servera a bez formulára); do správy ide len číslo verzie, žiadne dáta z appky
const mailto = () => `mailto:${MAIL}?subject=${encodeURIComponent('Služobná pomôcka – nahlásenie problému')}&body=${encodeURIComponent(`Popíš, čo nefunguje:\n\n\n\n---\nVerzia appky: ${VER}`)}`;
function renderNastavenia() {
  const on = pin.hasPin(), s = lockSecs();
  view.innerHTML = `
  <div class="card">
    <b>Zámok PIN</b>
    <p class="note" style="margin:6px 0 0">${on ? 'PIN je <b>zapnutý</b>. Appka si pýta 4-miestny kód po otvorení a po návrate z pozadia.' : 'PIN je <b>vypnutý</b>. Môžeš si zapnúť 4-miestny kód, ktorý appku zamkne pred zvedavými očami.'}</p>
    ${on ? `<button class="btn" id="pchg">Zmeniť PIN</button><button class="btn sec" id="poff">Vypnúť PIN</button>
    <label for="pcas">Zamknúť po</label>
    <select id="pcas">${[[10, '10 sekundách na pozadí'], [60, '1 minúte na pozadí'], [300, '5 minútach na pozadí'], [900, '15 minútach na pozadí']].map(([v, t]) => `<option value="${v}"${v === s ? ' selected' : ''}>${t}</option>`).join('')}</select>` : '<button class="btn" id="pon">Zapnúť PIN</button>'}
    <p class="note">PIN je len zámok proti zvedavým očiam, dáta v telefóne nie sú šifrované. Ak ho zabudneš, dá sa obnoviť len zmazaním všetkých dát v appke, preto si rob zálohy.</p>
  </div>
  <div class="card">
    <b>Nefunguje niečo alebo máš nápad, čo pridať?</b>
    <p class="note" style="margin:6px 0 0">Napíš na <a href="${mailto()}" style="color:var(--acc)">${MAIL}</a></p>
    <a class="btn sec" href="${mailto()}" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center">Napísať e-mail</a>
  </div>
  <p class="note">Verzia appky ${VER}.</p>`;
  const again = () => { syncLockBtn(); renderNastavenia(); };
  const g = id => document.getElementById(id);
  if (g('pon')) g('pon').onclick = () => lockFlow('setup1', again);
  if (g('pchg')) g('pchg').onclick = () => lockFlow('change0', again);
  if (g('poff')) g('poff').onclick = () => lockFlow('off', again);
  if (g('pcas')) g('pcas').onchange = e => lsSet(LK, e.target.value);
}
function renderZaloha() {
  const last = lsGet(Zaloha.LAST), ds = Zaloha.daysSince(last, localISO());
  const st = !hasData() ? ['', 'Zatiaľ nemáš v appke žiadne dáta.']
    : ds == null ? ['bad', 'Ešte si nespravil žiadnu zálohu.']
    : ds >= BK_DAYS ? ['warn', `Posledná záloha pred ${ds} dňami (${Lehoty.fmt(Lehoty.parse(last))}).`]
    : ['ok', ds === 0 ? 'Záloha spravená dnes.' : `Posledná záloha pred ${ds} ${ds === 1 ? 'dňom' : 'dňami'}.`];
  view.innerHTML = `
  <div class="card bkst ${st[0]}">${st[1]}</div>
  <div class="card">
    <b>Zálohovať</b>
    <p class="note" style="margin:6px 0 0">Dáta (plán služieb, lehoty, poznámky) sú len v tomto prehliadači. Ak ho vymažeš alebo zmeníš telefón, stratia sa. Zálohu si ulož do súboru a odlož (napr. do cloudu alebo si ju pošli e-mailom).</p>
    <button class="btn" id="bsave">Uložiť zálohu do súboru</button>
    <button class="btn sec" id="bcopy">Kopírovať zálohu ako text</button>
    <div id="bmsg" class="bmsg"></div>
  </div>
  <div class="card">
    <b>Obnoviť zo zálohy</b>
    <p class="note" style="margin:6px 0 0">Obnova <b>nahradí</b> všetky súčasné dáta v appke obsahom zálohy.</p>
    <label for="bfile">Súbor zálohy (.json)</label><input id="bfile" type="file" accept=".json,application/json,text/plain">
    <label for="btext">alebo vlož text zálohy</label><textarea id="btext" rows="3" placeholder='{"app":"sluzobna-pomocka", …}'></textarea>
    <button class="btn" id="brest">Obnoviť</button>
    <div id="rmsg" class="bmsg"></div>
  </div>
  <p class="note">Verzia appky ${VER}.</p>`;
  const $ = id => document.getElementById(id), msg = (id, t, bad) => { $(id).textContent = t; $(id).className = 'bmsg ' + (bad ? 'bad' : 'ok'); };
  const make = () => Zaloha.make(lsGet, backupKeys(), new Date().toISOString());
  const done = () => { lsSet(Zaloha.LAST, localISO()); renderZaloha(); bkDot(); };
  $('bsave').onclick = async () => {
    const t = make();
    if (await saveFile(Zaloha.fileName(localISO()), t)) { done(); msg('bmsg', 'Záloha uložená do súboru.'); }
    else msg('bmsg', 'Súbor sa nepodarilo uložiť. Použi „Kopírovať zálohu ako text“ a vlož si ho napr. do poznámok alebo e-mailu.', true);
  };
  $('bcopy').onclick = async () => {
    try { await navigator.clipboard.writeText(make()); done(); msg('bmsg', 'Záloha skopírovaná. Vlož ju niekam, kde ju nestratíš (poznámky, e-mail sebe).'); }
    catch (e) { $('btext').value = make(); msg('bmsg', 'Kopírovanie nefunguje; text zálohy je v poli dole, označ ho a skopíruj ručne.', true); }
  };
  $('bfile').onchange = () => { const f = $('bfile').files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('btext').value = r.result; }; r.readAsText(f); };
  $('brest').onclick = async () => {
    const p = Zaloha.parse($('btext').value, backupKeys());
    if (!p.ok) return msg('rmsg', p.err, true);
    const when = p.created ? new Date(p.created).toLocaleString('sk-SK') : 'neznámy dátum';
    if (!(await ask(`Obnoviť zálohu z ${when}? Všetky súčasné dáta v appke sa nahradia.`, 'Obnoviť'))) return;
    Zaloha.restore(lsSet, lsDel, backupKeys(), p.data);
    mem = []; Sluzby.reset(); renderZaloha(); msg('rmsg', `Obnovené (${p.count} častí dát).`);
  };
}
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // požiada prehliadač, aby dáta nemazal sám

// ===== Vzhľad: tmavý (základ) alebo svetlý, prepína ikona vpravo hore =====
const TK = 'tema.v1';
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>';
const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>';
const curTheme = () => (lsGet(TK) === 'light' ? 'light' : 'dark');   // základ je vždy tmavý
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0f1828' : '#14213d';
  const b = document.getElementById('themebtn');
  if (b) { b.querySelector('svg').innerHTML = t === 'dark' ? SUN : MOON; b.title = b.ariaLabel = t === 'dark' ? 'Prepnúť na svetlý vzhľad' : 'Prepnúť na tmavý vzhľad'; }
}
document.getElementById('themebtn').onclick = () => { const t = curTheme() === 'dark' ? 'light' : 'dark'; lsSet(TK, t); applyTheme(t); };
applyTheme(curTheme());

const modules = {
  domov: { title: 'Služobná pomôcka', render: () => Domov.render(view, esc, { go: show, lehoty: store.get(), Lehoty, Sluzby }) },
  zaloha: { title: 'Záloha a obnova', render: renderZaloha },
  nastavenia: { title: 'Nastavenia', render: renderNastavenia },
  sluzby: { title: 'Plán služieb', render: () => Sluzby.render(view, esc, ask) },
  lehoty: { title: 'Lehoty', render: renderLehoty },
  zakony: { title: 'Zákony a pokuty', render: () => Zakony.render(view, esc) },
  kalk: { title: 'Pomôcky', render: () => Kalk.render(view, esc, t => { titleEl.textContent = t; }) }
};

function soon(t) { view.innerHTML = `<div class="soon"><h2>Čoskoro</h2><p>${t}</p></div>`; }

// Vlastné potvrdzovacie okno (systémové confirm() niekde nefunguje, napr. v náhľade na claude.ai).
function ask(text, ok) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'modal'; w.style.zIndex = 200;
    w.innerHTML = `<div class="sheet"><p style="margin:4px 0 14px">${esc(text)}</p><div class="row foot"><button class="btn sm" data-a="0">Zrušiť</button><button class="btn sm danger" data-a="1">${esc(ok || 'Zmazať')}</button></div></div>`;
    w.onclick = e => { const b = e.target.closest('[data-a]'); if (b || e.target === w) { w.remove(); res(!!(b && b.dataset.a === '1')); } };
    document.body.appendChild(w);
  });
}

// ===== Lehoty =====
let sub = 'doruc';
const LS = { mode: '14', ext: null, form: false, draft: null, edit: null, ed: null, open: [], tkEdit: null, tkd: {} };   // open = id kariet s rozbaleným detailom (úkony, poznámka), tkEdit = 'idZáznamu:idÚkonu', tkd = rozpísané nové úkony   // edit = id upravovaného záznamu, ed = rozpísané hodnoty úpravy   // vybraná lehota vo formulári doručenky; id spisu s otvoreným predĺžením
const SUB = {
  doruc: { label: 'Doručenky', name: 'Názov písomnosti / číslo doručenky', ph: 'napr. Rozhodnutie č. 12/2026', date: 'Dátum pridelenia' },
  spisy: { label: 'Spisy', name: 'Číslo spisu', ph: 'napr. ČVS: ORP-123/2026', date: 'Dátum pridelenia spisu' }
};
const DMODES = [['14', '14 dní'], ['10', '10 dní'], ['obratom', 'Obratom'], ['datum', 'Do dátumu'], ['ine', 'Iný počet dní']];
const DSTATES = [['vyb', 'Vybavujem'], ['dor', 'Doručená'], ['ned', 'Nedoručená']];
const SPIS_WARN = 5;   // koľko dní pred koncom pripomenúť predĺženie

function renderLehoty() {
  const L = Lehoty, today = L.todayUTC();
  const iso = t => new Date(t).toISOString().slice(0, 10), todayIso = iso(today);
  const cfg = SUB[sub], getDay = k => Sluzby.getDay(k), lp = Sluzby.lastPlanned(), planEnd = lp ? L.parse(lp) : null;
  const all = store.get(), kindOf = x => x.kind || 'doruc';
  const items = all.filter(x => kindOf(x) === sub).map(x => {
    x = Object.assign({}, x, { kind: kindOf(x) });
    const end = L.endOf(x), closed = L.isClosed(x);
    const last = x.mode === 'obratom' ? null : L.lastWork(end, today, getDay);
    return { ...x, end, closed, last, left: L.daysLeft(end, today) };
  }).sort((a, b) => (a.closed - b.closed) || (a.end - b.end));
  const cnt = k => all.filter(x => kindOf(x) === k && !L.isClosed(Object.assign({ kind: k }, x))).length;

  const form = sub === 'doruc' ? `
    <label>Lehota</label>
    <div class="chips">${DMODES.map(([k, t]) => `<button data-mode="${k}" class="${LS.mode === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${LS.mode === 'datum' ? `<label>Doručiť do</label><input id="un" type="date" value="${todayIso}">` : ''}
    ${LS.mode === 'ine' ? `<label>Počet dní</label><input id="a" type="number" min="1" value="7">` : ''}` : `
    <label>Lehota (dni od pridelenia)</label><input id="a" type="number" min="1" value="30">`;

  const open = items.filter(x => !x.closed), closed = items.filter(x => x.closed);
  const dr = LS.draft || {};
  view.innerHTML = `
  <div class="seg">${Object.keys(SUB).map(k => `<button data-sub="${k}" class="${k === sub ? 'on' : ''}">${SUB[k].label}<span class="cnt">${cnt(k)}</span></button>`).join('')}</div>
  ${LS.form ? `<div class="card form">
    <div class="fh"><b>${sub === 'doruc' ? 'Nová doručenka' : 'Nový spis'}</b><button class="icon" id="fx" aria-label="Zavrieť">✕</button></div>
    <label for="n">${cfg.name}</label><input id="n" placeholder="${cfg.ph}" value="${esc(dr.n || '')}">
    <label for="d">${cfg.date}</label><input id="d" type="date" value="${dr.d || todayIso}">
    ${form}
    <div id="fmsg" class="todo"></div>
    <button class="btn" id="add">Uložiť</button>
  </div>` : `<button class="btn ghost-add" id="fo">+ ${sub === 'doruc' ? 'Nová doručenka' : 'Nový spis'}</button>`}
  <div id="list">${open.length ? open.map(card).join('') : `<div class="empty-st">Žiadne otvorené ${sub === 'doruc' ? 'doručenky' : 'spisy'}.</div>`}</div>
  ${sub === 'doruc'
    ? [['dor', 'Doručené'], ['ned', 'Nedoručené']].map(([k, t]) => { const g = closed.filter(x => L.stateOf(x) === k); return g.length ? `<details class="closed"><summary>${t} (${g.length})</summary>${g.map(card).join('')}</details>` : ''; }).join('')
    : closed.length ? `<details class="closed"><summary>Vybavené spisy (${closed.length})</summary>${closed.map(card).join('')}</details>` : ''}`;

  const $ = id => document.getElementById(id), rer = () => renderLehoty();
  const upd = (id, fn) => { const arr = store.get(), it = arr.find(x => x.id == id); if (it) { fn(it); store.set(arr); } rer(); };
  view.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { sub = b.dataset.sub; LS.ext = null; LS.edit = null; LS.form = false; LS.draft = null; rer(); });
  const keep = () => { if ($('n')) LS.draft = { n: $('n').value, d: $('d').value }; };   // zachová rozpísaný formulár pri prekreslení
  if ($('fo')) $('fo').onclick = () => { LS.form = true; LS.draft = null; rer(); $('n').focus(); };
  if ($('fx')) $('fx').onclick = () => { LS.form = false; LS.draft = null; rer(); };
  view.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { keep(); LS.mode = b.dataset.mode; rer(); });
  if ($('add')) $('add').onclick = () => {
    const name = $('n').value.trim() || 'Bez názvu', date = $('d').value;
    if (!date) return;
    const it = { id: Date.now(), kind: sub, name, date };
    if (sub === 'spisy') { it.amount = parseInt($('a').value, 10); if (!(it.amount > 0)) return; it.ext = []; it.done = false; }
    else {
      it.st = 'vyb';
      if (LS.mode === 'obratom') it.mode = 'obratom';
      else if (LS.mode === 'datum') { it.mode = 'datum'; it.until = $('un').value; if (!it.until || it.until < date) return msg('fmsg', 'Dátum „do“ nesmie byť pred dátumom pridelenia.'); }
      else { it.mode = 'dni'; it.amount = LS.mode === 'ine' ? parseInt($('a').value, 10) : +LS.mode; if (!(it.amount > 0)) return; }
    }
    const arr = store.get(); arr.push(it); store.set(arr); LS.form = false; LS.draft = null; rer();
  };
  view.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const [id, st] = b.dataset.st.split(':'); upd(id, it => { it.st = st; delete it.done; }); });
  view.querySelectorAll('[data-done]').forEach(b => b.onclick = () => upd(b.dataset.done, it => { it.done = !it.done; }));
  view.querySelectorAll('[data-ext]').forEach(b => b.onclick = () => { LS.ext = LS.ext == b.dataset.ext ? null : b.dataset.ext; rer(); });
  const es = $('exs');
  if (es) es.onclick = () => {
    const to = $('ext').value, it = items.find(x => x.id == LS.ext);
    if (!to || L.parse(to) <= it.end) return msg('lmsg', 'Nový termín musí byť neskôr ako ' + L.fmt(it.end) + '.');
    upd(LS.ext, x => { (x.ext = x.ext || []).push({ to, on: todayIso }); }); LS.ext = null; rer();
  };
  view.querySelectorAll('[data-undo]').forEach(b => b.onclick = async () => {
    if (await ask('Zrušiť posledné predĺženie?', 'Zrušiť predĺženie')) upd(b.dataset.undo, x => { x.ext.pop(); });
  });
  // úprava vytvoreného záznamu (názov, dátum pridelenia, lehota)
  const keepEd = () => { if ($('en') && LS.ed) { LS.ed.n = $('en').value; LS.ed.d = $('ed').value; if ($('ea')) LS.ed.amount = $('ea').value; if ($('eun')) LS.ed.until = $('eun').value; } };
  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    if (LS.edit == b.dataset.edit) { LS.edit = null; LS.ed = null; return rer(); }
    const x = items.find(i => i.id == b.dataset.edit); if (!x) return;
    const mode = x.kind === 'spisy' ? 'spis' : x.mode === 'obratom' ? 'obratom' : x.mode === 'datum' ? 'datum' : (x.amount === 14 || x.amount === 10) && (x.unit || 'dni') === 'dni' ? String(x.amount) : 'ine';
    LS.ed = { n: x.name, d: x.date, mode, amount: String(x.amount || (x.kind === 'spisy' ? 30 : 7)), until: x.until || x.date };
    LS.edit = x.id; LS.ext = null; rer(); $('en').focus();
  });
  view.querySelectorAll('[data-emode]').forEach(b => b.onclick = () => { keepEd(); LS.ed.mode = b.dataset.emode; rer(); });
  if ($('ex')) $('ex').onclick = () => { LS.edit = null; LS.ed = null; rer(); };
  if ($('es')) $('es').onclick = () => {
    keepEd();
    const e = LS.ed, x = items.find(i => i.id == LS.edit);
    if (!x) return;
    if (!e.d) return msg('emsg', 'Zadaj dátum pridelenia.');
    const patch = { name: e.n.trim() || 'Bez názvu', date: e.d };
    if (x.kind === 'spisy') { const a = parseInt(e.amount, 10); if (!(a > 0)) return msg('emsg', 'Zadaj počet dní.'); patch.amount = a; }
    else if (e.mode === 'obratom') { patch.mode = 'obratom'; patch.amount = undefined; patch.until = undefined; }
    else if (e.mode === 'datum') { if (!e.until || e.until < e.d) return msg('emsg', 'Dátum „do“ nesmie byť pred dátumom pridelenia.'); patch.mode = 'datum'; patch.until = e.until; patch.amount = undefined; }
    else { const a = e.mode === 'ine' ? parseInt(e.amount, 10) : +e.mode; if (!(a > 0)) return msg('emsg', 'Zadaj počet dní.'); patch.mode = 'dni'; patch.amount = a; patch.until = undefined; }
    LS.edit = null; LS.ed = null;
    upd(x.id, it => { Object.keys(patch).forEach(k => { if (patch[k] === undefined) delete it[k]; else it[k] = patch[k]; }); });
  };
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (await ask('Zmazať tento záznam?')) { store.set(store.get().filter(x => x.id != b.dataset.del)); rer(); }
  });
  // úkony a poznámky
  const stash = () => view.querySelectorAll('[data-tka]').forEach(i => { LS.tkd[i.dataset.tka] = i.value; });
  const tkUpd = (id, fn) => { stash(); upd(id, fn); };
  view.querySelectorAll('[data-tkopen]').forEach(b => b.onclick = () => { stash(); const id = b.dataset.tkopen, i = LS.open.indexOf(id); if (i < 0) LS.open.push(id); else LS.open.splice(i, 1); LS.tkEdit = null; rer(); });
  const addTask = id => { const i = view.querySelector(`[data-tka="${id}"]`), t = i.value.trim(); if (!t) return i.focus(); delete LS.tkd[id]; i.value = ''; stash(); upd(id, it => { (it.tasks = it.tasks || []).push({ id: Date.now(), t, done: false }); }); };
  view.querySelectorAll('[data-tkadd]').forEach(b => b.onclick = () => addTask(b.dataset.tkadd));
  view.querySelectorAll('[data-tka]').forEach(i => i.onkeydown = ev => { if (ev.key === 'Enter') addTask(i.dataset.tka); });
  const sp = v => v.split(':');
  view.querySelectorAll('[data-tk]').forEach(c => c.onchange = () => { const [id, t] = sp(c.dataset.tk); tkUpd(id, it => { const k = (it.tasks || []).find(z => z.id == t); if (k) k.done = c.checked; }); });
  view.querySelectorAll('[data-tkedit]').forEach(b => b.onclick = () => { stash(); LS.tkEdit = b.dataset.tkedit; rer(); const i = view.querySelector('[data-tkei]'); if (i) i.focus(); });
  view.querySelectorAll('[data-tkex]').forEach(b => b.onclick = () => { stash(); LS.tkEdit = null; rer(); });
  view.querySelectorAll('[data-tkes]').forEach(b => b.onclick = () => { const [id, t] = sp(b.dataset.tkes), v = view.querySelector('[data-tkei]').value.trim(); if (!v) return; LS.tkEdit = null; tkUpd(id, it => { const k = (it.tasks || []).find(z => z.id == t); if (k) k.t = v; }); });
  view.querySelectorAll('[data-tkei]').forEach(i => i.onkeydown = ev => { if (ev.key === 'Enter') view.querySelector('[data-tkes]').click(); if (ev.key === 'Escape') view.querySelector('[data-tkex]').click(); });
  view.querySelectorAll('[data-tkdel]').forEach(b => b.onclick = async () => { const [id, t] = sp(b.dataset.tkdel); if (await ask('Zmazať tento úkon?')) tkUpd(id, it => { it.tasks = (it.tasks || []).filter(z => z.id != t); }); });
  view.querySelectorAll('[data-note]').forEach(a => a.oninput = () => { const arr = store.get(), it = arr.find(z => z.id == a.dataset.note); if (it) { it.note = a.value; store.set(arr); } });   // ukladá sa priebežne, bez prekreslenia
  function msg(id, t) { $(id).textContent = t; }

  // Úkony a poznámka k záznamu: na karte stručný stav, detail sa rozbalí ťuknutím.
  function tasksBlock(x) {
    const spis = x.kind === 'spisy';   // úkony len pri spisoch, pri doručenkách iba poznámka
    const tk = spis ? x.tasks || [] : [], dn = tk.filter(t => t.done).length, isOpen = LS.open.includes(String(x.id)), hasNote = !!(x.note && x.note.trim());
    const sum = `<button class="tksum ${tk.length && dn === tk.length ? 'all' : ''}" data-tkopen="${x.id}" aria-expanded="${isOpen}"><span>${spis ? `${tk.length ? `☑ Úkony: <b>${dn}/${tk.length} hotovo</b>` : '☑ Úkony a poznámky'}${hasNote ? ' · 📝' : ''}` : hasNote ? '📝 Poznámka' : '📝 Pridať poznámku'}</span><i>${isOpen ? '▴' : '▾'}</i></button>`;
    if (!isOpen) return sum;
    const rows = !spis ? '' : tk.map(t => LS.tkEdit === `${x.id}:${t.id}`
      ? `<div class="tkr"><input data-tkei="${x.id}:${t.id}" maxlength="120" value="${esc(t.t)}"><button class="btn sm pri" data-tkes="${x.id}:${t.id}" style="flex:none">OK</button><button class="btn sm" data-tkex="1" style="flex:none">✕</button></div>`
      : `<div class="tkr ${t.done ? 'dn' : ''}"><label><input type="checkbox" data-tk="${x.id}:${t.id}" ${t.done ? 'checked' : ''}><span>${esc(t.t)}</span></label><button class="icon" data-tkedit="${x.id}:${t.id}" title="Upraviť úkon" aria-label="Upraviť úkon"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/></svg></button><button class="icon" data-tkdel="${x.id}:${t.id}" title="Zmazať úkon" aria-label="Zmazať úkon"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>`).join('');
    return `${sum}<div class="tkd">${!spis ? '' : `${rows || '<p class="note" style="margin:0 0 6px">Zatiaľ žiadne úkony.</p>'}
      <div class="tkr add"><input data-tka="${x.id}" maxlength="120" placeholder="Nový úkon (napr. vypočuť svedka)" value="${esc(LS.tkd[x.id] || '')}"><button class="btn sm pri" data-tkadd="${x.id}" style="flex:none">+ Pridať</button></div>`}
      <label for="nt${x.id}">Poznámka</label><textarea id="nt${x.id}" data-note="${x.id}" rows="3" maxlength="1000" placeholder="Voľná poznámka k záznamu">${esc(x.note || '')}</textarea></div>`;
  }

  function card(x) {
    const ref = x.last != null ? Math.min(x.last, x.end) : x.end, refLeft = L.daysLeft(ref, today);
    const cls = x.closed ? 'done' : x.mode === 'obratom' || x.left <= 3 ? 'bad' : x.left <= 7 ? 'warn' : '';   // farba podľa dní do konca lehoty
    const sk = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;
    const txt = x.closed ? (x.kind === 'spisy' ? 'vybavené' : DSTATES.find(s => s[0] === L.stateOf(x))[1].toLowerCase())
      : x.mode === 'obratom' ? 'obratom' : x.left < 0 ? `po lehote ${-x.left} ${sk(-x.left, 'deň', 'dni', 'dní')}` : x.left === 0 ? 'dnes koniec lehoty' : `${sk(x.left, 'zostáva', 'zostávajú', 'zostáva')} ${x.left} ${sk(x.left, 'deň', 'dni', 'dní')}`;
    const how = x.kind === 'spisy' ? `${x.amount || 30} dní` : x.mode === 'obratom' ? 'obratom' : x.mode === 'datum' ? 'do dátumu' : `${x.amount} ${x.unit || 'dní'}`;
    const ico = t => t === 'N' ? '🌙' : t === 'D' ? '☀️' : '🕗';
    const tg = (t, c) => `<span class="tg ${c || ''}">${t}</span>`;
    let srv = '';
    if (!x.closed) {
      const tags = [];
      if (x.mode === 'obratom') { const nx = L.nextWork(today, getDay); tags.push(nx != null ? tg(`Najbližšia služba: <b>${L.fmtD(nx)}</b> ${ico(L.typeAt(getDay, nx))}`) : tg('Najbližšiu službu nemáš v pláne.', 'warn')); }
      else if (x.left >= 0) {
        const short = planEnd == null || planEnd < x.end;   // plán služieb nesiaha až po koniec lehoty
        if (x.last != null) {
          tags.push(tg(`Posl. ${short ? 'naplánovaná ' : ''}služba: <b>${L.fmtD(x.last)}</b> ${ico(L.typeAt(getDay, x.last))}`));
          if (L.typeAt(getDay, x.last) !== 'D') { const ld = L.lastDay(x.end, today, getDay); tags.push(ld != null ? tg(`Posl. denná: <b>${L.fmtD(ld)}</b> ☀️`) : tg('Pred koncom nemáš dennú službu', 'warn')); }
        } else tags.push(tg('Do konca lehoty nemáš v pláne službu', 'warn'));
        if (short) tags.push(tg(planEnd == null ? 'Plán služieb je prázdny' : `Plán máš len do ${L.fmt(planEnd)}`, 'warn'));
      }
      srv = tags.length ? `<div class="tags">${tags.join('')}</div>` : '';
    }
    const due = x.closed ? '' : `<div class="due ${cls}"><div class="dl"><b>${txt}</b>${x.mode === 'obratom' ? '' : `<span>koniec: <b>${L.fmt(x.end)}</b></span>`}</div>${srv}</div>`;
    const ext = x.ext && x.ext.length ? `<br>Predĺžené ${x.ext.length}×: ${L.fmt(L.calEnd(x.date, x.amount || 30, 'dni'))} → ${x.ext.map(e => L.fmt(L.parse(e.to))).join(' → ')} <button class="lnk" data-undo="${x.id}">zrušiť posledné</button>` : '';
    const warnExt = x.kind === 'spisy' && !x.closed && x.left <= SPIS_WARN ? `<div class="hint">Ak to nestihneš, požiadaj nadriadeného o predĺženie včas (pred koncom lehoty).</div>` : '';
    const extForm = LS.ext == x.id ? `<div class="extf"><label>Predĺžené do</label><input id="ext" type="date" value="${iso(x.end + 14 * 86400000)}"><div id="lmsg" class="todo"></div><button class="btn" id="exs">Uložiť predĺženie</button></div>` : '';
    const ed = LS.ed || {};
    const editForm = LS.edit == x.id ? `<div class="extf"><b>Upraviť záznam</b>
      <label for="en">${x.kind === 'spisy' ? 'Číslo spisu' : 'Názov písomnosti / číslo doručenky'}</label><input id="en" value="${esc(ed.n)}">
      <label for="ed">${x.kind === 'spisy' ? 'Dátum pridelenia spisu' : 'Dátum pridelenia'}</label><input id="ed" type="date" value="${esc(ed.d)}">
      ${x.kind === 'spisy' ? `<label for="ea">Lehota (dni od pridelenia)</label><input id="ea" type="number" min="1" value="${esc(ed.amount)}">${x.ext && x.ext.length ? '<p class="note" style="margin:4px 0">Predĺženia ostávajú zachované (platí posledné).</p>' : ''}`
        : `<label>Lehota</label><div class="chips">${DMODES.map(([k, t]) => `<button data-emode="${k}" class="${ed.mode === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${ed.mode === 'datum' ? `<label for="eun">Doručiť do</label><input id="eun" type="date" value="${esc(ed.until)}">` : ''}
        ${ed.mode === 'ine' ? `<label for="ea">Počet dní</label><input id="ea" type="number" min="1" value="${esc(ed.amount)}">` : ''}`}
      <div id="emsg" class="todo"></div>
      <div class="row"><button class="btn sm" id="ex">Zrušiť</button><button class="btn" id="es">Uložiť zmeny</button></div></div>` : '';
    const acts = x.kind === 'spisy'
      ? `${x.done ? '' : `<button class="btn sm" data-ext="${x.id}">Predĺžiť</button>`}<button class="btn sm ${x.done ? '' : 'pri'}" data-done="${x.id}">${x.done ? 'Vrátiť medzi otvorené' : '✓ Vybavené'}</button>`
      : `<div class="segs">${DSTATES.map(([k, t]) => `<button class="${L.stateOf(x) === k ? 'on' : ''}" data-st="${x.id}:${k}">${t}</button>`).join('')}</div>`;
    return `<div class="card item ${cls}">
      <div class="ih"><div><b>${esc(x.name)}</b>
        <small>pridelené ${L.fmt(L.parse(x.date))} · ${how}${ext}</small></div>
        ${x.closed ? `<span class="badge ${cls}">${txt}</span>` : ''}</div>
      ${due}${warnExt}${tasksBlock(x)}
      <div class="acts">${acts}<span class="ic2"><button class="icon edit" data-edit="${x.id}" title="Upraviť" aria-label="Upraviť"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/></svg></button><button class="icon del" data-del="${x.id}" title="Zmazať" aria-label="Zmazať"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></span></div>${editForm || extForm}</div>`;
  }
}

let cur = '';
function show(m) {
  if (m === 'kalk' && cur === 'kalk') Kalk.home();   // opätovné ťuknutie na Pomôcky = späť do menu
  cur = m;
  if (m !== 'domov') Domov.stop();
  titleEl.textContent = modules[m].title;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  document.getElementById('bkbtn').classList.toggle('on', m === 'zaloha');
  document.getElementById('setbtn').classList.toggle('on', m === 'nastavenia');
  bkDot();
  modules[m].render();
}
document.getElementById('bkbtn').onclick = () => show('zaloha');
document.getElementById('tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.m); };

// ===== PIN zámok =====
// PIN je voliteľný: v základe vypnutý, zapína sa v Nastaveniach (pin.hasPin() = zapnutý).
const LK = 'pin.cas.v1';   // po koľkých sekundách na pozadí sa appka zamkne (predvolene 60)
const lockSecs = () => { const n = Number(lsGet(LK)); return [10, 60, 300, 900].includes(n) ? n : 60; };
const pin = PinLock.create(localStorage);
const lockEl = document.getElementById('lock');
let buf = '', first = '', mode = 'enter', waitT = null, lockCb = null;   // lockCb: čo sa stane po úspešnom zadaní (v Nastaveniach)

function drawLock(msg) {
  const title = mode === 'setup1' ? 'Nastav 4-miestny kód' : mode === 'setup2' ? 'Zopakuj kód' : mode === 'off' ? 'Zadaj kód na vypnutie' : mode === 'change0' ? 'Zadaj súčasný kód' : 'Zadaj kód';
  lockEl.innerHTML = `<h2>${title}</h2>
  <div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < buf.length ? 'f' : ''}"></i>`).join('')}</div>
  <div class="msg">${msg || ''}</div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
  <button class="ghost" disabled></button><button data-k="0">0</button><button data-k="x">⌫</button></div>
  ${mode === 'enter' ? '<button class="link" id="forgot">Zabudnutý kód</button>' : lockCb ? '<button class="link" id="lcancel">Zrušiť</button>' : ''}<small class="ver">verzia ${VER}</small>`;
  lockEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => key(b.dataset.k));
  const lc = document.getElementById('lcancel'); if (lc) lc.onclick = () => { lockCb = null; unlock(); show('nastavenia'); };
  const f = document.getElementById('forgot');
  if (f) f.onclick = () => {
    ask('Zabudnutý kód sa dá obnoviť len zmazaním všetkých dát v appke (plán služieb, lehoty, poznámky v zákonoch). Zmazať všetko?', 'Zmazať všetko').then(ok => { if (ok) {
      pin.wipeAll(dataKeys().concat([LK])); mem = []; Sluzby.reset(); lockCb = null; start();
    } });
  };
}
// Všetky kľúče s dátami appky. Pri novom module sem doplň jeho kľúče (inak ich „Zabudnutý kód“ nezmaže).
// Nemazať naslepo celý localStorage: na spoločnej doméne (napr. GitHub Pages) by zmazal aj dáta iných stránok.
function dataKeys() { return [KEY].concat(Sluzby.KEYS, Zakony.KEYS, Postupy.KEYS, [Zaloha.LAST]); }
const backupKeys = () => dataKeys().filter(k => k !== Zaloha.LAST);   // čo ide do zálohy (bez PIN-u a dátumu zálohy)
function bad(msg) { lockEl.classList.add('shake'); setTimeout(() => lockEl.classList.remove('shake'), 350); buf = ''; drawLock(msg); }
async function key(k) {
  if (waitT) return;
  if (k === 'x') buf = buf.slice(0, -1); else if (buf.length < 4) buf += k;
  drawLock();
  if (buf.length < 4) return;
  const code = buf;
  if (mode === 'setup1') { first = code; buf = ''; mode = 'setup2'; return drawLock(); }
  if (mode === 'setup2') {
    if (code !== first) { mode = 'setup1'; first = ''; return bad('Kódy sa nezhodujú, skús znova'); }
    await pin.setPin(code); const cb = lockCb; lockCb = null; unlock(); return cb ? cb() : undefined;
  }
  const r = await pin.check(code);
  if (r.ok) {
    if (mode === 'off') { pin.clearPin(); const cb = lockCb; lockCb = null; unlock(); return cb && cb(); }
    if (mode === 'change0') { mode = 'setup1'; buf = ''; first = ''; return drawLock(); }
    return unlock();
  }
  if (r.wait) {
    let left = r.wait; buf = '';
    const tick = () => { if (left <= 0) { waitT = null; drawLock(); return; } drawLock(`Príliš veľa pokusov. Počkaj ${left} s`); left--; waitT = setTimeout(tick, 1000); };
    return tick();
  }
  bad(`Nesprávny kód (${r.left === 1 ? 'zostáva 1 pokus' : r.left >= 2 && r.left <= 4 ? `zostávajú ${r.left} pokusy` : `zostáva ${r.left} pokusov`})`);
}
function unlock() { buf = ''; first = ''; lockEl.hidden = true; lockEl.innerHTML = ''; }
function lock() { buf = ''; first = ''; lockCb = null; mode = pin.hasPin() ? 'enter' : 'setup1'; lockEl.hidden = false; drawLock(); }
function lockFlow(m, cb) { buf = ''; first = ''; mode = m; lockCb = cb; lockEl.hidden = false; drawLock(); }   // zapnúť / zmeniť / vypnúť PIN z Nastavení
function syncLockBtn() { document.getElementById('lockbtn').hidden = !pin.hasPin(); }
// Štartovacia obrazovka: logo + tlačidlo Vstúpiť; potom obrazovka s kódom (ak je PIN zapnutý).
const splashEl = document.getElementById('splash');
function splash() {
  splashEl.hidden = false;
  splashEl.innerHTML = `<img src="icons/icon.svg" alt=""><h1>Služobná pomôcka</h1><p>Zákony · Lehoty · Služby</p><button class="btn" id="enter">Vstúpiť</button><small class="ver">verzia ${VER}</small>`;
  document.getElementById('enter').onclick = () => { splashEl.hidden = true; splashEl.innerHTML = ''; if (pin.hasPin()) lock(); };
}
// Pozvánkový kód pri prvom spustení (potom sa pamätá v telefóne). Zábrana proti náhodným návštevníkom, nie šifrovanie.
let gateFails = 0, gateUntil = 0;
function gate(done) {
  splashEl.hidden = false;
  splashEl.innerHTML = `<img src="icons/icon.svg" alt=""><h1>Služobná pomôcka</h1><p>Zadaj pozvánkový kód</p>
    <input id="gcode" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Kód" style="width:min(280px,80vw);text-align:center;font-size:20px;letter-spacing:2px">
    <div class="msg" id="gmsg"></div><button class="btn" id="gok">Pokračovať</button><small class="ver">verzia ${VER}</small>`;
  const inp = document.getElementById('gcode'), msg = document.getElementById('gmsg');
  const go = () => {
    if (Date.now() < gateUntil) { msg.textContent = `Počkaj ${Math.ceil((gateUntil - Date.now()) / 1000)} s`; return; }
    if (Pozvanka.valid(inp.value)) { lsSet(Pozvanka.KEY, Pozvanka.grant()); done(); return; }
    gateFails++; inp.value = '';
    if (gateFails >= 5) { gateUntil = Date.now() + 30000; gateFails = 0; msg.textContent = 'Príliš veľa pokusov. Počkaj 30 s.'; } else msg.textContent = 'Nesprávny kód';
  };
  document.getElementById('gok').onclick = go;
  inp.onkeydown = e => { if (e.key === 'Enter') go(); };
}
function start() { lockEl.hidden = true; show('domov'); if (Pozvanka.granted(lsGet(Pozvanka.KEY))) splash(); else gate(splash); }

syncLockBtn();
document.getElementById('lockbtn').onclick = () => { if (pin.hasPin()) lock(); };
document.getElementById('setbtn').onclick = () => show('nastavenia');
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > lockSecs() * 1000 && pin.hasPin() && lockEl.hidden) lock();
});

start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
