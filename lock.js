// Logika PIN zámku (bez DOM, testovateľná v Node).
// POZOR: je to zámok proti zvedavým očiam, nie šifrovanie dát.
(function (root) {
  const PK = 'pin.v1', FK = 'pin.fail.v1';
  function mkStore(ls) {
    return {
      get(k) { try { return JSON.parse(ls.getItem(k)); } catch (e) { return null; } },
      set(k, v) { try { ls.setItem(k, JSON.stringify(v)); } catch (e) {} },
      del(k) { try { ls.removeItem(k); } catch (e) {} }
    };
  }
  async function hash(pin, salt) {
    const s = salt + ':' + pin;
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { // záloha, ak nie je k dispozícii crypto.subtle
      let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'f' + h;
    }
  }
  function create(ls, now) {
    const st = mkStore(ls); now = now || Date.now;
    return {
      hasPin() { return !!st.get(PK); },
      async setPin(pin) {
        const salt = Math.random().toString(36).slice(2) + now().toString(36);
        st.set(PK, { salt, h: await hash(pin, salt) }); st.del(FK);
      },
      async check(pin) {
        const rec = st.get(PK); if (!rec) return { ok: true };
        const f = st.get(FK) || { n: 0, until: 0 };
        if (f.until > now()) return { ok: false, wait: Math.ceil((f.until - now()) / 1000) };
        if (await hash(pin, rec.salt) === rec.h) { st.del(FK); return { ok: true }; }
        f.n++;
        if (f.n >= 5) f.until = now() + Math.min(300, 30 * (f.n - 4)) * 1000;
        st.set(FK, f);
        return { ok: false, left: Math.max(0, 5 - f.n), wait: f.until > now() ? Math.ceil((f.until - now()) / 1000) : 0 };
      },
      clearPin() { st.del(PK); st.del(FK); },
      wipeAll(keys) { st.del(PK); st.del(FK); (keys || []).forEach(k => st.del(k)); }
    };
  }
  const api = { create };
  if (typeof module !== 'undefined') module.exports = api; else root.PinLock = api;
})(typeof self !== 'undefined' ? self : this);
