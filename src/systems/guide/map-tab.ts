/**
 * Menu tab "Map": the painted valley (src/art/guide) with this player's fog of the unvisited, locked ways, every
 * player's whereabouts, the tracked task's pin and, per place, the villagers met who are usually found there.
 * Places are focusable hit areas (tap / arrows / d-pad), the side panel describes the selected one.
 */
import type { MenuTab } from '@/core/apis';
import type { Game } from '@/core/game';
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { GLADE_AT, MAP_H, MAP_NODES, MAP_W, nodeOf } from '@/art/guide/layout';
import { PLACE_NOTES } from '@/content/guide/_places';
import { metVillagers } from './predicates';
import type { GuideRuntime } from './runtime';

const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };
const PLAYER_COLORS = ['amber.3', 'sky.1', 'blossom.2', 'leaf.4'];

/** Outdoor place a map belongs to (interiors → the map their door is on; depth floors → the Stair). Cached per game. */
export class PlaceIndex {
  private parent = new Map<string, string | null>();
  private haunts: Map<string, string[]> | null = null;
  constructor(private readonly game: Game) {}

  outdoor(map: string): string | null {
    if (!map) return null;
    if (nodeOf(map)) return map;
    if (map.startsWith('depths')) return 'hollow_stair';
    if (this.parent.has(map)) return this.parent.get(map)!;
    let out: string | null = null;
    const base = map.split(':')[0];
    if (nodeOf(base)) out = base;
    else {
      const route = safe(() => this.game.world.findRoute(map, map === 'farm' ? 'kettlewick' : 'farm'), null);
      if (route) for (const hop of route) { const to = hop.warp.to.map; if (nodeOf(to)) { out = to; break; } }
      if (!out && map.startsWith('int.farm')) out = 'farm';
    }
    this.parent.set(map, out);
    return out;
  }

  /** Villager ids usually found at an outdoor place (home + schedule stops, top two places each). */
  folkAt(place: string): string[] {
    if (!this.haunts) {
      this.haunts = new Map();
      for (const n of safe(() => this.game.content.npcs.all(), [])) {
        const count = new Map<string, number>();
        const add = (m: string, w: number) => { const o = this.outdoor(m); if (o) count.set(o, (count.get(o) ?? 0) + w); };
        if (n.home?.map) add(n.home.map, 2);
        for (const s of n.schedules ?? []) for (const st of s.stops ?? []) add(st.map, 1);
        const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => m);
        for (const m of top) { const l = this.haunts.get(m) ?? []; l.push(n.id); this.haunts.set(m, l); }
      }
    }
    return this.haunts.get(place) ?? [];
  }
}

