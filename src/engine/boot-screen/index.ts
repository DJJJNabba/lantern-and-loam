/**
 * Boot screen: a DOM/CSS overlay shown before WebGL is ready (logo, paper-lantern progress, rotating tips, "tap to
 * begin" on touch devices, WebGL2 error message), cross-faded away once the game presented its first frame.
 *
 *   import { bootScreen } from '@/engine/boot-screen';
 *   bootScreen.progress('atlas', 0.4);                    // stage ids: see STAGES in progress.ts
 *   (globalThis as any).__bootScreen?.progress('content', 1)   // same object, for code that must not import it
 *
 * Importing this module installs the screen (browser only; a no-op object in Node). It removes itself when
 * `window.__ready === true` (polled), or call `bootScreen.done()`. Errors (`bootScreen.error(msg)`) keep it up.
 */
import { LANTERN_LIT, LANTERN_UNLIT, LOGO } from './images.generated';
import { BootProgress, STAGES } from './progress';
import { TIPS } from './tips';

export interface BootScreen {
  /** Report a boot stage's progress (0..1). Stage 'ready' completes the bar. */
  progress(stage: string, fraction: number): void;
  /** Show a fatal message; the screen stays up. */
  error(message: string): void;
  /** Finish: on touch devices wait for a tap (unlocks audio), then cross-fade out. Idempotent. */
  done(): void;
  /** Current overall progress 0..1. */
  readonly value: number;
  readonly visible: boolean;
  /**
   * A short "please wait" overlay once the boot screen is gone (a session start that waits for the late content).
   * Appears after 150 ms (no flash for quick waits); `done()` removes it.
   */
  hold(label: string): { progress(f: number): void; done(): void };
}

export { STAGES } from './progress';
export { TIPS } from './tips';

type BootWindow = Window & {
  __bootScreen?: BootScreen; __ready?: boolean; __kernel?: { debug?: { hasSessionParams?: boolean } };
  __game?: { renderer?: { error?: string | null }; audio?: { unlock?: () => void } };
};

const CSS = `
#ll-boot{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;overflow:hidden;
 background:radial-gradient(ellipse at 50% 40%,#2a3266 0%,#1a1f44 38%,#10122a 78%,#0b0c1c 100%);color:#f0e6c8;
 font:500 15px/1.45 Georgia,'Iowan Old Style','Palatino Linotype',serif;letter-spacing:.02em;text-align:center;
 -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:opacity .45s ease;
 padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#ll-boot.ll-out{opacity:0;pointer-events:none}
#ll-boot .ll-mist{position:absolute;left:-50%;width:200%;height:38%;bottom:6%;opacity:.13;pointer-events:none;
 background:radial-gradient(ellipse at 30% 50%,#cfdcdc 0,transparent 55%),radial-gradient(ellipse at 75% 60%,#b0c2c8 0,transparent 50%);
 filter:blur(18px);animation:ll-drift 26s ease-in-out infinite alternate}
#ll-boot .ll-col{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--s)*5px);max-width:92vw}
#ll-boot img{image-rendering:pixelated;image-rendering:crisp-edges;display:block}
#ll-boot .ll-logo{width:calc(var(--lw)*var(--s)*1px);height:auto;filter:drop-shadow(0 0 calc(var(--s)*3px) rgba(240,160,64,.25))}
#ll-boot .ll-title{font-size:calc(var(--s)*14px);color:#fbf6e4}
#ll-boot .ll-lantern{position:relative;width:calc(var(--nw)*var(--s)*1px);height:calc(var(--nh)*var(--s)*1px)}
#ll-boot .ll-lantern img{position:absolute;inset:0;width:100%;height:100%}
#ll-boot .ll-lit{clip-path:inset(calc(var(--top)*1%) 0 0 0);transition:clip-path .35s ease-out}
#ll-boot .ll-glow{position:absolute;left:50%;top:55%;width:calc(var(--nh)*var(--s)*2.6px);height:calc(var(--nh)*var(--s)*2.6px);
 transform:translate(-50%,-50%) scale(calc(.55 + var(--p)*.6));border-radius:50%;opacity:calc(.08 + var(--p)*.8);
 background:radial-gradient(circle,rgba(248,176,80,.55) 0,rgba(221,110,48,.22) 34%,transparent 68%);
 transition:opacity .4s,transform .4s;animation:ll-flicker 2.6s ease-in-out infinite;pointer-events:none}
#ll-boot .ll-css-lantern{position:absolute;inset:8% 14%;border-radius:45%;background:#3d3350;overflow:hidden}
#ll-boot .ll-css-lantern::after{content:'';position:absolute;left:0;right:0;bottom:0;height:calc(var(--p)*100%);background:#f0a040}
#ll-boot .ll-status{min-height:1.5em;color:#dccdaa;font-size:14px}
#ll-boot .ll-pct{color:#f0a040;margin-left:.5em;font-variant-numeric:lining-nums tabular-nums}
#ll-boot .ll-tip{position:absolute;left:0;right:0;bottom:max(14px,4vh);padding:0 6vw;color:#b8a88c;font-style:italic;font-size:14px;
 transition:opacity .6s ease}
#ll-boot .ll-tip.ll-hide{opacity:0}
#ll-boot .ll-tap{display:none;color:#fbf6e4;font-size:18px;animation:ll-pulse 1.8s ease-in-out infinite}
#ll-boot.ll-wait .ll-tap{display:block}#ll-boot.ll-wait{cursor:pointer}
#ll-boot.ll-wait .ll-status{display:none}
#ll-boot .ll-error{display:none;max-width:min(520px,86vw);padding:12px 16px;border:2px solid #8e1e26;background:rgba(26,20,35,.92);
 color:#fbf6e4;font-size:15px}
#ll-boot.ll-failed .ll-error{display:block}#ll-boot.ll-failed .ll-status,#ll-boot.ll-failed .ll-tap{display:none}
#ll-boot.ll-failed .ll-glow{opacity:.05;animation:none}#ll-boot.ll-failed .ll-tip{display:none}
@keyframes ll-flicker{0%,100%{filter:brightness(1)}45%{filter:brightness(1.12)}60%{filter:brightness(.94)}}
@keyframes ll-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes ll-drift{from{transform:translateX(-8%)}to{transform:translateX(8%)}}
@media (prefers-reduced-motion:reduce){#ll-boot .ll-glow,#ll-boot .ll-mist,#ll-boot .ll-tap{animation:none}}
`;

