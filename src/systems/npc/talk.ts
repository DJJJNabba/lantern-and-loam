/**
 * Talking and gifting. Authority side: pick the line / taste, change friendship, emit events, then send the pages to
 * the acting player with the `npc.dialogue` signal. Client side: show them with `ui.say`, send the choice back
 * (`npc.choose`) and release the villager (`npc.endTalk`).
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { DialogueLine, ItemDef, NpcDef } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import type { Entity } from '@/core/world';
import { BUSY_LINES } from '@/content/dialogue/_fallback';
import type { Villagers } from './agents';
import type { Bonds } from './bonds';
import { fill, giftReaction, introFor, lineKey, linesFor, pickLine, voiceOf } from './dialogue';
import { bondsOf, giftAllowed, giftPoints, recordGift } from './friendship';
import { isGiftable, resolveTaste } from './tastes';
import { BOUQUET, KEEPSAKE, ROMANCE_CAP_BONDS, TALK_POINTS, MAX_BONDS, type Taste } from './types';
import { voiceFor } from '@/systems/soundscape/families';

export interface DialoguePayload {
  npc: string;
  speaker: string;
  portrait?: string;
  voice?: string;
  emotion?: string;
  pages: string[];
  choices?: string[];
  /** Line key (for `npc.choose`). */
  key?: string;
  kind: 'intro' | 'talk' | 'again' | 'gift' | 'refuse';
  /** Gift taste (kind 'gift'). */
  taste?: Taste;
  /** A scene to play instead of the pages when this client has it (a courtship refusal); pages are the fallback. */
  scene?: string;
}
export interface FxPayload { npc: string; kind: 'emote' | 'knot' | 'bark'; emote?: string; text?: string; hearts?: number }

const REACH = 48;

export function voiceSfx(def: NpcDef | undefined): string {
  return voiceFor(def); // per-villager blip table: src/systems/soundscape/families.ts
}

export function isBirthday(game: Game, def: NpcDef | undefined): boolean {
  return !!def && def.birthday?.season === game.clock.season && def.birthday?.day === game.clock.day;
}

export class Talk {
  readonly say: (p: DialoguePayload, to?: { player?: PlayerId; map?: string }) => void;
  readonly fx: (p: FxPayload, to?: { player?: PlayerId; map?: string }) => void;
  readonly offer: (p: { npc: string; item: string; shop?: string }, to?: { player?: PlayerId }) => void;
  readonly talkAction: (a: { npc: string }) => Promise<DialoguePayload | null>;
  readonly giftAction: (a: { npc: string }) => Promise<DialoguePayload | null>;
  readonly chooseAction: (a: { npc: string; key: string; index: number }) => Promise<{ pages: string[] }>;
  readonly endAction: (a: { npc: string }) => Promise<void>;
  /** Debug: when true, authority-side talk/gift do not send their pages (scripted setups). */
  quiet = false;
  /** (authority) Gifts these say yes to do not count toward the weekly limit (festival gift exchange). */
  readonly giftExemptions: ((player: IPlayer, npc: string) => boolean)[] = [];
  /** Client-side cosmetic listeners (overlay). */
  onFx: (p: FxPayload) => void = () => {};

  constructor(private readonly game: Game, private readonly v: Villagers, private readonly bonds: Bonds) {
    const net = game.net;
    const say = net.signal<DialoguePayload>('npc.dialogue', (p) => { void this.showDialogue(p); });
    this.say = (p, to) => { if (!this.quiet) say(p, to); };
    this.fx = net.signal<FxPayload>('npc.fx', (p) => this.onFx(p));
    this.offer = net.signal<{ npc: string; item: string; shop?: string }>('npc.offer', (p) => { void this.showOffer(p); });
    this.talkAction = net.action('npc.talk', (ctx, a: { npc: string }) => this.talk(ctx.player, String(a?.npc), true));
    this.giftAction = net.action('npc.gift', (ctx, a: { npc: string }) => this.gift(ctx.player, String(a?.npc)));
    this.chooseAction = net.action('npc.choose', (ctx, a: { npc: string; key: string; index: number }) => this.choose(ctx.player, a));
    this.endAction = net.action('npc.endTalk', (ctx, a: { npc: string }) => {
      if (this.v.talkingWith(String(a?.npc)) === ctx.player.id) this.v.setTalking(String(a.npc), null);
    });
  }

