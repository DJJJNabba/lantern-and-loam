/**
 * qa-feel: world response while walking (footsteps per second, dust, brush-past bends, rustles) on a few terrains.
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5447 --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" --script tests/qa/feel/world.shot.ts
 */
import type { Page } from 'playwright-core';
import { install, rec, taps, frames } from './_probe';

export default async function run(ctx: { page: Page; sleep(ms: number): Promise<void>; shot(n: string): Promise<string> }): Promise<void> {
  const { page: p, sleep } = ctx;
  await p.mouse.move(5, 5); await sleep(1200); await install(p);
  const out: Record<string, unknown> = {};
  // find a decor-rich strip (swaying decor = grass/flowers) and a path tile row
  const spots = await p.evaluate(`(()=>{const g=__game,m=g.world.map('farm');const ds=(m.decor||[]);const sway=ds.filter(d=>d.sway||/grass|flower|fern|reed/.test(d.sprite||d.id||''));
    const d=sway[Math.floor(sway.length/2)]; return {decor: d?{x:d.x,y:d.y,n:sway.length}:null};})()`) as { decor: { x: number; y: number; n: number } | null };
  out.spots = spots;
  for (const [name, setup] of [['grass-decor', spots.decor ? `g.world.teleport(e,'farm',${spots.decor.x}-60,${spots.decor.y},'right')` : ''], ['start', `const s=g.world.map('farm').spot('start');g.world.teleport(e,'farm',s.tx*16+8-40,s.ty*16+14+24,'right')`]] as const) {
    if (!setup) continue;
    await p.evaluate(`(()=>{const g=__game,e=g.player.entity;${setup};g.camera.snap();})()`); await sleep(400);
    await rec(p, true);
    let maxBends = 0;
    await p.keyboard.down('KeyD');
    for (let i = 0; i < 10; i++) { await sleep(150); maxBends = Math.max(maxBends, await p.evaluate('__game.worldview?.stats?.bends ?? -1') as number); }
    await p.keyboard.up('KeyD'); await sleep(300);
    await rec(p, false);
    const tp = await taps(p), fr = await frames(p);
    const dur = (fr[fr.length - 1].t - fr[0].t) / 1000;
    const steps = tp.filter((t) => t.k === 'sfx' && t.id.startsWith('step.'));
    out[name] = { seconds: +dur.toFixed(2), steps: steps.length, stepIds: [...new Set(steps.map((s) => s.id))], stepGapsMs: steps.slice(1).map((s, i) => Math.round(s.t - steps[i].t)),
      dust: tp.filter((t) => t.k === 'emit' && /dust|splash|snow/.test(t.id)).length, rustle: tp.filter((t) => /rustle|grass/.test(t.id) && t.k === 'sfx').length, maxBends,
      cadence: [...new Set(fr.map((f) => f.anim))].join(',') };
    await ctx.shot(`.scratch/qa-feel/world-${name}.png`);
  }
  console.log(JSON.stringify(out, null, 1));
}
