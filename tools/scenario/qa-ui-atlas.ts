/**
 * QA-UI screen atlas (owner: qa-ui). Sets up a lived-in session (full bag, gear, money, quests, letters, villagers met,
 * xp, buffs) and opens one screen or HUD state, chosen with `&view=<id>`. Used by tests/qa/ui/atlas.ts; also handy by
 * hand:  npm run shot -- --params "scenario=qa-ui-atlas&seed=1&view=bag" --ready "window.__scenarioDone === true" --out x.png
 * Views: see VIEWS below (`&view=list` logs them). `&lite=1` skips the lived-in setup (empty states).
 * Also exposes `window.__qaui.show(view)` so a driver can switch views without a reload.
 */
import type { Game } from '@/core/game';
import { defineScenario, type ScenarioHelpers } from './_lib';

type View = (game: Game, h: ScenarioHelpers) => void | Promise<void>;

const BAG = 'turnip:24,stone:99,copper_ore:31,wood:60,radish:12,hat_reed_cap:1,boots_straw_sandals:1,charm_lodestone:1,charm_wick_bead:1,green_tea:5,black_tea:9,iron_bar:4,cave_pearl:2,loam_agate:3,mistglass:6,iron_ore:17,silver_ore:5,cabbage:8,snow_pea:20,buckwheat:40,scallion:11,broad_bean:7,mustard_greens:9,chest:2,fiber:30,clay:14,coal:12,tea_leaf:20';

const sys = <T = any>(game: Game, id: string): T | null => (game.systems.has(id as never) ? (game.systems.get(id as never) as T) : null);
const tryDo = async (h: ScenarioHelpers, what: string, fn: () => unknown): Promise<void> => {
  try { await fn(); } catch (e) { h.log(`qa-ui: ${what} failed: ${(e as Error).message}`); (window as any).__qauiErrors = [...((window as any).__qauiErrors ?? []), `${what}: ${(e as Error).message}`]; }
};

async function livedIn(game: Game, h: ScenarioHelpers, xp: boolean): Promise<void> {
  const me = game.player.id;
  for (const e of BAG.split(',')) { const [id, n] = e.split(':'); await tryDo(h, `give ${id}`, () => h.cmd(`give ${id} ${n}`)); }
  await tryDo(h, 'money', () => h.cmd('money 12480'));
  // xp only where it is the subject: every level-up queues a 3.8 s banner that would sit over the other shots
  if (xp) for (const [s, n] of [['farming', 1400], ['foraging', 600], ['fishing', 250], ['delving', 90], ['combat', 0], ['teacraft', 2200]] as const) {
    await tryDo(h, `xp ${s}`, () => h.cmd(`xp ${s} ${n}`));
  }
  const npc = sys(game, 'npc');
  if (npc) for (const [id, n] of [['wren', 5], ['tobin', 3], ['maribel', 7], ['pim', 2], ['stellan', 1], ['juno', 4]] as const) await tryDo(h, `hearts ${id}`, () => h.cmd(`npc hearts ${id} ${n}`));
  const q = sys(game, 'quests');
  if (q) {
    await tryDo(h, 'quests', () => {
      for (const id of ['grandmother_letter', 'meet_posy']) q.complete?.(id);
      q.start('first_radishes');
      q.start('nessa_shortcut');
      q.sendMail('posy_welcome', { now: true });
    });
    for (let i = 0; i < 3; i++) game.events.emit('crop:planted' as never, { player: me, crop: 'radish', mapId: game.world.current.id, tx: 4, ty: 4 } as never);
  }
  const cr = sys(game, 'crafting');
  if (cr) await tryDo(h, 'learn', () => h.cmd('learn all'));
  await h.wait(0.2);
}

const menu = (tab: string): View => async (game) => { sys(game, 'menu')?.open(tab); };
const station = (id: string): View => async (game) => { sys(game, 'crafting')?.openStation(id); };

