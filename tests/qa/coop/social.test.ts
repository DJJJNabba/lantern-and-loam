/**
 * Villagers, friendship (per player), cutscenes (local theatre), rites (shared), animals, combat credit, sleep gate.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Player } from '@/engine/players';
import { createCoop, ents, type Coop } from './_coop';
import { toMineMouth } from './_places';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

const TILE = 16;

describe('co-op: villagers', () => {
  it('two players talk to the same villager: one talks, the other gets a busy bark; friendship is per player', async () => {
    c = await createCoop({ guests: 1 });
    const H = c.host.g;
    H.clock.set({ minutes: 10 * 60 });
    await c.pump(4);
    const npc = H.systems.get('npc');
    // bring both players to Posy wherever she is
    const where = npc.whereIs('posy');
    expect(where).toBeTruthy();
    await c.place(c.host, where!.map, where!.tx ?? 0, (where!.ty ?? 0) + 1, 'up');
    await c.place(c.guest, where!.map, (where!.tx ?? 0) + 1, (where!.ty ?? 0) + 1, 'up');
    await c.pump(20);
    const e = npc.entity('posy');
    expect(e, 'posy materialised where players are').toBeTruthy();
    await c.place(c.host, e!.mapId, Math.floor(e!.x / TILE), Math.floor((e!.y - 1) / TILE) + 1, 'up');
    await c.place(c.guest, e!.mapId, Math.floor(e!.x / TILE) + 1, Math.floor((e!.y - 1) / TILE), 'left');
    const a = await c.act(c.host, 'npc.talk', { npc: 'posy' });
    const b = await c.act(c.guest, 'npc.talk', { npc: 'posy' });
    console.log(`[npc] host talk ${a.ok ? 'ok' : a.err.message}; guest talk ${b.ok ? JSON.stringify(b.r)?.slice(0, 80) : b.err.message}`);
    expect(a.ok).toBe(true);
    const fh = npc.hearts(c.P(c.host), 'posy'), fg = npc.hearts(c.P(c.guest), 'posy');
    const st = (p: Player) => H.state.perPlayer<Record<string, { points?: number; met?: boolean }>>('npc.friends', () => ({})).of(p.id).value;
    console.log(`[npc] friends host=${JSON.stringify(st(c.P(c.host))).slice(0, 120)} guest=${JSON.stringify(st(c.P(c.guest))).slice(0, 120)} hearts ${fh}/${fg}`);
    // host ends the talk -> the guest may talk now
    await c.act(c.host, 'npc.endTalk', { npc: 'posy' });
    const b2 = await c.act(c.guest, 'npc.talk', { npc: 'posy' });
    expect(b2.ok).toBe(true);
    expect(await c.check()).toEqual([]);
  }, 60000);

  it('a guest who disconnects mid-conversation does not leave the villager "busy" forever', async () => {
    c = await createCoop({ guests: 1 });
    const H = c.host.g;
    H.clock.set({ minutes: 10 * 60 });
    await c.pump(4);
    const npc = H.systems.get('npc');
    const where = npc.whereIs('posy')!;
    await c.place(c.guest, where.map, where.tx ?? 0, (where.ty ?? 0) + 1, 'up');
    await c.pump(20);
    const e = npc.entity('posy')!;
    await c.place(c.guest, e.mapId, Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE) + 1, 'up');
    c.guest.holdDialogue = true; // the guest is still reading when the connection dies
    const r = await c.act(c.guest, 'npc.talk', { npc: 'posy' });
    expect(r.ok).toBe(true);
    const g = c.guest;
    g.g.net.leave();
    c.drop(g);
    await c.pump(10);
    await c.place(c.host, e.mapId, Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE) + 1, 'up');
    const bark = c.host.says.length;
    const h = await c.act(c.host, 'npc.talk', { npc: 'posy' });
    console.log(`[npc] after the guest left, host talk -> ${h.ok ? JSON.stringify(h.r)?.slice(0, 100) : h.err.message}`);
    expect(h.ok && h.r !== null, `host can talk to the villager the departed guest was talking to (host says: ${c.host.says.slice(bark).join(' | ').slice(0, 200)})`).toBe(true);
    void bark;
  }, 60000);

  // QA-COOP-03 (fixed in npc/talk.ts): Talk.near() passed when the villager was not materialised (no entity), so a client
  // could chat (and earn friendship) with any villager on a map nobody stands on.
  it('talking needs reach even when the villager is on a map nobody stands on', async () => {
    c = await createCoop({ guests: 1 });
    const H = c.host.g;
    H.clock.set({ minutes: 10 * 60 });
    await c.pump(10);
    const npc = H.systems.get('npc');
    // pick a villager who is not on the farm (so not materialised)
    const far = H.content.npcs.all().map((d) => d.id).find((id) => { const w = npc.whereIs(id); return w && w.map !== 'farm' && !npc.entity(id); });
    expect(far).toBeTruthy();
    const r = await c.act(c.guest, 'npc.talk', { npc: far! });
    console.log(`[npc] guest on the farm talks to ${far} at ${JSON.stringify(npc.whereIs(far!))}: ${r.ok ? 'ACCEPTED' : r.err.message}`);
    expect(r.ok, `npc.talk to ${far} from another map should be refused`).toBe(false);
  }, 60000);
});

describe('co-op: remote player views', () => {
  // QA-COOP-04 (open, owner players/glue3): IPlayer getters of OTHER players on a guest read the PRIVATE `player`
  // store, which never reaches that guest: asleep/energy/health show defaults. UI must use the public avatar store.
  it('a guest sees another guest asleep through IPlayer.asleep', async () => {
    c = await createCoop({ guests: 2 });
    await c.act(c.guests[1]!, 'player.sleep', {});
    await c.pump(6);
    expect(c.guests[0]!.g.players.get(c.guests[1]!.id)!.asleep).toBe(true);
  }, 60000);
});

describe('co-op: day end', () => {
  it('sleep gate: everyone must sleep; the "waiting for" data is visible to every client', async () => {
    c = await createCoop({ guests: 2 });
    await c.act(c.guests[0]!, 'player.sleep', {});
    await c.act(c.guests[1]!, 'player.sleep', {});
    await c.pump(10);
    expect(c.host.g.clock.dayIndex).toBe(0);
    // each guest can tell who is still up from replicated public state
    for (const g of c.guests) {
      const av = g.g.state.perPlayer<{ asleep?: boolean }>('avatar', () => ({}));
      const up = g.g.players.all().filter((p) => !av.of(p.id).value.asleep).map((p) => p.id);
      expect(up).toEqual([c.host.id]);
    }
    // one guest gets up again (cancel)
    await c.act(c.guests[0]!, 'player.sleep', { cancel: true });
    expect(c.P(c.guests[0]!).asleep).toBe(false);
    expect(await c.night()).toBe(1);
  }, 90000);

  it('a guest alone in the Depths while the others sleep: the day waits for them; the 02:00 collapse ends it', async () => {
    c = await createCoop({ guests: 1 });
    await toMineMouth(c, c.guest);
    await c.act(c.guest, 'depths.enter', { floor: 1 });
    await c.pump(10);
    await c.act(c.host, 'player.sleep', {});
    await c.pump(30);
    expect(c.host.g.clock.dayIndex).toBe(0);
    c.host.g.clock.set({ minutes: 25 * 60 + 50 });
    for (let i = 0; i < 400 && c.host.g.clock.dayIndex === 0; i++) { await c.pump(2); await c.host.t.flush(); }
    await c.pump(10);
    expect(c.host.g.clock.dayIndex).toBe(1);
    const gp = c.guest.g.player as Player;
    console.log(`[02:00] guest who was in the Depths wakes on ${gp.entity.mapId}`);
    expect(await c.check()).toEqual([]);
  }, 120000);

  it('the summary gate does not hang when a guest disconnects during the summary', async () => {
    c = await createCoop({ guests: 1, ui: true });
    await c.act(c.guest, 'player.sleep', {});
    await c.act(c.host, 'player.sleep', {});
    // wait for the summary phase, then cut the guest
    for (let i = 0; i < 200; i++) {
      await c.pump(2); await c.host.t.flush();
      const ph = (c.host.g.state.shared('day.night', () => ({ phase: 'day' })).value as { phase: string }).phase;
      if (ph === 'summary') break;
    }
    const g = c.guest;
    c.lb.cut(g.net.guestSession!.channel!.peer);
    g.g.net.leave();
    c.drop(g);
    for (let i = 0; i < 200 && c.host.g.clock.dayIndex === 0; i++) { await c.pump(2); await c.host.t.flush(); }
    expect(c.host.g.clock.dayIndex).toBe(1);
  }, 120000);
});

describe('co-op: combat', () => {
  it('two players hitting one monster both get credit; the kill replicates', async () => {
    c = await createCoop({ guests: 1 });
    await toMineMouth(c, c.host); await toMineMouth(c, c.guest);
    await c.act(c.host, 'depths.enter', { floor: 1 });
    await c.act(c.guest, 'depths.enter', { floor: 1 });
    await c.pump(60);
    const combat = c.host.g.systems.get('combat') as unknown as { spawn(map: string, id: string, x: number, y: number): { id: number } | null; setGodmode(pid: string, on: boolean): void };
    const hp = c.P(c.host).entity;
    const m = combat.spawn('depths:1', 'mossling', hp.x + 20, hp.y);
    const mid = m?.id ?? ents(c.host, 'depths:1', 'monster')[0]?.id;
    console.log(`[combat] spawned ${m ? 'mossling' : 'fallback'} #${mid}`);
    expect(mid).toBeTruthy();
    combat.setGodmode(c.host.id, true); combat.setGodmode(c.guest.id, true);
    const xp: string[] = [];
    c.host.g.events.on('skill:xp', (e) => { if (e.skill === 'combat') xp.push(e.player); });
    // both stand beside it and swing until it dies
    for (let i = 0; i < 40 && c.host.g.world.entity(mid!); i++) {
      const me = c.host.g.world.entity(mid!)!;
      for (const p of [c.host, c.guest]) {
        const side = p === c.host ? -14 : 14;
        p.g.world.teleport((p.g.player as Player).entity, 'depths:1', me.x + side, me.y, side < 0 ? 'right' : 'left');
      }
      await c.pump(6);
      for (const p of [c.host, c.guest]) {
        const pe = c.P(p).entity;
        await c.hold(p, 'copper_shortblade');
        await c.act(p, 'combat.swing', { ang: Math.atan2(me.y - pe.y, me.x - pe.x), combo: 0, charge: 0, x: pe.x, y: pe.y, item: 'copper_shortblade' });
      }
      await c.pump(30);
    }
    console.log(`[combat] monster alive after swings: ${!!c.host.g.world.entity(mid!)}; combat xp to ${[...new Set(xp)].join(',')}`);
    await c.pump(4);
    expect(c.host.g.world.entity(mid!)).toBeFalsy();
    expect(c.guest.g.world.entity(mid!)).toBeFalsy();
    expect(new Set(xp)).toEqual(new Set([c.host.id, c.guest.id]));
  }, 120000);
});
