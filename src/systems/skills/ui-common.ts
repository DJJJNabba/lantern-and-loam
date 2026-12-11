/** Small drawing helpers shared by the Skills tab, the level-up banner and the perk chooser. */
import type { Game } from '@/core/game';
import type { RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';

/** Icon candidates per skill (first sprite that exists wins; else a lettered chip). */
const ICONS: Record<string, string[]> = {
  farming: ['item.radish', 'item.hoe_worn', 'ui.icon.leaf'],
  foraging: ['item.fiddlehead', 'item.wood', 'ui.icon.leaf'],
  fishing: ['ui.icon.fish', 'item.fishing_rod_worn'],
  delving: ['item.copper_ore', 'ui.icon.hammer'],
  combat: ['ui.icon.sword', 'item.weapon_rusty_blade'],
  teacraft: ['item.tea_leaf', 'ui.icon.leaf'],
};
/** Accent ramp per skill (palette row names). */
export const SKILL_ACCENT: Record<string, string> = {
  farming: 'leaf', foraging: 'moss', fishing: 'water', delving: 'copper', combat: 'vermilion', teacraft: 'tea',
};

export function skillIcon(game: Game, skill: string): string | null {
  for (const id of ICONS[skill] ?? []) if (game.sprites?.has(id)) return id;
  return null;
}

/** Icon candidates for each perk card. */
const PERK_ICONS: Record<string, string[]> = {
  'farming.5a': ['item.cabbage', 'item.radish'], 'farming.5b': ['item.hen_egg', 'item.milk', 'item.egg'],
  'farming.10a': ['item.pickles', 'item.honey'], 'farming.10b': ['item.bamboo_flume', 'item.rice'],
  'foraging.5a': ['item.fiddlehead'], 'foraging.5b': ['item.hardwood', 'item.wood'],
  'foraging.10a': ['item.mistcap', 'item.dewcap', 'ui.icon.leaf'], 'foraging.10b': ['item.tapper', 'item.maple_syrup'],
  'fishing.5a': ['item.loach', 'ui.icon.fish'], 'fishing.5b': ['item.fish_trap'],
  'fishing.10a': ['item.cork_float', 'item.silk_leader'], 'fishing.10b': ['item.red_cord_knot', 'ui.icon.star'],
  'delving.5a': ['item.copper_ore'], 'delving.5b': ['item.stone', 'ui.icon.hammer'],
  'delving.10a': ['item.furnace', 'item.copper_bar'], 'delving.10b': ['item.charm_stair_compass', 'ui.icon.map'],
  'combat.5a': ['ui.icon.hammer'], 'combat.5b': ['ui.icon.sword'],
  'combat.10a': ['item.hat_crab_helm', 'ui.icon.health'], 'combat.10b': ['item.charm_ember_heart', 'ui.icon.lantern'],
  'teacraft.5a': ['item.green_tea', 'item.tea_leaf'], 'teacraft.5b': ['item.brewed_green_tea', 'item.tea_table'],
  'teacraft.10a': ['item.tea_leaf_first_flush', 'item.tea_leaf'], 'teacraft.10b': ['ui.icon.lantern'],
};
export function perkIcon(game: Game, perk: string): string | null {
  for (const id of PERK_ICONS[perk] ?? []) if (game.sprites?.has(id)) return id;
  return null;
}

export function drawSkillIcon(f: UiFrame, game: Game, skill: string, x: number, y: number, scale = 1): void {
  const id = skillIcon(game, skill);
  if (id) { f.sprite(id, x, y, { scale }); return; }
  f.draw.rect(x, y, 12 * scale, 12 * scale, col(game, `${SKILL_ACCENT[skill] ?? 'paper'}.2`));
  f.text((skill[0] ?? '?').toUpperCase(), x + 6 * scale, y + 2 * scale, { align: 'center', color: 'paper.4' });
}

export function col(game: Game, name: string, alpha = 1): RGBA {
  try { const c = game.ui.color(name); return [c[0], c[1], c[2], c[3] * alpha]; } catch { return [0.5, 0.5, 0.5, alpha]; }
}

/** Row spans [x0, x1] of the 10×6 leaf lens (outline) and its body. */
const LEAF_OUT: [number, number][] = [[3, 6], [1, 8], [0, 9], [0, 9], [1, 8], [3, 6]];
const LEAF_IN: [number, number][] = [[4, 5], [2, 7], [1, 8], [1, 8], [2, 7], [4, 5]];

/**
 * A tea leaf pip (10×6) drawn from rects: filled = the skill's colour with a pale midrib, `fill` 0..1 fills from the
 * stem, empty = paper. Used for the ten level pips of a skill.
 */
export function leafPip(f: UiFrame, game: Game, x: number, y: number, fill: number, accent = 'tea'): void {
  const d = f.draw;
  const ink = col(game, 'ink.0', 0.8);
  LEAF_OUT.forEach(([a, b], r) => d.rect(x + a, y + r, b - a + 1, 1, ink));
  const body = col(game, 'paper.2');
  LEAF_IN.forEach(([a, b], r) => { if (r > 0 && r < 5) d.rect(x + a, y + r, b - a + 1, 1, body); });
  if (fill <= 0) return;
  const w = Math.max(1, Math.round(8 * Math.min(1, fill)));
  const c = col(game, fill >= 1 ? `${accent}.2` : `${accent}.3`, fill >= 1 ? 1 : 0.85);
  d.pushClip(x + 1, y, w, 6);
  LEAF_IN.forEach(([a, b], r) => { if (r > 0 && r < 5) d.rect(x + a, y + r, b - a + 1, 1, c); });
  if (fill >= 1) { d.rect(x + 2, y + 2, 6, 1, col(game, 'paper.4', 0.5)); d.rect(x + 1, y + 1, 2, 1, col(game, 'paper.4', 0.35)); }
  d.popClip();
}

/** Ten leaves on a sprig: the level pips. `level` filled, `frac` of the next one. */
export function leafSprig(f: UiFrame, game: Game, x: number, y: number, level: number, frac: number, accent = 'tea', pitch = 12): void {
  f.draw.rect(x - 2, y + 3, pitch * 10, 1, col(game, 'wood.2', 0.7));
  for (let i = 0; i < 10; i++) {
    const fill = i < level ? 1 : i === level ? frac * 0.999 : 0;
    const lx = x + i * pitch, ly = y + (i % 2 ? 1 : -1);
    leafPip(f, game, lx, ly, fill, accent);
    if (i === 4 || i === 9) f.draw.rect(lx + 4, ly - 2, 2, 2, col(game, 'amber.3', i < level ? 1 : 0.35));
  }
}

export function clip(f: UiFrame, s: string, w: number, font = 'small'): string {
  if (f.measure(s, { font }).w <= w) return s;
  let t = s;
  while (t.length > 1 && f.measure(`${t}…`, { font }).w > w) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export function sfx(game: Game, id: string, pitch = 1, volume = 1): void {
  try { game.audio?.sfx(id, { local: true, pitch, volume }); } catch { /* audio optional */ }
}

export function reduceMotion(game: Game): boolean {
  try { return !!game.settings.get<boolean>('reduceMotion', false); } catch { return false; }
}
