/**
 * Storyboard of a newcomer's first minutes with the guide (owner: onboarding). NOT a scenario module: a shot-tool
 * script (`--script`). Plays title → creator → letter → wake → mailbox → field with REAL input (keys on desktop,
 * CDP touch taps on --mobile), screenshotting every hint as it appears, then the Map and Guide tabs.
 *
 *   npx tsx tests/integration/serve.ts 5749 &          # private no-HMR server (restart after source edits)
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5749 --script tools/scenario/guide-storyboard.shot.ts
 *   TAG=m npx tsx tools/shot.ts --url http://127.0.0.1:5749 --script tools/scenario/guide-storyboard.shot.ts --mobile
 *
 * Shots: .scratch/onboarding/<tag>-NN-<what>.png ; a timeline of hints (seconds since waking) is printed at the end.
 */
import type { Page } from 'playwright-core';

interface Ctx { page: Page; url(p?: string): string; shot(n?: string, p?: Page): Promise<string>; sleep(ms: number): Promise<void> }

const CLEAN = `(()=>{document.querySelectorAll('vite-error-overlay').forEach(e=>e.remove());})()`;

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const tag = process.env.TAG ?? 'd';
  const mobile = tag.startsWith('m');
  let n = 0;
  const timeline: string[] = [];
  const shot = async (what: string) => { await p.evaluate(CLEAN); n++; await ctx.shot(`.scratch/onboarding/${tag}-${String(n).padStart(2, '0')}-${what}.png`); };
  const ev = <T = unknown>(js: string) => p.evaluate(js) as Promise<T>;
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 160)));
  const key = async (k: string, hold = 60) => { await p.keyboard.down(k); await sleep(hold); await p.keyboard.up(k); await sleep(100); };
  const cdp = mobile ? await p.context().newCDPSession(p) : null;
  /** A real touch at UI-virtual coords converted to CSS px. */
  const touchUi = async (ux: number, uy: number, ms = 80) => {
    const s = await ev<{ sx: number; sy: number }>(`(()=>{const g=window.__game;const c=g.renderer.canvas.getBoundingClientRect();return {sx:c.width/g.ui.w, sy:c.height/g.ui.h};})()`);
    const x = ux * s.sx, y = uy * s.sy;
    await cdp!.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await sleep(ms);
    await cdp!.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(150);
  };
  /** Press a world-side action like a player would (key on desktop, the touch button on phones). */
  const press = async (action: 'use' | 'interact', hold = 70) => {
    if (!mobile) { await key(action === 'use' ? 'KeyC' : 'KeyE', hold); return; }
    const r = await ev<{ x: number; y: number; w: number; h: number } | null>(`window.__game.ui.touchLayout?.${action} ?? null`);
    if (r) await touchUi(r.x + r.w / 2, r.y + r.h / 2, hold);
  };
  /** Walk with the keyboard / the virtual stick for ms in a direction. */
  const walk = async (dir: 'up' | 'down' | 'left' | 'right', ms: number) => {
    if (!mobile) { const k = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }[dir]; await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); await sleep(120); return; }
    const z = await ev<{ x: number; y: number; w: number; h: number }>(`window.__game.ui.touchLayout.stickZone`);
    const s = await ev<{ sx: number; sy: number }>(`(()=>{const g=window.__game;const c=g.renderer.canvas.getBoundingClientRect();return {sx:c.width/g.ui.w, sy:c.height/g.ui.h};})()`);
    const cx = (z.x + z.w * 0.4) * s.sx, cy = (z.y + z.h * 0.6) * s.sy;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    await cdp!.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 2 }] });
    for (let i = 1; i <= 6; i++) { await cdp!.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + d[0] * i * 8 * s.sx / 3, y: cy + d[1] * i * 8 * s.sy / 3, id: 2 }] }); await sleep(30); }
    await sleep(ms);
    await cdp!.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(150);
  };
  const state = () => ev<{ hint: string | null; t: number; top: string | null; blocking: boolean; goal: unknown; map: string; tx: number; ty: number }>(`(()=>{const g=window.__game;const gd=g.systems.get('guide');const e=g.player.entity;return {hint: gd.active()?.id ?? null, t: Math.round(g.now*10)/10, top: g.ui.top, blocking: g.ui.blocking, goal: gd.goal(), map: e.mapId, tx: Math.floor(e.x/16), ty: Math.floor((e.y-1)/16)};})()`);
  let t0 = 0;
  /** Wait until a hint (or a specific one) is up; screenshot it once. */
  const seenShots = new Set<string>();
  const waitHint = async (id: string | null, ms = 8000): Promise<string | null> => {
    for (let t = 0; t < ms; t += 200) {
      const s = await state();
      if (s.hint && (!id || s.hint === id)) {
        if (!seenShots.has(s.hint)) { seenShots.add(s.hint); timeline.push(`${(s.t - t0).toFixed(1)}s ${s.hint}`); await sleep(450); await shot(s.hint.replace('hint.', 'hint-')); }
        return s.hint;
      }
      await sleep(200);
    }
    return null;
  };
  /** Advance dialogue (Enter on desktop, a tap mid-screen on phones) until nothing blocks. */
  const advance = async (max = 12) => {
    for (let i = 0; i < max; i++) {
      if (!(await ev<boolean>('window.__game.ui.blocking'))) return;
      if (mobile) { const w = await ev<{ w: number; h: number }>('({w: window.__game.ui.w, h: window.__game.ui.h})'); await touchUi(w.w / 2, w.h * 0.82); } else await key('Enter');
      await sleep(300);
    }
  };
  /** Let a playing cutscene run to its end, advancing its dialogue. */
  const throughScene = async (ms = 60000) => {
    for (let t = 0; t < ms; t += 400) {
      const playing = await ev<boolean>(`(()=>{const g=window.__game;return (g.systems.has('cutscenes')&&g.systems.get('cutscenes').playing)||g.ui.blocking;})()`);
      if (!playing) return;
      if (await ev<boolean>('window.__game.ui.blocking')) await advance(1);
      await sleep(400);
    }
  };

  // ------------------------------------------------------------------ title -> creator -> letter -> farm
  await p.goto(ctx.url('titletime=golden&titlefreeze=1'));
  await p.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
  if (!mobile) await p.mouse.move(1900, 560);
  await ev(`(async()=>{const g=window.__game;for(const m of await g.save.list()) await g.save.delete(m.slot); if(window.__title) await window.__title.ctx.refreshSaves();})()`);
  await sleep(2500);
  await key('Enter'); await sleep(1200);
  await ev(`(()=>{const c=window.__title.ctx;const pr=c.loadProfile();pr.name='Ada';pr.farm='Ninth Step';pr.pronoun='they';c.saveProfile(pr);c.go('title.letter',pr);})()`);
  await sleep(1500);
  for (let i = 0; i < 10; i++) { await key('Enter'); await sleep(300); }
  for (let t = 0; t < 40; t++) { if ((await ev('window.__kernel.session.state')) === 'playing') break; await sleep(500); }
  if (mobile) await ev(`(()=>{const k=window.__kernel; try{ k.input.setMode?.('touch'); }catch(e){} })()`);
  t0 = (await state()).t;
  await sleep(1200);
  await shot('wake');
  // the arrival scene (Posy at the gate) plays first on day 1
  await sleep(1500);
  if (await ev<boolean>(`window.__game.systems.has('cutscenes') && window.__game.systems.get('cutscenes').playing`)) {
    await shot('arrival-scene');
    await throughScene();
    timeline.push(`${((await state()).t - t0).toFixed(1)}s arrival scene over`);
    await sleep(500);
    await shot('after-arrival');
  }
  // the first hint should be how to move
  await waitHint(null, 9000);
  // walk down towards the field
  await walk('down', 900);
  await sleep(600);
  await shot('walked');
  // the mailbox: go there and read
  await ev(`(()=>{const g=window.__game;const o=g.world.map('farm').objectsOf('furn.mailbox')[0];g.world.teleport(g.player.entity,'farm',o.tx*16+8,(o.ty+2)*16+14,'up');})()`);
  await sleep(300);
  await walk('up', 160);
  await waitHint(null, 6000);
  await shot('mailbox');
  await press('interact');
  await sleep(900);
  await shot('mail-screen');
  await ev(`(async()=>{const g=window.__game;const box=g.state.perPlayer('mail',()=>({inbox:[]})).of(g.player).value;const m=box.inbox.find(x=>x.id==='grandmother_letter'); if(m) await g.net.call('mail.read',{key:m.key});})()`);
  await sleep(500);
  for (let i = 0; i < 6; i++) { if (!(await ev('!!(window.__game.ui.top || window.__game.ui.blocking)'))) break; await key('Escape'); await sleep(300); }
  await advance();
  await sleep(1500);
  await shot('after-letter');
  // to the field: stand on open ground; hints for hotbar / tools should follow as we work
  const block = await ev<{ x: number; y: number }>(`(()=>{const g=window.__game,m=g.world.map('farm');
    const ok=(x,y)=>{const t=m.terrainDef(x,y);return t&&t.tillable&&!m.objectAt(x,y)&&m.isFree(x,y)};
    for(let r=0;r<20;r++)for(let y=54-r;y<=54+r;y++)for(let x=38-r;x<=38+r;x++){let good=true;for(let j=-1;j<=3&&good;j++)for(let i=0;i<5&&good;i++)if(!ok(x+i,y+j))good=false;if(good)return{x,y};}
    return {x:38,y:54};})()`);
  await ev(`(()=>{const g=window.__game;g.world.teleport(g.player.entity,'farm',${block.x}*16+8,(${block.y}+1)*16+14,'up');})()`);
  await sleep(400);
  for (let k = 0; k < 4; k++) await waitHint(null, 3500);
  // till a row with the hoe (slot 0), then plant, then water
  await ev(`window.__game.net.call('player.hotbar',{slot:0})`);
  for (let i = 0; i < 5; i++) {
    await ev(`(()=>{const g=window.__game;g.world.teleport(g.player.entity,'farm',(${block.x}+${i})*16+8,(${block.y}+1)*16+14,'up');})()`);
    await sleep(150); await press('use'); await sleep(420);
    if (i === 0) await waitHint(null, 4000);
  }
  await waitHint(null, 7000);
  const seedSlot = await ev<number>(`(()=>{const inv=window.__game.player.inventory;for(let i=0;i<12;i++){const s=inv.get(i);if(s&&/_seeds$/.test(s.id))return i;}return 5;})()`);
  await ev(`window.__game.net.call('player.hotbar',{slot:${seedSlot}})`);
  await sleep(300);
  await waitHint(null, 7000);
  for (let i = 0; i < 5; i++) {
    await ev(`(()=>{const g=window.__game;g.world.teleport(g.player.entity,'farm',(${block.x}+${i})*16+8,(${block.y}+1)*16+14,'up');})()`);
    await sleep(150); await press('use'); await sleep(420);
  }
  const planted = await state();
  timeline.push(`${(planted.t - t0).toFixed(1)}s radishes planted`);
  await shot('planted');
  const canSlot = await ev<number>(`(()=>{const inv=window.__game.player.inventory;for(let i=0;i<12;i++){const s=inv.get(i);if(s&&/^watering_can/.test(s.id))return i;}return 1;})()`);
  await ev(`window.__game.net.call('player.hotbar',{slot:${canSlot}})`);
  await waitHint(null, 7000);
  for (let i = 0; i < 5; i++) {
    await ev(`(()=>{const g=window.__game;g.world.teleport(g.player.entity,'farm',(${block.x}+${i})*16+8,(${block.y}+1)*16+14,'up');})()`);
    await sleep(150); await press('use'); await sleep(420);
  }
  await sleep(800);
  await shot('watered');
  // a few more natural moments
  for (let k = 0; k < 3; k++) await waitHint(null, 4000);
  // the marker towards Posy (track meet_posy)
  await ev(`window.__game.net.call('quests.track',{quest:'meet_posy'})`);
  await sleep(1500);
  await shot('marker-posy');
  await ev(`(async()=>{const g=window.__game;await g.world.travel('terrace_road',{spot:'from.farm'},{transition:'none'});})()`);
  await sleep(1800);
  await shot('marker-switchback');
  await waitHint(null, 5000);
  // menu: Map and Guide tabs
  await ev(`window.__game.systems.get('guide').openMap()`); await sleep(1200);
  await shot('map-tab');
  await ev(`window.__game.systems.get('guide').openGuide('controls')`); await sleep(1000);
  await shot('guide-controls');
  await ev(`window.__game.systems.get('guide').openGuide('farm')`); await sleep(900);
  await shot('guide-farm');
  console.log('---- HINT TIMELINE (since waking) ----\n' + timeline.join('\n'));
  console.log('seen:', JSON.stringify(await ev(`window.__game.systems.get('guide').seen()`)));
  console.log('errors:', JSON.stringify(await ev(`(window.__errors||[]).map(e=>(e.source||e.path)+': '+e.message).slice(-6)`)));
}
