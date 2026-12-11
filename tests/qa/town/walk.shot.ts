/**
 * qa-town in-browser walkthrough (NOT a Vitest file): every outdoor map and every interior at day and at dusk (HUD on),
 * one villager talked to per map (real E key), one purchase per keeper shop (real counter interact + the buy action),
 * the Social tab. Shots + an index land in .scratch/qa-town/walk/.
 *
 *   npx tsx tests/integration/serve.ts 5391 &
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script tests/qa/town/walk.shot.ts --size 1280x720
 *   PART=maps|talk|shops|social (default all)
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import type { Page } from 'playwright-core';

interface Ctx { page: Page; url(p?: string): string; shot(n?: string, p?: Page): Promise<string>; sleep(ms: number): Promise<void>; waitReady(p?: Page): Promise<void> }

const OUT = '.scratch/qa-town/walk';
const OUTDOOR = ['farm', 'terrace_road', 'kettlewick', 'cedarhush', 'mirror_tarn', 'paddies', 'high_pasture', 'whisperstalk', 'steamrest', 'shrine_ruins', 'hollow_stair', 'cloudgate', 'spirit_glade'];

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const part = process.env.PART ?? 'all';
  mkdirSync(OUT, { recursive: true });
  const index: string[] = ['# qa-town walkthrough', '', '| shot | what | notes |', '|---|---|---|'];
  const notes: string[] = [];
  p.on('pageerror', (e) => notes.push(`pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') notes.push(`console.error: ${m.text().slice(0, 160)}`); });
  const ev = <T = unknown>(js: string) => p.evaluate(js) as Promise<T>;
  const key = async (k: string, hold = 60) => { await p.keyboard.down(k); await sleep(hold); await p.keyboard.up(k); await sleep(120); };
  let n = 0;
  const shot = async (name: string, what: string, note = '') => {
    await ev(`document.querySelectorAll('vite-error-overlay').forEach(e=>e.remove())`);
    n++;
    const file = `${String(n).padStart(3, '0')}-${name}.png`;
    await ctx.shot(`${OUT}/${file}`);
    index.push(`| ![](${file}) | ${what} | ${note} |`);
  };
  const closeAll = async () => { for (let i = 0; i < 8; i++) { if (!(await ev<boolean>('!!(window.__game.ui.top || window.__game.ui.blocking)'))) return; await key('Escape'); await sleep(250); } };
  const advance = async (max = 10) => { for (let i = 0; i < max; i++) { if (!(await ev<boolean>('window.__game.ui.blocking'))) return; await key('Enter'); await sleep(250); } };

  await p.goto(ctx.url('map=kettlewick&spot=default&time=1000&seed=4&day=2&season=spring&weather=clear'));
  await ctx.waitReady();
  await sleep(1500);
  await p.mouse.move(1270, 360);
  await ev(`(()=>{ const g = window.__game, T = 16; window.__qa = {
    g,
    async go(map, spot) { await g.world.travel(map, spot ? { spot } : {}, { transition: 'none' }); },
    stand(map, tx, ty, dir) { g.world.teleport(g.player.entity, map, tx*T+8, ty*T+14, dir||'down'); },
    time(hhmm) { g.debug.run('time '+hhmm); },
    first(map) { const m = g.world.map(map); const s = m.spots.find(s=>s.name.startsWith('from.')) || m.spot('entry') || m.spot('default') || m.spots[0]; return s && s.name; },
    villagerOn(map) { const npc = g.systems.get('npc'); for (const d of g.content.npcs.all()) { const w = npc.whereIs(d.id); if (w && w.map === map) return { id: d.id, ...w }; } return null; },
    errs() { return (window.__errors||[]).map(e=>e.path+': '+e.message).slice(-5); },
  }; })()`);
  await ev(`window.__game.debug.run('freeze 1')`).catch(() => {});

  if (part === 'all' || part === 'maps') {
    const interiors = await ev<string[]>(`window.__game.content.maps.all().filter(d=>d.id.startsWith('int.')&&!d.template).map(d=>d.id).sort()`);
    for (const map of [...OUTDOOR, ...interiors]) {
      for (const [t, label] of [['1100', 'day'], ['1900', 'dusk']] as const) {
        const spot = await ev<string>(`window.__qa.first(${JSON.stringify(map)})`);
        await ev(`window.__qa.time('${t}')`);
        await ev(`window.__qa.go(${JSON.stringify(map)}, ${JSON.stringify(spot)})`);
        await sleep(900);
        await closeAll();
        await shot(`${map}-${label}`, `${map} @ ${spot}, ${t}`);
      }
    }
  }

  if (part === 'all' || part === 'talk') {
    await ev(`window.__qa.time('1300')`);
    for (const map of [...OUTDOOR, 'int.pantry', 'int.teahouse', 'int.smithy', 'int.inn', 'int.school', 'int.archive', 'int.apothecary']) {
      await ev(`window.__qa.go(${JSON.stringify(map)})`);
      await sleep(700);
      const v = await ev<{ id: string; map: string; tx: number; ty: number } | null>(`window.__qa.villagerOn(${JSON.stringify(map)})`);
      if (!v) { index.push(`| — | ${map}: nobody here at 13:00 | |`); continue; }
      // stand south of them facing up (or north when blocked)
      await ev(`(()=>{ const q=window.__qa, m=q.g.world.map(${JSON.stringify(map)}); const v=${JSON.stringify(v)}; const below=m.isFree(v.tx,v.ty+1); q.stand(v.map, v.tx, below? v.ty+1 : v.ty-1, below?'up':'down'); })()`);
      await sleep(500);
      await key('KeyE');
      await sleep(900);
      await shot(`talk-${v.id}`, `talk to ${v.id} on ${map}`, (await ev<boolean>('window.__game.ui.blocking')) ? '' : 'NO DIALOGUE OPENED');
      await advance(); await closeAll();
    }
  }

  if (part === 'all' || part === 'shops') {
    const counters = await ev<{ shop: string; map: string; tx: number; ty: number; fx: number; fy: number; day: number; t: number }[]>(`(()=>{
      const g = window.__game, out = [];
      const open = { pantry: [2,1100], forge: [2,1000], carpentry: [2,1000], teahouse: [2,1100], fishmonger: [2,1400], apothecary: [2,1100], pasture: [2,1000], lodge: [2,1000], inn: [2,1000] };
      for (const d of g.content.maps.all()) { if (!d.id.startsWith('int.')) continue; const m = g.world.map(d.id);
        for (const z of m.zones) { const shop = (z.props && z.props.shop) || (z.id.startsWith('shop.') ? z.id.slice(5) : ''); if (!open[shop]) continue;
          let f = null; for (let y=z.area.y;y<z.area.y+z.area.h&&!f;y++) for (let x=z.area.x;x<z.area.x+z.area.w;x++) if (m.isFree(x,y)) { f={x,y}; break; }
          if (f) out.push({ shop, map: d.id, tx: f.x, ty: f.y-1, fx: f.x, fy: f.y, day: open[shop][0], t: open[shop][1] }); } }
      return out; })()`);
    for (const c of counters) {
      await ev(`window.__game.debug.run('day ${c.day}')`).catch(() => {});
      await ev(`window.__qa.time('${String(c.t - 100).padStart(4, '0')}')`);
      await ev(`window.__game.debug.run('freeze 0')`).catch(() => {});
      await ev(`window.__qa.go(${JSON.stringify(c.map)})`);
      await ev(`window.__game.clock.speed = 30`);
      await sleep(2500); // keepers walk in
      await ev(`window.__game.clock.speed = 1`);
      await ev(`window.__game.debug.run('freeze 1')`).catch(() => {});
      await ev(`window.__qa.stand(${JSON.stringify(c.map)}, ${c.fx}, ${c.fy}, 'up')`);
      await sleep(400);
      await key('KeyE');
      await sleep(900);
      const top = await ev<string>('window.__game.ui.top');
      if (top !== 'shop') { await advance(3); await sleep(300); }
      const top2 = await ev<string>('window.__game.ui.top');
      const bought = await ev<string>(`(async()=>{ const g=window.__game; const sh=g.systems.get('shops'); const o=sh.offers(${JSON.stringify(c.shop)}).filter(o=>!o.recipe&&o.left!==0).sort((a,b)=>a.price-b.price)[0]; if(!o) return 'no offer'; try { await g.net.call('shops.buy',{shop:${JSON.stringify(c.shop)},item:o.item,qty:1}); return 'bought '+o.item+' for '+o.price; } catch(e) { return 'buy failed: '+e.message; } })()`);
      await sleep(500);
      await shot(`shop-${c.shop}`, `${c.shop} counter (${c.map})`, `screen=${top2}; ${bought}`);
      await closeAll();
    }
  }

  if (part === 'all' || part === 'social') {
    await ev(`(()=>{ const g=window.__game, npc=g.systems.get('npc'); for (const id of ['wren','posy','odessa','tobin','pim','juno','hale','maribel']) npc.addFriendship(g.player, id, 300); })()`).catch(() => {});
    await ev(`window.__game.systems.get('npc').openSocial()`);
    await sleep(1200);
    await shot('social', 'Social tab after meeting 8 villagers');
    await closeAll();
  }

  index.push('', '## Notes', ...notes.slice(0, 60).map((x) => `- ${x}`), '', `errors: ${JSON.stringify(await ev('window.__qa.errs()'))}`);
  writeFileSync(`${OUT}/index.md`, index.join('\n'));
  console.log(`walk: ${n} shots, ${notes.length} notes`);
}
