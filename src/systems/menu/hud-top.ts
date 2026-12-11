/**
 * Top-right HUD: the clock dial (sun/moon on the arc, weather stamp, date plaque with season stamp, late-night pulse),
 * the chime plaque (count-up ticker with coin sfx, red flash when spending, floating +/- delta) and co-op player chips.
 */
import type { Game } from '@/core/game';
import type { Season } from '@/core/types';
import { WEEKDAYS } from '@/core/types';
import type { HudElement, UiFrame } from '@/core/ui';
import type { MenuCtx } from './ctx';
import { formatNumber } from './describe';
import { hudInsets } from './hud-slots';

export const SEASON_NAMES: Readonly<Record<Season, string>> = {
  spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow',
};
const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEATHER_LABEL: Record<string, string> = { clear: 'Clear skies', cloudy: 'Cloudy', mist: 'Mist', rain: 'Rain', storm: 'Storm', snow: 'Snow', wind: 'Windy' };

const DIAL = 44;
interface Track { cx: number; cy: number; r: number }

function dialMeta(game: Game): { track: Track; stamp: [number, number] } {
  let track: Track = { cx: 22, cy: 24, r: 12 };
  let stamp: [number, number] = [16, 26];
  try {
    const m = game.sprites?.frame('ui.clock.dial', 0)?.meta as { track?: Track; stamp?: [number, number] } | undefined;
    if (m?.track && typeof m.track.r === 'number') track = m.track;
    if (Array.isArray(m?.stamp)) stamp = m.stamp;
  } catch { /* defaults */ }
  return { track, stamp };
}

/** Sun (day) or moon (night) position on the dial arc: angle in degrees, 180 (rising) -> 0 (setting). */
export function arcAngle(minutes: number): { body: 'sun' | 'moon'; deg: number } {
  if (minutes >= 360 && minutes < 1080) return { body: 'sun', deg: 180 - ((minutes - 360) / 720) * 180 };
  const m = minutes < 360 ? minutes + 1440 : minutes; // 18:00 .. 30:00
  return { body: 'moon', deg: Math.max(0, 180 - ((m - 1080) / 720) * 180) };
}
/** Dial face: 0 day, 1 dusk (17:00-20:00 and the first dawn hour), 2 night. */
export function dialFace(minutes: number): number {
  if (minutes < 420) return 1;
  if (minutes < 1020) return 0;
  if (minutes < 1200) return 1;
  return 2;
}

export function clockHud(c: MenuCtx): HudElement {
  const game = c.game;
  return {
    id: 'menu.clock', order: 10,
    visible: () => c.active,
    draw(f) {
      c.layout.leftTop = 0;
      const clk = game.clock;
      const mins = clk.minutes;
      const late = mins >= 1440;
      const t = f.age;
      const wob = late && !c.reduceMotion() ? Math.round(Math.sin(t * 5) * 0.6) : 0;
      const dx = f.w - hudInsets(game).right - DIAL - 4 + wob, dy = 4;
      // date plaque tucked behind the dial
      const pw = 70, ph = 28;
      const px = dx - pw + 12, py = dy + 8;
      c.layout.badgeRight = px;
      f.panel({ x: px, y: py, w: pw, h: ph }, 'slim');
      const season = clk.season;
      const stampId = `ui.icon.season.${season}`;
      f.sprite(stampId, px + 4, py + 3);
      const day = `${WEEKDAYS[clk.dayOfWeek] ?? ''} ${clk.day}`;
      f.text(day, px + 18, py + 4, { color: 'ink.0' });
      const time = clk.format(mins);
      if (late) {
        const a = 0.5 + 0.5 * Math.sin(t * 4.5);
        f.draw.rect(px + 3, py + 15, f.measure(time).w + 4, 10, c.color('vermilion.3', 0.18 + 0.22 * a));
      }
      f.text(time, px + 5, py + 15, { color: late ? (Math.sin(t * 4.5) > 0 ? 'vermilion.2' : 'vermilion.1') : 'vermilion.1' });
      // the dial
      const face = dialFace(mins);
      f.sprite('ui.clock.dial', dx, dy, { frame: face });
      const { track, stamp } = dialMeta(game);
      const arc = arcAngle(mins);
      const a = (arc.deg * Math.PI) / 180;
      const body = arc.body === 'sun' ? 'ui.clock.sun' : 'ui.clock.moon';
      f.sprite(body, Math.round(dx + track.cx + track.r * Math.cos(a) - 4.5), Math.round(dy + track.cy - track.r * Math.sin(a) - 4.5));
      f.sprite(`ui.icon.weather.${clk.weather}`, dx + stamp[0], dy + stamp[1]);
      // details on hover / tap (the season stamp's poetic name lives here)
      const tip = `{b}${SEASON_NAMES[season]} ${clk.day}{/b} {c:ink.1}• Year ${clk.year}{/c}\n${WEEKDAY_LONG[clk.dayOfWeek] ?? ''}, ${time}\n{i:ui.icon.weather.${clk.weather}} ${WEATHER_LABEL[clk.weather] ?? clk.weather}`
        + (late ? '\n{c:vermilion.1}It\'s late — get to bed before 2 am!{/c}' : '');
      f.hit('clock', { x: px, y: dy, w: dx + DIAL - px, h: DIAL }, { focusable: false, tip });
      const seasonHit = f.hit('season', f.touch ? { x: px, y: py - 1, w: 19, h: 18 } : { x: px + 2, y: py + 1, w: 15, h: 14 }, { focusable: false, tip: `{b}${SEASON_NAMES[season]}{/b}\n{c:ink.1}${season.charAt(0).toUpperCase() + season.slice(1)}, day ${clk.day} of 28{/c}` });
      if (seasonHit.clicked) c.sfx('ui.click', { volume: 0.4 });
      c.layout.rightTop = dy + DIAL + 2;
    },
  };
}

