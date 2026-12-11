/**
 * System `almanac` — the shared collection log (goods pages, fish records, dishes, bestiary, lore, villagers,
 * calendar, records), milestone rewards by mail, and Dorian's Archive (behaviour `display_case`, donations, sets).
 * Every standard gameplay event feeds it (authority). See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { MailDef, Reward } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import { archiveProgress, registerArchive } from './archive';
import { GOODS_PAGES, MILESTONE_REWARDS } from './data';
import { completion, isDonatable, newMilestones, pageItems, pageOf } from './logic';
import type { AlmanacApi, AlmanacState, ArchiveState, DiscoverKind, RecordsState } from './types';
import { registerAlmanacScreens } from './ui-screens';
import { registerAlmanacTab } from './ui-tab';

export * from './types';
export { GOODS_PAGES, MILESTONE_REWARDS, ARCHIVE_REWARDS } from './data';
export { pageOf, pageItems, completion, bestiaryTier, isDonatable } from './logic';

const pidOf = (p: IPlayer | PlayerId): PlayerId => (typeof p === 'string' ? p : p.id);
const once = new WeakMap<Game, { tab: boolean; info: boolean }>();
const internals = new WeakMap<Game, { api: AlmanacApi; screens: ReturnType<typeof registerAlmanacScreens> | null; ids: (page: string) => string[] }>();

export default defineSystem<AlmanacApi>({
  id: 'almanac',
  init(game) {
    const alm = game.state.shared<AlmanacState>('almanac', () => ({ goods: {}, fish: {}, cooked: {}, monsters: {}, lore: {}, milestones: {} }), { version: 1 });
    const rec = game.state.perPlayer<RecordsState>('almanac.rec', () => ({ c: {}, deepest: 0 }), { version: 1, public: true });
    const arc = game.state.shared<ArchiveState>('archive', () => ({ donated: {}, sets: {}, cabinet: {}, first: -1 }), { version: 1 });
    const auth = () => game.net.isAuthority;
    const day = () => game.clock.dayIndex;
    const itemDef = (id: string) => game.content.items.find(id);
    const pageCache = new Map<string, string[]>();
    let pageCacheN = -1;
    const ids = (page: string): string[] => {
      const all = game.content.items.all();
      if (all.length !== pageCacheN) { pageCache.clear(); pageCacheN = all.length; }
      let v = pageCache.get(page);
      if (!v) { v = pageItems(all, page); pageCache.set(page, v); }
      return v;
    };

    const bump = (p: IPlayer | PlayerId, key: string, n = 1): void => {
      if (!auth() || !(n > 0)) return;
      try { const s = rec.of(pidOf(p)); s.patch(['c', key], (s.value.c[key] ?? 0) + n); } catch { /* unknown player */ }
    };

    // ---------------------------------------------------------------- milestones
    const mailFor = (page: string, pct: number, rewards: Reward[]): MailDef => {
      const title = GOODS_PAGES.find((x) => x.id === page)?.title ?? page;
      const body = pct >= 100
        ? `Every entry on the ${title} page is filled in, every one of them in your own hand. I have never seen it done.\n\nThe Archive keeps a small fund for exactly this kind of diligence. Enclosed, with my admiration.\n\n- Dorian`
        : `Word reaches the Archive that your almanac's ${title} page is ${pct}% complete. Splendid! Collections like yours are how a village remembers itself.\n\nA small something from the Archive's fund is enclosed. Keep going.\n\n- Dorian`;
      return { id: `almanac.milestone.${page}.${pct}`, from: 'Dorian', subject: `${title}: ${pct}% of the almanac`, body, attachments: rewards };
    };
    const grantDirect = (p: IPlayer | undefined, rewards: Reward[]): void => {
      for (const r of rewards) {
        if (r.type === 'money') game.wallet?.add(r.amount, 'almanac');
        else if (r.type === 'item' && p && itemDef(r.id)) p.give(r.id, r.qty ?? 1, { source: 'almanac' });
      }
    };
    const checkMilestones = (page: string, by?: IPlayer): void => {
      if (!auth()) return;
      const c = completion(ids(page), (id) => !!alm.value.goods[id]);
      for (const t of newMilestones(c.pct, (t) => alm.value.milestones[`${page}:${t}`] !== undefined)) {
        alm.patch(['milestones', `${page}:${t}`], day());
        const rewards = (MILESTONE_REWARDS[page]?.[t] ?? []).filter((r) => r.type !== 'item' || !!itemDef(r.id));
        const mail = mailFor(page, t, rewards);
        game.events.emit('almanac:milestone', { page, pct: t });
        if (game.systems.has('quests')) {
          try {
            if (!game.content.mail.has(mail.id)) game.content.mail.define(mail);
            game.systems.get('quests').sendMail(mail.id);
          } catch (e) { game.debug.log('almanac', 'milestone mail failed', e); grantDirect(by, rewards); }
        } else grantDirect(by, rewards);
        for (const p of game.players?.all() ?? []) {
          try { p.notify(`Almanac: ${GOODS_PAGES.find((x) => x.id === page)?.title ?? page} ${t}% complete! A letter will follow.`, { kind: 'good', icon: 'ui.icon.almanac' }); } catch { /* */ }
        }
      }
    };

    // ---------------------------------------------------------------- discovery (authority)
    const discover: AlmanacApi['discover'] = (p, kind, id, info = {}) => {
      if (!auth() || !id) return;
      const pid = pidOf(p);
      const qty = info.qty === 0 ? 0 : Math.max(1, Math.floor(info.qty ?? 1));
      if (kind === 'monster') { alm.patch(['monsters', id], (alm.value.monsters[id] ?? 0) + Math.max(1, qty)); return; }
      if (kind === 'lore') {
        if (alm.value.lore[id] || !game.content.lore.has(id)) return;
        alm.patch(['lore', id], { by: pid, d: day() });
        return;
      }
      if (kind === 'dish') alm.patch(['cooked', id], (alm.value.cooked[id] ?? 0) + Math.max(1, qty));
      if (kind === 'fish') {
        const cur = alm.value.fish[id];
        const size = Number(info.size ?? 0) || 0;
        if (!cur) alm.patch(['fish', id], { n: 1, max: size, map: info.map ?? '', season: game.clock.season, t: game.clock.minutes, d: day() });
        else alm.update((d) => { const f = d.fish[id]!; f.n += 1; if (size > f.max) f.max = size; });
      }
      // every kind that names an item counts toward its goods page
      const def = itemDef(id);
      const page = pageOf(def);
      if (!page) return;
      const g = alm.value.goods[id];
      if (g) alm.patch(['goods', id, 'n'], g.n + qty);
      else {
        alm.patch(['goods', id], { n: qty, d: day(), by: pid });
        game.events.emit('almanac:new', { player: pid, item: id, page });
        checkMilestones(page, game.players?.get(pid));
      }
    };

    const ev = game.events;
    ev.onAuthority('item:gain', (e) => { if (e.stack?.id && e.source !== 'almanac-skip') discover(e.player, 'item', e.stack.id, { qty: e.stack.qty }); }, -50);
    ev.onAuthority('crop:harvested', (e) => bump(e.player, 'crops', e.qty), -50);
    ev.onAuthority('fish:caught', (e) => { discover(e.player, 'fish', e.fish, { size: e.size, map: e.mapId, qty: 0 }); bump(e.player, 'fish'); if (e.legendary) bump(e.player, 'legendary'); }, -50);
    ev.onAuthority('forage:picked', (e) => { discover(e.player, 'item', e.item, { qty: 0 }); bump(e.player, 'forage'); }, -50);
    ev.onAuthority('item:crafted', (e) => {
      if (e.kind === 'cook' || e.kind === 'brew') { discover(e.player, 'dish', e.item, { qty: e.qty }); bump(e.player, 'cooked', e.qty); }
      else bump(e.player, 'crafted', e.qty);
    }, -50);
    ev.onAuthority('item:shipped', (e) => { if (!alm.value.goods[e.item]) discover(game.net.localId, 'item', e.item, { qty: 0 }); }, -50);
    ev.onAuthority('monster:slain', (e) => { discover(e.player, 'monster', e.monster); bump(e.player, 'slain'); }, -50);
    ev.onAuthority('npc:gifted', (e) => bump(e.player, 'gifts'), -50);
    ev.onAuthority('npc:talked', (e) => bump(e.player, 'talks'), -50);
    ev.onAuthority('lore:found', (e) => { discover(e.player, 'lore', e.lore); bump(e.player, 'lore'); }, -50);
    ev.onAuthority('node:broken', (e) => bump(e.player, 'rocks'), -50);
    ev.onAuthority('tree:felled', (e) => bump(e.player, 'trees'), -50);
    ev.onAuthority('item:sold', (e) => bump(e.player, 'sold', e.qty), -50);
    ev.onAuthority('floor:reached', (e) => {
      try { const s = rec.of(e.player); if (e.floor > s.value.deepest) s.patch(['deepest'], e.floor); } catch { /* */ }
    }, -50);
    ev.onAuthority('day:start', () => { for (const p of game.players?.all() ?? []) bump(p, 'days'); }, -50);
    ev.onAuthority('critter:caught', (e) => { discover(e.player, 'critter', e.item, { qty: 0 }); bump(e.player, 'critters'); }, -50);

    // ---------------------------------------------------------------- the Archive
    const archive = registerArchive(game, arc, {
      discover: (p, id) => discover(p, 'item', id, { qty: 0 }),
      markLore: (p, id) => { game.events.emit('lore:found', { player: p.id, lore: id }); },
    });

    game.conditions.register('archive.count_at_least', (args) => archiveProgress(game, arc.value).donated >= Number(args ?? 0));
    game.conditions.register('archive.donated', (args) => !!arc.value.donated[String(args ?? '')]);
    game.conditions.register('archive.set_done', (args) => !!arc.value.sets[String(args ?? '')]);
    game.conditions.register('almanac.has', (args) => {
      const a = (args ?? {}) as { kind?: DiscoverKind; id?: string };
      return api.has(a.kind ?? 'item', String(a.id ?? ''));
    });
    game.conditions.register('almanac.pct_at_least', (args) => {
      const a = (args ?? {}) as { page?: string; pct?: number };
      return api.completion(a.page).pct >= Number(a.pct ?? 0);
    });

    // ---------------------------------------------------------------- API
    const has = (kind: DiscoverKind, id: string): boolean => {
      const s = alm.value;
      switch (kind) {
        case 'monster': return (s.monsters[id] ?? 0) > 0;
        case 'lore': return !!s.lore[id];
        case 'dish': return (s.cooked[id] ?? 0) > 0;
        case 'fish': return !!s.fish[id] || !!s.goods[id];
        default: return !!s.goods[id];
      }
    };
    const screens = game.ui ? registerAlmanacScreens(game, () => api, alm, arc, ids) : null;
    const api: AlmanacApi = {
      discover,
      has,
      count: (kind, id) => {
        const s = alm.value;
        if (kind === 'monster') return s.monsters[id] ?? 0;
        if (kind === 'dish') return s.cooked[id] ?? 0;
        if (kind === 'fish') return s.fish[id]?.n ?? 0;
        if (kind === 'lore') return s.lore[id] ? 1 : 0;
        return s.goods[id]?.n ?? 0;
      },
      completion: (page) => {
        const list = page ? ids(page) : GOODS_PAGES.flatMap((p) => ids(p.id));
        return completion(list, (id) => !!alm.value.goods[id]);
      },
      archiveProgress: () => archive.progress(),
      isDonated: (id) => archive.donated(id),
      wanted: (id) => archive.wanted(id),
      record: (p, key) => { try { const v = rec.of(pidOf(p)).value; return key === 'deepest' ? v.deepest : v.c[key] ?? 0; } catch { return 0; } },
      open: (page, opts) => {
        screens?.goto(page, opts);
        if (game.systems.has('menu')) game.systems.get('menu').open('almanac');
        else screens?.openStandalone();
      },
      read: (lore) => { void game.ui?.open('almanac.read', { lore }); },
      openDonate: () => { void game.ui?.open('archive.donate'); },
      donate: (slot) => archive.donate({ slot }),
    };
    internals.set(game, { api, screens, ids });

    game.debug.command('almanac', 'almanac [fill <page>|pct|lore <id>] - almanac state', (args) => {
      if (args[0] === 'fill' && args[1]) { for (const id of ids(args[1]).slice(0, Number(args[2] ?? 999))) discover(game.net.localId, 'item', id, { qty: 1 }); return api.completion(args[1]); }
      if (args[0] === 'lore' && args[1]) { discover(game.net.localId, 'lore', args[1]); return 'ok'; }
      return GOODS_PAGES.map((p) => `${p.id} ${api.completion(p.id).pct}%`).join(', ');
    });
    game.debug.command('archive', 'archive [give|fill <n>] - give donatables / fill n cases', (args) => {
      const items = game.content.items.all().filter((d) => isDonatable(d));
      const relicsFirst = items.filter((d) => d.tags?.includes('relic'));
      // spread across sets: every other relic first, then the rest, then minerals
      const all = [...relicsFirst.filter((_, i) => i % 2 === 0), ...relicsFirst.filter((_, i) => i % 2 === 1), ...items.filter((d) => !d.tags?.includes('relic'))];
      if (args[0] === 'fill') {
        const n = Number(args[1] ?? 10);
        for (const d of all.slice(0, n)) {
          if (arc.value.donated[d.id]) continue;
          game.player.give(d.id, 1, { silent: true });
          const slot = game.player.inventory.slots.findIndex((s) => s?.id === d.id);
          try { archive.donateFrom(game.player, slot, true); } catch (e) { game.debug.log('almanac', String(e)); }
        }
        return `${n} donated`;
      }
      for (const d of all.slice(0, Number(args[1] ?? 6))) game.player.give(d.id, 1);
      return 'given';
    });
    return api;
  },

  start(game) {
    const st = once.get(game) ?? { tab: false, info: false };
    once.set(game, st);
    const it = internals.get(game);
    if (!it || !game.systems.has('menu')) return;
    const menu = game.systems.get('menu');
    if (!st.info) {
      st.info = true;
      menu.addItemInfo((stack, def) => {
        if (it.api.wanted(stack.id)) return '{c:amber.1}Not yet in the Archive{/c}';
        if (pageOf(def) && !it.api.has('item', stack.id)) return '{c:moss.1}New to the almanac{/c}';
        return null;
      });
    }
    if (!st.tab && it.screens) { try { registerAlmanacTab(game, it.api, it.screens, it.ids); st.tab = true; } catch (e) { game.debug.log('almanac', 'tab failed', e); } }
  },
});

declare module '@/core/events' {
  interface GameEvents {
    /** First time anybody obtained an item that belongs on an almanac page (authority). */
    'almanac:new': { player: PlayerId; item: string; page: string };
    /** An almanac page crossed a completion milestone (authority). */
    'almanac:milestone': { page: string; pct: number };
  }
}
