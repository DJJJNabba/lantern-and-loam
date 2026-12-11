/** Grant `Reward`s on the authority (shared money/flags/mail, items/friendship/xp/recipes to one player). */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Reward } from '@/core/schema/common';

export function grantRewards(game: Game, rewards: readonly Reward[] | undefined, player: IPlayer | undefined, source: string): string[] {
  const shown: string[] = [];
  for (const r of rewards ?? []) {
    try {
      switch (r.type) {
        case 'money': game.wallet?.add(r.amount, source); shown.push(`${r.amount} chimes`); break;
        case 'item': {
          if (!player) break;
          player.give(r.id, r.qty ?? 1, { quality: r.quality, source });
          shown.push(`${game.content.items.find(r.id)?.name ?? r.id}${(r.qty ?? 1) > 1 ? ` ×${r.qty}` : ''}`);
          break;
        }
        case 'flag': game.flags.set(r.flag, true); break;
        case 'friendship': if (player && game.systems.has('npc')) game.systems.get('npc').addFriendship(player, r.npc, r.points, source); break;
        case 'recipe': if (player && game.systems.has('crafting')) { game.systems.get('crafting').learn(player, r.id); shown.push(`recipe: ${r.id}`); } break;
        case 'xp': if (player) game.events.emit('skill:xp', { player: player.id, skill: r.skill, amount: r.amount, source }); break;
        case 'mail': if (game.systems.has('quests')) game.systems.get('quests').sendMail(r.id); break;
      }
    } catch (e) { game.debug.log('rites', 'reward failed', r, e); }
  }
  return shown;
}