export function coinsHud(c: MenuCtx): HudElement {
  const game = c.game;
  let shown = NaN;
  let flash = 0;
  let tickAcc = 0;
  let floatText = '';
  let floatAge = 9;
  let floatGood = true;
  let shake = 0;
  game.events.on('money:change', (e) => {
    if (!Number.isFinite(shown)) return;
    if (e.delta < 0) { flash = 0.7; shake = 0.25; }
    floatText = `${e.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(e.delta))}`;
    floatGood = e.delta >= 0;
    floatAge = 0;
  });
  return {
    id: 'menu.coins', order: 11,
    visible: () => c.active,
    draw(f) {
      const target = game.wallet?.money ?? 0;
      if (!Number.isFinite(shown)) shown = target;
      const dt = f.dt;
      if (shown !== target) {
        const diff = target - shown;
        const step = Math.max(1, Math.abs(diff) * Math.min(1, dt * (diff < 0 ? 12 : 7)));
        shown = Math.abs(diff) <= step ? target : shown + Math.sign(diff) * step;
        if (diff > 0) {
          tickAcc += dt;
          if (tickAcc > 0.055) { tickAcc = 0; c.sfx('ui.coin', { volume: 0.35, pitch: 1 + Math.min(0.5, (1 - Math.abs(diff) / Math.max(1, Math.abs(target))) * 0.5), throttle: 40 }); }
        }
      }
      flash = Math.max(0, flash - dt);
      shake = Math.max(0, shake - dt);
      floatAge += dt;
      const label = formatNumber(Math.round(shown));
      const tw = f.measure(label).w;
      const w = Math.max(60, tw + 26);
      const x = f.w - hudInsets(game).right - w - 4 + (shake > 0 && !c.reduceMotion() ? Math.round(Math.sin(shake * 90) * 1.2) : 0);
      const y = Math.max(c.layout.rightTop + 1, 4);
      f.panel({ x, y, w, h: 16 }, 'coin.plaque');
      const col = flash > 0 && Math.sin(flash * 30) > -0.3 ? 'vermilion.2' : 'ink.0';
      f.text(label, x + w - 5, y + 4, { color: col, align: 'right' });
      f.hit('coins', f.touch ? { x, y: y - 1, w, h: 18 } : { x, y, w, h: 16 }, { focusable: false, tip: `{i:ui.icon.coin} {b}${formatNumber(target)}{/b} chimes\n{c:ink.1}Shared by the whole farm{/c}` });
      if (floatAge < 1.2) {
        const k = floatAge / 1.2;
        const rise = c.reduceMotion() ? 0 : Math.round(k * 10);
        f.text(floatText, x + w - 5, y + 18 - rise + (floatGood ? 0 : 0), { color: floatGood ? 'straw.4' : 'vermilion.3', outline: 'ink.0', align: 'right', alpha: 1 - k * k });
      }
      c.layout.rightTop = y + 18;
    },
  };
}

/** Co-op chips: other players' name, tiny portrait and map (only when peers exist). */
export function playersHud(c: MenuCtx): HudElement {
  const game = c.game;
  return {
    id: 'menu.players', order: 13,
    visible: () => c.active && (game.net?.peers?.length ?? 0) > 0,
    draw(f) {
      let others: ReturnType<Game['players']['all']> = [];
      try { others = game.players.all().filter((p) => !p.isLocal); } catch { others = []; }
      let y = c.layout.rightTop + 2;
      const avoid = f.touch ? game.ui.touchLayout?.reserved ?? [] : [];
      for (const p of others.slice(0, 3)) {
        const mapName = mapLabel(game, p.mapId);
        const nw = Math.max(f.measure(p.name).w, f.measure(mapName, { font: 'small' }).w);
        const w = nw + 26, h = 20, x = f.w - hudInsets(game).right - w - 4;
        if (avoid.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y)) break;
        f.panel({ x, y, w, h }, 'dark');
        drawHead(f, game, x + 3, y + 3);
        f.text(p.name, x + 21, y + 2, { color: 'paper.4' });
        f.text(mapName, x + 21, y + 12, { font: 'small', color: 'paper.2' });
        const ping = game.net.peers.find((q) => q.id === p.id)?.ping;
        f.hit(`pl.${p.id}`, { x, y, w, h }, { focusable: false, tip: `{b}${p.name}{/b}\n${mapName}${ping !== undefined ? `\n{c:ink.1}${Math.round(ping)} ms{/c}` : ''}` });
        y += h + 2;
      }
      c.layout.rightTop = y;
    },
  };
}

export function mapLabel(game: Game, mapId: string): string {
  if (!mapId) return '…';
  try {
    const def = game.content?.maps?.find(mapId) as { name?: string } | undefined;
    if (def?.name) return def.name;
  } catch { /* unknown */ }
  const base = mapId.replace(/^int\./, '').replace(/[._]/g, ' ');
  return base.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** 14×14 crop of the player sheet's first frame (face), or the players icon. */
function drawHead(f: UiFrame, game: Game, x: number, y: number): void {
  const id = ['char.player', 'ref.char.player'].find((s) => game.sprites?.has(s));
  if (!id) { f.sprite('ui.icon.players', x + 1, y + 1); return; }
  f.draw.rect(x, y, 14, 14, [0.2, 0.18, 0.3, 0.6]);
  f.draw.pushClip(x, y, 14, 14);
  f.draw.sprite(id, x - 5, y - 4, { frame: 0, topLeft: true });
  f.draw.popClip();
}
