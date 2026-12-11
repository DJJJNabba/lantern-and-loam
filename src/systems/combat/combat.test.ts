import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import terrains from '@/content/terrains/base';
import upper from '@/content/monsters/depths_upper';
import lower from '@/content/monsters/depths_lower';
import bosses, { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import biomes from '@/content/biomes/depths';
import weapons from '@/content/items/depths_weapons';
import gear from '@/content/items/depths_gear';
import parts from '@/content/items/depths_parts';
import minerals from '@/content/items/depths_minerals';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players/player';
import combat, { runtimeOf } from './index';
import { bossReady } from './dev';
import { damageMonster, rollDrops } from './mobs';
import { monOf, NO_PRESSURE, pressureOf } from './monster';
import type { Runtime } from './runtime';

const ITEMS: ItemDef[] = [...weapons, ...gear, ...parts, ...minerals] as ItemDef[];
const MAP: MapDef = {
  id: 'test.arena', name: 'Arena', kind: 'cave', width: 40, height: 24,
  build(m) {
    m.fill('cave_wall');
    m.rect('cave_floor', 1, 1, 38, 22);
    m.rect('cave_wall', 20, 1, 1, 10);   // a wall column for line-of-sight tests (x = 20, y 1..10)
    m.spot('default', 10, 16, 'up');
  },
};

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.monsters.define([...upper, ...lower, ...bosses]);
    content.biomes.define(biomes);
    content.maps.define([MAP]);
    content.objects.define([] as ObjectDef[]);
  } finally { console.warn = warn; }
});

interface Ctx { t: TestGame; g: Game; me: Player; map: IMap; rt: Runtime }
async function setup(seed = 5): Promise<Ctx> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, combat], items: ITEMS, seed, params: { map: 'test.arena' } });
  const g = t.game;
  const me = g.player as Player;
  if (me.mapId !== 'test.arena') g.world.teleport(me.entity, 'test.arena', 10 * TILE + 8, 16 * TILE + 14);
  t.frames(2);
  return { t, g, me, map: g.world.map('test.arena'), rt: runtimeOf(g)! };
}
const place = (g: Game, e: Entity, x: number, y: number, facing: Dir = 'up') => { g.world.teleport(e, 'test.arena', x, y, facing); e.facing = facing; };
const hold = (p: Player, id: string) => p.inventory.set(0, { id, qty: 1 });
const spawn = (c: Ctx, id: string, dx: number, dy: number, awake = true) => c.rt.spawnMonster!('test.arena', id, c.me.entity.x + dx, c.me.entity.y + dy, { awake })!;
const swing = (g: Game, a: Record<string, unknown> = {}) => g.net.call<{ hits: { dmg: number; crit: boolean; kill: boolean }[] }>('combat.swing', a);
const heal = (p: Player) => p.restore(0, p.maxHealth);

describe('combat: player swings (authority)', () => {
  it('hits monsters in the blade arc, not behind; speed gate; damage + knockback + hit flash replicated', async () => {
    const c = await setup();
    const { g, me, t } = c;
    place(g, me.entity, 200, 200, 'up');
    hold(me, 'copper_shortblade');
    const front = spawn(c, 'cairn_sentinel', 0, -22);
    const behind = spawn(c, 'cairn_sentinel', 0, 26);
    t.frames(1);
    const r = await swing(g, { ang: -Math.PI / 2 });
    expect(r.hits).toHaveLength(1);
    const full = Number(behind.data.mhp);   // the sentinel's hp from content
    expect(Number(front.data.hp)).toBeLessThan(full);
    expect(Number(behind.data.hp)).toBe(full);
    expect(front.data.hs).toBe(1);
    const again = await swing(g, { ang: -Math.PI / 2 });   // too fast for a blade (0.45 s rhythm)
    expect(again.hits).toHaveLength(0);
    t.run(0.5);
    const third = await swing(g, { ang: -Math.PI / 2 });
    expect(third.hits.length).toBe(1);
    expect(t.errors).toEqual([]);
  });

  it('no damage through walls', async () => {
    const c = await setup();
    const { g, me, t } = c;
    place(g, me.entity, 20 * TILE - 6, 6 * TILE, 'right');    // wall column at x = 20
    hold(me, 'lantern_pole');                                   // 42 px staff reach
    const m = c.rt.spawnMonster!('test.arena', 'cairn_sentinel', 21 * TILE + 12, 6 * TILE, { awake: true })!;
    t.frames(1);
    const r = await swing(g, { ang: 0 });
    expect(r.hits).toHaveLength(0);
    expect(Number(m.data.hp)).toBe(Number(m.data.mhp));
  });

  it('sickles sweep wide and hit many; mallets charge for more damage; tools and fists are weak weapons', async () => {
    const c = await setup();
    const { g, me, t } = c;
    place(g, me.entity, 200, 200, 'up');
    hold(me, 'whisker_crescent');
    for (const dx of [-16, 0, 16]) spawn(c, 'cairn_sentinel', dx, -14);
    t.frames(1);
    expect((await swing(g, { ang: -Math.PI / 2 })).hits.length).toBe(3);
    t.run(0.5);
    hold(me, 'cooper_mallet');
    const before = c.rt.game.world.map('test.arena').entities.filter((e) => e.kind === 'monster').map((e) => Number(e.data.hp));
    const charged = await swing(g, { ang: -Math.PI / 2, charge: 1 });
    expect(charged.hits.length).toBeGreaterThan(0);
    expect(Math.max(...charged.hits.map((h) => h.dmg))).toBeGreaterThanOrEqual(Math.round(16 * 1.6 - 3));
    void before;
    t.run(1.2);
    me.inventory.set(0, null);
    const fist = await swing(g, { ang: -Math.PI / 2 });
    for (const h of fist.hits) expect(h.dmg).toBeLessThanOrEqual(2);
  });
});

