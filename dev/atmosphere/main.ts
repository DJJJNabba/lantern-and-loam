/**
 * Atmosphere time-lapse harness (dev only). Uses the real Director + Particles over a small reference-art scene.
 *
 * Live view:   ?time=1830&season=autumn&weather=mist[&speed=0.5 (game hours per real second)][&day=26]
 * Contact sheets (rendered once into one image; window.__ready when done):
 *   ?sheet=times&season=summer&weather=clear     the 7 key times
 *   ?sheet=grid&weather=clear                    7 times x 4 seasons
 *   ?sheet=weather&season=spring&time=1200       one cell per weather
 *   ?sheet=sweep&from=1700&to=2230&step=15&season=summer   smoothness check (small cells)
 *   ?sheet=fade&season=spring&time=1200          season cross-fade days 22..28 + next season day 1
 * Common: cols=<n>, cell=<scale 0.25..1>, density=<0..1>, off=fog,bloom (renderer quality toggles), mist=<zone mist 0..1>.
 */
import type { AtlasData } from '@/core/art';
import { SEASONS, type Season, type Weather } from '@/core/types';
import { WEATHERS as WEATHERS_ALL } from '@/engine/atmosphere/weather';
import { Renderer } from '@/engine/render';
import { buildStore } from '@/engine/sprites/provider';
import { Director, type DirectorInput } from '@/engine/atmosphere/director';
import { Particles, type ParticleCtx } from '@/engine/atmosphere/particles';
import { drawScene, isWater, LAMPS, SCENE_H, SCENE_W } from './scene';

declare global { interface Window { __ready?: boolean; __atmo?: unknown } }

