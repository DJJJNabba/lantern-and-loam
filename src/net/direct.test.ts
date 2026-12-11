/**
 * Direct connections over a scripted "WebRTC": a slow relay (the loopback connector with a delay) and a fast direct
 * path that can be killed or silenced. Whatever happens to the direct path, every message must arrive exactly once
 * and in order.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Connector, GuestChannel, HostChannel } from './channel';
import { directConnector, type DirectFactory, type DirectPath } from './direct';
import { createLoopback } from './loopback';

const RELAY_MS = 100, DIRECT_MS = 5;

class FakePath implements DirectPath {
  other: FakePath | null = null;
  open = false; closed = false;
  /** Frames are dropped on the floor (a dead route that nobody has noticed yet). */
  silent = false;
  frames = 0;
  onOpen: (() => void) | null = null;
  onMessage: ((text: string) => void) | null = null;
  onClose: (() => void) | null = null;
  send(text: string): void {
    if (!this.open || this.closed) throw new Error('not open');
    this.frames++;
    const o = this.other!;
    if (this.silent) return;
    setTimeout(() => { if (!o.closed && !this.silent) o.onMessage?.(text); }, DIRECT_MS);
  }
  close(): void {
    if (this.closed) return;
    this.closed = true;
    const o = this.other;
    setTimeout(() => { if (o && !o.closed) { o.closed = true; o.onClose?.(); } }, DIRECT_MS);
  }
  /** The route dies: frames in flight are lost and this end notices at once, the other end a little later. */
  die(): void {
    const o = this.other!;
    this.silent = o.silent = true;
    this.closed = true; this.onClose?.();
    setTimeout(() => { if (!o.closed) { o.closed = true; o.onClose?.(); } }, 40);
  }
}

function fakeWebRtc(o: { neverOpens?: boolean } = {}) {
  const pairs = new Map<string, { caller: FakePath; answerer?: FakePath }>();
  let n = 0;
  const factory: DirectFactory = {
    async offer() {
      const sdp = `offer-${++n}`, caller = new FakePath();
      pairs.set(sdp, { caller });
      return {
        sdp, path: caller,
        accept: async () => {
          if (o.neverOpens) return;
          setTimeout(() => { const p = pairs.get(sdp)!; for (const e of [p.caller, p.answerer!]) { e.open = true; e.onOpen?.(); } }, DIRECT_MS);
        },
      };
    },
    async answer(sdp) {
      const p = pairs.get(sdp)!;
      const answerer = new FakePath();
      p.answerer = answerer; answerer.other = p.caller; p.caller.other = answerer;
      return { sdp: `answer-${n}`, path: answerer };
    },
  };
  return { factory, pairs, paths: () => [...pairs.values()] };
}

