// Úplné znenia zákonov (čítačka): obsah, skok na §, hľadanie v texte, odseky, poznámky pod čiarou, obľúbené a poznámky.
// Dáta: znenia/<id>.json (generuje tools/parse_zakon.py z PDF úplného znenia zo Slov-Lexu). Čistá logika je testovateľná v Node.
(function (root) {
  const AVAILABLE = ['z-8-2009', 'z-372-1990', 'z-300-2005', 'z-301-2005', 'z-190-2003', 'z-473-2005', 'z-56-2012', 'z-513-2009', 'z-377-2004', 'z-282-2002','z-404-2011','z-171-1993'];   // zákony, ktorých znenie je v appke (id položky v Zákonoch = názov súboru)

  // malé písmená bez diakritiky; dĺžka sa zachová (po znakoch), aby sa dali označiť nájdené miesta
  const fold = s => [...String(s == null ? '' : s)].map(c => c.normalize('NFD')[0].toLowerCase()).join('');
  const words = q => fold(q).split(/\s+/).filter(Boolean);
  const plain = x => String(x || '').replace(/⟦[0-9a-z]+⟧/g, '');
  const parText = p => plain([p.title, p.group, p.blocks.map(b => b.l + ' ' + b.x).join(' ')].join(' '));

  // „§ 4 ods. 1 písm. a) zákona č. 8/2009 Z. z.“ -> { law:'z-8-2009', par:'4', ods:'1', pism:'a' } alebo null
  function parseRef(prov) {
    const m = /§\s*(\d+[a-z]*)(?:\s+ods\.\s*(\d+[a-z]?))?(?:\s+písm\.\s*([a-z]{1,2})\))?[^§]*?zákona\s+č\.\s*(\d+)\/(\d{4})/i.exec(String(prov || ''));
    return m ? { law: 'z-' + m[1 + 3] + '-' + m[5], par: m[1], ods: m[2] || '', pism: m[3] || '' } : null;
  }
  // vstup „22“, „§ 22“, „4a“ -> paragraf alebo null
  function jump(doc, s) {
    const n = String(s || '').replace(/[§\s]/g, '').toLowerCase();
    return n ? doc.paragraphs.find(p => p.n.toLowerCase() === n) || null : null;
  }
  // paragrafy, v ktorých sú všetky hľadané slová (číslo §, názov alebo text); číslo „22“ pred textovým hľadaním dáva prednosť presnému §
  function searchPars(doc, q) {
    const w = words(q);
    if (!w.length) return doc.paragraphs;
    return doc.paragraphs.filter(p => { const h = p._f || (p._f = fold('§ ' + p.n + ' ' + parText(p))); return w.every(x => h.includes(x)); });   // prehľadaný text sa uloží (veľké zákony)
  }
  // okolie prvého nájdeného slova (na výpis výsledkov)
  function snippet(p, q, len) {
    const t = parText(p), f = fold(t), w = words(q); len = len || 140;
    const at = w.map(x => f.indexOf(x)).filter(i => i >= 0).sort((a, b) => a - b)[0];
    if (at == null) return t.slice(0, len);
    const s = Math.max(0, at - 40);
    return (s ? '…' : '') + t.slice(s, s + len) + (s + len < t.length ? '…' : '');
  }
  // zoskupenie paragrafov podľa časti/hlavy
  function groups(pars) {
    const out = [];
    pars.forEach(p => { const last = out[out.length - 1]; if (last && last.ctx === p.ctx) last.items.push(p); else out.push({ ctx: p.ctx, items: [p] }); });
    return out;
  }
  // overenie štruktúry dát (používa test): vráti zoznam problémov
  function check(doc) {
    const bad = [], seen = new Set();
    if (!doc || !Array.isArray(doc.paragraphs) || !doc.paragraphs.length) return ['žiadne paragrafy'];
    doc.paragraphs.forEach(p => {
      if (seen.has(p.n)) bad.push('duplicitný § ' + p.n); seen.add(p.n);
      if (!p.blocks || !p.blocks.length) bad.push('prázdny § ' + p.n);
      (p.blocks || []).forEach(b => {
        if (!['o', 'p', 'b', 't'].includes(b.k)) bad.push('typ bloku § ' + p.n);
        (b.x.match(/⟦([0-9a-z]+)⟧/g) || []).forEach(r => { const k = r.slice(1, -1); if (!(p.notes && k in p.notes)) bad.push('chýba poznámka ' + k + ' v § ' + p.n); });
      });
    });
    return bad;
  }

  const FONTS = [90, 100, 115, 130, 150];   // veľkosť písma v čítačke v % (základ 16 px)
  const api = { AVAILABLE, FONTS, fold, parseRef, jump, searchPars, snippet, groups, check, plain };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ===== zobrazenie =====
  const LIMIT = 100;                                 // najviac výsledkov hľadania naraz
  const docs = {};                                   // načítané zákony (v pamäti)
  const S = { id: '', q: '', par: '', ods: '', pism: '', fav: false, err: '', loading: false };
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const FK = 'zakony.fav.v1', NK = 'zakony.note.v1';   // rovnaké kľúče ako Zákony (zálohujú sa a mažú spolu); kľúč záznamu = „<zákon>:<§>“
  const dateSk = iso => iso ? iso.split('-').reverse().map(Number).join('. ') : '';
  api.has = id => AVAILABLE.includes(id);
  // veľkosť písma v čítačke (uložená len v tomto telefóne, nie v zálohe)
  const FSK = 'zn.font.v1';
  const getFont = () => { try { const v = +localStorage.getItem(FSK); return FONTS.includes(v) ? v : 100; } catch (e) { return 100; } };
  const applyFont = () => { document.documentElement.style.setProperty('--znf', String(getFont() / 100)); };
  const stepFont = d => { const i = Math.max(0, Math.min(FONTS.length - 1, FONTS.indexOf(getFont()) + d)); try { localStorage.setItem(FSK, String(FONTS[i])); } catch (e) {} applyFont(); };
  const fontCtl = () => `<span class="fs"><button class="btn sm" id="zfm" aria-label="Menšie písmo"${getFont() === FONTS[0] ? ' disabled' : ''}>A−</button><button class="btn sm" id="zfp" aria-label="Väčšie písmo"${getFont() === FONTS[FONTS.length - 1] ? ' disabled' : ''}>A+</button></span>`;
  const bindFont = again => { const m = document.getElementById('zfm'), p = document.getElementById('zfp'); if (m) m.onclick = () => { stepFont(-1); again(); }; if (p) p.onclick = () => { stepFont(1); again(); }; };
  applyFont();
  // „Moje najčastejšie“: paragrafy označené ♥ v čítačke; pre zadané zákony [{ id, n, title, num }] v poradí zákona
  api.favPars = ids => {
    const favs = (() => { try { return JSON.parse(localStorage.getItem('zakony.fav.v1')) || {}; } catch (e) { return {}; } })();
    const out = [];
    (ids || AVAILABLE).forEach(id => {
      const d = docs[id], want = Object.keys(favs).filter(k => favs[k] && k.startsWith(id + ':')).map(k => k.slice(id.length + 1));
      if (!want.length) return;
      if (d) d.paragraphs.filter(p => want.includes(p.n)).forEach(p => out.push({ id, n: p.n, title: p.title || '', num: d.number }));
      else want.forEach(n => out.push({ id, n, title: '', num: '', loading: true }));
    });
    return out;
  };
  api.open = (id, par, ods, pism) => { S.id = id; S.par = par || ''; S.ods = ods || ''; S.pism = pism || ''; S.q = ''; S.fav = false; S.full = false; };

  function hl(text, q, esc) {   // zvýraznenie hľadaných slov (dĺžka po fold je rovnaká ako pôvodná)
    const w = words(q); if (!w.length) return esc(text);
    const f = fold(text), mark = new Array(f.length).fill(false);
    w.forEach(x => { let i = f.indexOf(x); while (i !== -1) { for (let k = i; k < i + x.length; k++) mark[k] = true; i = f.indexOf(x, i + x.length); } });
    const ch = [...text]; let out = '', on = false;
    ch.forEach((c, i) => { if (mark[i] && !on) { out += '<mark>'; on = true; } if (!mark[i] && on) { out += '</mark>'; on = false; } out += esc(c); });
    return out + (on ? '</mark>' : '');
  }


  // Hľadanie vo všetkých zákonoch naraz (z hlavnej obrazovky Zákonov). Znenia sa načítajú pri prvom hľadaní (potom sú v pamäti a offline v cache).
  let allP = null;
  api.loadAll = (ids) => {
    const need = (ids || AVAILABLE).filter(id => !docs[id]);
    if (!need.length) return Promise.resolve();
    return Promise.all(need.map(id => fetch('znenia/' + id + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { docs[id] = d; }).catch(() => {})));
  };
  api.ready = ids => (ids || AVAILABLE).every(id => docs[id]);
  // výsledky: [{ id, n, title, snip, num }] (najviac `limit` spolu; z každého zákona najviac `per`)
  api.searchAll = (q, ids, limit, per) => {
    const out = []; limit = limit || 60; per = per || 20;
    (ids || AVAILABLE).forEach(id => {
      const d = docs[id]; if (!d) return;
      searchPars(d, q).slice(0, per).forEach(p => { if (out.length < limit) out.push({ id, n: p.n, title: p.title || '', num: d.number, snip: snippet(p, q) }); });
    });
    return out;
  };
  api.hl = hl;

  // ctx: { title, back(), setTitle(t) }
  api.render = function (view, esc, ctx) {
    const doc = docs[S.id];
    const again = () => api.render(view, esc, ctx);
    if (!doc) {
      view.innerHTML = `<div class="row"><button class="btn sm" id="zb">← Späť</button></div><h2 class="dt">${esc(ctx.title)}</h2><p class="note">${S.err ? esc(S.err) : 'Načítavam znenie…'}</p>`;
      document.getElementById('zb').onclick = () => ctx.back();
      if (!S.loading && !S.err) {
        S.loading = true;
        fetch('znenia/' + S.id + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(d => { docs[S.id] = d; S.loading = false; again(); })
          .catch(() => { S.loading = false; S.err = 'Znenie sa nepodarilo načítať. Pripoj sa na internet a skús znova; po prvom načítaní je dostupné aj offline.'; again(); });
      }
      return;
    }
    S.err = ''; view.onclick = null;
    return S.par ? parView(view, esc, ctx, doc, again) : S.full ? fullView(view, esc, ctx, doc, again) : listView(view, esc, ctx, doc, again);
  };

  const validity = doc => `Znenie účinné od ${dateSk(doc.effectiveFrom)}${doc.effectiveTo ? ' do ' + dateSk(doc.effectiveTo) : ''} · nahrané ${dateSk(doc.imported)}${doc.verified ? ' · overené ' + dateSk(doc.verified) : ''}`;

  function listView(view, esc, ctx, doc, again) {
    const favs = ls.get(FK), key = n => S.id + ':' + n;
    let pars = searchPars(doc, S.q);
    if (S.fav) pars = pars.filter(p => favs[key(p.n)]);
    const nFav = doc.paragraphs.filter(p => favs[key(p.n)]).length;
    const row = p => `<button class="card res zn-row" data-par="${esc(p.n)}"><b>§ ${esc(p.n)}</b><span>${hl(p.title || '', S.q, esc)}${favs[key(p.n)] ? ' ♥' : ''}</span>${S.q ? `<small>${hl(snippet(p, S.q), S.q, esc)}</small>` : ''}</button>`;
    ctx.setTitle && ctx.setTitle(ctx.title);
    view.innerHTML = `
      <div class="row"><button class="btn sm" id="zb">← Späť</button></div>
      <h2 class="dt">${esc(ctx.title)}</h2>
      <p class="note">${esc(validity(doc))}${doc.source ? ` · <a href="${esc(doc.source)}" target="_blank" rel="noopener">Slov-Lex</a>` : ''}</p>
      <input id="zq" type="search" placeholder="§ alebo slovo z textu zákona…" value="${esc(S.q)}" autocomplete="off">
      <div class="chips"><button data-fav class="${S.fav ? 'on' : ''}">♥ Moje najčastejšie (${nFav})</button></div>
      ${S.q || S.fav ? '' : '<button class="btn" id="zfull" style="width:100%;margin:2px 0 8px">📖 Čítať celé znenie</button>'}
      ${S.q || S.fav ? (pars.length ? `<p class="note" style="margin:4px 4px 8px">${pars.length} ${pars.length === 1 ? 'paragraf' : pars.length < 5 ? 'paragrafy' : 'paragrafov'}${pars.length > LIMIT ? ` (zobrazených prvých ${LIMIT}, spresni hľadanie)` : ''}</p>` + pars.slice(0, LIMIT).map(row).join('') : '<p class="note">Nič sa nenašlo.</p>')
        : groups(pars).map(g => `${g.ctx ? `<h3 class="ph">${esc(g.ctx)}</h3>` : ''}${g.items.map(row).join('')}`).join('')}`;
    document.getElementById('zb').onclick = () => ctx.back();
    const q = document.getElementById('zq');
    q.oninput = () => { S.q = q.value; const pos = q.selectionStart; again(); const n = document.getElementById('zq'); n.focus(); n.setSelectionRange(pos, pos); };
    q.onkeydown = e => { if (e.key === 'Enter') { const p = jump(doc, q.value); if (p) { S.par = p.n; S.ods = S.pism = ''; again(); } } };   // Enter skočí na § podľa čísla
    view.querySelector('[data-fav]').onclick = () => { S.fav = !S.fav; again(); };
    const zf = document.getElementById('zfull'); if (zf) zf.onclick = () => { S.full = true; S.upto = 0; again(); window.scrollTo(0, 0); };
    view.querySelectorAll('[data-par]').forEach(b => b.onclick = () => { S.par = b.dataset.par; S.ods = S.pism = ''; again(); });
  }


  // Celé znenie na jednom súvislom posúvaní. Vykresľuje sa po dávkach (643 paragrafov naraz by spomalilo telefón).
  const BATCH = 25;
  function fullView(view, esc, ctx, doc, again) {
    const pars = doc.paragraphs;
    ctx.setTitle && ctx.setTitle(ctx.title);
    const one = (p, i) => {
      const sup = x => esc(x).replace(/⟦([^⟧]+)⟧/g, (m, r) => p.notes && r in p.notes ? `<sup class="fnr"><button data-fn="${i}-${r}" aria-label="Poznámka ${r}">${r}</button></sup>` : `<sup class="fnr">${r}</sup>`);
      const blocks = p.blocks.map(b => {
        const refs = (b.x.match(/⟦([0-9a-z]+)⟧/g) || []).map(r => r.slice(1, -1));
        return `<div class="zn-${b.k}">${b.l ? `<span class="zn-l">${esc(b.l)}</span> ` : ''}${sup(b.x)}</div>${refs.map(r => p.notes && p.notes[r] ? `<div class="fnote" data-box="${i}-${r}" hidden><b>${esc(r)}</b> ${esc(p.notes[r])}</div>` : '').join('')}`;
      }).join('');
      const prev = pars[i - 1];
      const head = (p.ctx && (!prev || prev.ctx !== p.ctx) ? `<h3 class="ph">${esc(p.ctx)}</h3>` : '') + (p.group && (!prev || prev.group !== p.group) ? `<p class="note" style="margin:6px 4px">${esc(p.group)}</p>` : '');
      return `${head}<div class="card zn-text" id="zp${i}"><h2 class="dt" style="margin:0 0 6px"><a href="#" data-open="${esc(p.n)}" style="color:inherit;text-decoration:none">§ ${esc(p.n)}${p.title ? ' ' + esc(p.title) : ''}</a></h2>${blocks}</div>`;
    };
    view.innerHTML = `
      <div class="row"><button class="btn sm" id="zb">‹ Obsah</button>${fontCtl()}</div>
      <h2 class="dt">${esc(ctx.title)}</h2>
      <p class="note">${esc(validity(doc))}</p>
      <div id="zfb"></div><div id="zsent" style="height:1px"></div><p class="note" id="zmore"></p>`;
    const box = document.getElementById('zfb'), more = document.getElementById('zmore');
    let n = 0, io = null;
    const load = () => {
      if (n >= pars.length) { more.textContent = 'Koniec znenia · ' + pars.length + ' paragrafov'; if (io) io.disconnect(); return; }
      const end = Math.min(pars.length, n + BATCH); let h = '';
      for (; n < end; n++) h += one(pars[n], n);
      box.insertAdjacentHTML('beforeend', h);
      more.textContent = n < pars.length ? 'Načítavam ďalšie… (' + n + ' z ' + pars.length + ')' : 'Koniec znenia · ' + pars.length + ' paragrafov';
      if (n >= pars.length && io) io.disconnect();
    };
    load();
    if (typeof IntersectionObserver !== 'undefined') { io = new IntersectionObserver(es => { if (es[0].isIntersecting) load(); }, { rootMargin: '1500px' }); io.observe(document.getElementById('zsent')); }
    else { while (n < pars.length) load(); }
    bindFont(() => { if (io) io.disconnect(); view.onclick = null; again(); });
    document.getElementById('zb').onclick = () => { if (io) io.disconnect(); S.full = false; again(); window.scrollTo(0, 0); };
    view.onclick = e => {   // poznámky pod čiarou a otvorenie paragrafu (obľúbené, poznámka) ťuknutím na jeho názov
      const fn = e.target.closest('[data-fn]');
      if (fn) { view.querySelectorAll(`[data-box="${fn.dataset.fn}"]`).forEach(x => { x.hidden = !x.hidden; }); return; }
      const op = e.target.closest('[data-open]');
      if (op) { e.preventDefault(); if (io) io.disconnect(); S.full = false; S.par = op.dataset.open; S.ods = S.pism = ''; view.onclick = null; again(); }
    };
  }

  function parView(view, esc, ctx, doc, again) {
    const i = doc.paragraphs.findIndex(p => p.n === S.par), p = doc.paragraphs[i];
    if (!p) { S.par = ''; return again(); }
    const favs = ls.get(FK), notes = ls.get(NK), key = S.id + ':' + p.n;
    // označenie odseku (a písmena), ak prišiel odkaz z položky
    let inOds = false, inPism = false;
    const cls = b => {
      if (b.k === 'o') { inOds = !!S.ods && b.l === '(' + S.ods + ')'; inPism = false; }
      let c = 'zn-' + b.k;
      if (S.ods && inOds) { c += ' zn-hi'; if (b.k === 'p') { inPism = !!S.pism && b.l === S.pism + ')'; if (inPism) c += ' zn-hi2'; } }
      return c;
    };
    const sup = x => esc(x).replace(/⟦([^⟧]+)⟧/g, (m, r) => p.notes && r in p.notes ? `<sup class="fnr"><button data-fn="${r}" aria-label="Poznámka ${r}">${r}</button></sup>` : `<sup class="fnr">${r}</sup>`);   // odkaz bez poznámky (chýba aj v PDF) sa len zobrazí
    const blocks = p.blocks.map(b => {
      const refs = (b.x.match(/⟦([0-9a-z]+)⟧/g) || []).map(r => r.slice(1, -1));
      return `<div class="${cls(b)}">${b.l ? `<span class="zn-l">${esc(b.l)}</span> ` : ''}${sup(b.x)}</div>${refs.map(r => p.notes && p.notes[r] ? `<div class="fnote" data-box="${r}" hidden><b>${esc(r)}</b> ${esc(p.notes[r])}</div>` : '').join('')}`;
    }).join('');
    ctx.setTitle && ctx.setTitle('§ ' + p.n);
    view.innerHTML = `
      <div class="row"><button class="btn sm" id="zb">‹ Obsah</button>${fontCtl()}<button class="btn sm" id="zf">${favs[key] ? '♥ Moje najčastejšie' : '♡ Do mojich najčastejších'}</button></div>
      <p class="note" style="margin:10px 4px 0">${esc(ctx.title)}${p.ctx ? ' · ' + esc(p.ctx) : ''}</p>
      <h2 class="dt">§ ${esc(p.n)}${p.title ? ' ' + esc(p.title) : ''}</h2>
      ${p.group ? `<p class="note" style="margin:0 4px 8px">${esc(p.group)}</p>` : ''}
      <div class="card zn-text">${blocks}</div>
      <div class="row"><button class="btn sm" id="zprev"${i ? '' : ' disabled'}>‹ § ${i ? esc(doc.paragraphs[i - 1].n) : ''}</button><button class="btn sm" id="znext"${i < doc.paragraphs.length - 1 ? '' : ' disabled'}>§ ${i < doc.paragraphs.length - 1 ? esc(doc.paragraphs[i + 1].n) : ''} ›</button></div>
      <div class="card f"><small>Moja poznámka</small><textarea id="zn" rows="3" placeholder="Vlastné postrehy k tomuto paragrafu…">${esc(notes[key] || '')}</textarea></div>
      <p class="note">${esc(validity(doc))}</p>`;
    bindFont(again);
    document.getElementById('zb').onclick = () => { S.par = S.ods = S.pism = ''; again(); };
    document.getElementById('zf').onclick = () => { favs[key] = !favs[key]; if (!favs[key]) delete favs[key]; ls.set(FK, favs); again(); };
    const go = n => { S.par = n; S.ods = S.pism = ''; again(); window.scrollTo(0, 0); };
    document.getElementById('zprev').onclick = () => go(doc.paragraphs[i - 1].n);
    document.getElementById('znext').onclick = () => go(doc.paragraphs[i + 1].n);
    document.getElementById('zn').oninput = e => { notes[key] = e.target.value; ls.set(NK, notes); };
    view.querySelectorAll('[data-fn]').forEach(b => b.onclick = () => view.querySelectorAll(`[data-box="${b.dataset.fn}"]`).forEach(x => { x.hidden = !x.hidden; }));
    const hi = view.querySelector('.zn-hi2') || view.querySelector('.zn-hi');
    if (hi) hi.scrollIntoView({ block: 'center' }); else window.scrollTo(0, 0);
  }

  root.Znenia = api;
})(typeof self !== 'undefined' ? self : this);
