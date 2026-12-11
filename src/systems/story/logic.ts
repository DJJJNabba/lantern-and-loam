/**
 * Pure story logic (no services): where the main line stands, and the flag ownership table this system keeps.
 * Canon: docs/design/story.md §2 (acts) and §8 (flags).
 */

export interface StoryPhase {
  act: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
  /** What the main line waits for next (for the journal / debug `story`). */
  next: string;
}

export const ACT_NAMES = ['', 'Arriving', 'The First Light', 'The Village Wakes', 'The Deep Stair', 'The Long Night', 'The Ninth Lantern on Cloudgate', 'Light Kept'] as const;

const LANTERNS = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'] as const;

/** Where the main line stands, from shared flags and quest states. */
export function phaseOf(has: (flag: string) => boolean, questDone: (id: string) => boolean): StoryPhase {
  const lit = LANTERNS.filter((id) => has(`rite.${id}`)).length;
  const P = (act: StoryPhase['act'], next: string): StoryPhase => ({ act, name: ACT_NAMES[act], next });
  if (has('story.postgame')) return P(7, has('story.epilogue') ? 'free play: the year turns on' : 'go down to the Ninefold Ring (light_kept)');
  if (has('rite.moon')) return P(6, 'the epilogue in the square');
  if (has('cloudgate.open')) return P(has('story.firstflame') ? 6 : 5, has('story.firstflame') ? 'the Moon Lantern on Cloudgate' : 'calm the Delving Dream on floor 60');
  if (has('rite.stone') || has('story.firstflame') || has('depths.dream_calmed')) return P(4, `${8 - lit} lanterns to go; floors 31-60 open`);
  if (lit >= 1) return P(3, lit >= 4 ? `${8 - lit} lanterns to go` : 'light four lanterns (halfway_up)');
  if (questDone('first_rite')) return P(2, 'relight the Lantern of Loam');
  return P(1, questDone('loam_lantern') ? 'make the first offering at the Lantern of Loam' : 'the starter chain');
}

/**
 * Flags this system sets (authority). Everything in story.md §8 is set by quest rewards, the rites system, the quests
 * system or depths — none there is assigned to "story"; these are the extra state of the staging and the post-game.
 */
export const STORY_FLAGS: Record<string, string> = {
  'story.first_light.<rite>': 'the first great lantern relit (rite:relit while none was flagged); picks the first Ring scene',
  'story.postgame': 'the finale committed (or the Moon burnt and a morning passed): post-game valley',
  'story.credits': 'the credits rolled for this farm',
  'story.arrived': 'scene story.arrival committed',
  'story.loam_shown': 'scene story.posy_lantern committed',
  'story.ring_first': 'scene story.ring.first committed',
  'story.ring_seen.<rite>': 'a later Ring reaction committed',
  'story.invited': 'scene story.invitation (eight lit, the grey thins)',
  'story.gates_opened': "scene story.dolms_gates (floor 30)",
  'story.deep_door': 'scene story.deep_door (floor 50)',
  'story.firstflame_scene': 'scene story.firstflame (floor 60)',
  'story.night_before': 'scene story.night_before',
};

/** Year of the Stair for a game day index (Year 1 = 1204; 4 seasons of 28 days). */
export const stairYear = (dayIndex: number): number => 1204 + Math.floor(Math.max(0, dayIndex) / 112);
