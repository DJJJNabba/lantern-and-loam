/**
 * Client-side cosmetics drawn in UI space over the world: name tags that fade in near the local player, emote
 * bubbles after gifts, "busy" barks, and the knot-tying flourish when a bond is gained. Nothing here is game state.
 */
import type { Game } from '@/core/game';
import type { RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Entity } from '@/core/world';
import type { FxPayload } from './talk';

interface Cue { npc: string; kind: FxPayload['kind']; emote?: string; text?: string; hearts?: number; t: number; life: number }

const TAG_RADIUS = 44;

export class Overlay {
  private cues: Cue[] = [];
  private fade = new Map<string, number>();

  constructor(private readonly game: Game, private readonly entityOf: (npc: string) => Entity | undefined, private readonly name: (npc: string) => string) {}

  /** A cosmetic cue arrived (signal `npc.fx`, already targeted at this client). */
  push(p: FxPayload): void {
    const life = p.kind === 'bark' ? 2.6 : p.kind === 'knot' ? 2.2 : 1.8;
    this.cues = this.cues.filter((c) => !(c.npc === p.npc && c.kind === p.kind));
    this.cues.push({ npc: p.npc, kind: p.kind, emote: p.emote, text: p.text, hearts: p.hearts, t: 0, life });
    const e = this.entityOf(p.npc);
    if (!e) return;
    try {
      if (p.kind === 'knot') {
        this.game.fx.emit('hearts', e.x, e.y - 24, { local: true, count: 6 });
        this.game.audio.sfx('heart.up', { local: true });
      } else if (p.kind === 'emote' && p.emote === 'love') this.game.fx.emit('hearts', e.x, e.y - 26, { local: true, count: 4 });
    } catch { /* fx/audio optional */ }
  }

  draw(f: UiFrame): void {
    const g = this.game;
    const r = g.renderer;
    if (!r?.worldToUi) return;
    let me: Entity | undefined;
    try { me = g.player?.entity; } catch { me = undefined; }
    const map = g.world.current;
    const dt = f.dt;
    // Name tags.
    for (const e of map.entities) {
      if (e.kind !== 'npc') continue;
      const id = String(e.data.npc ?? '');
      const barking = this.cues.some((c) => c.npc === id && c.kind === 'bark');
      const near = !!me && me.mapId === e.mapId && Math.hypot(me.x - e.x, me.y - e.y) < TAG_RADIUS && !g.ui.blocking && !barking;
      const a = Math.max(0, Math.min(1, (this.fade.get(id) ?? 0) + (near ? dt * 4 : -dt * 3)));
      this.fade.set(id, a);
      if (a <= 0.01) continue;
      const p = r.worldToUi(e.x, e.y - 34);
      const label = this.name(id);
      const m = f.measure(label, { font: 'small' });
      const w = m.w + 6, h = 9;
      f.draw.rect(Math.round(p.x - w / 2), Math.round(p.y - h), w, h, [0.08, 0.07, 0.1, 0.55 * a]);
      f.text(label, Math.round(p.x), Math.round(p.y - h + 1), { font: 'small', color: 'paper.4', align: 'center', alpha: a });
    }
    // Cues.
    this.cues = this.cues.filter((c) => (c.t += dt) < c.life);
    for (const c of this.cues) {
      const e = this.entityOf(c.npc);
      if (!e || e.mapId !== map.id) continue;
      const k = c.t / c.life;
      const alpha = Math.min(1, (c.life - c.t) * 3, c.t * 8);
      const rise = Math.min(1, c.t * 5) * 4;
      if (c.kind === 'bark' && c.text) this.bubble(f, r.worldToUi(e.x, e.y - 36), c.text, alpha);
      else if (c.kind === 'emote' && c.emote) this.emote(f, r.worldToUi(e.x, e.y - 34 - rise), c.emote, alpha);
      else if (c.kind === 'knot') this.knot(f, r.worldToUi(e.x, e.y - 40 - rise * 2), k, alpha, c.hearts ?? 0);
    }
  }

