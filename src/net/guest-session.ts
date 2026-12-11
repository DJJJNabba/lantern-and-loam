/**
 * Guest side of a co-op session: join handshake, applying replicated state (patches, world ops, map snapshots,
 * interpolated motion), streaming the local player's own motion, action round-trips, reconnect.
 */
import { ActionError } from '@/core/net';
import type { Json, PlayerId } from '@/core/types';
import type { Entity, MapSnapshot } from '@/core/world';
import type { FxMirrorMsg } from '@/engine/fx';
import { fxExt } from '@/engine/fx';
import { decodeOp } from '@/engine/world';
import { localAvatar, MotionSync, r2, worldOf } from './avatars';
import type { Connector, GuestChannel } from './channel';
import { ACTION_TIMEOUT_MS, JOIN_TIMEOUT_MS, KEEPALIVE_EVERY, OWNER_HZ, PING_EVERY, type CoopCtx, type SfxHookTarget } from './context';
import { HOST_CLOSED, isPacket, LOST_CONNECTION, PROTOCOL_VERSION, type GuestMsg, type HostMsg, type MotionMsg } from './protocol';

export interface GuestIdentity { id: PlayerId; name: string; look: Json }

/** Data carried to the 'net' save slice during startFromSnapshot (ordered after the world slice). */
export interface JoinSlice { seed: number; map: MapSnapshot | null }

type Welcome = Extract<HostMsg, { k: 'welcome' }>;
const HOLD_MAP = '\u0000net-hold';
const RECONNECT_DELAYS = [1000, 2000, 4000];
export { LOST_CONNECTION, HOST_CLOSED };

export class GuestSession {
  private ch: GuestChannel | null = null;
  state: 'joining' | 'joined' | 'reconnecting' | 'closed' = 'joining';
  private readonly pending = new Map<number, { resolve(v: unknown): void; reject(e: unknown): void; timer: ReturnType<typeof setTimeout> }>();
  private seq = 1;
  private out: GuestMsg[] = [];
  private readonly motion = new MotionSync();
  private ownTimer = 0;
  private ownAge = 0;
  private ownKey = '';
  private pingTimer = 0;
  rtt = 0;
  id: PlayerId;
  host: { id: PlayerId; name: string } = { id: 'host', name: 'Host' };
  private welcomeWait: { resolve(w: Welcome): void; reject(e: Error): void } | null = null;
  private applying = false;
  private queued: unknown[] = [];
  private byeReason: string | null = null;

  constructor(
    private readonly c: CoopCtx,
    private readonly connector: Connector,
    readonly room: string,
    private readonly me: GuestIdentity,
    /** Status changes (connected / reconnecting / ended). */
    private readonly onState: (s: { connected: boolean; error?: string; ended?: boolean }) => void,
  ) { this.id = me.id; }

  get channel(): GuestChannel | null { return this.ch; }

  /** Connect, handshake, apply the host snapshot and start the session. */
  async join(): Promise<void> {
    const w = await this.connect(false);
    const { kernel } = this.c;
    this.applying = true;
    try {
      this.id = w.id;
      this.host = w.host;
      kernel.net.setMode('guest', w.id);
      kernel.net.setPeers(w.peers.filter((p) => p.id !== w.id));
      const slices: Record<string, Json> = { ...w.slices, net: { seed: w.seed, map: w.map } as unknown as Json };
      await kernel.save.startFromSnapshot(w.snap, slices);
      this.state = 'joined';
    } catch (e) {
      this.close();
      throw e;
    } finally {
      this.applying = false;
    }
    this.drainQueued();
  }

  private async connect(resume: boolean): Promise<Welcome> {
    const ch = await this.connector.openGuest(this.room);
    this.ch = ch;
    const welcome = new Promise<Welcome>((resolve, reject) => {
      const timer = setTimeout(() => { this.welcomeWait = null; reject(new Error('The host did not answer. Is the game still open on their side?')); }, JOIN_TIMEOUT_MS);
      this.welcomeWait = {
        resolve: (w) => { clearTimeout(timer); this.welcomeWait = null; resolve(w); },
        reject: (e) => { clearTimeout(timer); this.welcomeWait = null; reject(e); },
      };
    });
    ch.onMessage = (d) => this.receive(d);
    ch.onClose = (reason, kind) => this.onClosed(ch, reason, kind);
    ch.send([{ k: 'hello', v: PROTOCOL_VERSION, id: this.me.id, name: this.me.name, look: this.me.look, ...(resume ? { resume: true } : {}) } satisfies GuestMsg]);
    try { return await welcome; }
    catch (e) { ch.onClose = null; ch.close(); if (this.ch === ch) this.ch = null; throw e; }
  }

  /** Slice hook: runs inside startFromSnapshot, after the world slice reset the world, before systems start. */
  applyJoinSlice(d: JoinSlice): void {
    const world = worldOf(this.c.game);
    if (!world) return;
    if (d.seed) world.setSeed?.(d.seed);
    if (d.map) {
      this.applyMap(d.map);
      if (!localAvatar(this.c.game, this.c.kernel.net.localId)) {
        // No avatar (no players service yet): at least look at the map we were given.
        void world.travel(d.map.id, {}, { transition: 'none' }).catch(() => {});
      }
    }
  }