  /** (local, debug) Show one line of a villager's dialogue on this client exactly as talk would: `which` = index into
   *  their lines (DialogueDef, else the fallback voice), 'intro' / 'again', or literal text. Returns what it showed. */
  preview(npc: string, which: string): string {
    const def = this.def(npc);
    if (!def) return `unknown villager ${npc}`;
    const ddef = this.game.content.dialogue.find(npc);
    const vars = { name: def.name };
    let pages: string[];
    let emotion: string | undefined;
    if (which === 'intro') pages = introFor(npc, ddef);
    else if (which === 'again') { const a = ddef?.again?.length ? ddef.again : voiceOf(npc).again; pages = [a[0] ?? '...']; }
    else if (/^\d+$/.test(which)) {
      const lines = linesFor(npc, ddef);
      const line = lines[Number(which)];
      if (!line) return `${npc} has ${lines.length} lines (0..${lines.length - 1})`;
      pages = line.text; emotion = line.emotion;
    } else pages = [which];
    const p = { ...this.header(npc), kind: 'talk' as const, emotion: emotion ?? 'neutral', pages: pages.map((t) => fill(t, vars)) } as DialoguePayload;
    void this.showDialogue(p);
    return p.pages.join(' / ');
  }

  private def(npc: string): NpcDef | undefined { return this.game.content.npcs.find(npc); }
  private itemDef(id: string | undefined): ItemDef | undefined { return id ? this.game.content.items.find(id) : undefined; }

  private header(npc: string): Pick<DialoguePayload, 'npc' | 'speaker' | 'portrait' | 'voice'> {
    const def = this.def(npc);
    const portrait = def?.portrait ?? `portrait.${npc}`;
    let has = true;
    try { has = this.game.sprites ? this.game.sprites.has(portrait) : true; } catch { has = true; }
    return { npc, speaker: def?.name ?? npc, ...(has ? { portrait } : {}), voice: voiceSfx(def) };
  }

  /** Reach check against the live entity (skipped when either side has no entity, e.g. headless tests). */
  private near(player: IPlayer, npc: string): boolean {
    const e: Entity | undefined = this.v.entityOf(npc);
    let pe: Entity | undefined;
    try { pe = player.entity; } catch { pe = undefined; }
    if (!pe || pe.id < 0) return true;
    if (!e) {
      // not materialised = nobody stands on the villager's map: a player on another map is out of reach (co-op clients)
      try { const w = this.game.systems.get('npc').whereIs(npc); if (w && w.map !== pe.mapId) return false; } catch { /* lenient */ }
      return true;
    }
    return pe.mapId === e.mapId && Math.hypot(pe.x - e.x, pe.y - e.y) <= REACH;
  }

  /** (authority) Another player is already talking to this villager: short bark, nothing else. */
  private busy(player: IPlayer, npc: string): boolean {
    const other = this.v.talkingWith(npc);
    if (!other || other === player.id) return false;
    const name = this.game.players.get(other)?.name ?? 'someone';
    const lines = BUSY_LINES;
    const text = fill(lines[Math.floor(this.game.rng.next() * lines.length) % lines.length]!, { other: name });
    this.fx({ npc, kind: 'bark', text }, { player: player.id });
    return true;
  }

  /**
   * (authority) Interact with a villager, in this order: a quest delivery of the held stack (`quests.tryDeliver`)
   * > a keeper serving at their counter offers "Shop" first (`shops.offerFor`) > gift offer when holding something
   * giftable > talk.
   */
  interact(player: IPlayer, npc: string, stack: { id: string } | null): boolean {
    if (!this.game.content.npcs.find(npc)) return false;
    if (this.busy(player, npc)) return true;
    if (stack && this.game.systems.has('quests')) {
      try { if (this.game.systems.get('quests').tryDeliver(player, npc)) return true; } catch (err) { this.game.debug.log('npc', 'tryDeliver failed', err); }
    }
    let shop: string | undefined;
    if (this.game.systems.has('shops')) {
      try { shop = this.game.systems.get('shops').offerFor(npc)?.shop; } catch { shop = undefined; }
    }
    const giftable = !!stack && isGiftable(this.itemDef(stack.id));
    if (shop || giftable) {
      this.engage(player, npc);
      this.offer({ npc, item: giftable && stack ? stack.id : '', ...(shop ? { shop } : {}) }, { player: player.id });
      return true;
    }
    void this.talk(player, npc, false);
    return true;
  }

