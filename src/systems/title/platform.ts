/**
 * The few browser features the title screens need that no engine module offers yet: file download/upload (save
 * export/import, works on mobile), clipboard copy (invite link), fullscreen, "installed as an app" detection.
 * Every call is guarded so Node tests and odd browsers degrade to a returned `false` / null instead of throwing.
 * (Candidate for a kernel/platform module; kept here so nothing outside this system touches the DOM.)
 */
interface Doc {
  createElement(tag: string): HTMLElement;
  body: HTMLElement;
  fullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void>;
  documentElement: HTMLElement & { requestFullscreen?: () => Promise<void> };
}
const doc = (): Doc | null => (typeof document !== 'undefined' ? (document as unknown as Doc) : null);

/** Offer a text file to save. Returns false when the browser cannot. */
export function downloadText(filename: string, text: string, mime = 'application/json'): boolean {
  const d = doc();
  if (!d || typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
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

/** Ask the player for a file and read it as text (null if cancelled / unsupported). Must be called from a tap/click. */
export function pickTextFile(accept = '.json,application/json,text/plain'): Promise<string | null> {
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
      addEventListener('focus', () => setTimeout(() => { if (!input.files?.length) finish(null); }, 800), { once: true });
      d.body.appendChild(input);
      input.click();
    } catch { resolve(null); }
  });
}

/** Copy text to the clipboard. Resolves true on success. */
export async function copyText(text: string): Promise<boolean> {
  try {
    const nav = (globalThis as { navigator?: Navigator }).navigator;
    if (nav?.clipboard?.writeText) { await nav.clipboard.writeText(text); return true; }
  } catch { /* fall through */ }
  const d = doc();
  if (!d) return false;
  try {
    const ta = d.createElement('textarea') as HTMLTextAreaElement;
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    d.body.appendChild(ta); ta.select();
    const ok = (d as unknown as { execCommand?(c: string): boolean }).execCommand?.('copy') ?? false;
    ta.remove();
    return ok;
  } catch { return false; }
}

/** Share a link with the OS share sheet when available (mobile); resolves false otherwise. */
export async function shareLink(title: string, url: string): Promise<boolean> {
  try {
    const nav = (globalThis as { navigator?: Navigator & { share?(d: { title?: string; url?: string }): Promise<void> } }).navigator;
    if (nav?.share) { await nav.share({ title, url }); return true; }
  } catch { /* cancelled */ }
  return false;
}

export const isFullscreen = (): boolean => !!doc()?.fullscreenElement;
export const canFullscreen = (): boolean => typeof doc()?.documentElement.requestFullscreen === 'function';

export async function setFullscreen(on: boolean): Promise<boolean> {
  const d = doc();
  if (!d) return false;
  try {
    if (on && !d.fullscreenElement) await d.documentElement.requestFullscreen?.();
    else if (!on && d.fullscreenElement) await d.exitFullscreen?.();
    return true;
  } catch { return false; }
}

/** Running as an installed home-screen app. */
export function isStandalone(): boolean {
  try {
    const m = (globalThis as { matchMedia?: (q: string) => { matches: boolean } }).matchMedia;
    const nav = (globalThis as { navigator?: { standalone?: boolean } }).navigator;
    return !!(m?.('(display-mode: standalone)').matches || nav?.standalone);
  } catch { return false; }
}

/** iOS-style device (no Fullscreen API on phones: the hint suggests Add to Home Screen). */
export function isIos(): boolean {
  const ua = (globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ?? '';
  return /iPhone|iPad|iPod/i.test(ua);
}

/** Origin + path of the page, for invite links. */
export function pageBase(): { origin: string; path: string } {
  const loc = (globalThis as { location?: { origin: string; pathname: string } }).location;
  return { origin: loc?.origin ?? '', path: loc?.pathname ?? '/' };
}
