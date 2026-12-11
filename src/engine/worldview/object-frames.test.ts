import { describe, expect, it } from 'vitest';
import type { ObjectDef } from '@/core/schema/world';
import type { Json } from '@/core/types';
import type { ObjectView } from '@/core/world';
import { animIndex, isLit, pickObjectFrame, stateAnim, treeFrame, type SpriteInfo } from './object-frames';
import { BEND_TIME, BrushField, bendCurve } from './brush';
import { slotTick } from './emitters';
import { emoteOf, entitySheet } from './entity-draw';

const sp = (frames: number, meta: Record<string, unknown> = {}, anims: string[] = []): SpriteInfo => ({ frames, meta, hasAnim: (n) => anims.includes(n) });
const def = (d: Partial<ObjectDef> = {}): ObjectDef => ({ id: 'x', ...d });
const pick = (d: ObjectDef, state: Record<string, Json>, s: SpriteInfo, o: { mask?: number; variant?: number; lit?: boolean; view?: ObjectView | null } = {}): { frame: number; anim: string | null } =>
  ({ ...pickObjectFrame(d, state, o.view ?? null, s, o.mask ?? 0, o.variant ?? 0, o.lit ?? false, { frame: 0, anim: null }) });

describe('behaviour view wins', () => {
  it('view.frame, then view.anim (with a _lit variant when lit)', () => {
    expect(pick(def(), {}, sp(4), { view: { frame: 3 } })).toEqual({ frame: 3, anim: null });
    expect(pick(def(), {}, sp(4, {}, ['idle', 'idle_lit']), { view: { anim: 'idle' }, lit: true })).toEqual({ frame: 0, anim: 'idle_lit' });
  });
});

describe('connecting pieces', () => {
  const fence = def({ connects: 'fence' });
  it('frame = mask', () => expect(pick(fence, {}, sp(16), { mask: 10 }).frame).toBe(10));
  it('gates: 16 + mask when open (state.open, else props.open), meta.gate.open overrides the base', () => {
    const gate = def({ connects: 'fence', behavior: 'gate', props: { open: false } });
    expect(pick(gate, {}, sp(32, { gate: { closed: 0, open: 16 } }), { mask: 2 }).frame).toBe(2);
    expect(pick(gate, { open: true }, sp(32, { gate: { closed: 0, open: 16 } }), { mask: 2 }).frame).toBe(18);
    expect(pick(def({ connects: 'f', props: { open: true } }), {}, sp(32, { gate: { open: 20 } }), { mask: 1 }).frame).toBe(21);
  });
  it('flumes: anim flow.<mask> while state.flowing; dry = mask', () => {
    const flume = def({ connects: 'flume', behavior: 'flume' });
    const s = sp(80, { flowBase: 16 }, ['flow.5']);
    expect(pick(flume, { flowing: true }, s, { mask: 5 })).toEqual({ frame: 5, anim: 'flow.5' });
    expect(pick(flume, {}, s, { mask: 5 })).toEqual({ frame: 5, anim: null });
  });
  it('flume gate: closed = closedBase + mask, open + flowing = flow anim', () => {
    const g = def({ connects: 'flume', props: { kind: 'gate', open: true } });
    const s = sp(96, { closedBase: 16, flowBase: 32 }, ['flow.10']);
    expect(pick(g, { open: false }, s, { mask: 10 }).frame).toBe(26);
    expect(pick(g, { open: true, flowing: true }, s, { mask: 10 }).anim).toBe('flow.10');
  });
  it('lantern strings: +16 when lit', () => {
    const s = sp(32, { connects: true, light: { radius: 40 } });
    expect(pick(def({ connects: 'lantern_string' }), {}, s, { mask: 10, lit: true }).frame).toBe(26);
    expect(pick(def({ connects: 'lantern_string' }), {}, s, { mask: 10, lit: false }).frame).toBe(10);
  });
});

describe('trees', () => {
  const tree = sp(8, { mature: 4, stages: 5, fruitFrames: [5, 6, 7] });
  it('growth stage -> frame (clamped to mature); default mature', () => {
    expect(pick(def({ behavior: 'tree' }), { stage: 2 }, tree).frame).toBe(2);
    expect(pick(def({ behavior: 'tree' }), { stage: 9 }, tree).frame).toBe(4);
    expect(pick(def({ behavior: 'tree' }), {}, tree).frame).toBe(4);
  });
  it('fruit 1..3 -> frames 5..7 when grown', () => {
    expect(treeFrame({ fruit: 1 }, tree)).toBe(5);
    expect(treeFrame({ fruit: 3, stage: 4 }, tree)).toBe(7);
    expect(treeFrame({ fruit: 9 }, tree)).toBe(7);
    expect(treeFrame({ fruit: 2, stage: 2 }, tree)).toBe(2); // young trees do not bear
  });
  it('only tree-like sheets read state.stage (machines also have a stage key)', () => {
    expect(treeFrame({ stage: 2 }, sp(6, { machine: {} }))).toBeNull();
  });
});

