/**
 * Balance simulator — the Hollow Stair. Per-floor expectations from the real biome/node/monster/chest data and the
 * real combat formulas (content/monsters/_combat.ts): time-to-kill, damage taken by an attentive player, health cost
 * of a floor, energy spent breaking rocks, loot value, ore, xp. Owner: balance.
 */
import type { ItemDef, MonsterDef } from '@/core/schema';
import { COMBAT, damageTaken, expectedDps } from '@/content/monsters/_combat';
import { STAIR_RULES } from '@/content/biomes/_loot';
import { price, type Data } from './data';

/** Gear an attentive player is expected to carry in each biome (depths.md §5.1 + the Lodge stock). */
export const EXPECTED_GEAR = [
  { biome: 'root_cellars', weapon: 'copper_shortblade', defense: 1, combat: 1, pick: 0 },
  { biome: 'drip_galleries', weapon: 'iron_hewing_blade', defense: 3, combat: 3, pick: 1 },
  { biome: 'lantern_vaults', weapon: 'vault_sword', defense: 5, combat: 4, pick: 1 },
  { biome: 'mistglass_seams', weapon: 'fogpiercer_staff', defense: 6, combat: 6, pick: 2 },
  { biome: 'ember_roots', weapon: 'seamcutter', defense: 8, combat: 8, pick: 2 },
  { biome: 'sleeping_deep', weapon: 'moonsteel_longblade', defense: 10, combat: 10, pick: 3 },
] as const;

export const maxHealth = (combat: number, gear = 0): number => COMBAT.baseHealth + COMBAT.healthPerCombatLevel * combat + gear;

/** Chance an attentive player fails to avoid an attack with this wind-up (dodge-step / step-back). */
export const hitChance = (telegraph: number): number => Math.max(0.12, Math.min(0.45, 0.45 - 0.6 * (telegraph - 0.35)));

export interface Fight { monster: string; ttk: number; hits: number; dmgPerHit: number; damage: number; oneShot: boolean }

/** Expected fight with one monster: real-fight time = 1.75 × pure TTK; attacks every telegraph+cooldown+0.5 s. */
export function fight(m: MonsterDef, weapon: ItemDef, playerDef: number, combatLvl: number, hp: number, attackStat = 0): Fight {
  const w = weapon.weapon!;
  const mult = 1 + attackStat * COMBAT.attackStatPct + combatLvl * COMBAT.combatLevelPct;
  const def = (m.defense ?? 0) * (w.type === 'mallet' ? 1 - COMBAT.malletArmorPierce : 1);
  const dps = expectedDps({ damage: [w.damage[0] * mult, w.damage[1] * mult], speed: w.speed, critChance: w.critChance, critMult: w.critMult }, def);
  const ttk = m.hp / Math.max(0.1, dps);
  const tele = Number(m.aiProps?.telegraph ?? 0.6); const cd = Number(m.aiProps?.cooldown ?? (m.boss ? 1.5 : 2));
  const real = ttk * 1.75;
  const attacks = 1 + real / (tele + cd + 0.5);
  const hits = attacks * hitChance(tele) * (m.boss ? 0.85 : 1);
  const per = damageTaken(m.damage, playerDef);
  const worst = damageTaken(Math.round(m.damage * (m.boss ? 1.2 : 1)), playerDef);
  return { monster: m.id, ttk, hits, dmgPerHit: per, damage: hits * per, oneShot: worst >= hp };
}

export interface FloorModel {
  floor: number; biome: string; monsters: number; healthCost: number; healthShare: number; maxHit: number; maxHitShare: number;
  rocksBroken: number; nodesBroken: number; energy: number; minutes: number; loot: number;
  ore: Record<string, number>; xpDelving: number; xpCombat: number; avgTtk: number; drops: Record<string, number>;
}

function biomeOf(D: Data, floor: number) { return D.biomes.find((b) => floor >= b.floors[0] && floor <= b.floors[1])!; }
const spawnsOn = (s: { biome?: string[]; floors?: [number, number] }, floor: number, biome: string) =>
  (!s.biome || s.biome.includes(biome)) && (!s.floors || (floor >= s.floors[0] && floor <= s.floors[1]));

function dropEV(D: Data, drops: { item: string; qty?: number | [number, number]; chance?: number; when?: unknown }[], acc: Record<string, number>): number {
  let v = 0;
  for (const d of drops) {
    const q = Array.isArray(d.qty) ? (d.qty[0] + d.qty[1]) / 2 : d.qty ?? 1;
    const n = q * (d.chance ?? 1);
    acc[d.item] = (acc[d.item] ?? 0) + n;
    const it = D.items.get(d.item);
    if (it && !['weapon', 'gear', 'artifact'].includes(it.category)) v += n * it.price;
  }
  return v;
}

/** Expected rocks broken before the stairs show (STAIR_RULES), out of `rocks` on the floor. */
export function rocksToStairs(base: number, rocks: number): number {
  let alive = 1; let e = 0;
  for (let k = 1; k <= rocks; k++) {
    const p = rocks - k < rocks * STAIR_RULES.guaranteeBelowShare ? 1 : Math.min(1, base + STAIR_RULES.perRockBroken * (k - 1));
    e += alive; alive *= 1 - p; if (alive < 1e-4) break;
  }
  return e;
}

