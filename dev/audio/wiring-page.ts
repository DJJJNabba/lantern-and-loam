/**
 * Mix in context: renders representative scene timelines (walk, till, water, harvest burst, shop, dialogue, dusk with
 * its silence, a Depths fight) through the REAL AudioEngine into an OfflineAudioContext, driven in 49 ms steps with
 * suspend/resume (music direction, rests, stingers, ducking and the voice pool all run exactly as in the game).
 *
 *   /dev/audio/wiring.html?tl=<id>[&stem=1]   -> window.__wiring = { id, seconds, wav (base64), stats, windows, marks }
 *   stem=1 renders only the songs (the song bus, after ducking) to measure ducking and silences.
 * Driven by dev/audio/wiring-mix.ts. Timelines live in TIMELINES below.
 */
import type { AmbienceDef, MusicDef, SfxDef } from '@/core/schema/audio';
import { AudioEngine, analyse, encodeWav, toBase64, type DefSource } from '@/engine/audio';

type Def = { id: string };
function collect<T extends Def>(mods: Record<string, unknown>): T[] {
  const out: T[] = [];
  for (const m of Object.values(mods)) { const d = (m as { default?: T | T[] }).default; if (Array.isArray(d)) out.push(...d); else if (d) out.push(d); }
  return out;
}
const src = <T extends Def>(defs: T[]): DefSource<T> => { const m = new Map(defs.map((d) => [d.id, d])); return { find: (id) => (id == null ? undefined : m.get(id)), all: () => defs }; };
const sfxDefs = collect<SfxDef>(import.meta.glob(['/src/content/sfx/**/*.ts', '!**/_*'], { eager: true }));
const musicDefs = collect<MusicDef>(import.meta.glob(['/src/content/music/**/*.ts', '!**/_*'], { eager: true }));
const ambDefs = collect<AmbienceDef>(import.meta.glob(['/src/content/ambience/**/*.ts', '!**/_*'], { eager: true }));

type Ev =
  | { t: number; sfx: string; o?: { volume?: number; pitch?: number; x?: number; y?: number } }
  | { t: number; sting: string; duck?: number }
  | { t: number; music: string | null; fade?: number; rest?: { min: number; max: number } }
  | { t: number; push: string | null; key: string; fade?: number }
  | { t: number; pop: string; fade?: number }
  | { t: number; amb: Record<string, number>; fade?: number }
  | { t: number; layers: Record<string, number> }
  | { t: number; mark: string };

interface Timeline { id: string; seconds: number; events: Ev[] }

const every = (from: number, to: number, step: number, make: (t: number, i: number) => Ev | Ev[]): Ev[] => {
  const out: Ev[] = [];
  for (let t = from, i = 0; t < to - 1e-6; t += step, i++) { const e = make(t, i); if (Array.isArray(e)) out.push(...e); else out.push(e); }
  return out;
};
const walk = (from: number, to: number, step = 'step.grass', x = 0): Ev[] => every(from, to, 0.34, (t, i) => ({ t, sfx: step, o: { volume: 0.55, x: x + (i % 2 ? 3 : -3), y: 0 } }));
const blips = (from: number, to: number, voice: string): Ev[] => every(from, to, 0.1, (t, i) => ({ t, sfx: voice, o: { volume: 0.45, pitch: 0.95 + ((i * 7) % 11) / 100 } }));