  private engage(player: IPlayer, npc: string): void {
    this.v.setTalking(npc, player.id);
    try { const pe = player.entity; if (pe && pe.id >= 0) this.v.face(npc, pe.x, pe.y); } catch { /* no entity */ }
  }

  /** (authority) Talk: pick a line, first chat of the day gives friendship. Sends the pages to the player. */
  talk(player: IPlayer, npc: string, checkReach: boolean): DialoguePayload | null {
    const def = this.def(npc);
    if (!def) throw new ActionError('Nobody to talk to.', 'bad_args');
    if (this.busy(player, npc)) return null;
    if (checkReach && !this.near(player, npc)) throw new ActionError('Too far away.', 'reach');
    this.engage(player, npc);
    const day = this.game.clock.dayIndex;
    const f = this.bonds.get(player, npc);
    const head = this.header(npc);
    const vars = { name: def.name };
    let p: DialoguePayload;
    if (!f?.met) {
      p = { ...head, kind: 'intro', emotion: 'neutral', pages: introFor(npc, this.game.content.dialogue.find(npc)).map((t) => fill(t, vars)) };
      this.bonds.edit(player, npc, (r) => { r.met = true; r.talkDay = day; r.lastDay = day; });
      this.bonds.add(player, npc, TALK_POINTS, 'first meeting');
    } else if (f.talkDay === day) {
      const own = this.game.content.dialogue.find(npc)?.again;
      const again = own?.length ? own : voiceOf(npc).again;   // DialogueDef.again first, then the fallback voice
      p = { ...head, kind: 'again', pages: [fill(again[Math.floor(this.game.rng.next() * again.length) % again.length] ?? '...', vars)] };
    } else {
      const ddef = this.game.content.dialogue.find(npc);
      const pickCtx = {
        test: (c: Parameters<Game['conditions']['test']>[0]) => this.game.conditions.test(c, player),
        seen: f.once, recent: f.recent, random: () => this.game.rng.next(),
      };
      let line: DialogueLine | null = pickLine(npc, linesFor(npc, ddef), pickCtx);
      if (!line && ddef) line = pickLine(npc, voiceOf(npc).lines, pickCtx);
      const pages = line ? line.text.map((t) => fill(t, vars)) : ['...'];
      const key = line ? lineKey(npc, line) : undefined;
      p = {
        ...head, kind: 'talk', pages, ...(line?.emotion ? { emotion: line.emotion } : {}),
        ...(line?.choices?.length ? { choices: line.choices.map((c) => c.text), key } : {}),
      };
      this.bonds.edit(player, npc, (r) => {
        r.talkDay = day; r.lastDay = day;
        if (key) {
          if (line?.once && !r.once.includes(key)) r.once.push(key);
          r.recent.push(key);
          while (r.recent.length > 4) r.recent.shift();
        }
      });
      this.bonds.add(player, npc, TALK_POINTS, 'chat');
    }
    this.game.events.emit('npc:talked', { player: player.id, npc });
    this.say(p, { player: player.id });
    return p;
  }

  /** (authority) A choice in a line: friendship + optional flag; returns the reply pages. */
  choose(player: IPlayer, a: { npc: string; key: string; index: number }): { pages: string[] } {
    const npc = String(a?.npc);
    const ddef = this.game.content.dialogue.find(npc);
    const all = [...linesFor(npc, ddef), ...voiceOf(npc).lines];
    const line = all.find((l) => lineKey(npc, l) === a.key);
    const choice = line?.choices?.[a.index];
    if (!line || !choice) throw new ActionError('That conversation is over.', 'bad_args');
    const f = this.bonds.get(player, npc);
    if (!f || f.talkDay !== this.game.clock.dayIndex || !f.recent.includes(a.key)) throw new ActionError('That conversation is over.', 'stale');
    // Each line's choice pays once per day: drop it from `recent`'s tail marker.
    this.bonds.edit(player, npc, (r) => { r.recent = r.recent.filter((k) => k !== a.key); r.recent.push(`${a.key}#`); });
    if (choice.friendship) this.bonds.add(player, npc, choice.friendship, 'choice');
    if (choice.flag) { try { this.game.flags.set(choice.flag, true); } catch { /* */ } }
    const def = this.def(npc);
    return { pages: choice.reply.map((t) => fill(t, { name: def?.name ?? npc })) };
  }