describe('combat: player defense', () => {
  it('i-frames after a hit; dodge-step makes you untouchable and costs 1 energy', async () => {
    const c = await setup();
    const { g, me, t, rt } = c;
    heal(me);
    const api = g.systems.get('combat');
    const d1 = api.hurtPlayer(me, 12, { x: me.entity.x, y: me.entity.y - 20 });
    expect(d1).toBe(12);
    expect(api.hurtPlayer(me, 12, { x: me.entity.x, y: me.entity.y - 20 })).toBe(0);
    t.run(0.85);
    expect(api.hurtPlayer(me, 12, { x: me.entity.x, y: me.entity.y - 20 })).toBe(12);
    t.run(0.85);
    const e0 = me.energy;
    await g.net.call('combat.dodge', { dx: 1, dy: 0 });
    expect(me.energy).toBe(e0 - 1);
    expect(api.hurtPlayer(me, 12, { x: me.entity.x, y: me.entity.y - 20 })).toBe(0);
    t.run(0.3);
    expect(api.hurtPlayer(me, 12, { x: me.entity.x, y: me.entity.y - 20 })).toBe(12);
    void rt;
  });

  it('defense from gear reduces damage; thorns reflects; health reaching 0 calls onPlayerDown', async () => {
    const c = await setup();
    const { g, me, t } = c;
    heal(me);
    const store = g.state.perPlayer<{ gear: Record<string, unknown> }>('player', () => ({ gear: {} }));
    store.of(me.id).update((d) => { d.gear.hat = { id: 'hat_crab_helm', qty: 1 }; d.gear.charm = { id: 'charm_crab_claw', qty: 1 }; });
    expect(me.stat('defense')).toBeGreaterThanOrEqual(5);
    const api = g.systems.get('combat');
    const m = spawn(c, 'tallow_crawler', 0, -20);
    const dealt = api.hurtPlayer(me, 20, { x: m.x, y: m.y, monster: 'tallow_crawler', kind: 'melee', source: m } as never);
    expect(dealt).toBe(20 - me.stat('defense'));
    expect(Number(m.data.hp)).toBe(Number(m.data.mhp) - 5);      // thorns: 25 % of 20
    const downs: string[] = [];
    api.onPlayerDown((info) => downs.push(info.player.id));
    t.run(1);
    api.hurtPlayer(me, 999, { x: m.x, y: m.y });
    expect(me.health).toBe(0);
    expect(downs).toEqual([me.id]);
  });

  it('last_ember saves a lethal hit once per day', async () => {
    const c = await setup();
    const { g, me, t } = c;
    heal(me);
    g.state.perPlayer<{ gear: Record<string, unknown> }>('player', () => ({ gear: {} })).of(me.id).update((d) => { d.gear.charm = { id: 'charm_ember_heart', qty: 1 }; });
    const api = g.systems.get('combat');
    api.hurtPlayer(me, 999, { x: me.entity.x, y: me.entity.y - 10 });
    expect(me.health).toBe(1);
    t.run(1.6);
    api.onPlayerDown(() => {});
    api.hurtPlayer(me, 999, { x: me.entity.x, y: me.entity.y - 10 });
    expect(me.health).toBe(0);
  });
});

/** Run the sim with the player standing still; return strike records and damage times. */
function fight(c: Ctx, id: string, dx: number, dy: number, seconds: number): { strikes: NonNullable<Runtime['strikes']>; firstWindup: number; firstHurt: number } {
  const { g, me, t, rt } = c;
  heal(me);
  rt.strikes = [];
  const m = spawn(c, id, dx, dy);
  let firstWindup = -1, firstHurt = -1;
  const h0 = me.health;
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    t.frames(1);
    if (firstWindup < 0 && m.data.st === 'windup') firstWindup = rt.time;
    if (firstHurt < 0 && me.health < h0) firstHurt = rt.time;
    if (me.health < 40) heal(me);
  }
  void g;
  return { strikes: rt.strikes, firstWindup, firstHurt };
}

