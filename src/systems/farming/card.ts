/**
 * The farming hover card (local HUD element): what is on the tile the local player aims at - crop name, days to ripe
 * (when the Farming level allows), watered / flooded state, fertilizer - plus the kettle-can's water. It follows the
 * aim target (facing, mouse or tap), so it works the same on touch, pad and keyboard; no hover needed.
 */
import type { Game } from '@/core/game';
import type { PlayerStore } from '@/core/net';
import { TILE } from '@/core/types';
import type { HudElement, UiFrame } from '@/core/ui';
import { cropInfo, describe } from './crops';
import type { Farm } from './farm';
import type { FarmPlayerState } from './types';

interface Line { text: string; color: string }

/** The card lines for a tile (pure enough to unit test). */
export function cardLines(farm: Farm, game: Game, mapId: string, tx: number, ty: number, heldId: string | null, water: number | null): Line[] {
  const map = game.world.map(mapId);
  if (!map.inBounds(tx, ty)) return [];
  const held = heldId ? game.content.items.find(heldId) : undefined;
  const farmy = !!held && (held.tool?.kind === 'watering_can' || held.tool?.kind === 'hoe' || !!held.plants || held.category === 'fertilizer');
  const lines: Line[] = [];
  const o = farm.cropObject(map, tx, ty);
  const soil = farm.soil(map, tx, ty);
  const paddy = farm.isPaddy(map, tx, ty);
  if (o) {
    const info = cropInfo(farm, map, o);
    if (info) {
      lines.push({ text: describe(farm, info, game.player), color: info.ripe ? 'leaf.1' : info.dead ? 'stone.2' : 'ink.1' });
    }
  }
  if (farmy || o) {
    if (soil) lines.push(soil.watered ? { text: 'Watered soil', color: 'water.1' } : { text: 'Dry soil', color: 'earth.2' });
    else if (paddy) lines.push(farm.flooded(map, tx, ty) ? { text: 'Flooded paddy', color: 'water.1' } : { text: 'Paddy - no water reaching it', color: 'earth.2' });
    if (soil?.fert) { const f = game.content.items.find(soil.fert); if (f) lines.push({ text: f.name, color: 'straw.0' }); }
  }
  if (held?.tool?.kind === 'watering_can') {
    const cap = held.tool.capacity ?? 40;
    lines.push({ text: `Kettle-can ${Math.min(cap, water ?? cap)}/${cap}`, color: (water ?? cap) <= 0 ? 'vermilion.2' : 'water.1' });
  }
  return lines;
}

export function hoverCard(farm: Farm, game: Game, store: PlayerStore<FarmPlayerState>): HudElement {
  return {
    id: 'farming.card',
    order: 30,
    hideInMenus: true,
    draw(f: UiFrame) {
      const p = game.player;
      if (!p?.entity || p.asleep || p.locked) return;
      const map = game.world?.current;
      if (!map || map.id !== p.mapId) return;
      const t = p.target;
      if (!t) return;
      let water: number | null = null;
      try { water = store.local.value.water; } catch { /* */ }
      const lines = cardLines(farm, game, map.id, t.tx, t.ty, p.held?.id ?? null, water);
      if (!lines.length) return;
      const r = game.renderer;
      if (!r?.worldToUi) return;
      const at = r.worldToUi(t.tx * TILE + TILE / 2, t.ty * TILE - 20);
      const opts = { font: 'small' };
      let w = 0, h = 0;
      for (const l of lines) { const m = f.measure(l.text, opts); w = Math.max(w, m.w); h += m.h + 1; }
      const pw = w + 15, ph = h + 7;
      const s = f.safe;
      const x = Math.round(Math.max(s.x + 2, Math.min(s.x + s.w - pw - 2, at.x - pw / 2)));
      const y = Math.round(Math.max(s.y + 2, Math.min(s.y + s.h - ph - 40, at.y - ph)));
      const a = f.anim(`farming.card:${t.tx},${t.ty}`, 1, 12);
      f.panel({ x, y, w: pw, h: ph }, 'tooltip');
      let yy = y + 4;
      for (const l of lines) {
        const m = f.text(l.text, x + 11, yy, { ...opts, color: l.color, alpha: a });
        yy += m.h + 1;
      }
    },
  };
}