const TIMELINES: Timeline[] = [
  {
    id: 'farm-work', seconds: 60, events: [
      { t: 0, music: 'spring.day', fade: 0.5 }, { t: 0, amb: { 'birds.spring': 0.85, 'wind.gentle': 0.25 }, fade: 0.5 },
      { t: 0.2, mark: 'walk' }, ...walk(0.2, 6),
      { t: 6, mark: 'till' }, ...every(6, 14, 1.3, (t) => [{ t, sfx: 'tool.swing', o: { volume: 0.32 } }, { t: t + 0.13, sfx: 'tool.hoe', o: { x: 12, y: 0 } }, { t: t + 0.16, sfx: 'tool.till', o: { volume: 0.7, x: 12, y: 0 } }]),
      ...walk(14, 17, 'step.dirt'),
      { t: 17, mark: 'water' }, ...every(17, 25, 1.4, (t) => ({ t, sfx: 'tool.water', o: { x: 12, y: 0 } })), { t: 25.5, sfx: 'tool.water.empty', o: { x: 12, y: 0 } },
      { t: 27, mark: 'harvest' }, ...every(27, 29.6, 0.32, (t, i) => [{ t, sfx: `harvest.pop.${Math.min(7, i)}`, o: { x: 10, y: 0 } }, ...(i % 4 === 2 ? [{ t: t + 0.05, sfx: 'harvest.quality', o: { volume: 0.65, x: 10, y: 0 } }] : [])]),
      { t: 31, sfx: 'quest.progress', o: { volume: 0.45, pitch: 1.2 } },
      ...walk(33, 38, 'step.dirt'),
      { t: 39, sfx: 'day.crate', o: { x: 6, y: 0 } }, { t: 39.6, sfx: 'coin.medium', o: { volume: 0.6 } },
      { t: 44, sfx: 'scare.chime', o: { x: 90, y: -40 } }, { t: 47, sfx: 'bird.song', o: { volume: 0.55, x: -110, y: -50 } },
      { t: 50, mark: 'sting' }, { t: 50, sting: 'sting.quest', duck: 0.85 },
      ...walk(56, 60),
    ],
  },
  {
    id: 'shop', seconds: 60, events: [
      { t: 0, music: 'village', fade: 0.5 }, { t: 0, amb: { 'birds.spring': 0.7, chimes: 0.25 }, fade: 0.5 },
      ...walk(0.2, 3, 'step.stone'),
      { t: 3, sfx: 'door.curtain', o: { x: 4, y: -6 } },
      { t: 3.2, mark: 'enter' }, { t: 3.4, music: 'shop', fade: 2.5 }, { t: 3.4, amb: { fire: 0.6 }, fade: 2 },
      ...walk(3.6, 6, 'step.wood'),
      { t: 6.5, sfx: 'shop.bell' }, { t: 7, sfx: 'ui.open', o: { volume: 0.6 } }, { t: 7.2, mark: 'talk' }, ...blips(7.3, 10.3, 'voice.bright'),
      ...every(11, 15, 0.6, (t) => ({ t, sfx: 'ui.click', o: { volume: 0.5 } })), { t: 15.5, sfx: 'ui.tab', o: { volume: 0.6 } },
      { t: 17, mark: 'buy' }, { t: 17, sfx: 'shop.buy', o: { volume: 0.8 } }, ...every(17.1, 18.1, 0.075, (t) => ({ t, sfx: 'ui.coin', o: { volume: 0.18 } })),
      { t: 18.6, sfx: 'item.pickup', o: { volume: 0.5 } },
      { t: 24, mark: 'sell' }, { t: 24, sfx: 'shop.sell', o: { volume: 0.8 } }, { t: 24.4, sfx: 'coin.medium', o: { volume: 0.6 } },
      { t: 30, sfx: 'ui.close', o: { volume: 0.5 } }, ...walk(31, 34, 'step.wood'), { t: 34, sfx: 'door.curtain' },
      { t: 34.2, music: 'village', fade: 3 }, { t: 34.2, amb: { 'birds.spring': 0.7, chimes: 0.25 }, fade: 2 }, ...walk(34.4, 45, 'step.stone'),
      { t: 50, sfx: 'mail.arrive', o: { volume: 0.6 } },
    ],
  },
  {
    id: 'dialogue', seconds: 60, events: [
      { t: 0, music: 'village', fade: 0.5 }, { t: 0, amb: { 'birds.spring': 0.75, chimes: 0.3, 'wind.gentle': 0.2 }, fade: 0.5 },
      ...walk(0.2, 4, 'step.stone'),
      { t: 5, mark: 'say' }, { t: 5, sfx: 'ui.say', o: { volume: 0.6 } }, ...blips(5.2, 9.5, 'voice.warm'),
      { t: 10.5, sfx: 'ui.advance', o: { volume: 0.5 } }, ...blips(10.7, 14, 'voice.warm'),
      { t: 15, sfx: 'ui.choice.move', o: { volume: 0.3 } }, { t: 15.5, sfx: 'ui.choice.move', o: { volume: 0.3 } }, { t: 16.2, sfx: 'ui.choice.confirm', o: { volume: 0.6 } },
      ...blips(16.6, 19.5, 'voice.warm'), { t: 20, sfx: 'heart.up', o: { volume: 0.8 } },
      { t: 22, sfx: 'ui.close', o: { volume: 0.5 } }, ...walk(23, 30, 'step.stone'),
      { t: 31, mark: 'child' }, { t: 31, sfx: 'ui.say', o: { volume: 0.6 } }, ...blips(31.2, 34, 'voice.child'), { t: 35, sfx: 'ui.close', o: { volume: 0.5 } },
      { t: 38, sfx: 'quest.start', o: { volume: 0.6 } }, { t: 42, sfx: 'toast.good', o: { volume: 0.5 } },
      { t: 46, mark: 'elder' }, { t: 46, sfx: 'ui.say', o: { volume: 0.6 } }, ...blips(46.2, 50, 'voice.elder'), { t: 51, sfx: 'ui.close', o: { volume: 0.5 } },
      ...walk(52, 60, 'step.stone'),
    ],
  },
  {
    id: 'dusk', seconds: 120, events: [
      { t: 0, music: 'spring.day', fade: 0.5 }, { t: 0, amb: { 'birds.spring': 0.7, 'wind.gentle': 0.25 }, fade: 0.5 },
      ...walk(0.5, 5),
      { t: 6, mark: 'dusk' }, { t: 6, music: 'dusk', fade: 4, rest: { min: 10, max: 10 } }, { t: 6, amb: { 'birds.spring': 0.35, 'wind.gentle': 0.2, fireflies: 0.3 }, fade: 6 },
      { t: 12, layers: { lanterns_lit: 1 } }, { t: 13, mark: 'lamps' },
      ...every(13, 25, 3, (t, i) => ({ t, sfx: 'lantern.ignite', o: { volume: 0.45, x: -80 + i * 40, y: -20 } })),
      { t: 20, amb: { crickets: 0.55, 'night.hush': 0.6, fireflies: 0.4 }, fade: 8 },
      ...walk(30, 38), { t: 60, sfx: 'bird.owl', o: { volume: 0.6, x: 150, y: -70 } },
      { t: 99, mark: 'rest' }, { t: 112, mark: 'again' },
    ],
  },
  {
    id: 'depths', seconds: 60, events: [
      { t: 0, music: 'depths_galleries', fade: 0.5 }, { t: 0, amb: { 'cave.wet': 0.85, 'cave.drips': 0.35 }, fade: 0.5 },
      { t: 0.2, sfx: 'mine.enter' }, ...walk(1, 6, 'step.cave'),
      { t: 6, sfx: 'monster.wet.alert', o: { x: 70, y: 0 } }, { t: 7.5, sfx: 'monster.wet.windup', o: { x: 40, y: 0 } }, { t: 8.2, sfx: 'monster.wet.attack', o: { x: 30, y: 0 } },
      { t: 8.3, sfx: 'player.hurt' },
      { t: 9, mark: 'fight' }, ...every(9, 14, 0.55, (t, i) => [{ t, sfx: 'weapon.blade', o: { volume: 0.7 } }, { t: t + 0.12, sfx: i === 3 ? 'hit.crit' : 'hit.flesh', o: { x: 18, y: 0 } }]),
      { t: 14.5, sfx: 'monster.wet.die', o: { x: 18, y: 0 } },
      { t: 17, sfx: 'telegraph.tick', o: { x: 40, y: 20 } }, { t: 17.22, sfx: 'telegraph.tick', o: { x: 40, y: 20, pitch: 1.08 } }, { t: 17.44, sfx: 'telegraph.tick', o: { x: 40, y: 20, pitch: 1.16 } },
      { t: 16.8, sfx: 'projectile.launch', o: { x: 120, y: 0 } }, { t: 17.7, sfx: 'projectile.impact', o: { x: 40, y: 20 } },
      ...every(19, 27, 0.95, (t) => ({ t, sfx: 'player.heartbeat', o: { volume: 0.75 } })),
      { t: 28, sfx: 'tool.pick.ore', o: { x: 14, y: 0 } }, { t: 29, sfx: 'tool.pick.2', o: { x: 14, y: 0 } }, { t: 30, sfx: 'tool.pick.break', o: { x: 14, y: 0 } }, { t: 30.3, sfx: 'depths.stairs', o: { x: 14, y: 0 } },
      { t: 33, mark: 'boss' }, { t: 33, push: 'boss', key: 'boss', fade: 1.5 }, { t: 33, sfx: 'boss.intro', o: { volume: 0.8 } },
      ...every(36, 48, 0.6, (t, i) => [{ t, sfx: 'weapon.mallet', o: { volume: 0.7 } }, { t: t + 0.15, sfx: i % 5 === 4 ? 'hit.crit' : 'hit.shell', o: { x: 22, y: 0 } }]),
      { t: 42, sfx: 'boss.phase', o: { x: 30, y: 0 } }, { t: 44, sfx: 'telegraph.warn', o: { x: 30, y: 0 } },
      { t: 49, mark: 'victory' }, { t: 49, pop: 'boss', fade: 1.2 }, { t: 49, sting: 'boss.victory', duck: 0.95 }, { t: 49.2, sfx: 'combat.victory' },
      ...walk(55, 60, 'step.cave'),
    ],
  },
];

