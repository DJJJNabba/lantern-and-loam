/**
 * Everything multiplayer-facing the title system adds to a running session:
 *  - `title.profile` action: name + look + pronoun of the caller -> the players' public `avatar` store + our `profile`
 *  - look sync: every client bakes `char.player.<id>` / `portrait.player.<id>` from the replicated looks and points
 *    player entities at them (cosmetic, local)
 *  - emotes + quick chat: `title.emote` action -> `title.emote` signal -> bubbles over avatars (HUD element)
 *  - the co-op page (menu tab 'coop' when the menu system exists, and the in-game screen `title.coop`)
 */
import type { MenuApi } from '@/core/apis';
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { CharacterLook } from '@/core/schema/npc';
import type { PlayerId, Rect } from '@/core/types';
import type { UiFrame, UiScreen } from '@/core/ui';
import { bakeCharacter } from '@/art/characters/rig';
import { canAddSprites, playerSpriteId } from '@/art/characters/register';
import { bakePortrait } from '@/art/portraits/player';
import { initialAvatar, type AvatarState } from '@/engine/players';
import { kernelOf } from '@/kernel';
import type { Profile, TitleCtx } from './ctx';
import { PRONOUN_SETS, asPronoun, cleanName, HOSTED_RELAY, inviteLink, readableNetError, type Pronoun, type PronounSet } from './format';
import { toLook } from './look-editor';
import { pageBase, copyText, shareLink } from './platform';
import { hostRoom, quitToTitle, sessionOf } from './session';
import { R, colour } from './ui-kit';
import { keyName } from './keys';

export const EMOTES = ['happy', 'love', 'music', 'exclaim', 'question', 'idea', 'sad', 'angry', 'sleep'] as const;
export const PHRASES = [
  'Hello!', 'Over here!', 'Thank you!', 'Follow me', 'Wait for me', 'Good night', 'Look at this!', 'Lovely day',
] as const;
export type EmoteId = (typeof EMOTES)[number];

export interface CoopApi {
  /** Show an emote over the local player (any client). */
  emote(id: EmoteId): void;
  /** Say one of the quick-chat phrases (index into PHRASES). */
  say(phrase: number): void;
  /** Pronoun set of a player (dialogue tokens). */
  pronouns(player: PlayerId): PronounSet;
  /** Sprite id baked for a player's look (`char.player.<id>`), or null. */
  spriteOf(player: PlayerId): string | null;
  /** Portrait sprite id for a player (`portrait.player.<id>`), or null. */
  portraitOf(player: PlayerId): string | null;
  /** Remember the creator profile to apply when the next session starts (title screens use this). */
  setPending(p: Profile): void;
  /** Open the co-op page in-game (host flow, emote button). */
  openPanel(): void;
  /** (host) open the running solo game to guests and show the room code. */
  host(): Promise<{ room: string; url: string } | null>;
  /** Draw the co-op page into an area (used by the menu tab and the in-game screen). */
  drawPanel(f: UiFrame, area: Rect): void;
}

interface ProfileState { pronoun: Pronoun }
interface Bubble { emote?: string; text?: string; t: number }
interface EmotePayload { player: PlayerId; emote?: string; phrase?: number }

export const COOP_SCREEN = 'title.coop';
export const EMOTE_SCREEN = 'title.emotes';

