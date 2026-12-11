import { describe, expect, it } from 'vitest';
import type { CutsceneStep } from '@/core/apis';
import { createTestGame } from '@/kernel/testing';
import type { ItemDef } from '@/core/schema/item';
import cutscenes from './index';
import { Run, type RunHost } from './runner';
import type { Outcome, StepHandler } from './types';

const item = (id: string): ItemDef => ({ id, name: id, description: '', category: 'misc', price: 1 });

function headless(steps: CutsceneStep[], extra: Record<string, StepHandler> = {}, vars = {}) {
  const commits: { ops: Outcome[]; final: boolean }[] = [];
  const log: string[] = [];
  const host: RunHost = {
    handlers: new Map(Object.entries(extra)),
    commit: async (ops, final) => { commits.push({ ops, final }); },
    test: (c) => !!c.flag && c.flag === 'yes',
    log: (...a) => log.push(a.map(String).join(' ')),
  };
  const run = new Run('t', steps, host, vars);
  return { run, commits, log };
}

async function drive(run: Run, seconds: number, dt = 1 / 60): Promise<void> {
  for (let t = 0; t < seconds; t += dt) { run.tick(dt); await Promise.resolve(); await Promise.resolve(); }
}

describe('cutscene runner', () => {
  it('runs steps in order and waits on the frame clock', async () => {
    const order: string[] = [];
    const mark: StepHandler = (s) => { order.push(String(s.name)); };
    const { run } = headless([{ do: 'mark', name: 'a' }, { do: 'wait', s: 0.5 }, { do: 'mark', name: 'b' }], { mark });
    const p = run.play();
    await drive(run, 0.2);
    expect(order).toEqual(['a']);
    await drive(run, 0.5);
    await p;
    expect(order).toEqual(['a', 'b']);
  });

  it('runs `together` branches in parallel', async () => {
    const order: string[] = [];
    const mark: StepHandler = (s) => { order.push(String(s.name)); };
    const { run } = headless([
      { do: 'together', steps: [[{ do: 'wait', s: 0.3 }, { do: 'mark', name: 'slow' }], [{ do: 'wait', s: 0.1 }, { do: 'mark', name: 'fast' }]] },
      { do: 'mark', name: 'after' },
    ], { mark });
    const p = run.play();
    await drive(run, 0.6);
    await p;
    expect(order).toEqual(['fast', 'slow', 'after']);
    expect(run.time).toBeLessThan(0.7);
  });

  it('branches on variables, conditions and labels (goto)', async () => {
    const order: string[] = [];
    const mark: StepHandler = (s) => { order.push(String(s.name)); };
    const { run } = headless([
      { do: 'set', var: 'n', value: 2 },
      { do: 'branch', var: 'n', eq: 2, then: 'two', else: 'other' },
      { do: 'label', name: 'other' }, { do: 'mark', name: 'other' }, { do: 'end' },
      { do: 'label', name: 'two' }, { do: 'mark', name: 'two' },
      { do: 'branch', flag: 'yes', then: [{ do: 'mark', name: 'flagged' }] },
      { do: 'branch', flag: 'no', then: [{ do: 'mark', name: 'never' }], else: [{ do: 'mark', name: 'else' }] },
      { do: 'set', var: 'loops', add: 1 },
      { do: 'branch', var: 'loops', lt: 3, then: 'two' },
      { do: 'mark', name: 'done' },
    ], { mark });
    await run.play();
    expect(order).toEqual(['two', 'flagged', 'else', 'two', 'flagged', 'else', 'two', 'flagged', 'else', 'done']);
  });

  it('queues outcomes and commits at `commit` steps and at the end', async () => {
    const { run, commits } = headless([
      { do: 'give', item: 'tea', qty: 2 }, { do: 'commit' }, { do: 'flag', flag: 'met' }, { do: 'friendship', npc: 'wren', points: 50 },
    ]);
    await run.play();
    expect(commits).toEqual([
      { ops: [{ type: 'give', item: 'tea', qty: 2, quality: undefined }], final: false },
      { ops: [{ type: 'flag', flag: 'met', value: true }, { type: 'friendship', npc: 'wren', points: 50 }], final: true },
    ]);
  });

  it('skipping finishes instantly, takes default choices and still commits every outcome on the path', async () => {
    const choose: StepHandler = async (s, r) => { r.vars.choice = await r.until(new Promise<number>(() => {}), () => Number(s.default ?? 0)); };
    const { run, commits } = headless([
      { do: 'wait', s: 30 },
      { do: 'choose', default: 1 },
      { do: 'branch', var: 'choice', eq: 1, then: [{ do: 'give', item: 'kind_gift' }], else: [{ do: 'give', item: 'rude_gift' }] },
      { do: 'wait', s: 30 },
      { do: 'flag', flag: 'scene_done' },
    ], { choose });
    const p = run.play();
    await drive(run, 0.1);
    run.skip();
    await p;
    const ops = commits.flatMap((c) => c.ops);
    expect(ops.map((o) => (o.type === 'give' ? o.item : o.type === 'flag' ? o.flag : o.type))).toEqual(['kind_gift', 'scene_done']);
    expect(commits.at(-1)!.final).toBe(true);
  });

  it('survives unknown steps and unknown labels', async () => {
    const { run, log, commits } = headless([{ do: 'nonsense' }, { do: 'give', item: 'x' }, { do: 'goto', label: 'nowhere' }, { do: 'give', item: 'y' }]);
    await run.play();
    expect(log.some((l) => l.includes('unknown step'))).toBe(true);
    expect(commits.at(-1)!.ops.map((o) => (o as { item: string }).item)).toEqual(['x']);
  });
});

