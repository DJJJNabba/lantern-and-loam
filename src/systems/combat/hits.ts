/**
 * (authority) Player → monster: the `combat.swing` action (rate gate, lenient reach, family hit shapes, line of
 * sight, damage, knockback, counter_step crits) and the boss victory beat (flag, chest or rewards, echo visits).
 */
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import type { IPlayer } from '@/core/player';
import { ActionError } from '@/core/net';
import { TILE } from '@/core/types';
import type { Entity } from '@/core/world';
import { hitFromBack, hitFromFront } from './ai-basic';
import { bossHitMult } from './boss';
import { FEEL, knockbackPx, resolveWeapon, rollHit, swingPeriod } from './formulas';
import { DEG, FACING_ANGLE, angDiff, bodyOf, circleHits, lineOfSight, radiusOf, sectorHits } from './geom';
import { type Mon, monOf, num, setState } from './monster';
import { damageMonster, rollDrops, untargetable } from './mobs';
import { combatLevelOf, monstersOn, scratchOf, sfx, skillMod, type Runtime } from './runtime';
import type { SwingArgs, SwingHit, SwingResult } from './types';
import { hitSfx } from '@/systems/soundscape/families';

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Hit shapes of a swing, from the swinger's body point along `ang`. */
export function swingHits(family: string, reach: number, charge: number, ox: number, oy: number, ang: number, cx: number, cy: number, r: number): boolean {
  const f = FEEL[family as keyof typeof FEEL] ?? FEEL.fist;
  const half = (f.arc / 2) * DEG;
  if (family === 'staff') {
    if (sectorHits(ox, oy, ang, half, reach, cx, cy, r)) return true;
    return circleHits(ox + Math.cos(ang) * reach, oy + Math.sin(ang) * reach, f.splash, cx, cy, r);
  }
  if (family === 'mallet') {
    const rad = f.splash + 10 * charge;
    const d = reach * 0.55;
    if (circleHits(ox + Math.cos(ang) * d, oy + Math.sin(ang) * d, rad, cx, cy, r)) return true;
    return sectorHits(ox, oy, ang, half, reach * 0.7, cx, cy, r);
  }
  return sectorHits(ox, oy, ang, half, reach, cx, cy, r);
}

export function swing(rt: Runtime, p: IPlayer, a: SwingArgs): SwingResult {
  const game = rt.game;
  const e = p.entity;
  if (!e || e.id < 0) throw new ActionError('No body to swing with.', 'no_world');
  const def = p.held ? game.content.items.find(p.held.id) : undefined;
  const w = resolveWeapon(def?.weapon || def?.tool ? def : undefined);
  const result: SwingResult = { hits: [], family: w.family };
  if (p.health <= 0 || p.asleep) return result;
  const combo = w.family === 'blade' && fin(a.combo) ? Math.max(0, Math.min(2, Math.round(a.combo))) : 0;
  const charge = w.family === 'mallet' && fin(a.charge) ? Math.max(0, Math.min(1, a.charge)) : 0;
  const S = scratchOf(p);
  // speed gate: the previous swing's period (lenient for network jitter)
  if (rt.time < S.lastSwing) return result;
  S.lastSwing = rt.time + swingPeriod(w, combo, charge) * 0.55;

  let ox = e.x, oy = e.y;
  if (fin(a.x) && fin(a.y) && Math.hypot(a.x - e.x, a.y - e.y) <= 28) { ox = a.x; oy = a.y; }
  const by = oy - 6;
  const face = FACING_ANGLE[e.facing] ?? 0;
  let ang = fin(a.ang) ? a.ang : face;
  const dev = angDiff(ang, face);
  if (Math.abs(dev) > 100 * DEG) ang = face + Math.sign(dev) * 100 * DEG;

  const level = combatLevelOf(game, p);
  const forceCrit = S.counter;
  const f = FEEL[w.family];
  const cands: { m: Entity; d: number }[] = [];
  const map = game.world.map(e.mapId);
  for (const m of monstersOn(game, e.mapId)) {
    if (untargetable(rt, m)) continue;
    const b = bodyOf(m);
    const r = radiusOf(m);
    if (Math.hypot(b.x - ox, b.y - by) > w.reach + 40) continue;
    if (!swingHits(w.family, w.reach, charge, ox, by, ang, b.x, b.y, r)) continue;
    if (!lineOfSight(map, ox, by, b.x, b.y)) continue;
    cands.push({ m, d: Math.hypot(b.x - ox, b.y - by) });
  }
  cands.sort((x, y) => x.d - y.d);
  for (const { m: target } of cands.slice(0, f.maxTargets)) {
    const mon = monOf(rt, target);
    if (!mon) continue;
    const props = mon.p;
    const fromFront = num(props, 'armorFront', 0) > 0 && hitFromFront(mon, ox, oy);
    const fromBack = (num(props, 'backVulnerable', 0) > 0 || !!mon.def.boss) && hitFromBack(mon, ox, oy);
    const mult = mon.def.boss ? bossHitMult(mon, fromBack) : 1;
    const hit = rollHit(w, { defense: mon.def.defense ?? 0, armorFront: num(props, 'armorFront', 0), backVulnerable: num(props, 'backVulnerable', 0) },
      { attack: p.stat('attack'), combatLevel: level, luck: p.stat('luck'), critStat: p.stat('crit'), forceCrit, charge, fromFront, fromBack, mult },
      () => game.rng.next());
    const kb = knockbackPx(w, 0, { charge, finisher: combo === 2 });
    // Skills hook table: Brawler/Duelist (`damage.<family>`), Combat 7 (`crit.damage`).
    const perkMult = skillMod(game, p, `damage.${w.family}`, 1) * (hit.crit ? skillMod(game, p, 'crit.damage', 1) : 1);
    const dmg = perkMult !== 1 ? Math.max(1, Math.round(hit.dmg * perkMult)) : hit.dmg;
    const res = damageMonster(rt, target, { dmg, crit: hit.crit, by: p, fromX: ox, fromY: by, kb });
    if (!res) continue;
    const hitInfo: SwingHit = { id: target.id, monster: mon.def.id, dmg: res.dmg, crit: hit.crit, kill: res.kill };
    result.hits.push(hitInfo);
    const pitch = Math.max(0.65, Math.min(1.35, 1.3 - res.dmg / 70)) * (hit.crit ? 0.9 : 1);
    sfx(game, hitSfx(mon.def), { x: target.x, y: target.y, mapId: target.mapId, pitch, vary: 0.05 });
    if (hit.crit) sfx(game, 'hit.crit', { x: target.x, y: target.y, mapId: target.mapId, vary: 0.04 });
    if (fromFront) sfx(game, 'tool.pick', { x: target.x, y: target.y, mapId: target.mapId, pitch: 1.4, volume: 0.5 });
  }
  if (result.hits.length && forceCrit) S.counter = false;
  rt.sendFx({ k: 'swing', pid: p.id, fam: w.family, ang: Math.round(ang * 100) / 100, combo, charge: Math.round(charge * 100) / 100, item: w.item }, { map: e.mapId, except: p.id });
  if (result.hits.length) {
    rt.sendFx({ k: 'hitfx', pid: p.id, n: result.hits.length, crit: result.hits.some((h) => h.crit), kill: result.hits.some((h) => h.kill), fam: w.family }, { player: p.id });
  }
  return result;
}