const noop: BootScreen = { progress() {}, error() {}, done() {}, value: 0, visible: false, hold: () => ({ progress() {}, done() {} }) };

/** See BootScreen.hold. */
export function holdOverlay(label: string): { progress(f: number): void; done(): void } {
  if (typeof document === 'undefined') return { progress() {}, done() {} };
  const el = document.createElement('div');
  el.id = 'll-hold';
  el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(16,18,42,.86);color:#dccdaa;font:500 15px/1.45 Georgia,"Palatino Linotype",serif;letter-spacing:.02em';
  const text = document.createElement('div');
  const pct = document.createElement('span');
  pct.style.cssText = 'color:#f0a040;margin-left:.5em;font-variant-numeric:tabular-nums';
  text.append(label, pct);
  el.appendChild(text);
  let f = 0, shown = false, gone = false;
  const paint = (): void => { pct.textContent = `${Math.round(f * 100)}%`; };
  const timer = setTimeout(() => { if (gone) return; shown = true; paint(); document.body?.appendChild(el); }, 150);
  return {
    progress(v) { f = Math.max(f, Math.min(1, Number(v) || 0)); if (shown) paint(); },
    done() { gone = true; clearTimeout(timer); el.remove(); },
  };
}

function isTouch(): boolean {
  try {
    if (/[?&]touch=1(&|$)/.test(location.search)) return true;
    return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints ?? 0) > 0 && !matchMedia('(pointer: fine)').matches;
  } catch { return false; }
}