  /** Replace a map from a snapshot without destroying the local avatar object other modules hold on to. */
  private applyMap(s: MapSnapshot): void {
    const world = worldOf(this.c.game);
    if (!world?.hydrateMap) return;
    const own = localAvatar(this.c.game, this.c.kernel.net.localId);
    let snap = s;
    let held: { x: number; y: number; facing: Entity['facing'] } | null = null;
    if (own && s.entities.some((e) => e.id === own.id)) {
      snap = { ...s, entities: s.entities.filter((e) => e.id !== own.id) };
      if (own.mapId === s.id && world.applyRemote) {
        held = { x: own.x, y: own.y, facing: own.facing };
        world.applyRemote({ op: 'ent>', id: own.id, map: HOLD_MAP, x: own.x, y: own.y });
      }
    }
    world.hydrateMap(snap);
    if (own && held && world.applyRemote) {
      world.applyRemote({ op: 'ent>', id: own.id, map: s.id, x: held.x, y: held.y });
      own.facing = held.facing;
    }
    this.motion.clear();
  }

  // ------------------------------------------------------------------ receive
  private receive(data: unknown): void {
    if (!isPacket(data)) return;
    if (this.welcomeWait) {
      const i = data.findIndex((m) => m.k === 'welcome' || m.k === 'deny');
      if (i < 0) return; // nothing is valid before the welcome
      const m = data[i] as HostMsg;
      if (m.k === 'deny') { this.welcomeWait.reject(new Error(m.message)); return; }
      this.applying = true; // everything after the welcome waits until the snapshot is applied
      this.welcomeWait.resolve(m as Welcome);
      data = data.slice(i + 1);
    }
    if (this.applying) { this.queued.push(data); return; }
    for (const raw of data as HostMsg[]) {
      try { this.handle(raw); } catch (e) { this.c.report(`net:guest:${raw?.k}`, e); }
    }
  }

  private drainQueued(): void {
    const q = this.queued.splice(0);
    for (const d of q) this.receive(d);
  }

  private handle(m: HostMsg): void {
    const { kernel, game } = this.c;
    const world = worldOf(game);
    switch (m.k) {
      case 'p': kernel.hub.applyRemote(m.p); return;
      case 'op': world?.applyRemote?.(decodeOp(m.o)); return;
      case 'map': this.applyMap(m.s); return;
      case 'mv': {
        if (!world || m.s === this.id) return;
        const e = world.entity(m.e);
        if (!e || e.mapId !== m.m) return;
        this.motion.receive(m.s ?? this.host.id, m.e, { t: m.t, x: m.x, y: m.y, f: m.f, a: m.a }, this.c.now());
        return;
      }
      case 'ents': {
        if (!world) return;
        const now = this.c.now();
        const own = localAvatar(game, kernel.net.localId)?.id;
        for (let i = 0; i + 4 < m.l.length; i += 5) {
          const id = m.l[i] as number;
          if (id === own) continue;
          const e = world.entity(id);
          if (!e || e.mapId !== m.m) continue;
          this.motion.receive(this.host.id, id, { t: m.t, x: m.l[i + 1] as number, y: m.l[i + 2] as number, f: String(m.l[i + 3]), a: String(m.l[i + 4]) }, now);
        }
        return;
      }
      case 'res': {
        const p = this.pending.get(m.n);
        if (!p) return;
        this.pending.delete(m.n);
        clearTimeout(p.timer);
        if (m.ok) p.resolve(m.r);
        else p.reject(m.refused ? new ActionError(m.msg, m.code) : new Error(m.msg));
        return;
      }
      case 'sig': kernel.net.deliverSignal(m.id, m.p); return;
      case 'sfx': {
        const audio = (game as unknown as { audio?: SfxHookTarget }).audio;
        audio?.sfx?.(m.id, { ...(m.o as Record<string, unknown>), local: true });
        return;
      }
      case 'fx': fxExt(game).applyRemote(m.m as unknown as FxMirrorMsg); return;
      case 'peers': kernel.net.setPeers(m.l.filter((p) => p.id !== this.id).map((p) => (p.id === this.host.id ? { ...p, ping: this.rtt } : p))); return;
      case 'join': kernel.events.emit('player:join', { player: m.id, name: m.name }); return;
      case 'leave':
        kernel.events.emit('player:leave', { player: m.id });
        this.motion.dropSource(m.id);
        kernel.hub.removePlayer(m.id, true);
        return;
      case 'pi': this.out.push({ k: 'po', n: m.n }); return;
      case 'po': this.rtt = Math.max(0, Math.round(this.c.wall() - m.n)); return;
      case 'deny': this.end(m.message); return;
      case 'bye': this.byeReason = m.reason || HOST_CLOSED; return; // the relay's close follows: end with this reason, never "lost"
      default: return;
    }
  }

