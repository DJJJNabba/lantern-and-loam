/**
 * Avatar look sync (cosmetic, EVERY client): bakes `char.player.<id>` + `portrait.player.<id>` from the replicated
 * public `avatar.look` of every known player — local and remote — on join, on look change, and again after a
 * quit-to-title + re-entry. One bake per frame at most (a bake is ~30 ms + an atlas re-pack), local player first.
 * Missing runtime sprite support (tests, previews) falls back to `char.player` / `portrait.player`.
 * While the title system still bakes the same ids itself, its fresh bake is adopted instead of baking twice.
 */
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import type { CharacterLook } from '@/core/schema/npc';
import type { PlayerId } from '@/core/types';
import { bakeCharacter } from '@/art/characters/rig';
import { canAddSprites, playerSpriteId } from '@/art/characters/register';
import { bakePortrait } from '@/art/portraits/player';
import { playerSheet } from './anim';
import type { PlayersService } from './service';

interface TitleLike { spriteOf?(pid: PlayerId): string | null; portraitOf?(pid: PlayerId): string | null }

export class LookSync {
  private readonly keys = new Map<PlayerId, string>();
  private readonly sprites = new Map<PlayerId, string>();
  private readonly portraits = new Map<PlayerId, string>();
  private readonly dirty = new Set<PlayerId>();
  /** Bakes performed by this service (tests / debug). */
  bakes = 0;

  constructor(private readonly svc: PlayersService) {
    const game = svc.game;
    svc.avatarStore.onChange((pid, _v, paths) => {
      if (paths.some((p) => p.length === 0 || p[0] === 'look')) this.dirty.add(pid);
    });
    game.events.on('state:player', (e) => { if (e.joined) this.dirty.add(e.player); });
    game.events.on('session:start', () => this.markAll());
    game.events.on('game:ready', () => this.markAll());
    // Sprites survive in the store, but the next session may load other looks under the same ids: re-bake.
    game.events.on('session:end', () => { this.keys.clear(); this.dirty.clear(); });
  }

  private get game(): Game { return this.svc.game; }

  markAll(): void { for (const pid of this.svc.playerIds()) this.dirty.add(pid); }

  /** Body sheet of a player: the baked look if available, else the default farmer. */
  spriteOf(pid: PlayerId): string {
    const s = this.sprites.get(pid);
    const store = (this.game as Partial<Game>).sprites;
    if (s && store?.has(s)) return s;
    return playerSheet(store);
  }

  /** Portrait sprite id of a player (`portrait.player.<id>`, else the default `portrait.player`), or null. */
  portraitOf(pid: PlayerId): string | null {
    const store = (this.game as Partial<Game>).sprites;
    const s = this.portraits.get(pid);
    if (s && store?.has(s)) return s;
    try { return store?.has('portrait.player') ? 'portrait.player' : null; } catch { return null; }
  }

  /** Bake at most one dirty look (call every frame). */
  update(): void {
    if (!this.dirty.size) return;
    const local = this.svc.localId();
    const pid = this.dirty.has(local) ? local : this.dirty.values().next().value as PlayerId;
    this.dirty.delete(pid);
    try { this.sync(pid); } catch (e) { this.svc.log('look sync failed', pid, e); }
  }

  /** Bake now (tests, or after a known change). Returns the body sprite id used. */
  sync(pid: PlayerId): string {
    const game = this.game;
    let look: CharacterLook | undefined;
    try { look = this.svc.avatarStore.of(pid).value.look as CharacterLook; } catch { look = undefined; }
    if (!look || typeof look !== 'object' || !Object.keys(look).length) return this.spriteOf(pid);
    const key = JSON.stringify(look);
    if (this.keys.get(pid) === key) return this.spriteOf(pid);
    const store = (game as Partial<Game>).sprites;
    if (!canAddSprites(store)) return this.spriteOf(pid);
    this.keys.set(pid, key);
    const sid = playerSpriteId(pid), por = sid.replace(/^char\./, 'portrait.');
    // The title system bakes the same ids on the same change (until it hands this over): adopt its fresh bake.
    const title = this.title();
    const tSprite = title?.spriteOf?.(pid), tPortrait = title?.portraitOf?.(pid);
    if (tSprite && store.has(tSprite)) {
      this.sprites.set(pid, tSprite);
      if (tPortrait && store.has(tPortrait)) this.portraits.set(pid, tPortrait);
      return tSprite;
    }
    const out: BakedSprite[] = [];
    try { out.push(bakeCharacter(look, sid)); } catch (e) { this.svc.log('bake failed', pid, e); }
    try { out.push(bakePortrait(look, por)); } catch { /* portrait optional */ }
    if (!out.length) return this.spriteOf(pid);
    store.add(out);
    this.bakes++;
    if (out.some((b) => b.id === sid)) this.sprites.set(pid, sid);
    if (out.some((b) => b.id === por)) this.portraits.set(pid, por);
    return this.spriteOf(pid);
  }

  private title(): TitleLike | null {
    try { return this.game.systems.has('title') ? (this.game.systems as unknown as { get(id: string): TitleLike }).get('title') : null; } catch { return null; }
  }
}