const VIEWS: Record<string, View> = {
  // ---------------------------------------------------------------- HUD states (no screen)
  'hud': async () => {},
  'hud-low': async (game, h) => {
    h.cmd('energy 18');
    game.player.damage?.(60, 'qa');
    game.player.addBuff?.({ stat: 'speed', amount: 1, minutes: 120 }, 'food:qa');
    game.player.addBuff?.({ stat: 'farming', amount: 2, minutes: 45 }, 'food:qa2');
  },
  'hud-toasts': async (game) => {
    const ui = game.ui;
    ui.toast('Saved your farm', { kind: 'info', icon: 'ui.icon.save' });
    ui.toast('Quest complete: First Radishes', { kind: 'good', icon: 'ui.icon.quest' });
    ui.toast('Not enough chimes', { kind: 'bad' });
    ui.toast('Your bag is full', { kind: 'bad', icon: 'ui.icon.bag' });
    ui.toast('Received a Copper Ore', { kind: 'item', icon: 'copper_ore' });
    ui.toast('Received a Copper Ore', { kind: 'item', icon: 'copper_ore' });
  },
  'hud-prompt': async (game) => {
    const p = game.player.entity ?? (game.player as any);
    const x = (p.x ?? 200) + 16, y = (p.y ?? 200) - 20;
    game.ui.prompt('Talk', x, y);
    (window as any).__qauiPrompt = setInterval(() => game.ui.prompt('Talk', x, y), 50);
  },
  'hud-title': async (game) => { sys(game, 'world-basics')?.showTitle?.('Ninth Step Farm', 'Spring 1, Year 1'); },
  // ---------------------------------------------------------------- menu tabs
  'bag': menu('bag'),
  'craft-tab': menu('craft'),
  'skills-tab': menu('skills'),
  'social-tab': menu('social'),
  'journal-tab': menu('quests'),
  'mail-tab': menu('mail'),
  'almanac-tab': menu('almanac'),
  'lanterns-tab': menu('lanterns'),
  'together-tab': menu('coop'),
  'map-tab': menu('map'),
  'guide-tab': menu('guide'),
  'settings-tab': menu('settings'),
  // ---------------------------------------------------------------- stations / storage
  'chest': async (game, h) => { h.cmd('chest turnip:12,stone:40,wood:22,copper_ore:9,green_tea:3,radish:7'); },
  'craft-workbench': station('workbench'),
  'craft-kitchen': station('kitchen'),
  'craft-tea': station('tea_table'),
  'craft-campfire': station('campfire'),
  'craft-hand': station('hand'),
  'machine-picker': async (game) => {
    const inv = game.player.inventory.slots;
    const options = inv.map((s, i) => ({ slot: i, stack: s })).filter((o) => o.stack && ['tea_leaf', 'green_tea', 'black_tea', 'radish', 'turnip'].includes(o.stack.id));
    void game.ui.open('crafting.picker', { map: game.world.current.id, uid: -1, title: 'Put what in the Withering Rack?', options });
  },
  // ---------------------------------------------------------------- dialogue / prompts
  'dialogue': async (game) => {
    void game.ui.say({ speaker: 'Wren', portrait: 'portrait.wren', emotion: 'happy',
      text: ['Morning! The first-flush leaves want picking before the mist burns off. Could you bring me three {i:item.tea_leaf} {b}tea leaves{/b} by noon?'],
      choices: ['Of course!', 'What is first-flush?', 'Maybe later.'] });
  },
  'dialogue-long': async (game) => {
    void game.ui.say({ speaker: 'Maribel', portrait: 'portrait.maribel',
      text: ['When the terrace-builders left, they took their songs with them, or so my grandmother said. She would sit on that wall every evening with a cup of roasted twig tea and count the lanterns down the valley, one by one, until the mist rolled up and swallowed the count. I never knew whether she was counting lanterns or people.'] });
  },
  'ask': async (game) => { void game.ui.ask('Sleep now and end the day?', ['Sleep', 'Not yet']); },
  // ---------------------------------------------------------------- sign / reading
  'sign': async (game, h) => {
    h.cmd('place furn.reading_desk');
    await h.wait(0.3);
    const map = game.world.current;
    const o = map.objectsOf('furn.reading_desk')[0];
    if (o) void game.ui.open('wb.sign', { map: map.id, uid: o.uid });
  },
  // ---------------------------------------------------------------- quests
  'journal': async (game) => { sys(game, 'quests')?.openJournal?.('first_radishes'); },
  'mail': async (game) => { sys(game, 'quests')?.openMail?.(); },
  'board': async (game) => { sys(game, 'quests')?.openBoard?.(); },
  // ---------------------------------------------------------------- skills
  'perk': async (game, h) => { h.cmd('xp farming 4000'); await h.wait(4); sys(game, 'skills')?.open?.(); },
  // ---------------------------------------------------------------- rites / almanac
  'lanterns': async (game) => { sys(game, 'rites')?.openLanterns?.(); },
  'offering': async (game) => { sys(game, 'rites')?.openOffering?.('loam'); },
  'almanac': async (game) => { sys(game, 'almanac')?.open?.('goods'); },
  'donate': async (game) => { sys(game, 'almanac')?.openDonate?.(); },
  // ---------------------------------------------------------------- building
  'catalogue': async (game) => { sys(game, 'building')?.openCatalogue?.(); },
  // ---------------------------------------------------------------- rod
  'rod': async (game, h) => { h.cmd('give fishing_rod_copper 1'); h.cmd('give root_bait 10'); await h.wait(0.2); void game.ui.open('fishing.rod'); },
  // ---------------------------------------------------------------- title-in-game
  'settings-full': async (game) => { sys(game, 'title')?.open?.('settings'); },
  'emotes': async (game) => { void game.ui.open('title.emotes'); },
};

async function show(game: Game, h: ScenarioHelpers, view: string): Promise<void> {
  clearInterval((window as any).__qauiPrompt);
  game.ui.prompt(null);
  while (game.ui.top) game.ui.close();
  const v = VIEWS[view];
  if (!v) { h.log(`qa-ui: unknown view ${view}; views: ${Object.keys(VIEWS).join(' ')}`); return; }
  await tryDo(h, view, () => v(game, h));
}

export default defineScenario({
  id: 'qa-ui-atlas',
  description: 'QA-UI: lived-in session + one screen/HUD state (&view=, &lite=1 for empty states).',
  params: { map: 'farm', time: '1020', freeze: '1', season: 'spring', day: '12' },
  async run(game, h) {
    const view = game.debug.params.view ?? 'hud';
    if (view === 'list') { h.log(Object.keys(VIEWS).join(' ')); return; }
    await h.wait(0.4);
    if (game.debug.params.lite !== '1') await livedIn(game, h, view === 'skills-tab' || game.debug.params.xp === '1');
    (window as any).__qaui = { show: (v: string) => show(game, h, v), views: Object.keys(VIEWS) };
    await h.wait(Number(game.debug.params.settle ?? 4)); // let the arrival toasts pass
    await show(game, h, view);
    await h.wait(0.8);
  },
});