  /** (authority) Give the held item. */
  gift(player: IPlayer, npc: string, from?: { id: string; quality?: 0 | 1 | 2 | 3 }): DialoguePayload | null {
    const def = this.def(npc);
    if (!def) throw new ActionError('Nobody to give that to.', 'bad_args');
    if (this.busy(player, npc)) return null;
    if (!from && !this.near(player, npc)) throw new ActionError('Too far away.', 'reach');
    const stack = from ? { ...from, qty: 1 } : player.held;
    const consume = (): void => { if (from) player.take(from.id, 1); else player.consumeHeld(1); };
    const item = this.itemDef(stack?.id);
    if (!stack || !item || !isGiftable(item)) throw new ActionError("You can't give that.", 'item');
    this.engage(player, npc);
    const head = this.header(npc);
    const day = this.game.clock.dayIndex;
    const birthday = isBirthday(this.game, def);
    let f = this.bonds.get(player, npc);
    if (!f?.met) { this.bonds.edit(player, npc, (r) => { r.met = true; }); f = this.bonds.get(player, npc)!; }
    const refuse = (pages: string[], emotion = 'neutral'): DialoguePayload => {
      const p: DialoguePayload = { ...head, kind: 'refuse', emotion, pages };
      this.say(p, { player: player.id });
      return p;
    };
    // Courtship items. One partner per player: a partnered player's bouquet to anyone else is taken "in one hand"
    // (kindly, not yet): the villager's own bouquet scene plays its `taken` branch and no courtship starts.
    const partnerElsewhere = (): boolean => this.game.content.npcs.all().some((n) => n.id !== npc && this.bonds.status(player, n.id) === 'partner');
    if (item.id === BOUQUET && def.romanceable) {
      if (f.status) return refuse(['{e:blush}You already gave me one. I kept it.'], 'blush');
      if (partnerElsewhere()) {
        consume();
        this.bonds.edit(player, npc, (r) => { r.lastDay = day; });
        const p: DialoguePayload = {
          ...head, kind: 'refuse', emotion: 'happy', scene: `romance.${npc}.bouquet`,
          pages: ["{e:surprised}Posy's knots. You have someone — I know you do.", '{e:happy}So I take these in one hand. That means not yet. It means kindly. Thank you.'],
        };
        this.say(p, { player: player.id });
        return p;
      }
      if (bondsOf(f.pts) < ROMANCE_CAP_BONDS) return refuse(['{e:surprised}Oh — that\'s... not yet. Ask me again, later.'], 'surprised');
      consume();
      this.bonds.setStatus(player, npc, 'courting');
      this.bonds.edit(player, npc, (r) => { r.lastDay = day; });
      const p: DialoguePayload = { ...head, kind: 'gift', taste: 'love', emotion: 'blush', pages: ['{e:surprised}For me? This means...', '{e:blush}Yes. Yes, all right. — Yes.'] };
      this.fx({ npc, kind: 'emote', emote: 'love' }, { map: this.v.agent(npc)?.map ?? player.mapId });
      this.say(p, { player: player.id });
      return p;
    }
    if (item.id === KEEPSAKE && def.romanceable) {
      if (f.status !== 'courting' || bondsOf(f.pts) < MAX_BONDS) return refuse(['{e:surprised}That\'s a promise, that is. Not yet.'], 'surprised');
      if (partnerElsewhere()) return refuse(['{e:sad}You have someone already. Keep it for them.'], 'sad');
      consume();
      this.bonds.setStatus(player, npc, 'partner');
      const p: DialoguePayload = { ...head, kind: 'gift', taste: 'love', emotion: 'blush', pages: ['{e:blush}...I was hoping you would.', '{e:happy}Then it\'s settled. Home is wherever you are.'] };
      this.fx({ npc, kind: 'emote', emote: 'love' }, { map: this.v.agent(npc)?.map ?? player.mapId });
      this.say(p, { player: player.id });
      return p;
    }
    const exempt = birthday || this.giftExemptions.some((fn) => { try { return fn(player, npc); } catch { return false; } });
    const allowed = giftAllowed(f, day, exempt);
    if (!allowed.ok) {
      return refuse([allowed.reason === 'today' ? "You've already given me something today. Thank you, though." : "That's kind, but you've given me plenty this week."]);
    }
    const taste = resolveTaste(npc, def.gifts, item);
    consume();
    const pts = giftPoints(taste, stack.quality, birthday);
    this.bonds.edit(player, npc, (r) => { recordGift(r, day, exempt); r.tastes[item.id] = taste; });
    this.bonds.add(player, npc, pts, `gift ${item.id} (${taste}${birthday ? ', birthday' : ''})`);
    this.game.events.emit('npc:gifted', { player: player.id, npc, item: item.id, taste });
    const emote = { love: 'love', like: 'happy', neutral: '', dislike: 'sweat', hate: 'angry' }[taste];
    if (emote) this.fx({ npc, kind: 'emote', emote }, { map: this.v.agent(npc)?.map ?? player.mapId });
    const pages = giftReaction(this.game.content.dialogue.find(npc), taste, birthday, () => this.game.rng.next())
      .map((t) => fill(t, { item: item.name, name: def.name }));
    const p: DialoguePayload = { ...head, kind: 'gift', taste, pages, emotion: taste === 'love' || taste === 'like' ? 'happy' : taste === 'neutral' ? 'neutral' : taste === 'dislike' ? 'sad' : 'angry' };
    this.say(p, { player: player.id });
    return p;
  }

