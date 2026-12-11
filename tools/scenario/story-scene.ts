/**
 * Stage one of the story scenes (src/content/cutscenes/story) in the real game, with the world state it needs, and
 * start it. Owner: scenes-c. The scenario resolves as soon as the scene is playing (`window.__scenarioDone`), so a
 * storyboard script can take frames while it runs, or `at=<s>` waits before resolving.
 *
 *   npm run shot -- --params "scenario=story-scene&scene=story.ring.first&at=20" --ready "window.__scenarioDone === true" --wait 0 --out .scratch/scenes-c/x.png
 *   npx tsx tools/shot.ts --url http://127.0.0.1:5391 --params "scenario=story-scene&scene=story.finale" \
 *       --ready "window.__scenarioDone === true" --wait 0 --script .scratch/scenes-c/board.ts   # TAG=finale N=12 DT=20
 *
 * scenes: story.arrival · story.posy_lantern · story.ring.first · story.ring.<rite> · story.invitation ·
 * story.dolms_gates · story.deep_door · story.firstflame · story.night_before · story.finale · story.letter.<mail>
 */
import type { Game } from '@/core/game';
import { defineScenario, type ScenarioHelpers } from './_lib';

const EIGHT = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'];

interface Setup { map: string; spot: string; time: string; season?: string; lit?: string[]; flags?: string[]; prep?: (game: Game, h: ScenarioHelpers) => Promise<void> | void }

const SETUPS: Record<string, Setup> = {
  'story.arrival': { map: 'farm', spot: 'start', time: '0610' },
  'story.posy_lantern': { map: 'farm', spot: 'lantern_loam', time: '1030', flags: ['lantern.loam.found'] },
  'story.ring.first': { map: 'kettlewick', spot: 'square.center.2', time: '1840', season: 'autumn', lit: ['loam'], flags: ['story.first_light.loam'] },
  'story.invitation': { map: 'farm', spot: 'start', time: '1730', season: 'winter', lit: EIGHT },
  'story.dolms_gates': { map: 'depths:30', spot: 'gates', time: '1200', lit: ['stone'] },
  'story.deep_door': { map: 'depths:50', spot: 'door', time: '1200', lit: ['stone'], flags: ['depths.boss.old_kilnback'] },
  'story.firstflame': { map: 'depths:60', spot: 'chest', time: '1200', lit: ['loam', 'leaf', 'stream', 'grove', 'stone'], flags: ['depths.dream_calmed'] },
  'story.night_before': { map: 'int.farmhouse', spot: 'entry', time: '2030', season: 'winter', lit: EIGHT },
  'story.finale': {
    map: 'cloudgate', spot: 'finale.20', time: '1630', season: 'winter', lit: EIGHT,
    prep: (game) => { game.debug.run('rite moon fill'); },
  },
};

export default defineScenario({
  id: 'story-scene',
  description: 'Play a story scene (scene=<id>) with the state it needs; resolves once it plays (or after at=<s>).',
  params: { hud: '0', freeze: '1', story: '0' },
  async run(game, h) {
    const id = game.debug.params.scene ?? 'story.ring.first';
    const key = id.startsWith('story.ring.') && id !== 'story.ring.first' ? 'story.ring.first' : id.startsWith('story.letter.') ? 'story.posy_lantern' : id;
    const s = SETUPS[key] ?? SETUPS['story.ring.first'];
    if (s.season) h.cmd(`season ${s.season}`);
    for (const r of s.lit ?? []) { h.cmd(`rite ${r} fill`); h.cmd(`rite ${r} light`); }
    if (id.startsWith('story.ring.') && id !== 'story.ring.first') { const r = id.slice('story.ring.'.length); h.cmd(`rite ${r} fill`); h.cmd(`rite ${r} light`); }
    for (const f of s.flags ?? []) h.cmd(`flag ${f}`);
    await h.travel(s.map, s.spot);
    h.cmd(`time ${game.debug.params.t ?? s.time}`);
    await s.prep?.(game, h);
    if (s.map.startsWith('depths')) { await h.wait(1.2); h.cmd('killall'); }
    await h.wait(Number(game.debug.params.lead ?? 1.5));
    h.cmd(`cutscene ${id}`);
    await h.wait(Number(game.debug.params.at ?? 0.3));
  },
});
