import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACTIVITIES, IDLE_DOINGS, attachOffset, pickActivity } from './activity';
import { refineAmbience } from './audio';
import { bellCrossed, bellVolume, mealTime, puddleAlpha } from './ambient';

const catalogue = readFileSync('src/engine/audio/CATALOGUE.md', 'utf8');
const sfxExists = (id: string): boolean => catalogue.includes(`| \`${id}\` |`);
const art = readFileSync('src/art/living/props.art.ts', 'utf8');

/** Every `doing` used by the real villager schedules. */
function scheduleDoings(): Set<string> {
  const out = new Set<string>();
  for (const f of readdirSync('src/content/npcs')) {
    if (!f.endsWith('.ts') || f.startsWith('_')) continue;
    const src = readFileSync(`src/content/npcs/${f}`, 'utf8');
    for (const m of src.matchAll(/s\('[\d:]+', [^)]*?'([a-z_]+)'\)/g)) out.add(m[1]);
  }
  return out;
}

describe('activity selection', () => {
  it('picks context variants: smiths ring the anvil, carpenters knock timber, cooks stir', () => {
    expect(pickActivity('hammer', { npc: 'hale', map: 'int.smithy' })?.id).toBe('hammer_forge');
    expect(pickActivity('hammer', { npc: 'tobin', map: 'kettlewick', spot: 'chime.post' })?.id).toBe('hammer_forge');
    expect(pickActivity('hammer', { npc: 'ilka', map: 'int.carpentry', spot: 'bench' })?.id).toBe('hammer_wood');
    expect(pickActivity('cook', { npc: 'maribel', map: 'kettlewick', spot: 'square.noodle_stall' })?.id).toBe('stir');
    expect(pickActivity('cook', { npc: 'fen', map: 'terrace_road', spot: 'fen.camp' })?.id).toBe('cook');
    expect(pickActivity('fish', { npc: 'kesh', map: 'mirror_tarn', spot: 'ferry.dock' })?.float).toBe(true);
    expect(pickActivity('study', { npc: 'dorian', map: 'int.archive' })?.id).toBe('read');
    expect(pickActivity('nap', { npc: 'stellan', map: 'kettlewick' })?.id).toBe('sleep');
  });

  it('children play tag, grown-ups at play keep the rig\'s cheer; unknown doings fall back to idle (null)', () => {
    expect(pickActivity('play', { npc: 'pim', map: 'kettlewick', age: 'child' })?.tag).toBe(true);
    expect(pickActivity('play', { npc: 'berto', map: 'kettlewick', age: 'adult' })).toBeNull();
    expect(pickActivity('juggle_teapots', { npc: 'wren', map: 'kettlewick' })).toBeNull();
    expect(pickActivity(undefined, { npc: 'wren', map: 'kettlewick' })).toBeNull();
    expect(pickActivity('walk', { npc: 'wren', map: 'kettlewick' })).toBeNull();
    expect(pickActivity('absent', { npc: 'fen', map: 'offstage' })).toBeNull();
  });

  it('covers the common doings of the real schedules and never throws on any of them', () => {
    const doings = scheduleDoings();
    expect(doings.size).toBeGreaterThan(30);
    let covered = 0, considered = 0;
    for (const d of doings) {
      const a = pickActivity(d, { npc: 'wren', map: 'kettlewick', age: 'child' });
      if (IDLE_DOINGS.has(d)) continue;
      considered++;
      if (a) covered++;
    }
    for (const must of ['sweep', 'hammer', 'cook', 'read', 'tend', 'fish', 'drink_tea', 'eat', 'sleep', 'play_chess', 'light_lanterns', 'serve', 'write']) {
      expect(pickActivity(must, { npc: 'hale', map: 'kettlewick' }), must).not.toBeNull();
    }
    expect(covered / considered).toBeGreaterThan(0.95);
  });

  it('every prop sprite is drawn by src/art/living and every sound has at least one catalogued id', () => {
    for (const a of Object.values(ACTIVITIES)) {
      if (a.prop) expect(art.includes(`id: '${a.prop.sprite}'`), a.prop.sprite).toBe(true);
      if (a.sound) expect(a.sound.ids.some(sfxExists), `${a.id}: ${a.sound.ids.join(',')}`).toBe(true);
    }
    for (const id of ['lantern.ignite', 'bell.shrine', 'chimes.tobin', 'scare.chime', 'bell.hand', 'animal.purr', 'bird.heron', 'bird.owl', 'crow.caw', 'crow.flee', 'animal.frog']) expect(sfxExists(id), id).toBe(true);
  });

  it('attach points stay near the body', () => {
    for (const at of ['hand', 'front', 'lap', 'head', 'pole', 'ground'] as const) {
      for (const f of ['up', 'down', 'left', 'right']) {
        const [x, y] = attachOffset(at, f);
        expect(Math.abs(x)).toBeLessThanOrEqual(16);
        expect(y).toBeLessThanOrEqual(16);
        expect(y).toBeGreaterThanOrEqual(-40);
      }
    }
  });
});

describe('ambient + sound direction (pure)', () => {
  it('rings the shrine bell exactly when 06:00 / 12:00 / 18:00 pass, louder near the shrine', () => {
    expect(bellCrossed(359, 360)).toBe(360);
    expect(bellCrossed(719.5, 721)).toBe(720);
    expect(bellCrossed(1079, 1081)).toBe(1080);
    expect(bellCrossed(500, 501)).toBeNull();
    expect(bellCrossed(300, 900)).toBeNull();        // a clock jump (sleep, debug) is not a bell
    expect(bellVolume('kettlewick', 0, 84)).toBeGreaterThan(bellVolume('kettlewick', 80 * 16, 84));
    expect(bellVolume('farm', 0, 84)).toBeLessThan(bellVolume('kettlewick', 80 * 16, 84));
    expect(bellVolume('depths:3', 0, 84)).toBe(0);
  });

  it('puddles dry by noon after rain; meals thicken smoke', () => {
    expect(puddleAlpha(400, false, false)).toBe(0);
    expect(puddleAlpha(400, true, false)).toBeGreaterThan(0.5);
    expect(puddleAlpha(370, false, true)).toBeGreaterThan(puddleAlpha(600, false, true));
    expect(puddleAlpha(720, false, true)).toBe(0);
    expect(mealTime(420)).toBe(true);
    expect(mealTime(900)).toBe(false);
    expect(mealTime(1100)).toBe(true);
  });

  it('refines generic ambience beds into seasonal / roof / biome variants without raising gains', () => {
    const has = (id: string) => ['birds.autumn', 'rain.roof', 'cave.ember'].includes(id);
    expect(refineAmbience({ birds: 0.7, wind: 0.2 }, { season: 'autumn', indoor: false, cave: false }, has)).toEqual({ 'birds.autumn': 0.7, wind: 0.2 });
    expect(refineAmbience({ birds: 0.7 }, { season: 'summer', indoor: false, cave: false }, has)).toEqual({ birds: 0.7 });     // missing variant: untouched
    const inside = refineAmbience({ 'rain.light': 0.3, 'rain.heavy': 0.25 }, { season: 'spring', indoor: true, cave: false }, has);
    expect(inside['rain.roof']).toBeCloseTo(0.48);
    expect(inside['rain.heavy']).toBeUndefined();
    const cave = refineAmbience({ 'cave.drips': 0.8 }, { season: 'spring', indoor: false, cave: true, biome: 'ember' }, has);
    expect(cave['cave.ember']).toBe(0.8);
    expect(cave['cave.drips']).toBeCloseTo(0.28);
  });
});
