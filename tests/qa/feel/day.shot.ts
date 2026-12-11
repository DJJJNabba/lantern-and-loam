/**
 * qa-feel: the first day as an experience. Real keys for what a player presses; teleports between places (walk time is
 * estimated from path length / walk speed and printed). The probe records every sfx / toast / banner / say / fx
 * call with its time, so the beat sheet in docs/qa/feel.md is built from this log + the storyboard shots.
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5447 --size 1280x720 --script tests/qa/feel/day.shot.ts
 * Out: .scratch/qa-feel/day/<nn>-<what>.png, .scratch/qa-feel/day/timeline.json
 */
import type { Page } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { install, taps, burst, strip } from './_probe';

const CLEAN = `(()=>{document.querySelectorAll('vite-error-overlay').forEach(e=>e.remove());})()`;
interface Ctx { page: Page; url(p?: string): string; shot(n?: string, p?: Page): Promise<string>; sleep(ms: number): Promise<void> }

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const dir = '.scratch/qa-feel/day';
  mkdirSync(dir, { recursive: true });
  const beats: { t: number; what: string; note?: string }[] = [];
  let t0 = Date.now();
  let n = 0;
  const ev = <T = unknown>(js: string) => p.evaluate(js) as Promise<T>;
  const beat = async (what: string, note?: string, shot = true) => {
    const t = Math.round((Date.now() - t0) / 100) / 10;
    beats.push({ t, what, note });
    console.log(`[${t}s] ${what}${note ? ' - ' + note : ''}`);
    if (shot) { n++; await ev(CLEAN); await ctx.shot(`${dir}/${String(n).padStart(2, '0')}-${what}.png`); }
  };
  const key = async (k: string, hold = 60) => { await p.keyboard.down(k); await sleep(hold); await p.keyboard.up(k); await sleep(120); };
  const advance = async (max = 14) => { for (let i = 0; i < max; i++) { if (!(await ev<boolean>('window.__game.ui.blocking'))) return i; await key('Enter'); await sleep(300); } return max; };
  const closeAll = async () => { for (let i = 0; i < 6; i++) { if (!(await ev<boolean>('!!(window.__game.ui.top || window.__game.ui.blocking)'))) return; await key('Escape'); await sleep(300); } };
  p.on('pageerror', (e) => console.log('pageerror', e.message));

  await p.goto(ctx.url('titletime=golden&titlefreeze=1'));
  await p.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
  await p.mouse.move(1270, 360);
  await ev(`(async()=>{const g=window.__game;for(const m of await g.save.list()) await g.save.delete(m.slot); if(window.__title) await window.__title.ctx.refreshSaves();})()`);
  await install(p);
  t0 = Date.now();
  await sleep(2500);
  await beat('title');
  await key('Enter'); await sleep(1500);
  await beat('creator', String(await ev('window.__game.ui.top')));
  await ev(`(()=>{const c=window.__title.ctx;const pr=c.loadProfile();pr.name='Ada';pr.farm='Ninth Step';pr.pronoun='they';c.saveProfile(pr);c.go('title.letter',pr);})()`);
  await sleep(2500);
  await beat('letter');
  let presses = 0;
  for (let i = 0; i < 14; i++) { if ((await ev('window.__kernel.session.state')) === 'playing') break; await key('Enter'); presses++; await sleep(450); }
  await beat('letter-done', `${presses} Enter presses to get through the letter`, false);
  for (let t = 0; t < 30; t++) { if ((await ev('window.__kernel.session.state')) === 'playing') break; await sleep(400); }
  await sleep(600);
  await beat('wake', String(await ev('window.__game.ui.top')));
  await sleep(4000);
  await ev(CLEAN);
  await beat('wake+4s', `first seconds: top=${await ev('window.__game.ui.top')}`);
  // the arrival cutscene: let it play, pressing Enter only when a line waits (count presses, time it)
  const c0 = Date.now(); let lines = 0;
  for (let i = 0; i < 160; i++) {
    const st = await ev<{ top: string | null; blocking: boolean }>('({top: window.__game.ui.top, blocking: !!window.__game.ui.blocking})');
    if (!st.top && !st.blocking) break;
    if (i % 4 === 3) { await ev(CLEAN); if (i % 16 === 3) await beat(`intro-${i}`, `top=${st.top}`); await key('Enter'); lines++; }
    await sleep(400);
  }
  await beat('intro-done', `opening scene ${((Date.now() - c0) / 1000).toFixed(1)} s, ${lines} Enter presses`);
  await ev(`(()=>{const g=window.__game,T=16;window.__D={g,stand(map,tx,ty,dir){g.world.teleport(g.player.entity,map,tx*T+8,ty*T+14,dir||'up');g.camera.snap();},
    hold(id){const inv=g.player.inventory;for(let i=0;i<12;i++){const s=inv.get(i);if(s&&s.id===id){g.net.call('player.hotbar',{slot:i});return i;}}inv.set(11,{id,qty:20});g.net.call('player.hotbar',{slot:11});return 11;},
    dist(map,tx,ty){const e=g.player.entity;try{const path=g.world.findPath(map,{tx:Math.floor(e.x/T),ty:Math.floor(e.y/T)},{tx,ty},{allowAdjacent:true,maxSteps:6000});return path?path.length:-1;}catch{return -1}}};})()`);
  // mailbox
  const mb = await ev<{ tx: number; ty: number; d: number }>(`(()=>{const o=__D.g.world.map('farm').objectsOf('furn.mailbox')[0];return {tx:o.tx,ty:o.ty,d:__D.dist('farm',o.tx,o.ty+1)};})()`);
  await ev(`__D.stand('farm', ${mb.tx}, ${mb.ty + 1}, 'up')`); await sleep(400);
  await beat('mailbox', `walk ~${mb.d} tiles (~${(mb.d * 16 / 84).toFixed(1)} s) from the door`);
  await key('KeyE'); await sleep(1000);
  await beat('mail-open', String(await ev('window.__game.ui.top')));
  await closeAll(); await advance(); await sleep(300);
  // clear three weeds/twigs with real swings
  const nodes = await ev<{ tx: number; ty: number; type: string }[]>(`(()=>{const m=__D.g.world.map('farm'),e=__D.g.player.entity;return m.objectsIn({x:0,y:0,w:m.width,h:m.height}).filter(o=>/node\\.(weeds|twig|rock_small)/.test(o.type)&&m.isFree(o.tx,o.ty+1)&&!m.objectAt(o.tx,o.ty+1)).sort((a,b)=>Math.hypot(a.tx*16-e.x,a.ty*16-e.y)-Math.hypot(b.tx*16-e.x,b.ty*16-e.y)).slice(0,3).map(o=>({tx:o.tx,ty:o.ty,type:o.type}));})()`);
  const tool: Record<string, string> = { 'node.weeds': 'sickle_worn', 'node.twig': 'axe_worn', 'node.rock_small': 'pickaxe_worn' };
  for (const o of nodes) { await ev(`__D.hold('${tool[o.type]}'); __D.stand('farm', ${o.tx}, ${o.ty + 1}, 'up')`); await sleep(250); for (let i = 0; i < 3; i++) { await key('KeyC', 80); await sleep(330); } }
  await sleep(700);
  await beat('cleared', nodes.map((o) => o.type).join(','));
  // till a row by holding Use and walking (the strafe-repeat), then plant + water
  const row = await ev<{ x: number; y: number }>(`(()=>{const m=__D.g.world.map('farm'),e=__D.g.player.entity;const ok=(x,y)=>{const t=m.terrainDef(x,y);return t&&t.tillable&&!m.objectAt(x,y)&&m.isFree(x,y)};for(let r=2;r<25;r++)for(let y=Math.floor(e.y/16)-r;y<=Math.floor(e.y/16)+r;y++)for(let x=Math.floor(e.x/16)-r;x<=Math.floor(e.x/16)+r;x++){let g=true;for(let i=0;i<7&&g;i++)if(!ok(x+i,y)||!ok(x+i,y+1))g=false;if(g)return{x,y};}return null;})()`);
  await ev(`__D.hold('hoe_worn'); __D.stand('farm', ${row.x}, ${row.y + 1}, 'up')`); await sleep(400);
  await p.keyboard.down('KeyC'); await sleep(150); await p.keyboard.down('KeyD'); await sleep(1900); await p.keyboard.up('KeyD'); await p.keyboard.up('KeyC'); await sleep(500);
  const tilled = await ev<number>(`(()=>{let n=0;for(let i=0;i<8;i++)if(__D.g.world.map('farm').getTile('soil',${row.x}+i,${row.y}))n++;return n;})()`).catch(() => -1);
  await beat('tilled-row', `hold Use + walk right 1.9 s -> ${tilled} tiles tilled`);
  await ev(`__D.hold('radish_seeds')`);
  for (let i = 0; i < 6; i++) { await ev(`__D.stand('farm', ${row.x + i}, ${row.y + 1}, 'up')`); await key('KeyC', 70); await sleep(200); }
  await ev(`__D.hold('watering_can_worn')`);
  for (let i = 0; i < 6; i++) { await ev(`__D.stand('farm', ${row.x + i}, ${row.y + 1}, 'up')`); await key('KeyC', 70); await sleep(520); }
  await beat('planted-watered');
  // the first harvest (ripened by debug): three in a row with E, walking along the row
  await ev(`__D.g.debug.run('farm ripe')`); await sleep(400);
  await ev(`__D.hold('hoe_worn'); __D.g.net.call('player.hotbar',{slot:11}); __D.g.player.inventory.set(11,null);`);
  const k0 = await ev<number>('performance.now() - window.__feel.t0');
  for (let i = 0; i < 4; i++) { await ev(`__D.stand('farm', ${row.x + i}, ${row.y + 1}, 'up')`); await key('KeyE', 60); await sleep(i === 0 ? 150 : 250); }
  const files = await burst(p, 30, `${dir}/harvest-frames`, { during: () => sleep(1400) });
  strip(files, `${dir}/harvest-strip.png`, { x: 540, y: 230, w: 220, h: 200 }, 6);
  await beat('first-harvest', 'four radishes with E');
  const hv = (await taps(p)).filter((t) => t.t >= k0 && t.t <= k0 + 4500 && t.k !== 'keyup');
  // menu open
  await closeAll(); await advance(); await sleep(400);
  const m0 = await ev<number>('performance.now() - window.__feel.t0');
  const menuFiles = await burst(p, 16, `${dir}/menu-frames`, { during: async () => { await key('KeyI', 60); await sleep(500); } });
  strip(menuFiles, `${dir}/menu-strip.png`, { x: 0, y: 0, w: 1280, h: 720 }, 4, 1);
  const menuTop = await ev('window.__game.ui.top');
  await beat('menu', `top=${menuTop}`);
  const mt = (await taps(p)).filter((t) => t.t >= m0 && t.t <= m0 + 900).map((t) => `${Math.round(t.t - m0)}ms ${t.k}:${t.id}`);
  await closeAll(); await sleep(400);
  // dusk
  await ev(`__D.g.debug.run('time 1820')`); await sleep(5000);
  await beat('dusk-1825');
  await ev(`__D.g.debug.run('time 1900')`); await sleep(3000);
  await beat('dusk-1900');
  // bed: end the day, time the summary
  const d0 = await ev<number>('performance.now() - window.__feel.t0');
  await ev(`__D.g.debug.run('endday')`);
  let sumAt = -1;
  for (let i = 0; i < 60; i++) { const top = await ev<string | null>('window.__game.ui.top'); if (top && /summary|day/.test(top)) { sumAt = i * 250; break; } await sleep(250); }
  await sleep(1500);
  await beat('summary', `summary screen after ${sumAt} ms (${await ev('window.__game.ui.top')})`);
  await sleep(2500);
  await beat('summary+4s');
  let skips = 0;
  for (let i = 0; i < 12; i++) { if ((await ev('window.__kernel.session.state')) === 'playing' && !(await ev('window.__game.ui.top'))) break; await key('Enter'); skips++; await sleep(500); }
  await sleep(1500);
  await beat('morning', `${skips} presses to get from the summary to day 2`);
  await sleep(3000);
  await beat('morning+3s');
  const dt = (await taps(p)).filter((t) => t.t >= d0).map((t) => `${Math.round(t.t - d0)}ms ${t.k}:${t.id}${t.a ? ' ' + JSON.stringify(t.a).slice(0, 70) : ''}`);
  const all = (await taps(p)).filter((t) => /toast|banner|say|music/.test(t.k)).map((t) => `${(t.t / 1000).toFixed(1)}s ${t.k}:${String(t.id).slice(0, 90)}`);
  writeFileSync(`${dir}/timeline.json`, JSON.stringify({ beats, harvest: hv.map((t) => `${Math.round(t.t - k0)}ms ${t.k}:${t.id}${t.a ? ' ' + JSON.stringify(t.a).slice(0, 90) : ''}`), menu: mt, night: dt.slice(0, 200), messages: all }, null, 1));
  console.log('errors', JSON.stringify(await ev('(window.__errors||[]).map(e=>e.path+": "+e.message).slice(-8)')));
}