describe('machines and stateful props', () => {
  const m = sp(6, { machine: {} }, ['idle', 'working', 'done']);
  it('working while an input is in, done when ready, idle otherwise', () => {
    expect(pick(def(), { input: { id: 'a', qty: 1 }, startedAt: 0 }, m).anim).toBe('working');
    expect(pick(def(), { input: { id: 'a', qty: 1 }, ready: true }, m).anim).toBe('done');
    expect(pick(def(), {}, m).anim).toBe('idle');
    expect(stateAnim({ anim: 'done' }, m)).toBe('done');
  });
  it('open / closed, full / empty, filled', () => {
    expect(stateAnim({ open: true }, sp(3, {}, ['idle', 'open', 'opened']))).toBe('opened');
    expect(stateAnim({ open: false }, sp(2, {}, ['closed', 'open']))).toBe('closed');
    expect(stateAnim({ full: true }, sp(2, {}, ['empty', 'full']))).toBe('full');
    expect(stateAnim({ filled: false }, sp(2, {}, ['empty', 'filled']))).toBe('empty');
    expect(stateAnim({}, sp(2, {}, ['empty', 'full']))).toBeNull(); // no key -> art default frame
  });
  it('machines glow only while working/done, never just because it is dark', () => {
    expect(isLit(def({ light: { radius: 40, color: [1, 1, 1] } }), {}, null, m, 1)).toBe(false);
    expect(isLit(def(), { input: { id: 'a', qty: 1 } }, null, m, 0)).toBe(true);
  });
});

describe('lit look', () => {
  const lamp = def({ behavior: 'light', light: { radius: 64, color: [1, 1, 1] } });
  it('darkness turns lights on above 0.5; light.on always is always on; state.lit / view.light override', () => {
    expect(isLit(lamp, {}, null, sp(4, {}, ['unlit', 'lit']), 0.6)).toBe(true);
    expect(isLit(lamp, {}, null, sp(4), 0.2)).toBe(false);
    expect(isLit(def({ light: { radius: 1, color: [1, 1, 1], on: 'always' } }), {}, null, sp(2), 0)).toBe(true);
    expect(isLit(lamp, { lit: false }, null, sp(2), 1)).toBe(false);
    expect(isLit(lamp, {}, { light: null }, sp(2), 1)).toBe(false);
    expect(isLit(lamp, {}, { light: { radius: 1, color: [1, 1, 1] } }, sp(2), 0)).toBe(true);
  });
  it('rite lanterns are lit only by state', () => {
    const rite = def({ behavior: 'rite_lantern', props: { litFrame: 1 } });
    expect(isLit(rite, {}, null, sp(2), 1)).toBe(false);
    expect(isLit(rite, { lit: true }, null, sp(2), 0)).toBe(true);
  });
  it('objects without any light look never light up', () => expect(isLit(def(), {}, null, sp(2), 1)).toBe(false));
  it('lit frame order: anim lit -> idle_lit -> props.litFrame -> frame 1 for lamps', () => {
    expect(pick(lamp, {}, sp(4, {}, ['unlit', 'lit']), { lit: true }).anim).toBe('lit');
    expect(pick(def(), {}, sp(4, { light: {} }, ['idle', 'idle_lit']), { lit: true }).anim).toBe('idle_lit');
    expect(pick(def({ behavior: 'building', props: { litFrame: 1 } }), {}, sp(2), { lit: true }).frame).toBe(1);
    expect(pick(def(), {}, sp(2, { light: { radius: 9 } }), { lit: true }).frame).toBe(1);
    expect(pick(def(), {}, sp(2, { light: { radius: 9 } }), { lit: false }).frame).toBe(0);
  });
  it('unlit sprites with an idle anim play it; variants pick by position hash', () => {
    expect(pick(def(), {}, sp(2, {}, ['idle'])).anim).toBe('idle');
    expect(pick(def({ variants: 3 }), {}, sp(3), { variant: 7 }).frame).toBe(1);
  });
});

describe('helpers', () => {
  it('animIndex loops or holds', () => {
    expect(animIndex([1, 2, 3], 2, undefined, 1.6)).toBe(1 + ((3) % 3));
    expect(animIndex([1, 2, 3], 2, false, 9)).toBe(3);
    expect(animIndex([], 2, true, 1)).toBe(0);
  });
  it('brush bends start once, lean away and settle', () => {
    const b = new BrushField();
    expect(b.trigger(5, 1)).toBe(true);
    expect(b.trigger(5, 1)).toBe(false);
    b.tick(0.1);
    expect(b.lean(5)).toBeGreaterThan(0);
    expect(b.lean(6)).toBe(0);
    b.tick(BEND_TIME);
    expect(b.active).toBe(0);
    expect(bendCurve(0)).toBe(0);
    expect(bendCurve(BEND_TIME)).toBe(0);
  });
  it('emitters fire once per slot', () => {
    let n = 0;
    for (let t = 1 / 60; t < 2; t += 1 / 60) if (slotTick(t, 1 / 60, 0.5, 0.1)) n++;
    expect(n).toBe(4);
    expect(slotTick(1, 0, 0.5, 0)).toBe(false);
  });
  it('entity sheets: own sheet, then char.player.<id>, char.player, char.<npc>, stand-in', () => {
    const has = (s: string[]) => (id: string): boolean => s.includes(id);
    const e = (kind: string, sprite: string, data: Record<string, Json> = {}) => ({ kind, sprite, data, local: {} });
    expect(entitySheet(e('npc', 'char.ilka'), has(['char.ilka']))).toBe('char.ilka');
    expect(entitySheet(e('player', 'x', { owner: 'p2' }), has(['char.player.p2', 'char.player']))).toBe('char.player.p2');
    expect(entitySheet(e('player', 'x', { owner: 'p2' }), has(['char.player']))).toBe('char.player');
    expect(entitySheet(e('npc', '', { npc: 'bram' }), has(['char.bram']))).toBe('char.bram');
    expect(entitySheet(e('npc', 'char.none'), has(['ref.char.player']))).toBe('ref.char.player');
  });
  it('emote slot: string or { id, until }', () => {
    expect(emoteOf('heart', 5)).toBe('heart');
    expect(emoteOf({ id: 'music', until: 10 }, 5)).toBe('music');
    expect(emoteOf({ id: 'music', until: 4 }, 5)).toBeNull();
    expect(emoteOf(null, 0)).toBeNull();
  });
});