export function installSwing(rt: Runtime): (a: SwingArgs) => Promise<SwingResult> {
  rt.thorns = (e, dmg, by) => { damageMonster(rt, e, { dmg, by, stun: false }); };
  return rt.game.net.action<SwingArgs, SwingResult>('combat.swing', (ctx, a) => swing(rt, ctx.player, a ?? {}));
}

// ---------------------------------------------------------------------- victory

const UNIQUE_CATEGORIES = new Set(['weapon', 'gear', 'charm']);

export function installVictory(rt: Runtime): void {
  rt.victory = (m: Mon, killer, credited) => {
    const game = rt.game;
    const e = m.e;
    const sc = BOSS_SCRIPTS[String(m.p.script ?? m.def.id)];
    const echo = !!e.data.echo;
    // the boss's adds bow out with it
    for (const id of m.ai.boss?.adds ?? []) {
      const add = game.world.entity(id);
      const am = add ? monOf(rt, add) : null;
      if (am && am.ai.st !== 'die') setState(am, 'die');
    }
    if (!echo && sc?.flag && !game.flags.has(sc.flag)) game.flags.set(sc.flag);
    let chest = false;
    if (!echo) chest = placeChest(rt, m);
    if (!chest) {
      if (echo) {
        const def = { drops: (m.def.drops ?? []).filter((d) => {
          const it = game.content.items.find(d.item);
          return it && !UNIQUE_CATEGORIES.has(it.category) && !(it.tags ?? []).some((t) => t === 'trophy' || t === 'boss_drop');
        }).map((d) => ({ ...d, qty: Math.max(1, Math.ceil((typeof d.qty === 'number' ? d.qty : 1) / 2)) })) };
        rollDrops(rt, def, e, killer);
      } else rollDrops(rt, m.def, e, killer);
    }
    rt.sendFx({ k: 'victory', eid: e.id, id: m.def.id, name: m.def.name, x: e.x, y: e.y, echo, calm: m.ai.st === 'calm' }, { map: e.mapId });
    game.events.emit('combat:bossDefeated', { boss: m.def.id, mapId: e.mapId, x: e.x, y: e.y, echo, players: credited });
  };
}

/** The Warden-sealed chest (depths system's `depths_chest` behaviour, table 'boss'). False when unavailable. */
function placeChest(rt: Runtime, m: Mon): boolean {
  const game = rt.game;
  const type = 'depths.boss_chest';
  if (!game.content.objects?.find(type) || !game.world.behaviors.get('depths_chest')) return false;
  const map = game.world.map(m.e.mapId);
  // the floor generator reserves a `chest` spot off every route: a solid chest dropped where the boss fell can wall a
  // player in (floor 20: an island tip; qa-depths QD-06). Use the spot; only maps without one use the fall point.
  const spot = map.spot('chest');
  const cx = spot ? spot.tx : Math.floor(m.e.x / TILE), cy = spot ? spot.ty : Math.floor((m.e.y - 1) / TILE);
  for (let r = 0; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!map.canPlace(type, cx + dx, cy + dy)) continue;
      return !!map.placeObject(type, cx + dx, cy + dy, { boss: m.def.id, opened: false });
    }
  }
  return false;
}
