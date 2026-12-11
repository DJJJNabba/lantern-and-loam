/**
 * The awakening scene of a Warden (lore.md §4.1 "the awakening sequence"), built as a cutscene step list so it is
 * local theatre: dusk falls, sound thins, the lantern's heart catches, light blooms across the ground, the Warden
 * arrives in its own way, regards the player, speaks (or does not), the boon is shown, spirit motes rise. The single
 * committed outcome is `{ do: 'call', id: 'rite.relight' }` (idempotent on the authority).
 */
import type { CutsceneStep } from '@/core/apis';
import type { CutsceneDef } from '@/core/apis';
import type { RiteDef } from '@/core/schema/story';
import type { RGB } from '@/core/types';
import type { WardenInfo } from './wardens';

export interface AwakenCtx {
  rite: RiteDef;
  warden: WardenInfo;
  /** Lantern anchor (footprint bottom-centre) in world px, and its light height. */
  x: number; y: number; lightDy: number;
  /** Local player position (feet). */
  px: number; py: number;
  /** The boon spot on this map, if any (`boon.<rite>`). */
  boon: { x: number; y: number } | null;
  /** Lantern accent colour. */
  color: RGB;
  /** Width of the Warden's sprite (px), to stand it clear of the lantern. */
  wardenW?: number;
}

/** Where the Warden appears, and how it enters. */
function arrival(c: AwakenCtx, wx: number, wy: number, flip: boolean): CutsceneStep[] {
  const w = c.warden;
  const sheet = w.sheet;
  const base = { do: 'actor', id: 'warden', sheet, flip, lit: false, shadow: 'none', layer: 'sorted', light: { radius: 100, color: c.color, intensity: 0.55, dy: -26 } };
  const motes: CutsceneStep = { do: 'fx', preset: 'spirit', at: { x: wx, y: wy - 20 }, repeat: 6, every: 0.25 };
  switch (w.arrival) {
    case 'drop': // Pekoe drops out of the mist from above
      return [
        { do: 'fx', preset: 'leaves', at: { x: wx, y: wy }, repeat: 4, every: 0.2, z: 60 },
        { ...base, at: { x: wx, y: wy }, z: 90, alpha: 0 },
        { do: 'together', steps: [{ do: 'actor', id: 'warden', alpha: 0.95, z: 0, s: 1.4, ease: 'out' }, motes] },
        { do: 'camera', shake: 1, s: 0.2 },
      ];
    case 'perch': // Russet on the lantern hat, then down
      return [
        { do: 'sfx', id: ['rite.fox', 'chime.gust'] },
        { ...base, at: { x: c.x, y: c.y + 1 }, z: -c.lightDy + 10, alpha: 0 },
        { do: 'actor', id: 'warden', alpha: 0.95, s: 1.6 },
        { do: 'wait', s: 0.8 },
        { do: 'together', steps: [{ do: 'actor', id: 'warden', at: { x: wx, y: wy }, z: 0, s: 0.7, ease: 'in' }, { do: 'fx', preset: 'leaves', at: { x: wx, y: wy }, repeat: 3, every: 0.2 }] },
      ];
    case 'appear': // Sill: there all along, seen first as a shimmer
      return [
        { do: 'fx', preset: 'ripple', at: { x: wx, y: wy }, repeat: 3, every: 0.5 },
        { ...base, at: { x: wx, y: wy }, alpha: 0 },
        { do: 'actor', id: 'warden', alpha: 0.95, s: 3, ease: 'in' },
        { do: 'fx', preset: 'ripple', at: { x: wx, y: wy } },
      ];
    case 'descend': // Tuft: hoofprints leap down from the cloud
      return [
        { do: 'sfx', id: ['rite.bell', 'chime.gust'] },
        { do: 'fx', preset: 'spirit', at: { x: wx + 40, y: wy - 60 }, count: 6 },
        { do: 'wait', s: 0.4 },
        { do: 'fx', preset: 'spirit', at: { x: wx + 20, y: wy - 30 }, count: 6 },
        { do: 'wait', s: 0.4 },
        { ...base, at: { x: wx, y: wy }, z: 50, alpha: 0 },
        { do: 'actor', id: 'warden', alpha: 0.95, z: 0, s: 1.1, ease: 'out' },
        { do: 'fx', preset: 'snow_puff', at: { x: wx, y: wy } },
      ];
    case 'unfold': // Vesper opens out of the dark above the arch
      return [
        { do: 'fx', preset: 'firefly_burst', at: { x: wx, y: wy - 30 }, repeat: 3, every: 0.4 },
        { ...base, at: { x: wx, y: wy }, z: 36, alpha: 0, scale: 0.4, bob: 2 },
        { do: 'actor', id: 'warden', alpha: 0.95, scale: 1, z: 18, s: 2.4, ease: 'out' },
        motes,
      ];
    case 'emerge': // Dolm: three thumps, then out of the rock
      return [
        { do: 'camera', shake: 2, s: 0.25 }, { do: 'sfx', id: ['rite.thump', 'tool.pick'], pitch: 0.5 }, { do: 'wait', s: 0.6 },
        { do: 'camera', shake: 2, s: 0.25 }, { do: 'sfx', id: ['rite.thump', 'tool.pick'], pitch: 0.5 }, { do: 'wait', s: 0.6 },
        { do: 'camera', shake: 3, s: 0.3 }, { do: 'sfx', id: ['rite.thump', 'tool.pick.break'], pitch: 0.5 },
        { ...base, at: { x: wx + (flip ? -20 : 20), y: wy }, alpha: 0 },
        { do: 'together', steps: [{ do: 'actor', id: 'warden', at: { x: wx, y: wy }, alpha: 0.95, s: 1.6 }, { do: 'fx', preset: 'stone', at: { x: wx, y: wy }, repeat: 4, every: 0.3 }] },
      ];
    case 'steam': // Oben rises out of the water, shaking off glowing drops
    case 'snow': // Hush: the snowbank was its back
    case 'rise': // Brumble pushes up out of the earth
    default: {
      const fx = w.arrivalFx;
      return [
        { do: 'together', steps: [{ do: 'camera', shake: 1.2, s: 1.2 }, { do: 'fx', preset: fx, at: { x: wx, y: wy }, repeat: 5, every: 0.22 }] },
        { ...base, at: { x: wx, y: wy }, z: -6, alpha: 0, scale: 0.92 },
        { do: 'together', steps: [{ do: 'actor', id: 'warden', alpha: 0.95, z: 0, scale: 1, s: 2.2, ease: 'out' }, motes] },
        { do: 'fx', preset: w.arrival === 'steam' ? 'splash' : fx, at: { x: wx, y: wy } },
      ];
    }
  }
}

