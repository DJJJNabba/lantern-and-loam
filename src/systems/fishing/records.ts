/**
 * Almanac feed: per-player catch records (store `fishing.records`) and the tooltip lines added through
 * `menu.addItemInfo` — for a fish: your count + record size, and once discovered where/when it bites; for a rod:
 * its bait and tackle; for bait/tackle: how to attach it.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import type { FishDef } from '@/core/schema/life';
import type { ItemStack } from '@/core/types';
import { isBait, isRod, isTackle, readGear, rodSlots } from './gear';
import { formatCm } from './quality';
import type { Records, Stores } from './state';

const SEASON_NAME: Record<string, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };
const WATER_NAME: Record<string, string> = { river: 'rivers', lake: 'the lake', pond: 'ponds', spring: 'hot springs', paddy: 'paddies', cave: 'cave pools', tarn_deep: 'deep water' };

const hhmm = (m: number) => { const h = Math.floor(m / 60) % 24; const mm = m % 60; return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };

/** "Rivers (Kettlewick) · Mistbloom, Lanternfall · 06:00–09:00 · in mist" */
export function whereWhen(f: FishDef): string {
  const water = f.waters.map((w) => WATER_NAME[w] ?? w).join(', ');
  const where = f.maps?.length ? `${water} (${f.maps.join(', ')})` : water;
  const seasons = f.seasons === 'all' ? 'all year' : f.seasons.map((s) => SEASON_NAME[s] ?? s).join(', ');
  const parts = [where.charAt(0).toUpperCase() + where.slice(1), seasons];
  if (f.time?.length) parts.push(f.time.map(([a, b]) => `${hhmm(a)}–${hhmm(b)}`).join(', '));
  if (f.weather?.length) parts.push(`in ${f.weather.join('/')}`);
  return parts.join(' · ');
}

export function recordsOf(stores: Stores, p: IPlayer | string): Readonly<Records> | null {
  try { return stores.records.of(p).value; } catch { return null; }
}

export function itemInfo(game: Game, stores: Stores) {
  return (stack: ItemStack, def: ItemDef, player: IPlayer): string | null => {
    const fish = game.content.fish.find(def.id);
    if (fish) {
      const rec = recordsOf(stores, player);
      const n = rec?.caught[def.id] ?? 0;
      if (!n) return '{c:paper.2}Not yet caught.{/c}';
      const best = rec?.best[def.id];
      return `Caught ${n} · best ${best ? formatCm(best) : '?'}\n{c:water.3}${whereWhen(fish)}{/c}`;
    }
    if (isRod(def)) {
      const g = readGear(stack);
      const out: string[] = [];
      out.push(g.bait ? `Bait: ${game.content.items.find(g.bait.id)?.name ?? g.bait.id} x${g.bait.qty}` : 'Bait: none');
      const slots = rodSlots(def);
      if (slots > 0) {
        const tk = g.tackle.map((t) => `${game.content.items.find(t.id)?.name ?? t.id} (${Math.ceil(t.uses)})`);
        out.push(`Tackle (${g.tackle.length}/${slots}): ${tk.length ? tk.join(', ') : 'none'}`);
      }
      out.push('{c:paper.2}Interact with the rod held to change gear.{/c}');
      return out.join('\n');
    }
    if (isBait(def)) return '{c:paper.2}Use it to put it on your rod, or on a fish trap.{/c}';
    if (isTackle(def)) return '{c:paper.2}Use it to tie it onto your rod (copper rod or better).{/c}';
    return null;
  };
}