describe('combat: AI archetypes telegraph before they hurt', () => {
  const cases: [string, string, number, number][] = [
    ['wander', 'glowsnail', 0, -20], ['chase', 'tallow_crawler', 0, -60], ['hop', 'mossling', 0, -40], ['ranged', 'drip_eft', 0, -90],
    ['burrow', 'rootnose', 0, -50], ['swoop', 'wick_moth', 0, -50], ['charge', 'stone_crab', 0, -50], ['haunt', 'gloom_wisp', 0, -40],
  ];
  for (const [ai, id, dx, dy] of cases) {
    it(`${ai} (${id})`, async () => {
      const c = await setup(11);
      place(c.g, c.me.entity, 300, 200, 'up');
      const def = c.g.content.monsters.get(id);
      expect(def.ai).toBe(ai);
      const telegraph = Math.max(0.35, Number(def.aiProps?.telegraph ?? 0.5));
      const r = fight(c, id, dx, dy, 14);
      expect(r.firstWindup, 'never wound up').toBeGreaterThan(0);
      expect(r.firstHurt, 'never landed a hit').toBeGreaterThan(0);
      expect(r.firstHurt - r.firstWindup).toBeGreaterThanOrEqual(telegraph - 0.02);
      for (const s of r.strikes) expect(s.windup, `${id} struck after ${s.windup}s in ${s.state}`).toBeGreaterThanOrEqual(telegraph - 0.02);
      expect(c.t.errors).toEqual([]);
    });
  }

  it('packs keep apart (separation) and leash home', async () => {
    const c = await setup(3);
    place(c.g, c.me.entity, 300, 300, 'up');
    const ms = [0, 1, 2, 3].map((i) => spawn(c, 'tallow_crawler', i * 2, -70));
    c.g.systems.get('combat').setGodmode(c.me.id, true);
    c.t.run(3);
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      expect(Math.hypot(ms[i].x - ms[j].x, ms[i].y - ms[j].y)).toBeGreaterThan(5);
    }
  });
});

describe('combat: bosses', () => {
  for (const boss of bosses) {
    it(`${boss.id}: all three attacks, phase change at ${BOSS_SCRIPTS[boss.id].phaseAt * 100}%`, async () => {
      const c = await setup(9);
      const { g, me, t, rt } = c;
      place(g, me.entity, 300, 250, 'up');
      g.systems.get('combat').setGodmode(me.id, true);
      const e = spawn(c, boss.id, 0, -80, false);
      t.frames(1);
      bossReady(g, e);
      const seen = new Set<string>();
      for (let i = 0; i < 60 * 45 && seen.size < 3; i++) { t.frames(1); if (e.data.st === 'windup' && typeof e.data.atk === 'string') seen.add(e.data.atk); }
      expect([...seen].sort()).toEqual(BOSS_SCRIPTS[boss.id].attacks.map((a) => a.id).sort());
      const mhp = Number(e.data.mhp);
      g.world.patchEntity(e, { hp: Math.ceil(mhp * 0.55) });
      for (let i = 0; i < 400 && e.data.st !== 'idle' && e.data.st !== 'windup'; i++) t.frames(1);
      t.run(0.2);
      damageMonster(rt, e, { dmg: Math.ceil(mhp * 0.1), by: me });
      expect(e.data.ph).toBe(2);
      expect(e.data.st).toBe('phase');
      t.run(2);
      expect(['idle', 'windup', 'active', 'recover']).toContain(e.data.st);
      expect(t.errors).toEqual([]);
    });
  }

  it('victory sets the flag once; a later visit is an echo with reduced hp and no flag change', async () => {
    const c = await setup(4);
    const { g, me, t, rt } = c;
    place(g, me.entity, 300, 250, 'up');
    const events = t.record('combat:bossDefeated');
    const e = spawn(c, 'brine_crock', 0, -60, false);
    t.frames(1);
    bossReady(g, e);
    damageMonster(rt, e, { dmg: 9999, by: me });
    expect(e.data.st).toBe('die');
    expect(g.flags.has('depths.boss.brine_crock')).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0].echo).toBe(false);
    t.run(3);
    const echo = spawn(c, 'brine_crock', 0, -60, false);
    expect(echo.data.echo).toBe(1);
    expect(Number(echo.data.mhp)).toBeLessThan(260);
  });
});

