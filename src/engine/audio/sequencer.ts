/**
 * SongPlayer: plays a compiled MusicDef into a Graph with a look-ahead scheduler. The same class renders offline
 * (call `scheduleUntil(seconds)` once on an OfflineAudioContext graph).
 */
import type { MusicDef } from '@/core/schema/audio';
import { playNote } from './instruments';
import { midiToFreq } from './notes';
import { compileSong, songEvents, type CompiledSong } from './schedule';
import type { Graph } from './graph';
import { equalPowerCurve } from './music-control';

/** Fixed music headroom so a song at gain 0.8 sits around -20 dBFS RMS and leaves room for sfx. */
export const MUSIC_HEADROOM = 0.6;

interface TrackOut { gain: GainNode; layerGain: GainNode; layer?: string; unless?: string }

export class SongPlayer {
  readonly song: CompiledSong;
  readonly out: GainNode;
  private readonly tracks = new Map<string, TrackOut>();
  private scheduledBeat = 0;
  private stopped = false;
  private readonly spb: number;
  /** Notes starting at or after this beat are never scheduled (one-pass play before a rest). */
  endBeat = Infinity;

  constructor(private readonly g: Graph, def: MusicDef, readonly startTime: number, layers: Record<string, number>, dest?: AudioNode) {
    this.song = compileSong(def);
    this.spb = 60 / def.bpm;
    const ctx = g.ctx;
    this.out = ctx.createGain();
    this.out.gain.value = (def.gain ?? 0.8) * MUSIC_HEADROOM;
    this.out.connect(dest ?? g.music);
    for (const t of this.song.tracks.values()) {
      const layerGain = ctx.createGain();
      layerGain.gain.value = this.layerValue(t.def.layer, t.def.unless, layers);
      const gain = ctx.createGain();
      gain.gain.value = t.def.gain ?? 1;
      let node: AudioNode = layerGain;
      if (t.def.pan) { const p = ctx.createStereoPanner(); p.pan.value = t.def.pan; layerGain.connect(p); node = p; }
      node.connect(this.out);
      const send = t.def.reverb ?? 0.25;
      if (send > 0) { const s = ctx.createGain(); s.gain.value = send; node.connect(s).connect(g.reverb); }
      gain.connect(layerGain);
      this.tracks.set(t.id, { gain, layerGain, layer: t.def.layer, unless: t.def.unless });
    }
  }

  private layerValue(layer: string | undefined, unless: string | undefined, layers: Record<string, number>): number {
    let v = 1;
    const dflt = (k: string) => layers[k] ?? this.song.def.layers?.[k]?.default ?? 0;
    if (layer) v *= dflt(layer);
    if (unless) v *= 1 - dflt(unless);
    return Math.max(0, Math.min(1, v));
  }

  /** Fade dynamic layers to new levels. */
  setLayers(layers: Record<string, number>, fade?: number): void {
    const now = this.g.ctx.currentTime;
    for (const t of this.tracks.values()) {
      if (!t.layer && !t.unless) continue;
      const f = fade ?? this.song.def.layers?.[t.layer ?? t.unless!]?.fade ?? 2;
      const p = t.layerGain.gain;
      p.cancelScheduledValues(now);
      p.setValueAtTime(p.value, now);
      p.linearRampToValueAtTime(this.layerValue(t.layer, t.unless, layers), now + Math.max(0.01, f));
    }
  }

  /** Schedule every note that starts before context time `until`. Skips ahead if the scheduler fell behind. */
  scheduleUntil(until: number): void {
    if (this.stopped) return;
    const ctx = this.g.ctx;
    const nowBeat = (ctx.currentTime - this.startTime) / this.spb;
    let from = this.scheduledBeat;
    if (nowBeat - from > 1) from = nowBeat; // fell behind (tab throttled) - never burst old notes
    const to = Math.min(this.endBeat, (until - this.startTime) / this.spb);
    if (to <= from) return;
    for (const e of songEvents(this.song, from, to)) {
      const tr = this.tracks.get(e.track);
      const ct = this.song.tracks.get(e.track);
      if (!tr || !ct) continue;
      const t = Math.max(ctx.currentTime, this.startTime + e.beat * this.spb + e.jitter);
      const dur = e.beats * this.spb;
      for (const m of e.midi) playNote(this.g, ct.patch, midiToFreq(m), t, dur, e.vel, tr.gain);
      for (const p of e.perc) playNote(this.g, ct.patch, p, t, dur, e.vel, tr.gain);
    }
    this.scheduledBeat = to;
  }

  /** Beats of one full pass (intro + whole arrangement). */
  get passBeats(): number { return this.song.plan.totalBeats; }
  /** Context time at which `beat` falls. */
  timeOfBeat(beat: number): number { return this.startTime + beat * this.spb; }
  get bpm(): number { return this.song.def.bpm; }
  /** Does the song stop by itself (loop: false)? */
  get oneShot(): boolean { return this.song.plan.loopIndex < 0; }

  fadeIn(seconds: number): void {
    const p = this.out.gain;
    const target = p.value;
    const s = Math.max(0.01, seconds);
    if (s >= 0.4) {
      // equal-power: the incoming track reaches -3 dB halfway, so a cross-fade never dips in the middle
      p.setValueAtTime(0, this.startTime);
      p.setValueCurveAtTime(equalPowerCurve(32, true, target), this.startTime, s);
    } else {
      p.setValueAtTime(0.0001, this.startTime);
      p.linearRampToValueAtTime(target, this.startTime + s);
    }
  }

  /** Fade out and stop scheduling; disconnects after the fade + release tails. */
  stop(fade: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const now = this.g.ctx.currentTime;
    const p = this.out.gain;
    const v = p.value;
    const f = Math.max(0.01, fade);
    // cancelAndHold also cuts a fade-in curve that is still running (plain cancel would leave it and the new curve
    // would overlap it, which WebAudio refuses)
    const holder = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
    if (holder.cancelAndHoldAtTime) holder.cancelAndHoldAtTime(now); else p.cancelScheduledValues(now);
    try {
      if (f >= 0.4 && v > 0.0001) p.setValueCurveAtTime(equalPowerCurve(32, false, v), now + 0.005, f);
      else { p.setValueAtTime(v, now); p.linearRampToValueAtTime(0, now + f); }
    } catch {
      p.cancelScheduledValues(0); p.setValueAtTime(v, now); p.linearRampToValueAtTime(0, now + f);
    }
    const done = (Math.max(0.01, fade) + 3) * 1000;
    setTimeout(() => { try { this.out.disconnect(); } catch { /* already gone */ } }, done);
  }

  get isStopped(): boolean { return this.stopped; }
}
