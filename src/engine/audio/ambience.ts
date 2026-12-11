/**
 * AmbiencePlayer: one AmbienceDef = looped noise beds (with LFOs) + Poisson-scattered one-shot events.
 */
import type { AmbienceBed, AmbienceDef, AmbienceEvent, SfxDef } from '@/core/schema/audio';
import { noiseBuffer, type Graph } from './graph';
import { applyFilter, playSfx } from './sfx';

const rr = (r: () => number, range: [number, number] | undefined, dflt: number) => (range ? range[0] + (range[1] - range[0]) * r() : dflt);

export class AmbiencePlayer {
  readonly out: GainNode;
  private readonly srcs: AudioScheduledSourceNode[] = [];
  private readonly next: number[];
  private stopped = false;
  level = 0;

  constructor(
    private readonly g: Graph,
    readonly def: AmbienceDef,
    private readonly lookupSfx: (id: string) => SfxDef | undefined,
    readonly startTime: number,
    dest?: AudioNode,
    private readonly rand: () => number = Math.random,
  ) {
    const ctx = g.ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    const body = ctx.createGain();
    body.gain.value = def.gain ?? 0.7;
    body.connect(this.out);
    this.out.connect(dest ?? g.ambience);
    for (const b of def.beds ?? []) this.bed(b, body);
    this.body = body;
    this.next = (def.events ?? []).map((e) => startTime + this.gap(e) * this.rand());
  }
  private readonly body: GainNode;

  private gap(e: AmbienceEvent): number { return -Math.log(1 - this.rand() * 0.999) / Math.max(0.001, e.rate); }

  private bed(b: AmbienceBed, dest: AudioNode): void {
    const ctx = this.g.ctx;
    const t = this.startTime;
    const bg = ctx.createGain();
    bg.gain.value = b.gain ?? 0.5;
    let head: AudioNode = bg;
    const chain: AudioNode[] = [];
    if (b.filter) chain.push(applyFilter(this.g, { ...b.filter, to: undefined }, t));
    if (b.filter2) chain.push(applyFilter(this.g, { ...b.filter2, to: undefined }, t));
    // sources -> filters -> bg -> pan -> dest
    let pan: StereoPannerNode | null = null;
    if (b.pan || (b.lfo ?? []).some((l) => l.target === 'pan')) { pan = ctx.createStereoPanner(); pan.pan.value = b.pan ?? 0; bg.connect(pan).connect(dest); }
    else bg.connect(dest);
    for (let i = chain.length - 1; i >= 0; i--) { chain[i].connect(head); head = chain[i]; }
    const width = b.width ?? 0.6;
    const nSrc = width > 0 ? 2 : 1;
    for (let i = 0; i < nSrc; i++) {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuffer(this.g, b.color ?? 'pink');
      s.loop = true;
      s.playbackRate.value = (b.rate ?? 1) * (1 + i * 0.013);
      let o: AudioNode = s;
      if (nSrc > 1) {
        const p = ctx.createStereoPanner();
        p.pan.value = i === 0 ? -width : width;
        const sg = ctx.createGain(); sg.gain.value = 0.72;
        s.connect(sg).connect(p);
        o = p;
      }
      o.connect(head);
      s.start(t, this.rand() * 2);
      this.srcs.push(s);
    }
    const filt = chain[0] as BiquadFilterNode | undefined;
    for (const l of b.lfo ?? []) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = l.rate;
      const amt = ctx.createGain();
      let param: AudioParam | null = null;
      if (l.target === 'gain') {
        // gain swings between base*(1-depth) and base
        const base = b.gain ?? 0.5;
        const d = Math.max(0, Math.min(1, l.depth)) * base * 0.5;
        bg.gain.value = Math.max(0, bg.gain.value - d);
        amt.gain.value = d;
        param = bg.gain;
      } else if (l.target === 'freq' && filt) { amt.gain.value = l.depth; param = filt.frequency; }
      else if (l.target === 'pan' && pan) { amt.gain.value = l.depth; param = pan.pan; }
      if (!param) continue;
      lfo.connect(amt).connect(param);
      lfo.start(t);
      // random phase: start each LFO at a different point by offsetting its frequency briefly is costly - use detune instead
      lfo.detune.value = (this.rand() * 2 - 1) * 30;
      this.srcs.push(lfo);
    }
  }

  /** Schedule events up to context time `until`. */
  scheduleUntil(until: number): void {
    if (this.stopped) return;
    const events = this.def.events ?? [];
    const now = this.g.ctx.currentTime;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (this.next[i] < now - 1) this.next[i] = now + this.gap(e) * this.rand(); // fell behind
      while (this.next[i] < until) {
        this.fire(e, this.next[i]);
        this.next[i] += this.gap(e);
      }
    }
  }

  private fire(e: AmbienceEvent, t: number): void {
    const def = typeof e.sfx === 'string' ? this.lookupSfx(e.sfx) : e.sfx;
    if (!def) return;
    const r = this.rand;
    let semi = e.pick?.length ? e.pick[Math.floor(r() * e.pick.length) % e.pick.length] : rr(r, e.pitch, 0);
    const gain = rr(r, e.gain, 1);
    const pan = rr(r, e.pan, 0);
    const count = e.phrase ? Math.round(rr(r, e.phrase.count, 1)) : 1;
    let at = t;
    for (let k = 0; k < count; k++) {
      playSfx(this.g, def, at, { pitch: Math.pow(2, semi / 12), gain, pan, out: this.body, reverb: this.def.reverb ?? def.reverb ?? 0.2, rand: r });
      if (!e.phrase) break;
      at += rr(r, e.phrase.gap, 0.1);
      semi += Math.round(rr(r, e.phrase.step, 0));
    }
  }

  /** Fade the whole layer to `v` (0..1). */
  setLevel(v: number, fade: number): void {
    const now = this.g.ctx.currentTime;
    const p = this.out.gain;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(Math.max(0, Math.min(1, v)), now + Math.max(0.01, fade));
    this.level = v;
  }

  /** Stop all sources after `delay` seconds and disconnect. */
  stop(delay = 0): void {
    if (this.stopped) return;
    this.stopped = true;
    const t = this.g.ctx.currentTime + delay;
    for (const s of this.srcs) { try { s.stop(t + 0.05); } catch { /* not started */ } }
    setTimeout(() => { try { this.out.disconnect(); } catch { /* gone */ } }, (delay + 3) * 1000);
  }

  get isStopped(): boolean { return this.stopped; }
}
