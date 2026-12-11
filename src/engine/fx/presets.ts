/**
 * Built-in particle presets. Tuned against the FX gallery (dev/fx). Units: px, seconds, px/s; see preset.ts for the
 * schema. Gameplay code should prefer these ids; register new ones with `game.fx.definePreset(id, def)`.
 *
 * Internal helper presets (used through `with` / `land` / itemFly) are prefixed with nothing special but are
 * listed in HELPER_PRESETS so the gallery can skip them.
 */
import type { PresetDef } from './preset';

const PI = Math.PI;

export const BUILTIN_PRESETS: Record<string, PresetDef> = {
  // ------------------------------------------------------------------ tools: soil
  dirt: {
    sprite: 'fx.clod', count: [7, 9], life: [0.8, 1.1], radius: [0, 3], speed: [20, 46], up: [60, 100], gravity: 340,
    bounce: 0.28, friction: 0.45, size: [0.8, 1.1], rot: [0, PI * 2], spin: [5, 11], alpha: [1, 1, 1, 0],
    layer: 'sorted', with: ['dirt_dust'],
  },
  soil_dry: {
    sprite: 'fx.clod', count: [4, 6], life: [0.45, 0.7], speed: [14, 30], up: [45, 75], gravity: 320, bounce: 0.2,
    size: [0.55, 0.8], rot: [0, PI * 2], spin: [4, 9], alpha: [1, 1, 0], layer: 'sorted', tintSprites: true,
    colors: ['paper.3', 'paper.4'], with: ['dry_dust'],
  },
  water: {
    sprite: 'fx.drop', count: [9, 12], life: [0.5, 0.75], radius: [0, 4], height: [10, 16], speed: [6, 24], up: [10, 40],
    gravity: 380, dieOnLand: true, land: 'water_hit', landCount: [1, 2], size: [0.9, 1.1], flip: false, thin: 0.7,
    alpha: [1], delay: [0, 0.12],
  },
  splash: {
    sprite: 'fx.splash', frames: 'life', count: 1, life: 0.42, speed: 0, alpha: [1, 1, 0.6], layer: 'sorted',
    flip: true, thin: 1, with: ['splash_drops', 'ripple'],
  },
  ripple: {
    sprite: 'fx.ripple', frames: 'life', count: 1, life: 1.0, speed: 0, alpha: [0.9, 0.8, 0], layer: 'detail',
    scale: [0.7, 1.15], flip: false, thin: 1,
  },

  // ------------------------------------------------------------------ tools: plants, wood, stone
  leaves: {
    sprite: 'fx.leaf', frames: 7, count: [6, 9], life: [1.1, 1.6], radius: [0, 8], height: [4, 14], speed: [14, 38],
    up: [15, 40], gravity: 85, drag: 1.7, wobble: [2, 5], wobbleFreq: [0.8, 1.5], rot: [0, PI * 2], spin: [1, 3],
    bounce: 0, friction: 0.2, alpha: [1, 1, 1, 0], layer: 'sorted',
  },
  petals: {
    sprite: 'fx.petal', frames: 6, count: [6, 9], life: [1.1, 1.6], radius: [0, 6], height: [4, 14], speed: [10, 30],
    up: [30, 60], gravity: 60, drag: 1.8, wobble: [3, 6], wobbleFreq: [0.7, 1.3], spin: [1, 4], bounce: 0,
    alpha: [1, 1, 1, 0], layer: 'sorted',
  },
  woodchips: {
    sprite: 'fx.chip', count: [5, 7], life: [0.65, 0.9], height: [4, 10], speed: [26, 56], up: [70, 115], gravity: 380,
    bounce: 0.3, friction: 0.5, rot: [0, PI * 2], spin: [9, 18], alpha: [1, 1, 1, 0], layer: 'sorted', with: ['sawdust'],
  },
  sawdust: {
    shape: 'px', colors: ['wood.4', 'wood.5', 'straw.4'], count: [8, 12], life: [0.35, 0.7], radius: [0, 3], height: [4, 12],
    speed: [12, 36], up: [15, 45], gravity: 120, drag: 2.5, alpha: [1, 0.8, 0], dieOnLand: true,
  },
  stone: {
    sprite: 'fx.shard', count: [5, 7], life: [0.6, 0.85], height: [2, 8], speed: [30, 62], up: [60, 105], gravity: 400,
    bounce: 0.38, friction: 0.55, rot: [0, PI * 2], spin: [8, 16], alpha: [1, 1, 1, 0], layer: 'sorted', with: ['grit'],
  },
  sparks: {
    shape: 'streak', colors: ['amber.4', 'amber.3', 'ember.3'], count: [9, 13], life: [0.18, 0.36], height: [4, 10],
    speed: [70, 130], up: [30, 90], gravity: 320, drag: 1, align: true, layer: 'glow', scale: [1.2, 0.5],
    alpha: [1, 1, 0], light: { radius: 34, color: [1, 0.72, 0.35], intensity: 1.2, seconds: 0.14 },
  },

  // ------------------------------------------------------------------ movement and world
  dust: {
    sprite: 'fx.puff', frames: 'life', count: [2, 3], life: [0.38, 0.5], radius: [0, 2], speed: [6, 14], up: [6, 12],
    gravity: -8, drag: 3, size: [0.45, 0.65], alpha: [0.85, 0.6, 0], tintSprites: true, colors: ['paper.3', 'earth.5'],
    layer: 'sorted', thin: 0.5,
  },
  poof: {
    sprite: 'fx.puff', frames: 'life', count: [7, 9], life: [0.35, 0.55], radius: [2, 5], height: [2, 6], speed: [24, 40],
    up: [6, 16], drag: 4.5, gravity: -6, size: [0.75, 1.05], alpha: [1, 0.85, 0], layer: 'fx',
  },
  smoke: {
    sprite: 'fx.smoke', frames: 'life', count: [3, 4], life: [1.5, 2.1], radius: [0, 2], height: [2, 6], speed: [3, 8],
    angle: 0, spread: PI * 2, up: [12, 18], gravity: -5, drag: 0.4, wobble: [1, 3], wobbleFreq: [0.3, 0.6],
    size: [0.8, 1.1], scale: [0.6, 1, 1.4], alpha: [0, 0.9, 0.65, 0], delay: [0, 0.35], rot: [0, PI * 2], spin: [0.2, 0.6],
    restStill: false,
  },
  steam: {
    sprite: 'fx.puff', frames: 'life', count: [3, 4], life: [0.8, 1.1], radius: [0, 3], height: [2, 4], speed: [2, 6],
    up: [16, 24], gravity: -6, drag: 0.6, wobble: [1, 2], size: [0.55, 0.75], scale: [0.6, 1, 1.3], alpha: [0, 0.75, 0],
    tintSprites: true, colors: ['mist.4', 'snow.3'], delay: [0, 0.3],
  },
  ember: {
    sprite: 'fx.ember', frames: 'life', count: [5, 8], life: [0.9, 1.5], radius: [0, 4], height: [2, 8], speed: [4, 12],
    up: [18, 36], gravity: -14, drag: 0.8, wobble: [1, 3], wobbleFreq: [1, 2], lit: false, alpha: [1, 1, 0.6, 0],
    delay: [0, 0.3],
  },
  glow_motes: {
    shape: 'dot', colors: ['firefly.2', 'amber.4', 'spirit.3'], count: [6, 9], life: [1.6, 2.6], radius: [4, 14],
    height: [4, 20], speed: [2, 8], up: [3, 9], gravity: -1, drag: 0.6, wobble: [2, 5], wobbleFreq: [0.3, 0.7],
    layer: 'glow', alpha: [0, 0.9, 0.9, 0], size: [0.6, 1], delay: [0, 0.6],
  },
  snow_puff: {
    sprite: 'fx.puff', frames: 'life', count: [4, 6], life: [0.45, 0.65], radius: [0, 3], speed: [14, 28], up: [10, 24],
    drag: 3.5, gravity: -4, size: [0.6, 0.85], alpha: [1, 0.8, 0], tintSprites: true, colors: ['snow.3', 'snow.2'],
    with: ['snow_flecks'],
  },
  mist_puff: {
    sprite: 'fx.smoke', frames: 'life', count: [3, 4], life: [1.2, 1.7], radius: [2, 6], height: [0, 4], speed: [6, 12],
    up: [2, 6], drag: 1, gravity: -1, size: [0.8, 1.1], scale: [0.7, 1.2, 1.5], alpha: [0, 0.5, 0.35, 0],
    tintSprites: true, colors: ['mist.4', 'mist.3'], rot: [0, PI * 2], spin: [0.2, 0.5], restStill: false,
  },
  bubble: {
    sprite: 'fx.bubble', frames: 'life', count: [2, 4], life: [0.8, 1.3], radius: [0, 5], speed: [1, 4], up: [8, 14],
    gravity: -5, wobble: [1, 2], wobbleFreq: [1, 2], alpha: [1, 1, 1], delay: [0, 0.5], size: [0.7, 1], flip: false,
  },
  feathers: {
    sprite: 'fx.feather', count: [3, 5], life: [1.3, 1.9], height: [6, 12], speed: [10, 28], up: [30, 55], gravity: 45,
    drag: 2, wobble: [3, 6], wobbleFreq: [0.6, 1.1], rot: [-0.4, 0.4], spin: [0.5, 1.5], bounce: 0, layer: 'sorted',
    alpha: [1, 1, 1, 0],
  },
  seeds: {
    sprite: 'fx.seed', count: [5, 8], life: [0.5, 0.8], height: [6, 10], speed: [12, 30], up: [25, 55], gravity: 320,
    bounce: 0.25, rot: [0, PI * 2], spin: [6, 12], alpha: [1, 1, 1, 0], layer: 'sorted',
  },
  firefly_burst: {
    sprite: 'fx.firefly', frames: 3, count: [8, 12], life: [1.6, 2.6], radius: [0, 6], height: [4, 12], speed: [10, 28],
    up: [8, 26], gravity: -2, drag: 0.9, wobble: [2, 5], wobbleFreq: [0.4, 0.9], lit: false, alpha: [0, 1, 1, 0],
    with: ['firefly_glow'],
  },

  // ------------------------------------------------------------------ rewards and feelings
  sparkle: {
    sprite: 'fx.sparkle', frames: 'life', count: [4, 6], life: [0.45, 0.7], radius: [2, 9], height: [2, 14], speed: [2, 8],
    up: [6, 16], drag: 2, lit: false, delay: [0, 0.25], size: [0.8, 1.15], alpha: [1, 1, 0.7], flip: false,
  },
  stars: {
    sprite: 'fx.star', frames: 'random', count: [5, 7], life: [0.8, 1.0], height: [6, 10], speed: [28, 50], up: [55, 85],
    gravity: 170, drag: 0.6, spin: [3, 6], rot: [0, PI * 2], lit: false, alpha: [1, 1, 1, 0], scale: [0.4, 1.1, 1, 0.8],
    floor: null,
  },
  hearts: {
    sprite: 'fx.heart', count: [3, 4], life: [1.0, 1.4], radius: [3, 9], height: [10, 16], speed: [12, 24], up: [18, 28],
    gravity: -6, drag: 1.4, wobble: [2, 3.5], wobbleFreq: [0.8, 1.2], delay: [0, 0.45], scale: [0.3, 1.15, 1, 1],
    alpha: [1, 1, 1, 0], flip: false, lit: false, thin: 1,
  },
  notes: {
    sprite: 'fx.note', count: [2, 4], life: [1.2, 1.6], radius: [0, 4], height: [12, 18], speed: [8, 14], angle: -0.4,
    spread: 1.2, up: [14, 22], gravity: -3, drag: 0.8, wobble: [2, 4], wobbleFreq: [0.9, 1.4], delay: [0, 0.5],
    scale: [0.3, 1.1, 1, 1], alpha: [1, 1, 1, 0], flip: false, thin: 1,
  },
  coins: {
    sprite: 'fx.coin', frames: 14, count: [4, 6], life: [0.8, 1.0], height: [4, 8], speed: [18, 40], up: [85, 125],
    gravity: 420, bounce: 0.42, friction: 0.6, alpha: [1, 1, 1, 0], layer: 'sorted', flip: false, with: ['sparkle'],
  },
  heal: {
    sprite: 'fx.heal', frames: 'random', count: [4, 6], life: [0.7, 1.0], radius: [3, 9], height: [0, 12], speed: [0, 3],
    up: [18, 28], gravity: -4, drag: 0.5, delay: [0, 0.35], lit: false, alpha: [0, 1, 1, 0], scale: [0.5, 1, 1, 0.8],
    flip: false, with: ['heal_glow'],
  },
  hit: {
    sprite: 'fx.hit', frames: 'life', count: 1, life: 0.2, height: 8, speed: 0, rot: [0, PI * 2], lit: false,
    alpha: [1, 1, 0.5], scale: [0.8, 1.1, 1.2], thin: 1, with: ['hit_bits'],
  },
  crit: {
    sprite: 'fx.crit', frames: 'life', count: 1, life: 0.3, height: 8, speed: 0, rot: [-0.3, 0.3], lit: false,
    alpha: [1, 1, 0.6], scale: [0.7, 1.25, 1.3], thin: 1, with: ['sparks', 'stars'],
    light: { radius: 56, color: [1, 0.85, 0.5], intensity: 1.6, seconds: 0.2 },
  },
  zzz: {
    sprite: 'fx.zzz', frames: 'random', count: 1, life: 2.0, height: 18, speed: [4, 6], angle: -0.5, spread: 0.4,
    up: [8, 11], gravity: -1, wobble: [1.5, 2.5], wobbleFreq: [0.5, 0.7], alpha: [0, 1, 1, 0], scale: [0.5, 1, 1.15],
    flip: false, thin: 1,
  },
  spirit: {
    sprite: 'fx.mote', frames: 'life', count: [7, 10], life: [1.0, 1.6], radius: [3, 12], height: [0, 18], speed: [2, 8],
    up: [6, 16], gravity: -4, drag: 0.6, wobble: [1, 3], wobbleFreq: [0.5, 1.1], lit: false, delay: [0, 0.4],
    alpha: [0, 1, 1, 0], flip: false, with: ['spirit_glow'],
    light: { radius: 48, color: [0.5, 0.9, 0.95], intensity: 0.9, seconds: 0.6 },
  },

  // ------------------------------------------------------------------ helpers (used through with / land / itemFly)
  dirt_dust: {
    sprite: 'fx.puff', frames: 'life', count: [2, 3], life: [0.35, 0.5], radius: [0, 3], speed: [10, 22], up: [4, 10],
    gravity: -6, drag: 4, size: [0.5, 0.7], alpha: [0.7, 0.5, 0], tintSprites: true, colors: ['earth.4', 'earth.5'], thin: 0.5,
  },
  dry_dust: {
    sprite: 'fx.puff', frames: 'life', count: [3, 4], life: [0.45, 0.65], radius: [0, 4], speed: [12, 26], up: [6, 12],
    gravity: -6, drag: 3.5, size: [0.55, 0.8], alpha: [0.8, 0.55, 0], tintSprites: true, colors: ['paper.3', 'earth.5'],
  },
  water_hit: {
    shape: 'px2', colors: ['water.5', 'water.4', 'snow.2'], count: [2, 3], life: [0.2, 0.32], speed: [10, 22], up: [24, 40],
    gravity: 320, dieOnLand: true, alpha: [1, 1, 0], with: ['wet_spot'],
  },
  wet_spot: {
    shape: 'disc', colors: ['earth.1'], count: 1, life: [1.0, 1.3], speed: 0, size: [0.7, 1.1], alpha: [0.55, 0.5, 0],
    layer: 'ground', flip: false, thin: 1, scale: [0.6, 1, 1],
  },
  splash_drops: {
    sprite: 'fx.drop', count: [6, 8], life: [0.4, 0.6], height: [2, 6], speed: [18, 40], up: [60, 95], gravity: 380,
    dieOnLand: true, size: [0.6, 0.9], flip: false, alpha: [1],
  },
  grit: {
    shape: 'px', colors: ['stone.3', 'stone.4', 'stone.2'], count: [6, 9], life: [0.3, 0.55], height: [2, 8],
    speed: [20, 50], up: [30, 70], gravity: 300, drag: 1.5, alpha: [1, 1, 0], dieOnLand: true,
  },
  snow_flecks: {
    shape: 'px', colors: ['snow.3', 'snow.2'], count: [6, 9], life: [0.4, 0.7], height: [2, 8], speed: [10, 30],
    up: [30, 60], gravity: 160, drag: 1.5, alpha: [1, 1, 0], dieOnLand: true,
  },
  hit_bits: {
    shape: 'streak', colors: ['snow.3', 'paper.4'], count: [4, 6], life: [0.12, 0.2], height: 8, speed: [80, 120],
    align: true, drag: 6, lit: false, alpha: [1, 0], scale: [1, 0.6], thin: 1,
  },
  heal_glow: {
    shape: 'ball', colors: ['firefly.1'], count: 1, life: 0.8, height: 8, speed: 0, layer: 'glow', alpha: [0, 0.35, 0],
    scale: [1.5, 3, 3.5], thin: 1, flip: false,
  },
  spirit_glow: {
    shape: 'ball', colors: ['spirit.1'], count: [2, 3], life: [1.0, 1.4], radius: [0, 8], height: [4, 14], speed: [1, 4],
    up: [2, 6], gravity: -1, layer: 'glow', alpha: [0, 0.35, 0], scale: [1.2, 2.5], flip: false,
  },
  firefly_glow: {
    shape: 'ball', colors: ['firefly.0'], count: 1, life: 0.9, height: 8, speed: 0, layer: 'glow', alpha: [0, 0.3, 0],
    scale: [2, 4, 5], thin: 1, flip: false,
  },
  trail: {
    shape: 'dot', colors: ['snow.3', 'straw.4', 'amber.4'], count: 1, life: [0.22, 0.32], speed: [0, 4], drag: 3,
    lit: false, alpha: [0.9, 0.5, 0], scale: [0.9, 0.3], thin: 1,
  },
};

/** Presets that exist to be composed into others (the gallery shows them separately). */
export const HELPER_PRESETS: readonly string[] = [
  'dirt_dust', 'dry_dust', 'water_hit', 'wet_spot', 'splash_drops', 'grit', 'snow_flecks', 'hit_bits', 'heal_glow',
  'spirit_glow', 'firefly_glow', 'trail',
];

