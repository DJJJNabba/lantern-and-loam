/**
 * Custom cutscene verbs of the story scenes (registered with `cutscenes.defineStep`). All local theatre; every verb
 * returns at once when skipping or when there is no stage/UI (headless), so skipped scenes still commit.
 */
import type { CutscenesApi, RitesApi } from '@/core/apis';
import type { Game } from '@/core/game';
import { TILE, type RGB } from '@/core/types';
import type { StepHandler } from '@/systems/cutscenes/types';
import type { Stage } from '@/systems/cutscenes/stage';
import { ACCENT, FINALE_PLACES, NINE, VILLAGERS_BY_AGE } from '@/content/cutscenes/story/_lib';
import { creditRows, rowsHeight } from './credits';
import { idleOverlay, overlayOf, showOverlay } from './overlay';

type S = Record<string, unknown>;
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function rites(game: Game): RitesApi | null { return game.systems.has('rites') ? game.systems.get('rites') : null; }

/** Which ring lantern a scene means: an id, 'first' (the first lantern relit) or 'latest'. */
export function pickRite(game: Game, which: string): string | null {
  const r = rites(game);
  const lit = NINE.map((n) => n.rite).filter((id) => r?.lit(id) || game.flags.has(`rite.${id}`));
  if (which !== 'first' && which !== 'latest') return which;
  if (which === 'first') {
    const flagged = NINE.find((n) => game.flags.has(`story.first_light.${n.rite}`));
    if (flagged) return flagged.rite;
  }
  const day = (id: string): number => {
    const st = (r as unknown as { state?: (id: string) => { litDay?: number } | undefined })?.state?.(id);
    return st?.litDay ?? 0;
  };
  const sorted = [...lit].sort((a, b) => day(a) - day(b));
  return (which === 'first' ? sorted[0] : sorted[sorted.length - 1]) ?? null;
}

