/**
 * Defeat in the Depths (depths.md §8.3, `DEFEAT_RULES`). At 0 health - or 0 energy - while on a Depths floor the
 * player does not "pass out" the farm way: the screen dims to a lantern glow, they wake at the Delvers' Lodge with
 * Garrick at the bedside, health and energy at 50 %, and up to five random stacks of what they picked up THIS descent
 * are lost (never weapons, gear, charms, tools, relics or boss drops; never chimes). In co-op a partner on the same
 * floor has a moment to revive them (hold Interact 3 s within 24 px; back at 25 % health).
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema';
import type { ItemStack, PlayerId } from '@/core/types';
import { DEFEAT_RULES } from '@/content/biomes/_loot';
import { floorOf, isDepthsMap } from '@/content/maps/_lib/depths';
import { local, type DepthsStores } from './state';
import { lodgeBed } from './travel';
import { log, movePlayer, skillMod, stackLabel } from './util';

export interface LossPick { slot: number; id: string; qty: number }

/** Items that are never lost (category / tags). */
export function protectedItem(def: ItemDef | undefined): boolean {
  if (!def) return true;
  if (DEFEAT_RULES.neverLose.includes(def.category)) return true;
  if (def.tool || def.weapon || def.gear) return true;
  const tags = def.tags ?? [];
  return tags.includes('relic') || tags.includes('boss_drop') || tags.includes('trophy') || tags.includes('key');
}

/**
 * Pure loss maths: among backpack slots holding something found this descent (and not protected), pick up to
 * `maxStacks` at random; each loses `fraction` (rounded up) of the part found this descent - never more than that.
 */
export function computeLoss(
  slots: readonly (ItemStack | null)[], found: Readonly<Record<string, number>>, isProtected: (id: string) => boolean,
  rand: () => number, maxStacks: number = DEFEAT_RULES.lostStacks, fraction: number = DEFEAT_RULES.lostFraction,
): LossPick[] {
  const left: Record<string, number> = { ...found };
  const cand: number[] = [];
  slots.forEach((s, i) => { if (s && s.qty > 0 && (left[s.id] ?? 0) > 0 && !isProtected(s.id)) cand.push(i); });
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cand[i], cand[j]] = [cand[j]!, cand[i]!]; }
  const out: LossPick[] = [];
  for (const i of cand) {
    if (out.length >= maxStacks) break;
    const s = slots[i]!;
    const avail = Math.min(s.qty, left[s.id] ?? 0);
    if (avail <= 0) continue;
    const qty = Math.min(avail, Math.ceil(avail * fraction));
    left[s.id] = (left[s.id] ?? 0) - qty;
    out.push({ slot: i, id: s.id, qty });
  }
  return out;
}

const TALES = [
  "Easy now. You came up the Stair on my back. Well. On a barrow. Well, the barrow did most of it.",
  "You were mumbling about jars. They all mumble about jars the first time. Drink this.",
  "Did I ever tell you about the bear I wrestled on floor nine? Neither did the bear. Rest.",
  "The mountain spat you out, that's all. She does that to people she likes. Sit up slow.",
  "Lost a bit of what you dug, I'd wager. The Stair keeps a toll. Always has. You kept your head, that's the main thing.",
];

export interface DefeatHooks {
  /** Show the lantern-glow fade on that player's client (and later the wake-up line). */
  fade(pid: PlayerId, phase: 'down' | 'wake', text: string): void;
}

/** (authority) A player's health or energy ran out on a Depths floor. */
export function beginDefeat(game: Game, st: DepthsStores, p: IPlayer, reason: string, hooks: DefeatHooks): void {
  const L = local(game);
  if (L.defeats.has(p.id) || L.downed.has(p.id)) return;
  const partners = game.players.onMap(p.mapId).filter((q) => q.id !== p.id && !L.defeats.has(q.id) && !L.downed.has(q.id) && q.health > 0);
  if (partners.length && reason.startsWith('hurt')) {
    L.downed.set(p.id, L.t + 25);
    st.shared.update((d) => { if (!d.downed.includes(p.id)) d.downed.push(p.id); });
    hooks.fade(p.id, 'down', 'You fall... a partner can still reach you.');
    p.notify('You are down! Hold on: a partner can revive you.', { kind: 'bad' });
    for (const q of partners) q.notify(`${p.name} is down! Hold Interact beside them to help them up.`, { kind: 'bad' });
    return;
  }
  L.defeats.set(p.id, { at: L.t + 1.6, reason });
  hooks.fade(p.id, 'down', reason.startsWith('hurt') ? 'Everything goes dark...' : 'Your legs give out...');
}

function clearDowned(st: DepthsStores, pid: PlayerId): void {
  if (st.shared.value.downed.includes(pid)) st.shared.update((d) => { d.downed = d.downed.filter((x) => x !== pid); });
}