describe('cutscenes system', () => {
  it('commits outcomes through cutscenes.commit for the playing player, even when skipped', async () => {
    const t = await createTestGame({ systems: [cutscenes], items: [item('tea_leaf')] });
    const api = t.game.systems.get('cutscenes');
    const done = api.play({ id: 'gift', steps: [{ do: 'wait', s: 20 }, { do: 'give', item: 'tea_leaf', qty: 3 }, { do: 'flag', flag: 'gift.seen' }] });
    t.run(0.2);
    expect(api.playing).toBe(true);
    expect(t.player.locked).toBe(true);
    api.skip();
    t.run(0.1);
    await t.flush();
    await done;
    expect(t.player.inventory.count('tea_leaf')).toBe(3);
    expect(t.game.flags.has('gift.seen')).toBe(true);
    expect(api.seen('gift')).toBe(true);
    expect(api.playing).toBe(false);
    expect(t.player.locked).toBe(false);
    expect(t.errors).toEqual([]);
  });

  it('applies outcomes to the player who committed (actAs) and records once-per-player', async () => {
    const t = await createTestGame({ systems: [cutscenes], items: [item('pebble')] });
    const p2 = t.addPlayer('p2');
    await t.actAs('p2', 'cutscenes.commit', { scene: 'meet', ops: [{ type: 'give', item: 'pebble', qty: 1 }], seen: true });
    expect(p2.inventory.count('pebble')).toBe(1);
    expect(t.player.inventory.count('pebble')).toBe(0);
    const api = t.game.systems.get('cutscenes');
    expect(api.seen('meet')).toBe(false); // local player has not seen it
  });

  it('triggers a `when` scene once per player on time ticks', async () => {
    const t = await createTestGame({ systems: [cutscenes] });
    const api = t.game.systems.get('cutscenes');
    let plays = 0;
    api.defineStep('count', () => { plays++; });
    api.register({ id: 'evening', steps: [{ do: 'count' }, { do: 'flag', flag: 'evening.seen' }], when: { time: [360, 2000], delay: 0 } } as never);
    t.advanceMinutes(10);
    t.run(1);
    await t.flush();
    t.run(1);
    await t.flush();
    expect(plays).toBe(1);
    expect(api.seen('evening')).toBe(true);
    t.advanceMinutes(10);
    t.run(2);
    await t.flush();
    expect(plays).toBe(1);
  });

  it('queues a second play until the first finishes', async () => {
    const t = await createTestGame({ systems: [cutscenes] });
    const api = t.game.systems.get('cutscenes');
    const order: string[] = [];
    api.defineStep('mark', (s) => { order.push(String(s.name)); });
    const a = api.play({ id: 'a', steps: [{ do: 'mark', name: 'a1' }, { do: 'wait', s: 0.5 }, { do: 'mark', name: 'a2' }] });
    const b = api.play({ id: 'b', steps: [{ do: 'mark', name: 'b1' }] });
    for (let i = 0; i < 6; i++) { t.run(0.2); await t.flush(); }
    await Promise.all([a, b]);
    expect(order).toEqual(['a1', 'a2', 'b1']);
  });
});

describe('holdClock (fix-coop: the opening must not eat the morning)', () => {
  it('a holdClock scene pauses the solo clock while it plays and resumes it after', async () => {
    const t = await createTestGame({ systems: [cutscenes] });
    const api = t.game.systems.get('cutscenes');
    t.game.clock.set({ minutes: 360 });
    const m0 = t.game.clock.minutes;
    const done = api.play({ id: 'held', holdClock: true, steps: [{ do: 'wait', s: 30 }] } as never);
    t.run(20);
    expect(api.playing).toBe(true);
    expect(t.game.clock.minutes).toBe(m0);
    api.skip();
    t.run(0.2);
    await t.flush();
    await done;
    t.run(20);
    expect(t.game.clock.minutes).toBeGreaterThan(m0);
  });
});
