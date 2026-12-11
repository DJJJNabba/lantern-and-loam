/**
 * Mail: per-player mailboxes, morning delivery of MailDefs whose `when` holds, broadcast letters (`sendMail`) and the
 * read / take-attachment actions. All mutation happens on the authority.
 */
import type { Game } from '@/core/game';
import { ActionError, type PlayerStore, type Store } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { MailDef } from '@/core/schema/story';
import type { PlayerId } from '@/core/types';
import { grantReward, rewardFits } from './rewards';
import type { MailEntry, MailPostState, MailState } from './types';

export class MailService {
  readonly box: PlayerStore<MailState>;
  readonly post: Store<MailPostState>;
  readonly read: (a: { key: string }) => Promise<void>;
  readonly take: (a: { key: string; index: number }) => Promise<void>;

  constructor(private readonly game: Game) {
    this.box = game.state.perPlayer<MailState>('mail', () => ({ inbox: [], got: {}, seq: 0 }));
    this.post = game.state.shared<MailPostState>('mailPost', () => ({ sent: [] }));

    this.read = game.net.action('mail.read', (ctx, a: { key: string }) => {
      const s = this.box.of(ctx.player);
      const i = s.value.inbox.findIndex((m) => m.key === a?.key);
      if (i < 0) throw new ActionError('No such letter', 'bad_args');
      if (s.value.inbox[i]!.read) return;
      s.patch(['inbox', i, 'read'], true);
      game.events.emit('mail:read', { player: ctx.player.id, mail: s.value.inbox[i]!.id });
    });

    this.take = game.net.action('mail.take', (ctx, a: { key: string; index: number }) => {
      const s = this.box.of(ctx.player);
      const i = s.value.inbox.findIndex((m) => m.key === a?.key);
      if (i < 0) throw new ActionError('No such letter', 'bad_args');
      const entry = s.value.inbox[i]!;
      const def = this.defOf(entry);
      const reward = def?.attachments?.[a.index];
      if (!reward) throw new ActionError('Nothing to take', 'bad_args');
      if (entry.taken.includes(a.index)) throw new ActionError('Already taken', 'taken');
      if (!rewardFits(game, reward, ctx.player)) throw new ActionError('No room in your bag', 'full');
      s.update((d) => { d.inbox[i]!.taken.push(a.index); if (!d.inbox[i]!.read) d.inbox[i]!.read = true; });
      grantReward(game, reward, ctx.player, { mailOverflow: false, source: `mail:${entry.id}` });
    });
  }

  /** MailDef of an inbox entry (inline custom letters included). */
  defOf(e: MailEntry): MailDef | undefined {
    return e.custom ?? this.game.content.mail.find(e.id);
  }

  /** (authority) Put a letter in a player's box (once per MailDef id unless `repeat`). */
  deliver(player: PlayerId, id: string, opts: { custom?: MailDef; repeat?: boolean; silent?: boolean } = {}): boolean {
    const s = this.box.of(player);
    if (!opts.custom && !opts.repeat && s.value.got[id]) return false;
    const day = this.game.clock.dayIndex;
    s.update((d) => {
      d.seq += 1;
      d.inbox.push({ key: `${id}#${d.seq}`, id, day, read: false, taken: [], ...(opts.custom ? { custom: opts.custom } : {}) });
      if (!opts.custom) d.got[id] = true;
    });
    if (!opts.silent) {
      const p = this.game.players?.get(player);
      const def = opts.custom ?? this.game.content.mail.find(id);
      p?.notify(def ? `A letter from ${senderName(this.game, def.from)}` : 'You have mail', { icon: 'ui.icon.mail', kind: 'info' });
    }
    return true;
  }

  /** (authority) Send a MailDef to everyone: tomorrow morning, or right now. */
  send(id: string, now = false): void {
    if (!this.game.content.mail.has(id)) this.game.debug.log('quests', `sendMail: unknown mail "${id}"`);
    const day = this.game.clock.dayIndex + (now ? 0 : 1);
    const i = this.post.value.sent.findIndex((s) => s.id === id);
    if (i < 0) this.post.update((d) => { d.sent.push({ id, day }); });
    else if (this.post.value.sent[i]!.day > day) this.post.patch(['sent', i, 'day'], day); // hurried along
    if (now) for (const p of this.players()) this.deliverFor(p, false);
  }

  /** (authority) Morning delivery for every connected player. */
  morning(): void { for (const p of this.players()) this.deliverFor(p, true); }

  /** (authority) Deliver everything due to one player: conditional MailDefs and broadcasts. */
  deliverFor(p: IPlayer, conditional: boolean): number {
    const today = this.game.clock.dayIndex;
    let n = 0;
    const got = this.box.of(p).value.got;
    for (const s of this.post.value.sent) {
      if (s.day <= today && !got[s.id] && this.game.content.mail.has(s.id)) n += this.deliver(p.id, s.id, { silent: true }) ? 1 : 0;
    }
    if (conditional) {
      for (const def of this.game.content.mail.all()) {
        if (!def.when || this.box.of(p).value.got[def.id]) continue;
        let ok = false;
        try { ok = this.game.conditions.test(def.when, p); } catch { ok = false; }
        if (ok) n += this.deliver(p.id, def.id, { silent: true }) ? 1 : 0;
      }
    }
    if (n > 0) p.notify(n === 1 ? 'A letter is waiting in your mailbox' : `${n} letters are waiting in your mailbox`, { icon: 'ui.icon.mail', kind: 'info' });
    return n;
  }

  unreadOf(player: PlayerId | IPlayer): number {
    try { return this.box.of(player).value.inbox.filter((m) => !m.read || this.pending(m) > 0).length; } catch { return 0; }
  }

  /** Untaken attachments of a letter. */
  pending(e: MailEntry): number {
    const n = this.defOf(e)?.attachments?.length ?? 0;
    return Math.max(0, n - e.taken.length);
  }

  private players(): IPlayer[] {
    try { return this.game.players?.all() ?? []; } catch { return []; }
  }
}

/** Display name of a sender: villager name or the free text. */
export function senderName(game: Game, from: string): string {
  return game.content.npcs.find(from)?.name ?? from;
}