const W = window as unknown as Record<string, unknown>;
const params = new URLSearchParams(location.search);

async function render(tl: Timeline, stem: boolean) {
  const sr = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * tl.seconds), sr);
  const eng = new AudioEngine({ sfx: src(sfxDefs), music: src(musicDefs), ambience: src(ambDefs), listen: false, context: ctx, log: () => {} });
  eng.listener(0, 0, 'm');
  if (stem) {
    // only the songs after ducking: reroute the song bus straight to the output, silence the rest
    const sb = (eng as unknown as { songBus: GainNode }).songBus;
    sb.disconnect(); sb.connect(ctx.destination);
    eng.volume('master', 0);
  }
  const evs = [...tl.events].sort((a, b) => a.t - b.t);
  let k = 0;
  const marks: Record<string, number> = {};
  const run = (until: number) => {
    while (k < evs.length && evs[k].t <= until) {
      const e = evs[k++];
      if ('sfx' in e) eng.sfx(e.sfx, { ...(e.o ?? {}), ...(e.o?.x !== undefined ? { mapId: 'm' } : {}), throttle: 0 });
      else if ('sting' in e) eng.sting(e.sting, e.duck !== undefined ? { duck: e.duck } : {});
      else if ('music' in e) eng.music(e.music, { fade: e.fade, rest: e.rest });
      else if ('push' in e) eng.pushMusic(e.push, { key: e.key, fade: e.fade });
      else if ('pop' in e) eng.popMusic(e.pop, { fade: e.fade });
      else if ('amb' in e) eng.ambience(e.amb, { fade: e.fade ?? 2 });
      else if ('layers' in e) eng.layers(e.layers, { fade: 4 });
      else if ('mark' in e) marks[e.mark] = e.t;
    }
    eng.tick();
  };
  run(0);
  const step = 2176 / sr; // a multiple of the 128-frame render quantum
  for (let i = 1; i * step < tl.seconds; i++) {
    const t = i * step;
    void ctx.suspend(t).then(() => { run(t); return ctx.resume(); });
  }
  const buf = await ctx.startRendering();
  const ch = [buf.getChannelData(0), buf.getChannelData(1)];
  // 0.5 s windows: RMS dB (for ducking / silence checks)
  const win = Math.round(sr * 0.5), windows: number[] = [];
  for (let s = 0; s + win <= ch[0].length; s += win) {
    let acc = 0;
    for (let j = s; j < s + win; j++) acc += (ch[0][j] ** 2 + ch[1][j] ** 2) / 2;
    const r = Math.sqrt(acc / win);
    windows.push(r > 0 ? Math.round(20 * Math.log10(r) * 10) / 10 : -120);
  }
  const st = analyse(ch, sr);
  const stats = { peakDb: Math.round(st.peakDb * 10) / 10, rmsDb: Math.round(st.rmsDb * 10) / 10, clipped: st.clipped };
  draw(ch[0], windows);
  return { id: tl.id, stem, seconds: tl.seconds, stats, windows, marks, wav: toBase64(encodeWav(ch, sr)) };
}

