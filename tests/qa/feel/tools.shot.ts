/**
 * qa-feel: tool impact audit. For each tool: real key press (KeyC) -> swing frames, impact time, every sfx / fx emit /
 * pop / hitstop / shake / text in the following 900 ms, plus a screencast burst assembled into a contact strip.
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5447 --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" \
 *       --script tests/qa/feel/tools.shot.ts            (TAG=after for the second run; ONLY=axe,hoe to filter)
 * Out: .scratch/qa-feel/tools-<tag>.json, .scratch/qa-feel/strips/<tag>-<tool>.png
 */
import type { Page } from 'playwright-core';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { install, rec, frames, taps, burst, strip, type Frame, type Tap } from './_probe';

interface Ctx { page: Page; sleep(ms: number): Promise<void> }

interface Trial { name: string; setup: string; presses?: number; holdMs?: number; gap?: number; key?: string }

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const tag = process.env.TAG ?? 'before';
  const only = process.env.ONLY?.split(',');
  mkdirSync('.scratch/qa-feel/strips', { recursive: true });
  await p.mouse.move(5, 5);
  await sleep(1200);
  await p.evaluate(HELPERS);
  await install(p);
  const trials: Trial[] = [
    { name: 'hoe', setup: `await F.at('farm', F.open('farm')); F.hold('hoe_worn');` },
    { name: 'hoe-miss', setup: `await F.at('farm', F.wall('farm')); F.hold('hoe_worn');` },
    { name: 'can', setup: `const t=F.open('farm'); await F.at('farm', t); F.till('farm', t); F.hold('watering_can_worn');` },
    { name: 'sickle-weeds', setup: `await F.atNode('farm', /node\\.weeds/); F.hold('sickle_worn');` },
    { name: 'sickle-air', setup: `await F.at('farm', F.open('farm')); F.hold('sickle_worn');` },
    { name: 'axe-twig', setup: `await F.atNode('farm', /node\\.twig/); F.hold('axe_worn');` },
    { name: 'pick-rock', setup: `await F.atNode('farm', /node\\.rock_small|node\\.stone/); F.hold('pickaxe_worn');`, presses: 3, gap: 420 },
    { name: 'axe-tree', setup: `await F.travel('dev.woods','chop'); F.hold('axe_worn');`, presses: 4, gap: 420 },
    { name: 'pick-boulder', setup: `await F.travel('dev.woods','boulder'); F.hold('pickaxe_iron');`, presses: 3, gap: 420 },
    { name: 'hoe-charge', setup: `await F.travel('farm','start'); await F.at('farm', F.open('farm')); F.hold('hoe_iron');`, holdMs: 1400 },
    { name: 'hoe-repeat', setup: `await F.at('farm', F.open('farm')); F.hold('hoe_worn');`, holdMs: 1500, key: 'hold+move' },
    { name: 'weapon', setup: `await F.at('farm', F.open('farm')); F.hold('rusty_sword', true);` },
    { name: 'rod', setup: `await F.travel('dev.woods','pond'); F.hold('fishing_rod_worn');`, holdMs: 600 },
  ];
  const results: Record<string, unknown> = {};
  for (const tr of trials) {
    if (only && !only.includes(tr.name)) continue;
    try {
      await p.evaluate(`(async()=>{const F=window.__F; ${tr.setup}})()`);
      await sleep(700);
      await rec(p, true);
      await sleep(60);
      const presses = tr.presses ?? 1;
      const dir = `.scratch/qa-feel/frames/${tag}-${tr.name}`;
      rmSync(dir, { recursive: true, force: true });
      const act = async () => {
        if (tr.key === 'hold+move') { await p.keyboard.down('KeyC'); await sleep(150); await p.keyboard.down('KeyD'); await sleep(tr.holdMs ?? 1000); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyC'); await sleep(400); return; }
        for (let i = 0; i < presses; i++) { await p.keyboard.down('KeyC'); await sleep(tr.holdMs ?? 70); await p.keyboard.up('KeyC'); await sleep(tr.gap ?? 900); }
      };
      const files = await burst(p, 36, dir, { during: act });
      await sleep(300);
      await rec(p, false);
      const fr = await frames(p), tp = await taps(p);
      strip(files.filter((_, i) => i % 1 === 0).slice(0, 32), `.scratch/qa-feel/strips/${tag}-${tr.name}.png`, { x: 400, y: 190, w: 160, h: 140 }, 8);
      results[tr.name] = analyse(fr, tp);
      console.log(tr.name, JSON.stringify(results[tr.name]));
    } catch (err) { results[tr.name] = { error: String(err) }; console.log(tr.name, 'ERROR', String(err).slice(0, 300)); }
  }
  writeFileSync(`.scratch/qa-feel/tools-${tag}.json`, JSON.stringify(results, null, 1));
}

