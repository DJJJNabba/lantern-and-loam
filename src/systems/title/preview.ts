/**
 * Live preview sprites for the character creator / join screen: bakes the edited look into `char.title.preview` and
 * `portrait.title.preview` (debounced; each bake is ~30-60 ms plus an atlas re-pack).
 */
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import { bakeCharacter } from '@/art/characters/rig';
import { canAddSprites } from '@/art/characters/register';
import { bakePortrait } from '@/art/portraits/player';
import { lookKey, toLook, type LookState } from './look-editor';

export const PREVIEW_CHAR = 'char.title.preview';
export const PREVIEW_PORTRAIT = 'portrait.title.preview';
const DIRS = ['down', 'left', 'up', 'right'] as const;

export class LookPreview {
  private key = '';
  private want = '';
  private wantState: LookState | null = null;
  private since = 0;
  /** Seconds since the last bake (portrait smiles for a moment after a change). */
  changed = 99;
  t = 0;

  constructor(private readonly game: Game) {}

  /** Request a bake of this look (cheap to call every frame). */
  request(s: LookState): void {
    const k = lookKey(s);
    if (k === this.want) return;
    this.want = k; this.wantState = s; this.since = 0;
  }

  update(dt: number): void {
    this.t += dt; this.since += dt; this.changed += dt;
    if (this.wantState && this.want !== this.key && (this.since > 0.12 || !this.key)) {
      const look = toLook(this.wantState);
      const out: BakedSprite[] = [];
      try { out.push(bakeCharacter(look, PREVIEW_CHAR)); } catch { /* keep the old one */ }
      try { out.push(bakePortrait(look, PREVIEW_PORTRAIT)); } catch { /* keep the old one */ }
      if (out.length && canAddSprites(this.game.sprites)) this.game.sprites.add(out);
      if (this.key) this.changed = 0;
      this.key = this.want;
    }
  }

  get ready(): boolean { return !!this.key && !!this.game.sprites?.has(PREVIEW_CHAR); }

  /** Walking sprite at `scale`, turning through all four directions. (x, y) = top-left of a 24x32 cell * scale. */
  drawWalker(f: UiFrame, x: number, y: number, scale: number, turn = 1.8): string {
    const dir = DIRS[Math.floor(this.t / turn) % 4];
    const id = this.ready ? PREVIEW_CHAR : this.game.sprites?.has('char.player') ? 'char.player' : PREVIEW_CHAR;
    const fr = this.game.sprites?.animFrame(id, `walk.${dir}`, this.t);
    if (fr) f.draw.sprite(fr, x, y, { scale, topLeft: true });
    return dir;
  }

  drawPortrait(f: UiFrame, x: number, y: number): void {
    const id = this.game.sprites?.has(PREVIEW_PORTRAIT) ? PREVIEW_PORTRAIT : 'portrait.player';
    const emo = this.changed < 1.2 ? 'happy' : Math.floor(this.t / 5) % 4 === 3 ? 'blush' : 'neutral';
    const fr = this.game.sprites?.animFrame(id, emo, 0);
    if (fr) f.draw.sprite(fr, x, y, { topLeft: true });
  }
}
