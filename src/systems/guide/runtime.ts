/**
 * Per-game runtime of the guide system: stores, settings, the hint engine, facts, the goal tracker and session
 * bookkeeping. Created in init(); everything here is local/cosmetic except the `guide` store (mutated by actions).
 */
import type { Game } from '@/core/game';
import type { PlayerStore } from '@/core/net';
import { TILE } from '@/core/types';
import { hudRect } from '@/systems/menu/hud-slots';
import type { GuideDef, GuidePageDef, GuideTargetDef, HintDef, InputMode } from '@/content/guide/_types';
import { eventsOf } from './cond';
import { HintEngine } from './engine';
import { buildFacts } from './facts';
import { GoalTracker, type Goal } from './marker';
import { makePredicates, type Session } from './predicates';
import type { Facts, GuideState } from './types';

export const SETTING_HINTS = 'guide.hints';
export const SETTING_MARKER = 'guide.marker';

const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };

export class GuideRuntime {
  readonly engine: HintEngine;
  readonly session: Session;
  readonly events = new Map<string, number>();
  /** Hints shown this session whose `guide.seen` action may not have replicated back yet. */
  readonly pending = new Set<string>();
  readonly goals: GoalTracker;
  started = false;
  startedAt = 0;
  facts: Facts | null = null;
  private factsAge = 99;
  private goalCache: { at: number; goal: Goal | null } = { at: -1, goal: null };
  private predicates: Record<string, (f: Facts) => boolean> = {};
  private fishingStore: PlayerStore<{ phase?: string }> | null = null;
  private farmStore: PlayerStore<{ water?: number | null }> | null = null;
  private questsUi: PlayerStore<{ tracked: string | null }> | null = null;
  markSeen: (id: string) => void = () => {};
  /** Wired by the system: (re)subscribe the counted events; mark the current place visited. */
  hooks: { listen: () => void; visitHere: () => void } = { listen: () => {}, visitHere: () => {} };

  constructor(readonly game: Game, readonly store: PlayerStore<GuideState>) {
    this.engine = new HintEngine(() => this.hints());
    this.session = {
      startMap: '', startX: 0, startY: 0, startHotbar: 0, hotbarChanges: 0, startEnergy: 0, energySpent: 0,
      walked: 0, lastX: 0, lastY: 0, lastMap: '',
      markerOffscreen: false, canWater: () => safe(() => this.farmStore?.local.value.water ?? null, null),
    };
    this.goals = new GoalTracker(game, () => this.targets(), () => this.tracked());
  }

  // ------------------------------------------------------------------ content
  private defs(): readonly GuideDef[] { return safe(() => this.game.content.registry<GuideDef>('guide').all(), []); }
  private hintsCache: { n: number; hints: HintDef[]; pages: GuidePageDef[]; targets: GuideTargetDef[] } | null = null;
  private split() {
    const all = this.defs();
    if (!this.hintsCache || this.hintsCache.n !== all.length) {
      this.hintsCache = {
        n: all.length,
        hints: all.filter((d): d is HintDef => d.kind === 'hint'),
        pages: all.filter((d): d is GuidePageDef => d.kind === 'page').slice().sort((a, b) => a.order - b.order),
        targets: all.filter((d): d is GuideTargetDef => d.kind === 'target'),
      };
    }
    return this.hintsCache;
  }
  hints(): readonly HintDef[] { return this.split().hints; }
  pages(): readonly GuidePageDef[] { return this.split().pages; }
  targets(): readonly GuideTargetDef[] { return this.split().targets; }
  /** Every event name the hints listen for. */
  watchedEvents(): string[] {
    const s = new Set<string>();
    for (const h of this.hints()) {
      eventsOf(h.when, s); eventsOf(h.done, s);
      for (const e of h.doneEvent === undefined ? [] : Array.isArray(h.doneEvent) ? h.doneEvent : [h.doneEvent]) s.add(e);
    }
    return [...s];
  }

  // ------------------------------------------------------------------ settings & state
  hintsOn(): boolean { return safe(() => this.game.settings.get<boolean>(SETTING_HINTS, true), true) !== false; }
  markerOn(): boolean { return safe(() => this.game.settings.get<boolean>(SETTING_MARKER, true), true) !== false; }
  mode(): InputMode { return safe(() => this.game.input.mode, 'kbm'); }
  seenIds(): string[] { return [...new Set([...Object.keys(safe(() => this.store.local.value.seen, {})), ...this.pending])]; }
  isSeen = (id: string): boolean => this.pending.has(id) || !!safe(() => this.store.local.value.seen[id] !== undefined, false);
  visited(map: string): boolean { return !!safe(() => this.store.local.value.visited[map], false); }

