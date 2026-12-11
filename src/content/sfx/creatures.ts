import type { SfxDef } from '@/core/schema/audio';
import { arp, burst, note, noise, plip, swish, thump, tone, vox } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Creatures: livestock (`AnimalDef.sound`), pets, wildlife. Charming synth caricatures rather than recordings:
 * formant blips for voices, soft envelopes, short tails. Positional; throttled so a barn full of hens never piles up.
 */
const A: Pick<SfxDef, 'throttle' | 'maxVoices' | 'tags'> = { throttle: 250, maxVoices: 2, tags: ['world', 'animal'] };

export default mixSfx([
  // ------------------------------------------------------------------ livestock (ids from content/animals)
  {
    // "buk-buk-bacaw", small and round
    id: 'animal.hen', gain: 0.5, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1,
    layers: [
      vox(420, 1100, { a: 0.006, d: 0.05 }, 0.4, { sweep: { ratio: 1.15, time: 0.03 } }),
      vox(430, 1150, { a: 0.006, d: 0.05 }, 0.36, { at: 0.1, sweep: { ratio: 1.15, time: 0.03 } }),
      vox(520, 1300, { a: 0.015, d: 0.05, s: 0.6, h: 0.06, r: 0.06 }, 0.34, { at: 0.26, sweep: { ratio: 0.8, time: 0.15, delay: 0.04 } }),
    ],
  },
  {
    // a soft double quack
    id: 'animal.duck', gain: 0.5, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1,
    sequence: { steps: [0, -1], interval: 0.17, decay: 0.85 },
    layers: [
      tone('saw', 300, { a: 0.01, d: 0.06, s: 0.5, h: 0.04, r: 0.05 }, 0.4, { sweep: { to: 250, time: 0.1 }, drive: 0.15, filter: { type: 'bandpass', freq: 1400, to: 750, time: 0.12, q: 4 } }),
    ],
  },
  {
    // angora rabbit: a hind-foot thump and a little sniff
    id: 'animal.rabbit', gain: 0.6, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.08,
    layers: [thump(95, 50, 0.1, 0.6), burst('brown', 500, 0.8, 0.06, 0.3, 0, 0.002), burst('pink', 3000, 2, 0.02, 0.1, 0.2, 0.004), burst('pink', 3200, 2, 0.02, 0.08, 0.26, 0.004)],
  },
  {
    // goat: a short trembly "maa"
    id: 'animal.goat', gain: 0.45, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.12,
    layers: [
      vox(360, 950, { a: 0.03, d: 0.08, s: 0.7, h: 0.22, r: 0.12 }, 0.45, { sweep: { ratio: 0.9, time: 0.35 }, vibrato: { rate: 7, depth: 60 } }),
      tone('triangle', 360, { a: 0.03, d: 0.08, s: 0.6, h: 0.22, r: 0.12 }, 0.12, { sweep: { ratio: 0.9, time: 0.35 }, vibrato: { rate: 7, depth: 60 }, filter: { type: 'lowpass', freq: 1200 } }),
    ],
  },
  {
    // shaggy cow: a low, mellow "mmm-ooo"
    id: 'animal.cow', gain: 0.55, ...A, throttle: 600, vary: { pitch: 1, gain: 0.1 }, reverb: 0.15,
    layers: [
      tone('saw', 120, { a: 0.12, d: 0.1, s: 0.8, h: 0.45, r: 0.3 }, 0.35, { sweep: { to: 104, time: 0.8, delay: 0.2 }, filter: { type: 'lowpass', freq: 350, to: 900, time: 0.4, q: 2 } }),
      tone('triangle', 120, { a: 0.12, d: 0.1, s: 0.8, h: 0.45, r: 0.3 }, 0.25, { sweep: { to: 104, time: 0.8, delay: 0.2 }, filter: { type: 'lowpass', freq: 500 } }),
    ],
  },
  {
    // the colony: a warm buzz swelling past
    id: 'animal.bees', gain: 0.45, ...A, throttle: 800, vary: { pitch: 1, gain: 0.15 }, reverb: 0.08,
    layers: [
      tone('saw', 210, { a: 0.25, d: 0.1, s: 0.8, h: 0.5, r: 0.4 }, 0.2, { unison: 3, spread: 25, vibrato: { rate: 9, depth: 30 }, filter: { type: 'bandpass', freq: 600, q: 2 } }),
      tone('saw', 320, { a: 0.3, d: 0.1, s: 0.6, h: 0.3, r: 0.4 }, 0.08, { at: 0.2, vibrato: { rate: 11, depth: 25 }, filter: { type: 'bandpass', freq: 900, q: 3 } }),
    ],
  },
  {
    // silk moth: a velvety flutter and a faint glint
    id: 'animal.moth', gain: 0.5, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.2,
    layers: [
      burst('pink', 800, 1.2, 0.025, 0.3, 0, 0.008), burst('pink', 850, 1.2, 0.025, 0.28, 0.06, 0.008), burst('pink', 780, 1.2, 0.025, 0.26, 0.12, 0.008),
      burst('pink', 820, 1.2, 0.025, 0.2, 0.18, 0.008), note({ type: 'bell', decay: 0.8 }, 'B6', 0.1, 0.06),
    ],
  },
  {
    // koi at the surface: a blub and a tiny swirl
    id: 'animal.koi', gain: 0.5, ...A, vary: { pitch: 2, gain: 0.1 }, reverb: 0.15,
    layers: [plip(260, 0, 0.45, 1.8, 0.08), plip(380, 0.12, 0.25, 1.8, 0.06), noise('pink', { type: 'bandpass', freq: 900, to: 500, time: 0.2, q: 1 }, { a: 0.02, d: 0.2 }, 0.15, { at: 0.05 })],
  },
  // ------------------------------------------------------------------ interactions
  {
    // petting / brushing an animal: a fur stroke + a contented chirp
    id: 'animal.pet', gain: 0.5, throttle: 200, vary: { pitch: 1 }, reverb: 0.12, tags: ['world', 'animal'],
    layers: [swish(1400, 2200, 0.25, 0.3, 0, 1, { a: 0.08, d: 0.2 }), note('mallet', 'A5', 0.15, 0.25), note('mallet', 'D6', 0.24, 0.22)],
  },
  {
    // an animal is happy (hearts over its head)
    id: 'animal.happy', gain: 0.45, throttle: 200, vary: { pitch: 0.5 }, reverb: 0.2, priority: 2, tags: ['world', 'animal'],
    layers: [tone('sine', 700, { a: 0.003, d: 0.07 }, 0.25, { sweep: { to: 1100, time: 0.05 } }), ...arp('mallet', ['F#6', 'A6'], 0.07, 0.03, { gain: 0.25 }), note('bell', 'D7', 0.1, 0.05)],
  },
  { id: 'animal.sad', gain: 0.45, throttle: 300, reverb: 0.15, tags: ['world', 'animal'], layers: [...arp('mallet', ['A5', 'E5'], 0.14, 0, { gain: 0.3 }), tone('triangle', 440, { a: 0.05, d: 0.25 }, 0.1, { sweep: { to: 330, time: 0.25 }, filter: { type: 'lowpass', freq: 1200 } })] },
  {
    // munching feed / grazing
    id: 'animal.eat', gain: 0.55, throttle: 300, vary: { pitch: 1.5, gain: 0.15 }, reverb: 0.05, tags: ['world', 'animal'],
    layers: [burst('brown', 1000, 1, 0.05, 0.4, 0, 0.005, { rate: 0.5 }), burst('brown', 1100, 1, 0.05, 0.35, 0.14, 0.005, { rate: 0.5 }), burst('brown', 950, 1, 0.05, 0.3, 0.28, 0.005, { rate: 0.5 })],
  },
  // ------------------------------------------------------------------ ids used by src/systems/ranching
  {
    // petting: a soft brush of fur and a contented two-note chime
    id: 'ranch.pet', gain: 0.5, throttle: 150, vary: { pitch: 1 }, reverb: 0.15, tags: ['world', 'animal'],
    layers: [swish(1400, 2200, 0.25, 0.35, 0, 1, { a: 0.08, d: 0.2 }), note('mallet', 'A5', 0.15, 0.25), note('mallet', 'D6', 0.24, 0.22)],
  },
  {
    // milk into the pail: two squirts with a ringing tin
    id: 'ranch.milk', gain: 0.6, throttle: 200, vary: { pitch: 1 }, reverb: 0.12, tags: ['world', 'animal'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 2400, to: 1400, time: 0.12, q: 2 }, { a: 0.01, d: 0.12 }, 0.4),
      noise('pink', { type: 'bandpass', freq: 2200, to: 1300, time: 0.12, q: 2 }, { a: 0.01, d: 0.12 }, 0.35, { at: 0.22 }),
      tone('sine', 900, { a: 0.003, d: 0.25 }, 0.08, { fm: { ratio: 2.3, index: 0.6, decay: 0.1 } }),
    ],
  },
  {
    // shears: two crisp snips through wool
    id: 'ranch.shear', gain: 0.6, throttle: 200, vary: { pitch: 1.2 }, reverb: 0.05, tags: ['world', 'animal'],
    layers: [burst('pink', 3400, 2, 0.04, 0.35, 0, 0.004), tone('sine', 2400, { a: 0.002, d: 0.03 }, 0.08), burst('pink', 3100, 2, 0.04, 0.32, 0.13, 0.004), tone('sine', 2200, { a: 0.002, d: 0.03 }, 0.07, { at: 0.13 })],
  },
  {
    // feed poured into a trough: a dry grainy rattle
    id: 'ranch.fill', gain: 0.6, throttle: 150, vary: { pitch: 1, gain: 0.1 }, reverb: 0.06, tags: ['world', 'animal'],
    layers: [
      noise('brown', { type: 'bandpass', freq: 1300, q: 0.8 }, { a: 0.05, d: 0.1, s: 0.6, h: 0.25, r: 0.2 }, 0.45, { rate: 0.4 }),
      noise('pink', { type: 'bandpass', freq: 2600, q: 1 }, { a: 0.05, d: 0.1, s: 0.4, h: 0.2, r: 0.15 }, 0.12, { rate: 0.35 }),
      note({ type: 'wood', decay: 0.1 }, 'D4', 0.02, 0.2),
    ],
  },
  // ------------------------------------------------------------------ pets
  {
    // a cat: "mrrp?"
    id: 'animal.cat', gain: 0.45, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1,
    layers: [
      tone('triangle', 520, { a: 0.02, d: 0.08, s: 0.6, h: 0.12, r: 0.1 }, 0.35, { sweep: { to: 760, time: 0.12 }, vibrato: { rate: 24, depth: 25 }, filter: { type: 'lowpass', freq: 1800 } }),
      vox(520, 1500, { a: 0.03, d: 0.08, s: 0.5, h: 0.1, r: 0.1 }, 0.12, { sweep: { to: 680, time: 0.25 } }),
    ],
  },
  {
    // a dog: a soft, friendly "wuff wuff"
    id: 'animal.dog', gain: 0.5, ...A, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1,
    sequence: { steps: [0, 1], interval: 0.2, decay: 0.85 },
    layers: [vox(240, 650, { a: 0.008, d: 0.08 }, 0.5, { sweep: { to: 180, time: 0.07 }, drive: 0.15 }), burst('pink', 900, 1, 0.04, 0.12, 0, 0.004)],
  },
  { id: 'animal.purr', gain: 0.4, ...A, throttle: 800, vary: { pitch: 1 }, reverb: 0.05, layers: [tone('saw', 55, { a: 0.2, d: 0.1, s: 0.7, h: 0.6, r: 0.3 }, 0.3, { vibrato: { rate: 24, depth: 40 }, filter: { type: 'lowpass', freq: 300 } })] },
  // ------------------------------------------------------------------ wildlife
  {
    id: 'bird.owl', gain: 0.45, ...A, throttle: 2000, vary: { pitch: 1 }, reverb: 0.45,
    layers: [
      tone('sine', 390, { a: 0.04, d: 0.1, s: 0.6, h: 0.1, r: 0.15 }, 0.4, { sweep: { ratio: 0.93, time: 0.25 }, filter: { type: 'lowpass', freq: 900 } }),
      tone('sine', 370, { a: 0.05, d: 0.1, s: 0.6, h: 0.22, r: 0.2 }, 0.36, { at: 0.5, sweep: { ratio: 0.93, time: 0.4 }, filter: { type: 'lowpass', freq: 900 } }),
    ],
  },
  {
    // the grey heron's rough, low "kraak" — softened
    id: 'bird.heron', gain: 0.4, ...A, throttle: 1500, vary: { pitch: 1 }, reverb: 0.35,
    layers: [tone('saw', 280, { a: 0.02, d: 0.1, s: 0.6, h: 0.12, r: 0.1 }, 0.35, { sweep: { to: 230, time: 0.25 }, vibrato: { rate: 33, depth: 60 }, drive: 0.2, filter: { type: 'bandpass', freq: 750, q: 3 } })],
  },
  {
    // a frog's two-step ribbit
    id: 'animal.frog', gain: 0.5, ...A, throttle: 400, vary: { pitch: 2, gain: 0.15 }, reverb: 0.2,
    sequence: { steps: [0, 2], interval: 0.13, decay: 0.9 },
    layers: [tone('saw', 180, { a: 0.01, d: 0.05, s: 0.5, h: 0.03, r: 0.04 }, 0.6, { vibrato: { rate: 28, depth: 90 }, filter: { type: 'bandpass', freq: 650, q: 4 } })],
  },
  {
    // a songbird phrase (D pentatonic, bright)
    id: 'bird.song', gain: 0.35, ...A, throttle: 600, vary: { pitch: 2 }, reverb: 0.3,
    sequence: { steps: [0, 4, 7, 4, 9], interval: 0.085, decay: 0.95 },
    layers: [tone('sine', 2350, { a: 0.006, d: 0.06 }, 0.5, { sweep: { ratio: 1.25, time: 0.04 } })],
  },
  {
    // a second songbird: a trill and a falling whistle
    id: 'bird.song.2', gain: 0.32, ...A, throttle: 600, vary: { pitch: 2 }, reverb: 0.3,
    layers: [
      tone('sine', 3000, { a: 0.02, d: 0.05, s: 0.7, h: 0.25, r: 0.06 }, 0.35, { vibrato: { rate: 26, depth: 110 } }),
      tone('sine', 2600, { a: 0.02, d: 0.1, s: 0.6, h: 0.1, r: 0.1 }, 0.4, { at: 0.42, sweep: { ratio: 0.75, time: 0.25 } }),
    ],
  },
  {
    // a cicada burst (summer)
    id: 'insect.cicada', gain: 0.25, ...A, throttle: 1500, vary: { pitch: 1, gain: 0.2 }, reverb: 0.15,
    layers: [
      noise('pink', { type: 'bandpass', freq: 3800, q: 5 }, { a: 0.3, d: 0.2, s: 0.8, h: 0.9, r: 0.6 }, 0.6, { drive: 0.2 }),
      tone('sine', 3800, { a: 0.3, d: 0.2, s: 0.7, h: 0.9, r: 0.6 }, 0.06, { vibrato: { rate: 45, depth: 80 } }),
    ],
  },
  {
    // fireflies: a tiny warm sparkle (no sound in nature; a gift for the summer dusk)
    id: 'insect.firefly', gain: 0.3, ...A, throttle: 400, vary: { pitch: 3, gain: 0.2 }, reverb: 0.45, priority: 0,
    layers: [note({ type: 'bell', decay: 0.9, bright: 0.2 }, 'B6', 0, 0.12), tone('sine', 1760, { a: 0.02, d: 0.25 }, 0.05)],
  },
] satisfies SfxDef[]);
