/**
 * Staging helpers for the Kettlewick shots (owner: shots-town). Not a shot module (leading underscore): imported by
 * d1..d6 and c8. Everything goes through the real systems: villagers walk today's plans via `npc.overrideSchedule`
 * (the same hook festivals and cutscenes use), with a few extra named spots added to the map for this take only.
 */
import type { Ctx } from '../shot';

/** No story scenes, dialogue boxes or toasts in a trailer shot: every triggered scene counts as seen; stop anything playing. */
export async function quiet(t: Ctx, secs = 1.2): Promise<void> {
  const g = t.game;
  const ids = String(t.cmd('cutscene list') ?? '').split('\n').map((l) => l.split(' ')[0]).filter(Boolean);
  try { g.state.perPlayer<{ seen: Record<string, number> }>('cutscenes', () => ({ seen: {} })).local.update((d) => { for (const id of ids) d.seen[id] ??= 0; }); } catch { /* optional system */ }
  for (let k = 0; k < secs * 10; k++) {
    const cs = g.systems.has('cutscenes') ? g.systems.get('cutscenes') : null;
    if (cs?.playing) cs.skip();
    clearDialogue(t);
    await t.wait(0.1);
  }
}

export function clearDialogue(t: Ctx): void {
  try { (t.game.ui as unknown as { dialogue?: { clear(): void } }).dialogue?.clear(); } catch { /* */ }
}

/**
 * Keep only the HUD elements whose id starts with one of `keep` (e.g. the fishing tension arc and catch card), and no
 * toasts. The page must be started with the HUD on (no `hud=0`). Returns the ids that were hidden.
 */
export function hudOnly(t: Ctx, keep: string[]): string[] {
  const ui = t.game.ui as unknown as { hudList?: { el: { id: string; visible?: () => boolean } }[]; toasts?: { draw(...a: unknown[]): void } };
  const hidden: string[] = [];
  for (const h of ui.hudList ?? []) {
    if (keep.some((k) => h.el.id.startsWith(k))) continue;
    h.el.visible = () => false;
    hidden.push(h.el.id);
  }
  if (ui.toasts) ui.toasts.draw = () => { /* no toasts in the picture */ };
  return hidden;
}

/** Hide the local player's body (no sprite, shadow, light or name tag on this client). */
export function hidePlayer(t: Ctx, hidden = true): void {
  const e = t.game.player.entity as unknown as { local: Record<string, unknown> };
  e.local.hidden = hidden;
}

type Facing = 'up' | 'down' | 'left' | 'right';
/** A stop: minutes from now (<= -150 = already there when the take starts), where, facing, activity. */
export type Beat = [number, string | [number, number], Facing?, string?];

/** Add a named spot to a map (this take only). */
export function spot(t: Ctx, map: string, name: string, tx: number, ty: number, facing?: Facing): string {
  const m = t.game.world.map(map);
  const list = m.spots as { name: string; tx: number; ty: number; facing?: Facing }[];
  if (!list.some((s) => s.name === name)) list.push({ name, tx, ty, ...(facing ? { facing } : {}) });
  return name;
}

/**
 * Re-plan villagers for today with the npc system's own override hook. `beats` per villager; the first beat should be
 * <= -150 (they are snapped there at once), later beats make them walk there when the clock reaches them.
 */
export function cast(t: Ctx, map: string, plan: Record<string, Beat[]>): void {
  const npc = t.game.systems.get('npc');
  const now = t.game.clock.minutes;
  for (const [id, beats] of Object.entries(plan)) {
    if (!t.game.content.npcs.has(id)) continue;
    const stops = beats.map(([dt, where, facing, doing], k) => {
      const sp = typeof where === 'string' ? where : spot(t, map, `tr.${id}.${k}`, where[0], where[1], facing);
      const [m2, s2] = sp.includes(':') ? sp.split(':') as [string, string] : [map, sp];
      return { time: Math.round(now + dt), map: m2, spot: s2, ...(facing ? { facing } : {}), ...(doing ? { doing } : {}) };
    });
    npc.overrideSchedule(id, stops);
  }
}

/** Make the game clock's next 10-minute tick land `seconds` of real time from now (walk cues fire on ticks). */
export function tickIn(t: Ctx, seconds: number): void {
  const c = t.game.clock as unknown as { subTick: number };
  c.subTick = Math.max(0, 7.5 - seconds);
}

/** Move the local player (teleport, same map). */
export function placePlayer(t: Ctx, tx: number, ty: number, facing: Facing = 'down'): void {
  const g = t.game;
  g.world.teleport(g.player.entity, g.world.current.id, tx * 16 + 8, ty * 16 + 12, facing);
}

/** Everyone not in `keep` goes home and stays out of the shot (offstage for today). */
export function clearOthers(t: Ctx, keep: string[]): void {
  const npc = t.game.systems.get('npc');
  for (const d of t.game.content.npcs.all()) {
    if (keep.includes(d.id)) continue;
    npc.overrideSchedule(d.id, [{ time: 360, map: 'offstage', spot: 'away' }]);
  }
}

/**
 * Mirror Tarn fishing staging shared by c8_fish and c8_catch: rod in hand at the reed shore (shallow `water_lake`),
 * only the fishing arc + catch card on the HUD, no first-fight tutorial line, not the angler's first fish ever (the
 * farm's one-time "First catch!" stays out of the picture; the perch is still New! on the card), and a calmer lake:
 * the atmosphere's own override with less glitter and clearer shallow/deep water colours.
 */
export const ANGLER = { tx: 36, ty: 50 };
export async function fishingStage(t: Ctx, rod: string): Promise<void> {
  const g = t.game;
  const { LocalAngler } = await import('@/systems/fishing/local');
  const { atmosphere } = await import('@/engine/atmosphere');
  try { g.state.perPlayer<{ c: Record<string, number> }>('almanac.rec', () => ({ c: {} })).local.update((d) => { d.c.fish = Math.max(1, d.c.fish ?? 0); }); } catch { /* */ }
  await quiet(t, 3.5);
  const p = g.player;
  const slot = p.inventory.slots.findIndex((s, i) => i < 12 && s?.id === rod);
  if (slot >= 0 && g.systems.has('players')) await g.systems.get('players').actions.hotbar({ slot });
  g.world.teleport(p.entity, 'mirror_tarn', ANGLER.tx * 16 + 8, ANGLER.ty * 16 + 12, 'up');
  clearOthers(t, []);   // the shore to ourselves (and the herons)
  hudOnly(t, ['fish']);
  LocalAngler.prototype.showHint = () => false;
  (atmosphere as unknown as { override(o: Record<string, unknown> | null): void }).override({
    // no cloud shadows and almost no glints: in a wide view they turn the lake into a starry nebula
    waterSparkle: 0.03, cloudShadow: 0, waterShallow: [0.36, 0.74, 0.76], waterDeep: [0.14, 0.42, 0.54],
  });
  await t.wait(0.4);
}
