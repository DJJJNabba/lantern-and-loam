/**
 * Host side of a co-op session: admits guests (join handshake), routes authoritative state to them (store patches,
 * world ops with per-map interest, entity motion, signals, cosmetics), runs their actions, cleans up on leave.
 */
import { ActionError } from '@/core/net';
import type { Json, PlayerId, Unsub } from '@/core/types';
import type { Entity, MapSnapshot, WorldOp } from '@/core/world';
import { fxExt } from '@/engine/fx';
import { encodeOp, entToJson } from '@/engine/world';
import type { SignalTarget, StatePatch } from '@/kernel';
import { avatarOf, isOwnerMoved, loadedMap, localAvatar, localMapId, MotionSync, playerOfEntity, r2, worldOf } from './avatars';
import type { HostChannel } from './channel';
import { AUTHORITY_HZ, KEEPALIVE_EVERY, OWNER_HZ, PING_EVERY, type CoopCtx, type SfxHookTarget } from './context';
import { HOST_CLOSED, isPacket, PROTOCOL_VERSION, randomId, sanitizeId, sanitizeName, type GuestMsg, type HostMsg, type MotionMsg, type PeerWire } from './protocol';
import { MAX_GUESTS } from './relay-protocol';

interface Guest {
  conn: string;
  id: PlayerId | null;
  name: string;
  ready: boolean;
  /** Map this guest is subscribed to (the map its player is on). */
  map: string | null;
  avatarId: number | null;
  out: HostMsg[];
  ping: number;
}

const PROBE = '\u0000net-probe';

export class HostSession {
  private readonly guests = new Map<string, Guest>();
  private readonly unsubs: Unsub[] = [];
  /** entity id -> map, to route ops of entities that left a map. */
  private readonly entMap = new Map<number, string>();
  private readonly motion = new MotionSync();
  private readonly lastSent = new Map<number, string>();
  private publicStores: Set<string> | null = null;
  private ownTimer = 0;
  private ownKey = '';
  private ownAge = 0;
  private entTimer = 0;
  private pingTimer = 0;
  /** Guest whose own motion packet is being applied (their avatar's ent> is not echoed back to them). */
  private movingFor: PlayerId | null = null;
  private stopped = false;

  constructor(private readonly c: CoopCtx, readonly ch: HostChannel, readonly hostName: string, private readonly onEnd: (reason: string) => void) {}

  get room(): string { return this.ch.room; }
  get guestCount(): number { let n = 0; for (const g of this.guests.values()) if (g.ready) n++; return n; }
  /** Player ids of connected guests. */
  guestIds(): PlayerId[] { return [...this.guests.values()].filter((g) => g.ready && g.id).map((g) => g.id!); }
  /** Subscribed map of a guest (tests / debug). */
  guestMap(id: PlayerId): string | null { return this.byId(id)?.map ?? null; }

  start(): void {
    const { kernel, game } = this.c;
    this.ch.onPeer = (peer, joined) => { if (joined) this.addConn(peer); else this.dropConn(peer); };
    this.ch.onMessage = (peer, data) => this.receive(peer, data);
    this.ch.onClose = (reason, kind) => { if (kind !== 'local') this.end(kind === 'lost' ? 'Lost connection to the co-op relay. You are playing solo.' : reason); };
    this.unsubs.push(kernel.hub.onPatch((p) => this.onPatch(p)));
    const world = worldOf(game);
    if (world) {
      for (const m of world.loaded()) for (const e of m.entities) this.entMap.set(e.id, m.id);
      if (world.onOp) this.unsubs.push(world.onOp((op) => this.onOp(op)));
      else this.c.log('world has no onOp: world changes will not replicate');
    }
    this.hookCosmetics();
  }