/** (authority) Revive a downed partner (hold Interact 3 s within 24 px). */
export function revive(game: Game, st: DepthsStores, by: IPlayer, target: IPlayer, hooks: DefeatHooks): boolean {
  const L = local(game);
  if (!L.downed.has(target.id) || by.mapId !== target.mapId) return false;
  if (Math.hypot(by.entity.x - target.entity.x, by.entity.y - target.entity.y) > 28) return false;
  L.downed.delete(target.id);
  clearDowned(st, target.id);
  target.restore(0, Math.ceil(target.maxHealth * DEFEAT_RULES.reviveHealth) - target.health);
  hooks.fade(target.id, 'wake', '');
  target.notify(`${by.name} pulls you back to your feet.`, { kind: 'good' });
  by.notify(`You help ${target.name} up.`, { kind: 'good' });
  return true;
}

/** (authority) Wake a defeated player at the Lodge: losses, 50 % health/energy, time passes (solo). */
export function finishDefeat(game: Game, st: DepthsStores, p: IPlayer, hooks: DefeatHooks): ItemStack[] {
  const floor = floorOf(p.mapId);
  const run = st.run.of(p.id);
  const find = (id: string) => game.content.items.find(id);
  const rng = game.rng.stream(`depths.defeat:${p.id}:${st.shared.value.descent.id}:${floor}`);
  // Delving 9: one fewer stack lost (`defeat.stacks_lost` = −1).
  const maxStacks = Math.max(0, DEFEAT_RULES.lostStacks + Math.round(skillMod(game, p, 'defeat.stacks_lost', 0)));
  const picks = computeLoss(p.inventory.slots, run.value.found, (id) => protectedItem(find(id)), () => rng.next(), maxStacks);
  const lost: ItemStack[] = [];
  for (const k of picks) {
    const s = p.inventory.get(k.slot);
    if (!s || s.id !== k.id) continue;
    const q = Math.min(k.qty, s.qty);
    p.inventory.set(k.slot, s.qty - q > 0 ? { ...s, qty: s.qty - q } : null);
    lost.push({ id: k.id, qty: q });
  }
  run.update((d) => { d.found = {}; });
  const e = Math.ceil(p.maxEnergy * DEFEAT_RULES.energyFraction) - p.energy;
  const h = Math.ceil(p.maxHealth * DEFEAT_RULES.healthFraction) - p.health;
  p.restore(e, h);
  if (game.players.all().length <= 1) { try { game.clock.advance(DEFEAT_RULES.timeSkipMinutes); } catch (err) { log(game, 'advance', err); } }
  movePlayer(game, p, lodgeBed(game), 'fade');
  const tale = TALES[Math.floor(rng.next() * TALES.length)]!;
  hooks.fade(p.id, 'wake', tale);
  p.notify(lost.length ? `The Stair kept its toll: ${lost.map((s) => stackLabel(game, s)).join(', ')}.` : 'You lost nothing you found down there. Lucky.', { kind: lost.length ? 'bad' : 'info' });
  game.events.emit('depths:defeat', { player: p.id, floor, lost });
  return lost;
}

/** (authority, fixed step) Finish pending defeats; give up on downed players nobody reached. */
export function tickDefeats(game: Game, st: DepthsStores, hooks: DefeatHooks): void {
  const L = local(game);
  for (const [pid, d] of L.defeats) {
    if (L.t < d.at) continue;
    L.defeats.delete(pid);
    const p = game.players.get(pid);
    if (p) { try { finishDefeat(game, st, p, hooks); } catch (e) { log(game, 'defeat', e); } }
  }
  for (const [pid, until] of L.downed) {
    const p = game.players.get(pid);
    if (!p || !isDepthsMap(p.mapId)) { L.downed.delete(pid); clearDowned(st, pid); continue; }
    const partnersUp = game.players.onMap(p.mapId).some((q) => q.id !== pid && !L.downed.has(q.id) && !L.defeats.has(q.id));
    if (L.t >= until || !partnersUp) {
      L.downed.delete(pid);
      clearDowned(st, pid);
      L.defeats.set(pid, { at: L.t + 0.2, reason: 'hurt' });
    }
  }
}

/**
 * Route the players service's "pass out" through the Depths rules while on a Depths floor: the service's
 * `onCollapse(fn)` hook when it has one (players v3), else its `collapse(p, reason)` is wrapped once per game.
 */
export function installCollapseHook(game: Game, onDepthsCollapse: (p: IPlayer, reason: string) => void): void {
  const svc = game.players as unknown as {
    collapse?: (p: IPlayer, reason: string) => void; __depthsCollapse?: boolean;
    onCollapse?(fn: (p: IPlayer, reason: string) => boolean): () => void;
  };
  if (!svc || svc.__depthsCollapse) return;
  if (typeof svc.onCollapse === 'function') {
    svc.__depthsCollapse = true;
    svc.onCollapse((p, reason) => {
      if (reason === 'late' || !isDepthsMap(p.mapId) || !game.net.isAuthority) return false;
      onDepthsCollapse(p, reason);
      return true;
    });
    return;
  }
  if (typeof svc.collapse !== 'function') return;
  const orig = svc.collapse.bind(svc);
  svc.__depthsCollapse = true;
  svc.collapse = (p: IPlayer, reason: string) => {
    if (reason !== 'late' && isDepthsMap(p.mapId) && game.net.isAuthority) { onDepthsCollapse(p, reason); return; }
    orig(p, reason);
  };
}