  // ================================================================ client side
  private async showDialogue(p: DialoguePayload): Promise<void> {
    const ui = this.game.ui;
    try {
      if (!ui) return;
      if (p.scene && this.game.systems.has('cutscenes')) {
        const cs = this.game.systems.get('cutscenes');
        if (cs.get(p.scene)) { await this.endAction({ npc: p.npc }).catch(() => {}); await cs.playWith(p.scene, { noSeen: true }); return; }
      }
      const idx = await ui.say({ speaker: p.speaker, ...(p.portrait ? { portrait: p.portrait } : {}), ...(p.emotion ? { emotion: p.emotion } : {}), text: p.pages, ...(p.choices ? { choices: p.choices } : {}), ...(p.voice ? { voice: p.voice } : {}) });
      if (p.choices && p.key && idx >= 0) {
        const reply = await this.chooseAction({ npc: p.npc, key: p.key, index: idx });
        if (reply.pages.length) await ui.say({ speaker: p.speaker, ...(p.portrait ? { portrait: p.portrait } : {}), text: reply.pages, ...(p.voice ? { voice: p.voice } : {}) });
      }
    } catch (err) {
      try { this.game.debug.log('npc', 'dialogue failed', err); } catch { /* */ }
    } finally {
      void this.endAction({ npc: p.npc }).catch(() => {});
    }
  }

  private async showOffer(p: { npc: string; item: string; shop?: string }): Promise<void> {
    const ui = this.game.ui;
    if (!ui) { void this.endAction({ npc: p.npc }).catch(() => {}); return; }
    const name = this.def(p.npc)?.name ?? p.npc;
    const itemName = p.item ? (this.itemDef(p.item)?.name ?? p.item) : '';
    // Keeper at the counter: "Shop" first, then (holding something giftable) "Give", then talk.
    const opts: { label: string; run: () => Promise<unknown> }[] = [];
    if (p.shop && this.game.systems.has('shops')) {
      const shops = this.game.systems.get('shops');
      opts.push({ label: 'Shop', run: async () => { await this.endAction({ npc: p.npc }).catch(() => {}); await shops.openAt(p.shop!); } });
    }
    if (p.item) opts.push({ label: p.shop ? `Give ${itemName}` : 'Give', run: () => this.giftAction({ npc: p.npc }) });
    opts.push({ label: p.item && !p.shop ? 'Just talk' : 'Talk', run: () => this.talkAction({ npc: p.npc }) });
    opts.push({ label: 'Not now', run: async () => undefined });
    const q = p.shop ? `${name} is at the counter.` : `Give the ${itemName} to ${name}?`;
    let choice = -1;
    try { choice = await ui.ask(q, opts.map((o) => o.label)); } catch { choice = -1; }
    try {
      const o = opts[choice];
      if (o && o.label !== 'Not now') { await o.run(); return; }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      try { ui.toast(msg, { kind: 'bad' }); } catch { /* */ }
    }
    void this.endAction({ npc: p.npc }).catch(() => {});
  }
}