  tracked(): string | null {
    const g = this.game;
    if (!g.systems.has('quests')) return null;
    const q = g.systems.get('quests');
    const t = safe(() => this.questsUi?.local.value.tracked ?? null, null);
    if (t === '') return null;
    if (t && safe(() => q.state(t), 'not_started') === 'active') return t;
    return safe(() => q.active()[0] ?? null, null);
  }

  /** Real-time (game.now) until which a banner owns the screen (the quest fanfare after a completion). */
  holdUntil = 0;

  /** A menu, dialogue, cutscene, summary or banner is up (or the HUD is hidden). */
  blocked(): boolean {
    const g = this.game;
    if (!this.started) return true;
    if (g.now < this.holdUntil) return true;
    const ui = (g as Partial<Game>).ui;
    if (ui && safe(() => ui.blocking || !!ui.top || !ui.hud.visible, true)) return true;
    if (g.systems.has('cutscenes') && safe(() => g.systems.get('cutscenes').playing, false)) return true;
    if (g.systems.has('day') && safe(() => (g.systems.get('day') as unknown as { presenting?(): boolean }).presenting?.() ?? false, false)) return true;
    if (safe(() => !!g.player.asleep || !!g.player.collapsed, false)) return true;
    // the area title card owns the top of the screen for its ~3.7 s (fix-polish)
    if (hudRect(g, 'wb.title')) return true;
    // combat: never teach while something hostile is close (fix-polish)
    if (safe(() => this.inCombat(), false)) return true;
    return false;
  }

  /** A live monster within ~9 tiles of the local player on this map, or a boss anywhere on it. */
  private inCombat(): boolean {
    const g = this.game;
    const e = g.player?.entity;
    const map = (g as Partial<Game>).world?.current;
    if (!e || !map) return false;
    for (const m of map.entities) {
      if (m.kind !== 'monster' || Number(m.data.hp ?? 1) <= 0) continue;
      if (m.data.boss || Math.hypot(m.x - e.x, m.y - e.y) < 9 * TILE) return true;
    }
    return false;
  }

  fishingPhase(): string | null {
    const ph = safe(() => this.fishingStore?.local.value.phase ?? null, null);
    return ph && ph !== 'idle' ? ph : null;
  }

  // ------------------------------------------------------------------ lifecycle
  start(): void {
    const g = this.game;
    this.started = true;
    this.startedAt = g.now;
    this.factsAge = 0;
    this.events.clear();
    this.pending.clear();
    this.engine.reset();
    this.goals.clear();
    this.goalCache = { at: -1, goal: null };
    if (g.systems.has('fishing')) this.fishingStore = safe(() => g.state.perPlayer<{ phase?: string }>('fishing.line', () => ({})), null);
    if (g.systems.has('farming')) this.farmStore = safe(() => g.state.perPlayer<{ water?: number | null }>('farming.player', () => ({ water: null })), null);
    if (g.systems.has('quests')) this.questsUi = safe(() => g.state.perPlayer<{ tracked: string | null }>('questsUi', () => ({ tracked: null })), null);
    const s = this.session;
    safe(() => {
      const e = g.player.entity;
      s.startMap = e.mapId; s.startX = e.x; s.startY = e.y;
      s.startHotbar = g.player.hotbar; s.startEnergy = g.player.energy;
      return 0;
    }, 0);
    s.hotbarChanges = 0; s.energySpent = 0; s.markerOffscreen = false; s.walked = 0;
    s.lastX = s.startX; s.lastY = s.startY; s.lastMap = s.startMap;
    this.predicates = makePredicates(g, s);
  }

  stop(): void { this.started = false; this.engine.reset(); }

