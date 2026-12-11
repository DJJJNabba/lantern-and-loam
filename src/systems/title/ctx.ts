/**
 * Shared state of the title screens: navigation between them, the cached save list (+ portraits baked from each
 * save's look), the creator profile, local settings-backed player profile, busy/error banners.
 */
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import type { CharacterLook } from '@/core/schema/npc';
import type { SaveMeta } from '@/core/services';
import type { Json } from '@/core/types';
import { bakePortrait } from '@/art/portraits/player';
import { canAddSprites } from '@/art/characters/register';
import type { Diorama } from './diorama';
import type { Notice } from './farewell';
import { asPronoun, type Pronoun } from './format';
import { DEFAULT_STATE, fromLook, toLook, type LookState } from './look-editor';

export interface SaveEntry { meta: SaveMeta; damaged: boolean; error?: string; look: CharacterLook | null; portrait: string | null }

/** What the player chose in the creator (also remembered in local settings for co-op joins). */
export interface Profile { name: string; farm: string; look: LookState; pronoun: Pronoun }

export const SCREENS = {
  main: 'title.main', create: 'title.create', letter: 'title.letter', load: 'title.load', together: 'title.together',
  settings: 'title.settings',
} as const;

export class TitleCtx {
  saves: SaveEntry[] = [];
  savesLoaded = false;
  /** Short status line shown on the current screen ("Loading…", errors). */
  busy: string | null = null;
  error: string | null = null;
  /** Persistent message after a co-op room ended under a guest (farewell.ts), drawn by the main screen. */
  notice: Notice | null = null;
  /** Open the started session to guests right away (Play Together -> Host -> New farm). */
  hostAfterStart = false;
  /** Last drawn rects of key widgets (UI px), for scripted tests: `__title.ctx.rects['t.join']`. */
  readonly rects: Record<string, { x: number; y: number; w: number; h: number }> = {};
  private loading: Promise<void> | null = null;
  private readonly portraitKeys = new Map<string, string>();

  constructor(readonly game: Game, readonly dio: Diorama) {}

  // -------------------------------------------------------------------------------------------- navigation
  /** Replace the open title screen with another. */
  go(id: string, args?: unknown): void {
    const ui = this.game.ui;
    if (!ui) return;
    for (const s of Object.values(SCREENS)) if (ui.isOpen(s)) ui.close(s);
    this.error = null;
    void ui.open(id, args);
  }

  sfx(id: string, volume?: number): void { try { this.game.audio?.sfx(id, { volume, local: true }); } catch { /* no audio */ } }

  // -------------------------------------------------------------------------------------------- saves
  refreshSaves(): Promise<void> {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      try {
        const metas = await this.game.save.list();
        const out: SaveEntry[] = [];
        const bake: BakedSprite[] = [];
        for (const meta of metas) {
          const m = meta as SaveMeta & { damaged?: boolean; error?: string };
          const e: SaveEntry = { meta, damaged: !!m.damaged, error: m.error, look: null, portrait: null };
          if (!e.damaged) {
            e.look = await this.readLook(meta.slot);
            if (e.look) {
              const id = `portrait.save.${meta.slot.toLowerCase().replace(/[^a-z0-9_]+/g, '_')}`;
              const key = JSON.stringify(e.look);
              if (this.portraitKeys.get(id) !== key) { try { bake.push(bakePortrait(e.look, id)); this.portraitKeys.set(id, key); } catch { /* bad look */ } }
              if (this.portraitKeys.has(id)) e.portrait = id;
            }
          }
          out.push(e);
        }
        if (bake.length && canAddSprites(this.game.sprites)) this.game.sprites.add(bake);
        this.saves = out;
      } catch (e) {
        this.error = `Could not read saves: ${(e as Error)?.message ?? e}`;
      } finally {
        this.savesLoaded = true;
        this.loading = null;
      }
    })();
    return this.loading;
  }

  /** The look stored in a save (session store, else the first player's avatar). */
  private async readLook(slot: string): Promise<CharacterLook | null> {
    try {
      const raw = await this.game.save.exportSlot(slot);
      const f = JSON.parse(raw) as { state?: { shared?: Record<string, { value?: { look?: Json } }>; players?: Record<string, Record<string, { value?: { look?: Json } }>> } };
      const sess = f.state?.shared?.session?.value?.look as CharacterLook | undefined;
      if (sess && typeof sess === 'object' && Object.keys(sess).length) return sess;
      for (const p of Object.values(f.state?.players ?? {})) {
        const l = p.avatar?.value?.look as CharacterLook | undefined;
        if (l && typeof l === 'object' && Object.keys(l).length) return l;
      }
    } catch { /* unreadable: no portrait */ }
    return null;
  }

  /** Most recent loadable save. */
  get latest(): SaveEntry | null { return this.saves.find((s) => !s.damaged) ?? null; }

  // -------------------------------------------------------------------------------------------- profile (local settings)
  loadProfile(): Profile {
    const s = this.game.settings;
    const look = s.get<Json>('player.look', null);
    return {
      name: s.get<string>('player.name', ''),
      farm: s.get<string>('player.farm', ''),
      look: look && typeof look === 'object' ? fromLook(look as CharacterLook) : { ...DEFAULT_STATE },
      pronoun: asPronoun(s.get<string>('player.pronoun', 'they')),
    };
  }

  saveProfile(p: Profile): void {
    const s = this.game.settings;
    s.set('player.name', p.name);
    s.set('player.farm', p.farm);
    s.set('player.look', toLook(p.look) as unknown as Json);
    s.set('player.pronoun', p.pronoun);
  }
}
