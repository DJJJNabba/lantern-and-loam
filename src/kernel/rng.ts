/** Seeded random streams (sfc32 seeded through a string hash). Pure, deterministic, DOM-free. */
import type { IRng } from '@/core/services';

/** 32-bit FNV-1a then a murmur finaliser: a stable hash of a string. */
export function hashString(s: string, seed = 0): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

export class Rng implements IRng {
  private a = 0; private b = 0; private c = 0; private d = 0;
  private _seed = 0;
  constructor(seed: number | string = 1) { this.reseed(seed); }

  get seed(): number { return this._seed; }

  /** Restart the stream from a seed. */
  reseed(seed: number | string): void {
    const s = typeof seed === 'number' ? seed >>> 0 : hashString(seed);
    this._seed = s;
    this.a = hashString('a', s); this.b = hashString('b', s); this.c = hashString('c', s); this.d = s ^ 0x9e3779b9;
    for (let i = 0; i < 12; i++) this.next();
  }

  next(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    if (max < min) [min, max] = [max, min];
    return min + Math.floor(this.next() * (Math.floor(max) - Math.ceil(min) + 1));
  }
  /** Float in [min, max). */
  range(min: number, max: number): number { return min + this.next() * (max - min); }
  chance(p: number): boolean { return p >= 1 ? (this.next(), true) : p <= 0 ? (this.next(), false) : this.next() < p; }
  pick<T>(a: readonly T[]): T {
    if (a.length === 0) throw new Error('[rng] pick() from an empty array');
    return a[Math.floor(this.next() * a.length)];
  }
  weighted<T>(items: readonly T[], weight: (t: T) => number): T | undefined {
    let total = 0;
    for (const it of items) total += Math.max(0, weight(it) || 0);
    if (total <= 0) return undefined;
    let r = this.next() * total;
    for (const it of items) { r -= Math.max(0, weight(it) || 0); if (r < 0) return it; }
    return items[items.length - 1];
  }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** Independent deterministic sub-stream: same (seed, key) -> same sequence, regardless of how much the parent was used. */
  stream(key: string): Rng { return new Rng(hashString(key, this._seed)); }
}
