// Modul Zákony a pokuty: dáta + vyhľadávanie + zobrazenie.
// DÁTA SÚ ZATIAĽ LEN UKÁŽKA ŠTRUKTÚRY. Pole, ktoré chýba (null), sa v appke zobrazí ako "doplniť".
// Pred ostrým použitím treba každú položku overiť v platnom znení (Slov-Lex) a vyplniť 'overene'.
(function (root) {
  const CATEGORIES = [
    { id: 'cestna', name: 'Cestná premávka', icon: '🚗' },
    { id: 'priestupky', name: 'Priestupky', icon: '⚖️' },
    { id: 'pz', name: 'Policajný zbor', icon: '👮' },
    { id: 'trestne', name: 'Trestné činy', icon: '🔒' },
    { id: 'zbrane', name: 'Zbrane a strelivo', icon: '🔫' },
    { id: 'sbs', name: 'SBS', icon: '🛡️' },
    { id: 'taxi', name: 'Cestná doprava (TAXI)', icon: '🚕' },
    { id: 'vlaky', name: 'Vlaková doprava', icon: '🚆' },
    { id: 'nefajciari', name: 'Ochrana nefajčiarov', icon: '🚭' },
    { id: 'psy', name: 'Držanie psov', icon: '🐕' },
    { id: 'cudzinci', name: 'Pobyt cudzincov', icon: '🌍' },
    { id: 'znacky', name: 'Dopravné značky', icon: '🛑' },
    { id: 'sadzobnik', name: 'Sadzobník pokút', icon: '💶' }
  ];

  // Predpisy (zatiaľ len kolónky: číslo a názov podľa zadávateľa; znenia sa dopĺňajú neskôr zo Zbierky zákonov).
  // kind:'law'. Odkaz vedie na stránku predpisu v Slov-Lexe. verified:null = znenie ešte nie je overené ani vložené.
  const law = (id, cat, num, year, no, name) => ({
    id, kind: 'law', cat, num, name, title: `Zákon č. ${num} ${name}`, provision: num, text: null, offenceBy: null,
    fineBlock: null, fineAdmin: null, verified: null, source: `https://static.slov-lex.sk/static/SK/ZZ/${year}/${no}/`
  });
  const LAWS = [
    law('z-8-2009', 'cestna', '8/2009 Z. z.', 2009, 8, 'o cestnej premávke'),
    law('z-372-1990', 'priestupky', '372/1990 Zb.', 1990, 372, 'o priestupkoch'),
    law('z-300-2005', 'trestne', '300/2005 Z. z.', 2005, 300, 'Trestný zákon'),
    law('z-301-2005', 'trestne', '301/2005 Z. z.', 2005, 301, 'Trestný poriadok'),
    law('z-190-2003', 'zbrane', '190/2003 Z. z.', 2003, 190, 'o strelných zbraniach a strelive'),
    law('z-473-2005', 'sbs', '473/2005 Z. z.', 2005, 473, 'o poskytovaní služieb v oblasti súkromnej bezpečnosti'),
    law('z-56-2012', 'taxi', '56/2012 Z. z.', 2012, 56, 'o cestnej doprave'),
    law('z-513-2009', 'vlaky', '513/2009 Z. z.', 2009, 513, 'o dráhach'),      // zadávateľ uviedol 181/2009; to je novela zákona o Justičnej akadémii
    law('z-377-2004', 'nefajciari', '377/2004 Z. z.', 2004, 377, 'o ochrane nefajčiarov'),   // zadávateľ uviedol 159/2004; názov zákona 377/2004 potvrdený
    law('z-282-2002', 'psy', '282/2002 Z. z.', 2002, 282, 'o niektorých podmienkach držania psov'),
    law('z-404-2011', 'cudzinci', '404/2011 Z. z.', 2011, 404, 'o pobyte cudzincov'),
    law('z-171-1993', 'pz', '171/1993 Z. z.', 1993, 171, 'o Policajnom zbore')
  ];

  // Schéma položky:
  // id, cat, title, provision (porušené ustanovenie), text (znenie), offenceBy (kvalifikácia),
  // fineBlock (bloková pokuta), fineAdmin (správne konanie), verified (dátum overenia 'YYYY-MM-DD'|null), source (URL)
  const SRC8 = 'https://static.slov-lex.sk/pdf/SK/ZZ/2009/8/ZZ_2009_8_20261201.pdf';
  const ITEMS = LAWS.concat([
    {   // Znenie je doslovne z Úplného znenia zákona (Zbierka zákonov, časová verzia účinná od 1. 12. 2026 do 31. 12. 2026); poznámky pod čiarou vynechané.
      id: 'c-technicky-stav', cat: 'cestna', title: 'Technický stav vozidla',
      provision: '§ 4 ods. 1 písm. a) zákona č. 8/2009 Z. z.',
      text: 'Vodič je povinný použiť na jazdu len vozidlo, ktoré možno prevádzkovať v cestnej premávke.',
      offenceBy: '§ 22 ods. 1 písm. l) zákona č. 372/1990 Zb.',
      fineBlock: 'do 50 €', fineAdmin: 'do 100 €',
      fineNote: 'Pokuty podľa § 22 zákona č. 372/1990 Zb.: bloková pokuta do 50 € (ods. 3 písm. e), správne konanie do 100 € (ods. 2 písm. g). Priestupok podľa § 22 ods. 1 písm. l) sa pri splnení podmienok § 84 ods. 1 prejedná vždy v blokovom konaní (ods. 4). Znenie § 22 bolo dodané 7. 12. 2026, ešte nie je overené v Slov-Lexe (dátum účinnosti nie je uvedený).',
      severeFines: 'Ak ide o závažnejší spôsob konania, § 22 ods. 1 hovorí o iných priestupkoch:\n' +
        '• písm. i) použitie vozidla, ktoré nie je schválené na prevádzku v cestnej premávke, je vyradené z cestnej premávky, je vyradené z evidencie alebo je dočasne vyradené z evidencie (bod 1), alebo má tabuľku s evidenčným číslom, ktorá nie je pridelená tomuto vozidlu (bod 2): v blokovom konaní možno uložiť pokutu do 650 € (ods. 3 písm. a); v správnom konaní od 150 € do 800 € a zákaz činnosti do troch rokov (ods. 2 písm. c).\n' +
        '• písm. k) iným spôsobom ako v písm. a) až i) sa dopustí porušenia pravidiel cestnej premávky závažným spôsobom podľa osobitného predpisu: v blokovom konaní možno uložiť pokutu do 150 € (ods. 3 písm. d); v správnom konaní od 60 € do 300 € a zákaz činnosti do dvoch rokov (ods. 2 písm. f).',
      severe: '§ 137 ods. 2 zákona č. 8/2009 Z. z.: Porušením pravidiel cestnej premávky závažným spôsobom je\n' +
        'o) vedenie\n 1. vozidla neschváleného na prevádzku v cestnej premávke,\n 2. vozidla, ktoré má pozastavenú prevádzku,\n 3. vozidla vyradeného z cestnej premávky,\n 4. vozidla dočasne vyradeného z evidencie,\n 5. vozidla vyradeného z evidencie,\n 6. vozidla vybaveného svetelným zariadením, ktoré nespĺňa podmienky na prevádzkovanie v cestnej premávke,\n 7. vozidla zachovávajúceho pôvodný charakter kolobežky, bez ohľadu na jeho vybavenie sedadlom alebo samovyvažovacieho vozidla založeného na vnútornej nestabilnej rovnováhe, ktorého elektromotor umožňuje vyvinúť rýchlosť vyššiu ako 25 km/h,\n' +
        'ab) jazda s vozidlom s nebezpečnými chybami v rámci technického stavu vozidla alebo jazda s vozidlom s nebezpečnými chybami v rámci upevnenia nákladu.',
      sad: { annex: 1, sec: '§ 4 ', ref: 'ods. 1 písm. a)' },
      verified: '2026-12-07', verifiedNote: 'Zbierka zákonov, znenie účinné od 1. 12. 2026 do 31. 12. 2026', source: SRC8
    }
  ,{   // Znenie doslovne z úplného znenia zákona 8/2009 (časová verzia účinná od 1. 12. 2026 do 31. 12. 2026); poznámky pod čiarou vynechané.
      id: 'c-bezpecnostny-pas', cat: 'cestna', title: 'Nepoužitie bezpečnostného pásu',
      provision: '§ 8 ods. 1 zákona č. 8/2009 Z. z.',
      text: '(1) Osoba sediaca na sedadle povinne vybavenom bezpečnostným pásom alebo iným zadržiavacím zariadením je povinná toto zariadenie použiť; to neplatí pre\n' +
        'a) vodiča vozidla ozbrojených síl, zahraničných ozbrojených síl, ozbrojených bezpečnostných zborov, ozbrojených zborov, Vojenskej polície, obecnej polície, Hasičského a záchranného zboru, ostatných hasičských jednotiek, Horskej záchrannej služby, záchrannej zdravotnej služby, banskej záchrannej služby, Vojenského spravodajstva, Slovenskej informačnej služby a prepravované osoby, ak si to vyžaduje plnenie ich úloh,\n' +
        'b) inštruktora autoškoly, ktorý vykonáva činnosť podľa § 7 ods. 1,\n' +
        'c) osobu s telesnou výškou menšou ako 150 cm s výnimkou osoby, ktorá je povinná používať zadržiavacie zariadenie podľa podmienok ustanovených v osobitnom predpise,\n' +
        'd) vodiča vozidla taxislužby pri zmluvnej preprave osôb v obci,\n' +
        'e) osobu, ktorá nemôže byť pripútaná zo zdravotných dôvodov; takáto osoba sa musí preukázať osvedčením o oslobodení od použitia bezpečnostných systémov vozidla.\n\n' +
        '(2) Výnimka podľa odseku 1 písm. c) a d) sa nevzťahuje na osobu, ktorá sa prepravuje na mieste, ktoré je chránené pred účinkami nárazu vozidla airbagom.',
      offenceBy: '§ 22 ods. 1 písm. l) zákona č. 372/1990 Zb.',
      fineBlock: 'do 50 €', fineAdmin: 'do 100 €',
      fineNote: 'Pokuty podľa § 22 zákona č. 372/1990 Zb.: bloková pokuta do 50 € (ods. 3 písm. e), správne konanie do 100 € (ods. 2 písm. g). Pri splnení podmienok § 84 ods. 1 sa prejedná vždy v blokovom konaní (ods. 4). Znenie § 22 bolo dodané 7. 12. 2026, ešte nie je overené v Slov-Lexe (dátum účinnosti nie je uvedený).',
      sad: { annex: 1, sec: '§ 8 ', ref: 'ods. 1' },
      verified: '2026-12-07', verifiedNote: 'Zbierka zákonov, znenie účinné od 1. 12. 2026 do 31. 12. 2026', source: SRC8
    }
  ,{   // Znenie doslovne z úplného znenia zákona 8/2009 (časová verzia účinná od 1. 12. 2026 do 31. 12. 2026); poznámky pod čiarou vynechané.
      id: 'c-dopravne-znacenie', cat: 'cestna', title: 'Nerešpektovanie dopravného značenia',
      provision: '§ 3 ods. 2 písm. b) zákona č. 8/2009 Z. z.',
      text: '(2) Účastník cestnej premávky je ďalej povinný\nb) poslúchnuť pokyn vyplývajúci z dopravnej značky alebo dopravného zariadenia,',
      offenceBy: '§ 22 ods. 1 písm. l) zákona č. 372/1990 Zb.', fineBlock: 'do 50 €', fineAdmin: 'do 100 €',
      fineNote: 'Platí pre všetky dopravné značky okrem zákazu vjazdu pre vozidlá nad 12 t. Pokuty podľa § 22 zákona č. 372/1990 Zb.: bloková do 50 € (ods. 3 písm. e), správne konanie do 100 € (ods. 2 písm. g); pri splnení podmienok § 84 ods. 1 sa prejedná vždy v blokovom konaní (ods. 4). Konkrétne sumy podľa druhu značky sú v sadzobníku.\n\nZákaz vjazdu pre vozidlá s najväčšou prípustnou celkovou hmotnosťou nad 12 000 kg (alebo jazdnú súpravu nad 12 000 kg): priestupok podľa § 22 ods. 1 písm. j) zákona č. 372/1990 Zb. (nie je to závažnejší spôsob konania podľa § 137). Bloková pokuta do 1 000 € (ods. 3 písm. c), správne konanie 1 500 € (ods. 2 písm. e).\n\nZnenie § 22 bolo dodané 7. 12. 2026, ešte nie je overené v Slov-Lexe (dátum účinnosti nie je uvedený).',
      sad: { annex: 1, sec: '§ 3 ', ref: 'ods. 2 písm. b)', items: ['1', '2', '3', '4', '5', '7'] },
      verified: '2026-12-07', verifiedNote: 'Zbierka zákonov, znenie účinné od 1. 12. 2026 do 31. 12. 2026', source: SRC8
    }
  ,{   // Znenie § 3 doslovne z úplného znenia zákona 8/2009; § 137 ods. 2 písm. h) doslovne.
      id: 'c-jazda-na-cervenu', cat: 'cestna', title: 'Jazda na červenú',
      provision: '§ 3 ods. 2 písm. b) zákona č. 8/2009 Z. z.',
      text: '(2) Účastník cestnej premávky je ďalej povinný\nb) poslúchnuť pokyn vyplývajúci z dopravnej značky alebo dopravného zariadenia,',
      offenceBy: '§ 22 ods. 1 písm. k) zákona č. 372/1990 Zb.', fineBlock: 'do 150 €', fineAdmin: '60 – 300 € a zákaz činnosti do 2 rokov',
      fineNote: 'Pokuty podľa § 22 zákona č. 372/1990 Zb.: bloková do 150 € (ods. 3 písm. d), správne konanie od 60 € do 300 € a zákaz činnosti do dvoch rokov (ods. 2 písm. f). Znenie § 22 bolo dodané 7. 12. 2026, ešte nie je overené v Slov-Lexe (dátum účinnosti nie je uvedený).',
      severe: '§ 137 ods. 2 zákona č. 8/2009 Z. z.: Porušením pravidiel cestnej premávky závažným spôsobom je\nh) nezastavenie vozidla na pokyn STOJ! dávaný policajtom, vojenským policajtom alebo inou oprávnenou osobou, alebo na signál svetelného signalizačného zariadenia s červeným svetlom „Stoj!“,',
      sad: { annex: 1, sec: '§ 3 ', ref: 'ods. 2 písm. b)', items: ['6'] },
      verified: '2026-12-07', verifiedNote: 'Zbierka zákonov, znenie účinné od 1. 12. 2026 do 31. 12. 2026', source: SRC8
    }
  ]);

  // Sadzobník pokút (sadzobnik.js, generované z PDF). Každá príloha je v Zákonoch samostatná položka (kind:'sad').
  const SAD = typeof module !== 'undefined' ? require('./sadzobnik.js') : root.Sadzobnik;
  const SAD_CAT = { 1: 'sadzobnik', 2: 'sadzobnik', 3: 'sadzobnik', 4: 'sadzobnik', 5: 'sadzobnik', 6: 'sadzobnik', 7: 'sadzobnik', 8: 'sadzobnik' };   // všetky prílohy len vo vlastnej kategórii; k priestupkom neskôr len údaj „sadzobník: N €“
  const nz = s => [...String(s || '')].map(c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).join('').toLowerCase();
  const SADITEMS = SAD.annexes.map(a => ({
    id: 's-' + a.n, kind: 'sad', cat: SAD_CAT[a.n], annex: a.n,
    title: 'Sadzobník pokút: ' + a.short, provision: `Príloha č. ${a.n} · ${a.law}`,
    hay: a.rows.map(r => [r.x, r.r, r.n].join(' ')).join(' '), text: null, offenceBy: null
  }));
  ITEMS.push(...SADITEMS);

  // Vyhľadávanie v názve, paragrafe aj texte; bez ohľadu na diakritiku; všetky slová musia sedieť.
  function search(items, q, cat) {
    const words = nz(q).split(/\s+/).filter(Boolean);
    return items.filter(it => {
      if (cat && it.cat !== cat) return false;
      const hay = nz([it.title, it.provision, it.text, it.offenceBy, it.hay].join(' '));
      return words.every(w => hay.includes(w));
    });
  }

  function highlight(text, q, esc) {
    const words = nz(q).split(/\s+/).filter(Boolean);
    if (!words.length) return esc(text);
    const n = nz(text), mark = new Array(n.length).fill(false);
    words.forEach(w => { let i = n.indexOf(w); while (i !== -1) { for (let k = i; k < i + w.length; k++) mark[k] = true; i = n.indexOf(w, i + w.length); } });
    const chars = [...text]; let out = '', on = false;
    chars.forEach((c, i) => { if (mark[i] && !on) { out += '<mark>'; on = true; } if (!mark[i] && on) { out += '</mark>'; on = false; } out += esc(c); });
    return out + (on ? '</mark>' : '');
  }

  // Riadky prílohy zoskupené do blokov (blok = paragraf/nadpis/odkaz „ods.“ + jeho body), aby filter ukázal aj súvislosti.
  function sadBlocks(annex, q) {
    const words = nz(q).split(/\s+/).filter(Boolean), blocks = [];
    annex.rows.forEach(r => {
      if (r.t !== 'row' || r.r || !blocks.length) blocks.push({ sec: r.t === 'sec' || r.t === 'head' ? r : null, rows: r.t === 'row' ? [r] : [] });
      else blocks[blocks.length - 1].rows.push(r);
    });
    // paragraf platí pre všetky nasledujúce bloky, kým nepríde ďalší
    let cur = null; blocks.forEach(b => { if (b.sec) cur = b.sec; b.under = cur; });
    if (!words.length) return blocks;
    return blocks.filter(b => { const h = nz([b.under && b.under.x].concat(b.rows.map(r => [r.x, r.r, r.n].join(' '))).join(' ')); return words.every(w => h.includes(w)); });
  }
  const api = { CATEGORIES, ITEMS, SAD, search, highlight, nz, sadBlocks, sadLines };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ===== zobrazenie =====
  const FK = 'zakony.fav.v1', NK = 'zakony.note.v1';
  api.KEYS = [FK, NK];                        // všetky kľúče modulu (na úplné zmazanie dát)
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const S = { q: '', cat: '', open: '', fav: false, sq: '', zn: '', from: '' };   // zn: zákon, ktorý má otvorenú čítačku; from: položka, z ktorej sa do zákona prešlo (na návrat)

  const pl = n => `${n} ${n === 1 ? 'položka' : n >= 2 && n <= 4 ? 'položky' : 'položiek'}`;   // 1 položka, 2–4 položky, 0 a 5+ položiek
  api.render = function (view, esc) {
    if (S.open) return detail(view, esc);
    const favs = ls.get(FK);
    const laws = id => ITEMS.filter(i => i.kind === 'law' && i.cat === id);
    const count = id => ITEMS.filter(i => i.cat === id && i.kind !== 'law').length;
    let list = search(ITEMS, S.q, S.cat);
    if (S.cat && !S.q) list = list.filter(i => i.kind !== 'law');   // celý zákon je na vlastnom tlačidle, v zozname sú len jeho časti
    if (S.fav) list = list.filter(i => favs[i.id]);
    const browsing = !S.q && !S.cat && !S.fav;
    // hľadanie v texte zákonov (znenia sa načítajú pri prvom hľadaní)
    const lawIds = ITEMS.filter(i => i.kind === 'law' && (!S.cat || i.cat === S.cat) && root.Znenia && root.Znenia.has(i.id)).map(i => i.id);
    let myPars = '';   // „Moje najčastejšie“: paragrafy označené ♥ v čítačke (na vrchu kategórie a v Obľúbených)
    if (!S.q.trim() && root.Znenia && (S.cat || S.fav)) {
      const fids = ITEMS.filter(i => i.kind === 'law' && (!S.cat || i.cat === S.cat) && root.Znenia.has(i.id)).map(i => i.id);
      const mine = root.Znenia.favPars(fids);
      if (mine.some(m => m.loading) && !S.loadingFav) { S.loadingFav = true; root.Znenia.loadAll(mine.filter(m => m.loading).map(m => m.id)).then(() => { S.loadingFav = false; if (!S.open) api.render(view, esc); }); }
      const ready = mine.filter(m => !m.loading);
      S.myp = ready;
      if (ready.length) myPars = `<h3 class="ph">★ Moje najčastejšie</h3>` + ready.map((m, k) => `<button class="card res" data-myp="${k}"><b>§ ${esc(m.n)}${m.title ? ' ' + esc(m.title) : ''}</b><small>${esc(m.num)}</small></button>`).join('');
    }
    let inLaws = '';
    if (S.q.trim().length >= 2 && !S.fav && lawIds.length && root.Znenia) {
      if (!root.Znenia.ready(lawIds)) {
        inLaws = '<p class="note">Prehľadávam znenia zákonov…</p>';
        if (!S.loadingLaws) { S.loadingLaws = true; root.Znenia.loadAll(lawIds).then(() => { S.loadingLaws = false; const q0 = document.getElementById('zq'); if (q0 && !S.open) { const pos = q0.selectionStart; api.render(view, esc); const n0 = document.getElementById('zq'); if (n0) { n0.focus(); n0.setSelectionRange(pos, pos); } } }); }
      } else {
        const hits = root.Znenia.searchAll(S.q, lawIds, 60, 20), nm = id => (ITEMS.find(i => i.id === id) || {}).num || id;
        inLaws = hits.length ? `<h3 class="ph">V znení zákonov</h3>` + hits.map((h, k) => `<button class="card res" data-lawhit="${k}"><b>§ ${esc(h.n)}${h.title ? ' ' + esc(h.title) : ''}</b><small>${esc(nm(h.id))}</small><small>${root.Znenia.hl(h.snip, S.q, esc)}</small></button>`).join('') : '';
        S.hits = hits;
      }
    }

    view.innerHTML = `
      <input id="zq" type="search" placeholder="Paragraf, priestupok, slovo z textu…" value="${esc(S.q)}">
      <div class="chips">
        <button data-fav class="${S.fav ? 'on' : ''}">♥ Obľúbené</button>
        ${S.cat ? `<button data-cat="" class="on">✕ ${esc(CATEGORIES.find(c => c.id === S.cat).name)}</button>` : ''}
      </div>
      ${browsing ? `<div class="grid">${CATEGORIES.map(c => `<button class="card cat" data-cat="${c.id}"><span>${c.icon}</span><b>${c.name}</b><small>${laws(c.id).length ? laws(c.id).map(l => `${esc(l.num)} ${esc(l.name)}`).join('<br>') : pl(count(c.id))}</small></button>`).join('')}</div>` : ''}
      ${S.cat && !S.q && laws(S.cat).length ? laws(S.cat).map(l => `<button class="card res law" data-open="${l.id}"><b>📖 ${esc(l.title)}</b></button>`).join('') : ''}
      ${myPars}
      ${browsing ? '' : (list.length ? list.map(i => `<button class="card res" data-open="${i.id}"><b>${highlight(i.title, S.q, esc)}</b><small>${highlight(i.provision || '', S.q, esc)}</small>${i.kind === 'sad' || i.kind === 'law' ? '' : i.verified ? '' : '<em>neoverené</em>'}</button>`).join('') : (S.cat && !S.q && laws(S.cat).length ? '<p class="note">Jednotlivé paragrafy a priestupky tohto zákona sa budú pridávať postupne.</p>' : (inLaws ? '' : '<p class="note">Nič sa nenašlo.</p>')))}
      ${inLaws}`;

    const q = document.getElementById('zq');
    q.oninput = () => { S.q = q.value; const pos = q.selectionStart; api.render(view, esc); const n = document.getElementById('zq'); n.focus(); n.setSelectionRange(pos, pos); };
    view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; api.render(view, esc); });
    view.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { S.open = b.dataset.open; S.sq = S.q; api.render(view, esc); });
    view.querySelectorAll('[data-myp]').forEach(b => b.onclick = () => { const h = S.myp[b.dataset.myp]; root.Znenia.open(h.id, h.n); S.zn = h.id; S.from = ''; S.sq = S.q; S.open = h.id; api.render(view, esc); });
    view.querySelectorAll('[data-lawhit]').forEach(b => b.onclick = () => { const h = S.hits[b.dataset.lawhit]; root.Znenia.open(h.id, h.n); S.zn = h.id; S.from = ''; S.sq = S.q; S.open = h.id; api.render(view, esc); });
    const f = view.querySelector('[data-fav]'); if (f) f.onclick = () => { S.fav = !S.fav; api.render(view, esc); };
  };

  function sadView(view, esc, it) {
    const a = SAD.annexes.find(x => x.n === it.annex), favs = ls.get(FK);
    const bl = sadBlocks(a, S.sq), hl = t => highlight(t, S.sq, esc);
    let last = null, html = '', anyRef = false;
    bl.forEach(b => {
      if (b.under && b.under !== last) { html += `<div class="sd-sec">${hl(b.under.x)}</div>`; last = b.under; }
      if (b.sec && b.sec.t === 'head') return;
      b.rows.forEach((r, k) => {
        const f = r.f === 'predložiť' ? (anyRef = true, '<b class="sd-f ref">predložiť</b>') : r.f === 'napomenutie' ? '<b class="sd-f nap">napomenutie</b>' : r.f ? `<b class="sd-f">${esc(r.f)}</b>` : '';
        const dep = r.n ? Math.min(3, r.n.split('.').filter(Boolean).length - 1) : 0;
        html += `<div class="sd-r d${dep}${k === 0 ? ' first' : ''}">${k === 0 && r.r ? `<div class="sd-ref">${hl(r.r)}</div>` : ''}<div class="sd-line"><span class="sd-n">${esc(r.n || '')}</span><span class="sd-x">${hl(r.x || '')}</span>${f}</div></div>`;
      });
    });
    view.innerHTML = `
      <div class="row"><button class="btn sm" id="zb">← Späť</button><button class="btn sm" id="zf">${favs[it.id] ? '♥ Obľúbené' : '♡ Pridať do obľúbených'}</button></div>
      <h2 class="dt">${esc(it.title)}</h2>
      <p class="note" style="margin-top:2px">Príloha č. ${a.n}: ${esc(a.title)}<br>${esc(a.law)}<br><b>${esc(SAD.source.split(' (')[0])}, ${esc(SAD.version)}</b></p>
      <input id="sq" type="search" placeholder="Hľadať v tejto prílohe…" value="${esc(S.sq)}">
      ${html || '<p class="note">Nič sa nenašlo.</p>'}
      ${anyRef ? `<p class="note">${esc(SAD.legend)}</p>` : ''}`;
    document.getElementById('zb').onclick = () => { S.open = ''; S.sq = ''; api.render(view, esc); };
    document.getElementById('zf').onclick = () => { favs[it.id] = !favs[it.id]; ls.set(FK, favs); sadView(view, esc, it); };
    const q = document.getElementById('sq');
    q.oninput = () => { S.sq = q.value; const pos = q.selectionStart; sadView(view, esc, it); const n = document.getElementById('sq'); n.focus(); n.setSelectionRange(pos, pos); };
  }

  // Kolónka „Sadzobník“ pri priestupku: len to, čo hovorí sadzobník k danému ustanoveniu (bez upozornenia, zadávateľ).
  function sadLines(sad) {
    const a = SAD.annexes.find(x => x.n === sad.annex), b = sadBlocks(a, '').find(b => b.under && b.under.x.startsWith(sad.sec) && b.rows[0] && b.rows[0].r === sad.ref);
    if (!b) return [];
    // sad.items: iba vybrané hlavné body (napr. ['6'] vezme riadky 6, 6.1, 6.2); úvodný riadok bez čísla ostáva.
    return sad.items ? b.rows.filter(r => !r.n || sad.items.includes(String(r.n).split('.')[0])) : b.rows;
  }
  // Závažnejší spôsob konania je zbalený (používa sa zriedka), otvorí sa ťuknutím.
  function severeCard(it, esc) {
    const v = [it.severe, it.severeFines].filter(Boolean).join('\n\n');
    return v ? `<details class="card f sev"><summary>Závažnejším spôsobom konania</summary><div class="pre">${esc(v)}</div></details>` : '';
  }
  function sadCard(it, esc) {
    if (!it.sad) return '';
    const rows = sadLines(it.sad);
    if (!rows.length) return '';
    return `<div class="card f"><small>Sadzobník (${esc(SAD.version)})</small>${rows.map(r => `<div class="sd-line"><span class="sd-n">${esc(r.n || '')}</span><span class="sd-x">${esc(r.x)}</span>${r.f ? `<b class="sd-f${r.f === 'predložiť' ? ' ref' : ''}">${esc(r.f)}</b>` : ''}</div>`).join('')}${rows.some(r => r.f === 'predložiť') ? `<p class="note" style="margin:6px 0 0">${esc(SAD.legend)}</p>` : ''}</div>`;
  }
  function detail(view, esc) {
    const it = ITEMS.find(i => i.id === S.open), favs = ls.get(FK), notes = ls.get(NK);
    if (it.kind === 'sad') return sadView(view, esc, it);
    if (it.kind === 'law' && root.Znenia && root.Znenia.has(it.id)) {   // úplné znenie zákona (čítačka v znenia.js)
      if (S.zn !== it.id) { root.Znenia.open(it.id); S.zn = it.id; S.from = ''; }
      return root.Znenia.render(view, esc, { title: it.title, back: () => { S.open = S.from; S.zn = ''; S.from = ''; api.render(view, esc); } });
    }
    // odkazy na paragrafy zákonov, ktorých znenie je v appke: z „Porušené ustanovenie“ aj z „Priestupok podľa“
    const refs = [];
    if (it.kind !== 'law' && root.Znenia) [it.provision, it.offenceBy].forEach(t => { const r = root.Znenia.parseRef(t); if (r && root.Znenia.has(r.law) && ITEMS.some(x => x.id === r.law) && !refs.some(q => q.law === r.law && q.par === r.par)) refs.push(r); });
    const row = (label, v) => v ? `<div class="card f"><small>${label}</small><div class="pre">${esc(v)}</div></div>` : it.verified ? '' : `<div class="card f"><small>${label}</small><div><span class="todo">doplniť</span></div></div>`;
    view.innerHTML = `
      <div class="row"><button class="btn sm" id="zb">← Späť</button><button class="btn sm" id="zf">${favs[it.id] ? '♥ Obľúbené' : '♡ Pridať do obľúbených'}</button></div>
      <h2 class="dt">${esc(it.title)}</h2>
      ${it.kind !== 'law' && it.verified ? `<div class="chips"><span class="chip">↻ Overené ${esc(it.verified.split('-').reverse().map(Number).join('. '))}</span><span class="chip">${esc(CATEGORIES.find(c => c.id === it.cat).name)} › ${esc(it.title)}</span></div>` : ''}
      <p class="note">${it.kind === 'law' ? 'Zatiaľ len názov predpisu. Znenie sa doplní zo Zbierky zákonov.' : it.verified ? (it.verifiedNote ? 'Znenie: ' + esc(it.verifiedNote) : '') : '⚠ Ukážkové dáta, neoverené'}</p>
      ${it.kind === 'law' ? row('Predpis', it.provision) + row('Znenie', it.text)
        : row('Znenie', it.text) + row('Porušené ustanovenie', it.provision) + row('Priestupok podľa', it.offenceBy) + `<div class="row">${row('Pokuta (bloková)', it.fineBlock)}${row('Správne konanie', it.fineAdmin)}</div>`
        + (it.fineNote ? `<p class="note" style="margin:0 4px 10px">${esc(it.fineNote)}</p>` : '') + severeCard(it, esc) + sadCard(it, esc)}
      ${refs.map((r, n) => `<button class="btn sec" data-zref="${n}">📖 Otvoriť § ${esc(r.par)} (zákon č. ${esc(r.law.slice(2).replace('-', '/'))})</button>`).join('')}
      <div class="card f"><small>Moja poznámka</small><textarea id="zn" rows="3" placeholder="Vlastné postrehy k tomuto ustanoveniu…">${esc(notes[it.id] || '')}</textarea></div>
      ${it.source ? `<p class="note">Zdroj: <a href="${esc(it.source)}" target="_blank" rel="noopener">Zbierka zákonov</a></p>` : ''}`;
    document.getElementById('zb').onclick = () => { S.open = ''; api.render(view, esc); };
    document.getElementById('zf').onclick = () => { favs[it.id] = !favs[it.id]; ls.set(FK, favs); detail(view, esc); };
    document.getElementById('zn').oninput = e => { notes[it.id] = e.target.value; ls.set(NK, notes); };
    view.querySelectorAll('[data-zref]').forEach(b => b.onclick = () => { const r = refs[b.dataset.zref]; root.Znenia.open(r.law, r.par, r.ods, r.pism); S.from = it.id; S.zn = r.law; S.open = r.law; api.render(view, esc); });
  }

  root.Zakony = api;
})(typeof self !== 'undefined' ? self : this);
