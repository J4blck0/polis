// Verzia appky: zvýš pri každej zmene spolu s ?v= v index.html (inak prehliadač ukazuje staré súbory).
const VERSION = 26;
const view = document.getElementById('view');
const titleEl = document.getElementById('title');
const KEY = 'lehoty.v1';

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } },
  set(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
};
let mem = [];
const IDEAS = [{"t": "Plán služieb napojiť na doručenky a spisy", "c": "Prepojenie"}, {"t": "Notifikácia: dnes je posledná služba pred koncom lehoty", "c": "Prepojenie"}, {"t": "Notifikácie pred koncom lehoty (napr. 7, 3, 1 deň)", "c": "Lehoty"}, {"t": "Doručenky vs. spisy: doplniť rozdiely (predvolené lehoty, začiatok počítania, stav doručené/nedoručené)", "c": "Lehoty"}, {"t": "Doladiť konkrétne kolónky, tlačidlá a detaily", "c": "Všeobecné"}, {"t": "Plán služieb: spraviť skutočný modul (zmeny, voľno, nadčasy, export do kalendára)", "c": "Služby"}, {"t": "Kalkulačky: promile, tolerancia rýchlosti, brzdná dráha", "c": "Moduly"}, {"t": "Zákony a pokuty: vyhľadávač vo verejných zdrojoch", "c": "Moduly"}, {"t": "Frázovník pre cudzincov so zvukom (modul odložený, pridať neskôr)", "c": "Neskôr"}, {"t": "Šablóny hlásení bez osobných údajov (modul odložený, pridať neskôr)", "c": "Neskôr"}, {"t": "Záloha a obnova dát (export/import), neskôr IndexedDB", "c": "Všeobecné"}, {"t": "Hostovať appku samostatne kvôli offline režimu a pridaniu na plochu", "c": "Všeobecné"}, {"t": "Overiť pravidlá výpočtu lehôt podľa konkrétnych predpisov", "c": "Overiť"}, {"t": "Overiť, či môžem appku používať a zdieľať v rámci služby", "c": "Overiť"},{"t":"Zmena kódu (PIN) v nastaveniach a možnosť nastaviť čas automatického zamknutia","c":"Všeobecné"},{"t":"PIN je len zámok proti zvedavým očiam; dáta v telefóne nie sú šifrované (zvážiť šifrovanie)","c":"Overiť"},{"t": "Zákony a pokuty: kategórie s počtom položiek (cestná premávka, priestupky, cudzinci, zbrane...) + hľadanie v názve, paragrafe aj texte so zvýraznením a filtrom kategórií", "c": "Inšpirácia RADIM"},{"t": "Detail položky: znenie, porušené ustanovenie, kvalifikácia, výška pokuty, správne konanie, dátum aktualizácie a vlastná poznámka", "c": "Inšpirácia RADIM"},{"t": "Knižnica: obľúbené, história, poznámky a prehľad 'Čo sa zmenilo' v zákonoch", "c": "Inšpirácia RADIM"},{"t": "Kalkulačky lehôt: odvolanie, odpor, pokuta na mieste (blokové konanie), premlčanie; tolerancia rýchlosti; kontrola dychových skúšok", "c": "Inšpirácia RADIM"},{"t": "Vlastné vyhlášky obce: vložiť text, odfotiť alebo nahrať PDF (prepis), vyhľadávať a zdieľať odkazom", "c": "Inšpirácia RADIM"},{"t": "Kvízy na precvičenie (priestupky, trestné činy, dopravné značky): chyby, XP, série dní, rebríček", "c": "Inšpirácia RADIM"},{"t": "Dopravné značky: zoznam a kvíz 'Poznaj značku' (vlastné alebo voľné obrázky, nekopírovať cudzie)", "c": "Inšpirácia RADIM"},{"t": "Zdieľanie položky odkazom, ktorý sa otvorí priamo v appke", "c": "Inšpirácia RADIM"},{"t": "Obsah zákonov brať zo Zbierky zákonov (Slov-Lex) a kontrolovať aktuálnosť; pri každej položke dátum overenia", "c": "Overiť"},{"t": "Neskopírovať RADIM: vlastný názov, dizajn, texty a ikony; inšpirovať sa len funkciami", "c": "Overiť"},{"t": "Zákony: kompletné znenia (zákon > paragraf > odsek) offline, s vyhľadávaním v celom texte", "c": "Zákony"},{"t": "Pomôcky k pokutám: karta (pokuta, postup, lehoty) s odkazom na presný paragraf v úplnom znení", "c": "Zákony"},{"t": "Postup aktualizácie zákonov: stiahnuť platné znenie zo Slov-Lexu, premeniť na dáta, zobraziť 'účinné od' a dátum overenia", "c": "Zákony"},{"t": "Plán služieb: hodiny jednotlivých služieb a mesačný súčet hodín (vrátane nadčasov)", "c": "Služby"},{"t": "Plán služieb: vlastné typy služieb (názov, farba, hodiny) a týždenný pohľad", "c": "Služby"},{"t": "Plán služieb: záloha a export do kalendára telefónu", "c": "Služby"}];
const IKEY = 'napady.v1';
// Fajky sa ukladajú podľa textu nápadu (nie poradia), aby sa pri vyradení položky neposunuli.
const idone = { get() { try { return JSON.parse(localStorage.getItem(IKEY)) || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(IKEY, JSON.stringify(v)); } catch (e) {} } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderNapady() {
  const d = idone.get();
  view.innerHTML = `<p class="note">Nápady a úlohy, nech na ne nezabudneme. · verzia ${VERSION}</p>` + IDEAS.map((x, i) =>
    `<label class="card idea"><input type="checkbox" data-i="${i}" ${d[x.t] ? 'checked' : ''}><span><b>${esc(x.t)}</b><small>${esc(x.c)}</small></span></label>`).join('');
  view.querySelectorAll('[data-i]').forEach(c => c.onchange = () => { const v = idone.get(); v[IDEAS[c.dataset.i].t] = c.checked; idone.set(v); });
}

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
    <p class="note" style="margin:6px 0 0">Dáta (plán služieb, lehoty, poznámky, nápady) sú len v tomto prehliadači. Ak ho vymažeš alebo zmeníš telefón, stratia sa. Zálohu si ulož do súboru a odlož (napr. do cloudu alebo si ju pošli e-mailom).</p>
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
  <p class="note">Verzia appky ${VERSION}.</p>`;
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

const modules = {
  domov: { title: 'Služobná pomôcka', render: () => Domov.render(view, esc, { go: show, lehoty: store.get(), Lehoty, Sluzby }) },
  napady: { title: 'Nápady a úlohy', render: renderNapady },
  zaloha: { title: 'Záloha a obnova', render: renderZaloha },
  sluzby: { title: 'Plán služieb', render: () => Sluzby.render(view, esc) },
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
const LS = { mode: '14', ext: null, form: false, draft: null };   // vybraná lehota vo formulári doručenky; id spisu s otvoreným predĺžením
const SUB = {
  doruc: { label: 'Doručenky', name: 'Názov písomnosti / číslo doručenky (bez osobných údajov)', ph: 'napr. Rozhodnutie č. 12/2026', date: 'Dátum pridelenia' },
  spisy: { label: 'Spisy', name: 'Číslo spisu (bez osobných údajov)', ph: 'napr. ČVS: ORP-123/2026', date: 'Dátum pridelenia spisu' }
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
  ${closed.length ? `<details class="closed"><summary>${sub === 'doruc' ? 'Vybavené doručenky' : 'Vybavené spisy'} (${closed.length})</summary>${closed.map(card).join('')}</details>` : ''}
  <details class="help"><summary>Ako sa počíta lehota</summary><p>Lehota sa počíta v kalendárnych dňoch a <b>deň pridelenia sa ráta ako prvý deň</b> (pridelené 1.12. na 14 dní = koniec 14.12.). Neposúva sa cez víkend ani sviatok. „Posledná služba“ je posledný deň s Dennou, Nočnou alebo 8-hodinovou službou pred koncom lehoty; ak to nie je denná, ukáže sa aj posledná denná. Vždy over podľa platného predpisu a pokynu.</p></details>`;

  const $ = id => document.getElementById(id), rer = () => renderLehoty();
  const upd = (id, fn) => { const arr = store.get(), it = arr.find(x => x.id == id); if (it) { fn(it); store.set(arr); } rer(); };
  view.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { sub = b.dataset.sub; LS.ext = null; LS.form = false; LS.draft = null; rer(); });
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
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (await ask('Zmazať tento záznam?')) { store.set(store.get().filter(x => x.id != b.dataset.del)); rer(); }
  });
  function msg(id, t) { $(id).textContent = t; }

  function card(x) {
    const ref = x.last != null ? Math.min(x.last, x.end) : x.end, refLeft = L.daysLeft(ref, today);
    const cls = x.closed ? 'done' : x.mode === 'obratom' || x.left < 0 || refLeft <= 1 ? 'bad' : refLeft <= 5 ? 'warn' : '';
    const txt = x.closed ? (x.kind === 'spisy' ? 'vybavené' : DSTATES.find(s => s[0] === L.stateOf(x))[1].toLowerCase())
      : x.mode === 'obratom' ? 'obratom' : x.left < 0 ? `po lehote ${-x.left} d` : x.left === 0 ? 'dnes koniec' : `zostáva ${x.left} d`;
    const how = x.kind === 'spisy' ? `${x.amount || 30} dní` : x.mode === 'obratom' ? 'obratom' : x.mode === 'datum' ? 'do dátumu' : `${x.amount} ${x.unit || 'dní'}`;
    let srv = '';
    if (!x.closed) {
      if (x.mode === 'obratom') { const nx = L.nextWork(today, getDay); srv = nx != null ? `Najbližšia služba: <b>${L.fmtD(nx)}</b>` : 'Najbližšiu službu nemáš v pláne.'; }
      else if (x.left >= 0) {
        const short = planEnd == null || planEnd < x.end;   // plán služieb nesiaha až po koniec lehoty
        srv = x.last != null ? `Posledná ${short ? 'naplánovaná ' : ''}služba pred koncom: <b>${L.fmtD(x.last)}</b> ${esc(Sluzby.label(getDay(iso(x.last))).replace(/ \d.*$/, ''))}` : '<span class="todo">Do konca lehoty nemáš v pláne žiadnu službu.</span>';
        if (x.last != null && L.typeAt(getDay, x.last) !== 'D') {
          const ld = L.lastDay(x.end, today, getDay);
          srv += `<br>${ld != null ? `Posledná denná pred koncom: <b>${L.fmtD(ld)}</b>` : '<span class="todo">Pred koncom lehoty nemáš dennú službu.</span>'}`;
        }
        if (short) srv += `<br><span class="todo">${planEnd == null ? 'Plán služieb je prázdny.' : `Plán služieb máš vyplnený len do ${L.fmt(planEnd)}.`}</span>`;
      }
    }
    const ext = x.ext && x.ext.length ? `<br>Predĺžené ${x.ext.length}×: ${L.fmt(L.calEnd(x.date, x.amount || 30, 'dni'))} → ${x.ext.map(e => L.fmt(L.parse(e.to))).join(' → ')} <button class="lnk" data-undo="${x.id}">zrušiť posledné</button>` : '';
    const warnExt = x.kind === 'spisy' && !x.closed && x.left <= SPIS_WARN ? `<div class="hint">Ak to nestihneš, požiadaj nadriadeného o predĺženie včas (pred koncom lehoty).</div>` : '';
    const extForm = LS.ext == x.id ? `<div class="extf"><label>Predĺžené do</label><input id="ext" type="date" value="${iso(x.end + 14 * 86400000)}"><div id="lmsg" class="todo"></div><button class="btn" id="exs">Uložiť predĺženie</button></div>` : '';
    const acts = x.kind === 'spisy'
      ? `${x.done ? '' : `<button class="btn sm" data-ext="${x.id}">Predĺžiť</button>`}<button class="btn sm ${x.done ? '' : 'pri'}" data-done="${x.id}">${x.done ? 'Vrátiť medzi otvorené' : '✓ Vybavené'}</button>`
      : `<div class="segs">${DSTATES.map(([k, t]) => `<button class="${L.stateOf(x) === k ? 'on' : ''}" data-st="${x.id}:${k}">${t}</button>`).join('')}</div>`;
    return `<div class="card item ${cls}">
      <div class="ih"><div><b>${esc(x.name)}</b>
        <small>pridelené ${L.fmt(L.parse(x.date))} · ${how}<br>koniec: <b>${L.fmt(x.end)}</b>${ext}</small></div>
        <span class="badge ${cls}">${txt}</span></div>
      ${srv ? `<div class="srv">${srv}</div>` : ''}${warnExt}
      <div class="acts">${acts}<button class="icon del" data-del="${x.id}" title="Zmazať" aria-label="Zmazať"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>${extForm}</div>`;
  }
}

