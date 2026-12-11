/**
 * Tiny runtime-baked sprites for ambient life (critters on the ground, small birds). They are added to the live sprite
 * store at start (`game.sprites.add`, like player avatars) so no art module has to know about them. Ids: `res.bird`
 * (frames 0 stand, 1 peck, 2 look, 3 wings up, 4 wings down) and `res.critter.<shape>` (2 frames).
 * Butterflies, moths and fireflies reuse the atmosphere's `fx.weather.*` sprites.
 */
import type { BakedSprite } from '@/core/art';
import type { Game } from '@/core/game';
import { asciiSprite, type Legend } from '@/art/kit';
import { local } from './local';

const BUG = (shell: string, hi: string, dark = 'ink.1'): Legend => ({ s: shell, S: hi, h: dark, l: dark, a: dark });

const BEETLE = [
  ['.a.a.', '..h..', 'lsSsl', '.sSs.', 'lsSsl', '.sss.'],
  ['.a.a.', 'l.h.l', '.sSs.', 'lsSsl', '.sSs.', 'l.s.l'],
];
const STAG = [
  ['a...a', '.aha.', 'lsSsl', '.sSs.', 'lsSsl', '.sss.'],
  ['a...a', 'lahal', '.sSs.', 'lsSsl', '.sSs.', 'l.s.l'],
];
const CICADA = [
  ['..h..', 'wshsw', 'wsSsw', 'wsSsw', '.wsw.', '..w..'],
  ['..h..', 'lshsl', 'wsSsw', 'wsSsw', '.wsw.', '..w..'],
];
const MANTIS = [
  ['.h.', 'lhl', 'l.l', '.s.', 'lsl', '.s.', '.S.'],
  ['.h.', '.h.', 'lsl', '.s.', 'lsl', '.s.', '.S.'],
];
const ROUND = [
  ['.hh.', 'sSSs', 'sSsS', '.ss.'],
  ['lhhl', 'sSSs', 'sSsS', 'l..l'],
];
const LOUSE = [
  ['.hh.', 'sSSs', 'ssss', 'sSSs', '.ss.'],
  ['lhhl', 'sSSs', 'lssl', 'sSSs', '.ss.'],
];
const HOPPER = [
  ['a....', '.ash.', 'l.ssS', '.l..l'],
  ['a....', '.ash.', '.lssS', 'l...l'],
];
const STRIDER = [
  ['l.....l', '.l.h.l.', '...s...', '.l.s.l.', 'l.....l'],
  ['.l...l.', 'l..h..l', '...s...', 'l..s..l', '.l...l.'],
];
const DARNER = [
  ['...h...', 'ww.s.ww', '.wwsww.', '...s...', '...s...', '...S...', '...s...'],
  ['...h...', '.w.s.w.', 'wwwswww', '...s...', '...s...', '...S...', '...s...'],
];
const HOVERFLY = [
  ['w...w', '.wsw.', '.sSs.', '..s..'],
  ['.w.w.', 'wwsww', '.sSs.', '..s..'],
];
const WING: Legend = { w: 'mist.3' };

const BIRD = [
  // stand, peck, look, wings up, wings down (side view, facing right)
  ['........', '.....hh.', '....hehk', 't.bbbbh.', '.tbBBbb.', '..bBBb..', '...l.l..'],
  ['........', '........', '........', 't.bbbb..', '.tbBBbbh', '..bBBbhe', '...l.l.k'],
  ['......hh', '.....heh', '....bbbk', 't.bbbb..', '.tbBBb..', '..bBBb..', '...l.l..'],
  ['..ww....', '..www.hh', '...wwhek', 't.bbbbh.', '.tbBBbb.', '..bBBb..', '........'],
  ['........', '.....hh.', '....hehk', 't.bbbbh.', '.tbwwbb.', '..wwww..', '...ww...'],
];

function sources() {
  const bug = (id: string, frames: string[][], legend: Legend) => asciiSprite({ id, frames, legend: { ...WING, ...legend } });
  return [
    asciiSprite({ id: 'res.bird', frames: BIRD, legend: { h: 'earth.2', e: 'ink.0', k: 'straw.2', b: 'earth.3', B: 'paper.2', t: 'earth.1', l: 'earth.1', w: 'earth.2' } }),
    bug('res.critter.jewel', BEETLE, BUG('tea.2', 'sky.2')),
    bug('res.critter.horn', STAG, BUG('ink.2', 'wood.2')),
    bug('res.critter.stag', STAG, BUG('vermilion.1', 'vermilion.3')),
    bug('res.critter.cicada', CICADA, BUG('moss.2', 'moss.4', 'wood.1')),
    bug('res.critter.mantis', MANTIS, BUG('leaf.4', 'leaf.5', 'leaf.2')),
    bug('res.critter.ladybird', ROUND, BUG('vermilion.2', 'ink.1')),
    bug('res.critter.louse', LOUSE, BUG('stone.2', 'stone.4')),
    bug('res.critter.cricket', HOPPER, BUG('wood.2', 'wood.4')),
    bug('res.critter.springtail', HOPPER, BUG('slate.3', 'snow.1', 'slate.1')),
    bug('res.critter.strider', STRIDER, BUG('ink.2', 'stone.3')),
    bug('res.critter.darner', DARNER, BUG('tea.3', 'sky.2')),
    bug('res.critter.skimmer', DARNER, BUG('autumn.3', 'autumn.5')),
    bug('res.critter.hoverfly', HOVERFLY, BUG('straw.3', 'ink.1')),
  ];
}

/** Bake + register the sprites once per client (no-op without a runtime sprite store). */
export function ensureArt(game: Game): void {
  const l = local(game);
  if (l.artDone) return;
  l.artDone = true;
  const store = game.sprites as (typeof game.sprites & { add?: (b: readonly BakedSprite[]) => unknown }) | undefined;
  if (!store?.add) return;
  try {
    const baked = sources().filter((s) => !store.has(s.id)).map((s) => s.bake());
    if (baked.length) store.add(baked);
  } catch (e) { game.debug?.log('resources', 'ambient art bake failed', e); }
}
