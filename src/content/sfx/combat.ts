import type { SfxDef, SfxLayer } from '@/core/schema/audio';
import { arp, burst, note, noise, plip, swish, thump, tone, vox } from './_helpers';
import { mixSfx } from './_mix';

/**
 * The Hollow Stair: weapons, hits, the player's body, monster voices by family, projectiles, telegraphs, bosses,
 * floor features and hazards. Positional (pass { x, y, mapId }) except player-only cues (heartbeat, hurt).
 *
 * Monster voices: `monster.<family>.<state>`, family = earthy | wet | lantern | crystal | ember | dream,
 * state = idle (quiet, throttled) | alert (noticed you) | windup (the telegraph: readable, rising) | attack | die.
 * Suggested family per biome: root_cellars earthy, drip_galleries wet, lantern_vaults lantern, mistglass_seams
 * crystal, ember_roots ember, sleeping_deep dream.
 */
const C: Pick<SfxDef, 'tags'> = { tags: ['combat'] };
type Fam = 'earthy' | 'wet' | 'lantern' | 'crystal' | 'ember' | 'dream';

/** Per-family building blocks: a "voice" layer stack at a given base pitch and length. */
const VOICE: Record<Fam, (f: number, len: number, g: number) => SfxLayer[]> = {
  earthy: (f, len, g) => [
    vox(f, 420, { a: 0.03, d: 0.06, s: 0.7, h: len, r: 0.1 }, g, { vibrato: { rate: 13, depth: 40 }, drive: 0.25 }),
    noise('brown', { type: 'lowpass', freq: 500 }, { a: 0.03, d: len + 0.1 }, g * 0.6),
  ],
  wet: (f, len, g) => [
    tone('sine', f * 2, { a: 0.01, d: 0.05, s: 0.6, h: len, r: 0.08 }, g, { vibrato: { rate: 17, depth: 120 }, filter: { type: 'lowpass', freq: 1400 } }),
    plip(f * 2.5, len * 0.3, g * 0.5, 1.8, 0.05), plip(f * 3, len * 0.8, g * 0.4, 1.8, 0.05),
  ],
  lantern: (f, len, g) => [
    noise('pink', { type: 'bandpass', freq: f * 4, q: 1.2 }, { a: 0.04, d: 0.05, s: 0.7, h: len, r: 0.12 }, g * 0.8),
    tone('triangle', f * 2, { a: 0.04, d: 0.05, s: 0.5, h: len, r: 0.12 }, g * 0.35, { vibrato: { rate: 7, depth: 30 }, filter: { type: 'lowpass', freq: 1600 } }),
  ],
  crystal: (f, len, g) => [
    tone('sine', f * 4, { a: 0.003, d: len + 0.2 }, g * 0.5, { fm: { ratio: 3.5, index: 1.2, decay: 0.15 } }),
    tone('sine', f * 6.02, { a: 0.003, d: len + 0.1 }, g * 0.2, { fm: { ratio: 2.1, index: 0.6, decay: 0.1 } }),
  ],
  ember: (f, len, g) => [
    noise('brown', { type: 'lowpass', freq: 700 }, { a: 0.03, d: 0.05, s: 0.7, h: len, r: 0.12 }, g, { drive: 0.3 }),
    vox(f, 520, { a: 0.03, d: 0.06, s: 0.5, h: len, r: 0.1 }, g * 0.4, { drive: 0.3 }),
    burst('pink', 2600, 1.5, 0.01, g * 0.25, len * 0.5, 0.0015, { drive: 0.4 }),
  ],
  dream: (f, len, g) => [
    tone('triangle', f * 2, { a: 0.08, d: 0.1, s: 0.7, h: len, r: 0.25 }, g * 0.5, { vibrato: { rate: 4, depth: 20 }, filter: { type: 'lowpass', freq: 1500 } }),
    tone('sine', f * 3, { a: 0.12, d: 0.1, s: 0.5, h: len, r: 0.3 }, g * 0.25, { detune: 8 }),
  ],
};
const BASE: Record<Fam, number> = { earthy: 110, wet: 220, lantern: 300, crystal: 330, ember: 90, dream: 220 };
const SPARK: Record<Fam, string> = { earthy: 'A5', wet: 'B5', lantern: 'F#6', crystal: 'B6', ember: 'D6', dream: 'E6' };

