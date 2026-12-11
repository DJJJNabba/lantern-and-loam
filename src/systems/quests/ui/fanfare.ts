/**
 * Completion fanfare (every client, derived from the replicated quest store): banner + jingle + reward cards popping
 * in one by one; "new quest" toasts. On guests it also re-emits 'quest:started' / 'quest:completed' locally.
 */
import type { HudElement, UiFrame } from '@/core/ui';
import type { QuestsRuntime } from '../index';
import { visibleRewards } from '../rewards';
import { kindIcon, rewardCards, rewardCardsWidth } from './common';
import { ellipsize } from './journal';

const DURATION = 4.4;

export function watchQuests(rt: QuestsRuntime): HudElement {
  const { game, engine } = rt;
  const queue: { id: string; t: number }[] = [];
  /** Cosmetic cache of last seen states (not gameplay state). */
  const seen = new Map<string, string>();
  let primed = false;

  const sync = (announce: boolean) => {
    const q = engine.store.value.q;
    for (const [id, e] of Object.entries(q)) {
      const prev = seen.get(id);
      if (prev === e.state) continue;
      seen.set(id, e.state);
      if (!announce) continue;
      const def = engine.def(id);
      if (!def) continue;
      if (!game.net.isAuthority) {
        if (!prev) game.events.emit('quest:started', { quest: id });
        if (e.state === 'done') game.events.emit('quest:completed', { quest: id });
      }
      if (e.state === 'done') queue.push({ id, t: 0 });
      else if (!prev && def.kind !== 'request') game.ui?.toast?.(`New: ${def.title}`, { icon: kindIcon(def.kind), kind: 'info' });
    }
    for (const id of [...seen.keys()]) if (!q[id]) seen.delete(id);
  };
  engine.store.onChange((_v, paths) => {
    const replaced = paths.some((p) => p.length === 0);
    sync(primed && !replaced);
    primed = true;
  });
  game.events.on('game:ready', () => { seen.clear(); sync(false); primed = true; });

  return {
    id: 'quests.fanfare',
    order: 90,
    // Waits (timer frozen) while a menu is open, then plays.
    hideInMenus: true,
    visible: () => queue.length > 0,
    draw(f: UiFrame) {
      const cur = queue[0];
      if (!cur) return;
      // never on top of the morning banner / season card (a quest finished overnight waits for the new day's title)
      if (cur.t === 0 && game.systems.has('day')) { try { if (game.systems.get('day').presenting?.()) return; } catch { /* optional */ } }
      if (cur.t === 0) {
        game.audio?.sfx?.('quest.done', { local: true });
        try {
          const e = game.player?.entity;
          if (e && game.fx) game.fx.emit('sparkle', e.x, e.y - 18, { count: 14, local: true, mapId: e.mapId });
        } catch { /* fx optional */ }
      }
      cur.t += f.dt * (queue.length > 1 ? 2 : 1); // hurry when several finish at once
      if (cur.t >= DURATION) { queue.shift(); return; }
      const def = engine.def(cur.id);
      if (!def) { queue.shift(); return; }
      const t = cur.t;
      const appear = Math.min(1, t / 0.35), leave = Math.max(0, (t - (DURATION - 0.45)) / 0.45);
      const still = !!game.settings?.get('reduceMotion', false);
      const ease = (k: number) => 1 - (1 - k) * (1 - k);
      const s = f.safe;
      const w = Math.min(240, s.w - 40);
      const x = Math.round(s.x + (s.w - w) / 2);
      const y = Math.round(s.y + s.h * 0.56 + (still ? 0 : (1 - ease(appear)) * 24 + ease(leave) * 16)); // below the toast stack, above the hotbar
      const alpha = Math.min(appear * 1.5, 1 - leave);
      f.panel({ x, y, w, h: 34 }, 'banner');
      f.text(def.kind === 'request' ? 'REQUEST FULFILLED' : def.kind === 'main' ? 'A STEP ALONG THE STORY' : 'FAVOUR DONE', x + w / 2, y + 5, { font: 'small', align: 'center', color: 'straw.4', alpha });
      f.text(ellipsize(f, def.title, w - 30, 'title'), x + w / 2, y + 13, { font: 'title', align: 'center', color: 'paper.4', shadow: 'vermilion.0', alpha });
      // reward cards pop in one by one
      const rewards = visibleRewards(def.rewards);
      if (rewards.length) {
        const shown = rewards.filter((_r, i) => t > 0.45 + i * 0.18);
        const full = rewardCardsWidth(f, game, rewards);
        // laid out at their final positions so cards pop in place, left to right
        const cx = Math.round(s.x + (s.w - full) / 2);
        rewardCards(f, game, shown, cx, y + 40, s.w - 20, { h: 18, alpha });
      }
    },
  };
}