export function mapTab(rt: GuideRuntime, places: PlaceIndex): MenuTab {
  const game = rt.game;
  let selected: string | null = null;
  const col = (n: string, a = 1): RGBA => { const c = game.ui.color(n); return [c[0], c[1], c[2], (c[3] ?? 1) * a]; };

  const reachable = (id: string): boolean => {
    if (id === 'farm') return true;
    return safe(() => game.world.findRoute('farm', id) !== null, true);
  };

  return {
    id: 'map', title: 'Map', icon: 'ui.icon.map', order: 32,
    onOpen() { selected = safe(() => places.outdoor(game.player.entity.mapId), null) ?? 'farm'; },
    draw(f: UiFrame, area: Rect) {
      const mw = Math.min(MAP_W, area.w - 120), scale = 1;
      const mx = area.x + Math.max(0, Math.floor((mw - MAP_W) / 2)), my = area.y + Math.max(0, Math.floor((area.h - MAP_H) / 2));
      f.draw.pushClip(area.x, area.y, mw, area.h);
      f.sprite('guide.map.valley', mx, my, { scale });
      if (rt.visited('spirit_glade')) f.sprite('guide.map.glade', mx + GLADE_AT[0], my + GLADE_AT[1]);
      const here = safe(() => places.outdoor(game.player.entity.mapId), null);
      const target = rt.goals.target();
      const targetPlace = target ? places.outdoor(target.map) : null;
      // fog and locks first, then labels and pins on top
      for (const n of MAP_NODES) {
        const seen = rt.visited(n.id) || n.id === here;
        if (n.hidden && !seen) continue;
        if (!seen) {
          f.sprite('guide.map.fog', mx + n.x - 17, my + n.y - 10, { alpha: 0.92 });
          if (!reachable(n.id)) f.sprite('ui.icon.lock', mx + n.x - 6, my + n.y - 6, { alpha: 0.85 });
        }
      }
      for (const n of MAP_NODES) {
        const seen = rt.visited(n.id) || n.id === here;
        if (n.hidden && !seen) continue;
        const x = mx + n.x, y = my + n.y;
        const r = { x: x - 11, y: y - 9, w: 22, h: 18 };
        const hit = f.hit(`map.${n.id}`, r, { focusable: true });
        if (hit.clicked || (hit.focused && selected !== n.id)) { if (selected !== n.id) safe(() => game.audio.sfx('ui.pick', { volume: 0.4, local: true }), undefined); selected = n.id; }
        if (selected === n.id) f.sprite('guide.map.ring', x - 5, y - 5, { alpha: 0.7 + 0.3 * Math.sin(game.now * 4) });
        if (seen) {
          f.draw.rect(x - 1, y - 1, 3, 3, col('ink.0'));
          f.draw.rect(x, y, 1, 1, col('paper.4'));
          const name = rt.placeName(n.id);
          if (name && (selected === n.id || n.id === here || n.id === targetPlace || f.w >= 460)) {
            const tw = f.measure(name, { font: 'small' }).w;
            const lx = n.label === 'left' ? x - 6 - tw : n.label === 'right' ? x + 6 : x - tw / 2;
            const ly = n.label === 'above' ? y - 12 : n.label === 'below' ? y + 5 : y - 3;
            f.text(name, Math.round(lx), Math.round(ly), { font: 'small', color: 'ink.0', outline: 'paper.4' });
          }
        }
      }
      // tracked task
      if (targetPlace) {
        const n = nodeOf(targetPlace);
        if (n) f.sprite('ui.map.pin', mx + n.x - 4 + 5, my + n.y - 12 + Math.round(Math.sin(game.now * 3) * 1.5));
      }
      // players
      const byPlace = new Map<string, number>();
      safe(() => game.players.all(), []).forEach((p, i) => {
        const place = safe(() => places.outdoor(p.mapId || p.entity.mapId), null);
        const n = place ? nodeOf(place) : undefined;
        if (!n) return;
        const k = byPlace.get(n.id) ?? 0; byPlace.set(n.id, k + 1);
        const x = mx + n.x - 7 - k * 6, y = my + n.y + 2;
        const c = PLAYER_COLORS[i % PLAYER_COLORS.length];
        if (p.isLocal) { const pulse = Math.round(2 + Math.sin(game.now * 5)); f.draw.rect(x - pulse, y + 2, 5 + pulse * 2, 1, col(c, 0.5)); }
        f.draw.rect(x, y - 1, 5, 6, col('ink.0'));
        f.draw.rect(x + 1, y, 3, 4, col(c));
        f.draw.rect(x + 1, y - 3, 3, 2, col('ink.0')); f.draw.rect(x + 2, y - 2, 1, 1, col('paper.4'));
      });
      f.draw.popClip();

      // ---- side panel
      const sx = area.x + mw + 6, sw = area.x + area.w - sx;
      const pr = { x: sx, y: area.y, w: sw, h: area.h };
      f.panel(pr, 'paper');
      const id = selected ?? here ?? 'farm';
      const known = rt.visited(id) || id === here;
      let y = pr.y + 6;
      const name = known ? rt.placeName(id) : nodeOf(id)?.hidden ? '???' : rt.placeName(id);
      f.text(`{b}${name}{/b}`, sx + 6, y, { color: 'ink.0', wrap: sw - 12 }); y += f.measure(`{b}${name}{/b}`, { wrap: sw - 12 }).h + 3;
      const status = id === here ? '{c:vermilion.1}You are here.{/c}' : !known ? (reachable(id) ? '{c:ink.1}Not visited yet.{/c}' : '{c:ink.1}The way is closed, for now.{/c}') : '';
      if (status) { f.text(status, sx + 6, y, { font: 'small', wrap: sw - 12 }); y += 10; }
      const note = PLACE_NOTES[id];
      if (note && known) { const m = f.measure(note, { font: 'small', wrap: sw - 12 }); f.text(note, sx + 6, y, { font: 'small', color: 'ink.1', wrap: sw - 12 }); y += m.h + 4; }
      if (targetPlace === id && target) {
        const title = safe(() => game.systems.get('quests').def(target.quest)?.title ?? '', '');
        if (title) { f.text(`{i:ui.icon.quest} ${title}`, sx + 6, y, { font: 'small', color: 'vermilion.1', wrap: sw - 12 }); y += f.measure(`${title}`, { font: 'small', wrap: sw - 24 }).h + 4; }
      }
      // friends here
      const others = safe(() => game.players.all().filter((p) => !p.isLocal && places.outdoor(p.mapId || p.entity.mapId) === id).map((p) => p.name), []);
      if (others.length) { f.text(`With you: ${others.join(', ')}`, sx + 6, y, { font: 'small', color: 'sky.0', wrap: sw - 12 }); y += 10; }
      // villagers usually here (met only)
      const met = metVillagers(game);
      const folk = places.folkAt(id).filter((n) => met.has(n));
      if (folk.length && known) {
        f.text('{b}Often here{/b}', sx + 6, y, { font: 'small', color: 'ink.0' }); y += 9;
        const names = folk.map((n) => safe(() => game.content.npcs.find(n)?.name ?? n, n));
        f.text(names.join(', '), sx + 6, y, { font: 'small', color: 'ink.1', wrap: sw - 12 });
      }
      f.text(`{c:ink.1}${rt.mode() === 'touch' ? 'Tap a place to read about it' : 'Pick a place to read about it'}{/c}`, sx + 6, pr.y + pr.h - 11, { font: 'small', wrap: sw - 10 });
    },
  };
}
