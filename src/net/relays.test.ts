/** Several relays for one build: which relay a code names, which relay a host picks, and what happens when one is down. */
import { describe, expect, it } from 'vitest';
import type { Connector, GuestChannel, HostChannel } from './channel';
import { ROOM_ALPHABET, normalizeRoom } from './relay-protocol';
import { builtInRelays, healthUrl, multiRelayConnector, randomRoomOn, rankRelays, relayIndexForRoom } from './relays';

const A = 'wss://global.example/relay', B = 'wss://sydney.example/relay';

/** A fake relay per URL that records what was asked of it. */
function fakes(behaviour: Record<string, (room: string | undefined) => void> = {}) {
  const calls: string[] = [];
  const make = (url: string): Connector => ({
    url,
    async openHost({ room }) {
      calls.push(`host ${url} ${room ?? '-'}`);
      behaviour[url]?.(room);
      return { room: room ?? 'ABCD' } as unknown as HostChannel;
    },
    async openGuest(room) {
      calls.push(`join ${url} ${room}`);
      return { room } as unknown as GuestChannel;
    },
  });
  return { calls, make };
}
const taken = (): never => { throw Object.assign(new Error('Room code is not available.'), { code: 'taken' }); };
const down = (): never => { throw new Error('Could not reach the co-op relay.'); };

describe('room codes name their relay', () => {
  it('every code drawn for a relay maps back to it, for 1 to 4 relays', () => {
    for (let n = 1; n <= 4; n++) for (let i = 0; i < n; i++) for (let k = 0; k < 200; k++) {
      const code = randomRoomOn(i, n);
      expect(normalizeRoom(code)).toBe(code);
      expect(relayIndexForRoom(code, n)).toBe(i);
    }
  });
  it('shares the alphabet evenly', () => {
    const count = [0, 0];
    for (const ch of ROOM_ALPHABET) count[relayIndexForRoom(`${ch}AAA`, 2)]!++;
    expect(count).toEqual([12, 12]);
  });
  it('a build without relays has none, and the health address sits beside the relay', () => {
    expect(builtInRelays()).toEqual([]);
    expect(healthUrl('wss://relay.example/relay?x=1')).toBe('https://relay.example/health');
    expect(healthUrl('ws://127.0.0.1:8787/relay')).toBe('http://127.0.0.1:8787/health');
  });
});

describe('rankRelays', () => {
  const clock = (delays: Record<string, number | 'fail'>) => {
    let t = 0;
    return {
      now: () => t,
      fetch: async (url: string) => {
        const d = delays[url];
        if (d === 'fail' || d === undefined) throw new TypeError('Failed to fetch');
        t += d;
        return { ok: true };
      },
    };
  };
  it('puts the relay with the shorter round trip first', async () => {
    // the calls interleave on one fake clock, so time each relay alone
    const fast = await rankRelays([A, B], clock({ 'https://global.example/health': 125, 'https://sydney.example/health': 20 }));
    expect(fast[0]).toBe(1);
  });
  it('puts an unreachable relay last and keeps the given order on a tie', async () => {
    expect(await rankRelays([A, B], clock({ 'https://global.example/health': 'fail', 'https://sydney.example/health': 300 }))).toEqual([1, 0]);
    expect(await rankRelays([A, B], clock({ 'https://global.example/health': 'fail', 'https://sydney.example/health': 'fail' }))).toEqual([0, 1]);
    expect(await rankRelays([A], clock({}))).toEqual([0]);
  });
});

describe('multiRelayConnector', () => {
  it('hosts on the nearest relay with a code from its share, and guests go where the code says', async () => {
    const f = fakes();
    const c = multiRelayConnector([A, B], f.make, async () => [1, 0]);
    const h = await c.openHost({});
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0]).toMatch(new RegExp(`^host ${B} [A-Z]{4}$`));
    expect(relayIndexForRoom(h.room, 2)).toBe(1);

    await c.openGuest(h.room);
    expect(f.calls[1]).toBe(`join ${B} ${h.room}`);
    await c.openGuest('AAAA');
    expect(f.calls[2]).toBe(`join ${A} AAAA`);
    await c.openGuest('bbbb');
    expect(f.calls[3]).toBe(`join ${B} bbbb`);
  });

  it('draws another code when the first is taken', async () => {
    let n = 0;
    const f = fakes({ [A]: () => { if (n++ < 2) taken(); } });
    const h = await multiRelayConnector([A, B], f.make, async () => [0, 1]).openHost({});
    expect(f.calls).toHaveLength(3);
    expect(f.calls.every((c) => c.startsWith(`host ${A} `))).toBe(true);
    expect(relayIndexForRoom(h.room, 2)).toBe(0);
  });

  it('falls back to the next relay when the nearest cannot be reached', async () => {
    const f = fakes({ [B]: down });
    const h = await multiRelayConnector([A, B], f.make, async () => [1, 0]).openHost({});
    expect(f.calls.map((c) => c.split(' ')[1])).toEqual([B, A]);
    expect(relayIndexForRoom(h.room, 2)).toBe(0);
  });

  it('reports the last failure when no relay can be reached', async () => {
    const f = fakes({ [A]: down, [B]: down });
    await expect(multiRelayConnector([A, B], f.make, async () => [0, 1]).openHost({})).rejects.toThrow('Could not reach the co-op relay.');
  });

  it('a host who asks for a code gets the relay that code names', async () => {
    const f = fakes();
    await multiRelayConnector([A, B], f.make, async () => [0, 1]).openHost({ room: 'BQQQ' });
    expect(f.calls).toEqual([`host ${B} BQQQ`]);
  });

  it('measures the relays once', async () => {
    let ranks = 0;
    const c = multiRelayConnector([A, B], fakes().make, async () => { ranks++; return [0, 1]; });
    await c.openHost({}); await c.openHost({});
    expect(ranks).toBe(1);
  });
});