/** One floor for the expected loadout of its biome (or an explicit loadout). */
export function floorModel(D: Data, floor: number, load?: { weapon: string; defense: number; combat: number; pick: number; gearHp?: number }): FloorModel {
  const b = biomeOf(D, floor);
  const L = load ?? EXPECTED_GEAR.find((g) => g.biome === b.id)!;
  const weapon = D.items.get(L.weapon)!;
  const hp = maxHealth(L.combat, load?.gearHp ?? 0);
  const gen = b.gen ?? {};
  const boss = floor % 10 === 0;
  const waypoint = floor % 5 === 0 && !boss;
  const drops: Record<string, number> = {};
  // monsters
  const into = floor - b.floors[0];
  const count = boss ? 1 : waypoint ? 0 : Number(gen.monsters ?? 4) + Math.floor(into / 2);
  const pool = D.monsters.filter((m) => (boss ? m.boss : !m.boss) && (m.spawn ?? []).some((s) => spawnsOn(s, floor, b.id)));
  const wsum = pool.reduce((a, m) => a + Math.max(...(m.spawn ?? []).filter((s) => spawnsOn(s, floor, b.id)).map((s) => s.weight)), 0);
  let health = 0; let maxHit = 0; let xpC = 0; let loot = 0; let ttkSum = 0; let fightS = 0;
  for (const m of pool) {
    const w = Math.max(...(m.spawn ?? []).filter((s) => spawnsOn(s, floor, b.id)).map((s) => s.weight)) / wsum;
    const n = count * w * (floor % 10 === 9 ? 0.4 : 1); // breather floors: the stairs are in view, most fights are skipped
    const f = fight(m, weapon, L.defense, L.combat, hp);
    health += n * f.damage; xpC += n * m.xp; ttkSum += count * w * f.ttk; fightS += n * f.ttk * 1.75;
    maxHit = Math.max(maxHit, damageTaken(Math.round(m.damage * (m.boss ? 1.2 : 1)), L.defense));
    const acc: Record<string, number> = {};
    loot += n * dropEV(D, m.drops, acc); for (const [k, v] of Object.entries(acc)) drops[k] = (drops[k] ?? 0) + n * v;
  }
  // nodes: ~30 per floor by spawn weight; plain rocks until the stairs, plus every vein/gem/seam in sight
  const nodes = D.nodes.filter((n) => n.id.startsWith('depths.') && (n.spawn ?? []).some((s) => spawnsOn(s, floor, b.id)));
  const nw = (n: typeof nodes[number]) => Math.max(...(n.spawn ?? []).filter((s) => spawnsOn(s, floor, b.id)).map((s) => s.weight));
  const total = nodes.reduce((a, n) => a + nw(n), 0);
  const N = 24; // nodes in the part of the floor a player explores on the way to the stairs
  const plain = nodes.filter((n) => /rock_|storage_jar|supply_crate/.test(n.id));
  const plainShare = plain.reduce((a, n) => a + nw(n), 0) / Math.max(1, total);
  const rocksOnFloor = N * plainShare;
  const rocksBroken = boss || floor % 10 === 5 || floor % 10 === 9 ? 3 : rocksToStairs(Number(gen.stairRockChance ?? 0.02), rocksOnFloor);
  const power = [2, 3, 5, 7, 10][L.pick]! * 0.75;
  let energy = 0; let xpD = 0; let broken = 0;
  for (const n of nodes) {
    const isPlain = plain.includes(n);
    const k = isPlain ? rocksBroken * (nw(n) / Math.max(1, plain.reduce((a, x) => a + nw(x), 0))) : (n.tier ?? 0) <= L.pick ? N * (nw(n) / total) * 0.5 : 0; // half the veins/gems/seams passed
    broken += k;
    energy += k * Math.ceil(n.hp / power) * 2;
    xpD += k * (n.xp?.amount ?? 0);
    const acc: Record<string, number> = {};
    loot += k * dropEV(D, n.drops, acc); for (const [key, v] of Object.entries(acc)) drops[key] = (drops[key] ?? 0) + k * v;
  }
  // chest
  const ct = D.chests[b.id];
  if (ct) {
    const tot = ct.entries.reduce((a, e) => a + e.weight, 0);
    const cc = boss ? 1 : Number(gen.chestChance ?? 0.15);
    for (const e of ct.entries) {
      const q = Array.isArray(e.qty) ? (e.qty[0] + e.qty[1]) / 2 : e.qty ?? 1;
      const n = cc * ct.rolls * (e.weight / tot) * q;
      drops[e.item] = (drops[e.item] ?? 0) + n;
      const it = D.items.get(e.item); if (it && !['weapon', 'gear', 'artifact'].includes(it.category)) loot += n * it.price;
    }
  }
  const ore: Record<string, number> = {};
  for (const k of Object.keys(drops)) if (/_ore$|^coal$/.test(k)) ore[k] = drops[k]!;
  return {
    floor, biome: b.id, monsters: count, healthCost: health, healthShare: health / hp, maxHit, maxHitShare: maxHit / hp,
    rocksBroken, nodesBroken: broken, energy, minutes: 25 + broken * 1.2 + fightS / 0.75 / 60 * 10 + count * 1.5,
    loot, ore, xpDelving: xpD, xpCombat: xpC, avgTtk: count ? ttkSum / count : 0, drops,
  };
}

export { price };