  /** Close the room and drop every guest (their data stays in the save). */
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const g of [...this.guests.values()]) {
      if (g.ready) { g.out.push({ k: 'bye', reason: HOST_CLOSED }); this.flushGuest(g); }
      this.removeGuest(g, false);
    }
    for (const u of this.unsubs.splice(0)) { try { u(); } catch { /* */ } }
    this.ch.onPeer = null; this.ch.onMessage = null; this.ch.onClose = null;
    this.ch.close();
  }

  private end(reason: string): void {
    if (this.stopped) return;
    this.stop();
    this.onEnd(reason);
  }

  // ------------------------------------------------------------------ guests
  private addConn(conn: string): void {
    this.guests.set(conn, { conn, id: null, name: 'Farmer', ready: false, map: null, avatarId: null, out: [], ping: 0 });
  }

  private dropConn(conn: string): void {
    const g = this.guests.get(conn);
    if (g) this.removeGuest(g, true);
  }

  private byId(id: PlayerId): Guest | undefined {
    for (const g of this.guests.values()) if (g.ready && g.id === id) return g;
    return undefined;
  }

  private ready(): Guest[] { return [...this.guests.values()].filter((g) => g.ready); }

  private removeGuest(g: Guest, notify: boolean): void {
    this.guests.delete(g.conn);
    if (!g.ready || !g.id) return;
    g.ready = false;
    const { kernel, game } = this.c;
    const id = g.id;
    try { kernel.events.emit('player:leave', { player: id }); } catch (e) { this.c.report('net:player:leave', e); }
    // Fallback cleanup when no players service despawned the avatar.
    const world = worldOf(game);
    if (world) {
      for (const m of world.loaded()) for (const e of [...m.entities]) {
        if (isOwnerMoved(world, e) && playerOfEntity(e) === id) { try { world.despawn(e); } catch (err) { this.c.report('net:despawn', err); } }
      }
    }
    if (g.avatarId !== null) this.motion.drop(g.avatarId);
    this.motion.dropSource(id);
    kernel.hub.removePlayer(id); // keeps their stores for the save / a rejoin
    if (notify) for (const o of this.ready()) o.out.push({ k: 'leave', id });
    this.updatePeers();
    this.c.log(`player ${id} left`);
  }

  private deny(g: Guest, code: string, message: string): void {
    g.out = [{ k: 'deny', code, message }];
    this.flushGuest(g);
  }

  private hello(g: Guest, m: Extract<GuestMsg, { k: 'hello' }>): void {
    if (g.ready) return;
    if (m.v !== PROTOCOL_VERSION) {
      this.deny(g, 'version', `Version mismatch: the host runs co-op protocol ${PROTOCOL_VERSION}, you run ${String(m.v)}. Update both games.`);
      return;
    }
    if (this.guestCount >= MAX_GUESTS) { this.deny(g, 'full', `This game is full (${MAX_GUESTS + 1} players max).`); return; }
    const { kernel, game } = this.c;
    let id = sanitizeId(m.id) ?? randomId();
    if (id === kernel.net.localId) id = randomId();
    const dup = this.byId(id);
    if (dup) {
      if (m.resume) this.removeGuest(dup, true);
      else { let i = 2; while (this.byId(`${id}~${i}`)) i++; id = `${id}~${i}`; }
    }
    g.id = id;
    g.name = sanitizeName(m.name);
    kernel.hub.addPlayer(id);
    try { kernel.events.emit('player:join', { player: id, name: g.name }); } catch (e) { this.c.report('net:player:join', e); }

    const world = worldOf(game);
    const avatar = avatarOf(game, id);
    g.avatarId = avatar?.id ?? null;
    const mapId = avatar?.mapId ?? localMapId(game, kernel.net.localId);
    let map: MapSnapshot | null = null;
    if (world?.snapshotMap && mapId) {
      try { map = world.snapshotMap(mapId); } catch (e) { this.c.report('net:snapshotMap', e); }
    }
    const slices = kernel.save.sliceData();
    delete slices.net;
    const ws = slices.world as Record<string, Json> | undefined;
    if (ws && typeof ws === 'object' && !Array.isArray(ws) && 'maps' in ws) slices.world = { ...ws, maps: {} }; // maps arrive as snapshots
    g.map = map ? mapId : null;
    g.out = [{
      k: 'welcome', v: PROTOCOL_VERSION, id, host: { id: kernel.net.localId, name: this.hostName },
      seed: world?.seed ?? 0, snap: kernel.hub.snapshot(id), slices, map, peers: this.peerList(g),
    }];
    g.ready = true;
    this.flushGuest(g);

    // Tell everyone else, including the newcomer's public stores (addPlayer emits no patches).
    const pub = kernel.hub.snapshot(PROBE).players[id] ?? {};
    for (const o of this.ready()) {
      if (o === g) continue;
      o.out.push({ k: 'join', id, name: g.name });
      for (const [store, e] of Object.entries(pub)) o.out.push({ k: 'p', p: { store, player: id, path: [], value: e.value } });
    }
    this.updatePeers();
    this.c.log(`player ${id} (${g.name}) joined on ${mapId ?? '?'}`);
  }

  // ------------------------------------------------------------------ receive
  private receive(conn: string, data: unknown): void {
    const g = this.guests.get(conn);
    if (!g || !isPacket(data)) return;
    for (const raw of data) {
      const m = raw as GuestMsg;
      try {
        switch (m.k) {
          case 'hello': this.hello(g, m); break;
          case 'act': if (g.ready) this.act(g, m); break;
          case 'mv': if (g.ready) this.move(g, m); break;
          case 'pi': g.out.push({ k: 'po', n: m.n }); break;
          case 'po': if (typeof m.n === 'number') g.ping = Math.max(0, Math.round(this.c.wall() - m.n)); break;
          case 'bye': this.removeGuest(g, true); return;
          default: break;
        }
      } catch (e) { this.c.report(`net:host:${(m as { k?: string }).k}`, e); }
    }
  }

  private act(g: Guest, m: Extract<GuestMsg, { k: 'act' }>): void {
    if (typeof m.n !== 'number' || typeof m.id !== 'string') return;
    const reply = (msg: HostMsg): void => { if (this.guests.get(g.conn) === g && g.ready) { g.out.push(msg); this.flushGuest(g); } };
    this.c.kernel.net.invokeAsPlayer(m.id, m.a, g.id!).then(
      (r) => reply({ k: 'res', n: m.n, ok: true, r: r as Json }),
      (err: unknown) => {
        const refused = err instanceof ActionError;
        const msg = err instanceof Error ? err.message : String(err);
        const code = refused ? (err as ActionError).code : /unknown action/.test(msg) ? 'unknown_action' : 'error';
        reply({ k: 'res', n: m.n, ok: false, code, msg, refused });
      },
    );
  }

  private move(g: Guest, m: MotionMsg): void {
    if (typeof m.m !== 'string' || !Number.isFinite(m.x) || !Number.isFinite(m.y) || !Number.isFinite(m.t)) return;
    const world = worldOf(this.c.game);
    if (!world || !world.hasMap(m.m)) return;
    if (m.e >= 0) {
      const avatar = avatarOf(this.c.game, g.id!);
      if (!avatar || avatar.id !== m.e) return; // only your own avatar
      g.avatarId = avatar.id;
      if (avatar.mapId !== m.m) {
        this.movingFor = g.id;
        try { world.teleport(avatar, m.m, m.x, m.y, typeof m.f === 'string' ? (m.f as Entity['facing']) : undefined); }
        finally { this.movingFor = null; }
        this.motion.drop(avatar.id);
      }
    }
    if (g.map !== m.m) this.subscribe(g, m.m);
    if (m.e < 0) return;
    this.motion.receive(g.id!, m.e, { t: m.t, x: m.x, y: m.y, f: m.f, a: m.a }, this.c.now());
    const fwd: MotionMsg = { k: 'mv', s: g.id!, e: m.e, m: m.m, x: m.x, y: m.y, f: m.f, a: m.a, t: m.t };
    for (const o of this.ready()) if (o !== g && o.map === m.m) o.out.push(fwd);
  }

  /** Hand-over: the new map's snapshot goes out before any op for it. */
  private subscribe(g: Guest, mapId: string): void {
    const world = worldOf(this.c.game);
    if (!world?.snapshotMap) { g.map = mapId; return; }
    try { g.out.push({ k: 'map', s: world.snapshotMap(mapId) }); g.map = mapId; }
    catch (e) { this.c.report('net:subscribe', e); }
  }

  // ------------------------------------------------------------------ outgoing state
  private isPublic(store: string): boolean {
    const h = this.c.kernel.hub as unknown as { isPublic?: (id: string) => boolean };
    if (typeof h.isPublic === 'function') return h.isPublic(store);
    if (!this.publicStores || (!this.publicStores.has(store) && !this.knownPrivate.has(store))) {
      const snap = this.c.kernel.hub.snapshot(PROBE);
      this.publicStores = new Set(Object.values(snap.players).flatMap((s) => Object.keys(s)));
      this.knownPrivate = new Set(this.c.kernel.hub.storeIds().perPlayer.filter((id) => !this.publicStores!.has(id)));
    }
    return this.publicStores.has(store);
  }
  private knownPrivate = new Set<string>();

  private onPatch(p: StatePatch): void {
    let pub: boolean | null = null;
    for (const g of this.guests.values()) {
      if (!g.ready) continue;
      if (p.player !== undefined && p.player !== g.id && !(pub ??= this.isPublic(p.store))) continue;
      g.out.push({ k: 'p', p });
    }
  }

  private onOp(op: WorldOp): void {
    const world = worldOf(this.c.game);
    let enc: Json | null = null;
    const o = (): Json => (enc ??= encodeOp(op));
    const toMap = (map: string | undefined): void => {
      for (const g of this.guests.values()) if (g.ready && (map === undefined || g.map === map)) g.out.push({ k: 'op', o: o() });
    };
    switch (op.op) {
      case 'ent+': this.entMap.set(Number(op.ent.id), op.map); toMap(op.map); return;
      case 'ent~': toMap(world?.entity(op.id)?.mapId ?? this.entMap.get(op.id)); return;
      case 'ent-': { const m = this.entMap.get(op.id); this.entMap.delete(op.id); this.lastSent.delete(op.id); toMap(m); return; }
      case 'ent>': {
        const old = this.entMap.get(op.id);
        this.entMap.set(op.id, op.map);
        const e = world?.entity(op.id);
        for (const g of this.guests.values()) {
          if (!g.ready) continue;
          const own = g.avatarId === op.id;
          if (own && this.movingFor === g.id) continue; // they moved themselves
          if (own && g.map !== op.map) { this.subscribe(g, op.map); g.out.push({ k: 'op', o: o() }); continue; } // host moved them
          const inNew = g.map === op.map, inOld = old !== undefined && g.map === old;
          if (inNew && inOld) g.out.push({ k: 'op', o: o() });
          else if (inNew && e) g.out.push({ k: 'op', o: { op: 'ent+', map: op.map, ent: entToJson(e) } as unknown as Json });
          else if (!inNew && (inOld || old === undefined)) g.out.push({ k: 'op', o: { op: 'ent-', id: op.id } });
        }
        return;
      }
      default: toMap(op.map);
    }
  }

  /** Authority -> clients signal (the kernel already delivered it locally). */
  signal(id: string, payload: unknown, to?: SignalTarget): void {
    for (const g of this.guests.values()) {
      if (!g.ready) continue;
      if (to?.player !== undefined && to.player !== g.id) continue;
      if (to?.except !== undefined && to.except === g.id) continue;
      if (to?.map !== undefined && g.map !== to.map) continue;
      g.out.push({ k: 'sig', id, p: payload as Json });
    }
  }

  private hookCosmetics(): void {
    const game = this.c.game as unknown as { audio?: SfxHookTarget };
    const audio = game.audio;
    if (audio && typeof audio === 'object') {
      const prev = audio.onPositional;
      const hook = (id: string, o: Record<string, unknown>): void => { try { prev?.(id, o); } finally { this.mirror({ k: 'sfx', id, o: { ...o, mapId: (o.mapId as string | undefined) ?? this.hostMap() } as Json }, o); } };
      audio.onPositional = hook;
      this.unsubs.push(() => { if (audio.onPositional === hook) audio.onPositional = prev; });
    }
    // fx module seam: fxExt(game).onEmit fires for world-positioned emit/text/itemFly on the authority.
    try {
      const u = fxExt(this.c.game).onEmit((msg) => this.mirror({ k: 'fx', m: msg as unknown as Json }, { mapId: msg.mapId }));
      this.unsubs.push(u);
    } catch (e) { this.c.report('net:fx', e); }
  }

  private mirror(msg: HostMsg, o: { mapId?: unknown; local?: unknown }): void {
    if (o.local === true) return;
    const map = typeof o.mapId === 'string' ? o.mapId : this.hostMap();
    for (const g of this.guests.values()) if (g.ready && (map === null || g.map === map)) g.out.push(msg);
  }

  private hostMap(): string | null { return localMapId(this.c.game, this.c.kernel.net.localId); }

  // ------------------------------------------------------------------ per frame
  update(dt: number): void {
    if (this.stopped) return;
    const world = worldOf(this.c.game);
    const now = this.c.now();
    if (world) {
      if (this.motion.size) this.motion.apply(world, now);
      this.ownTimer += dt; this.ownAge += dt;
      if (this.ownTimer >= 1 / OWNER_HZ - 1e-6) { this.ownTimer = 0; this.sendOwn(now); }
      this.entTimer += dt;
      if (this.entTimer >= 1 / AUTHORITY_HZ - 1e-6) { this.entTimer = 0; this.sendAuthorityMotion(now); }
    }
    this.pingTimer += dt;
    if (this.pingTimer >= PING_EVERY) {
      this.pingTimer = 0;
      const n = this.c.wall();
      for (const g of this.ready()) g.out.push({ k: 'pi', n });
      this.updatePeers();
    }
    this.flush();
  }

  private sendOwn(now: number): void {
    const a = localAvatar(this.c.game, this.c.kernel.net.localId);
    if (!a) return;
    const key = `${a.mapId}|${r2(a.x)}|${r2(a.y)}|${a.facing}|${a.anim}`;
    if (key === this.ownKey && this.ownAge < KEEPALIVE_EVERY) return;
    this.ownKey = key; this.ownAge = 0;
    const msg: MotionMsg = { k: 'mv', s: this.c.kernel.net.localId, e: a.id, m: a.mapId, x: r2(a.x), y: r2(a.y), f: a.facing, a: a.anim, t: r2(now) };
    for (const g of this.ready()) if (g.map === a.mapId) g.out.push(msg);
  }

  private sendAuthorityMotion(now: number): void {
    const world = worldOf(this.c.game);
    if (!world) return;
    const maps = new Set<string>();
    for (const g of this.ready()) if (g.map) maps.add(g.map);
    for (const id of maps) {
      const m = loadedMap(world, id);
      if (!m) continue;
      const l: (number | string)[] = [];
      for (const e of m.entities) {
        if (isOwnerMoved(world, e)) continue;
        const x = r2(e.x), y = r2(e.y);
        const key = `${id}|${x}|${y}|${e.facing}|${e.anim}`;
        if (this.lastSent.get(e.id) === key) continue;
        this.lastSent.set(e.id, key);
        l.push(e.id, x, y, e.facing, e.anim);
      }
      if (!l.length) continue;
      const msg: HostMsg = { k: 'ents', m: id, t: r2(now), l };
      for (const g of this.ready()) if (g.map === id) g.out.push(msg);
    }
  }

  private peerList(except?: Guest): PeerWire[] {
    const list: PeerWire[] = [{ id: this.c.kernel.net.localId, name: this.hostName, ping: except?.ping ?? 0 }];
    for (const g of this.ready()) if (g !== except) list.push({ id: g.id!, name: g.name, ping: g.ping });
    return list;
  }

  private updatePeers(): void {
    this.c.kernel.net.setPeers(this.ready().map((g) => ({ id: g.id!, name: g.name, ping: g.ping })));
    for (const g of this.ready()) g.out.push({ k: 'peers', l: this.peerList(g) });
  }

  flush(): void { for (const g of this.guests.values()) this.flushGuest(g); }

  private flushGuest(g: Guest): void {
    if (!g.out.length) return;
    const out = g.out;
    g.out = [];
    try { this.ch.send(g.conn, out); } catch (e) { this.c.report('net:send', e); }
  }
}
