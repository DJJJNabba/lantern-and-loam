// F5 - PLAY TOGETHER. Golden spring morning on the big field: four farmers (four players joined to this host:
// real per-player stores, avatars, baked looks and co-op name tags) work the same field through the REAL actions,
// invoked as each player (kernel.net.invokeAsPlayer, the host side of co-op): one tills, one waters, one harvests,
// and one turns to the camera and waves with a co-op emote (`title.emote`) that pops on f72.
import type { Dir } from '@/core/types';
import { TILE } from '@/core/types';
import { PLAYER_PRESETS } from '@/art/characters/player-looks';
import { hold, useAt } from '@/systems/farming/scenario-kit';
import { defineShot, ease, lerp, type Ctx } from '../shot';
import { step } from './f1_relight';

interface Farmer { id: string; name: string; preset: string }
const FARMERS: Farmer[] = [
  { id: 'coop.ren', name: 'Ren', preset: 'terrace' },
  { id: 'coop.ivy', name: 'Ivy', preset: 'kettle' },
  { id: 'coop.bo', name: 'Bo', preset: 'reed' },
  { id: 'coop.sol', name: 'Sol', preset: 'orchard' },
];
// field rows (tiles): harvest row, water row, till row; the waver stands in front
const X0 = 53, X1 = 63, ROW_H = 62, ROW_W = 65, ROW_T = 68;
const CX = (X0 + X1 + 1) / 2 * TILE;

type K = { net: { invokeAsPlayer(id: string, args: unknown, pid: string): Promise<unknown> }; hub: { addPlayer(id: string): void } };

const at = (tx: number, ty: number): [number, number] => [tx * TILE + TILE / 2, ty * TILE + TILE - 2];

function act(t: Ctx, pid: string, id: string, args: unknown): void {
  void (t.kernel as unknown as K).net.invokeAsPlayer(id, args, pid).catch(() => undefined);
}
function ent(t: Ctx, pid: string) { return t.game.players.get(pid)!.entity; }
function place(t: Ctx, pid: string, x: number, y: number, facing: Dir): void {
  const e = ent(t, pid);
  e.x = x; e.y = y; e.facing = facing;
}

/** A worker going along a row: swing/interact on a tile, then step one tile right. */
function worker(t: Ctx, i: number, pid: string, row: number, stand: number, x0: number, period: number, phase: number, kind: 'use' | 'interact'): void {
  const n = Math.floor((i + phase) / period), k = ((i + phase) % period) / period;
  const tx = x0 + n;
  // walk the last 40% of each period to the next tile
  const wk = ease.inOut((k - 0.6) / 0.4);
  const [x, y] = at(tx, stand);
  place(t, pid, lerp(x, x + TILE, wk), y, 'up');
  if (Math.floor(k * period) === 2) {
    const ty = row;
    act(t, pid, kind === 'use' ? 'player.use' : 'player.interact', { tx, ty, facing: 'up', bx: x, by: y });
  }
}