  private bubble(f: UiFrame, p: { x: number; y: number }, text: string, alpha: number): void {
    const m = f.measure(text, { font: 'small', wrap: 110 });
    const w = Math.min(118, m.w + 10), h = m.h + 7;
    const x = Math.round(p.x - w / 2), y = Math.round(p.y - h - 4);
    f.draw.rect(x, y, w, h, [0.96, 0.92, 0.82, 0.95 * alpha]);
    this.frame(f, x, y, w, h, [0.12, 0.1, 0.14, alpha]);
    f.draw.rect(Math.round(p.x) - 1, y + h, 3, 2, [0.96, 0.92, 0.82, 0.95 * alpha]);
    f.draw.rect(Math.round(p.x), y + h + 2, 1, 1, [0.12, 0.1, 0.14, alpha]);
    f.text(text, x + 5, y + 4, { font: 'small', color: 'ink.0', wrap: w - 10, alpha });
  }

  private emote(f: UiFrame, p: { x: number; y: number }, emote: string, alpha: number): void {
    const id = `ui.emote.${emote}`;
    if (this.game.sprites?.has(id)) { f.draw.sprite(id, Math.round(p.x) - 7, Math.round(p.y) - 15, { alpha, topLeft: true }); return; }
    // Hand-drawn fallback (sweat drop has no sprite): paper bubble with a glyph.
    const x = Math.round(p.x) - 7, y = Math.round(p.y) - 15;
    f.draw.rect(x, y, 14, 12, [0.96, 0.92, 0.82, alpha]);
    this.frame(f, x, y, 14, 12, [0.12, 0.1, 0.14, alpha]);
    f.draw.rect(x + 6, y + 12, 2, 2, [0.96, 0.92, 0.82, alpha]);
    if (emote === 'sweat') {
      const blue: RGBA = [0.36, 0.62, 0.86, alpha], hi: RGBA = [0.8, 0.92, 1, alpha];
      f.draw.rect(x + 7, y + 2, 1, 1, blue); f.draw.rect(x + 6, y + 3, 3, 2, blue); f.draw.rect(x + 5, y + 5, 5, 3, blue);
      f.draw.rect(x + 6, y + 8, 3, 1, blue); f.draw.rect(x + 6, y + 5, 1, 2, hi);
    } else {
      f.text(emote === 'love' ? '♥' : emote === 'angry' ? '!' : emote === 'happy' ? '♪' : '?', x + 7, y + 2, { font: 'body', color: 'vermilion.2', align: 'center', alpha });
    }
  }

  /** A cord with a knot drawing itself tight, then the bond count. */
  private knot(f: UiFrame, p: { x: number; y: number }, k: number, alpha: number, hearts: number): void {
    const cx = Math.round(p.x), cy = Math.round(p.y);
    const pull = Math.min(1, k * 2.2);
    const len = Math.round(10 + 8 * (1 - pull));
    const cord: RGBA = [0.78, 0.26, 0.2, alpha];
    f.draw.rect(cx - len - 4, cy, len, 1, cord);
    f.draw.rect(cx + 5, cy, len, 1, cord);
    const s = pull < 1 ? 5 : 5 + Math.round(Math.sin(Math.min(1, (k - 0.45) * 4) * Math.PI) * 2);
    if (this.game.sprites?.has('ui.bond.full')) {
      const sc = pull >= 1 && s > 5 ? 2 : 1;
      f.draw.sprite('ui.bond.full', cx - Math.round(5.5 * sc), cy - Math.round(5.5 * sc), { alpha, topLeft: true, scale: sc });
    } else {
      f.draw.rect(cx - Math.floor(s / 2), cy - Math.floor(s / 2), s, s, [0.92, 0.36, 0.26, alpha]);
    }
    if (k > 0.35) f.text(`${hearts}`, cx, cy + 7, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center', alpha });
  }

  private frame(f: UiFrame, x: number, y: number, w: number, h: number, c: RGBA): void {
    f.draw.rect(x, y, w, 1, c); f.draw.rect(x, y + h - 1, w, 1, c); f.draw.rect(x, y, 1, h, c); f.draw.rect(x + w - 1, y, 1, h, c);
  }
}
