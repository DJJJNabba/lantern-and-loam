/**
 * Dorian's Archive: behaviour `display_case` (30 cases in int.archive, state `{ set, relic, slot }`), the donation
 * desk (interact with Dorian's `furn.desk`, or any empty case while holding a donatable item), action
 * `archive.donate`, first-donation / set / mineral-cabinet rewards, flags `archive.donated.<id>` and
 * `archive.set.<id>`, Dorian's friendship, and the two local screens (`archive.donate`, `archive.case`).
 */
import type { Game } from '@/core/game';
import { ActionError, type Store } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema';
import type { PlayerId } from '@/core/types';
import type { ObjectView, UseCtx, WorldObject } from '@/core/world';
import { ARCHIVE_SETS } from '@/content/items/depths_relics';
import { ARCHIVE_REWARDS, ARCHIVIST, DORIAN_POINTS, FIRST_DONATION, MINERAL_REWARDS, type ArchiveReward } from './data';
import { isArchiveMineral, isDonatable, isRelic, relicSet } from './logic';
import type { ArchiveProgress, ArchiveState } from './types';

export const ARCHIVE_MAP = 'int.archive';

export interface DonateResult { item: string; set: string | null; setDone: boolean; lines: string[] }

export function archiveProgress(game: Game, s: Readonly<ArchiveState>): ArchiveProgress {
  const items = game.content.items.all();
  const relics = items.filter(isRelic);
  const minerals = items.filter((d) => !isRelic(d) && isArchiveMineral(d));
  const has = (id: string) => !!s.donated[id];
  const sets = ARCHIVE_SETS.map((st) => {
    const ids = relics.filter((d) => relicSet(d) === st.id).map((d) => d.id);
    const have = ids.filter(has).length;
    return { id: st.id, name: st.name, blurb: st.blurb, have, total: ids.length, done: ids.length > 0 && have === ids.length, relics: ids };
  });
  const r = relics.filter((d) => has(d.id)).length, m = minerals.filter((d) => has(d.id)).length;
  return { donated: r + m, total: relics.length + minerals.length, relics: r, relicTotal: relics.length, minerals: m, mineralTotal: minerals.length, sets };
}

