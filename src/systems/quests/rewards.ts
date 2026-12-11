/** Reward granting (authority) and reward presentation helpers (every client). */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { Reward } from '@/core/schema/common';
import type { MailDef } from '@/core/schema/story';
import type { Quality } from '@/core/types';

export interface GrantOpts {
  /** Mail item overflow to the player instead of refusing / dropping. Default true. */
  mailOverflow?: boolean;
  source?: string;
  /** Title used in the overflow letter. */
  title?: string;
}

/** True if the reward can be granted right now (items need bag room). */
export function rewardFits(game: Game, r: Reward, p: IPlayer): boolean {
  if (r.type !== 'item') return true;
  try { return p.inventory.room({ id: r.id, qty: r.qty ?? 1, ...(r.quality ? { quality: r.quality } : {}) }) >= (r.qty ?? 1); } catch { return true; }
}

const allPlayers = (game: Game): IPlayer[] => { try { return game.players?.all() ?? []; } catch { return []; } };

/** (authority) Grant one reward. `p` may be undefined when nobody in particular finished it (goes to the local host). */
export function grantReward(game: Game, r: Reward, p: IPlayer | undefined, opts: GrantOpts = {}): void {
  const who = p ?? (() => { try { return game.players?.local; } catch { return undefined; } })();
  switch (r.type) {
    case 'money':
      game.wallet?.add(r.amount, opts.source ?? 'quest');
      break;
    case 'item': {
      if (!who) break;
      const qty = r.qty ?? 1;
      const quality = (r.quality ?? 0) as Quality;
      let room = qty;
      try { room = Math.min(qty, who.inventory.room({ id: r.id, qty, ...(quality ? { quality } : {}) })); } catch { room = qty; }
      if (room > 0) who.give(r.id, room, { ...(quality ? { quality } : {}), source: opts.source ?? 'quest' });
      const rest = qty - room;
      if (rest > 0) {
        if (opts.mailOverflow !== false && game.systems.has('quests')) {
          const def: MailDef = {
            id: 'custom', from: 'Kettlewick Post', subject: 'Your parcel',
            body: `Your bag was full, so this came up the Switchback with the post.${opts.title ? `\n\nFor: ${opts.title}` : ''}\n\n- N. Pike, courier`,
            attachments: [{ type: 'item', id: r.id, qty: rest, ...(r.quality ? { quality: r.quality } : {}) }],
          };
          game.systems.get('quests').mailTo(who.id, def);
        } else {
          who.give(r.id, rest, { ...(quality ? { quality } : {}), source: opts.source ?? 'quest' });
        }
      }
      break;
    }
    case 'friendship':
      if (who && game.systems.has('npc')) game.systems.get('npc').addFriendship(who, r.npc, r.points, opts.source ?? 'quest');
      else game.debug.log('quests', `friendship reward skipped (no npc system): ${r.npc} +${r.points}`);
      break;
    case 'recipe':
      // Recipes are learned by everyone on the farm (the quest was shared).
      if (game.systems.has('crafting')) { const c = game.systems.get('crafting'); for (const pl of allPlayers(game)) c.learn(pl, r.id); }
      else game.debug.log('quests', `recipe reward skipped (no crafting system): ${r.id}`);
      break;
    case 'flag':
      game.flags.set(r.flag, true);
      break;
    case 'xp':
      if (who) game.events.emit('skill:xp', { player: who.id, skill: r.skill, amount: r.amount, source: opts.source ?? 'quest' });
      break;
    case 'mail':
      if (game.systems.has('quests')) game.systems.get('quests').sendMail(r.id);
      break;
  }
}

/** Card text for a reward (journal preview, fanfare, letter parcels). */
export function rewardLabel(game: Game, r: Reward): string {
  switch (r.type) {
    case 'money': return `${r.amount}`;
    case 'item': { const n = game.content.items.find(r.id)?.name ?? r.id; return (r.qty ?? 1) > 1 ? `${n} ×${r.qty}` : n; }
    case 'friendship': return game.content.npcs.find(r.npc)?.name ?? r.npc;
    case 'recipe': { const rec = game.content.recipes.find(r.id); return rec ? (game.content.items.find(rec.output.id)?.name ?? r.id) : r.id; }
    case 'flag': return '';
    case 'xp': return `${r.amount} ${cap(r.skill)}`;
    case 'mail': return 'A letter';
  }
}

/** Icon sprite for a reward card (item icons use the item sprite). */
export function rewardIcon(game: Game, r: Reward): string {
  switch (r.type) {
    case 'money': return 'ui.icon.coin';
    case 'item': return game.content.items.find(r.id)?.sprite ?? `item.${r.id}`;
    case 'friendship': return 'ui.icon.bond';
    case 'recipe': return 'ui.icon.craft';
    case 'flag': return 'ui.icon.star';
    case 'xp': return 'ui.icon.skills';
    case 'mail': return 'ui.icon.mail';
  }
}

/** Rewards worth showing (flags are invisible plumbing). */
export const visibleRewards = (rs: readonly Reward[] | undefined): Reward[] => (rs ?? []).filter((r) => r.type !== 'flag');

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
