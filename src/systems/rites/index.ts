/**
 * System `rites` — the Nine Lanterns. Shared progress store, the `rites.offer` / `rites.light` actions, behaviours
 * `rite_lantern` / `rite_offering` / `rite_witness`, the offering screen, the Lanterns page, the awakening cutscene
 * (via `cutscenes`), relighting (flags, rewards, `rite:relit`, village mail), the Ninefold Ring and the night
 * apparitions of awakened Wardens. Contract for boon owners: README.md "Boon flags".
 */
import type { CutsceneDef, RitesApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { MailDef, RiteDef } from '@/core/schema/story';
import { TILE, type Json, type PlayerId, type RGB } from '@/core/types';
import type { WorldObject } from '@/core/world';
import { SAMPLE_RITES } from '@/content/rites/_sample';
import { FALLBACK_LOAM } from './fallback';
import { awakeningScene, type AwakenCtx } from './awakening';
import { kindleFlare, registerBehaviours, riteOfObject, riteOfStone } from './behaviours';
import { requireNear } from '@/net/reach';
export { riteOfObject } from './behaviours';
import { registerLanternsPage } from './lanterns-page';
import { findSlot, matches, progressOf, riteComplete, setDone, slotOpen, wantedBy, type RiteProgress, type RitesState } from './logic';
import { registerOfferingScreen } from './offering-screen';
import { grantRewards } from './rewards';
import { registerNightWardens } from './night';
import { WARDENS, wardenOf, type WardenInfo } from './wardens';

export { WARDENS, wardenOf } from './wardens';
export type { RiteProgress, RitesState } from './logic';

export interface OfferArgs {
  rite: string;
  /** Backpack slot of the caller holding the item. */
  slot: number;
  /** Target slot; omitted = first open slot the item fits. */
  offering?: string;
  index?: number;
}
export interface OfferResult { offering: string; index: number; qty: number; slotFull: boolean; setDone: boolean; riteComplete: boolean; reward?: string[] }

interface Session { pending: Record<string, { by: PlayerId; t: number }> }

declare module '@/core/apis' {
  interface RitesApi {
    def(rite: string): RiteDef | undefined;
    /** Real rites in Kindling Song order (dev_* samples excluded unless no real rite exists). */
    list(): RiteDef[];
    state(rite: string): Readonly<RiteProgress> | undefined;
    complete(rite: string): boolean;
    warden(rite: string): WardenInfo | undefined;
    /** Invokers of the actions (UI). */
    offer(a: OfferArgs): Promise<OfferResult>;
    /** Ask to light a complete lantern (plays the awakening for everyone on that map). */
    light(rite: string): Promise<{ ok: boolean }>;
    /** (local) Open the offering screen / the Lanterns page. */
    openOffering(rite: string): void;
    openLanterns(): void;
    /** (local cosmetic) Theatre override of a lantern's look during its awakening, or null. */
    theatre(rite: string): boolean | null;
    /**
     * (local, call in `init`) Replace the generic awakening of one rite with a scene: a cutscene id or def, or a
     * factory given the awakening context (lantern/player positions). The scene must commit
     * `{ do: 'call', id: 'rite.relight', args: { rite } }` itself (the 150 s authority fallback still applies).
     * `null` restores the generic awakening. Played with the scene's own `seen` record (no `noSeen`).
     */
    overrideAwakening(rite: string, scene: string | CutsceneDef | ((c: AwakenCtx) => CutsceneDef) | null): void;
  }
}

export default defineSystem<RitesApi>({
  id: 'rites',
  deps: ['cutscenes'],
  init(game) {
    const g = game as Partial<Game>;
    const store = game.state.shared<RitesState>('rites', () => ({ rites: {} }));
    const session = game.state.shared<Session>('rites.session', () => ({ pending: {} }), { persist: false });
    const theatre = new Map<string, boolean>();
    /** Local awakening overrides (`overrideAwakening`); cosmetic, per client. */
    const overrides = new Map<string, string | CutsceneDef | ((c: AwakenCtx) => CutsceneDef)>();

    // sample data for the dev map / scenarios (debug builds only; never on the Lanterns page)
    if (game.debug.enabled) for (const r of SAMPLE_RITES) if (!game.content.rites.has(r.id)) game.content.rites.define(r);
    // provisional Lantern of Loam until the story's RiteDefs land (see fallback.ts); a content `loam` always wins
    if (!game.content.rites.has('loam')) game.content.rites.define(FALLBACK_LOAM);

    const def = (id: string): RiteDef | undefined => game.content.rites.find(id);
    const prog = (id: string): RiteProgress | undefined => store.value.rites[id];
    const isLit = (id: string): boolean => !!store.value.rites[id]?.lit;
    const real = (): RiteDef[] => {
      const all = game.content.rites.all();
      const order = (r: RiteDef) => { const i = WARDENS.findIndex((w) => w.rite === r.id); return i < 0 ? 99 : i; };
      const nonDev = all.filter((r) => !r.id.startsWith('dev_'));
      return [...(nonDev.length ? nonDev : all)].sort((a, b) => order(a) - order(b));
    };
    const litCount = (): number => Object.entries(store.value.rites).filter(([id, p]) => p.lit && !id.startsWith('dev_')).length;

    // village reaction letters (generated unless content defines them)
    for (const w of WARDENS) {
      const id = `rite.${w.rite}.reaction`;
      if (game.content.mail.has(id)) continue;
      const mail: MailDef = {
        id, from: 'Sister Yew', subject: `${w.lantern} burns`,
        body: `Lune came down from her round at a run last night. In the square, the witness lantern of ${w.name} has kindled ` +
          `itself, ${w.lantern.toLowerCase().replace('lantern of ', 'the ')} light steady as a held breath.\n\nPeople stood about in their ` +
          `slippers saying "light kept" to each other until the kettle boiled.\n\n${w.saying}\n\n- Yew`,
      };
      game.content.mail.define(mail);
    }

    // ---------------------------------------------------------------- authority logic
    const relight = (rite: string, by?: IPlayer, force = false): boolean => {
      const r = def(rite);
      if (isLit(rite) || (!r && !(force && WARDENS.some((w) => w.rite === rite)))) return false;
      if (!force && (!r || !riteComplete(r, prog(rite)))) return false;
      store.update((d) => {
        d.rites[rite] ??= { sets: {} };
        const p = d.rites[rite];
        p.lit = true; p.litDay = game.clock.dayIndex; if (by) p.litBy = by.id;
      });
      session.update((d) => { delete d.pending[rite]; });
      game.flags.set(r?.flag ?? `rite.${rite}`, true);
      game.flags.set(`lantern.${rite}`, true);
      const w = wardenOf(rite, r?.warden);
      if (w && !rite.startsWith('dev_')) for (const f of w.unlocks) game.flags.set(f, true);
      const shown = grantRewards(game, r?.rewards, by, `rite:${rite}`);
      if (by && shown.length) by.notify(`The Warden's thanks: ${shown.join(', ')}`, { kind: 'good' });
      game.events.emit('rite:relit', { rite });
      if (!rite.startsWith('dev_') && game.systems.has('quests')) { try { game.systems.get('quests').sendMail(`rite.${rite}.reaction`); } catch { /* optional */ } }
      notice({ rite, map: r?.location?.map ?? w?.map ?? '' });
      if (litCount() >= 8 && !game.flags.has('cloudgate.open')) game.flags.set('cloudgate.open', true);
      return true;
    };

    const behaviourOf = (o: WorldObject): string | undefined => { try { return game.world.objectDef(o.type).behavior; } catch { return undefined; } };
    const offer = game.net.action('rites.offer', (ctx, a: OfferArgs): OfferResult => {
      const r = a && typeof a.rite === 'string' ? def(a.rite) : undefined;
      if (!r) throw new ActionError('No such lantern.', 'bad_args');
      if (isLit(r.id)) throw new ActionError('This lantern already burns.', 'lit');
      // QA-COOP-09: only at this lantern's offering stone (or the great lantern itself / its spot), never from afar
      if (g.world) {
        const m = ctx.player.mapId;
        requireNear(game, ctx.player, [
          { map: m, object: (o) => behaviourOf(o) === 'rite_offering' && riteOfStone(game, o) === r.id },
          { map: m, object: (o) => behaviourOf(o) === 'rite_lantern' && riteOfObject(game, o) === r.id },
          ...(r.location ? [{ map: r.location.map, spot: r.location.spot }] : []),
        ], 4, `Bring it to the offering stone of the ${r.name}.`);
      }
      const inv = ctx.player.inventory;
      const slot = Math.floor(Number(a.slot));
      const stack = Number.isFinite(slot) ? inv.get(slot) : null;
      if (!stack) throw new ActionError('Nothing to offer.', 'bad_args');
      const idef = game.content.items.find(stack.id);
      const p = prog(r.id);
      let ref: { offering: string; index: number } | null;
      if (a.offering !== undefined && a.index !== undefined) {
        const o = r.offerings.find((x) => x.id === a.offering);
        const i = Math.floor(Number(a.index));
        if (!o || !slotOpen(o, p?.sets[o.id], i)) throw new ActionError('That place is already filled.', 'full');
        if (!matches(o.items[i], stack, idef)) throw new ActionError('The lantern does not want that here.', 'mismatch');
        ref = { offering: o.id, index: i };
      } else {
        ref = findSlot(r, p, stack, idef);
        if (!ref) throw new ActionError('The lantern does not want that.', 'mismatch');
      }
      const o = r.offerings.find((x) => x.id === ref!.offering)!;
      const req = o.items[ref.index];
      const have = p?.sets[o.id]?.slots[String(ref.index)]?.qty ?? 0;
      const qty = Math.min(stack.qty, Math.max(1, req.qty) - have);
      if (qty <= 0) throw new ActionError('That place is already filled.', 'full');
      inv.set(slot, stack.qty - qty > 0 ? { ...stack, qty: stack.qty - qty } : null);
      let setNow = false, riteNow = false;
      store.update((d) => {
        d.rites[r.id] ??= { sets: {} };
        d.rites[r.id].sets[o.id] ??= { slots: {} };
        const sp = d.rites[r.id].sets[o.id];
        const cur = sp.slots[String(ref!.index)];
        sp.slots[String(ref!.index)] = { id: stack.id, qty: (cur?.qty ?? 0) + qty, quality: Math.max(cur?.quality ?? 0, stack.quality ?? 0), by: ctx.player.id };
      });
      const after = prog(r.id);
      const sp = after?.sets[o.id];
      const full = (sp?.slots[String(ref.index)]?.qty ?? 0) >= Math.max(1, req.qty);
      const done = progressOf(r, after);
      // set completion (latched so a set never re-opens)
      let reward: string[] | undefined;
      if (setDone(o, sp) && !sp?.done) {
        setNow = true;
        store.update((d) => { d.rites[r.id].sets[o.id].done = true; });
        reward = grantRewards(game, o.reward ? [o.reward] : [], ctx.player, `rite:${r.id}:${o.id}`);
        ctx.player.notify(`${o.name} is complete.`, { kind: 'good' });
      }
      riteNow = riteComplete(r, prog(r.id));
      game.events.emit('rite:offered', { rite: r.id, offering: o.id, player: ctx.player.id });
      game.debug.log('rites', `offer ${stack.id}x${qty} -> ${r.id}/${o.id}[${ref.index}] (${done.done}/${done.total})`);
      return { offering: o.id, index: ref.index, qty, slotFull: full, setDone: setNow, riteComplete: riteNow, reward };
    });

    const light = game.net.action('rites.light', (ctx, a: { rite: string; uid?: number }) => {
      const r = def(a?.rite);
      if (!r) throw new ActionError('No such lantern.', 'bad_args');
      if (isLit(r.id)) return { ok: false };
      const missing = (r.requires ?? []).filter((id) => !isLit(id));
      if (missing.length) throw new ActionError('The lantern will not take the flame yet. Others must burn first.', 'requires');
      if (!riteComplete(r, prog(r.id))) throw new ActionError('The offerings are not complete.', 'incomplete');
      startAwakening(r, ctx.player, a.uid);
      return { ok: true };
    });

    // ---------------------------------------------------------------- signals (authority -> clients)
    const uiSignal = game.net.signal<{ player: PlayerId; screen: 'offer' | 'lanterns' | 'verse'; rite?: string }>('rites.ui', (m) => {
      if (m.player !== g.player?.id) return;
      if (m.screen === 'offer' && m.rite) api.openOffering(m.rite);
      else if (m.screen === 'lanterns') api.openLanterns();
      else if (m.screen === 'verse' && m.rite) showVerse(m.rite);
    });
    const awakenSignal = game.net.signal<{ rite: string; map: string; x: number; y: number; dy: number; by: PlayerId }>('rites.awaken', (m) => {
      if (!g.player || (g.world?.current?.id ?? g.player.mapId) !== m.map) return;
      playAwakening(m.rite, m.x, m.y, m.dy);
    });
    const noticeSignal = game.net.signal<{ rite: string; map: string }>('rites.notice', (m) => {
      if (!g.player || !g.ui) return;
      const here = (g.world?.current?.id ?? g.player.mapId) === m.map;
      const w = wardenOf(m.rite, def(m.rite)?.warden);
      if (!here && w) g.ui.toast(`Far off, a light catches: the ${w.lantern} burns again.`, { icon: 'ui.icon.lantern', kind: 'good', ms: 6000 });
    });
    const notice = (m: { rite: string; map: string }) => { try { noticeSignal(m); } catch { /* not authority */ } };

    const showVerse = (rite: string) => {
      const w = wardenOf(rite, def(rite)?.warden);
      if (!w || !g.ui) return;
      void g.ui.say({ speaker: w.lantern, text: [`${w.verse[0]}\n${w.verse[1]}`] });
    };

    // ---------------------------------------------------------------- awakening
    const lanternObject = (rite: string, mapId: string, uid?: number): WorldObject | null => {
      const w = g.world;
      if (!w) return null;
      const m = w.map(mapId);
      if (uid !== undefined) { const o = m.object(uid); if (o) return o; }
      return m.objectsOf('rite_lantern').find((o) => riteOfObject(game, o) === rite) ?? null;
    };
    const startAwakening = (r: RiteDef, by: IPlayer, uid?: number) => {
      session.update((d) => { d.pending[r.id] = { by: by.id, t: g.now ?? 0 }; });
      const o = lanternObject(r.id, by.mapId, uid);
      if (!o || !game.systems.has('cutscenes')) { relight(r.id, by); return; }
      const od = game.world.objectDef(o.type);
      const [fw, fh] = od.size ?? [1, 1];
      awakenSignal({ rite: r.id, map: o.mapId, x: (o.tx + fw / 2) * TILE, y: (o.ty + fh) * TILE, dy: od.light?.dy ?? -24, by: by.id }, { map: o.mapId });
    };
    const playAwakening = (rite: string, x: number, y: number, dy: number) => {
      const w0 = wardenOf(rite, def(rite)?.warden);
      const r = def(rite) ?? (w0 ? { id: rite, name: w0.lantern, warden: `${w0.name}, ${w0.animal}`, location: { map: w0.map, spot: w0.spot }, description: '', offerings: [], rewards: [], boon: w0.boonTitle } as RiteDef : undefined);
      const w = w0;
      if (!r || !w || !game.systems.has('cutscenes')) return;
      const e = g.player?.entity;
      const spot = g.world?.current?.spot(`boon.${rite}`);
      const color = (game.world?.objectDef(`struct.lantern_${w.rite}`)?.light?.color ?? w.light) as RGB;
      const actx: AwakenCtx = {
        rite: r, warden: w, x, y, lightDy: dy, px: e?.x ?? x, py: e?.y ?? y + 40, color,
        boon: spot ? { x: spot.tx * TILE + 8, y: spot.ty * TILE + 8 } : null,
        wardenW: g.sprites?.has(w.sheet) ? g.sprites.frame(w.sheet, 0).w : 80,
      };
      const cs = game.systems.get('cutscenes');
      const ov = overrides.get(rite);
      if (ov) {
        const sc = typeof ov === 'function' ? ov(actx) : ov;
        const known = typeof sc !== 'string' || !!cs.get(sc);
        if (known) { void cs.playWith(sc).finally(() => theatre.delete(rite)); return; }
      }
      void cs.playWith(awakeningScene(actx), { noSeen: true }).finally(() => theatre.delete(rite));
    };

    // ---------------------------------------------------------------- cutscene hooks
    if (game.systems.has('cutscenes')) {
      const cs = game.systems.get('cutscenes');
      cs.registerCommitter('rite.relight', (ctx, args) => {
        const rite = args && typeof args === 'object' && !Array.isArray(args) ? String((args as Record<string, Json>).rite ?? '') : '';
        relight(rite, ctx.player);
      });
      cs.defineStep('rite.theatre', (step) => {
        const s = step as { rite?: string; lit?: boolean | null };
        if (!s.rite) return;
        if (s.lit === null || s.lit === undefined) theatre.delete(s.rite); else theatre.set(s.rite, !!s.lit);
      });
    }

    // fallback: if the scene never commits (watcher left / closed the tab), light it anyway
    game.events.onAuthority('player:leave', (e) => {
      for (const [rite, p] of Object.entries(session.value.pending)) if (p.by === e.player) relight(rite);
    });

    // ---------------------------------------------------------------- menu hooks, behaviours, screens
    const api: RitesApi = {
      lit: isLit,
      litCount,
      progress: (rite) => { const r = def(rite); return r ? progressOf(r, prog(rite)) : { done: 0, total: 0 }; },
      def,
      list: real,
      state: prog,
      complete: (rite) => { const r = def(rite); return !!r && riteComplete(r, prog(rite)); },
      warden: (rite) => wardenOf(rite, def(rite)?.warden),
      offer: (a) => offer(a),
      light: (rite) => light({ rite }),
      openOffering: (rite) => { if (g.ui && def(rite)) void g.ui.open('rites.offer', { rite }); },
      openLanterns: () => {
        if (game.systems.has('menu')) { try { game.systems.get('menu').open('lanterns'); return; } catch { /* fall through */ } }
        if (g.ui) void g.ui.open('rites.lanterns');
      },
      theatre: (rite) => (theatre.has(rite) ? theatre.get(rite)! : null),
      overrideAwakening: (rite, scene) => { if (scene) overrides.set(rite, scene); else overrides.delete(rite); },
    };

    if (g.world) registerBehaviours(game, api, { ui: uiSignal, relight, light: (r, by, uid) => startAwakening(r, by, uid) });
    if (g.ui) { registerOfferingScreen(game, api, store); registerLanternsPage(game, api); }
    if (g.world) registerNightWardens(game, api);

    // every client: when a lantern becomes lit (replicated store), its lanterns flare where you stand
    let litSeen = new Set<string>();
    game.events.on('game:ready', () => { litSeen = new Set(Object.keys(store.value.rites).filter((id) => store.value.rites[id].lit)); });
    store.onChange((v) => {
      for (const [id, p] of Object.entries(v.rites)) if (p.lit && !litSeen.has(id)) { litSeen.add(id); kindleFlare(game, id); }
    });

    game.events.on('game:ready', () => {
      if (!game.systems.has('menu')) return;
      const menu = game.systems.get('menu');
      try {
        menu.addItemInfo((stack, idef) => {
          const want = wantedBy(real(), store.value, stack, idef);
          return want.length ? `{c:spirit.2}Wanted for the ${want.map((r) => r.name).join(', ')}{/c}` : null;
        });
      } catch { /* optional */ }
    }, { once: true });

    // ---------------------------------------------------------------- debug
    game.debug.command('rite', 'rite <id> [fill|light|reset|status|play] - lantern rites', (args) => {
      const [id, cmd = 'status'] = args;
      if (!id) return real().map((r) => `${r.id} ${isLit(r.id) ? 'LIT' : `${progressOf(r, prog(r.id)).done}/${r.offerings.length}`}`).join('\n');
      const r = def(id);
      if (cmd === 'play') {
        // stage the scene at the first great lantern on this map (else in front of the player)
        const m = g.world?.current, e = game.player.entity;
        const o = m?.objectsOf('rite_lantern')[0];
        if (o && m) { const od = game.world.objectDef(o.type); const [fw, fh] = od.size ?? [1, 1]; playAwakening(id, (o.tx + fw / 2) * TILE, (o.ty + fh) * TILE, od.light?.dy ?? -24); }
        else playAwakening(id, e.x, e.y - 30, -24);
        return `playing the awakening of ${id}`;
      }
      if (!r && cmd === 'light') return relight(id, game.player, true) ? `${id} relit (no RiteDef)` : `unknown rite ${id}`;
      if (!r) return `unknown rite ${id}`;
      if (cmd === 'fill') {
        store.update((d) => {
          d.rites[id] ??= { sets: {} };
          const p = d.rites[id];
          for (const o of r.offerings) {
            p.sets[o.id] ??= { slots: {} };
            const sp = p.sets[o.id];
            o.items.forEach((it, i) => { sp.slots[String(i)] = { id: it.id ?? `tag:${it.tag}`, qty: Math.max(1, it.qty), quality: it.quality ?? 0, by: game.player?.id ?? 'dev' }; });
            sp.done = true;
          }
        });
        return `${id}: all offerings filled`;
      }
      if (cmd === 'light') return relight(id, game.player, true) ? `${id} relit` : `${id} not relit`;
      if (cmd === 'reset') { store.update((d) => { delete d.rites[id]; }); game.flags.set(r.flag ?? `rite.${id}`, false); game.flags.set(`lantern.${id}`, false); return `${id} reset`; }
      return JSON.stringify({ ...progressOf(r, prog(id)), lit: isLit(id), state: prog(id) ?? null });
    });

    // authority fallback: a pending awakening that never committed lights after 150 s
    (api as unknown as { _simulate: () => void })._simulate = () => {
      const pend = session.value.pending;
      for (const rite of Object.keys(pend)) {
        if ((g.now ?? 0) - pend[rite].t <= 150) continue;
        game.debug.log('rites', `awakening of ${rite} timed out; lighting`);
        const by = game.players?.get(pend[rite].by);
        session.update((d) => { delete d.pending[rite]; });
        relight(rite, by);
      }
    };
    return api;
  },
  simulate(_dt, game) {
    (game.systems.get('rites') as unknown as { _simulate?: () => void })._simulate?.();
  },
});
