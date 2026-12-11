/**
 * The guide's screens in one shot (owner: onboarding). `&view=map|guide|hint|marker` (default map), `&page=<topic>`,
 * `&hint=<id>` (with view=hint). A few places are marked visited and several hints seen so the book has content.
 *   npm run shot -- --params "scenario=guide-tabs&view=map" --ready "window.__scenarioDone === true" --out .scratch/onboarding/map.png
 *   npm run shot -- --mobile --params "scenario=guide-tabs&view=guide&page=farm&touch=1" --ready "window.__scenarioDone === true" --out .scratch/onboarding/m-guide.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'guide-tabs',
  description: 'Map tab, Guide tab, a hint tag or the where-next lantern, with a little progress.',
  params: { map: 'farm', spot: 'start', time: '1000', freeze: '1', weather: 'clear', season: 'spring' },
  async run(game, h) {
    if (!game.systems.has('guide')) { h.log('guide system missing'); return; }
    const gd = game.systems.get('guide');
    const view = game.debug.params.view ?? 'map';
    await h.wait(0.5);
    for (const id of ['hint.move', 'hint.hotbar', 'hint.use', 'hint.till', 'hint.plant', 'hint.water', 'hint.mailbox', 'hint.talk', 'hint.shop', 'hint.forage', 'hint.rain']) await game.net.call('guide.seen', { id }).catch(() => {});
    for (const m of ['terrace_road', 'kettlewick', 'cedarhush']) { await h.travel(m).catch(() => {}); await h.wait(0.3); }
    await h.travel('farm', 'start');
    await h.wait(5); // let arrival cards / banners pass
    if (view === 'map') gd.openMap();
    else if (view === 'guide') gd.openGuide(game.debug.params.page ?? 'controls');
    else if (view === 'hint') h.cmd(`hint ${game.debug.params.hint ?? 'hint.plant'}`);
    else if (view === 'marker' && game.systems.has('quests')) {
      const q = game.systems.get('quests');
      if (q.state('grandmother_letter') === 'active') q.complete('grandmother_letter');
      await game.net.call('quests.track', { quest: 'meet_posy' }).catch(() => {});
      await h.wait(5.5); // the completion fanfare owns the screen first
    }
    await h.wait(1.2);
  },
});
