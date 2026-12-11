/**
 * Perk / level / buff effects the skills system applies ITSELF from standard gameplay events (authority), because the
 * event carries everything needed. Owners of farming/resources must NOT implement these again:
 *   Terrace Keeper (farming.10b) 10% second harvest · Gatherer (foraging.5a) 20% double forage ·
 *   Woodsman (foraging.5b) +25% wood/hardwood · Foraging 3 extra tree seed (15%) · Foraging 7 +1 hardwood ·
 *   Delving 3 ore +1 (10%) · Prospector (delving.5a) ore +1 (25%) · Delving 6 coal +1 (20%) ·
 *   buff `regen` (+1 energy per point every 10 game minutes) · buff `glow` (personal light, drawn locally).
 * Chances are multiplied by the player's `chance` modifier (luck).
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Drop } from '@/core/schema';
import type { PlayerId } from '@/core/types';

export interface PerkHost {
  hasPerk(p: IPlayer | PlayerId, perk: string): boolean;
  effectiveLevel(p: IPlayer | PlayerId, skill: string): number;
  modifier(p: IPlayer | PlayerId, key: string): number;
}

const avgQty = (d: Drop): number => {
  const q = d.qty ?? 1;
  const n = Array.isArray(q) ? (q[0] + q[1]) / 2 : q;
  return n * (d.chance ?? 1);
};

export function registerPerkEvents(game: Game, host: PerkHost): void {
  const player = (id: PlayerId): IPlayer | undefined => game.players?.get(id);
  const roll = (p: IPlayer, chance: number): boolean => {
    const c = Math.min(1, chance * (host.modifier(p, 'chance') || 1));
    return game.rng.next() < c;
  };
  const bonus = (p: IPlayer, item: string, qty: number, label: string, quality?: number): void => {
    if (qty <= 0 || !game.content.items.find(item)) return;
    p.give(item, qty, { ...(quality ? { quality: quality as 1 | 2 | 3 } : {}), source: `perk:${label}` });
    try {
      const e = p.entity;
      if (e) game.fx?.text(`+${qty} ${label}`, e.x, e.y - 30, { mapId: e.mapId, font: 'small', color: [0.98, 0.86, 0.45, 1] });
    } catch { /* fx optional */ }
  };

  game.events.onAuthority('crop:harvested', (e) => {
    const p = player(e.player);
    if (!p || e.qty <= 0) return;
    if (host.hasPerk(p, 'farming.10b') && roll(p, 0.1)) bonus(p, e.item, e.qty, 'Terrace Keeper', e.quality);
  }, -10);

  game.events.onAuthority('forage:picked', (e) => {
    const p = player(e.player);
    if (!p) return;
    if (host.hasPerk(p, 'foraging.5a') && roll(p, 0.2)) bonus(p, e.item, 1, 'Gatherer');
  }, -10);

  game.events.onAuthority('tree:felled', (e) => {
    const p = player(e.player);
    if (!p) return;
    const td = game.content.trees.find(e.tree);
    if (!td) return;
    const lvl = host.effectiveLevel(p, 'foraging');
    if (host.hasPerk(p, 'foraging.5b')) {
      for (const d of td.drops ?? []) {
        if (d.item !== 'wood' && d.item !== 'hardwood') continue;
        const extra = avgQty(d) * 0.25;
        const n = Math.floor(extra) + (game.rng.next() < extra - Math.floor(extra) ? 1 : 0);
        bonus(p, d.item, n, 'Woodsman');
      }
    }
    if (lvl >= 7 && td.kind !== 'bamboo' && (td.drops ?? []).some((d) => d.item === 'hardwood' || d.item === 'wood')) bonus(p, 'hardwood', 1, 'Foraging');
    if (lvl >= 3 && roll(p, 0.15)) {
      const seed = td.sapling ?? td.shake?.[0]?.item;
      if (seed) bonus(p, seed, 1, 'Foraging');
    }
  }, -10);

  game.events.onAuthority('node:broken', (e) => {
    const p = player(e.player);
    if (!p) return;
    const nd = game.content.nodes.find(e.node);
    if (!nd) return;
    const lvl = host.effectiveLevel(p, 'delving');
    const ore = nd.drops.find((d) => { const def = game.content.items.find(d.item); return def?.category === 'ore' || !!def?.tags?.includes('ore'); });
    if (ore) {
      if (lvl >= 3 && roll(p, 0.1)) bonus(p, ore.item, 1, 'Delving');
      if (host.hasPerk(p, 'delving.5a') && roll(p, 0.25)) bonus(p, ore.item, 1, 'Prospector');
    }
    if (lvl >= 6 && nd.drops.some((d) => d.item === 'coal') && roll(p, 0.2)) bonus(p, 'coal', 1, 'Delving');
  }, -10);

  // Steeper (teacraft.5b, `buff.duration.brew`): a brewed cup's fresh buffs last ×1.5. The players provider adds food
  // buffs as `food:<item>`; we stretch a FRESH one (left === minutes === the item's own minutes) once, on the authority.
  try {
    const ps = game.state.perPlayer<{ buffs?: { stat: string; amount: number; minutes: number; left: number; source: string }[] }>('player', () => ({ buffs: [] }));
    ps.onChange((who) => {
      if (!game.net.isAuthority) return;
      const p = player(who);
      const buffs = ps.of(who).value.buffs ?? [];
      if (!p) return;
      for (const b of buffs) {
        if (!b.source.startsWith('food:') || b.left !== b.minutes) continue;
        const def = game.content.items.find(b.source.slice(5));
        if (!def?.tags?.includes('brew')) continue;
        const spec = def.edible?.buffs?.find((x) => x.stat === b.stat);
        if (!spec || spec.minutes !== b.minutes) continue;
        const m = host.modifier(p, 'buff.duration.brew');
        if (!(m > 0) || m === 1) continue;
        p.addBuff({ stat: b.stat, amount: b.amount, minutes: Math.round(b.minutes * m) }, b.source);
      }
    });
  } catch { /* no player store (tests) */ }

  // buff `regen`: +1 energy per point every 10 game minutes (the Depths health part belongs to combat)
  game.events.onAuthority('time:tick', () => {
    for (const p of game.players?.all() ?? []) {
      let r = 0;
      try { r = p.stat('regen'); } catch { r = 0; }
      if (r > 0 && !p.asleep && p.energy < p.maxEnergy) p.restore(r);
    }
  });
}

/** (every client) Personal light for players with the `glow` buff/gear stat on the viewed map. */
export function drawGlow(game: Game, host: PerkHost): void {
  const r = game.renderer;
  const map = game.world?.current?.id;
  if (!r || !map || !game.players) return;
  for (const p of game.players.all()) {
    let rad = 0;
    try { rad = host.modifier(p, 'glow'); } catch { rad = 0; }
    if (rad <= 0) continue;
    const e = p.entity;
    if (!e || e.mapId !== map) continue;
    r.light({ x: e.x, y: e.y - 10, radius: 24 + rad, color: [1, 0.86, 0.6], intensity: 0.9, flicker: 0.15 });
  }
}