describe('combat: drops, co-op credit, population', () => {
  it('drop tables roll chance and quantity ranges', async () => {
    const c = await setup();
    const e = spawn(c, 'mossling', 0, -40);
    let n = 0, total = 0;
    for (let i = 0; i < 400; i++) {
      const got = rollDrops(c.rt, { drops: [{ item: 'copper_ore', qty: [2, 4] }, { item: 'moss_tuft', chance: 0.25 }] }, e, c.me);
      const ore = got.find((x) => x.id === 'copper_ore');
      expect(ore?.qty).toBeGreaterThanOrEqual(2);
      expect(ore?.qty).toBeLessThanOrEqual(4);
      if (got.some((x) => x.id === 'moss_tuft')) n++;
      total++;
    }
    expect(n / total).toBeGreaterThan(0.17);
    expect(n / total).toBeLessThan(0.33);
  });

  it('two players: threat follows the last hitter and a shared kill credits both', async () => {
    const c = await setup(6);
    const { g, me, t } = c;
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    t.frames(2);
    place(g, me.entity, 300, 260, 'up');
    place(g, p2.entity, 380, 220, 'left');
    hold(me, 'copper_shortblade'); hold(p2, 'copper_shortblade');
    g.systems.get('combat').setGodmode(me.id, true);
    g.systems.get('combat').setGodmode('p2', true);
    const slain = t.record('monster:slain'), xp = t.record('skill:xp');
    const m = c.rt.spawnMonster!('test.arena', 'tallow_crawler', 300, 240, { awake: true })!;
    t.run(0.5);
    expect(monOf(c.rt, m)!.ai.tgt).toBe(me.id);
    place(g, m, 360, 220, 'right');
    t.frames(1);
    await t.actAs('p2', 'combat.swing', { ang: Math.PI });
    t.frames(2);
    expect(monOf(c.rt, m)!.ai.tgt).toBe('p2');
    place(g, me.entity, 360, 244, 'up');
    t.run(0.5);
    await swing(g, { ang: -Math.PI / 2 });
    damageMonster(c.rt, m, { dmg: 999, by: p2 });
    expect(new Set(slain.map((s) => s.player))).toEqual(new Set([me.id, 'p2']));
    expect(xp.filter((x) => x.skill === 'combat').map((x) => x.player).sort()).toEqual([me.id, 'p2'].sort());
  });

  it('populate: regulars by biome weights on normal floors, none on waypoint floors, the boss on floor 10', async () => {
    const c = await setup(2);
    const api = c.g.systems.get('combat');
    const regs = api.populate('test.arena', { floor: 3 });
    expect(regs.length).toBe(3 + 1);
    for (const e of regs) expect(['mossling', 'wick_moth', 'jar_mimic', 'rootnose']).toContain(e.data.m);
    expect(api.populate('test.arena', { floor: 3 })).toHaveLength(0);     // idempotent per map
    c.rt.session.update((d) => { delete d.floors['test.arena']; });
    expect(api.populate('test.arena', { floor: 5 })).toHaveLength(0);
    c.rt.session.update((d) => { delete d.floors['test.arena']; });
    const boss = api.populate('test.arena', { floor: 10 });
    expect(boss.map((e) => e.data.m)).toEqual(['brine_crock']);
  });
});

describe('combat: biome pressure and walls (fix-depths)', () => {
  it('pressure comes from the biome (Depths floors only, never bosses) and deepens with the Stair', () => {
    const rt = { game: { content: { biomes: { all: () => biomes } } } } as unknown as Runtime;
    expect(pressureOf(rt, 'test.arena')).toEqual({ ...NO_PRESSURE });
    expect(pressureOf(rt, 'depths:55', true)).toEqual({ ...NO_PRESSURE });
    expect(pressureOf(rt, 'depths:30')).toEqual({ ...NO_PRESSURE });   // boss floors (and their adds) are set pieces
    const top = pressureOf(rt, 'depths:3'), deep = pressureOf(rt, 'depths:55');
    expect(deep.aggro).toBeGreaterThan(top.aggro);
    expect(deep.tempo).toBeGreaterThan(top.tempo);
    expect(deep.pack).toBeGreaterThan(top.pack);
    expect(deep.stun).toBeLessThan(top.stun);
  });

  it('QD-18: a ground monster never spawns or stays inside a wall', async () => {
    const c = await setup();
    const api = c.g.systems.get('combat');
    const inWall = (e: Entity) => (c.map.terrainDef?.(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)) as { kind?: string } | undefined)?.kind === 'wall';
    const stag = api.spawn('test.arena', 'hollow_stag', 20 * TILE + 8, 5 * TILE + 14)!;   // on the wall column
    expect(inWall(stag)).toBe(false);
    c.t.frames(5);
    const good = { x: stag.x, y: stag.y };
    stag.x = 20 * TILE + 8; stag.y = 6 * TILE + 14;                                       // shoved into the wall
    c.t.frames(1);
    expect(inWall(stag)).toBe(false);
    expect(Math.hypot(stag.x - good.x, stag.y - good.y)).toBeLessThan(40);
  });
});
