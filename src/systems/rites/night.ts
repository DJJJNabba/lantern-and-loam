/**
 * After relighting, a Warden is sometimes glimpsed faintly near its lantern at night (local cosmetic only:
 * Math.random, nothing replicated). One apparition at a time per client: fade in over 3 s, linger, fade out.
 */
import type { RitesApi } from '@/core/apis';
import type { Game } from '@/core/game';
import { TILE } from '@/core/types';
import { riteOfObject } from './behaviours';

interface Apparition { rite: string; sheet: string; x: number; y: number; t: number; life: number; flip: boolean }

export function registerNightWardens(game: Game, api: RitesApi): void {
  const g = game as Partial<Game>;
  let current: Apparition | null = null;
  let cooldown = 20 + Math.random() * 30;
  let mapId = '';

  const night = (): boolean => { const h = game.clock.hour; return h >= 20.5 || h < 4.5; };

  game.world.addDrawHook((map, r) => {
    const dt = g.dt ?? 1 / 60;
    if (map.id !== mapId) { mapId = map.id; current = null; }
    if (game.systems.has('cutscenes') && game.systems.get('cutscenes').playing) return;
    if (!current) {
      cooldown -= dt;
      if (cooldown > 0 || !night()) return;
      cooldown = 45 + Math.random() * 60;
      const lit = map.objectsOf('rite_lantern').filter((o) => { const id = riteOfObject(game, o); return !!id && api.lit(id); });
      if (!lit.length || Math.random() > 0.55) return;
      const o = lit[Math.floor(Math.random() * lit.length)];
      const rite = riteOfObject(game, o)!;
      const w = api.warden(rite);
      if (!w || !g.sprites?.has(w.sheet)) return;
      const def = game.world.objectDef(o.type);
      const [fw, fh] = def.size ?? [1, 1];
      const side = Math.random() < 0.5 ? -1 : 1;
      current = { rite, sheet: w.sheet, x: (o.tx + fw / 2) * TILE + side * (40 + Math.random() * 24), y: (o.ty + fh) * TILE + 6 + Math.random() * 12, t: 0, life: 9 + Math.random() * 5, flip: side < 0 };
      return;
    }
    const a = current;
    a.t += dt;
    if (a.t >= a.life) { current = null; return; }
    const k = Math.min(1, a.t / 3, (a.life - a.t) / 3);
    const alpha = 0.32 * k * (0.85 + 0.15 * Math.sin(a.t * 1.3));
    r.sprite({ sprite: a.sheet, x: a.x, y: a.y, alpha, flipX: a.flip, lit: false, shadow: 'none', sortY: a.y, z: Math.sin(a.t * 0.8) * 1.5 });
    r.light({ x: a.x, y: a.y - 24, radius: 70, color: api.warden(a.rite)?.light ?? [0.6, 0.95, 0.95], intensity: 0.5 * k });
    if (Math.random() < dt * 0.8) { try { g.fx?.emit('spirit', a.x + (Math.random() - 0.5) * 30, a.y - 10, { local: true, count: 2 }); } catch { /* optional */ } }
  }, 55);
}
