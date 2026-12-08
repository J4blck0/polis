// Postupy: kontrolné zoznamy (checklisty) pre bežné situácie + vlastné postupy používateľa.
// Vstavané postupy (BUILTIN) sa plnia až z podkladov od zadávateľa; nič sa nevymýšľa a pri každom je dátum overenia.
// Vlastné postupy sú len v telefóne (localStorage). Odfajknutie krokov sa NEUKLADÁ (po zatvorení sa vynuluje).
(function (root) {
  const KEY = 'postupy.v1';
  // { id, name, verified:'RRRR-MM-DD', text } ; text: jeden krok na riadok, riadok začínajúci „# “ je nadpis fázy
  const BUILTIN = [];

  // Text -> pole { h:true, t } (nadpis) alebo { t, i } (krok s poradovým indexom pre odfajkávanie)
  function parse(text) {
    const out = []; let i = 0;
    String(text == null ? '' : text).split(/\r?\n/).forEach(line => {
      const s = line.trim(); if (!s) return;
      if (/^#+\s*\S/.test(s)) out.push({ h: true, t: s.replace(/^#+\s*/, '') });
      else out.push({ t: s.replace(/^[-*•]\s+/, ''), i: i++ });
    });
    return out;
  }
  const countSteps = text => parse(text).filter(x => !x.h).length;
  function clean(list) {   // z úložiska berieme len platné záznamy
    if (!Array.isArray(list)) return [];
    return list.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.text === 'string')
      .map(p => ({ id: p.id, name: p.name.slice(0, 120), text: p.text.slice(0, 20000) }));
  }
  const newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const api = { KEY, BUILTIN, parse, countSteps, clean, newId, KEYS: [KEY] };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return []; } };
  const save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} };
  const S = { open: '', edit: null, done: {} };   // done: id -> {index:true} len v pamäti

  api.home = () => { S.open = ''; S.edit = null; };
  api.render = function (view, esc, setTitle, goBack) {
    const mine = load(), all = BUILTIN.map(p => Object.assign({ own: false }, p)).concat(mine.map(p => Object.assign({ own: true }, p)));
    const again = () => api.render(view, esc, setTitle, goBack);

    if (S.edit) {   // formulár: nový alebo úprava vlastného postupu
      const e = S.edit;
      setTitle && setTitle(e.id ? 'Upraviť postup' : 'Nový postup');
      view.innerHTML = `<button class="btn sm" id="pc">‹ Zrušiť</button>
        <div class="card f">
          <label for="pn">Názov postupu</label><input id="pn" maxlength="120" autocomplete="off" value="${esc(e.name)}">
          <label for="pt">Kroky (jeden krok na riadok)</label>
          <textarea id="pt" rows="12" placeholder="# Na mieste&#10;Zabezpečiť miesto&#10;# Písomnosti&#10;…">${esc(e.text)}</textarea>
          <p class="note">Riadok začínajúci znakom # je nadpis časti. Nepíš sem mená ani iné osobné údaje.</p>
        </div>
        <div class="row"><button class="btn" id="ps">Uložiť</button>${e.id ? '<button class="btn sm danger" id="pd">Zmazať</button>' : ''}</div>`;
      document.getElementById('pc').onclick = () => { S.edit = null; again(); };
      document.getElementById('ps').onclick = () => {
        const name = document.getElementById('pn').value.trim(), text = document.getElementById('pt').value;
        if (!name || !countSteps(text)) { document.getElementById('pn').focus(); return; }
        const l = load();
        if (e.id) { const p = l.find(x => x.id === e.id); if (p) { p.name = name; p.text = text; } }
        else { const id = newId(); l.push({ id, name, text }); S.open = id; }
        save(l); S.edit = null; delete S.done[e.id]; again();
      };
      const d = document.getElementById('pd');
      if (d) d.onclick = async () => {
        if (!(await ask('Zmazať tento postup?', 'Zmazať'))) return;   // ask() je v app.js (confirm() v náhľade nefunguje)
        save(load().filter(x => x.id !== e.id)); S.edit = null; S.open = ''; again();
      };
      return;
    }

    const p = all.find(x => x.id === S.open);
    if (p) {   // detail: checklist
      setTitle && setTitle(p.name);
      const steps = parse(p.text), total = steps.filter(x => !x.h).length, dn = S.done[p.id] || (S.done[p.id] = {});
      const nd = () => Object.keys(dn).filter(k => dn[k]).length;
      view.innerHTML = `<button class="btn sm" id="pb">‹ Postupy</button>
        <div class="card f"><small id="pcnt">Hotovo ${nd()} z ${total}</small>
        ${steps.map(s => s.h ? `<h3 class="ph">${esc(s.t)}</h3>` : `<label class="chk"><input type="checkbox" data-i="${s.i}"${dn[s.i] ? ' checked' : ''}><span>${esc(s.t)}</span></label>`).join('')}
        ${p.own ? '' : `<p class="note">Overené: ${esc(p.verified || 'neoverené')}</p>`}</div>
        <div class="row"><button class="btn sm" id="pr">Vynulovať</button>${p.own ? '<button class="btn sm" id="pe">Upraviť</button>' : ''}</div>`;
      document.getElementById('pb').onclick = () => { S.open = ''; again(); };
      view.querySelectorAll('[data-i]').forEach(c => c.onchange = () => { dn[c.dataset.i] = c.checked; document.getElementById('pcnt').textContent = `Hotovo ${nd()} z ${total}`; });
      document.getElementById('pr').onclick = () => { S.done[p.id] = {}; again(); };
      const pe = document.getElementById('pe'); if (pe) pe.onclick = () => { S.edit = { id: p.id, name: p.name, text: p.text }; again(); };
      return;
    }

    setTitle && setTitle('Postupy');   // zoznam
    view.innerHTML = `<button class="btn sm" id="kb">‹ Pomôcky</button>
      ${all.length ? `<div class="tools">${all.map(x => `<button class="card tool" data-p="${x.id}"><span><b>${esc(x.name)}</b></span><span class="chev">›</span></button>`).join('')}</div>` : '<p class="note">Zatiaľ tu nie je žiadny postup. Pridaj si vlastný tlačidlom nižšie.</p>'}
      <div class="row"><button class="btn" id="pn2">+ Nový vlastný postup</button></div>`;
    document.getElementById('kb').onclick = () => { goBack && goBack(); };
    view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.open = b.dataset.p; again(); });
    document.getElementById('pn2').onclick = () => { S.edit = { id: '', name: '', text: '' }; again(); };
  };

  root.Postupy = api;
})(typeof self !== 'undefined' ? self : this);