function draw(x: Float32Array, windows: number[]): void {
  const c = document.getElementById('wave') as HTMLCanvasElement, g = c.getContext('2d')!;
  g.fillStyle = '#110f0d'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#e7a54b';
  const per = Math.max(1, Math.floor(x.length / c.width));
  for (let px = 0; px < c.width; px++) {
    let mx = 0; for (let j = px * per; j < Math.min(x.length, (px + 1) * per); j++) mx = Math.max(mx, Math.abs(x[j]));
    g.beginPath(); g.moveTo(px + 0.5, 130 - mx * 120); g.lineTo(px + 0.5, 130 + mx * 120); g.stroke();
  }
  g.strokeStyle = '#8cc084'; g.beginPath();
  windows.forEach((db, i) => { const px = (i / windows.length) * c.width, y = 255 - Math.max(0, db + 70) * 3; if (i) g.lineTo(px, y); else g.moveTo(px, y); });
  g.stroke();
}

async function main(): Promise<void> {
  const id = params.get('tl') ?? 'farm-work';
  const tl = TIMELINES.find((t) => t.id === id);
  W.__wiringIds = TIMELINES.map((t) => t.id);
  if (!tl) { W.__wiring = { error: `unknown timeline ${id}` }; W.__ready = true; return; }
  try {
    const r = await render(tl, params.get('stem') === '1');
    W.__wiring = r;
    document.getElementById('out')!.textContent = JSON.stringify({ ...r, wav: `${r.wav.length} b64 chars` }, null, 1);
  } catch (e) { W.__wiring = { error: String((e as Error)?.stack ?? e) }; }
  document.getElementById('status')!.textContent = `done: ${id}`;
  W.__ready = true;
}
void main();