function family(fam: Fam): SfxDef[] {
  const v = VOICE[fam], f = BASE[fam];
  const extra = fam === 'dream' || fam === 'crystal' ? { echo: { time: 0.14, feedback: 0.2, mix: 0.18 } } : {};
  return [
    { id: `monster.${fam}.idle`, gain: 0.4, priority: 0, throttle: 600, maxVoices: 2, vary: { pitch: 2, gain: 0.2 }, reverb: 0.25, ...C, layers: v(f, 0.12, 0.35) },
    { id: `monster.${fam}.alert`, gain: 0.5, priority: 1, throttle: 300, maxVoices: 2, vary: { pitch: 1.5 }, reverb: 0.2, ...C, ...extra,
      layers: v(f * 1.2, 0.1, 0.45).map((L) => (L.kind === 'osc' ? { ...L, sweep: { ratio: 1.5, time: 0.15 } } : L)) },
    {
      // the telegraph: a rising crescendo that must read clearly over everything
      id: `monster.${fam}.windup`, gain: 0.55, priority: 2, throttle: 200, maxVoices: 3, vary: { pitch: 0.8 }, reverb: 0.15, ...C,
      layers: [
        ...v(f, 0.35, 0.45).map((L) => (L.kind === 'osc' ? { ...L, sweep: { ratio: 1.6, time: 0.45 } } : L)),
        swish(400, 1800, 0.45, 0.25, 0, 1.4, { a: 0.35, d: 0.12 }),
      ],
    },
    {
      id: `monster.${fam}.attack`, gain: 0.6, priority: 2, throttle: 120, maxVoices: 3, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1, ...C,
      layers: [...v(f * 0.9, 0.05, 0.4), swish(1800, 600, 0.12, 0.4, 0, 1.3, { a: 0.01, d: 0.12 }), thump(180, 80, 0.1, 0.35)],
    },
    {
      id: `monster.${fam}.die`, gain: 0.55, priority: 2, vary: { pitch: 1.5 }, reverb: 0.25, ...C, ...extra,
      layers: [
        ...v(f, 0.2, 0.35).map((L) => (L.kind === 'osc' ? { ...L, sweep: { ratio: 0.4, time: 0.35 } } : L)),
        swish(2000, 400, 0.3, 0.3, 0, 1, { a: 0.01, d: 0.3 }),
        note('mallet', SPARK[fam], 0.25, 0.2), note('bell', SPARK[fam], 0.33, 0.06),
      ],
    },
  ];
}