function create(): BootScreen {
  const w = window as BootWindow;
  const model = new BootProgress();
  const root = document.createElement('div');
  root.id = 'll-boot';
  root.setAttribute('role', 'status');
  root.setAttribute('aria-live', 'polite');
  const style = document.createElement('style');
  style.textContent = CSS;
  const logo = LOGO.uri
    ? `<img class="ll-logo" alt="Lantern &amp; Loam" src="${LOGO.uri}" width="${LOGO.w}" height="${LOGO.h}">`
    : `<div class="ll-title">Lantern &amp; Loam</div>`;
  const lantern = LANTERN_LIT.uri
    ? `<img alt="" src="${LANTERN_UNLIT.uri}"><img class="ll-lit" alt="" src="${LANTERN_LIT.uri}">`
    : `<div class="ll-css-lantern"></div>`;
  root.innerHTML = `<div class="ll-mist"></div><div class="ll-col">${logo}
<div class="ll-lantern"><div class="ll-glow"></div>${lantern}</div>
<div class="ll-status"><span class="ll-label">${STAGES[0].label}</span><span class="ll-pct">0%</span></div>
<div class="ll-tap">Tap to begin</div><div class="ll-error"></div></div><div class="ll-tip"></div>`;
  const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
  const label = $<HTMLElement>('.ll-label'), pct = $<HTMLElement>('.ll-pct'), tip = $<HTMLElement>('.ll-tip'), err = $<HTMLElement>('.ll-error');
  root.style.setProperty('--lw', String(LOGO.w || 200));
  root.style.setProperty('--nw', String(LANTERN_LIT.w || 28));
  root.style.setProperty('--nh', String(LANTERN_LIT.h || 48));

  const layout = (): void => {
    const vw = innerWidth || 800, vh = innerHeight || 600;
    const s = Math.max(1, Math.min(3, Math.floor(Math.min(vw / ((LOGO.w || 200) + 40), vh / ((LOGO.h || 64) + (LANTERN_LIT.h || 48) + 70)))));
    root.style.setProperty('--s', String(s));
  };
  layout();
  addEventListener('resize', layout);

  let value = 0, failed = false, finished = false, removed = false;
  const paint = (): void => {
    root.style.setProperty('--p', value.toFixed(3));
    // the paper body spans roughly 14%..80% of the lantern image: fill that band from the bottom
    root.style.setProperty('--top', (failed ? 100 : value >= 1 ? 0 : 14 + (1 - value) * 66).toFixed(1));
    pct.textContent = `${Math.round(value * 100)}%`;
    label.textContent = (model.current ?? STAGES.find((s) => model.fraction(s.id) < 1) ?? STAGES[STAGES.length - 1]).label;
  };
  paint();

  // tips: random start, rotate every 5 s
  let ti = Math.floor(Math.random() * TIPS.length);
  tip.textContent = TIPS[ti];
  const tipTimer = setInterval(() => {
    tip.classList.add('ll-hide');
    setTimeout(() => { ti = (ti + 1) % TIPS.length; tip.textContent = TIPS[ti]; tip.classList.remove('ll-hide'); }, 600);
  }, 5000);

  const mount = (): void => { document.head.appendChild(style); document.body.appendChild(root); };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount, { once: true });

  const remove = (): void => {
    if (removed) return;
    removed = true;
    clearInterval(tipTimer); clearInterval(poll);
    removeEventListener('resize', layout);
    const automated = navigator.webdriver === true;
    root.classList.add('ll-out');
    setTimeout(() => { root.remove(); style.remove(); }, automated ? 0 : 500);
  };

  const screen: BootScreen = {
    progress(stage, fraction) {
      if (failed || removed) return;
      value = model.report(stage, fraction);
      paint();
    },
    error(message) {
      failed = true;
      err.textContent = message;
      root.classList.add('ll-failed');
      root.classList.remove('ll-wait');
      paint();
    },
    done() {
      if (failed || finished) return;
      finished = true;
      value = model.report('ready', 1);
      paint();
      const sessionParams = !!w.__kernel?.debug?.hasSessionParams;
      if (!isTouch() || navigator.webdriver === true || sessionParams) { remove(); return; }
      root.classList.add('ll-wait');
      const go = (): void => {
        try { w.__game?.audio?.unlock?.(); } catch { /* audio is optional */ }
        remove();
      };
      root.addEventListener('pointerup', go, { once: true });
      root.addEventListener('keydown', go, { once: true });
    },
    get value() { return value; },
    get visible() { return !removed; },
    hold: holdOverlay,
  };

  // WebGL2 missing: say so instead of a black page.
  if (typeof (window as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext === 'undefined') {
    screen.error('Lantern & Loam needs WebGL2, which this browser does not provide. Please try a current version of Chrome, Edge, Firefox or Safari.');
  }
  const poll = setInterval(() => {
    const rErr = w.__game?.renderer?.error;
    if (rErr && !failed) screen.error(`The lanterns would not light: ${rErr}. Turning on hardware acceleration or updating your browser usually helps.`);
    if (w.__ready === true) screen.done();
  }, 100);
  return screen;
}

function install(): BootScreen {
  if (typeof window === 'undefined' || typeof document === 'undefined') return noop;
  const w = window as BootWindow;
  if (w.__bootScreen) return w.__bootScreen;
  try { return (w.__bootScreen = create()); } catch { return noop; }
}

/** The boot screen (installed on first import in browsers; a no-op in Node). */
export const bootScreen: BootScreen = install();

/** Shorthand for `bootScreen.progress(stage, fraction)`. */
export function bootProgress(stage: string, fraction: number): void { bootScreen.progress(stage, fraction); }
