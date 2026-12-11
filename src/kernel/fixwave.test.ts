/** Final fix wave (fix-engine): Y-03 sub-tick time in saves, M-06 hide autosave, M-11 idle frame throttle. */
import { describe, expect, it } from 'vitest';
import { createKernel, type Kernel } from './kernel';
import { installHideAutosave } from './lifecycle';
import { REAL_SECONDS_PER_TICK } from './clock';
import { IDLE_AFTER_S } from './loop';
import { MemoryBackend } from './save/backends';

const kernel = (): Kernel => {
  let t = 1_000_000;
  return createKernel({ backend: new MemoryBackend(), quietErrors: true, now: () => (t += 1000), print: () => {} });
};

describe('Y-03: the clock sub-tick survives save -> load', () => {
  it('a Continue lands on the same 10-minute ticks as the original run', async () => {
    const k = kernel();
    await k.session.startNew({ name: 'A', farm: 'F', seed: 2 });
    k.loop.run(REAL_SECONDS_PER_TICK * 2.6);
    const acc = k.clock.subTick;
    expect(acc).toBeGreaterThan(1);
    await k.save.save();
    const slot = k.save.currentSlot!;
    k.loop.run(REAL_SECONDS_PER_TICK * 0.5);
    const want = k.clock.minutes;
    await k.session.quitToTitle();
    await k.session.continue(slot);
    expect(k.clock.subTick).toBeCloseTo(acc, 9);
    k.loop.run(REAL_SECONDS_PER_TICK * 0.5);
    expect(k.clock.minutes).toBe(want);
  });
});

describe('M-06: autosave when the page hides', () => {
  it('saves a playing solo slot once (debounced), never on the title, a throwaway or during the night', async () => {
    const k = kernel();
    let now = 0;
    const hide = installHideAutosave(k, () => now);
    expect(hide('hidden')).toBe(false); // title
    await k.session.startNew({ name: 'A', farm: 'F', seed: 2 });
    const written: boolean[] = [];
    k.events.on('save:written', (e) => { written.push(e.auto); });
    expect(hide('hidden')).toBe(true);
    expect(hide('pagehide')).toBe(false); // same moment
    now += 5000;
    k.settings.set('autosave', false);
    expect(hide('hidden')).toBe(false);
    k.settings.set('autosave', true);
    expect(hide('hidden')).toBe(true);
    await k.save.save(); // flush the serialised writes
    expect(written.slice(0, 2)).toEqual([true, true]);
    await k.session.quitToTitle();
    await k.startThrowaway(3);
    now += 5000;
    expect(hide('hidden')).toBe(false);
  });
});

describe('M-11: idle frame throttle', () => {
  it('drops to idleFps after IDLE_AFTER_S without input, hands the skipped time on, and wakes on input', () => {
    const k = kernel();
    let idle = true;
    k.loop.idleWhen = () => idle;
    let frames = 0;
    let gameTime = 0;
    const cbs: ((t: number) => void)[] = [];
    k.loop.afterFrame = () => { frames++; };
    const stop = k.loop.start((cb) => { cbs.push(cb); return cbs.length; }, () => {});
    let t = 0;
    const tickFor = (s: number) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { t += 1000 / 60; const before = k.game.now; cbs.shift()!(t); gameTime += k.game.now - before; } };
    tickFor(IDLE_AFTER_S + 0.5);
    frames = 0; gameTime = 0;
    tickFor(2);
    expect(k.loop.idling).toBe(true);
    expect(frames).toBeGreaterThanOrEqual(28);
    expect(frames).toBeLessThanOrEqual(32);
    expect(gameTime).toBeGreaterThan(1.9); // nothing slows down
    k.input.pointerMove(10, 10);
    frames = 0;
    tickFor(1);
    expect(frames).toBeGreaterThanOrEqual(58);
    idle = false;
    tickFor(IDLE_AFTER_S + 1);
    frames = 0;
    tickFor(1);
    expect(frames).toBeGreaterThanOrEqual(58);
    stop();
  });
});
