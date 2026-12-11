// Virtual clock, injected before any page script (Playwright addInitScript).
//
// While "real" it is transparent. After __vt.freeze() the page's time only moves when the trailer runtime calls
// __vt.step(ms): performance.now/Date.now return virtual time, requestAnimationFrame callbacks and timers are queued
// and run by step(). Every simulated frame is therefore exactly 1/60 s no matter how long it takes to render and
// capture, which is what makes frame-perfect, stutter-free capture possible.
(() => {
  if (window.__vt) return;
  const P = performance;
  const realNow = P.now.bind(P);
  const realDateNow = Date.now.bind(Date);
  const rRAF = window.requestAnimationFrame.bind(window), rCAF = window.cancelAnimationFrame.bind(window);
  const rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window);
  const rSI = window.setInterval.bind(window), rCI = window.clearInterval.bind(window);

  let virtual = false, vnow = 0, dateBase = 0, nextId = 1e9;
  const rafs = new Map();      // id -> cb            (virtual queue)
  const realRaf = new Map();   // id -> real handle
  const timers = new Map();    // id -> { due, cb, args, every }
  const realTimer = new Map(); // id -> { h, interval }

  P.now = () => (virtual ? vnow : realNow());
  Date.now = () => (virtual ? dateBase + vnow : realDateNow());

  window.requestAnimationFrame = (cb) => {
    const id = nextId++;
    if (virtual) { rafs.set(id, cb); return id; }
    realRaf.set(id, { h: rRAF((t) => { realRaf.delete(id); if (virtual) rafs.set(id, cb); else cb(t); }), cb });
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    rafs.delete(id);
    const r = realRaf.get(id);
    if (r !== undefined) { rCAF(r.h); realRaf.delete(id); }
  };

  const addTimer = (cb, delay, args, every) => {
    const id = nextId++;
    const ms = Math.max(0, Number(delay) || 0);
    if (typeof cb !== 'function') { const src = String(cb); cb = () => (0, eval)(src); }
    if (virtual) { timers.set(id, { due: vnow + ms, cb, args, every: every ? Math.max(1, ms) : 0 }); return id; }
    if (every) {
      const h = rSI(() => {
        if (virtual) { rCI(h); realTimer.delete(id); timers.set(id, { due: vnow + Math.max(1, ms), cb, args, every: Math.max(1, ms) }); }
        else cb(...args);
      }, ms);
      realTimer.set(id, { h, interval: true, cb, args, ms, due: realNow() + ms });
    } else {
      const h = rST(() => {
        realTimer.delete(id);
        if (virtual) timers.set(id, { due: vnow, cb, args, every: 0 }); else cb(...args);
      }, ms);
      realTimer.set(id, { h, interval: false, cb, args, ms, due: realNow() + ms });
    }
    return id;
  };
  const clearTimer = (id) => {
    timers.delete(id);
    const r = realTimer.get(id);
    if (r) { (r.interval ? rCI : rCT)(r.h); realTimer.delete(id); }
    else if (typeof id === 'number' && id < 1e9) { rCT(id); rCI(id); }
  };
  window.setTimeout = (cb, delay, ...args) => addTimer(cb, delay, args, false);
  window.setInterval = (cb, delay, ...args) => addTimer(cb, delay, args, true);
  window.clearTimeout = clearTimer;
  window.clearInterval = clearTimer;

  window.__vt = {
    get virtual() { return virtual; },
    now: () => (virtual ? vnow : realNow()),
    realNow,
    /** Real timers for the runtime's own plumbing (never virtualised). */
    realSetTimeout: rST,
    freeze() {
      if (virtual) return;
      vnow = realNow(); dateBase = realDateNow() - vnow; virtual = true;
      // deterministic cosmetics: seed Math.random unless the shot already installed its own generator
      if (/\[native code\]/.test(Function.prototype.toString.call(Math.random))) {
        let st = 0x9e3779b9;
        Math.random = () => { st = (st + 0x6d2b79f5) | 0; let t = Math.imul(st ^ (st >>> 15), 1 | st); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      }
      // migrate everything that was scheduled in real time, so nothing depends on the browser's own clock any more
      for (const [id, r] of realRaf) { rCAF(r.h); rafs.set(id, r.cb); }
      realRaf.clear();
      for (const [id, r] of realTimer) {
        (r.interval ? rCI : rCT)(r.h);
        timers.set(id, { due: vnow + Math.max(0, r.due - vnow), cb: r.cb, args: r.args, every: r.interval ? Math.max(1, r.ms) : 0 });
      }
      realTimer.clear();
    },
    release() { virtual = false; },
    /** Advance virtual time by `ms`: run due timers in order, then one round of rAF callbacks. */
    step(ms) {
      if (!virtual) throw new Error('__vt.step() before freeze()');
      vnow += ms;
      for (let guard = 0; guard < 20000; guard++) {
        let best = -1, bestDue = Infinity;
        for (const [id, t] of timers) if (t.due <= vnow && t.due < bestDue) { best = id; bestDue = t.due; }
        if (best < 0) break;
        const t = timers.get(best);
        if (t.every) t.due += t.every; else timers.delete(best);
        try { t.cb(...t.args); } catch (e) { console.error('[vt timer]', e); }
      }
      const cbs = [...rafs.values()];
      rafs.clear();
      for (const cb of cbs) { try { cb(vnow); } catch (e) { console.error('[vt raf]', e); } }
    },
    pending: () => ({ rafs: rafs.size, timers: timers.size }),
  };
})();