  // ------------------------------------------------------------------ actions
  request(id: string, args: unknown): Promise<unknown> {
    if (this.state !== 'joined' || !this.ch) {
      return Promise.reject(new ActionError(this.state === 'reconnecting' ? 'Reconnecting to the host...' : 'Not connected to the host.', 'offline'));
    }
    const n = this.seq++;
    this.sendOwn(this.c.now(), true); // the host validates reach against our latest position
    this.out.push({ k: 'act', n, id, a: args as Json });
    this.flush();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(n);
        reject(new ActionError('The host did not respond in time.', 'timeout'));
      }, ACTION_TIMEOUT_MS);
      this.pending.set(n, { resolve, reject, timer });
    });
  }

  private rejectPending(msg: string): void {
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new ActionError(msg, 'offline')); }
    this.pending.clear();
  }

  // ------------------------------------------------------------------ per frame
  update(dt: number): void {
    if (this.state !== 'joined') return;
    const world = worldOf(this.c.game);
    const now = this.c.now();
    if (world) {
      const own = localAvatar(this.c.game, this.id);
      if (this.motion.size) this.motion.apply(world, now, own ? (e) => e === own : undefined);
      this.ownTimer += dt; this.ownAge += dt;
      if (this.ownTimer >= 1 / OWNER_HZ - 1e-6) { this.ownTimer = 0; this.sendOwn(now, false); }
    }
    this.pingTimer += dt;
    if (this.pingTimer >= PING_EVERY) { this.pingTimer = 0; this.out.push({ k: 'pi', n: this.c.wall() }); }
    this.flush();
  }

  private sendOwn(now: number, force: boolean): void {
    const world = worldOf(this.c.game);
    if (!world) return;
    const a = localAvatar(this.c.game, this.id);
    let msg: MotionMsg;
    if (a) msg = { k: 'mv', e: a.id, m: a.mapId, x: r2(a.x), y: r2(a.y), f: a.facing, a: a.anim, t: r2(now) };
    else {
      // No avatar: still tell the host which map we look at (interest management).
      let m: string;
      try { m = world.current.id; } catch { return; }
      msg = { k: 'mv', e: -1, m, x: 0, y: 0, f: 'down', a: 'idle', t: r2(now) };
    }
    const key = `${msg.e}|${msg.m}|${msg.x}|${msg.y}|${msg.f}|${msg.a}`;
    if (!force && key === this.ownKey && this.ownAge < KEEPALIVE_EVERY) return;
    this.ownKey = key; this.ownAge = 0;
    this.out.push(msg);
  }

  flush(): void {
    if (!this.out.length || !this.ch) return;
    const out = this.out;
    this.out = [];
    try { this.ch.send(out); } catch (e) { this.c.report('net:send', e); }
  }

  // ------------------------------------------------------------------ teardown / reconnect
  leave(): void {
    if (this.state === 'closed') return;
    if (this.ch) { this.out.push({ k: 'bye' }); this.flush(); }
    this.close();
  }

  private close(): void {
    this.state = 'closed';
    this.rejectPending('You left the game.');
    const ch = this.ch;
    this.ch = null;
    if (ch) { ch.onClose = null; ch.onMessage = null; ch.close(); }
  }

  private end(reason: string): void {
    if (this.state === 'closed') return;
    this.close();
    this.onState({ connected: false, error: reason, ended: true });
  }

  private onClosed(ch: GuestChannel, reason: string, kind: string): void {
    if (ch !== this.ch) return;
    this.ch = null;
    if (this.welcomeWait) { this.welcomeWait.reject(new Error(reason)); return; }
    if (kind === 'local' || this.state === 'closed') return;
    // the host said goodbye first: its socket closing is not a network failure, do not try to reconnect
    if (this.byeReason) { this.end(this.byeReason); return; }
    if (kind === 'lost' && this.state === 'joined') { void this.reconnect(); return; }
    this.end(reason);
  }

  private async reconnect(): Promise<void> {
    this.state = 'reconnecting';
    this.rejectPending('Connection lost.');
    for (let i = 0; i < RECONNECT_DELAYS.length; i++) {
      this.onState({ connected: false, error: `Connection lost - reconnecting (${i + 1}/${RECONNECT_DELAYS.length})...` });
      await new Promise((r) => setTimeout(r, RECONNECT_DELAYS[i]));
      if (this.state !== 'reconnecting') return;
      try {
        const w = await this.connect(true);
        if (this.state !== 'reconnecting') { this.ch?.close(); return; }
        this.resume(w);
        this.state = 'joined';
        this.drainQueued();
        this.onState({ connected: true });
        return;
      } catch (e) {
        this.c.log('reconnect failed', e);
        if (/full|mismatch|No game/i.test((e as Error).message)) break;
      }
    }
    this.end(LOST_CONNECTION);
  }

  /** Re-sync after a reconnect without restarting systems. */
  private resume(w: Welcome): void {
    const { kernel } = this.c;
    this.applying = true;
    try {
      this.id = w.id;
      if (kernel.net.localId !== w.id) kernel.net.setMode('guest', w.id);
      kernel.hub.hydrate(w.snap);
      this.applyJoinSlice({ seed: w.seed, map: w.map });
      kernel.net.setPeers(w.peers.filter((p) => p.id !== w.id));
    } finally { this.applying = false; }
  }
}
