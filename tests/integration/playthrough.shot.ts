/**
 * The first-week playthrough in the real browser game, with a storyboard of screenshots (owner: glue).
 * Not a Vitest file (no `.test.ts`): run it with the shot tool against a private no-HMR server.
 *
 *   npx tsx tests/integration/serve.ts 5391 &       # private no-HMR server (restart it after source edits)
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script tests/integration/playthrough.shot.ts
 *   TAG=m npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script tests/integration/playthrough.shot.ts --mobile
 *   PART=week ...                                     # days 2-7 only (starts its own fresh game)
 *
 * Real input (keys / taps) is used for what a player presses - menus, the creator, the letter, dialogue, interact and
 * tool swings; walking between places is a teleport to the spot in front of the target (pathing is the npc/player
 * agents' job and is covered by their tests). Shots land in .scratch/glue/<tag>-<day>-<nn>-<what>.png.
 */
import type { Page } from 'playwright-core';

interface Ctx { page: Page; url(p?: string): string; shot(n?: string, p?: Page): Promise<string>; sleep(ms: number): Promise<void> }

const CLEAN = `(()=>{document.querySelectorAll('vite-error-overlay').forEach(e=>e.remove());})()`;

export default async function run(ctx: Ctx): Promise<void> {
  const { page: p, sleep } = ctx;
  const tag = process.env.TAG ?? 'd';
  const part = process.env.PART ?? 'all';
  const mobile = tag.startsWith('m');
  const notes: string[] = [];
  let n = 0;
  const shot = async (day: string, what: string) => {
    await p.evaluate(CLEAN);
    n++;
    await ctx.shot(`.scratch/glue/${tag}-${day}-${String(n).padStart(2, '0')}-${what}.png`);
  };
  const ev = <T = unknown>(js: string) => p.evaluate(js) as Promise<T>;
  const note = (s: string) => { notes.push(s); console.log('NOTE', s); };
  p.on('pageerror', (e) => note(`pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') note(`console.error: ${m.text().slice(0, 200)}`); });

  // --- in-page helpers (installed once per page load)
  const install = () => ev(`(()=>{
    const g = window.__game, T = 16;
    window.__pt = {
      g,
      stand(map, tx, ty, dir) { g.world.teleport(g.player.entity, map, tx*T+8, ty*T+14, dir||'up'); },
      async go(map, spot, dx, dy, dir) { await g.world.travel(map, { spot }, { transition: 'none' }); if (dx||dy) { const s=g.world.map(map).spot(spot); this.stand(map, s.tx+(dx||0), s.ty+(dy||0), dir); } },
      hold(id, qty) { const inv=g.player.inventory; for (let i=0;i<12;i++){const s=inv.get(i); if(s&&s.id===id){g.net.call('player.hotbar',{slot:i}); return i;}} inv.set(11,{id,qty:qty||1}); g.net.call('player.hotbar',{slot:11}); return 11; },
      async give(id, qty) { await g.debug.run('give '+id+' '+(qty||1)); },
      obj(map, type) { return g.world.map(map).objectsOf(type)[0]; },
      npcAt(id) { const e = g.systems.get('npc').entity(id); return e ? { map: e.mapId, tx: Math.floor(e.x/T), ty: Math.floor((e.y-1)/T) } : null; },
      where(id) { return g.systems.get('npc').whereIs(id); },
      quest(id) { return g.systems.get('quests').state(id); },
      top() { return g.ui.top; },
      setTime(hhmm) { g.debug.run('time '+hhmm); },
      /** A free tile near (tx, ty) with a free tile below it to stand on (for placing things). */
      freeNear(map, tx, ty) { const m=g.world.map(map); for(let r=0;r<8;r++)for(let y=ty-r;y<=ty+r;y++)for(let x=tx-r;x<=tx+r;x++){ if(m.isFree(x,y)&&!m.objectAt(x,y)&&m.isFree(x,y+1)&&!m.objectAt(x,y+1)&&!(m.zonesAt(x,y)||[]).length&&!m.warps.some(w=>x>=w.area.x&&x<w.area.x+w.area.w&&y>=w.area.y&&y<w.area.y+w.area.h)&&!m.spots.some(s=>s.tx===x&&s.ty===y)) return {tx:x,ty:y}; } return {tx,ty}; },
      async place(item, map, tx, ty) { const t=this.freeNear(map,tx,ty); this.hold(item); this.stand(map,t.tx,t.ty+1,'up'); await new Promise(r=>setTimeout(r,150)); await g.net.call('player.use',{tx:t.tx,ty:t.ty,facing:'up'}).catch(e=>console.log('place failed',item,e.message)); return t; },
      errs() { return (window.__errors||[]).map(e=>e.path+': '+e.message).slice(-8); },
    };
  })()`);
  const key = async (k: string, hold = 60) => { await p.keyboard.down(k); await sleep(hold); await p.keyboard.up(k); await sleep(120); };
  const interact = () => key('KeyE');
  const swing = async () => { await key('KeyC', 90); await sleep(380); };
  /** Press Enter until no dialogue/screen blocks (max n). */
  const advance = async (max = 12) => { for (let i = 0; i < max; i++) { if (!(await ev<boolean>('window.__game.ui.blocking'))) return; await key('Enter'); await sleep(250); } };
  /** Close screens/dialogue with Escape, but never press it on the open world (Escape there opens the menu book). */
  const closeAll = async () => { for (let i = 0; i < 6; i++) { if (!(await ev<boolean>('!!(window.__game.ui.top || window.__game.ui.blocking)'))) return; await key('Escape'); await sleep(300); } };
  const waitTop = async (id: string, ms = 4000) => { for (let t = 0; t < ms; t += 200) { if ((await ev<string>('window.__game.ui.top')) === id) return true; await sleep(200); } return false; };

  if (part === 'all') {
    // ================================================================= DAY 1: title -> creator -> letter -> farm
    await p.goto(ctx.url('titletime=golden&titlefreeze=1'));
    await p.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
    if (!mobile) await p.mouse.move(1900, 560); // park the mouse off the HUD and far from the player (a near pointer steers the aim)
    await ev(`(async()=>{const g=window.__game;for(const m of await g.save.list()) await g.save.delete(m.slot); if(window.__title) await window.__title.ctx.refreshSaves();})()`);
    await sleep(3500);
    await shot('day1', 'title');
    await key('Enter'); await sleep(1500);
    if ((await ev('window.__game.ui.top')) !== 'title.create') note(`New Game did not open the creator (top=${await ev('window.__game.ui.top')})`);
    await shot('day1', 'creator');
    await ev(`(()=>{const c=window.__title.ctx;const pr=c.loadProfile();pr.name='Ada';pr.farm='Ninth Step';pr.pronoun='they';c.saveProfile(pr);c.go('title.letter',pr);})()`);
    await sleep(3000);
    await shot('day1', 'letter');
    for (let i = 0; i < 10; i++) { await key('Enter'); await sleep(350); }
    for (let t = 0; t < 30; t++) { if ((await ev('window.__kernel.session.state')) === 'playing') break; await sleep(500); }
    await sleep(2500);
    await install();
    const where0 = await ev<string>('window.__game.player.entity.mapId + " " + Math.floor(window.__game.player.entity.x/16) + "," + Math.floor(window.__game.player.entity.y/16)');
    if (!where0.startsWith('farm')) note(`woke on ${where0}, expected farm/start`);
    await shot('day1', 'wake-farm');

    // --- mailbox
    await ev(`(()=>{const o=__pt.obj('farm','furn.mailbox'); __pt.stand('farm', o.tx, o.ty+1, 'up');})()`);
    await sleep(300);
    await shot('day1', 'mailbox-prompt');
    await interact(); await sleep(900);
    await shot('day1', 'mail-screen');
    await ev(`(async()=>{const g=__pt.g;const box=g.state.perPlayer('mail',()=>({inbox:[]})).of(g.player).value;const m=box.inbox.find(x=>x.id==='grandmother_letter'); if(m) await g.net.call('mail.read',{key:m.key});})()`);
    await sleep(600);
    await shot('day1', 'letter-read');
    await closeAll(); await sleep(400); await advance();
    if ((await ev('__pt.quest("meet_posy")')) !== 'active') note('meet_posy not active after the letter');

    // --- clear, till, plant, water (real swings with the hotbar tools)
    const block = await ev<{ x: number; y: number }>(`(()=>{const g=__pt.g,m=g.world.map('farm');
      const ok=(x,y)=>{const t=m.terrainDef(x,y);return t&&t.tillable&&!m.objectAt(x,y)&&m.isFree(x,y)};
      for(let r=0;r<20;r++)for(let y=54-r;y<=54+r;y++)for(let x=38-r;x<=38+r;x++){let good=true;for(let j=-1;j<=3&&good;j++)for(let i=0;i<5&&good;i++)if(!ok(x+i,y+j))good=false;if(good)return{x,y};}
      return {x:38,y:54};})()`);
    const nodes = await ev<{ tx: number; ty: number; type: string }[]>(`__pt.g.world.map('farm').objectsIn({x:28,y:49,w:20,h:12}).filter(o=>/node\\.(weeds|twig|rock_small|brush)/.test(o.type)).slice(0,4).map(o=>({tx:o.tx,ty:o.ty,type:o.type}))`);
    const tool: Record<string, string> = { 'node.weeds': 'sickle_worn', 'node.twig': 'axe_worn', 'node.rock_small': 'pickaxe_worn', 'node.brush': 'sickle_worn' };
    let first = true;
    for (const o of nodes) {
      await ev(`__pt.hold('${tool[o.type]}'); __pt.stand('farm', ${o.tx}, ${o.ty + 1}, 'up');`);
      await sleep(200);
      for (let i = 0; i < 3; i++) { await swing(); if (first && i === 0) { await shot('day1', 'swing'); first = false; } }
    }
    await shot('day1', 'cleared');
    await ev(`__pt.hold('hoe_worn')`);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { await ev(`__pt.stand('farm', ${block.x + i}, ${block.y + j + 1}, 'up')`); await swing(); }
    await shot('day1', 'tilled');
    await ev(`__pt.hold('radish_seeds')`);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { await ev(`__pt.stand('farm', ${block.x + i}, ${block.y + j + 1}, 'up')`); await swing(); }
    await ev(`__pt.hold('watering_can_worn')`);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { await ev(`__pt.stand('farm', ${block.x + i}, ${block.y + j + 1}, 'up')`); await swing(); }
    await ev(`__pt.stand('farm', ${block.x + 2}, ${block.y + 4}, 'up')`); await sleep(400);
    await shot('day1', 'planted-watered-partly');
    for (let j = 0; j < 3; j++) { await ev(`__pt.stand('farm', ${block.x + 4}, ${block.y + j + 1}, 'up')`); await swing(); }
    const radish = await ev(`__pt.g.systems.get('quests').progress('first_radishes').map(p=>p.value+'/'+p.total).join(' ')`);
    note(`first_radishes progress after planting: ${radish}`);

    // --- Posy's cottage on the Switchback
    await ev(`__pt.setTime('0930')`);
    await ev(`__pt.go('terrace_road','door.wick_cottage')`); await sleep(1500);
    await shot('day1', 'switchback');
    await ev(`__pt.go('int.wick_cottage','entry')`); await sleep(1200);
    await ev(`__pt.g.systems.get('npc').hold('posy','playthrough')`); await sleep(300);
    const posy = await ev<{ map: string; tx: number; ty: number } | null>('__pt.npcAt("posy")');
    if (!posy) note(`Posy not in her cottage at 09:30 (whereIs ${JSON.stringify(await ev('__pt.where("posy")'))})`);
    else {
      await ev(`__pt.hold('hoe_worn'); __pt.stand('${posy.map}', ${posy.tx}, ${posy.ty + 1}, 'up')`);
      await ev(`(()=>{const g=__pt.g;g.net.call('player.hotbar',{slot:10});g.player.inventory.set(10,null);})()`);
      await sleep(300); await shot('day1', 'posy-prompt');
      await interact(); await sleep(1500);
      await shot('day1', 'posy-talk');
      await advance(20);
    }
    await ev(`__pt.g.systems.get('npc').release('posy','playthrough')`);
    note(`meet_posy: ${await ev('__pt.quest("meet_posy")')}`);

    // --- Kettlewick, the Pantry, Odessa
    await ev(`__pt.setTime('1030')`);
    await ev(`__pt.go('kettlewick','from.terrace_road')`); await sleep(2200);
    await shot('day1', 'kettlewick-arrival');
    await ev(`__pt.go('kettlewick','door.pantry', 0, 0, 'up')`); await sleep(700);
    await shot('day1', 'pantry-door');
    await ev(`__pt.go('int.pantry','entry')`); await sleep(1500);
    await shot('day1', 'pantry-inside');
    const od = await ev<{ map: string; tx: number; ty: number } | null>('__pt.npcAt("odessa")');
    if (!od) note(`Odessa not in the Pantry at 10:30 (${JSON.stringify(await ev('__pt.where("odessa")'))})`);
    else {
      // walk up to the counter in front of her and talk: the keeper offers "Shop" first
      const front = await ev<{ tx: number; ty: number }>(`(()=>{const m=__pt.g.world.map('int.pantry');const z=m.zone('shop.pantry');return z?{tx:z.area.x+Math.min(z.area.w-1, ${od.tx}-z.area.x),ty:z.area.y}:{tx:${od.tx},ty:${od.ty}+2};})()`);
      await ev(`__pt.stand('int.pantry', ${front.tx}, ${front.ty}, 'up')`); await sleep(500);
      await shot('day1', 'counter-prompt');
      await interact(); await sleep(1200);
      await shot('day1', 'odessa-offer-or-shop');
      if ((await ev('__pt.top()')) !== 'shop') { await key('Enter'); await sleep(1200); }
      if (await waitTop('shop', 3000)) {
        await shot('day1', 'shop-screen');
        const money0 = await ev<number>('__pt.g.wallet.money');
        await ev(`(async()=>{const g=__pt.g;const o=g.systems.get('shops').offers('pantry').find(x=>/_seeds$/.test(x.item));await g.net.call('shops.buy',{shop:'pantry',item:o.item,qty:5});})()`);
        await sleep(900);
        await shot('day1', 'shop-bought');
        const money1 = await ev<number>('__pt.g.wallet.money');
        if (!(money1 < money0)) note('buying did not lower the wallet');
        await closeAll(); await sleep(500);
      } else note(`the shop screen did not open (top=${await ev('__pt.top()')})`);
      await advance();
      // talk to her now: "Talk"
      await ev(`__pt.g.net.call('npc.talk',{npc:'odessa'}).catch(()=>{})`); await sleep(1200);
      await shot('day1', 'odessa-talk'); await advance(20);
    }

    // --- five villagers
    let met = 0;
    for (const id of ['maribel', 'stellan', 'oriel', 'tobin', 'wren', 'juno', 'pim', 'lune', 'hale', 'linnet']) {
      if (met >= 4) break;
      const w = await ev<{ map: string; tx?: number; ty?: number } | null>(`__pt.where('${id}')`);
      if (!w || w.tx === undefined) continue;
      await ev(`(async()=>{const g=__pt.g;await g.world.travel('${w.map}',{tx:${w.tx},ty:${w.ty! + 1}},{transition:'none'});})()`); await sleep(800);
      const e = await ev<{ map: string; tx: number; ty: number } | null>(`__pt.npcAt('${id}')`);
      if (!e) continue;
      await ev(`__pt.g.systems.get('npc').hold('${id}','playthrough')`);
      await ev(`__pt.stand('${e.map}', ${e.tx}, ${e.ty + 1}, 'up')`); await sleep(300);
      await interact(); await sleep(1300);
      if ((await ev('__pt.top()')) === null && !(await ev<boolean>('__pt.g.ui.blocking'))) note(`interact with ${id} did nothing`);
      if (met === 0) await shot('day1', `talk-${id}`);
      // a keeper/substitute "Shop / Talk" choice: pick Talk
      await advance(20); met++;
      await ev(`__pt.g.systems.get('npc').release('${id}','playthrough')`);
    }
    await sleep(800);
    note(`village_intro: ${await ev('__pt.quest("village_intro")')}`);
    await shot('day1', 'after-villagers');

    // --- the Lantern of Loam nook
    await ev(`__pt.go('farm','lantern_loam')`); await sleep(1800);
    await shot('day1', 'lantern-nook');
    note(`loam_lantern: ${await ev('__pt.quest("loam_lantern")')} first_rite: ${await ev('__pt.quest("first_rite")')}`);
    await interact(); await sleep(1000);
    await shot('day1', 'offering-screen');
    await closeAll(); await sleep(400); await advance();

    // --- chest + lantern at home, ship a forage item
    await ev(`(async()=>{await __pt.give('chest',1); await __pt.give('lantern_paper_amber',1);})()`);
    const c1 = await ev<{ tx: number; ty: number }>(`(async()=>{const s=__pt.g.world.map('farm').spot('start'); return await __pt.place('chest','farm', s.tx+3, s.ty+3);})()`); await sleep(300);
    await ev(`(async()=>{await __pt.place('lantern_paper_amber','farm', ${c1.tx + 1}, ${c1.ty});})()`); await sleep(300);
    await ev(`__pt.stand('farm', ${c1.tx}, ${c1.ty + 2}, 'up')`); await sleep(500);
    await shot('day1', 'chest-lantern');
    const forage = await ev<{ tx: number; ty: number; item: string } | null>(`(()=>{const o=__pt.g.world.map('farm').objectsOf('forage')[0];return o?{tx:o.tx,ty:o.ty,item:String(o.state.item)}:null})()`);
    if (forage) {
      await ev(`(()=>{__pt.g.net.call('player.hotbar',{slot:10});__pt.g.player.inventory.set(10,null);__pt.stand('farm', ${forage.tx}, ${forage.ty + 1}, 'up');})()`);
      await sleep(300); await interact(); await sleep(900);
      const crate = await ev<{ tx: number; ty: number }>(`(()=>{const o=__pt.obj('farm','yard.shipping_crate');return {tx:o.tx,ty:o.ty}})()`);
      await ev(`__pt.stand('farm', ${crate.tx}, ${crate.ty + 1}, 'up')`); await sleep(300);
      await interact(); await sleep(1000);
      await shot('day1', 'crate-screen');
      await ev(`(async()=>{const g=__pt.g;const inv=g.player.inventory;for(let i=0;i<36;i++){const s=inv.get(i);if(s&&s.id==='${forage.item}'){await g.net.call('day.ship',{slot:i});break;}}})()`);
      await sleep(800);
      await shot('day1', 'crate-shipped');
      await closeAll(); await sleep(400);
    } else note('no forage on the farm on day 1');

    // --- bed, summary, morning
    await ev(`__pt.setTime('2130')`);
    await ev(`__pt.go('int.farmhouse','bed')`); await sleep(1200);
    await shot('day1', 'night-house');
    const bed = await ev<{ tx: number; ty: number }>(`(()=>{const o=__pt.obj('int.farmhouse','bed')||__pt.g.world.map('int.farmhouse').objectsOf('bed')[0];return {tx:o.tx,ty:o.ty}})()`);
    await ev(`__pt.stand('int.farmhouse', ${bed.tx}, ${bed.ty + 2}, 'up')`); await sleep(200);
    await interact(); await sleep(900);
    await shot('day1', 'bed-prompt');
    for (let i = 0; i < 4 && !(await ev<boolean>('!!__pt.g.player.asleep')); i++) { await key('Enter'); await sleep(500); }
    if (!(await ev<boolean>('!!__pt.g.player.asleep'))) note('could not get into bed with Enter');
    for (let t = 0; t < 40; t++) { if ((await ev('__pt.top()')) === 'day.summary') break; await sleep(250); }
    await sleep(2500);
    await shot('day1', 'summary-start');
    await sleep(6000);
    await shot('day1', 'summary-total');
    await key('Enter'); await sleep(400); await key('Enter'); await sleep(400); await key('Enter'); await sleep(2500);
    await shot('day2', 'morning-banner');
    await sleep(3500);
    await shot('day2', 'morning');
    note(`day after sleep: ${await ev('__pt.g.clock.dayIndex')} money ${await ev('__pt.g.wallet.money')} first_shipment ${await ev('__pt.quest("first_shipment")')}`);

    // --- quit to title -> Continue
    await ev('window.__kernel.session.quitToTitle({save:true})'); await sleep(3500);
    await shot('day2', 'title-continue-card');
    await key('Enter'); await sleep(5000);
    await install();
    await shot('day2', 'continued');
    note(`continued on day ${await ev('__pt.g.clock.dayIndex')} map ${await ev('__pt.g.player.entity.mapId')}`);
    note(`errors: ${JSON.stringify(await ev('__pt.errs()'))}`);
  }

  if (part === 'all' || part === 'week') {
    if (part === 'week') {
      await p.goto(ctx.url('map=farm&spot=start&time=0800&seed=3'));
      await p.waitForFunction('window.__ready === true', undefined, { timeout: 120000 });
      await sleep(1500);
      await install();
    }
    // ================================================================= DAYS 2-7 (clock-accelerated)
    // menu Craft tab (hand recipes)
    await ev(`(async()=>{await __pt.give('wood',60);await __pt.give('stone',30);await __pt.give('fiber',20);await __pt.give('bamboo',20);})()`);
    await ev(`__pt.g.systems.get('menu').open('settings')`); await sleep(1200);
    await shot('week', 'menu-settings');
    await closeAll();
    await ev(`__pt.g.systems.get('menu').open('craft')`); await sleep(1200);
    await shot('week', 'menu-craft-tab');
    await closeAll(); await sleep(500);
    const wb = await ev<{ tx: number; ty: number }>(`(async()=>{const g=__pt.g;await g.net.call('crafting.craft',{recipe:'workbench',station:'hand'});await g.world.travel('farm',{spot:'start'},{transition:'none'});const s=g.world.map('farm').spot('start');return await __pt.place('workbench','farm',s.tx-4,s.ty+3);})()`);
    await sleep(300);
    await ev(`(()=>{__pt.g.net.call('player.hotbar',{slot:10});__pt.g.player.inventory.set(10,null);__pt.stand('farm',${wb.tx},${wb.ty + 1},'up');})()`);
    await sleep(300); await interact(); await sleep(1200);
    await shot('week', 'workbench-screen');
    await closeAll(); await sleep(400);
    const rack = await ev<{ tx: number; ty: number }>(`(async()=>{const g=__pt.g;const b=g.world.map('farm').objectsOf('furn.workbench')[0];__pt.stand('farm',b.tx,b.ty+1,'up');await g.net.call('crafting.craft',{recipe:'drying_rack',station:'workbench',uid:b.uid});return await __pt.place('drying_rack','farm',b.tx-2,b.ty);})()`);
    await ev(`__pt.stand('farm',${rack.tx},${rack.ty + 1},'up')`);
    await ev(`(async()=>{await __pt.give('mist_sorrel',3);__pt.hold('mist_sorrel');})()`); await sleep(200); await interact(); await sleep(900); // (Use with an edible asks "Eat?" first - players controller, see report)
    await shot('week', 'machine-working');
    // gift + board
    await ev(`__pt.setTime('1100')`); await sleep(1500);
    await ev(`__pt.go('kettlewick','notice_board')`); await sleep(1200);
    await interact(); await sleep(1200);
    await shot('week', 'notice-board');
    await closeAll(); await sleep(400); await advance();
    // rain tomorrow, sleep
    await ev(`(async()=>{const g=__pt.g;g.clock.setWeather(g.clock.weather,'rain');await g.world.travel('int.farmhouse',{spot:'bed'},{transition:'none'});const b=g.world.map('int.farmhouse').objectsOf('bed')[0];await g.net.call('player.sleep',{bed:b.uid});})()`);
    await sleep(9000); await advance(6); await sleep(4000);
    await ev(`__pt.go('farm','start')`); await sleep(1500);
    await shot('week', 'rain-day');
    // forge
    await ev(`(async()=>{await __pt.give('copper_bar',5); await __pt.g.debug.run('money 2000'); __pt.setTime('1030');})()`); await sleep(1500);
    await ev(`__pt.go('int.smithy','entry')`); await sleep(1200);
    await ev(`__pt.g.systems.get('shops').openAt('forge',undefined,{tab:'Tools'})`); await sleep(1300);
    await shot('week', 'forge-tools');
    await closeAll(); await sleep(400); await advance();
    // sign / bookshelf / bench
    await ev(`(()=>{const m=__pt.g.world.map('int.archive');const o=m.objectsOf('sign').find(o=>typeof o.state.lore==='string');__pt.g.world.travel('int.archive',{tx:o.tx,ty:o.ty+1},{transition:'none'}).then(()=>__pt.stand('int.archive',o.tx,o.ty+1,'up'));})()`);
    await sleep(1200); await interact(); await sleep(1200);
    await shot('week', 'bookshelf');
    await advance(); await closeAll(); await sleep(300);
    await ev(`(()=>{const o=__pt.g.world.map('farm').objectsOf('seat')[0];__pt.g.world.travel('farm',{tx:o.tx,ty:o.ty+1},{transition:'none'}).then(()=>__pt.stand('farm',o.tx,o.ty+1,'up'));})()`);
    await sleep(1200); await interact(); await sleep(1200);
    await shot('week', 'bench-sit');
    // forest
    const tree = await ev<{ tx: number; ty: number } | null>(`(()=>{const m=__pt.g.world.map('cedarhush');const o=m.objectsOf('tree').find(o=>!o.state.fixed&&!o.state.stump&&m.isFree(o.tx,o.ty+1));return o?{tx:o.tx,ty:o.ty}:null})()`);
    if (tree) {
      await ev(`__pt.g.world.travel('cedarhush',{tx:${tree.tx},ty:${tree.ty + 1}},{transition:'none'})`); await sleep(1800);
      await ev(`(()=>{__pt.hold('axe_worn');__pt.stand('cedarhush',${tree.tx},${tree.ty + 1},'up');})()`);
      await shot('week', 'forest');
      for (let i = 0; i < 12; i++) await swing();
      await sleep(1200);
      await shot('week', 'felled');
    }
    // collapse past 02:00
    await ev(`(async()=>{await __pt.g.world.travel('farm',{spot:'start'},{transition:'none'}); __pt.setTime('2550'); __pt.g.clock.speed = 6;})()`);
    await sleep(9000);
    await shot('week', 'collapse');
    await sleep(8000); await advance(6); await sleep(5000);
    await ev('__pt.g.clock.speed = 1');
    await shot('week', 'after-collapse');
    note(`errors: ${JSON.stringify(await ev('__pt.errs()'))}`);
  }
  console.log('---- NOTES ----\n' + notes.join('\n'));
}
