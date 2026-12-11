/**
 * qa-feel: movement + camera measurements (acceleration, stop, diagonal, reversal look-ahead, centre-third, jitter).
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5447 --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" \
 *       --script tests/qa/feel/movement.shot.ts
 * Writes .scratch/qa-feel/movement.json (+ TAG env suffix) and prints a summary.
 */
import type { Page } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { install, rec, frames, speed, type Frame } from './_probe';

interface Ctx { page: Page; sleep(ms: number): Promise<void>; shot(n?: string): Promise<string> }

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const tag = process.env.TAG ?? 'before';
  mkdirSync('.scratch/qa-feel', { recursive: true });
  await p.mouse.move(5, 5);
  await sleep(1500);
  await install(p);
  // find an open strip: 24 free tiles wide x 9 tall on the current map
  const spot = await p.evaluate(`(()=>{const g=__game,e=g.player.entity,m=g.world.map(e.mapId);
    const free=(x,y)=>m.isFree(x,y)&&!m.objectAt(x,y);
    for(let y=8;y<m.height-8;y++)for(let x=4;x<m.width-24;x++){let ok=true;for(let j=-1;j<=1&&ok;j++)for(let i=0;i<20&&ok;i++)if(!free(x+i,y+j))ok=false; if(ok) return {map:e.mapId,x,y};}
    return null;})()`) as { map: string; x: number; y: number } | null;
  if (!spot) { console.log('no open strip'); return; }
  const stand = (tx: number, ty: number) => p.evaluate(`(()=>{const g=__game;g.world.teleport(g.player.entity,'${spot.map}',${tx}*16+8,${ty}*16+14,'right');g.camera.snap();})()`);
  const hold = async (keys: string[], ms: number) => { for (const k of keys) await p.keyboard.down(k); await sleep(ms); for (const k of keys) await p.keyboard.up(k); };
  const out: Record<string, unknown> = { spot };

  // 1. straight run: accel + stop
  await stand(spot.x + 2, spot.y); await sleep(600);
  await rec(p, true); await sleep(100);
  await hold(['KeyD'], 1200); await sleep(700);
  await rec(p, false);
  const f1 = await frames(p);
  out.straight = analyseRun(f1);

  // 2. diagonal
  await stand(spot.x + 2, spot.y - 3); await sleep(500);
  await rec(p, true); await sleep(100); await hold(['KeyD', 'KeyS'], 900); await sleep(400); await rec(p, false);
  const f2 = await frames(p);
  const dmax = Math.max(...posSpeed(f2));
  out.diagonal = { peakSpeedPos: round(dmax), peakVel: round(Math.max(...f2.map(speed))) };

  // 3. reversal: right then left (camera look-ahead swing, centre third)
  await stand(spot.x + 6, spot.y); await sleep(500);
  await rec(p, true); await sleep(100);
  await hold(['KeyD'], 1000); await hold(['KeyA'], 1300); await sleep(1200);
  await rec(p, false);
  const f3 = await frames(p);
  out.reversal = analyseCam(f3);
  // 4. quick taps (turn responsiveness): 4 x 90 ms taps alternating
  await stand(spot.x + 10, spot.y); await sleep(500);
  await rec(p, true); await sleep(100);
  for (const k of ['KeyD', 'KeyA', 'KeyS', 'KeyW']) { await hold([k], 90); await sleep(250); }
  await rec(p, false);
  const f4 = await frames(p);
  out.taps = f4.filter((_, i) => i % 3 === 0).map((f) => `${Math.round(f.t)}:${f.facing}:${f.anim}:${round(speed(f))}`).join(' ');
  out.tapMoved = round(Math.hypot(f4[f4.length - 1].x - f4[0].x, f4[f4.length - 1].y - f4[0].y));
  out.fps = round(1000 / median([...f1, ...f3].map((f) => f.dt)));
  writeFileSync(`.scratch/qa-feel/movement-${tag}.json`, JSON.stringify({ out, f1, f3 }, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

const round = (n: number) => Math.round(n * 10) / 10;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0; };
function posSpeed(f: Frame[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < f.length; i++) { const dt = (f[i].t - f[i - 1].t) / 1000; r.push(dt > 0 ? Math.hypot(f[i].x - f[i - 1].x, f[i].y - f[i - 1].y) / dt : 0); }
  return r;
}
function analyseRun(f: Frame[]) {
  const i0 = f.findIndex((x) => speed(x) > 0.5);
  if (i0 < 0) return { error: 'never moved' };
  const top = Math.max(...f.map(speed));
  const t0 = f[i0 - 1]?.t ?? f[i0].t;
  const t50 = f.find((x) => x.t >= t0 && speed(x) >= top * 0.5)!.t - t0;
  const t90 = f.find((x) => x.t >= t0 && speed(x) >= top * 0.9)!.t - t0;
  const iTop = f.findIndex((x) => speed(x) >= top * 0.99);
  // release: first frame after peak plateau where speed drops below 95 %
  let iRel = -1; for (let i = iTop + 1; i < f.length; i++) if (speed(f[i]) < top * 0.95) { iRel = i - 1; break; }
  const tr = f[iRel].t;
  const iStop = f.findIndex((x, i) => i > iRel && speed(x) === 0);
  const i10 = f.findIndex((x, i) => i > iRel && speed(x) < top * 0.1);
  const stopDist = Math.hypot(f[iStop]?.x - f[iRel].x, f[iStop]?.y - f[iRel].y);
  // jitter: screen x of player (x - frame cam x) while at top speed: std dev of per-frame deltas
  const plat = f.slice(iTop, iRel);
  const scr = plat.map((x) => Math.round(x.x) - x.fx);
  const dd = scr.slice(1).map((v, i) => v - scr[i]);
  const worldStep = plat.slice(1).map((x, i) => Math.round(x.x) - Math.round(plat[i].x));
  return { top: round(top), t50: Math.round(t50), t90: Math.round(t90), stopMs: Math.round(f[iStop]?.t - tr), to10Ms: Math.round(f[i10]?.t - tr), stopDist: round(stopDist),
    screenDeltaMaxAbs: round(Math.max(0, ...dd.map(Math.abs))), worldStepHist: hist(worldStep), anims: [...new Set(f.map((x) => x.anim))].join(',') };
}
function hist(a: number[]) { const h: Record<string, number> = {}; for (const v of a) h[v] = (h[v] ?? 0) + 1; return h; }
function analyseCam(f: Frame[]) {
  // player screen offset from view centre in world px (frameState centre)
  const off = f.map((x) => ({ t: x.t, dx: x.x - x.fx, dy: (x.y - 12) - x.fy, vw: x.vw }));
  const maxAbs = Math.max(...off.map((o) => Math.abs(o.dx)));
  const vw = f.find((x) => x.vw)?.vw ?? 480;
  // swing: after the reversal (vx sign flip), how long until dx settles within 2 px of its final steady value
  const iFlip = f.findIndex((x, i) => i > 0 && (f[i - 1].vx ?? 0) > 1 && (x.vx ?? 0) < -1);
  const series = off.filter((_, i) => i % 4 === 0).map((o) => `${Math.round(o.t)}:${round(o.dx)}`).join(' ');
  return { maxAbsDx: round(maxAbs), viewW: vw, thirdHalf: round(vw / 6), iFlip, series };
}
