/**
 * Browser platform features in one guarded place (`kernelOf(game).platform`): file download/upload (save export /
 * import; works on mobile), clipboard, OS share sheet, fullscreen, screen wake lock, installed-app detection.
 * Every call degrades to `false` / `null` in Node tests and odd browsers instead of throwing.
 *
 *   const p = kernelOf(game)!.platform;
 *   p.download('farm.json', json);                   // -> boolean
 *   const text = await p.upload('.json');            // from a tap/click; null if cancelled
 *   await p.copy(inviteUrl); await p.share({ title: 'Join my farm', url });
 *   await p.setFullscreen(true); await p.keepAwake(true);   // wake lock released on false / tab hidden (re-taken)
 */
interface Doc {
  createElement(tag: string): HTMLElement;
  body: HTMLElement;
  hidden?: boolean;
  fullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void>;
  documentElement: HTMLElement & { requestFullscreen?: () => Promise<void> };
  addEventListener?(t: string, fn: () => void): void;
  execCommand?(c: string): boolean;
}
interface WakeLockSentinel { released?: boolean; release(): Promise<void> }
type Nav = Navigator & {
  share?(d: { title?: string; text?: string; url?: string }): Promise<void>;
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinel> };
  standalone?: boolean;
};

const doc = (): Doc | null => (typeof document !== 'undefined' ? (document as unknown as Doc) : null);
const nav = (): Nav | null => ((globalThis as { navigator?: Nav }).navigator ?? null);

export class Platform {
  private wake: WakeLockSentinel | null = null;
  private wantAwake = false;
  private wakeHooked = false;

  /** Offer a text file to save (Blob + `<a download>`). Returns false when the browser cannot. */
  download(filename: string, text: string, mime = 'application/json'): boolean {
    const d = doc();
    if (!d || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return false;
    try {
      const url = URL.createObjectURL(new Blob([text], { type: mime }));
      const a = d.createElement('a') as HTMLAnchorElement;
      a.href = url; a.download = filename; a.rel = 'noopener'; a.style.display = 'none';
      d.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return true;
    } catch { return false; }
  }

  /** Ask for a file and read it as text (null if cancelled/unsupported). Call from a tap/click handler. */
  upload(accept = '.json,application/json,text/plain'): Promise<string | null> {
    const d = doc();
    if (!d) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const input = d.createElement('input') as HTMLInputElement;
        input.type = 'file'; input.accept = accept; input.style.display = 'none';
        let done = false;
        const finish = (v: string | null) => { if (done) return; done = true; input.remove(); resolve(v); };
        input.addEventListener('change', () => {
          const file = input.files?.[0];
          if (!file) { finish(null); return; }
          file.text().then((t) => finish(t), () => finish(null));
        });
        // cancel detection: focus returns to the window without a change event
        globalThis.addEventListener?.('focus', () => setTimeout(() => { if (!input.files?.length) finish(null); }, 800), { once: true });
        d.body.appendChild(input);
        input.click();
      } catch { resolve(null); }
    });
  }

  /** Copy text to the clipboard (async API, else a hidden textarea). */
  async copy(text: string): Promise<boolean> {
    try {
      const n = nav();
      if (n?.clipboard?.writeText) { await n.clipboard.writeText(text); return true; }
    } catch { /* fall back */ }
    const d = doc();
    if (!d) return false;
    try {
      const ta = d.createElement('textarea') as HTMLTextAreaElement;
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      const ok = d.execCommand?.('copy') ?? false;
      ta.remove();
      return ok;
    } catch { return false; }
  }

  /** OS share sheet (mobile). False when unavailable or cancelled. */
  async share(data: { title?: string; text?: string; url?: string }): Promise<boolean> {
    try { const n = nav(); if (n?.share) { await n.share(data); return true; } } catch { /* cancelled */ }
    return false;
  }
  get canShare(): boolean { return typeof nav()?.share === 'function'; }

  get isFullscreen(): boolean { return !!doc()?.fullscreenElement; }
  get canFullscreen(): boolean { return typeof doc()?.documentElement.requestFullscreen === 'function'; }
  async setFullscreen(on: boolean): Promise<boolean> {
    const d = doc();
    if (!d) return false;
    try {
      if (on && !d.fullscreenElement) await d.documentElement.requestFullscreen?.();
      else if (!on && d.fullscreenElement) await d.exitFullscreen?.();
      return true;
    } catch { return false; }
  }

  /**
   * Keep the screen awake (Screen Wake Lock API) while true — long fishing waits on phones, co-op hosting. The lock
   * is re-acquired when the tab becomes visible again. Resolves whether a lock is held.
   */
  async keepAwake(on: boolean): Promise<boolean> {
    this.wantAwake = on;
    if (!on) { const w = this.wake; this.wake = null; try { await w?.release(); } catch { /* ignore */ } return false; }
    const d = doc();
    if (d && !this.wakeHooked && d.addEventListener) {
      this.wakeHooked = true;
      d.addEventListener('visibilitychange', () => { if (!d.hidden && this.wantAwake && (!this.wake || this.wake.released)) void this.keepAwake(true); });
    }
    try {
      const wl = nav()?.wakeLock;
      if (!wl) return false;
      if (this.wake && !this.wake.released) return true;
      this.wake = await wl.request('screen');
      return true;
    } catch { return false; }
  }
  get awake(): boolean { return !!this.wake && !this.wake.released; }

  /** Running as an installed home-screen app. */
  get standalone(): boolean {
    try {
      const m = (globalThis as { matchMedia?: (q: string) => { matches: boolean } }).matchMedia;
      return !!(m?.('(display-mode: standalone)').matches || nav()?.standalone);
    } catch { return false; }
  }
  /** iPhone / iPad (no Fullscreen API on phones: suggest Add to Home Screen). */
  get ios(): boolean { return /iPhone|iPad|iPod/i.test(nav()?.userAgent ?? ''); }
  /** Origin + path of the page (invite links). */
  pageBase(): { origin: string; path: string } {
    const loc = (globalThis as { location?: { origin: string; pathname: string } }).location;
    return { origin: loc?.origin ?? '', path: loc?.pathname ?? '/' };
  }
}