const P = new URLSearchParams(location.search);
const num = (k: string, d: number) => (P.has(k) && Number.isFinite(Number(P.get(k))) ? Number(P.get(k)) : d);
const hhmm = (s: string | null, d: number) => { if (!s) return d; const n = Number(s.replace(':', '')); return Math.floor(n / 100) + (n % 100) / 60; };
const label = (h: number) => { const H = Math.floor(h) % 24, M = Math.round((h - Math.floor(h)) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };

const canvas = document.getElementById('game') as HTMLCanvasElement;
const r = new Renderer(canvas, { quality: { auto: false }, touch: false });
r.setScale(2, 2);
for (const k of (P.get('off') ?? '').split(',')) if (k) r.setQuality({ [k]: false });

const loaders = {
  ...import.meta.glob('/src/art/reference/*.art.ts'),
  ...import.meta.glob('/src/art/atmosphere/*.art.ts'),
} as Record<string, () => Promise<unknown>>;
const store = await buildStore(loaders as never);
r.setAtlas(store.atlas as AtlasData);

const seed = 7;
// a misty morning for the harness (dawn ground mist visible)
let mistyDay = 0;
while (Director.dawnMist(mistyDay, seed) < 0.7) mistyDay++;

interface Shot { hour: number; season: Season; weather: Weather; dayPos: number; caption: string }

function makeInput(s: Shot): DirectorInput {
  return { hour: s.hour % 24, season: s.season, dayPos: s.dayPos, dayIndex: mistyDay, weather: s.weather, sky: true, kind: 'outdoor', zoneMist: num('mist', 0), seed, reduceMotion: false };
}

const cam = { x: SCENE_W / 2, y: SCENE_H / 2 - 4 };
const view = () => ({ x: cam.x - r.view.w / 2, y: cam.y - r.view.h / 2, w: r.view.w, h: r.view.h });

function pctx(d: Director, i: DirectorInput): ParticleCtx {
  const s = d.state;
  return {
    view: view(), weights: d.weights, wind: s.wind, gust: s.gust, hour: i.hour, season: i.season, dayPos: i.dayPos, darkness: d.darkness,
    fog: s.fogDensity, groundMist: d.groundMist, sky: true, density: num('density', 1), lamps: LAMPS, lampCount: 2, isWater,
  };
}

function render(d: Director, p: Particles, i: DirectorInput, t: number): void {
  const s = d.state;
  r.begin(cam, s);
  drawScene(r, store, { darkness: d.darkness, windowGlow: s.windowGlow, t });
  p.draw(r, pctx(d, i));
  r.end();
  r.present();
}

async function sheet(shots: Shot[], cols: number, cellScale: number): Promise<void> {
  document.body.classList.add('sheet');
  const cw = Math.round(960 * cellScale), ch = Math.round(540 * cellScale), lh = 18;
  const rows = Math.ceil(shots.length / cols);
  const out = document.getElementById('sheet') as HTMLCanvasElement;
  out.width = cw * cols; out.height = (ch + lh) * rows;
  const g = out.getContext('2d')!;
  g.fillStyle = '#1a1423'; g.fillRect(0, 0, out.width, out.height);
  g.imageSmoothingEnabled = cellScale < 1;
  for (let k = 0; k < shots.length; k++) {
    const s = shots[k];
    const d = new Director(), p = new Particles();
    const i = makeInput(s);
    d.snap(1000);
    // settle: let particles fill and gusts move (3 s of simulated time)
    for (let f = 0; f < 180; f++) { d.update(1 / 60, i); p.update(1 / 60, pctx(d, i)); }
    d.update(1 / 60, i);
    render(d, p, i, k);
    const x = (k % cols) * cw, y = Math.floor(k / cols) * (ch + lh);
    g.drawImage(canvas, 0, 0, canvas.width, canvas.height, x, y + lh, cw, ch);
    g.fillStyle = '#f0e6c8'; g.font = '12px monospace';
    g.fillText(`${s.caption}  dark ${d.darkness.toFixed(2)} fog ${d.state.fogDensity.toFixed(2)}`, x + 4, y + 13);
    await new Promise((res) => setTimeout(res, 0));
  }
  window.__atmo = { cells: shots.length, w: out.width, h: out.height };
  requestAnimationFrame(() => { window.__ready = true; });
}

const KEY_TIMES = [6, 8, 12, 17.5, 19, 20.25, 22.5];
const mode = P.get('sheet');
const season = (P.get('season') ?? 'summer') as Season;
const weather = (P.get('weather') ?? 'clear') as Weather;
const day = num('day', 10);
const dayPos = day - 1 + 0.5;

if (mode) {
  let shots: Shot[] = [];
  if (mode === 'times') shots = KEY_TIMES.map((h) => ({ hour: h, season, weather, dayPos, caption: `${season} ${weather} ${label(h)}` }));
  else if (mode === 'grid') shots = SEASONS.flatMap((se) => KEY_TIMES.map((h) => ({ hour: h, season: se, weather, dayPos, caption: `${se} ${label(h)}` })));
  else if (mode === 'weather') { const h = hhmm(P.get('time'), 12); shots = WEATHERS_ALL.map((w) => ({ hour: h, season, weather: w, dayPos, caption: `${season} ${w} ${label(h)}` })); }
  else if (mode === 'sweep') {
    const a = hhmm(P.get('from'), 17), b = hhmm(P.get('to'), 22.5), st = num('step', 15) / 60;
    for (let h = a; h <= b + 1e-6; h += st) shots.push({ hour: h, season, weather, dayPos, caption: label(h) });
  } else if (mode === 'fade') {
    const h = hhmm(P.get('time'), 12);
    const next = SEASONS[(SEASONS.indexOf(season) + 1) % 4];
    shots = [22, 24, 25, 26, 27, 28].map((dd) => ({ hour: h, season, weather, dayPos: dd - 1 + 0.5, caption: `${season} day ${dd}` }));
    shots.push({ hour: h, season: next, weather, dayPos: 0.2, caption: `${next} day 1` });
  }
  const cols = num('cols', mode === 'grid' ? 7 : 4);
  await sheet(shots, cols, num('cell', mode === 'sweep' ? 0.33 : mode === 'grid' ? 0.4 : 0.5));
} else {
  // live time-lapse
  const d = new Director(), p = new Particles();
  const speed = num('speed', 0);
  let hour = hhmm(P.get('time'), 12);
  const i = makeInput({ hour, season, weather, dayPos, caption: '' });
  d.snap();
  const hud = document.getElementById('hud')!;
  let last = performance.now(), frames = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    hour += speed * dt; if (hour >= 26) hour = 6;
    i.hour = hour % 24;
    d.update(dt, i);
    p.update(dt, pctx(d, i));
    render(d, p, i, now / 1000);
    if (P.get('hud') !== '0') hud.textContent = `${season} ${weather} ${label(hour)}  darkness ${d.darkness.toFixed(2)}  fog ${d.state.fogDensity.toFixed(2)}\n${JSON.stringify(p.counts)}`;
    if (++frames === 3) window.__ready = true;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__atmo = { director: d, particles: p, setWeather: (w: Weather) => { i.weather = w; } };
}