/** A room with one guest; `seen` records what each end's session receives. */
async function room(hostC: Connector, guestC: Connector) {
  const hp = hostC.openHost({});
  await vi.advanceTimersByTimeAsync(RELAY_MS * 2);
  const host = await hp;
  const seen = { host: [] as unknown[], guest: [] as unknown[], peers: [] as string[] };
  host.onPeer = (peer, joined) => { seen.peers.push(`${joined ? '+' : '-'}${peer}`); };
  host.onMessage = (_peer, d) => { seen.host.push(d); };
  const gp = guestC.openGuest(host.room);
  await vi.advanceTimersByTimeAsync(RELAY_MS * 2);
  const guest = await gp;
  guest.onMessage = (d) => { seen.guest.push(d); };
  return { host, guest, seen };
}
const peerOf = (seen: { peers: string[] }): string => seen.peers[0]!.slice(1);
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const nums = (list: unknown[]): number[] => list.filter(Array.isArray).map((d) => (d as [{ n: number }])[0].n);
/** Both ends talk at once, `count` messages each, one every `everyMs`. */
async function chatter(host: HostChannel, guest: GuestChannel, peer: string, from: number, count: number, everyMs = 7): Promise<void> {
  for (let i = from; i < from + count; i++) {
    host.send(peer, [{ k: 'x', n: i }]);
    guest.send([{ k: 'y', n: i }]);
    await vi.advanceTimersByTimeAsync(everyMs);
  }
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('directConnector', () => {
  it('moves a link onto the direct path and keeps every message in order across the move', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const { host, guest, seen } = await room(directConnector(lb, rtc.factory), directConnector(lb, rtc.factory));
    const peer = peerOf(seen);
    // talk straight through the introduction: some of these travel on the relay, the rest direct
    await chatter(host, guest, peer, 1, 120);
    await vi.advanceTimersByTimeAsync(RELAY_MS * 3);
    expect(nums(seen.guest)).toEqual(range(1, 120));
    expect(nums(seen.host)).toEqual(range(1, 120));
    expect(host.stats.direct).toBe(1);
    expect(guest.stats.direct).toBe(1);
    const p = rtc.paths()[0]!;
    expect(p.caller.frames).toBeGreaterThan(50);
    expect(p.answerer!.frames).toBeGreaterThan(50);
    // sessions never see the introduction
    expect([...seen.host, ...seen.guest].every(Array.isArray)).toBe(true);
  });

  it('once direct, nothing more goes through the relay', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const calls = { host: 0, guest: 0 };
    const counting: Connector = {
      url: 'counted',
      openHost: async (o) => { const ch = await lb.openHost(o); const send = ch.send.bind(ch); ch.send = (p, d) => { calls.host++; send(p, d); }; return ch; },
      openGuest: async (r) => { const ch = await lb.openGuest(r); const send = ch.send.bind(ch); ch.send = (d) => { calls.guest++; send(d); }; return ch; },
    };
    const { host, guest, seen } = await room(directConnector(counting, rtc.factory), directConnector(counting, rtc.factory));
    await vi.advanceTimersByTimeAsync(1000);
    expect(host.stats.direct).toBe(1);
    const before = { ...calls };
    await chatter(host, guest, peerOf(seen), 1, 40);
    await vi.advanceTimersByTimeAsync(200);
    expect(calls).toEqual(before);
    expect(nums(seen.guest)).toEqual(range(1, 40));
  });

  it('sends a long message in pieces and delivers it whole', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const { host, guest, seen } = await room(directConnector(lb, rtc.factory, { maxFrame: 64 }), directConnector(lb, rtc.factory, { maxFrame: 64 }));
    await vi.advanceTimersByTimeAsync(1000);
    const big = [{ k: 'snap', n: 1, text: 'héllo "quoted" \\ 🌿 '.repeat(200) }];
    host.send(peerOf(seen), [{ k: 'x', n: 0 }]);
    host.send(peerOf(seen), big);
    host.send(peerOf(seen), [{ k: 'x', n: 2 }]);
    guest.send(big);
    await vi.advanceTimersByTimeAsync(200);
    expect(seen.guest).toEqual([[{ k: 'x', n: 0 }], big, [{ k: 'x', n: 2 }]]);
    expect(seen.host).toEqual([big]);
    expect(rtc.paths()[0]!.caller.frames).toBeGreaterThan(20);
  });

  it('when the direct path dies mid-stream, both ends finish on the relay with nothing lost or repeated', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const { host, guest, seen } = await room(directConnector(lb, rtc.factory), directConnector(lb, rtc.factory));
    const peer = peerOf(seen);
    await vi.advanceTimersByTimeAsync(1000);
    await chatter(host, guest, peer, 1, 60, 3);
    rtc.paths()[0]!.caller.die();                 // frames in flight in both directions are gone
    await chatter(host, guest, peer, 61, 120, 3); // keep talking through the failure and the hand-back
    await vi.advanceTimersByTimeAsync(RELAY_MS * 6);
    expect(nums(seen.guest)).toEqual(range(1, 180));
    expect(nums(seen.host)).toEqual(range(1, 180));
    expect(host.stats.direct).toBe(0);
    expect(guest.stats.direct).toBe(0);
  });

  it('notices a direct path that has gone silent', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const opts = { silenceMs: 3000, beatMs: 500 };
    const { host, guest, seen } = await room(directConnector(lb, rtc.factory, opts), directConnector(lb, rtc.factory, opts));
    const peer = peerOf(seen);
    await vi.advanceTimersByTimeAsync(1000);
    await chatter(host, guest, peer, 1, 20);
    const p = rtc.paths()[0]!;
    p.caller.silent = p.answerer!.silent = true;  // nothing gets through, nobody is told
    await chatter(host, guest, peer, 21, 20);
    await vi.advanceTimersByTimeAsync(6000);
    await chatter(host, guest, peer, 41, 20);
    await vi.advanceTimersByTimeAsync(RELAY_MS * 6);
    expect(nums(seen.guest)).toEqual(range(1, 60));
    expect(nums(seen.host)).toEqual(range(1, 60));
    expect(host.stats.direct).toBe(0);
  });

  it('stays on the relay when the channel never opens', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc({ neverOpens: true });
    const { host, guest, seen } = await room(directConnector(lb, rtc.factory, { openTimeoutMs: 2000 }), directConnector(lb, rtc.factory, { openTimeoutMs: 2000 }));
    const peer = peerOf(seen);
    await chatter(host, guest, peer, 1, 30, 100);   // across the timeout
    await vi.advanceTimersByTimeAsync(RELAY_MS * 4);
    expect(nums(seen.guest)).toEqual(range(1, 30));
    expect(nums(seen.host)).toEqual(range(1, 30));
    expect(host.stats.direct).toBe(0);
    expect(rtc.paths()[0]!.caller.closed).toBe(true);
  });

  it('plays with a peer that has no direct support: the link simply stays on the relay', async () => {
    for (const side of ['host', 'guest'] as const) {
      const lb = createLoopback({ delayMs: RELAY_MS });
      const rtc = fakeWebRtc();
      const wrapped = directConnector(lb, rtc.factory);
      const { host, guest, seen } = await room(side === 'host' ? wrapped : lb, side === 'guest' ? wrapped : lb);
      await chatter(host, guest, peerOf(seen), 1, 20);
      await vi.advanceTimersByTimeAsync(RELAY_MS * 4);
      // the old build's session drops anything that is not a packet (an array), which is all it ever gets extra
      expect(nums(seen.guest)).toEqual(range(1, 20));
      expect(nums(seen.host)).toEqual(range(1, 20));
      expect(rtc.paths()).toHaveLength(0);
      expect((side === 'host' ? host : guest).stats.direct).toBe(0);
    }
  });

  it('is the plain connector when the browser has no WebRTC', () => {
    const lb = createLoopback();
    expect(directConnector(lb, null)).toBe(lb);
  });

  it('keeps each guest on its own link: one can fall back while another stays direct', async () => {
    const lb = createLoopback({ delayMs: RELAY_MS });
    const rtc = fakeWebRtc();
    const c = directConnector(lb, rtc.factory);
    const { host, guest, seen } = await room(c, c);
    const gp = c.openGuest(host.room);
    await vi.advanceTimersByTimeAsync(RELAY_MS * 2);
    const second = await gp;
    const got2: unknown[] = [];
    second.onMessage = (d) => { got2.push(d); };
    await vi.advanceTimersByTimeAsync(1000);
    expect(host.stats.direct).toBe(2);
    rtc.paths()[0]!.caller.die();
    await vi.advanceTimersByTimeAsync(500);
    expect(host.stats.direct).toBe(1);
    host.broadcast([{ k: 'x', n: 1 }]);
    const [first, other] = seen.peers.map((p) => p.slice(1));
    host.send(first!, [{ k: 'x', n: 2 }]);
    host.send(other!, [{ k: 'x', n: 3 }]);
    await vi.advanceTimersByTimeAsync(RELAY_MS * 3);
    expect(nums(seen.guest)).toEqual([1, 2]);
    expect(nums(got2)).toEqual([1, 3]);
    // a guest leaving closes only its own link
    second.close();
    await vi.advanceTimersByTimeAsync(RELAY_MS * 3);
    expect(host.stats.direct).toBe(0);
    guest.send([{ k: 'y', n: 9 }]);
    await vi.advanceTimersByTimeAsync(RELAY_MS * 3);
    expect(nums(seen.host)).toEqual([9]);
  });
});
