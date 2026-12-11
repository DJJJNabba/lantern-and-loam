/** Staging rule `autoHideOthers` (fix-story): onlookers are hidden in scenes with two or more actors. */
import { describe, expect, it } from 'vitest';
import { actorsOf, autoHideOthers } from './staging';
import type { SceneDef } from './types';

const actor = (npc?: string) => (npc ? { do: 'actor', id: npc, npc } : { do: 'actor', id: 'me', player: true });
const def = (steps: unknown[], when: SceneDef['when'] = { map: 'kettlewick' }, extra: Partial<SceneDef> = {}): SceneDef =>
  ({ id: 'x', when, steps: steps as SceneDef['steps'], ...extra });

describe('staging', () => {
  it('counts actors through nested steps', () => {
    expect(actorsOf(def([actor(), { do: 'together', steps: [actor('wren'), [actor('wren')]] }, { do: 'branch', then: [actor('posy')] }]))).toEqual(['player', 'npc:wren', 'npc:posy']);
  });
  it('hides onlookers in a public scene with two actors, not with one', () => {
    expect(autoHideOthers(def([actor(), actor('wren')]))).toBe(true);
    expect(autoHideOthers(def([actor('wren')]))).toBe(false);
  });
  it('vignettes, farmhouse scenes and explicit opt-outs keep the village', () => {
    expect(autoHideOthers(def([actor(), actor('wren')], { map: 'kettlewick', once: false }))).toBe(false);
    expect(autoHideOthers(def([actor(), actor('wren')], { map: ['int.farmhouse', 'int.farmhouse_2'] }))).toBe(false);
    expect(autoHideOthers(def([actor(), actor('wren')], { map: 'kettlewick' }, { hideOthers: false }))).toBe(false);
    expect(autoHideOthers(def([actor('wren')], { map: 'kettlewick' }, { hideOthers: true }))).toBe(true);
  });
});