export default mixSfx([
  // ------------------------------------------------------------------ original ids
  { id: 'combat.swing', gain: 0.9, vary: { pitch: 2, gain: 0.1 }, reverb: 0.04, ...C, layers: [swish(800, 2800, 0.12, 1.25, 0, 1.6, { a: 0.035, d: 0.1 })] },
  {
    id: 'combat.hit', gain: 0.55, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.08, ...C,
    layers: [thump(230, 80, 0.09, 0.6), burst('pink', 1200, 0.8, 0.05, 0.45, 0, 0.0015, { drive: 0.4 }), burst('pink', 3600, 1.2, 0.015, 0.12, 0, 0.0015)],
  },
  {
    id: 'combat.hurt', gain: 0.6, priority: 3, vary: { pitch: 0.8 }, reverb: 0.08, ...C,
    layers: [tone('triangle', 540, { a: 0.003, d: 0.18 }, 0.45, { sweep: { to: 290, time: 0.15 }, filter: { type: 'lowpass', freq: 1800 } }), burst('pink', 900, 1, 0.08, 0.3, 0, 0.002)],
  },
  {
    id: 'monster.die', gain: 0.6, vary: { pitch: 1.5 }, reverb: 0.2, ...C,
    layers: [
      tone('sine', 620, { a: 0.003, d: 0.3 }, 0.4, { sweep: { to: 120, time: 0.3 } }),
      noise('pink', { type: 'bandpass', freq: 2200, to: 400, time: 0.25, q: 1 }, { a: 0.01, d: 0.25 }, 0.4),
      note('mallet', 'E6', 0.22, 0.2), note('mallet', 'B6', 0.3, 0.14),
    ],
  },
  // ------------------------------------------------------------------ swings per weapon type (ItemDef weapon.type)
  { id: 'weapon.blade', gain: 0.85, vary: { pitch: 2, gain: 0.1 }, reverb: 0.04, ...C, layers: [swish(1000, 3400, 0.11, 1.1, 0, 1.8, { a: 0.03, d: 0.09 }), tone('sine', 1900, { a: 0.02, d: 0.08 }, 0.03, { sweep: { to: 2600, time: 0.08 } })] },
  { id: 'weapon.staff', gain: 0.9, vary: { pitch: 2, gain: 0.1 }, reverb: 0.05, ...C, layers: [swish(350, 1100, 0.2, 1.1, 0, 1.2, { a: 0.07, d: 0.16 }), burst('brown', 400, 0.8, 0.15, 0.3, 0.03, 0.06)] },
  { id: 'weapon.sickle', gain: 0.85, vary: { pitch: 2.5, gain: 0.1 }, reverb: 0.04, ...C, layers: [swish(1600, 4000, 0.08, 1, 0, 2, { a: 0.02, d: 0.07 })] },
  {
    id: 'weapon.mallet', gain: 0.95, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.05, ...C,
    layers: [swish(250, 800, 0.26, 1.2, 0, 1.1, { a: 0.12, d: 0.15 }), noise('brown', { type: 'lowpass', freq: 500 }, { a: 0.1, d: 0.18 }, 0.4)],
  },
  { id: 'weapon.fist', gain: 0.75, vary: { pitch: 2, gain: 0.1 }, reverb: 0.03, ...C, layers: [swish(600, 1400, 0.07, 0.9, 0, 1.4, { a: 0.015, d: 0.06 })] },
  // ------------------------------------------------------------------ hits by surface
  { id: 'hit.flesh', gain: 0.6, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.06, ...C, layers: [thump(200, 75, 0.1, 0.65), burst('pink', 900, 0.8, 0.06, 0.4, 0, 0.0015, { drive: 0.3 }), burst('brown', 600, 1, 0.05, 0.3, 0.005)] },
  {
    // shells and carapaces: a hollow clack with a short ring
    id: 'hit.shell', gain: 0.6, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1, ...C,
    layers: [note('perc', 'tok', 0, 0.5), tone('sine', 760, { a: 0.0015, d: 0.12 }, 0.25, { fm: { ratio: 1.7, index: 1, decay: 0.05 } }), thump(170, 90, 0.07, 0.4), burst('pink', 2400, 2, 0.02, 0.2, 0, 0.001)],
  },
  {
    // stone golems and cairns: a heavy clank, deeper than the pickaxe
    id: 'hit.stone', gain: 0.6, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.15, ...C,
    layers: [tone('sine', 820, { a: 0.0015, d: 0.14 }, 0.25, { fm: { ratio: 2.71, index: 1.6, decay: 0.05 } }), thump(140, 70, 0.1, 0.55), burst('pink', 1800, 1.4, 0.04, 0.35, 0, 0.0015, { drive: 0.2 })],
  },
  {
    // wisps and ghosts: the blade passes through a cold shimmer
    id: 'hit.ghost', gain: 0.55, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.35, ...C,
    layers: [swish(3000, 900, 0.25, 0.35, 0, 1.3, { a: 0.005, d: 0.25 }), tone('sine', 880, { a: 0.005, d: 0.3 }, 0.18, { sweep: { ratio: 0.7, time: 0.3 }, vibrato: { rate: 9, depth: 40 } }), note({ type: 'bell', decay: 0.8 }, 'B5', 0.02, 0.08)],
  },
  {
    // a critical hit: an extra bright accent on top of the surface hit
    id: 'hit.crit', gain: 0.6, priority: 2, vary: { pitch: 1 }, reverb: 0.15, ...C,
    layers: [thump(260, 70, 0.14, 0.55), burst('pink', 1400, 0.8, 0.07, 0.45, 0, 0.0015, { drive: 0.4 }), note('bell', 'A6', 0.01, 0.16), note('mallet', 'D7', 0.03, 0.12)],
  },
  // ------------------------------------------------------------------ the player's body
  { id: 'player.hurt', gain: 0.6, priority: 3, vary: { pitch: 0.8 }, reverb: 0.08, ...C, layers: [tone('triangle', 520, { a: 0.003, d: 0.18 }, 0.4, { sweep: { to: 280, time: 0.15 }, filter: { type: 'lowpass', freq: 1600 } }), thump(180, 80, 0.1, 0.4), burst('pink', 900, 1, 0.08, 0.28, 0, 0.002)] },
  { id: 'player.dodge', gain: 0.75, priority: 2, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.04, ...C, layers: [swish(500, 1600, 0.16, 0.8, 0, 1, { a: 0.03, d: 0.13 }), burst('brown', 700, 0.8, 0.05, 0.25, 0.14, 0.004)] },
  {
    // low health: a soft "lub-dub" (callers loop it about once a second while health < 25 %)
    id: 'player.heartbeat', gain: 0.7, priority: 3, throttle: 500, maxVoices: 1, reverb: 0.02, ...C,
    layers: [thump(70, 45, 0.12, 0.6), thump(62, 42, 0.1, 0.45, 0.18)],
  },
  {
    id: 'player.faint', gain: 0.55, priority: 3, reverb: 0.35, duck: { amount: 0.85, hold: 1.2 }, tags: ['stinger'],
    layers: [thump(120, 40, 0.4, 0.6), swish(1800, 300, 1, 0.3, 0, 1, { a: 0.05, d: 1 }), ...arp('mallet', ['A5', 'E5', 'D5', 'A4'], 0.22, 0.2, { gain: 0.32 }), note({ type: 'pad', attack: 0.3, release: 1.5 }, 'D3', 0.2, 0.25, { dur: 1 })],
  },
  // ------------------------------------------------------------------ monster families
  ...family('earthy'), ...family('wet'), ...family('lantern'), ...family('crystal'), ...family('ember'), ...family('dream'),
  // ------------------------------------------------------------------ projectiles and telegraphs
  { id: 'projectile.launch', gain: 0.55, throttle: 80, vary: { pitch: 2, gain: 0.1 }, reverb: 0.1, ...C, layers: [tone('sine', 300, { a: 0.004, d: 0.1 }, 0.35, { sweep: { to: 700, time: 0.08 } }), swish(800, 2400, 0.12, 0.35, 0, 1.4, { a: 0.01, d: 0.12 })] },
  { id: 'projectile.impact', gain: 0.55, throttle: 60, vary: { pitch: 2, gain: 0.1 }, reverb: 0.1, ...C, layers: [thump(200, 90, 0.08, 0.45), burst('pink', 1400, 1, 0.08, 0.35, 0, 0.0015), plip(600, 0.02, 0.12, 0.6)] },
  {
    // the Bell Hermit's expanding sound ring
    id: 'projectile.ring', gain: 0.5, throttle: 300, reverb: 0.4, ...C,
    layers: [note({ type: 'bell', decay: 1.8, bright: 0.2 }, 'D4', 0, 0.4), tone('sine', 'D4', { a: 0.02, d: 0.1, s: 0.6, h: 0.6, r: 0.6 }, 0.12, { vibrato: { rate: 6, depth: 30 } })],
  },
  {
    // a lobbed projectile's landing marker: a soft warning tick (repeat to count in)
    id: 'telegraph.tick', gain: 0.45, priority: 2, throttle: 90, reverb: 0.06, ...C,
    layers: [note({ type: 'wood', decay: 0.06 }, 'E5', 0, 0.45), tone('sine', 1320, { a: 0.002, d: 0.04 }, 0.1)],
  },
  {
    // a longer "something is coming" swell for big attacks
    id: 'telegraph.warn', gain: 0.5, priority: 2, throttle: 300, reverb: 0.15, ...C,
    layers: [swish(300, 2000, 0.6, 0.35, 0, 1.5, { a: 0.5, d: 0.12 }), tone('triangle', 220, { a: 0.5, d: 0.15 }, 0.15, { sweep: { to: 440, time: 0.6 }, filter: { type: 'lowpass', freq: 1200 } })],
  },
  // ------------------------------------------------------------------ bosses
  {
    id: 'boss.intro', gain: 0.6, priority: 3, maxVoices: 1, reverb: 0.5, duck: { amount: 0.9, hold: 1.5 }, ...C,
    layers: [
      thump(80, 40, 0.6, 0.6), note('perc', 'dum', 0, 0.5), note('perc', 'dum', 0.5, 0.45), note('perc', 'dum', 0.85, 0.5),
      swish(200, 1400, 1.2, 0.3, 0.2, 1, { a: 1, d: 0.3 }),
      note({ type: 'bell', decay: 4, bright: 0.2 }, 'D3', 1.2, 0.4), note({ type: 'pad', attack: 0.4, release: 1.5 }, 'D3', 1.2, 0.25, { dur: 1 }),
      note({ type: 'pad', attack: 0.4, release: 1.5 }, 'F3', 1.2, 0.2, { dur: 1 }), note({ type: 'pad', attack: 0.4, release: 1.5 }, 'A3', 1.2, 0.18, { dur: 1 }),
    ],
  },
  {
    id: 'boss.phase', gain: 0.6, priority: 3, maxVoices: 1, reverb: 0.45, duck: { amount: 0.6, hold: 0.8 }, ...C,
    layers: [swish(2400, 300, 0.7, 0.4, 0, 1, { a: 0.02, d: 0.7 }), thump(110, 45, 0.5, 0.55, 0.05), note({ type: 'bell', decay: 3, bright: 0.3 }, 'C4', 0.05, 0.3), note({ type: 'bell', decay: 3, bright: 0.3 }, 'F#4', 0.05, 0.2)],
  },
  {
    // the boss is calmed / defeated: tension releases into D major
    id: 'boss.defeat', gain: 0.55, priority: 3, maxVoices: 1, reverb: 0.5, duck: { amount: 0.95, hold: 2 }, tags: ['combat', 'stinger'],
    layers: [
      thump(140, 40, 0.6, 0.5), swish(400, 3200, 1.2, 0.25, 0, 1, { a: 0.3, d: 1 }),
      ...arp('pluck', ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'], 0.09, 0.5, { gain: 0.32 }),
      note({ type: 'pad', attack: 0.5, release: 2 }, 'D4', 0.5, 0.24, { dur: 1.6 }), note({ type: 'pad', attack: 0.5, release: 2 }, 'A4', 0.5, 0.2, { dur: 1.6 }),
      note({ type: 'pad', attack: 0.5, release: 2 }, 'F#5', 0.5, 0.14, { dur: 1.6 }), note({ type: 'bell', decay: 3 }, 'D7', 1.05, 0.12),
    ],
  },
  // ------------------------------------------------------------------ ids used by src/systems/combat
  {
    // a boss notices you (arena intro, positional): low swelling roar + tolling bell
    id: 'combat.boss', gain: 0.55, priority: 3, maxVoices: 1, reverb: 0.45, duck: { amount: 0.5, hold: 0.8 }, ...C,
    layers: [
      tone('saw', 'A1', { a: 0.2, d: 0.2, s: 0.7, h: 0.4, r: 0.6 }, 0.35, { unison: 3, spread: 14, filter: { type: 'lowpass', freq: 380 }, vibrato: { rate: 5, depth: 20 } }),
      note('perc', 'dum', 0, 0.5), note({ type: 'bell', decay: 3, bright: 0.2 }, 'D4', 0.35, 0.3), note({ type: 'bell', decay: 3, bright: 0.2 }, 'G#4', 0.35, 0.12),
    ],
  },
  {
    // a moth's bell-chime during its swoop telegraph (re-triggered 4x a second)
    id: 'combat.chime', gain: 0.4, priority: 2, throttle: 120, maxVoices: 3, vary: { pitch: 0.3 }, reverb: 0.35, ...C,
    layers: [note({ type: 'bell', decay: 0.9, bright: 0.4 }, 'A6', 0, 0.3), tone('sine', 1760, { a: 0.004, d: 0.12 }, 0.06)],
  },
  {
    id: 'combat.crit', gain: 0.6, priority: 2, vary: { pitch: 1 }, reverb: 0.15, ...C,
    layers: [thump(260, 70, 0.14, 0.55), burst('pink', 1400, 0.8, 0.07, 0.45, 0, 0.0015, { drive: 0.4 }), note('bell', 'A6', 0.01, 0.16), note('mallet', 'D7', 0.03, 0.12)],
  },
  { id: 'combat.dodge', gain: 0.75, priority: 2, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.04, ...C, layers: [swish(500, 1600, 0.16, 0.8, 0, 1, { a: 0.03, d: 0.13 }), burst('brown', 700, 0.8, 0.05, 0.25, 0.14, 0.004)] },
  {
    // grapple/hook: the line whips out and bites
    id: 'combat.hook', gain: 0.55, priority: 2, vary: { pitch: 1 }, reverb: 0.1, ...C,
    layers: [swish(2400, 700, 0.18, 0.5, 0, 2, { a: 0.005, d: 0.18 }), tone('sine', 1300, { a: 0.002, d: 0.12 }, 0.12, { at: 0.17, fm: { ratio: 2.7, index: 1.2, decay: 0.05 } }), thump(200, 110, 0.06, 0.3, 0.17)],
  },
  { id: 'combat.shot', gain: 0.55, throttle: 80, vary: { pitch: 2, gain: 0.1 }, reverb: 0.1, ...C, layers: [tone('triangle', 520, { a: 0.004, d: 0.09 }, 0.4, { sweep: { to: 880, time: 0.08 } }), swish(900, 2600, 0.1, 0.3, 0, 1.4, { a: 0.01, d: 0.1 })] },
  {
    // a charged mallet slam into the ground (callers lower pitch with charge)
    id: 'combat.slam', gain: 0.7, priority: 2, vary: { pitch: 1 }, reverb: 0.2, ...C,
    layers: [thump(120, 40, 0.3, 0.75), burst('brown', 900, 0.7, 0.22, 0.55, 0, 0.002), burst('pink', 1800, 1, 0.1, 0.25, 0.01, 0.002, { rate: 0.5 }), thump(70, 40, 0.3, 0.3, 0.05)],
  },
  {
    // the fight is won (local fanfare after a boss is calmed)
    id: 'combat.victory', gain: 0.55, priority: 3, maxVoices: 1, reverb: 0.45, duck: { amount: 0.85, hold: 1.5 }, tags: ['combat', 'stinger'],
    layers: [
      ...arp('pluck', ['D5', 'F#5', 'A5', 'D6'], 0.1, 0, { gain: 0.36 }),
      note({ type: 'pad', attack: 0.3, release: 1.4 }, 'D4', 0.3, 0.22, { dur: 1 }), note({ type: 'pad', attack: 0.3, release: 1.4 }, 'A4', 0.3, 0.18, { dur: 1 }),
      note({ type: 'bell', decay: 2.5 }, 'F#6', 0.45, 0.14), note({ type: 'bell', decay: 2.5 }, 'D7', 0.6, 0.08),
    ],
  },
  // ------------------------------------------------------------------ floors and features
  { id: 'depths.stairs', gain: 0.5, priority: 3, reverb: 0.45, echo: { time: 0.2, feedback: 0.3, mix: 0.25 }, tags: ['world', 'depths'], layers: [...arp('mallet', ['A5', 'D6', 'E6', 'A6'], 0.07, 0, { gain: 0.32 }), swish(800, 2600, 0.3, 0.12, 0, 1, { a: 0.1, d: 0.2 })] },
  { id: 'depths.ladder', gain: 0.55, reverb: 0.3, tags: ['world', 'depths'], layers: [0, 0.15, 0.3, 0.45].map((at, i) => note({ type: 'wood', decay: 0.1 }, ['D4', 'E4', 'F#4', 'A4'][i], at, 0.38)) },
  { id: 'depths.descend', gain: 0.55, priority: 2, reverb: 0.5, tags: ['world', 'depths'], layers: [swish(1600, 250, 0.8, 0.4, 0, 1, { a: 0.1, d: 0.7 }), thump(90, 45, 0.4, 0.35, 0.5)] },
  {
    // a waypoint lantern lit (the elevator of the Stair)
    id: 'depths.waypoint', gain: 0.55, priority: 3, reverb: 0.45, duck: { amount: 0.4, hold: 0.5 }, tags: ['world', 'depths'],
    layers: [noise('pink', { type: 'bandpass', freq: 350, to: 1300, time: 0.3, q: 0.9 }, { a: 0.05, d: 0.35 }, 0.35), ...arp('bell', ['D5', 'A5', 'D6'], 0.12, 0.15, { gain: 0.25 }), note({ type: 'pad', attack: 0.3, release: 1 }, 'D4', 0.15, 0.2, { dur: 0.6 })],
  },
  {
    id: 'depths.chest', gain: 0.6, priority: 3, reverb: 0.35, duck: { amount: 0.5 }, tags: ['world', 'depths'],
    layers: [note('perc', 'tok', 0, 0.5), tone('saw', 160, { a: 0.04, d: 0.08, s: 0.5, h: 0.12, r: 0.1 }, 0.14, { at: 0.04, sweep: { to: 210, time: 0.25 }, vibrato: { rate: 21, depth: 30 }, filter: { type: 'bandpass', freq: 1000, q: 5 } }),
      ...arp('bell', ['D6', 'F#6', 'A6', 'D7'], 0.07, 0.24, { gain: 0.2 })],
  },
  // ------------------------------------------------------------------ hazards
  { id: 'hazard.drip', gain: 0.5, throttle: 150, vary: { pitch: 4, gain: 0.2 }, reverb: 0.6, tags: ['world', 'depths'], layers: [plip(1300, 0, 0.45, 1.8, 0.05)] },
  { id: 'hazard.rumble', gain: 0.6, priority: 2, maxVoices: 2, vary: { pitch: 2, gain: 0.15 }, reverb: 0.3, tags: ['world', 'depths'], layers: [noise('brown', { type: 'lowpass', freq: 220 }, { a: 0.3, d: 0.2, s: 0.8, h: 0.8, r: 0.8 }, 0.7), burst('brown', 900, 1, 0.3, 0.2, 0.4, 0.05, { rate: 0.4 }), thump(60, 40, 0.6, 0.25, 0.2)] },
  { id: 'hazard.steam', gain: 0.5, throttle: 300, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.15, tags: ['world', 'depths'], layers: [noise('pink', { type: 'bandpass', freq: 2400, to: 3200, time: 0.5, q: 0.6 }, { a: 0.03, d: 0.1, s: 0.7, h: 0.5, r: 0.4 }, 0.35), thump(120, 70, 0.1, 0.2)] },
  {
    id: 'hazard.ember', gain: 0.5, throttle: 120, vary: { pitch: 3, gain: 0.2 }, reverb: 0.12, tags: ['world', 'depths'],
    layers: [burst('pink', 2600, 1.6, 0.012, 0.3, 0, 0.0015, { drive: 0.5 }), { ...burst('pink', 3100, 1.6, 0.01, 0.22, 0.05, 0.0015, { drive: 0.5 }), chance: 0.7 }, thump(300, 120, 0.04, 0.15)],
  },
] satisfies SfxDef[]);
