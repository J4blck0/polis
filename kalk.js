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
    { id: 'postupy', name: 'Postupy', icon: ico('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8.5l1.2 1.2 2.3-2.4M8.5 14l1.2 1.2 2.3-2.4M14 9h2M14 14.6h2"/>'), render: (v, e, s) => root.Postupy.render(v, e, s, () => { root.Postupy.home(); S.tool = ''; api.render(v, e, s); }) },
    { id: 'pzp', name: 'Overenie PZP (skp.sk)', desc: 'Vyhľadať poistiteľa vozidla a overiť platnosť PZP · otvorí web', href: 'https://www.skp.sk/vyhladat-poistovatela-vozidla-a-overit-platnost-pzp/', icon: ico('<path d="M12 3l7 2.6v5.4c0 4.4-3 7.8-7 9-4-1.2-7-4.6-7-9V5.6z"/><path d="M9 11.8l2.2 2.2L15.5 9.6"/>') },
    { id: 'tech', name: 'Pomôcka na technický test', desc: 'Správne odpovede 1. až 5. testu', icon: ico('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'), render: tech },
    { id: 'kupon', name: 'Pomôcka na kupón', desc: 'Kontrola kupónu starého testu podľa prvých písmen', icon: ico('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>'), render: kupon },
    { id: 'alko', name: 'Prevod mg/l ↔ promile', desc: 'Dychová skúška na promile a späť', icon: ico('<path d="M8 3h8M9 3v5.5L5.5 18a2 2 0 0 0 1.9 2.8h9.2a2 2 0 0 0 1.9-2.8L15 8.5V3M7 14h10"/>'), render: alko }
  ];
  // Pripravované pomôcky (len zoznam, nič nepočítajú). Pred pridaním overiť podľa predpisu.
  const S = { tool: '', dir: 'mgl', val: '' };   // dir: 'mgl' = zadávam mg/l, 'pm' = zadávam promile

  api.home = () => { S.tool = ''; root.Postupy && root.Postupy.home(); };
  api.render = function (view, esc, setTitle) {
    const t = TOOLS.find(x => x.id === S.tool);
    if (t) { setTitle && setTitle(t.name); return t.render(view, esc, setTitle); }
    setTitle && setTitle('Pomôcky');
    view.innerHTML = `
      <div class="tools">${TOOLS.map(x => x.href ? `<a class="card tool" href="${x.href}" target="_blank" rel="noopener noreferrer"><span class="ti">${x.icon}</span><span><b>${x.name}</b></span><span class="chev">↗</span></a>` : `<button class="card tool" data-tool="${x.id}"><span class="ti">${x.icon}</span><span><b>${x.name}</b></span><span class="chev">›</span></button>`).join('')}</div>`;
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
      <div class="card f tm"><small>Opakovaná dychová skúška po 15 minútach</small><div class="tm-t" id="tmt">15:00</div><div class="tm-s" id="tms"></div><button class="btn" id="tmb">Spustiť 15 minút</button></div>`;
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
    timer();
  }

  // ===== Odpočet 15 minút (opakovaná dychová skúška); beží podľa času konca, takže pokračuje aj po zamknutí telefónu =====
  const TM = 15 * 60 * 1000;
  let tmEnd = 0, tmHandle = null;   // tmEnd: 0 = nebeží, >0 = čas konca, <0 = už zazvonilo (mínus čas konca)
  const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const mmss = ms => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function beep() {
    try { if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]); } catch (e) {}
    try {
      const A = root.AudioContext || root.webkitAudioContext; if (!A) return;
      const c = new A(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.2; o.start(); o.stop(c.currentTime + 0.6);
    } catch (e) {}
  }
  function timer() {
    clearInterval(tmHandle);
    const t = document.getElementById('tmt'), s = document.getElementById('tms'), b = document.getElementById('tmb');
    if (!t) return;
    const tick = () => {
      if (!document.getElementById('tmt')) { clearInterval(tmHandle); return; }   // obrazovka sa zmenila
      if (tmEnd > 0 && tmEnd - Date.now() <= 0) { tmEnd = -tmEnd; beep(); }
      if (tmEnd === 0) { t.textContent = '15:00'; t.className = 'tm-t'; s.textContent = ''; b.textContent = 'Spustiť 15 minút'; }
      else if (tmEnd < 0) { t.textContent = '00:00'; t.className = 'tm-t done'; s.textContent = `Uplynulo 15 minút (od ${hm(-tmEnd - TM)}) – opakovať dychovú skúšku`; b.textContent = 'Vynulovať'; }
      else { t.textContent = mmss(tmEnd - Date.now()); t.className = 'tm-t'; s.textContent = `Začiatok ${hm(tmEnd - TM)} · opakovať o ${hm(tmEnd)}`; b.textContent = 'Zrušiť odpočet'; }
    };
    b.onclick = () => { tmEnd = tmEnd === 0 ? Date.now() + TM : 0; tick(); };
    tick(); tmHandle = setInterval(tick, 500);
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
      body = `<div class="card f"><small>Vyber ${ord} písmeno testu</small><div class="kp-opts">${o.map(x => `<button class="chipq" data-l="${esc(x.letter)}">${esc(x.letter)}<sup>${x.n}</sup></button>`).join('')}</div></div>`;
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

  // ===== Technický test: výber testu 1 až 5, potom správne odpovede =====
  function tech(view, esc, setTitle) {
    const T = root.Tech;
    const n = S.tt || 0;
    let body;
    if (n) {
      const ans = T.answers(n), unc = ans.some((_, i) => T.uncertain(n, i + 1));
      body = `<div class="card f"><small>Správne odpovede – ${n}. test</small><div class="kp-ans"><div class="kp-g" style="grid-template-columns:repeat(9,1fr)">${ans.map((l, i) => `<span class="kp-c${T.uncertain(n, i + 1) ? ' unc' : ''}"><em>${i + 1}</em><b>${l}</b></span>`).join('')}</div></div></div>
        ${unc ? '<p class="note">Čiarkovane označené odpovede boli na tahaku zle čitateľné. Skontroluj ich podľa originálu.</p>' : ''}
        <div class="row"><button class="btn sm" id="tchg">← Iný test</button></div>`;
    } else {
      body = `<div class="card f"><small>Vyber číslo testu</small><div class="kp-opts">${T.TESTS.map(t => `<button class="chipq" data-t="${t}">${t}</button>`).join('')}</div></div>`;
    }
    view.innerHTML = `<button class="btn sm" id="kb">‹ Pomôcky</button>${body}`;
    back(view, esc, setTitle);
    view.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.tt = Number(b.dataset.t); tech(view, esc, setTitle); });
    const c = document.getElementById('tchg'); if (c) c.onclick = () => { S.tt = 0; tech(view, esc, setTitle); };
  }

  root.Kalk = api;
})(typeof self !== 'undefined' ? self : this);