export function registerArchive(game: Game, store: Store<ArchiveState>, hooks: {
  discover(p: IPlayer, id: string): void;
  markLore(p: IPlayer, id: string): void;
}) {
  const item = (id: string): ItemDef | undefined => game.content.items.find(id);
  const donated = (id: string): boolean => !!store.value.donated[id];
  const wanted = (id: string): boolean => isDonatable(item(id)) && !donated(id);

  /** (authority) Pay out an Archive reward; returns human-readable lines. */
  const pay = (r: ArchiveReward, donor: IPlayer, key: string): string[] => {
    const out: string[] = [];
    if (r.money) { game.wallet?.add(r.money, `archive:${key}`); out.push(`${r.money} chimes`); }
    const rec = r.recipe?.find((id) => game.content.recipes.has(id));
    if (rec && game.systems.has('crafting')) {
      const c = game.systems.get('crafting');
      for (const p of game.players?.all() ?? [donor]) { try { c.learn(p, rec); } catch { /* */ } }
      out.push(`recipe: ${item(game.content.recipes.find(rec)!.output.id)?.name ?? rec}`);
    }
    const it = r.item?.find(([id]) => !!item(id));
    if (it && !(rec && it[0] === game.content.recipes.find(rec)?.output.id)) { donor.give(it[0], it[1], { source: `archive:${key}` }); out.push(`${it[1]} × ${item(it[0])!.name}`); }
    for (const l of r.lore ?? []) if (game.content.lore.has(l)) { hooks.markLore(donor, l); out.push(`“${game.content.lore.find(l)!.title}”`); }
    if (r.flag) game.flags.set(r.flag, true);
    return out;
  };

  const caseFor = (id: string): { map: ReturnType<Game['world']['map']>; obj: WorldObject } | null => {
    try {
      if (!game.world || !game.content.maps.has(ARCHIVE_MAP)) return null;
      const map = game.world.map(ARCHIVE_MAP);
      const obj = map.objectsOf('display_case').find((o) => o.state.relic === id);
      return obj ? { map, obj } : null;
    } catch { return null; }
  };

  /** (authority) Donate one unit from a backpack slot. */
  const donateFrom = (p: IPlayer, slot: number, quiet = false): DonateResult => {
    const stack = p.inventory.get(slot);
    if (!stack) throw new ActionError('Nothing to donate.', 'bad_args');
    const def = item(stack.id);
    if (!isDonatable(def)) throw new ActionError('Dorian shakes his head kindly: that belongs in a kitchen, not a museum.', 'refused');
    if (donated(stack.id)) throw new ActionError('The Archive already holds one of those.', 'duplicate');
    p.inventory.set(slot, stack.qty > 1 ? { ...stack, qty: stack.qty - 1 } : null);
    const day = game.clock.dayIndex;
    const firstEver = Object.keys(store.value.donated).length === 0;
    store.update((d) => { d.donated[stack.id] = { by: p.id, d: day }; if (firstEver) d.first = day; });
    game.flags.set(`archive.donated.${stack.id}`, true);
    hooks.discover(p, stack.id);
    const c = caseFor(stack.id);
    if (c) c.map.patchObject(c.obj, { filled: true, by: p.id });
    if (game.systems.has('npc')) { try { game.systems.get('npc').addFriendship(p, ARCHIVIST, DORIAN_POINTS, 'archive'); } catch { /* */ } }
    const lines: string[] = [];
    if (firstEver) { const got = pay(FIRST_DONATION, p, 'first'); lines.push(`${FIRST_DONATION.line}${got.length ? ` {c:amber.1}(${got.join(', ')}){/c}` : ''}`); }
    // set completion (latched)
    const set = relicSet(def);
    let setDone = false;
    if (set && !store.value.sets[set]) {
      const prog = archiveProgress(game, store.value).sets.find((s) => s.id === set);
      if (prog?.done) {
        setDone = true;
        store.update((d) => { d.sets[set] = day; });
        game.flags.set(`archive.set.${set}`, true);
        const r = ARCHIVE_REWARDS[set];
        if (r) { const got = pay(r, p, `set.${set}`); lines.push(`${r.line}${got.length ? ` {c:amber.1}(${got.join(', ')}){/c}` : ''}`); }
      }
    }
    if (isArchiveMineral(def) && !isRelic(def)) {
      const n = archiveProgress(game, store.value).minerals;
      for (const m of MINERAL_REWARDS) {
        if (n >= m.at && !store.value.cabinet[String(m.at)]) {
          store.update((d) => { d.cabinet[String(m.at)] = day; });
          const got = pay(m.reward, p, `cabinet.${m.at}`);
          lines.push(`${m.reward.line}${got.length ? ` {c:amber.1}(${got.join(', ')}){/c}` : ''}`);
        }
      }
    }
    game.events.emit('archive:donated', { player: p.id, item: stack.id, set, setDone });
    game.debug.log('almanac', `archive: ${p.id} donated ${stack.id}${setDone ? ` (set ${set} complete)` : ''}`);
    if (!quiet) thanks({ player: p.id, item: stack.id, set, setDone, lines, first: firstEver }, { player: p.id });
    return { item: stack.id, set, setDone, lines };
  };

  const donate = game.net.action('archive.donate', (ctx, a: { slot: number }): DonateResult => {
    const slot = Math.floor(Number(a?.slot));
    if (!Number.isFinite(slot) || slot < 0) throw new ActionError('Nothing to donate.', 'bad_args');
    const p = ctx.player;
    let onMap = true;
    try { onMap = !game.world || !p.entity || (p.entity.mapId || p.mapId) === ARCHIVE_MAP; } catch { onMap = true; }
    if (!onMap) throw new ActionError('Bring it to Dorian at the Archive.', 'reach');
    return donateFrom(p, slot);
  });

  // ---------------------------------------------------------------- signals -> the right client
  const uiSig = game.net.signal<{ player: PlayerId; screen: 'donate' | 'case'; relic?: string; set?: string }>('archive.ui', (m) => {
    if (m.player !== game.net.localId || !game.ui) return;
    if (m.screen === 'donate') void game.ui.open('archive.donate');
    else void game.ui.open('archive.case', { relic: m.relic, set: m.set });
  });
  const thanks = game.net.signal<{ player: PlayerId; item: string; set: string | null; setDone: boolean; lines: string[]; first: boolean }>('archive.thanks', (m) => {
    if (m.player !== game.net.localId || !game.ui) return;
    const name = item(m.item)?.name ?? m.item;
    try { game.audio.sfx(m.setDone ? 'quest.done' : 'ui.confirm', { local: true }); } catch { /* */ }
    if (m.setDone) { try { game.fx.flash([1, 0.9, 0.6, 0.35], 0.35); } catch { /* */ } }
    const set = m.set ? ARCHIVE_SETS.find((s) => s.id === m.set)?.name : null;
    game.ui.toast(`Donated: ${name}${set && m.setDone ? ` — ${set} complete!` : ''}`, { icon: m.item, kind: 'good', ms: 4500 });
    if (m.lines.length) {
      const portrait = game.sprites?.has(`portrait.${ARCHIVIST}`) ? `portrait.${ARCHIVIST}` : undefined;
      void game.ui.say({ speaker: 'Dorian', ...(portrait ? { portrait, emotion: 'happy' } : {}), text: m.lines, voice: 'voice.soft' });
    }
  });

  // ---------------------------------------------------------------- the display cases
  if (game.world) {
    game.world.behaviors.register({
      id: 'display_case',
      view(obj: WorldObject, def, g): ObjectView | null {
        const relic = typeof obj.state.relic === 'string' ? obj.state.relic : '';
        const filled = !!obj.state.filled || (!!relic && donated(relic));
        if (!filled) return { sprite: `obj.${def.id}`, frame: 0, light: null };
        const idef = item(relic);
        const spr = idef?.sprite ?? `item.${relic}`;
        // place the icon's top-left at (-8, -25) from the case anchor, whatever the icon's own anchor is
        let ax = 0, ay = 0;
        try { const fr = g.sprites?.frame(spr, 0); ax = fr?.ax ?? 0; ay = fr?.ay ?? 0; } catch { /* placeholder */ }
        return {
          sprite: `obj.${def.id}`, frame: 0,
          extras: [{ sprite: spr, dx: -8 + ax, dy: -25 + ay, layer: 'sorted' }],
          light: { radius: 30, color: [1, 0.84, 0.55], intensity: 0.7, flicker: 0.05, dy: -12, on: 'always' },
        };
      },
      prompt(obj, _def, _g, player) {
        const held = player.held?.id;
        if (held && wanted(held)) return 'Donate';
        return 'Look';
      },
      onInteract(obj, ctx: UseCtx) {
        const held = ctx.stack?.id;
        if (held && wanted(held)) {
          try { donateFrom(ctx.player, ctx.player.hotbar); } catch (e) { ctx.player.notify(String((e as Error).message ?? e), { kind: 'bad' }); }
          return true;
        }
        uiSig({ player: ctx.player.id, screen: 'case', relic: String(obj.state.relic ?? ''), set: String(obj.state.set ?? '') }, { player: ctx.player.id });
        return true;
      },
      onStateChange(obj, prev, g) {
        if (!obj.state.filled || prev.filled) return;
        const x = (obj.tx + 1) * 16, y = (obj.ty + 1) * 16;
        try {
          g.fx.emit('sparkle', x, y - 14, { mapId: obj.mapId, count: 14, local: true });
          g.audio.sfx('lantern.light', { x, y, mapId: obj.mapId, local: true, volume: 0.6 });
          g.fx.pop?.(`case:${obj.uid}`, 1);
        } catch { /* fx optional */ }
      },
    });

    // the donation desk: Dorian's writing desk in the Archive (or the tile in front of it)
    const atDesk = (ctx: UseCtx): boolean => {
      if (ctx.map.id !== ARCHIVE_MAP) return false;
      if (ctx.object?.type === 'furn.desk') return true;
      const o = ctx.map.objectAt(ctx.tx, ctx.ty);
      if (o?.type === 'furn.desk') return true;
      const s = ctx.map.spot('desk.front');
      return !!s && Math.abs(s.tx - ctx.tx) <= 1 && ctx.ty === s.ty - 1;
    };
    game.world.onInteract((ctx) => {
      if (!atDesk(ctx)) return false;
      uiSig({ player: ctx.player.id, screen: 'donate' }, { player: ctx.player.id });
      return true;
    }, 20);
    game.world.onItem((def) => isDonatable(def), (ctx) => {
      if (!atDesk(ctx)) return false;
      uiSig({ player: ctx.player.id, screen: 'donate' }, { player: ctx.player.id });
      return true;
    }, 20);
  }

  return { donate, donateFrom, donated, wanted, progress: () => archiveProgress(game, store.value) };
}

declare module '@/core/events' {
  interface GameEvents {
    /** Something was donated to the Archive (authority). */
    'archive:donated': { player: PlayerId; item: string; set: string | null; setDone: boolean };
  }
}