  /** Per-frame local update: bookkeeping, facts refresh, engine step. */
  update(dt: number): void {
    if (!this.started) return;
    const g = this.game, s = this.session;
    safe(() => {
      if (g.player.hotbar !== s.startHotbar) { s.hotbarChanges++; s.startHotbar = g.player.hotbar; }
      const e = g.player.energy;
      if (e < s.startEnergy) s.energySpent += s.startEnergy - e;
      s.startEnergy = e;
      // walking: only while the player is in control (cutscene clones / warps do not count)
      const ent = g.player.entity;
      if (ent.mapId === s.lastMap && !this.blocked()) s.walked += Math.min(48, Math.hypot(ent.x - s.lastX, ent.y - s.lastY));
      s.lastX = ent.x; s.lastY = ent.y; s.lastMap = ent.mapId;
      return 0;
    }, 0);
    this.factsAge += dt;
    if (this.factsAge < 0.15) return;
    const step = Math.min(0.5, this.factsAge);
    this.factsAge = 0;
    this.hooks.visitHere();
    this.facts = buildFacts({
      game: g, played: () => g.now - this.startedAt, events: this.events, isSeen: this.isSeen,
      custom: (id, f) => safe(() => this.predicates[id]?.(f) ?? false, false), fishingPhase: () => this.fishingPhase(),
    });
    const shown = this.engine.step(step, {
      facts: this.facts, enabled: this.hintsOn(), blocked: this.blocked(), fishing: this.fishingPhase() !== null, isSeen: this.isSeen,
    });
    if (shown) { this.pending.add(shown.id); this.markSeen(shown.id); safe(() => g.audio?.sfx('ui.page', { volume: 0.25, local: true }), undefined); }
  }

  dismiss(): void { this.engine.end('dismissed'); }

  /** Show one unseen hint now (other systems' moments). */
  nudge(id: string): boolean {
    const def = this.hints().find((h) => h.id === id);
    if (!def || this.isSeen(id) || !this.hintsOn() || !this.facts) return false;
    if (!this.engine.force(def, this.facts)) return false;
    this.pending.add(id); this.markSeen(id);
    return true;
  }

  // ------------------------------------------------------------------ goal / anchors
  goalCached(): Goal | null {
    if (this.game.now - this.goalCache.at > 0.25 || this.goalCache.at < 0) this.goalCache = { at: this.game.now, goal: safe(() => this.goals.goal(), null) };
    return this.goalCache.goal;
  }
  invalidateRoutes(): void { this.goals.clear(); this.goalCache.at = -1; }

  /** World point a 'target' hint hangs from: the current prompt's bubble, a matching thing nearby, or the aim tile. */
  targetPoint(): { x: number; y: number } | null {
    const g = this.game;
    const api = g.systems.has('players') ? safe(() => g.systems.get('players'), null) : null;
    const pr = api ? safe(() => api.currentPrompt, null) : null;
    if (pr) return { x: pr.x, y: pr.y };
    const a = this.engine.active?.def;
    const keys = a?.when.near === undefined ? [] : Array.isArray(a.when.near) ? a.when.near : [a.when.near];
    const e = safe(() => g.player.entity, null);
    if (e && keys.length) {
      const m = safe(() => g.world.map(e.mapId), null);
      const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE), R = a?.when.radius ?? 3;
      let best: { x: number; y: number; d: number } | null = null;
      for (const o of safe(() => m?.objectsIn({ x: tx - R, y: ty - R, w: R * 2 + 1, h: R * 2 + 1 }) ?? [], [])) {
        const def = safe(() => g.world.objectDef(o.type), null);
        if (!keys.includes(o.type) && !(def?.behavior && keys.includes(`behavior:${def.behavior}`))) continue;
        const [w] = def?.size ?? [1, 1];
        const x = (o.tx + w / 2) * TILE, y = o.ty * TILE - 4, d = Math.hypot(x - e.x, y - e.y);
        if (!best || d < best.d) best = { x, y, d };
      }
      if (best) return best;
      for (const k of ['npc', 'animal', 'monster']) {
        if (!keys.includes(k)) continue;
        const ent = safe(() => g.world.entitiesNear(e.mapId, e.x, e.y, R * TILE, k)[0], undefined);
        if (ent) return { x: ent.x, y: ent.y - 26 };
      }
    }
    const t = safe(() => g.player.target, null);
    return t ? { x: t.tx * TILE + TILE / 2, y: t.ty * TILE } : null;
  }

  placeName(map: string): string {
    return safe(() => this.game.content.maps.find(map)?.name ?? '', '');
  }
}
