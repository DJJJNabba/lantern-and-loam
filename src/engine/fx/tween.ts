/**
 * Numeric tweens driven from the frame loop. A new tween on the same target+field takes the field over from an older
 * one (the older tween keeps its other fields; it resolves when it has none left). Seconds <= 0 applies immediately.
 * Tweens use real (un-hitstopped) time so UI never stutters on impacts.
 */
import { easing, type EaseFn } from './easing';

interface Tween {
  target: Record<string, number>;
  keys: string[];
  from: number[];
  to: number[];
  dur: number;
  age: number;
  ease: EaseFn;
  resolve: () => void;
}

export class Tweener {
  private list: Tween[] = [];

  get active(): number { return this.list.length; }

  tween<T extends object>(target: T, to: Partial<Record<keyof T, number>>, seconds: number, ease?: string): Promise<void> {
    return new Promise<void>((resolve) => {
      const t = target as unknown as Record<string, number>;
      const keys: string[] = [], from: number[] = [], dest: number[] = [];
      if (!target || typeof target !== 'object') { resolve(); return; }
      for (const k of Object.keys(to)) {
        const v = (to as Record<string, unknown>)[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) continue;
        const cur = Number(t[k]);
        keys.push(k); from.push(Number.isFinite(cur) ? cur : v); dest.push(v);
      }
      if (!keys.length) { resolve(); return; }
      // take over fields from older tweens on the same target
      for (let i = this.list.length - 1; i >= 0; i--) {
        const o = this.list[i];
        if (o.target !== t) continue;
        for (const k of keys) {
          const j = o.keys.indexOf(k);
          if (j >= 0) { o.keys.splice(j, 1); o.from.splice(j, 1); o.to.splice(j, 1); }
        }
        if (!o.keys.length) { this.remove(i); o.resolve(); }
      }
      if (!(seconds > 0)) {
        for (let i = 0; i < keys.length; i++) t[keys[i]] = dest[i];
        resolve();
        return;
      }
      this.list.push({ target: t, keys, from, to: dest, dur: seconds, age: 0, ease: easing(ease), resolve });
    });
  }

  /** Advance every tween. Completed tweens snap to their end values and resolve. */
  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const tw = this.list[i];
      tw.age += dt;
      const done = tw.age >= tw.dur;
      const e = done ? 1 : tw.ease(tw.age / tw.dur);
      for (let k = 0; k < tw.keys.length; k++) tw.target[tw.keys[k]] = done ? tw.to[k] : tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      if (done) { this.remove(i); tw.resolve(); }
    }
  }

  /** Stop tweens on a target (fields stay where they are); their promises resolve. */
  cancel(target: object): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const tw = this.list[i];
      if (tw.target === (target as unknown)) { this.remove(i); tw.resolve(); }
    }
  }

  private remove(i: number): void {
    const last = this.list.length - 1;
    if (i !== last) this.list[i] = this.list[last];
    this.list.pop();
  }
}
