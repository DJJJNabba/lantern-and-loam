import type { SfxDef, SfxLayer } from '@/core/schema/audio';
import { arp, burst, note, noise, plip, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * The world: items, doors, lanterns and fire, the forge and the kitchen, machines by family, bells and chimes,
 * water. Everything here is positional when it happens somewhere: pass { x, y, mapId }.
 */
const W: Pick<SfxDef, 'tags'> = { tags: ['world'] };
const creak = (f: number, at: number, len: number, gain: number, form = 900): SfxLayer =>
  tone('saw', f, { a: 0.05, d: 0.08, s: 0.6, h: len, r: 0.1 }, gain, { at, sweep: { to: f * 1.25, time: len + 0.1 }, vibrato: { rate: 19, depth: 40 }, filter: { type: 'bandpass', freq: form, q: 6 } });
const ceramic = (n: string, at: number, g: number): SfxLayer => tone('sine', n, { a: 0.002, d: 0.18 }, g, { at, fm: { ratio: 2.32, index: 0.5, decay: 0.04 } });
const clank = (f: number, at: number, g: number): SfxLayer => tone('sine', f, { a: 0.0015, d: 0.3 }, g, { at, fm: { ratio: 2.76, index: 2, decay: 0.08 } });

export default mixSfx([
  // ------------------------------------------------------------------ items
  {
    id: 'item.pickup', gain: 0.65, throttle: 50, vary: { pitch: 0.6 }, reverb: 0.1, priority: 2, ...W,
    layers: [tone('triangle', 700, { a: 0.002, d: 0.08 }, 0.35, { sweep: { to: 1400, time: 0.05 } }), note('mallet', 'E6', 0.03, 0.25)],
  },
  {
    id: 'item.drop', gain: 0.5, vary: { pitch: 1.5 }, reverb: 0.06, ...W,
    layers: [thump(210, 110, 0.07, 0.5), burst('pink', 1200, 0.8, 0.04, 0.2, 0, 0.002)],
  },
  {
    // placing furniture / a crafted object on the ground
    id: 'item.place', gain: 0.6, vary: { pitch: 1 }, reverb: 0.08, ...W,
    layers: [thump(180, 90, 0.1, 0.55), note({ type: 'wood', decay: 0.1 }, 'D4', 0, 0.35), burst('brown', 700, 0.8, 0.06, 0.3, 0.01)],
  },
  {
    // eating: three soft bites
    id: 'item.eat', gain: 0.6, vary: { pitch: 1, gain: 0.1 }, reverb: 0.04, ...W,
    layers: [
      burst('brown', 1200, 1, 0.05, 0.5, 0, 0.004, { rate: 0.6 }), burst('brown', 1100, 1, 0.05, 0.45, 0.16, 0.004, { rate: 0.6 }),
      burst('brown', 1300, 1, 0.05, 0.4, 0.32, 0.004, { rate: 0.6 }), note('mallet', 'A5', 0.42, 0.15),
    ],
  },
  {
    // drinking: two gulps
    id: 'item.drink', gain: 0.6, vary: { pitch: 1 }, reverb: 0.06, ...W,
    layers: [
      tone('sine', 300, { a: 0.01, d: 0.09 }, 0.4, { sweep: { to: 520, time: 0.06 }, filter: { type: 'lowpass', freq: 900 } }),
      tone('sine', 280, { a: 0.01, d: 0.09 }, 0.35, { at: 0.2, sweep: { to: 500, time: 0.06 }, filter: { type: 'lowpass', freq: 900 } }),
      note('mallet', 'D6', 0.34, 0.12),
    ],
  },
  // ------------------------------------------------------------------ doors, gates, chests
  {
    // plank door (the default door)
    id: 'door.open', gain: 0.6, reverb: 0.15, vary: { pitch: 1 }, ...W,
    layers: [
      note({ type: 'wood', decay: 0.1 }, 'G4', 0, 0.35),
      creak(150, 0.05, 0.14, 0.14),
      thump(110, 70, 0.1, 0.35, 0.38),
      burst('pink', 700, 0.7, 0.06, 0.15, 0.38),
    ],
  },
  { id: 'door.close', gain: 0.6, reverb: 0.15, vary: { pitch: 1 }, ...W, layers: [creak(170, 0, 0.1, 0.1), thump(120, 60, 0.12, 0.5, 0.18), note({ type: 'wood', decay: 0.12 }, 'D4', 0.18, 0.35), burst('brown', 600, 0.8, 0.08, 0.3, 0.18)] },
  {
    // locked: a latch rattles and holds
    id: 'door.locked', gain: 0.55, reverb: 0.1, vary: { pitch: 0.8 }, ...W,
    layers: [note({ type: 'wood', decay: 0.06 }, 'A4', 0, 0.35), note({ type: 'wood', decay: 0.06 }, 'G4', 0.07, 0.3), note({ type: 'wood', decay: 0.06 }, 'A4', 0.14, 0.28), clank(1400, 0.02, 0.06)],
  },
  {
    // sliding paper screen: a soft swish along a wooden track, a light tap at the end
    id: 'door.slide', gain: 0.6, reverb: 0.1, vary: { pitch: 1 }, ...W,
    layers: [noise('pink', { type: 'bandpass', freq: 1100, to: 1700, time: 0.3, q: 1.2 }, { a: 0.05, d: 0.1, s: 0.6, h: 0.12, r: 0.1 }, 0.4, { rate: 0.7 }), note({ type: 'wood', decay: 0.07 }, 'A4', 0.33, 0.3)],
  },
  {
    // shop curtain (noren): cloth swish + a few wooden bead clicks
    id: 'door.curtain', gain: 0.6, reverb: 0.08, vary: { pitch: 1 }, ...W,
    layers: [swish(900, 2200, 0.25, 0.45, 0, 0.9, { a: 0.06, d: 0.2 }), note({ type: 'wood', decay: 0.04 }, 'E6', 0.1, 0.15), note({ type: 'wood', decay: 0.04 }, 'B5', 0.15, 0.14), note({ type: 'wood', decay: 0.04 }, 'F#6', 0.2, 0.12)],
  },
  {
    // a wooden staircase / ladder between floors (door.ts uses this for stairs)
    id: 'door.stairs', gain: 0.45, reverb: 0.12, vary: { pitch: 1 }, ...W,
    layers: [thump(200, 140, 0.08, 0.45, 0), thump(210, 150, 0.08, 0.4, 0.16), thump(220, 160, 0.08, 0.36, 0.32), note({ type: 'wood', decay: 0.08 }, 'D4', 0, 0.25), note({ type: 'wood', decay: 0.08 }, 'E4', 0.16, 0.22)],
  },
  {
    // a field gate: latch clank + hinge creak
    id: 'gate.open', gain: 0.6, reverb: 0.15, vary: { pitch: 1 }, ...W,
    layers: [clank(900, 0, 0.12), note({ type: 'wood', decay: 0.08 }, 'D4', 0, 0.3), creak(210, 0.08, 0.2, 0.12, 1200)],
  },
  { id: 'gate.close', gain: 0.6, reverb: 0.15, vary: { pitch: 1 }, ...W, layers: [creak(260, 0, 0.12, 0.1, 1200), note({ type: 'wood', decay: 0.1 }, 'A3', 0.22, 0.4), clank(900, 0.24, 0.12)] },
  {
    id: 'chest.open', gain: 0.9, reverb: 0.25, priority: 2, ...W,
    layers: [note('perc', 'clk', 0, 0.5), creak(180, 0.03, 0.08, 0.15, 1100), ...arp('bell', ['E6', 'F#6', 'B6'], 0.07, 0.16, { gain: 0.2 })],
  },
  { id: 'chest.close', gain: 0.7, reverb: 0.15, ...W, layers: [creak(220, 0, 0.06, 0.1, 1100), thump(160, 80, 0.1, 0.5, 0.12), note({ type: 'wood', decay: 0.1 }, 'A3', 0.12, 0.4)] },
  {
    // entering the Hollow Stair's mouth: the air drops away, a far drip answers
    id: 'mine.enter', gain: 0.6, reverb: 0.6, priority: 2, ...W,
    layers: [noise('brown', { type: 'lowpass', freq: 600, to: 200, time: 1 }, { a: 0.2, d: 1 }, 0.5), swish(1200, 300, 0.8, 0.2, 0, 0.8, { a: 0.1, d: 0.8 }), plip(1300, 0.7, 0.25, 1.8, 0.05), plip(1000, 1.2, 0.12, 1.8, 0.05)],
  },
  // ------------------------------------------------------------------ lanterns and fire
  {
    id: 'lantern.light', gain: 0.6, reverb: 0.3, duck: { amount: 0.25 }, priority: 2, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 350, to: 1300, time: 0.25, q: 0.9 }, { a: 0.03, d: 0.3 }, 0.4),
      tone('sine', 110, { a: 0.08, d: 0.6 }, 0.25),
      burst('pink', 3000, 1.5, 0.01, 0.1, 0.08, 0.0015, { drive: 0.5 }), burst('pink', 3400, 1.5, 0.01, 0.08, 0.17, 0.0015, { drive: 0.5 }),
      note('bell', 'A5', 0.14, 0.22), note('bell', 'E6', 0.2, 0.16),
    ],
  },
  {
    // a street lantern catching (the lamplighter's round): soft, no bells, can repeat down a street
    id: 'lantern.ignite', gain: 0.55, reverb: 0.2, throttle: 120, vary: { pitch: 1.5, gain: 0.15 }, ...W,
    layers: [
      burst('pink', 2600, 1.5, 0.012, 0.15, 0, 0.0015, { drive: 0.4 }),
      noise('pink', { type: 'bandpass', freq: 300, to: 1100, time: 0.2, q: 0.9 }, { a: 0.03, d: 0.28 }, 0.45, { at: 0.02 }),
      tone('sine', 140, { a: 0.06, d: 0.4 }, 0.15),
    ],
  },
  {
    // snuffing a lantern: a soft puff and a little sizzle
    id: 'lantern.out', gain: 0.55, reverb: 0.12, vary: { pitch: 1 }, ...W,
    layers: [swish(900, 300, 0.15, 0.4, 0, 1, { a: 0.01, d: 0.15 }), noise('pink', { type: 'bandpass', freq: 3200, q: 2 }, { a: 0.02, d: 0.25 }, 0.06, { at: 0.06 })],
  },
  {
    // a campfire or hearth catching: whoomph + crackles
    id: 'campfire.light', gain: 0.6, reverb: 0.15, vary: { pitch: 1 }, ...W,
    layers: [
      noise('brown', { type: 'lowpass', freq: 300, to: 900, time: 0.3 }, { a: 0.08, d: 0.45 }, 0.6),
      burst('pink', 2600, 1.5, 0.01, 0.15, 0.2, 0.0015, { drive: 0.5 }), burst('pink', 3000, 1.5, 0.01, 0.12, 0.31, 0.0015, { drive: 0.5 }),
      burst('pink', 2200, 1.5, 0.01, 0.12, 0.45, 0.0015, { drive: 0.5 }),
    ],
  },
  // ------------------------------------------------------------------ forge
  {
    // hammer on anvil: a warm ringing clang
    id: 'forge.hammer', gain: 0.55, vary: { pitch: 0.8, gain: 0.1 }, reverb: 0.25, ...W,
    layers: [clank(1180, 0, 0.3), clank(1720, 0, 0.1), thump(180, 100, 0.06, 0.4), burst('pink', 3000, 2, 0.02, 0.18, 0, 0.0015)],
  },
  {
    // bellows: a breath in and out through leather
    id: 'forge.bellows', gain: 0.6, reverb: 0.08, vary: { pitch: 1 }, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 400, to: 900, time: 0.35, q: 0.8 }, { a: 0.15, d: 0.25 }, 0.5),
      noise('pink', { type: 'bandpass', freq: 900, to: 350, time: 0.35, q: 0.8 }, { a: 0.05, d: 0.35 }, 0.45, { at: 0.42 }),
      note({ type: 'wood', decay: 0.08 }, 'A2', 0.4, 0.25),
    ],
  },
  {
    // quenching hot metal: sharp hiss settling into bubbles
    id: 'forge.quench', gain: 0.5, reverb: 0.15, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 3200, to: 1800, time: 0.9, q: 0.7 }, { a: 0.01, d: 0.2, s: 0.4, h: 0.3, r: 0.5 }, 0.4),
      plip(400, 0.3, 0.15), plip(520, 0.45, 0.12), plip(380, 0.62, 0.12), plip(600, 0.8, 0.1),
    ],
  },
  {
    // a tool comes back upgraded from the smith
    id: 'forge.upgrade', gain: 0.55, priority: 3, reverb: 0.3, duck: { amount: 0.5, hold: 0.3 }, tags: ['stinger'],
    layers: [clank(1180, 0, 0.25), clank(1180, 0.22, 0.2), ...arp('pluck', ['A5', 'D6', 'F#6'], 0.07, 0.42, { gain: 0.35 }), note('bell', 'A6', 0.56, 0.15)],
  },
  // ------------------------------------------------------------------ building (ids used by src/systems/building)
  {
    // one hammer tap on timber (the carpenter at work, repeats): woody knock + a short nail ping
    id: 'build.hammer', gain: 0.6, priority: 1, throttle: 90, maxVoices: 3, vary: { pitch: 1.2, gain: 0.15 }, reverb: 0.12, ...W,
    layers: [note({ type: 'wood', decay: 0.1 }, 'A3', 0, 0.45), thump(200, 120, 0.05, 0.3), tone('sine', 1900, { a: 0.0015, d: 0.08 }, 0.06, { fm: { ratio: 2.7, index: 1, decay: 0.03 } })],
  },
  {
    // a job finished / a wall stands again
    id: 'build.done', gain: 0.55, priority: 3, reverb: 0.35, echo: { time: 0.18, feedback: 0.2, mix: 0.18 }, duck: { amount: 0.6, hold: 0.6 }, tags: ['stinger'],
    layers: [note({ type: 'wood', decay: 0.12 }, 'D4', 0, 0.4), note({ type: 'wood', decay: 0.12 }, 'A4', 0.12, 0.38), ...arp('mallet', ['D5', 'F#5', 'A5', 'D6'], 0.08, 0.26, { gain: 0.34 }), note('bell', 'A6', 0.5, 0.14)],
  },
  {
    // stones settling (terrace work): low thud + gravel rattle
    id: 'build.stone', gain: 0.6, priority: 2, throttle: 80, vary: { pitch: 1.5 }, reverb: 0.15, ...W,
    layers: [thump(110, 50, 0.2, 0.6), burst('brown', 700, 0.8, 0.15, 0.45, 0, 0.002), burst('pink', 2200, 1, 0.12, 0.15, 0.06, 0.01, { rate: 0.4 })],
  },
  // ------------------------------------------------------------------ kitchen and tea
  {
    id: 'kettle.boil', gain: 0.5, reverb: 0.12, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 700, to: 1400, time: 1.4, q: 0.8 }, { a: 0.4, d: 0.2, s: 0.8, h: 0.9, r: 0.4 }, 0.4),
      plip(300, 0.3, 0.12), plip(420, 0.55, 0.12), plip(360, 0.75, 0.12), plip(480, 0.95, 0.12), plip(400, 1.15, 0.1),
      // the kettle's breathy whistle, low and soft
      tone('sine', 'A5', { a: 0.5, d: 0.2, s: 0.7, h: 0.5, r: 0.4 }, 0.05, { at: 0.7, vibrato: { rate: 5, depth: 12 } }),
    ],
  },
  {
    // pouring tea: a narrow liquid glide that rises as the cup fills
    id: 'tea.pour', gain: 0.6, reverb: 0.1, vary: { pitch: 0.8 }, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 900, to: 1700, time: 0.8, q: 3 }, { a: 0.08, d: 0.1, s: 0.7, h: 0.5, r: 0.25 }, 0.45),
      tone('sine', 500, { a: 0.1, d: 0.1, s: 0.5, h: 0.5, r: 0.2 }, 0.05, { sweep: { to: 900, time: 0.8 } }),
      note({ type: 'mallet', decay: 0.4 }, 'B6', 0.95, 0.1),
    ],
  },
  {
    id: 'cook.sizzle', gain: 0.5, reverb: 0.06, vary: { pitch: 1 }, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 2400, q: 0.7 }, { a: 0.02, d: 0.1, s: 0.7, h: 0.6, r: 0.4 }, 0.3),
      burst('pink', 2600, 2, 0.01, 0.12, 0.2, 0.0015, { drive: 0.4 }), burst('pink', 3200, 2, 0.01, 0.1, 0.45, 0.0015, { drive: 0.4 }), burst('pink', 2400, 2, 0.01, 0.1, 0.7, 0.0015, { drive: 0.4 }),
    ],
  },
  {
    // knife on a board: three quick chops
    id: 'cook.chop', gain: 0.6, reverb: 0.06, vary: { pitch: 1, gain: 0.1 }, ...W,
    layers: [note({ type: 'wood', decay: 0.07 }, 'E4', 0, 0.45), note({ type: 'wood', decay: 0.07 }, 'E4', 0.13, 0.42), note({ type: 'wood', decay: 0.07 }, 'F#4', 0.26, 0.4), burst('pink', 2400, 1.5, 0.02, 0.15, 0), burst('pink', 2400, 1.5, 0.02, 0.12, 0.13)],
  },
  { id: 'cook.steam', gain: 0.45, reverb: 0.1, vary: { pitch: 1 }, ...W, layers: [noise('pink', { type: 'bandpass', freq: 1800, to: 3000, time: 0.6, q: 0.7 }, { a: 0.15, d: 0.5 }, 0.35)] },
  {
    // a pot lid: lift clink, a little rattle
    id: 'cook.lid', gain: 0.5, reverb: 0.12, vary: { pitch: 0.8 }, ...W,
    layers: [clank(1500, 0, 0.12), clank(1500, 0.08, 0.06), clank(1450, 0.13, 0.05), thump(260, 160, 0.05, 0.2)],
  },
  { id: 'cook.stir', gain: 0.5, reverb: 0.05, vary: { pitch: 1 }, ...W, layers: [swish(700, 1200, 0.3, 0.35, 0, 1.5, { a: 0.08, d: 0.25 }), swish(1200, 700, 0.3, 0.3, 0.32, 1.5, { a: 0.08, d: 0.25 })] },
  {
    // a dish completes
    id: 'cook.done', gain: 0.5, priority: 3, reverb: 0.25, duck: { amount: 0.4 }, tags: ['stinger'],
    layers: [clank(1500, 0, 0.1), ...arp('mallet', ['D6', 'A5', 'D6', 'F#6'], 0.08, 0.04, { gain: 0.3 })],
  },
  // ------------------------------------------------------------------ machines by family
  { id: 'machine.start', gain: 0.75, reverb: 0.12, tags: ['world', 'machine'],
    layers: [note({ type: 'wood', decay: 0.12 }, 'D3', 0, 0.4), tone('saw', 55, { a: 0.12, d: 0.2, s: 0.5, h: 0.25, r: 0.3 }, 0.2, { sweep: { to: 110, time: 0.5 }, filter: { type: 'lowpass', freq: 500, to: 900, time: 0.5 } }),
      note('perc', 'rim', 0.2, 0.2), note('perc', 'rim', 0.36, 0.18), note('perc', 'rim', 0.5, 0.16)] },
  { id: 'machine.done', gain: 0.7, reverb: 0.25, priority: 2, tags: ['world', 'machine'], layers: [note('perc', 'clk', 0, 0.25), ...arp('bell', ['A5', 'D6'], 0.13, 0.02, { gain: 0.35 })] },
  // wooden: kegs, barrels, drying racks
  { id: 'machine.start.wooden', gain: 0.65, reverb: 0.12, tags: ['world', 'machine'], layers: [note({ type: 'wood', decay: 0.14 }, 'D3', 0, 0.45), note({ type: 'wood', decay: 0.1 }, 'A3', 0.14, 0.35), creak(140, 0.2, 0.15, 0.1, 800), burst('brown', 600, 0.8, 0.1, 0.3, 0)] },
  { id: 'machine.done.wooden', gain: 0.6, reverb: 0.25, priority: 2, tags: ['world', 'machine'], layers: [note({ type: 'wood', decay: 0.12 }, 'A4', 0, 0.4), note({ type: 'wood', decay: 0.12 }, 'D5', 0.1, 0.38), note('mallet', 'F#5', 0.2, 0.3)] },
  // clay: crocks, kilns, fermenting jars
  { id: 'machine.start.clay', gain: 0.6, reverb: 0.15, tags: ['world', 'machine'], layers: [ceramic('A3', 0, 0.45), ceramic('E4', 0.12, 0.3), burst('brown', 500, 1, 0.15, 0.25, 0.05, 0.02)] },
  { id: 'machine.done.clay', gain: 0.6, reverb: 0.3, priority: 2, tags: ['world', 'machine'], layers: [ceramic('D5', 0, 0.4), ceramic('A5', 0.11, 0.35), ceramic('D6', 0.22, 0.25)] },
  // metal: stills, smelters, roasting drums
  { id: 'machine.start.metal', gain: 0.6, reverb: 0.15, tags: ['world', 'machine'], layers: [clank(700, 0, 0.2), thump(140, 70, 0.12, 0.45), noise('pink', { type: 'bandpass', freq: 1800, q: 0.8 }, { a: 0.1, d: 0.1, s: 0.5, h: 0.2, r: 0.3 }, 0.12, { at: 0.12 })] },
  { id: 'machine.done.metal', gain: 0.6, reverb: 0.3, priority: 2, tags: ['world', 'machine'], layers: [clank(880, 0, 0.18), note('bell', 'D6', 0.05, 0.3), note('bell', 'A6', 0.17, 0.2)] },
  // press: oil and cider presses (screw creak, a drip)
  { id: 'machine.start.press', gain: 0.6, reverb: 0.12, tags: ['world', 'machine'], layers: [creak(90, 0, 0.35, 0.18, 600), creak(110, 0.25, 0.25, 0.12, 700), plip(900, 0.6, 0.15)] },
  { id: 'machine.done.press', gain: 0.6, reverb: 0.25, priority: 2, tags: ['world', 'machine'], layers: [plip(700, 0, 0.25), plip(900, 0.1, 0.2), note('mallet', 'A5', 0.12, 0.3), note('mallet', 'D6', 0.22, 0.28)] },
  // loom: the shuttle's clack-clack rhythm
  { id: 'machine.start.loom', gain: 0.6, reverb: 0.1, tags: ['world', 'machine'], layers: [note({ type: 'wood', decay: 0.06 }, 'E4', 0, 0.4), note({ type: 'wood', decay: 0.06 }, 'B4', 0.12, 0.35), note({ type: 'wood', decay: 0.06 }, 'E4', 0.24, 0.35), note({ type: 'wood', decay: 0.06 }, 'B4', 0.36, 0.3), swish(1500, 2500, 0.1, 0.15, 0.06, 1.5)] },
  { id: 'machine.done.loom', gain: 0.6, reverb: 0.25, priority: 2, tags: ['world', 'machine'], layers: [note({ type: 'wood', decay: 0.06 }, 'B4', 0, 0.35), note('pluck', 'D5', 0.08, 0.35), note('pluck', 'A5', 0.16, 0.3)] },
  {
    // a well's rope winch: ratchet clicks and a slow rope creak
    id: 'well.winch', gain: 0.6, reverb: 0.15, ...W,
    layers: [
      ...[0, 0.12, 0.24, 0.36, 0.48, 0.6].map((at, i) => note({ type: 'wood', decay: 0.05 }, i % 2 ? 'B4' : 'A4', at, 0.28)),
      creak(120, 0.05, 0.6, 0.08, 700), plip(500, 0.9, 0.18, 1.6, 0.06),
    ],
  },
  // ------------------------------------------------------------------ bells and chimes
  {
    // the shrine's great bell: big, warm, long (play it once; it rings for ~6 s)
    id: 'bell.shrine', gain: 0.55, priority: 3, reverb: 0.55, maxVoices: 1, duck: { amount: 0.5, hold: 2 }, ...W,
    layers: [
      thump(90, 70, 0.15, 0.4),
      note({ type: 'bell', decay: 6, bright: 0.25 }, 'D3', 0, 0.55),
      note({ type: 'bell', decay: 5, bright: 0.15 }, 'D4', 0, 0.2),
      tone('sine', 'D2', { a: 0.05, d: 5.5 }, 0.3),
      tone('sine', 'A3', { a: 0.1, d: 4 }, 0.08, { vibrato: { rate: 0.8, depth: 6 } }),
    ],
  },
  {
    // a small hand bell (festival announcers, the ferry)
    id: 'bell.hand', gain: 0.45, reverb: 0.3, vary: { pitch: 0.4 }, ...W,
    layers: [note({ type: 'bell', decay: 1.2, bright: 0.5 }, 'A5', 0, 0.35), note({ type: 'bell', decay: 1.1, bright: 0.5 }, 'A5', 0.18, 0.28), note({ type: 'bell', decay: 1, bright: 0.5 }, 'A5', 0.36, 0.22)],
  },
  {
    id: 'chime.gust', gain: 0.9, reverb: 0.35, ...W,
    layers: [
      noise('pink', { type: 'bandpass', freq: 600, q: 0.7 }, { a: 0.25, d: 0.5 }, 0.1),
      { ...note('bell', 'D6', 0.05, 0.35), vary: { at: 0.05 }, chance: 0.8 },
      { ...note('bell', 'A6', 0.2, 0.29), vary: { at: 0.06 }, chance: 0.8 },
      { ...note('bell', 'F#6', 0.34, 0.32), vary: { at: 0.06 }, chance: 0.8 },
      { ...note('bell', 'B6', 0.5, 0.24), vary: { at: 0.08 }, chance: 0.7 },
      { ...note('bell', 'E6', 0.66, 0.26), vary: { at: 0.08 }, chance: 0.7 },
    ],
  },
  {
    // Tobin's porch chimes: deeper brass tubes, D major pentatonic, a slow cascade
    id: 'chimes.tobin', gain: 0.8, reverb: 0.4, throttle: 500, ...W,
    layers: [
      ...(['D5', 'F#5', 'A5', 'B5', 'D6', 'E6'] as const).map((n, i) => ({ ...note({ type: 'bell', decay: 2.6, bright: 0.2 }, n, 0.03 + i * 0.13, 0.26 - i * 0.015), vary: { at: 0.07 }, chance: 0.75 })),
      noise('pink', { type: 'bandpass', freq: 500, q: 0.7 }, { a: 0.3, d: 0.6 }, 0.08),
    ],
  },
  // ------------------------------------------------------------------ water and travel
  {
    id: 'water.bubbles', gain: 0.45, vary: { pitch: 2 }, reverb: 0.15, tags: ['world', 'water'],
    sequence: { steps: [0, 5, 2, 9, 4], interval: 0.075, decay: 0.85 },
    layers: [{ ...plip(520, 0, 0.4, 2.4, 0.05), vary: { pitch: 2, at: 0.015 } }],
  },
  {
    // the hot spring's slow fat bubbles
    id: 'hotspring.bubble', gain: 0.5, vary: { pitch: 2, gain: 0.2 }, reverb: 0.25, tags: ['world', 'water'], throttle: 200,
    sequence: { steps: [0, -3, 2], interval: 0.16, decay: 0.8 },
    layers: [{ ...plip(220, 0, 0.45, 1.8, 0.09), vary: { pitch: 2, at: 0.03 } }, burst('pink', 600, 1, 0.08, 0.1, 0.02, 0.02)],
  },
  { id: 'splash.small', gain: 0.6, vary: { pitch: 2, gain: 0.15 }, reverb: 0.1, tags: ['world', 'water'], layers: [plip(500, 0, 0.3, 2.2), noise('pink', { type: 'bandpass', freq: 1800, to: 900, time: 0.1, q: 1 }, { a: 0.003, d: 0.12 }, 0.4)] },
  {
    id: 'splash.medium', gain: 0.65, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.15, tags: ['world', 'water'],
    layers: [thump(200, 120, 0.08, 0.3), noise('pink', { type: 'bandpass', freq: 1400, to: 600, time: 0.25, q: 0.9 }, { a: 0.004, d: 0.3 }, 0.55), plip(400, 0.05, 0.2), plip(650, 0.2, 0.14), plip(800, 0.3, 0.1)],
  },
  {
    id: 'splash.large', gain: 0.7, vary: { pitch: 1, gain: 0.1 }, reverb: 0.22, priority: 2, tags: ['world', 'water'],
    layers: [
      thump(140, 60, 0.18, 0.5), noise('brown', { type: 'lowpass', freq: 900, to: 400, time: 0.4 }, { a: 0.005, d: 0.5 }, 0.5),
      noise('pink', { type: 'bandpass', freq: 1500, to: 700, time: 0.5, q: 0.8 }, { a: 0.005, d: 0.55 }, 0.45),
      plip(350, 0.25, 0.18), plip(500, 0.4, 0.15), plip(700, 0.55, 0.12), plip(450, 0.7, 0.1),
    ],
  },
  {
    // the Mirror Tarn ferry: hull and rope creaks, water lapping at the bow
    id: 'ferry.creak', gain: 0.6, reverb: 0.2, vary: { pitch: 1 }, ...W,
    layers: [creak(85, 0, 0.5, 0.18, 500), creak(120, 0.45, 0.35, 0.12, 750), noise('pink', { type: 'bandpass', freq: 700, to: 400, time: 0.5, q: 1 }, { a: 0.2, d: 0.5 }, 0.3, { at: 0.2 })],
  },
  {
    id: 'weather.thunder', gain: 0.5, reverb: 0.4, priority: 3, maxVoices: 2, vary: { pitch: 2, gain: 0.15 }, duck: { amount: 0.35, hold: 0.5 }, tags: ['world', 'weather'],
    layers: [
      noise('pink', { type: 'highpass', freq: 900 }, { a: 0.004, d: 0.22 }, 0.25, { drive: 0.4 }),
      noise('brown', { type: 'lowpass', freq: 320, to: 110, time: 2.2 }, { a: 0.04, d: 0.3, s: 0.7, h: 0.7, r: 2.4 }, 0.7),
      noise('brown', { type: 'lowpass', freq: 180 }, { a: 0.3, d: 0.8, s: 0.5, h: 0.6, r: 1.8 }, 0.5, { at: 0.45, rate: 0.6 }),
    ],
  },
] satisfies SfxDef[]);