/** Build the awakening scene for one rite. */
export function awakeningScene(c: AwakenCtx): CutsceneDef {
  const w = c.warden;
  const lx = c.x, ly = c.y, heart = { x: lx, y: ly + c.lightDy };
  // the Warden appears beside the lantern, on the side away from the player, facing them
  const side = c.px <= lx ? 1 : -1;
  const wx = lx + side * (22 + (c.wardenW ?? 80) / 2), wy = ly + 12;
  const flip = side < 0; // sprites face left by default
  const mid = { x: wx + (c.px - wx) * 0.4, y: wy + (c.py - wy) * 0.4 - 16 };
  const steps: CutsceneStep[] = [
    { do: 'rite.theatre', rite: c.rite.id, lit: false },
    { do: 'actor', id: 'me', player: true },
    { do: 'face', actor: 'me', toward: { x: lx, y: ly } },
    // 2. silence: wind drops, sound thins, mist thickens around the lantern
    {
      do: 'together', steps: [
        { do: 'camera', pan: { x: lx, y: ly }, s: 2.2 },
        { do: 'atmosphere', preset: 'hush', s: 3.5 },
        { do: 'ambience', layers: { 'night.hush': 0.4 }, fade: 3 },
        { do: 'music', id: null, fade: 3 },
        { do: 'fx', preset: 'mist_puff', at: { x: lx, y: ly }, repeat: 4, every: 0.6 },
      ],
    },
    { do: 'wait', s: 0.8 },
    // 3. the heart catches by itself: a tiny flame that grows, then the panes bloom into a halo
    { do: 'sfx', id: ['rite.kindle', 'lantern.light'], at: heart },
    { do: 'light', id: 'flame', at: heart, color: [1, 0.78, 0.45], radius: 10, intensity: 0.6, flicker: 0.3, s: 0.6 },
    { do: 'fx', preset: 'ember', at: { x: lx, y: ly }, z: -c.lightDy, count: 4 },
    { do: 'light', id: 'flame', radius: 26, intensity: 1, s: 1.4 },
    { do: 'rite.theatre', rite: c.rite.id, lit: true },
    { do: 'light', id: 'flame', off: true, s: 0.4, wait: false },
    {
      do: 'together', steps: [
        { do: 'light', id: 'bloom', at: { x: lx, y: ly + 6 }, color: c.color, radius: 210, intensity: 0.95, s: 2.6 },
        { do: 'sfx', id: ['rite.bloom', 'chime.gust'] },
        { do: 'fx', preset: 'spirit', at: { x: lx, y: ly }, count: 14, speed: 2.2 },
        { do: 'fx', preset: 'glow_motes', at: { x: lx, y: ly }, repeat: 3, every: 0.5 },
      ],
    },
    { do: 'light', id: 'bloom', radius: 140, intensity: 0.55, s: 1.8, wait: false },
    { do: 'wait', s: 0.6 },
    // 4. arrival
    { do: 'camera', pan: { x: (lx + wx) / 2, y: ly }, s: 1.2, wait: false },
    { do: 'together', steps: [{ do: 'sfx', id: [`warden.${c.rite.id}`, 'rite.bloom'] }, { do: 'music', id: 'warden', fade: 2.5 }] },
    ...arrival(c, wx, wy, flip),
    // 5. it regards the player for a long beat
    { do: 'face', actor: 'me', toward: { x: wx, y: wy } },
    { do: 'camera', pan: mid, s: 1.8 },
    { do: 'wait', s: 1.6 },
    ...(w.lines.length ? [{ do: 'whisper', text: w.lines }] : [{ do: 'actor', id: 'warden', z: 4, s: 0.25 }, { do: 'camera', shake: 1.5, s: 0.2 }, { do: 'actor', id: 'warden', z: 0, s: 0.2 }, { do: 'wait', s: 1.2 }]),
    // 6. the boon
    ...boonSteps(c, w),
    // motes drift up, the Warden settles into a softer glow
    { do: 'together', steps: [
      { do: 'fx', preset: 'spirit', at: { x: wx, y: wy - 24 }, repeat: 8, every: 0.3 },
      { do: 'actor', id: 'warden', alpha: 0.7, s: 3 },
      { do: 'camera', pan: mid, s: 1.5 },
    ] },
    // the result is committed once, for everyone (idempotent on the authority)
    { do: 'call', id: 'rite.relight', args: { rite: c.rite.id } },
    { do: 'commit' },
    { do: 'together', steps: [
      { do: 'actor', id: 'warden', alpha: 0, z: 10, s: 2.4 },
      { do: 'light', id: 'bloom', off: true, s: 2.4 },
      { do: 'atmosphere', clear: true, s: 2.6, wait: true },
    ] },
    { do: 'card', title: `${c.rite.name} burns again`, text: 'Light kept.', s: 2.2 },
  ];
  return { id: `rite.awaken.${c.rite.id}`, steps };
}

function boonSteps(c: AwakenCtx, w: WardenInfo): CutsceneStep[] {
  const text = c.rite.boon && c.rite.boon !== w.boonTitle ? c.rite.boon : '';
  if (c.boon) {
    return [
      { do: 'camera', pan: c.boon, s: 2.4 },
      { do: 'together', steps: [
        { do: 'light', id: 'boon', at: c.boon, color: c.color, radius: 120, intensity: 1, s: 2 },
        { do: 'fx', preset: 'spirit', at: c.boon, repeat: 6, every: 0.35, count: 10 },
        { do: 'sfx', id: ['rite.boon', 'quest.done'] },
      ] },
      { do: 'card', title: w.boonTitle, text, s: 3.2 },
      { do: 'light', id: 'boon', off: true, s: 1.5, wait: false },
    ];
  }
  return [
    { do: 'sfx', id: ['rite.boon', 'quest.done'] },
    { do: 'card', title: w.boonTitle, text, s: 3.6 },
  ];
}
