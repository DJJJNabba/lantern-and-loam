/**
 * Renderer demo driver. URL params:
 *   scene=day|golden|dusk|night|mist|rain|water|seasons|ui|stress   (default day)
 *   hud=0      hide the stats line          quality=low   force low quality
 *   off=fog,bloom,water,shadows,clouds   disable individual quality toggles
 *   set=flash:0.8,fogDensity:0.5        override numeric atmosphere fields
 * Sets window.__ready after the first presented frame. The stress scene publishes window.__stress (averages).
 */
import { Renderer } from '@/engine/render';
import { SCENES } from './scenes';
import { buildTestAtlas } from './test-art';

declare global {
  interface Window { __ready?: boolean; __renderer?: Renderer; __stress?: Record<string, unknown> }
}

const params = new URLSearchParams(location.search);
const sceneId = params.get('scene') ?? 'day';
const scene = SCENES[sceneId] ?? SCENES.day;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const r = new Renderer(canvas, { quality: { auto: false } });
if (params.get('quality') === 'low') r.setQuality({ bloom: false, fog: false, clouds: false, shadows: false });
if (params.get('touch') === '1') r.setTouch(true);
for (const k of (params.get('off') ?? '').split(',')) if (k) r.setQuality({ [k]: false });
r.setAtlas(buildTestAtlas());
window.__renderer = r;
const hud = document.getElementById('hud')!;
if (params.get('hud') === '0' || sceneId !== 'stress') hud.style.display = 'none';

let frames = 0, measured = 0, sumFrame = 0, sumCpu = 0, last = 0, maxFrame = 0;
const glInfo = (() => {
  const gl = canvas.getContext('webgl2');
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  return gl ? String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : 'no webgl2';
})();

const overrides: [string, number][] = (params.get('set') ?? '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, Number(v)]; });

function frame(now: number): void {
  const t = r.time;
  const a = scene.atmosphere(t);
  r.begin(scene.camera(t), overrides.length ? { ...a, ...Object.fromEntries(overrides) } : a);
  scene.draw(r, t);
  r.end();
  scene.ui?.(r, t);
  r.present();
  frames++;
  if (last && frames > 10) {
    const dt = now - last;
    measured++; sumFrame += dt; sumCpu += r.stats.cpuMs ?? 0; maxFrame = Math.max(maxFrame, dt);
    if (sceneId === 'stress') {
      window.__stress = {
        frames: measured, avgFrameMs: +(sumFrame / measured).toFixed(2), maxFrameMs: +maxFrame.toFixed(1),
        avgCpuMs: +(sumCpu / measured).toFixed(2), drawCalls: r.stats.drawCalls, sprites: r.stats.sprites, lights: r.stats.lights,
        view: `${r.view.w.toFixed(0)}x${r.view.h.toFixed(0)}@${r.view.scale}`, gl: glInfo,
      };
      hud.textContent = JSON.stringify(window.__stress);
    }
  }
  last = now;
  if (frames === 1) requestAnimationFrame(() => { window.__ready = true; });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
