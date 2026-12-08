// Modul Pomôcky (v kóde 'kalk'): menu s pomôckami, každá pomôcka je samostatná „podaplikácia“.
(function (root) {
  // ===== Prevod mg/l <-> promile, oboje vo vydychovanom vzduchu (nie krv!) =====
  // Koeficient 0,48: promile = mg/l / 0,48 (1 mg/l = 2,083 ‰). Podľa tabuľky, ktorú poslal zadávateľ (prevodnik.sk / tester.sk).
  // Zaokrúhlenie na 2 desatinné miesta; presná polovica sa zaokrúhľuje NADOL (tak ako v tabuľke: 0,30 mg/l = 0,62 ‰).
  const K = 0.48;
  function parseNum(s) {
    const t = String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.');
    if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return null;
    return Number(t);
  }
  function round2down(v) {   // na 2 des. miesta, presná polovica nadol
    const x = v * 100, f = Math.floor(x), fr = x - f;
    return (Math.abs(fr - 0.5) < 1e-7 ? f : Math.round(x)) / 100;
  }
  const toPromile = mgl => round2down(mgl / K);
  const toMgl = pm => round2down(pm * K);
  const fmt = (n, d = 2) => n.toFixed(d).replace('.', ',');

  const api = { K, parseNum, round2down, toPromile, toMgl, fmt };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ===== zobrazenie =====
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const TOOLS = [
    { id: 'kupon', name: 'Pomôcka na kupón', desc: 'Kontrola kupónu starého testu podľa prvých písmen', icon: ico('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>'), render: kupon },
    { id: 'alko', name: 'Prevod mg/l ↔ promile', desc: 'Dychová skúška na promile a späť', icon: ico('<path d="M8 3h8M9 3v5.5L5.5 18a2 2 0 0 0 1.9 2.8h9.2a2 2 0 0 0 1.9-2.8L15 8.5V3M7 14h10"/>'), render: alko }
  ];
  // Pripravované pomôcky (len zoznam, nič nepočítajú). Pred pridaním overiť podľa predpisu.
  const SOON = ['Tolerancia rýchlosti', 'Brzdná dráha', 'Lehoty: odvolanie, odpor, premlčanie'];
  const S = { tool: '', dir: 'mgl', val: '' };   // dir: 'mgl' = zadávam mg/l, 'pm' = zadávam promile

  api.home = () => { S.tool = ''; };
  api.render = function (view, esc, setTitle) {
    const t = TOOLS.find(x => x.id === S.tool);
    if (t) { setTitle && setTitle(t.name); return t.render(view, esc, setTitle); }
    setTitle && setTitle('Pomôcky');
    view.innerHTML = `
      <div class="tools">${TOOLS.map(x => `<button class="card tool" data-tool="${x.id}"><span class="ti">${x.icon}</span><span><b>${x.name}</b><small>${x.desc}</small></span><span class="chev">›</span></button>`).join('')}</div>
      <p class="note" style="margin-top:18px">Pripravujeme</p>
      ${SOON.map(n => `<div class="card tool off"><span class="ti">${ico('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>')}</span><span><b>${n}</b><small>čoskoro</small></span></div>`).join('')}`;
    view.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { S.tool = b.dataset.tool; api.render(view, esc, setTitle); });
  };

  function back(view, esc, setTitle) {
    const b = document.getElementById('kb');
    if (b) b.onclick = () => { S.tool = ''; api.render(view, esc, setTitle); };
  }

  function alko(view, esc, setTitle) {
    const from = S.dir === 'mgl' ? 'mg/l' : '‰', to = S.dir === 'mgl' ? '‰' : 'mg/l';
    view.innerHTML = `
      <button class="btn sm" id="kb">‹ Pomôcky</button>
      <div class="card conv">
        <label for="kv">${S.dir === 'mgl' ? 'Výsledok dychovej skúšky (mg/l)' : 'Promile vo vydychovanom vzduchu (‰)'}</label>
        <div class="cin"><input id="kv" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(S.val)}"><span>${from}</span></div>
        <button class="swap" id="ks" aria-label="Otočiť smer">⇅ ${from} → ${to}</button>
        <div class="cout"><output id="ko">–</output><span>${to}</span></div>
        <div class="cex" id="kx"></div>
      </div>
      <div class="quick">${(S.dir === 'mgl' ? ['0,10', '0,25', '0,50', '0,75', '1,00'] : ['0,25', '0,50', '1,00', '1,50', '2,00']).map(v => `<button class="chipq" data-q="${v}">${v}</button>`).join('')}</div>
      <details class="help"><summary>Ako sa počíta</summary><p>Promile = mg/l ÷ 0,48 (1 mg/l = 2,083 ‰), naopak mg/l = promile × 0,48. Výsledok je zaokrúhlený na 2 desatinné miesta; presná polovica sa zaokrúhľuje nadol, rovnako ako v prevodovej tabuľke (prevodnik.sk / tester.sk). Je to orientačný prevod: over, aký prevod a aké hranice platia podľa predpisu a pokynu.</p></details>`;
    back(view, esc, setTitle);
    const inp = document.getElementById('kv'), out = document.getElementById('ko'), ex = document.getElementById('kx');
    const calc = () => {
      S.val = inp.value;
      const n = parseNum(inp.value);
      if (n == null) { out.textContent = '–'; ex.textContent = inp.value.trim() ? 'Zadaj číslo, napr. 0,35' : ''; return; }
      const r = S.dir === 'mgl' ? toPromile(n) : toMgl(n), exact = S.dir === 'mgl' ? n / K : n * K;
      out.textContent = fmt(r);
      ex.textContent = Math.abs(exact - r) > 1e-9 ? `presne ${fmt(exact, 4)} ${to}` : '';
    };
    inp.oninput = calc; calc();
    document.getElementById('ks').onclick = () => {
      const r = out.textContent; S.dir = S.dir === 'mgl' ? 'pm' : 'mgl'; S.val = r === '–' ? '' : r; alko(view, esc, setTitle);
    };
    view.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { inp.value = b.dataset.q; calc(); });
  }

  // ===== Kupón autoškoly: výber po písmenách, potom správne odpovede =====
  function kupon(view, esc, setTitle) {
    const K = root.Kupon;
    S.kp = S.kp || [];
    const m = K.match(S.kp), done = m.length === 1 || S.kp.length === 4;
    const picked = S.kp.length ? `<div class="kp-picked">${S.kp.map(l => `<b>${esc(l)}</b>`).join('')}${done ? '' : '<i>…</i>'}</div>` : '';
    let body;
    if (done && m.length) {
      const c = m[0];
      body = `<div class="card f"><small>Kupón</small><div class="kp-code">${esc(c.code)}</div></div>
        <div class="card f"><small>Správne odpovede</small><div class="kp-ans">${K.groups(c.ans).map((g, gi) => `<div class="kp-g">${g.map((l, i) => { const n = K.GROUPS.slice(0, gi).reduce((s, x) => s + x, 0) + i + 1; return `<span class="kp-c"><em>${n}</em><b>${l}</b></span>`; }).join('')}</div>`).join('')}</div></div>`;
    } else {
      const o = K.options(S.kp), ord = ['prvé', 'druhé', 'tretie', 'štvrté'][S.kp.length];
      body = `<div class="card f"><small>Vyber ${ord} písmeno kupónu</small><div class="kp-opts">${o.map(x => `<button class="chipq" data-l="${esc(x.letter)}">${esc(x.letter)}<sup>${x.n}</sup></button>`).join('')}</div>
        <p class="note" style="margin:8px 0 0">Zostáva ${m.length} ${m.length === 1 ? 'kupón' : m.length < 5 ? 'kupóny' : 'kupónov'}.</p></div>`;
    }
    view.innerHTML = `<button class="btn sm" id="kb">‹ Pomôcky</button>
      <p class="note">Písmená sú prvé písmená prvých štyroch otázok v teste („Ch“ je jedno písmeno).</p>${picked}${body}
      <div class="row">${S.kp.length ? '<button class="btn sm" id="kback">← Späť o písmeno</button><button class="btn sm" id="kreset">Od začiatku</button>' : ''}</div>`;
    back(view, esc, setTitle);
    view.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.kp.push(b.dataset.l); kupon(view, esc, setTitle); });
    const bk = document.getElementById('kback'), rs = document.getElementById('kreset');
    if (bk) bk.onclick = () => { S.kp.pop(); kupon(view, esc, setTitle); };
    if (rs) rs.onclick = () => { S.kp = []; kupon(view, esc, setTitle); };
  }

  root.Kalk = api;
})(typeof self !== 'undefined' ? self : this);
