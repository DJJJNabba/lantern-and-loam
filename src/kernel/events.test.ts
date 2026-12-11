import { describe, expect, it, vi } from 'vitest';
import { EventBus } from './events';
import './augment';

describe('EventBus', () => {
  it('orders by priority then registration, supports once and unsub', () => {
    const bus = new EventBus();
    const log: string[] = [];
    bus.on('time:hour', () => { log.push('a'); });
    bus.on('time:hour', () => { log.push('hi'); }, { priority: 10 });
    const off = bus.on('time:hour', () => { log.push('b'); });
    bus.on('time:hour', () => { log.push('once'); }, { once: true });
    bus.emit('time:hour', { hour: 7 });
    off();
    bus.emit('time:hour', { hour: 8 });
    expect(log).toEqual(['hi', 'a', 'b', 'once', 'hi', 'a']);
  });

  it('skips authority handlers on guests', () => {
    let auth = false;
    const bus = new EventBus(() => auth);
    const fn = vi.fn();
    bus.onAuthority('day:end', fn);
    bus.emit('day:end', { date: { year: 1, season: 'spring', day: 1 } });
    expect(fn).not.toHaveBeenCalled();
    auth = true;
    bus.emit('day:end', { date: { year: 1, season: 'spring', day: 1 } });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('isolates errors (sync and async) and keeps dispatching', async () => {
    const errs: string[] = [];
    const bus = new EventBus(() => true, (t, e) => errs.push(`${t}:${(e as Error).message}`));
    const after = vi.fn();
    bus.on('time:tick', () => { throw new Error('boom'); });
    bus.on('time:tick', async () => { throw new Error('later'); });
    bus.on('time:tick', after);
    bus.emit('time:tick', { minutes: 370 });
    expect(after).toHaveBeenCalled();
    await new Promise((r) => setTimeout(r, 0));
    expect(errs).toEqual(['time:tick:boom', 'time:tick:later']);
  });

  it('emitAsync awaits handlers sequentially', async () => {
    const bus = new EventBus();
    const log: string[] = [];
    bus.on('day:summary', async () => { await new Promise((r) => setTimeout(r, 5)); log.push('slow'); }, { priority: 1 });
    bus.on('day:summary', () => { log.push('fast'); });
    await bus.emitAsync('day:summary', { date: { year: 1, season: 'spring', day: 1 }, dayIndex: 0 });
    expect(log).toEqual(['slow', 'fast']);
  });

  it('handlers added during dispatch do not run in that dispatch', () => {
    const bus = new EventBus();
    const late = vi.fn();
    bus.on('time:hour', () => { bus.on('time:hour', late); });
    bus.emit('time:hour', { hour: 1 });
    expect(late).not.toHaveBeenCalled();
  });
});