function analyse(fr: Frame[], tp: Tap[]) {
  const downs = tp.filter((t) => t.k === 'keydown' && t.id === 'KeyC').map((t) => t.t);
  const k0 = downs[0] ?? fr[0]?.t ?? 0;
  const firstSwing = fr.find((f) => f.t >= k0 && f.swing);
  const firstImpact = fr.find((f) => f.t >= k0 && f.swing.startsWith('rec'));
  const ev = tp.filter((t) => t.k !== 'keydown' && t.k !== 'keyup' && t.t >= k0 - 5).map((t) => `${Math.round(t.t - k0)}ms ${t.k}:${t.id}${t.a && (t.a as unknown[]).length ? ' ' + JSON.stringify(t.a).slice(0, 80) : ''}`);
  const firstSfx = tp.find((t) => t.k === 'sfx' && t.t >= k0);
  const swings = new Set<number>(); let prev = '';
  for (const f of fr) { if (f.swing.startsWith('wind') && !prev.startsWith('wind')) swings.add(Math.round(f.t - k0)); prev = f.swing; }
  const hsFrames = fr.filter((f) => f.hs > 0).length;
  return { presses: downs.length, swingStartMs: firstSwing ? Math.round(firstSwing.t - k0) : null, impactMs: firstImpact ? Math.round(firstImpact.t - k0) : null,
    firstSfxMs: firstSfx ? Math.round(firstSfx.t - k0) : null, swingStarts: [...swings], hitstopFrames: hsFrames, events: ev.slice(0, 60) };
}

const HELPERS = `(()=>{
  const g = window.__game, T = 16;
  window.__F = {
    g,
    async travel(map, spot) { if (g.world.current.id !== map) await g.world.travel(map, { spot }, { transition: 'none' }); const s=g.world.map(map).spot(spot); g.world.teleport(g.player.entity, map, s.tx*T+8, s.ty*T+14, s.facing||'right'); g.camera.snap(); },
    async at(map, t) { if (g.world.current.id !== map) await g.world.travel(map, { spot: 'start' }, { transition: 'none' }); g.world.teleport(g.player.entity, map, t.tx*T+8, (t.ty+1)*T+14, 'up'); g.camera.snap(); },
    open(map) { const m=g.world.map(map), e=g.player.entity; const cx=Math.floor(e.x/T), cy=Math.floor(e.y/T);
      const ok=(x,y)=>{const t=m.terrainDef(x,y);return t&&t.tillable&&!m.objectAt(x,y)&&m.isFree(x,y)&&!m.getTile?.('soil',x,y)};
      for(let r=1;r<30;r++)for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++) if(ok(x,y)&&ok(x,y+1)&&ok(x+1,y)&&ok(x+1,y+1)) return {tx:x,ty:y}; return {tx:cx,ty:cy-2}; },
    wall(map) { const m=g.world.map(map), e=g.player.entity; const cx=Math.floor(e.x/T), cy=Math.floor(e.y/T);
      for(let r=1;r<30;r++)for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++){const t=m.terrainDef(x,y); if(t&&!t.tillable&&!m.objectAt(x,y)&&m.isFree(x,y)&&m.isFree(x,y+1)&&!m.objectAt(x,y+1)) return {tx:x,ty:y};} return {tx:cx,ty:cy}; },
    till(map, t) { try { g.systems.get('farming').till(map, t.tx, t.ty); } catch(e) { console.log('till', e.message); } },
    async atNode(map, re) { if (g.world.current.id !== map) await g.world.travel(map, { spot: 'start' }, { transition: 'none' });
      const m=g.world.map(map), e=g.player.entity; const os=m.objectsIn({x:0,y:0,w:m.width,h:m.height}).filter(o=>re.test(o.type)&&m.isFree(o.tx,o.ty+1)&&!m.objectAt(o.tx,o.ty+1));
      os.sort((a,b)=>Math.hypot(a.tx*T-e.x,a.ty*T-e.y)-Math.hypot(b.tx*T-e.x,b.ty*T-e.y)); const o=os[0]; if(!o) throw new Error('no node '+re);
      g.world.teleport(e, map, o.tx*T+8, (o.ty+1)*T+14, 'up'); g.camera.snap(); return o; },
    hold(id, any) { const inv=g.player.inventory; let slot=-1; for (let i=0;i<12;i++){const s=inv.get(i); if(s&&s.id===id){slot=i;break;}}
      if (slot<0) { if (any && !g.content.items.find(id)) { const w=g.content.items.all().find(i=>i.category==='weapon'); id=w.id; } inv.set(11,{id,qty:1}); slot=11; }
      g.net.call('player.hotbar',{slot}); g.debug.run('energy 270'); },
  };
})()`;
