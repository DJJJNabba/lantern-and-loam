/** Page lifecycle helpers (DOM-free; boot.ts wires them to `pagehide` / `visibilitychange`). */
import type { Kernel } from './kernel';

/**
 * Autosave when the page goes away (solo + host, a real slot, setting `autosave` on, not during the night pipeline —
 * the morning autosave covers that). At most one write per 3 s (visibilitychange + pagehide fire together).
 */
export function installHideAutosave(k: Kernel, now: () => number = () => Date.now()): (why: string) => boolean {
  let last = -Infinity;
  return (why: string) => {
    if (!k.save.active || !k.net.isAuthority || !k.save.currentSlot || k.session.state !== 'playing') return false;
    if (k.settings.get<boolean>('autosave', true) === false || k.clock.endingDay) return false;
    const t = now();
    if (t - last < 3000) return false;
    last = t;
    k.debug.log('save', `autosave on ${why}`);
    void k.save.save(undefined, true).catch((e) => k.report('save:hide', e));
    return true;
  };
}