export function registerSteps(game: Game, cs: CutscenesApi): void {
  const g = game as Partial<Game>;
  const def = (verb: string, h: StepHandler) => cs.defineStep(verb, h);

  /** Warden speech with `{player}` filled in (the built-in whisper, plus the name). */
  def('story.whisper', async (step, run, stage) => {
    if (!stage || run.skipping) return;
    const s = step as S;
    const name = g.player?.name || 'you';
    const pages = (Array.isArray(s.text) ? s.text : [s.text ?? '']).map((p) => String(p).replace(/\{player\}/g, name));
    for (const page of pages) {
      if (run.skipping) break;
      const w = { text: page, alpha: 0, speaker: typeof s.speaker === 'string' ? s.speaker : undefined };
      stage.whisper = w;
      await stage.tween(0.9, (k) => { w.alpha = k; });
      const auto = num(s.s, 1.8 + page.length * 0.055);
      let t = 0;
      while (!run.skipping && t < auto) { await run.wait(1 / 30); t += 1 / 30; if (t > 0.6 && stage.confirm) break; }
      await stage.tween(0.7, (k) => { w.alpha = 1 - k; });
    }
    stage.whisper = null;
  });

  /** A letter in voice-over, line by line. */
  def('story.vo', async (step, run, stage) => {
    if (!stage || run.skipping || !g.ui) return;
    const s = step as S;
    const lines = (Array.isArray(s.lines) ? s.lines : [String(s.lines ?? '')]).map(String);
    const o = overlayOf(game);
    const v = { lines, hand: s.hand === 'posy' ? 'posy' as const : 'ottilie' as const, shown: 0, lineT: lines.map(() => 0), alpha: 0 };
    o.vo = v;
    showOverlay(game);
    let alive = true;
    const tick = async () => { while (alive) { await run.wait(1 / 30); for (let i = 0; i < v.shown; i++) v.lineT[i] += 1 / 30; if (run.skipping) break; } };
    void tick();
    await stage.tween(0.6, (k) => { v.alpha = k; });
    for (let i = 0; i < lines.length && !run.skipping; i++) {
      v.shown = i + 1;
      const hold = num(s.s, 1.4 + lines[i].length * 0.055);
      let t = 0;
      while (!run.skipping && t < hold) { await run.wait(1 / 30); t += 1 / 30; if (t > 0.8 && stage.confirm) break; }
    }
    if (!run.skipping) await run.wait(1.6);
    await stage.tween(1, (k) => { v.alpha = 1 - k; });
    alive = false;
    o.vo = null;
    idleOverlay(game);
  });

  /** The epilogue card: paper on black, centred. */
  def('story.card', async (step, run, stage) => {
    if (!stage || run.skipping || !g.ui) return;
    const s = step as S;
    const o = overlayOf(game);
    const c = { title: String(s.title ?? ''), text: String(s.text ?? ''), alpha: 0 };
    o.card = c;
    showOverlay(game);
    await stage.tween(1.2, (k) => { c.alpha = k; });
    const hold = num(s.s, 5);
    let t = 0;
    while (!run.skipping && t < hold) { await run.wait(1 / 30); t += 1 / 30; if (t > 1 && stage.confirm) break; }
    // the words fade; the black stays for whatever comes next (credits)
    await stage.tween(0.9, (k) => { c.alpha = Math.max(0.06, 1 - k); });
    o.card = null;
    idleOverlay(game);
  });

  /** The paper-scroll credits with the cast of Kettlewick (music `credits`). Confirm speeds it up. */
  def('story.credits', async (_step, run, stage) => {
    if (!stage || run.skipping || !g.ui) return;
    const cast = game.content.npcs.all().map((n) => ({ id: n.id, name: n.name, fullName: (n as { fullName?: string }).fullName, role: (n as { role?: string }).role }));
    const rows = creditRows(cast);
    const o = overlayOf(game);
    const c = { y: 0, alpha: 1, rows, height: rowsHeight(rows), speed: 24, boost: 0, done: false };
    o.credits = c;
    showOverlay(game);
    stage.setMusic('credits', 2);
    while (!run.skipping && c.y < c.height + 20) {
      await run.wait(1 / 30);
      if (stage.confirm) c.boost = 1.2;
      c.boost = Math.max(0, c.boost - 1 / 30);
      c.y += (c.speed * (c.boost > 0 ? 5 : 1)) / 30;
    }
    if (!run.skipping) await run.wait(1.5);
    c.done = true;
    o.credits = null;
    idleOverlay(game);
  });

  /** A Ninefold Ring lantern: an invisible actor on it (for camera/face targets) and an optional flare. */
  def('story.ring', async (step, run, stage) => {
    if (!stage) return;
    const s = step as S;
    const rite = pickRite(game, String(s.rite ?? 'first'));
    const m = stage.map();
    const o = rite && m ? m.objectsOf(`struct.ring_${rite}`)[0] ?? m.objectsOf('rite_witness').find((x) => String(x.type).endsWith(`_${rite}`)) : undefined;
    const x = o ? o.tx * TILE + TILE / 2 : 56 * TILE, y = o ? (o.ty + 1) * TILE : 46 * TILE;
    const id = String(s.id ?? 'ring');
    if (!stage.actors.has(id)) stage.addActor(id, { sheet: '', x, y, hidden: true });
    if (!s.flare || run.skipping) return;
    const color = (rite ? ACCENT[rite] : undefined) ?? [1, 0.8, 0.5];
    const key = `flare.${id}`;
    let L = stage.lights.get(key);
    if (!L) { L = { x, y: y - 12, radius: 0, color: color as RGB, intensity: 0, flicker: 0.1 }; stage.lights.set(key, L); }
    const LL = L;
    try { g.fx?.emit('spirit', x, y - 8, { local: true, count: 12, mapId: stage.mapId ?? undefined }); } catch { /* optional */ }
    try { g.audio?.sfx('rite.kindle', { local: true, x, y }); } catch { /* optional */ }
    await stage.tween(1.2, (k) => { LL.radius = 70 * k; LL.intensity = 1.2 * k; }, 'out');
    await stage.tween(1.6, (k) => { LL.radius = 70 - 30 * k; LL.intensity = 1.2 - 0.4 * k; });
  });

  /** Villagers on the finale arcs carrying lanterns; `walk: true` walks them up from the switchback. */
  def('story.crowd', async (step, run, stage) => {
    if (!stage) return;
    const s = step as S;
    const ids = VILLAGERS_BY_AGE.filter((id) => FINALE_PLACES[id] !== undefined);
    const spot = (id: string) => stage.resolve({ spot: `finale.${FINALE_PLACES[id]}` });
    if (!s.walk) {
      ids.forEach((id, i) => {
        if (stage.actors.has(id)) return;
        const end = spot(id);
        const at = s.from === 'south' ? { x: (25 + (i % 7)) * TILE + 8, y: (34 + Math.floor(i / 7) * 2) * TILE + 14 } : end;
        const a = stage.addActor(id, { sheet: `char.${id}`, x: at.x, y: at.y, facing: 'up', anim: 'idle' });
        // every other lantern carries a light (light budget); the rest glow in their neighbours' pools
        if (i % 2 === 0 || FINALE_PLACES[id] <= 12) a.light = { radius: 26, color: [1, 0.62, 0.28], intensity: 0.75, dy: -12, flicker: 0.12 };
        stage.hideReal('npc', id);
      });
      return;
    }
    if (run.skipping) { for (const id of ids) { const a = stage.actors.get(id); if (a) { const e = spot(id); a.x = e.x; a.y = e.y; a.facing = 'up'; a.anim = 'idle'; } } return; }
    await Promise.all(ids.map(async (id, i) => {
      const a = stage.actors.get(id);
      if (!a) return;
      await run.wait(0.3 * i);
      const end = spot(id);
      const pts = [{ x: 28 * TILE + 8 + ((i % 3) - 1) * 10, y: 22 * TILE + 14 }, { x: (end.x + 28 * TILE) / 2, y: 19 * TILE + 14 }, end];
      for (const p of pts) {
        const fx = a.x, fy = a.y, dx = p.x - fx, dy = p.y - fy, d = Math.hypot(dx, dy);
        if (d < 0.5) continue;
        a.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        a.anim = 'walk'; a.cache = null;
        await stage.tween(d / 44, (k) => { a.x = fx + dx * k; a.y = fy + dy * k; }, 'linear');
      }
      a.anim = 'idle'; a.facing = 'up'; a.cache = null;
    }));
  });

  /** Lanterns lift one after another, oldest to youngest, Posy last (or `dim: true`: the dawn takes them). */
  def('story.wave', async (step, run, stage) => {
    if (!stage || run.skipping) return;
    const s = step as S;
    const list = VILLAGERS_BY_AGE.map((id) => stage.actors.get(id)).filter((a): a is NonNullable<typeof a> => !!a);
    if (s.dim) {
      await Promise.all(list.map((a) => { const L = a.light; if (!L) return; const i0 = L.intensity; return stage.tween(5, (k) => { L.intensity = i0 * (1 - 0.8 * k); }); }));
      return;
    }
    await Promise.all(list.map(async (a, i) => {
      await run.wait(i * 0.16);
      const had = a.light;
      const L = had ?? { radius: 0, color: [1, 0.62, 0.28] as RGB, intensity: 0, dy: -12, flicker: 0.12 };
      a.light = L;
      const r0 = L.radius, i0 = L.intensity;
      a.anim = 'cheer'; a.animT = 0; a.cache = null;
      await stage.tween(0.6, (k) => { L.radius = r0 + (34 - r0) * k; L.intensity = i0 + (1.1 - i0) * k; }, 'out');
      await stage.tween(1.4, (k) => { L.radius = 34 - (34 - Math.max(r0, 22)) * k; L.intensity = 1.1 - (1.1 - Math.max(i0, 0.5)) * k; });
      a.anim = 'idle'; a.cache = null;
      if (!had && i % 2) a.light = null;
    }));
  });

  /** Floor 60: woken Wardens' hollows glow empty; sleepers breathe as dim shapes; the owl's hollow is bare. */
  def('story.hollows', async (_step, run, stage) => {
    if (!stage) return;
    const r = rites(game);
    const waits: Promise<void>[] = [];
    for (const n of NINE) {
      const at = stage.resolve({ spot: `hollow.${n.key}` });
      if (n.key === 'hush') continue;
      const awake = r?.lit(n.rite) || game.flags.has(`rite.${n.rite}`);
      if (awake) {
        const L = { x: at.x, y: at.y - 4, radius: 0, color: [0.55, 0.95, 0.92] as RGB, intensity: 0, flicker: 0.05 };
        stage.lights.set(`h.${n.key}`, L);
        waits.push(stage.tween(1.6, (k) => { L.radius = 16 * k; L.intensity = 0.32 * k; }));
      } else {
        const a = stage.addActor(`h.${n.key}`, { sheet: `warden.${n.key}`, x: at.x, y: at.y + 4, alpha: 0, scale: 0.45, lit: false, shadow: 'none', bob: 0.8 });
        waits.push(stage.tween(1.6, (k) => { a.alpha = 0.22 * k; }));
      }
    }
    if (!run.skipping) await Promise.all(waits);
  });
}

export type { Stage };
