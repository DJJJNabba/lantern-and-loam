/**
 * Object behaviours of the rites system (ARCHITECTURE §11):
 *  - `rite_lantern`  the great lantern: dark / lit frame + light from the shared store (or the awakening's theatre
 *                    override), prompt Offer / Light / Read; interact opens the offering screen, lights a complete
 *                    lantern (awakening for everyone on the map) or reads the Kindling Song verse once lit.
 *  - `rite_offering` the offering stone: nine-dot progress, interact opens the offering screen.
 *  - `rite_witness`  a Ninefold Ring witness lantern: lit when its rite is lit; interact opens the Lanterns page.
 */
import type { RitesApi } from '@/core/apis';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ObjectDef, RiteDef } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import type { ObjectView, WorldObject } from '@/core/world';
import { riteComplete } from './logic';

/** Lantern rite id of a world object (state.rite > state.lantern > props.lantern > props.rite). */
export function riteOfObject(game: Game, o: WorldObject): string | null {
  const st = o.state.rite;
  if (typeof st === 'string') return st;
  // the map makers mark offering stones with `state.lantern` (README_farm, README_wilds_a)
  if (typeof o.state.lantern === 'string' && o.state.lantern) return o.state.lantern;
  const def = game.world.objectDef(o.type);
  const p = def.props ?? {};
  if (typeof p.lantern === 'string') return p.lantern;
  if (typeof p.rite === 'string') return p.rite;
  return null;
}

type UiSignal = (p: { player: PlayerId; screen: 'offer' | 'lanterns' | 'verse'; rite?: string }, to?: { player?: PlayerId }) => void;

export interface BehaviourHooks {
  ui: UiSignal;
  relight(rite: string, by?: IPlayer): boolean;
  light(r: RiteDef, by: IPlayer, uid?: number): void;
}

/** Rite of an offering stone: its own state/props, else the nearest great lantern within 6 tiles. */
export function riteOfStone(game: Game, o: WorldObject): string | null {
  const own = riteOfObject(game, o);
  if (own) return own;
  const m = game.world.map(o.mapId);
  let best: string | null = null, bd = 1e9;
  for (const l of m.objectsOf('rite_lantern')) {
    const d = Math.abs(l.tx - o.tx) + Math.abs(l.ty - o.ty);
    if (d < bd && d <= 6) { bd = d; best = riteOfObject(game, l); }
  }
  return best;
}

export function registerBehaviours(game: Game, api: RitesApi, hooks: BehaviourHooks): void {
  const litNow = (rite: string | null): boolean => {
    if (!rite) return false;
    const t = api.theatre(rite);
    return t !== null ? t : api.lit(rite);
  };
  const litView = (o: WorldObject, def: ObjectDef, lit: boolean): ObjectView => ({
    frame: lit ? Number(def.props?.litFrame ?? 1) : 0,
    light: lit ? def.light ?? null : null,
  });

  game.world.behaviors.register({
    id: 'rite_lantern',
    view: (o, def) => litView(o, def, litNow(riteOfObject(game, o))),
    prompt: (o) => {
      const rite = riteOfObject(game, o);
      if (!rite || !api.def(rite)) return null;
      if (api.lit(rite)) return 'Read';
      return api.complete(rite) ? 'Light' : 'Offer';
    },
    onInteract: (o, ctx) => {
      const rite = riteOfObject(game, o);
      const r = rite ? api.def(rite) : undefined;
      if (!r) { ctx.player.notify('The lantern is cold. Nobody has asked anything of it yet.'); return true; }
      if (api.lit(r.id)) { hooks.ui({ player: ctx.player.id, screen: 'verse', rite: r.id }, { player: ctx.player.id }); return true; }
      if (!riteComplete(r, api.state(r.id))) { hooks.ui({ player: ctx.player.id, screen: 'offer', rite: r.id }, { player: ctx.player.id }); return true; }
      const missing = (r.requires ?? []).filter((id) => !api.lit(id));
      if (missing.length) { ctx.player.notify('The heart will not take a flame yet. Others must burn first.'); return true; }
      hooks.light(r, ctx.player, o.uid);
      return true;
    },
  });

  game.world.behaviors.register({
    id: 'rite_offering',
    view: (o, def) => {
      const rite = riteOfStone(game, o);
      if (!rite) return null;
      if (litNow(rite) || api.complete(rite)) return { frame: Number(def.props?.litFrame ?? 1) };
      const p = api.progress(rite);
      const dots = typeof def.props?.dotsSprite === 'string' ? def.props.dotsSprite : null;
      return dots && p.done > 0 ? { sprite: dots, frame: Math.min(9, p.done) } : { frame: 0 };
    },
    prompt: (o) => {
      const rite = riteOfStone(game, o);
      if (!rite || !api.def(rite)) return null;
      return api.lit(rite) ? null : api.complete(rite) ? null : 'Offer';
    },
    onInteract: (o, ctx) => {
      const rite = riteOfStone(game, o);
      if (!rite || !api.def(rite)) return false;
      if (api.lit(rite)) { hooks.ui({ player: ctx.player.id, screen: 'verse', rite }, { player: ctx.player.id }); return true; }
      hooks.ui({ player: ctx.player.id, screen: 'offer', rite }, { player: ctx.player.id });
      return true;
    },
    onStateChange: () => {},
  });

  game.world.behaviors.register({
    id: 'rite_witness',
    view: (o, def) => litView(o, def, api.lit(riteOfObject(game, o) ?? '')),
    prompt: () => 'Look',
    onInteract: (_o, ctx) => { hooks.ui({ player: ctx.player.id, screen: 'lanterns' }, { player: ctx.player.id }); return true; },
  });

}

/** Local kindling flare on the current map's witness + great lanterns of a rite (any client; cosmetic). */
export function kindleFlare(game: Game, rite: string): void {
  const g = game as Partial<Game>;
  const m = g.world?.current;
  if (!m || !g.fx) return;
  for (const o of [...m.objectsOf('rite_witness'), ...m.objectsOf('rite_lantern')]) {
    if (riteOfObject(game, o) !== rite) continue;
    try { g.fx.emit('spirit', o.tx * 16 + 8, o.ty * 16 + 4, { local: true, count: 10 }); g.fx.pop?.(`obj:${o.uid}`, 0.8); } catch { /* optional */ }
  }
}
