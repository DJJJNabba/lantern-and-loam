/**
 * Dev stand-ins: villager look-alikes (entity kind `quests.standin`, data `{ npc }`) spawned on the `dev.quests` map so
 * talk / deliver objectives can be tested before the npc system exists. Interact = deliver held quest item, else talk.
 */
import type { Game } from '@/core/game';
import type { QuestEngine } from './engine';

export const STANDIN_MAP = 'dev.quests';
const STANDINS: { npc: string; spot: string }[] = [{ npc: 'posy', spot: 'standin.posy' }, { npc: 'odessa', spot: 'standin.odessa' }];

export function registerStandIns(game: Game, engine: QuestEngine): void {
  const w = game.world;
  const say = game.net.signal<{ npc: string; text: string }>('quests.standin.say', (p) => {
    const name = game.content.npcs.find(p.npc)?.name ?? p.npc;
    void game.ui?.say?.({ speaker: name, portrait: `portrait.${p.npc}`, text: p.text });
  });
  w.entityKinds.register({
    id: 'quests.standin',
    netMove: 'authority',
    prompt: () => 'Talk',
    animate(e, dt) { e.animTime += dt; },
    onInteract(e, ctx) {
      const npc = String(e.data.npc ?? '');
      if (!npc) return false;
      if (engine.tryDeliver(ctx.player, npc)) return true;
      ctx.game.events.emit('npc:talked', { player: ctx.player.id, npc });
      const lines: Record<string, string> = {
        posy: 'Sprout! Stand up straight. (I am only a stand-in. The real Posy is busier.)',
        odessa: 'Right. What do you need. (Stand-in Odessa. Policy is you pretend.)',
      };
      say({ npc, text: lines[npc] ?? 'Hello.' }, { player: ctx.player.id });
      return true;
    },
  });
  game.events.on('map:loaded' as never, ((e: { mapId: string }) => {
    if (e.mapId !== STANDIN_MAP || !game.net.isAuthority) return;
    const map = w.map(STANDIN_MAP);
    for (const s of STANDINS) {
      if (map.entities.some((en) => en.kind === 'quests.standin' && en.data.npc === s.npc)) continue;
      const sp = map.spot(s.spot);
      if (!sp) continue;
      w.spawn({
        kind: 'quests.standin', mapId: STANDIN_MAP, x: sp.tx * 16 + 8, y: sp.ty * 16 + 14, w: 10, h: 6, solid: true,
        sprite: game.sprites?.has?.(`char.${s.npc}`) ? `char.${s.npc}` : 'char.player', anim: 'idle.down', facing: 'down',
        data: { npc: s.npc }, persistent: false,
      });
    }
  }) as never);
}