let cur = '';
function show(m) {
  if (m === 'kalk' && cur === 'kalk') Kalk.home();   // opätovné ťuknutie na Pomôcky = späť do menu
  cur = m;
  if (m !== 'domov') Domov.stop();
  titleEl.textContent = modules[m].title;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  document.getElementById('ideas').classList.toggle('on', m === 'napady');
  document.getElementById('bkbtn').classList.toggle('on', m === 'zaloha');
  bkDot();
  modules[m].render();
}
document.getElementById('ideas').onclick = () => show('napady');
document.getElementById('bkbtn').onclick = () => show('zaloha');
document.getElementById('tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.m); };

// ===== PIN zámok =====
// Dočasne vypnuté (zadávateľ, 12/2026): kód je pripravený, na konci sa zapne. Zapnutie: PIN_ON = true.
const PIN_ON = false;
const pin = PinLock.create(localStorage);
const lockEl = document.getElementById('lock');
let buf = '', first = '', mode = 'enter', waitT = null;

function drawLock(msg) {
  const title = mode === 'setup1' ? 'Nastav 4-miestny kód' : mode === 'setup2' ? 'Zopakuj kód' : 'Zadaj kód';
  lockEl.innerHTML = `<h2>${title}</h2>
  <div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < buf.length ? 'f' : ''}"></i>`).join('')}</div>
  <div class="msg">${msg || ''}</div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
  <button class="ghost" disabled></button><button data-k="0">0</button><button data-k="x">⌫</button></div>
  ${mode === 'enter' ? '<button class="link" id="forgot">Zabudnutý kód</button>' : ''}<small class="ver">verzia ${VERSION}</small>`;
  lockEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => key(b.dataset.k));
  const f = document.getElementById('forgot');
  if (f) f.onclick = () => {
    ask('Zabudnutý kód sa dá obnoviť len zmazaním všetkých dát v appke (plán služieb, lehoty, nápady, poznámky v zákonoch). Zmazať všetko?', 'Zmazať všetko').then(ok => { if (ok) {
      pin.wipeAll(dataKeys()); mem = []; Sluzby.reset(); start();
    } });
  };
}
// Všetky kľúče s dátami appky. Pri novom module sem doplň jeho kľúče (inak ich „Zabudnutý kód“ nezmaže).
// Nemazať naslepo celý localStorage: na spoločnej doméne (napr. GitHub Pages) by zmazal aj dáta iných stránok.
function dataKeys() { return [KEY, IKEY].concat(Sluzby.KEYS, Zakony.KEYS, [Zaloha.LAST]); }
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
    await pin.setPin(code); return unlock();
  }
  const r = await pin.check(code);
  if (r.ok) return unlock();
  if (r.wait) {
    let left = r.wait; buf = '';
    const tick = () => { if (left <= 0) { waitT = null; drawLock(); return; } drawLock(`Príliš veľa pokusov. Počkaj ${left} s`); left--; waitT = setTimeout(tick, 1000); };
    return tick();
  }
  bad(`Nesprávny kód (zostáva ${r.left} pokusov)`);
}
function unlock() { buf = ''; first = ''; lockEl.hidden = true; lockEl.innerHTML = ''; }
function lock() { buf = ''; first = ''; mode = pin.hasPin() ? 'enter' : 'setup1'; lockEl.hidden = false; drawLock(); }
// Štartovacia obrazovka: logo + tlačidlo Vstúpiť; potom obrazovka s kódom (ak je PIN zapnutý).
const splashEl = document.getElementById('splash');
function splash() {
  splashEl.hidden = false;
  splashEl.innerHTML = `<img src="icons/icon.svg" alt=""><h1>Služobná pomôcka</h1><p>Zákony · Lehoty · Služby</p><button class="btn" id="enter">Vstúpiť</button><small class="ver">verzia ${VERSION}</small>`;
  document.getElementById('enter').onclick = () => { splashEl.hidden = true; splashEl.innerHTML = ''; if (PIN_ON) lock(); };
}
function start() { lockEl.hidden = true; show('domov'); splash(); }

if (!PIN_ON) document.getElementById('lockbtn').hidden = true;
document.getElementById('lockbtn').onclick = () => { if (PIN_ON && pin.hasPin()) lock(); };
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (PIN_ON && hiddenAt && Date.now() - hiddenAt > 60000 && pin.hasPin() && lockEl.hidden) lock();
});

start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