export default defineShot({
  id: 'f5_coop',
  params: 'map=farm&tx=56&ty=74&time=0720&season=spring&weather=clear&freeze=1&marker=0',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.spring': 0.8, 'wind.gentle': 0.3 },
  async setup(t) {
    const game = t.game;
    await t.until(() => game.world.current?.id === 'farm' && game.systems.has('farming')).catch(() => { throw new Error('f5: no farm'); });
    const map = game.world.current!;
    // clear the field of debris
    for (let ty = ROW_H - 1; ty <= ROW_T + 3; ty++) for (let tx = X0 - 2; tx <= X1 + 3; tx++) {
      const o = map.objectAt(tx, ty);
      if (o) map.removeObject(o.uid);
    }
    t.cmd(`farm till ${X0} ${ROW_H} ${X1 - X0 + 1} 1`);
    t.cmd(`farm till ${X0} ${ROW_W} ${X1 - X0 + 1} 1`);
    t.cmd(`farm till ${X0} ${ROW_T} 3 1`);
    // a ripe radish row, then a young row behind it (real seeds, real planting)
    await hold(game, 'radish_seeds', 40);
    for (let x = X0; x <= X1; x++) await useAt(game, x, ROW_H);
    t.cmd('farm ripe');
    for (let x = X0; x <= X1; x++) await useAt(game, x, ROW_W);
    t.cmd('farm grow 2');
    t.cmd('farm dry');
    // the host stands off-frame (it has no name tag over itself); the four farmers are joined players
    game.world.teleport(game.player.entity, 'farm', 30 * TILE, 76 * TILE, 'down');
    const k = t.kernel as unknown as K;
    const players = (game.players as unknown as { avatarStore: { of(pid: string): { patch(path: string[], v: unknown): void } } });
    for (const f of FARMERS) {
      k.hub.addPlayer(f.id);
      const look = PLAYER_PRESETS.find((p) => p.id === f.preset)!.look;
      players.avatarStore.of(f.id).patch(['name'], f.name);
      players.avatarStore.of(f.id).patch(['look'], look);
    }
    await t.until(() => FARMERS.every((f) => game.players.get(f.id)?.entity), 10).catch(() => { throw new Error('f5: no avatars'); });
    const sheet = (pid: string): string => (game.players.get(pid) as unknown as { sprite: string }).sprite;
    await t.until(() => FARMERS.every((f) => sheet(f.id) !== 'char.player' && game.sprites.has(sheet(f.id))), 30)
      .catch(() => { throw new Error(`f5: looks not baked ${FARMERS.map((f) => sheet(f.id)).join(',')}`); });
    // tools in hand: hoe, can, nothing (harvest by hand), nothing
    act(t, FARMERS[0].id, 'player.hotbar', { slot: 0 });
    act(t, FARMERS[1].id, 'player.hotbar', { slot: 1 });
    act(t, FARMERS[2].id, 'player.hotbar', { slot: 7 });
    act(t, FARMERS[3].id, 'player.hotbar', { slot: 8 });
    // hide every HUD element but the co-op emote bubbles
    const ui = game.ui as unknown as { hudList: { el: { id: string; visible?: () => boolean } }[] };
    for (const h of ui.hudList) if (h.el.id !== 'title.bubbles') h.el.visible = () => false;
    (game.ui as unknown as { toasts: { draw(): void } }).toasts.draw = () => undefined;
    t.cam.hold(CX, ROW_W * TILE + 6);
    await step(t, 0.5);
  },
  preroll: 0.2,
  frame(t, i) {
    const [ren, ivy, bo, sol] = FARMERS.map((f) => f.id);
    worker(t, i, ren, ROW_T, ROW_T + 1, X0 + 3, 34, 10, 'use');
    worker(t, i, ivy, ROW_W, ROW_W + 1, X0 + 1, 30, 4, 'use');
    worker(t, i, bo, ROW_H, ROW_H + 1, X0 + 4, 26, 16, 'interact');
    // Sol steps forward, turns to us and waves
    const [sx, sy] = at(X1 - 1, ROW_T + 2);
    const w = ease.inOut(i / 50);
    place(t, sol, sx - 10 * (1 - w), sy - 6 * (1 - w), i < 50 ? 'right' : 'down');
    if (i === 60) {
      act(t, sol, 'title.emote', { emote: 'happy' });
      const pl = t.game.systems.get('players') as unknown as { setPose(p: unknown, s: unknown): void };
      pl.setPose(t.game.players.get(sol), { anim: 'cheer', ms: 1400 });
    }
    if (i === 72) t.mark('wave');
    t.cam.x = CX - 64 + i * 0.12;
    t.cam.y = ROW_W * TILE + 14;
  },
  look(t, i) {
    return {
      zoom: lerp(1.02, 1.1, ease.smooth(i / 144)), drift: 1,
      rays: 0.35, raysX: 0.9, raysY: 0.0, bloom: 0.26, streak: 0.06,
      exposure: 1.03, saturation: 1.1, highlights: [1.06, 1.0, 0.92], tint: [1.03, 1.0, 0.95], tilt: 0.3, tiltFocus: 0.55,
    };
  },
});