export function installCoop(game: Game, ctx: TitleCtx): CoopApi {
  const avatar = game.state.perPlayer<AvatarState>('avatar', initialAvatar, { public: true });
  const profile = game.state.perPlayer<ProfileState>('profile', () => ({ pronoun: 'they' as Pronoun }), { public: true });
  const baked = new Map<string, string>(); // player -> look json key
  const sprites = new Map<string, string>();
  const portraits = new Map<string, string>();
  const bubbles = new Map<string, Bubble>();
  const lastEmote = new Map<string, number>();
  let pending: Profile | null = null;
  let room: { room: string; url: string } | null = null;
  let netError: string | null = null;
  let copied = 0;

  // ------------------------------------------------------------------------------------------ profile action
  const setProfile = game.net.action('title.profile', (c, a: { name?: string; look?: CharacterLook; pronoun?: string }) => {
    const pid = c.player.id;
    const look = a.look && typeof a.look === 'object' ? a.look : null;
    if (look && JSON.stringify(look).length > 4000) throw new ActionError('That look is too elaborate.', 'bad_args');
    const name = typeof a.name === 'string' ? cleanName(a.name, '') : '';
    avatar.of(pid).update((d) => {
      if (name) d.name = name;
      if (look) d.look = look as AvatarState['look'];
    });
    profile.of(pid).update((d) => { d.pronoun = asPronoun(a.pronoun); });
    return { ok: true };
  });

  // ------------------------------------------------------------------------------------------ emotes
  const sendEmote = game.net.signal<EmotePayload>('title.emote', (p) => {
    bubbles.set(p.player, { emote: p.emote, text: typeof p.phrase === 'number' ? PHRASES[p.phrase] : undefined, t: 0 });
    if (p.player === game.net.localId) { try { game.audio?.sfx('ui.toast', { volume: 0.4, local: true }); } catch { /* */ } }
  });
  const emoteAction = game.net.action('title.emote', (c, a: { emote?: string; phrase?: number }) => {
    const now = game.now;
    if (now - (lastEmote.get(c.player.id) ?? -9) < 0.6) throw new ActionError('Slow down a little.', 'rate');
    lastEmote.set(c.player.id, now);
    const emote = (EMOTES as readonly string[]).includes(a.emote ?? '') ? a.emote : undefined;
    const phrase = Number.isInteger(a.phrase) && a.phrase! >= 0 && a.phrase! < PHRASES.length ? a.phrase : undefined;
    if (!emote && phrase === undefined) throw new ActionError('Unknown emote.', 'bad_args');
    sendEmote({ player: c.player.id, emote, phrase }, { map: c.player.mapId });
  });

  // ------------------------------------------------------------------------------------------ session hooks
  game.events.on('session:start', (e) => {
    room = null; netError = null;
    const prof = pending ?? (e.kind === 'join' ? ctx.loadProfile() : null);
    pending = null;
    if (prof && (prof.name || e.kind !== 'join')) {
      const args = { name: prof.name, look: toLook(prof.look), pronoun: prof.pronoun };
      const attempt = (n: number): void => {
        setProfile(args).catch((err) => {
          // a fresh guest connection may not accept actions for a moment: retry
          if (n < 12 && sessionOf(game)?.playing) setTimeout(() => attempt(n + 1), 400 + n * 150);
          else game.debug.log('title', 'profile failed', err);
        });
      };
      attempt(0);
    }
    syncAllLooks();
    if (ctx.hostAfterStart) {
      ctx.hostAfterStart = false;
      setTimeout(() => { void api.host().then(() => api.openPanel()); }, 600);
    }
  });
  game.events.on('session:end', () => { room = null; bubbles.clear(); });
  // everyone (the host above all) hears who arrives and who goes home (QA-COOP-14)
  game.events.on('player:join', (e) => {
    if (e.player === game.net.localId) return;
    const nm = cleanName(e.name ?? '', '') || avatarName(e.player) || 'A friend';
    game.ui?.toast(`${nm} has joined the farm.`, { icon: 'ui.icon.players', kind: 'good', ms: 4500 });
    try { game.audio?.sfx('ui.toast', { volume: 0.5, local: true }); } catch { /* optional */ }
  });
  game.events.on('player:leave', (e) => {
    if (e.player === game.net.localId || !sessionOf(game)?.playing) return;
    game.ui?.toast(`${avatarName(e.player) || 'A friend'} went home.`, { icon: 'ui.icon.players', ms: 4000 });
  });
  avatar.onChange((pid) => syncLook(pid));
  game.events.on('state:player', () => syncAllLooks());

  function syncAllLooks(): void {
    const hub = kernelOf(game)?.hub;
    for (const pid of hub?.players() ?? []) syncLook(pid);
  }

  /** The players service bakes looks on every client now (engine/players `looks.ts`); title only fills in without it. */
  function playersLooks(): { spriteOf(p: PlayerId): string; portraitOf(p: PlayerId): string | null } | null {
    if (!game.systems.has('players')) return null;
    const pl = game.systems.get('players') as unknown as { spriteOf?(p: PlayerId): string; portraitOf?(p: PlayerId): string | null };
    return pl.spriteOf && pl.portraitOf ? (pl as { spriteOf(p: PlayerId): string; portraitOf(p: PlayerId): string | null }) : null;
  }

  function syncLook(pid: PlayerId): void {
    if (playersLooks()) return;
    let look: CharacterLook | undefined;
    try { look = avatar.of(pid).value.look as CharacterLook; } catch { return; }
    if (!look || typeof look !== 'object' || !Object.keys(look).length) return;
    const key = JSON.stringify(look);
    if (baked.get(pid) === key || !canAddSprites(game.sprites)) return;
    baked.set(pid, key);
    const sid = playerSpriteId(pid), por = sid.replace(/^char\./, 'portrait.');
    const out: BakedSprite[] = [];
    try { out.push(bakeCharacter(look, sid)); sprites.set(pid, sid); } catch (err) { game.debug.log('title', 'bake failed', err); }
    try { out.push(bakePortrait(look, por)); portraits.set(pid, por); } catch { /* no portrait */ }
    if (out.length) game.sprites.add(out);
  }

  /** Point player entities at their baked sheets (cosmetic, every client, every frame). */
  function applySprites(): void {
    const w = game.world;
    if (!w || !sprites.size || playersLooks()) return;
    let maps;
    try { maps = w.loaded(); } catch { return; }
    for (const m of maps) for (const e of m.entities) {
      if (e.kind !== 'player') continue;
      const owner = e.data?.owner as string | undefined;
      const sid = owner ? sprites.get(owner) : undefined;
      if (sid && e.sprite !== sid) e.sprite = sid;
    }
  }

  // ------------------------------------------------------------------------------------------ bubbles HUD
  game.ui?.hud.add({
    id: 'title.bubbles', order: 40, hideInMenus: false,
    visible: () => bubbles.size > 0,
    draw(f) {
      const r = game.renderer, w = game.world;
      if (!r || !w) return;
      for (const [pid, b] of bubbles) {
        b.t += f.dt;
        if (b.t > (b.text ? 3.5 : 2.4)) { bubbles.delete(pid); continue; }
        const e = findAvatar(game, pid);
        if (!e) continue;
        const pop = Math.min(1, b.t / 0.18), fade = Math.min(1, ((b.text ? 3.5 : 2.4) - b.t) / 0.4);
        const p = r.worldToUi(e.x, e.y - 34 - Math.sin(Math.min(1, b.t * 3) * Math.PI) * 2);
        if (b.emote) f.sprite(`ui.emote.${b.emote}`, Math.round(p.x - 7), Math.round(p.y - 15 + (1 - pop) * 4), { alpha: fade });
        if (b.text) {
          const tw = f.measure(b.text).w + 10;
          const br = R(p.x - tw / 2, p.y - 16 - (b.emote ? 16 : 0), tw, 15);
          f.panel(br, 'tooltip');
          f.text(b.text, br.x + br.w / 2, br.y + 3, { color: 'ink.0', align: 'center', alpha: fade });
        }
      }
    },
  });

  // ------------------------------------------------------------------------------------------ the co-op page
  function drawPanel(f: UiFrame, a: Rect): void {
    const net = game.net;
    const k = kernelOf(game);
    const t = k?.net as unknown as { getTransport?(): { room?: string | null } } | undefined;
    const code = room?.room ?? t?.getTransport?.()?.room ?? null;
    let y = a.y;
    const bh = f.touch ? 20 : 16;
    if (net.mode === 'solo') {
      f.text('{b}Playing alone{/b}', a.x, y, { color: 'ink.0' });
      f.text('Open this farm to up to three friends. They join with a 4-letter code from the title screen, or with your invite link.', a.x, y + 13, { color: 'ink.1', wrap: a.w - 4 });
      y += 13 + f.measure('x\nx\nx', { wrap: a.w }).h + 4;
      if (net.isAuthority && f.button('coop.host', R(a.x, y, 140, bh), 'Open to friends', { icon: 'ui.icon.players' })) void api.host();
      if (netError) f.text(netError, a.x, y + bh + 4, { color: 'vermilion.2', wrap: a.w - 4 });
    } else {
      const host = net.mode === 'host';
      // how the players are connected: straight to each other (src/net/direct.ts) or through the relay
      const direct = (t?.getTransport?.() as { stats?: () => { direct?: number } } | undefined)?.stats?.().direct ?? 0;
      const others = net.peers.length;
      const path = !others ? '' : direct >= others ? '  •  direct connection' : direct ? `  •  ${direct} of ${others} direct` : '  •  through the relay';
      f.text((host ? '{b}Hosting{/b}  •  share this code' : '{b}Visiting{/b}  •  room') + path, a.x, y, { color: 'ink.0' });
      y += 12;
      if (code) {
        f.text(code, a.x, y, { font: 'title', color: 'vermilion.2', scale: 2 });
        const cw = f.measure(code, { font: 'title' }).w * 2 + 10;
        const url = room?.url ?? inviteLink(pageBase().origin, pageBase().path, code);
        if (f.button('coop.copy', R(a.x + cw, y + 2, 92, bh), copied > game.now ? 'Copied!' : 'Copy invite', { icon: 'ui.icon.mail', tip: url })) {
          void (async () => { const ok = (await shareLink('Lantern & Loam', url)) || (await copyText(url)); if (ok) copied = game.now + 2; })();
        }
        f.text(url, a.x + cw, y + bh + 5, { font: 'small', color: 'ink.1' });
        y += 36;
      }
      if (host) { f.text(HOSTED_RELAY ? 'Friends open this same page, choose Play Together, then Join, and type the code. Or send them the link.' : 'Same Wi-Fi? Friends open the Network address the host’s game server printed, then type the code.', a.x, y, { font: 'small', color: 'ink.1', wrap: a.w - 4 }); y += 16; }
      // players
      const list = [{ id: net.localId, name: avatarName(net.localId), ping: 0, me: true }, ...net.peers.map((p) => ({ id: p.id, name: avatarName(p.id) || p.name, ping: p.ping, me: false }))];
      const rowH = 26;
      list.slice(0, 4).forEach((p, i) => {
        const r = R(a.x, y + i * (rowH + 2), Math.min(a.w, 260), rowH);
        f.panel(r, 'slot');
        const por = portraits.get(p.id);
        if (por && game.sprites?.has(por)) {
          f.draw.pushClip(r.x + 2, r.y + 2, 22, 22);
          f.draw.sprite(game.sprites.frame(por, 0), r.x - 10, r.y - 6, { topLeft: true });
          f.draw.popClip();
        } else f.sprite('ui.icon.players', r.x + 6, r.y + 7);
        f.text(`${p.name || 'Farmer'}${p.me ? ' (you)' : ''}`, r.x + 30, r.y + 4, { color: 'ink.0' });
        f.text(p.me ? (host ? 'host' : 'this device') : `${Math.round(p.ping)} ms`, r.x + 30, r.y + 15, { font: 'small', color: p.ping > 250 ? 'vermilion.2' : 'ink.1' });
      });
      y += Math.min(4, list.length) * (rowH + 2) + 4;
      const leave = host ? 'Close the room' : 'Leave';
      if (f.button('coop.leave', R(a.x, Math.min(y, a.y + a.h - bh), 120, bh), leave, { icon: 'ui.close', tip: host ? 'Guests go home; you keep playing' : 'Return to the title screen' })) {
        if (host) { try { net.leave(); } catch { /* */ } room = null; }
        else void quitToTitle(game, false);
      }
    }
    // emotes row + the full wheel (emotes and quick chat) for touch and pad players
    const ey = a.y + a.h - (f.touch ? 22 : 18);
    const es = f.touch ? 20 : 16;
    EMOTES.slice(0, 6).forEach((id, i) => {
      if (f.button(`coop.e.${id}`, R(a.x + a.w - 6 * (es + 2) + i * (es + 2), ey, es, es), '', { icon: `ui.emote.${id}`, tip: id })) api.emote(id);
    });
    if (net.mode !== 'solo') {
      const wr = R(a.x + a.w - 6 * (es + 2) - 64, ey, 60, es);
      if (f.button('coop.wheel', wr, 'Chat…', { icon: 'ui.icon.emote', tip: f.touch ? 'Emotes and quick chat' : `Emotes and quick chat (${emoteKey()})` })) void game.ui.open(EMOTE_SCREEN);
    }
  }

  /** The key bound to `emote` for hints (rebindable; "Y" by default). */
  function emoteKey(): string {
    if (game.input.mode === 'gamepad') return 'pad';
    let k: string | undefined;
    try { k = game.input.bindings().emote?.find((c) => c.startsWith('Key') || c.startsWith('Digit')); } catch { /* no bindings */ }
    return k ? keyName(k) : 'Y';
  }

  function avatarName(pid: PlayerId): string {
    try { return avatar.of(pid).value.name; } catch { return ''; }
  }

  // in-game co-op screen (host flow) + emote wheel
  const coopScreen: UiScreen = {
    id: COOP_SCREEN, modal: true, dim: true,
    draw(f) {
      const s = f.safe;
      const r = R(s.x + (s.w - 300) / 2, s.y + (s.h - 190) / 2, 300, 190);
      f.panel(r, 'panel');
      f.text('{b}Play Together{/b}', r.x + 10, r.y + 8, { font: 'title', color: 'ink.0' });
      f.closeButton?.(R(r.x + r.w - 20, r.y + 6, 14, 14));
      drawPanel(f, R(r.x + 10, r.y + 28, r.w - 20, r.h - 36));
    },
  };
  const emoteScreen: UiScreen = {
    id: EMOTE_SCREEN, modal: true, dim: false,
    draw(f) {
      const s = f.safe;
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      const rad = f.touch ? 58 : 50, bs = f.touch ? 24 : 20;
      f.draw.rect(0, 0, f.w, f.h, colour(f, 'ink.0', 0.25 * Math.min(1, f.age / 0.15)));
      EMOTES.forEach((id, i) => {
        const ang = -Math.PI / 2 + (i / EMOTES.length) * Math.PI * 2;
        const k = Math.min(1, f.age / 0.18);
        const r = R(cx + Math.cos(ang) * rad * k - bs / 2, cy + Math.sin(ang) * rad * k - bs / 2, bs, bs);
        if (f.button(`em.${id}`, r, '', { icon: `ui.emote.${id}`, tip: id })) { api.emote(id); f.close(); }
      });
      if (f.age < 0.05) f.focus(`em.${EMOTES[0]}`);
      // quick chat column
      const pw = 96, ph = f.touch ? 18 : 15;
      PHRASES.forEach((p, i) => {
        const r = R(s.x + s.w - pw - 6, s.y + 12 + i * (ph + 3), pw, ph);
        if (f.button(`qc.${i}`, r, p)) { api.say(i); f.close(); }
      });
      f.text('Emotes', cx, cy - 4, { color: 'paper.4', align: 'center', outline: 'ink.0' });
    },
  };
  game.ui?.register(coopScreen);
  game.ui?.register(emoteScreen);

  // touch: a small emote button while connected
  game.ui?.hud.add({
    id: 'title.emote.btn', order: 45,
    visible: () => game.net.mode !== 'solo' && !!sessionOf(game)?.playing,
    draw(f) {
      const sz = f.touch ? 22 : 16;
      const r = R(f.w - sz - 4, Math.round(f.h * 0.42), sz, sz);
      if (f.button('emote.btn', r, '', { icon: 'ui.icon.emote', tip: f.touch ? 'Emotes and quick chat' : `Emotes (${emoteKey()})` })) void game.ui.open(EMOTE_SCREEN);
    },
  });

  // menu tab
  if (game.systems.has('menu')) {
    try {
      const menu = (game.systems as unknown as { get(id: string): MenuApi }).get('menu');
      menu.registerTab({ id: 'coop', title: 'Together', icon: 'ui.icon.players', order: 85, draw: (f: UiFrame, area: Rect) => drawPanel(f, area), badge: () => game.net.peers.length });
    } catch (e) { game.debug.log('title', 'menu tab failed', e); }
  }

  const api: CoopApi & { tick(dt: number): void } = {
    emote(id) { emoteAction({ emote: id }).catch(() => { /* rate limited */ }); },
    say(i) { emoteAction({ phrase: i }).catch(() => { /* rate limited */ }); },
    pronouns(pid) { try { return PRONOUN_SETS[asPronoun(profile.of(pid).value.pronoun)]; } catch { return PRONOUN_SETS.they; } },
    spriteOf: (pid) => { const pl = playersLooks(); if (pl) { const s = pl.spriteOf(pid); return s.startsWith('char.player.') ? s : null; } return sprites.get(pid) ?? null; },
    portraitOf: (pid) => { const pl = playersLooks(); return pl ? pl.portraitOf(pid) : portraits.get(pid) ?? null; },
    setPending(p) { pending = p; },
    openPanel() { void game.ui?.open(COOP_SCREEN); },
    async host() {
      netError = null;
      try { room = await hostRoom(game, avatarName(game.net.localId)); return room; }
      catch (e) { netError = readableNetError(e); return null; }
    },
    drawPanel,
    tick() {
      applySprites();
      const s = sessionOf(game);
      if (!s?.playing || !game.ui || game.ui.blocking) return;
      // Only the dedicated `emote` binding (Y / rebindable) opens the wheel. `chat` is bound to Enter too, the reflex
      // "confirm" key after a summary or a dialogue, so it never pops the wheel in play (QA-COOP-16). Touch: the
      // emote button (HUD, while connected) and the co-op page.
      if (game.input.pressed('emote')) { game.input.consume('emote'); void game.ui.open(EMOTE_SCREEN); }
    },
  };
  return api;
}

function findAvatar(game: Game, pid: PlayerId) {
  try {
    for (const m of game.world.loaded()) for (const e of m.entities) if (e.kind === 'player' && e.data?.owner === pid) return e;
  } catch { /* no world */ }
  return null;
}
