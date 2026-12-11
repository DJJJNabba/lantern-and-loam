/**
 * WorldView: submits the local player's current map to the renderer each frame (terrain, shore edges, decor, objects,
 * entities, lights, emitters, draw hooks), owns the camera and the map transition fade. See README.md.
 */
import type { Frame, SpriteMeta } from '@/core/art';
import type { Game } from '@/core/game';
import type { AtmosphereState, IRenderer, LightCmd, SpriteCmd } from '@/core/render';
import type { LightSpec } from '@/core/schema/common';
import type { ObjectDef } from '@/core/schema/world';
import type { RGBA, Rect, TilePos } from '@/core/types';
import { TILE } from '@/core/types';
import type { Decor, Entity, IMap, ObjectView, WorldObject } from '@/core/world';
import { kernelOf } from '@/kernel';
import { fxExt } from '@/engine/fx';
import { isHiddenEntity } from '@/engine/world';
import { hash2 } from './autotile';
import { BrushField } from './brush';
import { Camera, smooth } from './camera';
import { Emitters } from './emitters';
import { EntityPainter } from './entity-draw';
import { objectStandIn } from './fallbacks';
import { animIndex, isLit, pickObjectFrame, type FramePick, type SpriteInfo } from './object-frames';
import { defaultFrame, hides, isBehind, objectLayer, objectPlacement, type Placement } from './sorting';
import { TerrainLayer } from './terrain-layer';
import { edgeSpriteId, type ArtQuery } from './terrain-art';
import { Transitioner } from './transition';
import { deriveEdgeSprites } from './water-edges';

/** What the outline highlight points at. A tile picks the interactable object / entity on it. */
export type HighlightTarget = { object: WorldObject } | { entity: Entity } | TilePos;

export const HIGHLIGHT: RGBA = [1, 0.93, 0.62, 0.9];
/** Alpha of tall sprites / overhead things when the local player stands behind them. */
export const BEHIND_ALPHA = 0.35;
/** Buildings only fade this far (the player's silhouette shows through instead). */
export const BUILDING_BEHIND_ALPHA = 0.82;
const TALL = 40;
const LAMP: readonly [number, number, number] = [1, 0.72, 0.4];

export interface ViewStats { terrain: number; decor: number; objects: number; entities: number; lights: number; emitted: number; bends: number }

/** Options of `worldview.drawCharacter` (all optional; defaults = the view's own default body). */
export interface CharacterDrawOpts {
  /** Sheet id (default: the entity's resolved sheet: `local.sheet` / `sprite` / `char.player.<owner>` / `char.<npc>`). */
  sprite?: string;
  /** Named anim on the sheet, played on `e.animTime` minus the hitstop freeze (default: `e.anim` resolved by facing). */
  anim?: string | null;
  /** Explicit frame (wins over `anim`; then the caller owns the clock and hitstop does not apply). */
  frame?: number;
  flipX?: boolean;
  rot?: number;
  /** px offsets of the body (bob, recoil); `z` lifts it (shadow stays on the ground; default `local.z`). */
  dx?: number;
  dy?: number;
  z?: number;
  sortY?: number;
  shadow?: SpriteCmd['shadow'];
  alpha?: number;
  tint?: SpriteCmd['tint'];
  pal?: SpriteCmd['pal'];
  scaleX?: number;
  scaleY?: number;
  /** Outline override (default: the highlight colour while this entity is the interaction target). */
  outline?: SpriteCmd['outline'];
}

/** Optional interfaces of neighbours read defensively. */
type FxLike = { timeScale?: number; shakeOffset?: { x: number; y: number } };

export class WorldView {
  readonly camera = new Camera();
  readonly transition: Transitioner;
  readonly terrain: TerrainLayer;
  readonly stats: ViewStats = { terrain: 0, decor: 0, objects: 0, entities: 0, lights: 0, emitted: 0, bends: 0 };
  /** Tools/tests: use this atmosphere instead of the kernel's. */
  atmosphereOverride: AtmosphereState | null = null;
  /** Tools: draw this rect (world px) instead of the camera's. */
  drawRect: Rect | null = null;
  /** Tools: draw this map instead of `world.current`. */
  mapOverride: IMap | null = null;
  /** Visual clock in seconds (world time scaled by the fx hitstop); drives object/decor anims. */
  clock = 0;
  /** Seconds of hitstop accumulated (entity anim clocks subtract it). */
  private lag = 0;
  private vdt = 0;
  private highlight: HighlightTarget | null = null;
  private explicitHighlight = false;
  private hlObject: WorldObject | null = null;
  private hlEntity: Entity | null = null;
  private mapId: string | null = null;
  private decorMap: IMap | null = null;
  private decorOrder: Int32Array = new Int32Array(0);
  private decorRowStart: Int32Array = new Int32Array(0);
  private readonly fades = new Map<number, number>();
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };
  private readonly lcmd: LightCmd = { x: 0, y: 0, radius: 0, color: [1, 1, 1] };
  private readonly place: Placement = { x: 0, y: 0, sortY: 0 };
  private readonly visible: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private readonly spriteAlias = new Map<string, string>();
  private readonly seasonAlias = new Map<string, string>();
  private readonly pick: FramePick = { frame: 0, anim: null };
  private siId = '';
  private readonly si: SpriteInfo;
  private readonly brush = new BrushField();
  private readonly emitters: Emitters;
  private readonly painter: EntityPainter;
  private artKey: unknown = null;
  private edgesFor: unknown = null;
  private query: ArtQuery;
  /** Lamp factor 0..1 (lights `on: 'dark'` fade in), raw darkness 0..1, window glow 0..1, rain 0..1. */
  private dark = 0;
  private darkness = 0;
  private windowGlow = 0;
  private rain = 0;
  private season = '';
  private seasonRow = '';
  private dt = 0;
  private occluded = false;
  /** Increments once per drawEntities pass (drawCharacter records which frame it drew a body in). */
  private frameNo = 0;
  private wbSmoke = false;
  private rustleAt = -1;
  private worldAnimates: boolean | null = null;
  private unsub: (() => void) | null = null;

  constructor(private readonly game: Game) {
    this.terrain = new TerrainLayer((id) => game.content?.terrains?.find(id) ?? game.world?.terrainDef?.(id));
    this.transition = new Transitioner(() => this.camera.snap());
    this.query = this.makeQuery();
    this.emitters = new Emitters(game);
    this.painter = new EntityPainter(game);
    const S = (): Game['sprites'] => this.game.sprites;
    this.si = { frames: 0, meta: undefined, hasAnim: (n) => !!S()?.anim(this.siId, n) };
    this.camera.playersOn = (mapId) => { try { return game.players?.onMap(mapId).map((p) => p.id) ?? []; } catch { return []; } };
  }

  /** Install hooks on the world (transition runner, terrain change listener). Safe to call again. */
  attach(): void {
    const w = this.game.world;
    if (!w || this.unsub) return;
    w.setTransition?.(this.transition.runner);
    this.unsub = w.onChange((op) => {
      if (op.op === 'terrain' && op.map === this.terrain.map?.id) this.terrain.invalidate();
      if ((op.op === 'obj-' || op.op === 'obj+') && this.hlObject) this.hlObject = null;
    });
  }

  /** Outline target for the local player (players agent). null = derive from `game.player.target`. */
  setHighlight(target: HighlightTarget | null): void { this.highlight = target; this.explicitHighlight = target !== null; }
  /** Is this object / entity outlined this frame? (for kinds with their own `draw`) */
  isHighlighted(x: WorldObject | Entity): boolean { return x === this.hlObject || x === this.hlEntity; }
  /** Lean (radians) of a tile's brush-past bend, for systems drawing their own foliage (crops): 0 when still. */
  brushLean(tx: number, ty: number): number { return this.brush.active ? this.brush.lean(tileKey(tx, ty)) : 0; }
  /** Raw darkness 0..1 (as the atmosphere defines it) and the window glow used last frame. */
  get lightState(): { darkness: number; lamps: number; windowGlow: number } { return { darkness: this.darkness, lamps: this.dark, windowGlow: this.windowGlow }; }

  private makeQuery(): ArtQuery {
    const s = (): Game['sprites'] | undefined => this.game.sprites;
    return {
      has: (id) => !!s()?.has(id),
      count: (id) => (s()?.has(id) ? s()!.frames(id).length : 0),
      meta: (id) => (s()?.has(id) ? s()!.frames(id)[0]?.meta : undefined),
    };
  }

  /** The local player's entity if it really lives in the world. */
  localEntity(): Entity | null {
    try {
      const e = this.game.player?.entity;
      if (e && this.game.world?.entity(e.id) === e) return e;
    } catch { /* no players service */ }
    return null;
  }

  private atmosphere(): AtmosphereState | null {
    if (this.atmosphereOverride) return this.atmosphereOverride;
    try { return kernelOf(this.game)?.loop.atmosphere() ?? null; } catch { return null; }
  }

  /** Visual time scale: the kernel's (if it gains one) times the fx hitstop scale. Never affects simulation. */
  private timeScale(): number {
    let s = 1;
    try { const k = kernelOf(this.game) as unknown as { timeScale?: number } | undefined; if (typeof k?.timeScale === 'number') s *= k.timeScale; } catch { /* */ }
    const fx = this.fxExt();
    if (typeof fx?.timeScale === 'number') s *= fx.timeScale;
    return Number.isFinite(s) ? Math.max(0, Math.min(4, s)) : 1;
  }

  private fxMod: FxLike | null = null;
  /** fx extension (hitstop time scale, fallback shake); cached once the fx provider is up. */
  private fxExt(): FxLike | null {
    if (this.fxMod) return this.fxMod;
    try {
      const ext = fxExt(this.game);
      if (ext.service) this.fxMod = ext;
      return ext;
    } catch { return null; }
  }
  /** Tests: inject a fake fx extension. */
  setFx(ext: FxLike | null): void { this.fxMod = ext; }

  // ------------------------------------------------------------------------------------------------ update

  update(dt: number): void {
    const g = this.game, w = g.world, r = g.renderer;
    this.dt = dt;
    const ts = this.timeScale();
    this.vdt = dt * ts;
    this.clock += this.vdt;
    this.lag += dt - this.vdt;
    this.brush.tick(this.vdt);
    this.transition.tick(dt);
    if (!w) return;
    if (this.worldAnimates === null) {
      const k = kernelOf(g);
      this.worldAnimates = !!k?.providers.some((p) => p.id === 'world' && typeof p.update === 'function');
    }
    if (!this.worldAnimates) (w as { animateEntities?(dt: number): void }).animateEntities?.(dt);
    let map: IMap;
    try { map = w.current; } catch { return; }
    const local = this.localEntity();
    if (map.id !== this.mapId) {
      this.mapId = map.id;
      this.fades.clear();
      this.brush.clear();
      this.camera.snap();
      if (!local) this.placeFreeCamera(map);
    }
    let mx = 0, my = 0;
    if (!local && !this.transition.active) { try { const m = g.input?.move(); mx = m?.x ?? 0; my = m?.y ?? 0; } catch { /* no input */ } }
    let reduce = false;
    try { reduce = !!(g.settings?.get('reduceMotion', false) || g.settings?.get('a11y.reduceMotion', false)); } catch { /* none */ }
    this.camera.update(dt, {
      viewW: r?.view.w || 480, viewH: r?.view.h || 270, mapW: map.width * TILE, mapH: map.height * TILE,
      local: local && local.mapId === map.id ? local : null, moveX: mx, moveY: my, reduceMotion: reduce,
    });
    // fx's fallback shake (only non-zero when fx found no camera.shake): fold it into the camera offset
    const so = this.fxExt()?.shakeOffset;
    if (so && (so.x || so.y) && !reduce) { const cs = this.camera.cameraState(); cs.ox = (cs.ox ?? 0) + so.x; cs.oy = (cs.oy ?? 0) + so.y; }
    this.brushPass(map, local);
  }

  private placeFreeCamera(map: IMap): void {
    const p = this.game.debug?.params ?? {};
    const s = map.spot('default') ?? map.spots[0];
    let x = (s ? s.tx + 0.5 : map.width / 2) * TILE, y = (s ? s.ty + 0.5 : map.height / 2) * TILE;
    if (p.cx !== undefined && Number.isFinite(Number(p.cx))) x = Number(p.cx) * TILE;
    if (p.cy !== undefined && Number.isFinite(Number(p.cy))) y = Number(p.cy) * TILE;
    this.camera.jump(x, y);
  }

  // ------------------------------------------------------------------------------------------------ brush-past

  /** Entities moving through swaying decor / leafy objects start a bend (and a soft rustle for the local player). */
  private brushPass(map: IMap, local: Entity | null): void {
    const ents = map.entities;
    if (!ents.length || !this.game.sprites) return;
    if (map.decor?.length && this.decorMap !== map) this.indexDecor(map);
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i], L = e.local;
      const px = L.wvx as number | undefined, py = L.wvy as number | undefined;
      L.wvx = e.x; L.wvy = e.y;
      if (px === undefined || py === undefined) continue;
      const dx = e.x - px, dy = e.y - py;
      if (Math.abs(dx) + Math.abs(dy) < 0.05 || Math.abs(dx) + Math.abs(dy) > 24) continue;
      if (e.kind === 'drop' || (typeof L.z === 'number' && L.z > 4) || isHiddenEntity(e)) continue;
      const dir = Math.abs(dx) > 0.01 ? (dx > 0 ? 1 : -1) : (e.id & 1 ? 1 : -1);
      let started = false;
      // decor in the rows around the feet
      const list = map.decor;
      if (list?.length) {
        const rows = this.decorRowStart.length - 1;
        const r0 = Math.max(0, Math.floor((e.y - 4) / TILE)), r1 = Math.min(rows - 1, Math.floor((e.y + 10) / TILE) + 1);
        for (let row = r0; row <= r1; row++) {
          for (let k = this.decorRowStart[row]; k < this.decorRowStart[row + 1]; k++) {
            const di = this.decorOrder[k], d = list[di];
            if (Math.abs(d.x - e.x) > 8 || e.y < d.y - 9 || e.y > d.y + 3) continue;
            if (!(this.decorSway(d) > 0)) continue;
            if (this.brush.trigger(-(di + 1), e.x > d.x ? -1 : 1)) started = true;
          }
        }
      }
      // leafy objects (weeds, reeds, bushes that sway) and the tile itself (crops query brushLean)
      const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
      const o = map.objectAt(tx, ty);
      if (o) {
        const def = this.game.world.objectDef(o.type);
        if ((def.sway ?? 0) > 0 && def.solid === false && this.brush.trigger(o.uid, e.x > (o.tx + 0.5) * TILE ? -1 : 1)) started = true;
      }
      this.brush.trigger(tileKey(tx, ty), dir);
      if (started && e === local) this.rustle(e);
    }
    this.stats.bends = this.brush.active;
  }

  private rustle(e: Entity): void {
    if (this.clock - this.rustleAt < 0.22) return;
    this.rustleAt = this.clock;
    const g = this.game as Partial<Game>;
    try {
      const own = g.content?.sfx?.has?.('foliage.rustle');
      g.audio?.sfx(own ? 'foliage.rustle' : 'step.grass', { x: e.x, y: e.y, mapId: e.mapId, volume: own ? 0.5 : 0.28, pitch: own ? 1 : 1.35, vary: 0.15, local: true, throttle: 200 });
    } catch { /* no audio */ }
  }

  private decorSway(d: Decor): number {
    if (d.sway !== undefined) return d.sway;
    if (!this.has(d.sprite)) return 0;
    const m = this.game.sprites.frames(d.sprite)[0]?.meta;
    return Number(m?.sway) || 0;
  }

  // ------------------------------------------------------------------------------------------------ draw

  draw(): void {
    const g = this.game, r = g.renderer, w = g.world;
    if (!r || !w || !g.sprites) return;
    let map: IMap;
    try { map = this.mapOverride ?? w.current; } catch { return; }
    const atlas = g.sprites.atlas;
    if (atlas !== this.artKey) { this.artKey = atlas; this.spriteAlias.clear(); this.seasonAlias.clear(); this.painter.reset(); this.ensureEdgeSprites(); }
    const a = this.atmosphere();
    this.readAtmosphere(a, map);
    const b = this.drawRect ?? this.camera.bounds;
    const bw = b.w || r.view.w, bh = b.h || r.view.h;
    const tx0 = Math.floor(b.x / TILE) - 1, ty0 = Math.floor(b.y / TILE) - 1;
    const tx1 = Math.ceil((b.x + bw) / TILE) + 1, ty1 = Math.ceil((b.y + bh) / TILE) + 1;
    const white = (r as unknown as { frames?: { white?: Frame } }).frames?.white ?? null;

    this.terrain.sync(map, g.sprites.atlas, this.query);
    this.terrain.frameOf = this.terrainFrame;
    this.terrain.draw(r, tx0, ty0, tx1, ty1, white);
    this.stats.terrain = this.terrain.submitted;
    this.stats.lights = 0;
    this.emitters.t = this.clock; this.emitters.dt = this.vdt; this.emitters.emitted = 0;
    const ev = this.emitters.view; ev.x = b.x; ev.y = b.y; ev.w = bw; ev.h = bh;

    this.resolveHighlight(map);
    const local = this.localEntity();
    const lx = local && local.mapId === map.id ? local.x : NaN, ly = local && local.mapId === map.id ? local.y : NaN;
    const left = b.x - 48, right = b.x + bw + 48, top = b.y - 16, bottom = b.y + bh + 160;
    this.occluded = false;
    try { this.wbSmoke = !!g.systems?.has('world-basics'); } catch { this.wbSmoke = false; }
    this.drawDecor(r, map, left, right, top, bottom, lx, ly);
    this.drawObjects(r, map, left, right, top, bottom, lx, ly);
    this.drawEntities(r, map, left, right, top, bottom, local);
    this.drawMapLights(r, map);
    this.emitters.springs((x, y) => /spring/.test(this.terrain.defAt(x, y)?.id ?? ''), Math.max(0, tx0), Math.max(0, ty0), Math.min(map.width - 1, tx1), Math.min(map.height - 1, ty1));
    this.stats.emitted = this.emitters.emitted;

    const vis = this.visible;
    vis.x = Math.max(0, tx0); vis.y = Math.max(0, ty0);
    vis.w = Math.min(map.width, tx1 + 1) - vis.x; vis.h = Math.min(map.height, ty1 + 1) - vis.y;
    const hooks = w.drawHooks?.() ?? [];
    for (let i = 0; i < hooks.length; i++) {
      try { hooks[i].fn(map, r, vis); } catch (e) { g.debug?.log('worldview', 'draw hook threw', e); }
    }

    const fa = this.transition.alpha;
    if (fa > 0 && white) {
      r.overlay({ sprite: white, x: -2, y: -2, scaleX: (r.view.w + 4) / white.w, scaleY: (r.view.h + 4) / white.h, tint: [0, 0, 0], alpha: fa, pal: 0 });
    }
  }

  /** Register edge-only copies of every water set (once per atlas; the store re-packs and the atlas key changes). */
  private ensureEdgeSprites(): void {
    const S = this.game.sprites;
    if (this.edgesFor === S || typeof S.add !== 'function') return;
    this.edgesFor = S;
    const ids = new Set<string>();
    const defs = this.game.content?.terrains?.all?.() ?? [];
    for (const d of defs) if (d.kind === 'water' || d.autotile === 'water') ids.add(d.sprite ?? `terrain.${d.id}`);
    for (const id of ['terrain.water', 'terrain.water_lake', 'terrain.water_pond', 'terrain.water_spring', 'terrain.deep_water', 'terrain.tarn_deep', 'terrain.cave_water']) ids.add(id);
    const todo = [...ids].filter((id) => S.has(id) && !S.has(edgeSpriteId(id)));
    if (!todo.length) return;
    try {
      const baked = deriveEdgeSprites(S.atlas, todo);
      if (baked.length) S.add(baked);
    } catch (e) { this.game.debug?.log('worldview', 'water edge sprites failed', e); }
  }

  private readAtmosphere(a: AtmosphereState | null, map: IMap): void {
    const amb = a?.ambient ?? [1, 1, 1];
    // darkness as the atmosphere director defines it (0 day .. 1 night); 'dark' lights fade in between 0.35 and 0.65
    const lum = amb[0] * 0.2126 + amb[1] * 0.7152 + amb[2] * 0.0722;
    let d = Math.min(1, Math.max(0, (0.8 - lum) / 0.4));
    if (a?.indoor || map.def.kind !== 'outdoor') d = Math.max(d, 0.75);
    d = Math.max(d, Math.min(1, (a?.fogDensity ?? 0) * 0.8), Math.min(1, (a?.rain ?? 0) * 0.7));
    this.darkness = d;
    this.dark = Math.min(1, Math.max(0, (d - 0.35) / 0.3));
    this.windowGlow = Math.min(1, Math.max(0, a?.windowGlow ?? 0));
    this.rain = Math.min(1, Math.max(0, a?.rain ?? 0));
    const row = a?.seasonRow ?? '';
    if (row !== this.seasonRow) { this.seasonRow = row; this.season = row.startsWith('season.') ? row.slice(7) : ''; this.seasonAlias.clear(); }
  }

  /** Intensity factor of a light spec right now (0 = off). */
  lightFactor(spec: LightSpec): number { return spec.on === 'always' ? 1 : this.dark; }

  /** Submit a light (`f` = intensity factor). `dyDefault` applies when the spec has no `dy` (lamps: ~60 % up). */
  private lightAt(x: number, y: number, spec: LightSpec, f: number, dyDefault = 0): void {
    if (f <= 0.01 || !(spec.radius > 0)) return;
    const c = this.lcmd;
    c.x = x + (spec.dx ?? 0); c.y = y + (spec.dy ?? dyDefault);
    c.radius = spec.radius; c.color = spec.color ?? LAMP; c.intensity = (spec.intensity ?? 1) * f; c.flicker = spec.flicker ?? 0;
    this.game.renderer.light(c);
    this.stats.lights++;
  }
  private light(x: number, y: number, spec: LightSpec, scale = 1, dyDefault = 0): void {
    this.lightAt(x, y, spec, this.lightFactor(spec) * scale, dyDefault);
  }

  /** Default light height for a sprite frame. */
  private static lampDy(fr: Frame): number { return -Math.min(24, Math.round(fr.h * 0.6)); }

  private readonly winSpec: LightSpec = { radius: 0, color: [1, 0.72, 0.4], intensity: 0.55, on: 'always' };
  /** Warm pool on the ground in front of `meta.windows` rects while `windowGlow` is up (dusk / night). */
  private windowLights(meta: SpriteMeta | undefined, fr: Frame, x: number, y: number): void {
    const wins = meta?.windows as { x: number; y: number; w: number; h: number }[] | undefined;
    if (!Array.isArray(wins) || this.windowGlow <= 0.02) return;
    for (const wi of wins) {
      this.winSpec.radius = 18 + Math.max(wi.w, wi.h) * 1.4;
      this.light(x + wi.x + wi.w / 2 - fr.ax, y + 4, this.winSpec, this.windowGlow);
    }
  }

  /** Fade alpha for a tall thing keyed by `key` (objects uid, decor -(i+1)) towards `target` while behind. */
  private fade(key: number, behind: boolean, target = BEHIND_ALPHA): number {
    const prev = this.fades.get(key);
    if (prev === undefined && !behind) return 1;
    const goal = behind ? target : 1;
    const a = (prev ?? 1) + (goal - (prev ?? 1)) * smooth(9, this.dt || 1 / 60);
    if (!behind && a > 0.99) { this.fades.delete(key); return 1; }
    this.fades.set(key, a);
    return a;
  }

  private has(id: string): boolean { return this.game.sprites.has(id); }
  /** Seasonal frame lookup handed to the terrain layer (deep/shallow water quadrants). */
  private readonly terrainFrame = (id: string, index: number): Frame => this.game.sprites.frame(id, index, this.season || undefined);

  /** Sprite id to draw for `id` (own art, else a stand-in, else the id itself -> placeholder). Cached per atlas. */
  private objectSprite(id: string, def: ObjectDef): string {
    let s = this.spriteAlias.get(id);
    if (s !== undefined) return s;
    if (this.has(id)) s = id;
    else {
      this.game.sprites.frame(id); // record the missing id for the validator
      s = objectStandIn(def, (x) => this.has(x)) ?? id;
    }
    this.spriteAlias.set(id, s);
    return s;
  }

  private readonly speciesIds = { tree: new Map<string, string>(), crop: new Map<string, string>(), stump: new Map<string, string>() };
  private speciesSprite(kind: 'tree' | 'crop' | 'stump', species: string): string {
    const m = this.speciesIds[kind];
    let s = m.get(species);
    if (s === undefined) { s = kind === 'stump' ? `tree.${species}.stump` : `${kind}.${species}`; m.set(species, s); }
    return s;
  }

  /** `<id>@<season>` when that variant exists (every sprite with seasonal variants, not only meta.seasonal ones). */
  private seasonal(id: string): string {
    if (!this.season) return id;
    let s = this.seasonAlias.get(id);
    if (s === undefined) { const v = `${id}@${this.season}`; s = this.has(v) ? v : id; this.seasonAlias.set(id, s); }
    return s;
  }

  /** Frame of a named anim on the visual clock (+ phase), or `dflt`. */
  private animFrame(sprite: string, anim: string, t: number, dflt: number): number {
    const a = this.game.sprites.anim(sprite, anim);
    return a && a.frames.length ? animIndex(a.frames, a.fps, a.loop, t) : dflt;
  }

  // ------------------------------------------------------------------------------------------------ decor

  private indexDecor(map: IMap): void {
    this.decorMap = map;
    const list = map.decor ?? [];
    const rows = map.height + 2;
    const counts = new Int32Array(rows + 1);
    const rowOf = (d: Decor): number => Math.min(rows - 1, Math.max(0, Math.floor((d.y - 1) / TILE) + 1));
    for (const d of list) counts[rowOf(d) + 1]++;
    for (let i = 0; i < rows; i++) counts[i + 1] += counts[i];
    const order = new Int32Array(list.length), fill = counts.slice(0, rows);
    list.forEach((d, i) => { order[fill[rowOf(d)]++] = i; });
    this.decorOrder = order;
    this.decorRowStart = counts;
  }

  private drawDecor(r: IRenderer, map: IMap, left: number, right: number, top: number, bottom: number, lx: number, ly: number): void {
    const list = map.decor;
    let n = 0;
    if (!list?.length) { this.stats.decor = 0; return; }
    if (this.decorMap !== map) this.indexDecor(map);
    const rows = this.decorRowStart.length - 1;
    const r0 = Math.max(0, Math.floor(top / TILE)), r1 = Math.min(rows - 1, Math.floor(bottom / TILE) + 1);
    const cmd = this.cmd, S = this.game.sprites;
    const bending = this.brush.active > 0;
    for (let row = r0; row <= r1; row++) {
      for (let k = this.decorRowStart[row]; k < this.decorRowStart[row + 1]; k++) {
        const i = this.decorOrder[k], d = list[i];
        if (d.x < left || d.x > right || d.y < top) continue;
        if (!this.has(d.sprite)) { S.frame(d.sprite); continue; } // cosmetic: skip missing art
        const all = S.frames(d.sprite), meta = all[0]?.meta;
        const sprite = this.seasonal(d.sprite);
        let frame = d.frame ?? defaultFrame(meta as { mature?: unknown } | undefined);
        if (d.frame === undefined && all.length > 1) {
          if (S.anim(d.sprite, 'ripple')) frame = this.rain > 0.05 ? this.animFrame(d.sprite, 'ripple', this.clock + (i % 7) * 0.13, 0) : 0;
          else if (S.anim(d.sprite, 'idle')) frame = this.animFrame(d.sprite, 'idle', this.clock + (i % 5) * 0.21, frame);
        }
        const fr = S.frame(sprite, frame);
        const layer = d.layer ?? (meta?.layer === 'detail' ? 'detail' : meta?.layer === 'overhead' ? 'overhead' : 'sorted');
        const tall = fr.h >= TALL && (layer === 'sorted' || layer === 'overhead');
        let alpha = 1;
        if (tall) {
          const behind = Number.isFinite(lx) && isBehind(lx, ly, d.x, d.y, fr.ax, fr.ay, fr.w, fr.h);
          alpha = this.fade(-(i + 1), behind);
          if (behind && alpha > 0.6 && hides(lx, ly, d.x, d.y, fr.ax, fr.ay, fr.w, fr.h)) this.occluded = true;
        }
        const ml = meta?.light as LightSpec | undefined;
        if (d.frame === undefined && ml && all.length >= 2 && this.lightFactor(ml) > 0.3) frame = 1;
        this.reset(cmd);
        cmd.sprite = sprite; cmd.frame = frame; cmd.x = d.x; cmd.y = d.y; cmd.layer = layer; cmd.sortY = d.y;
        const sw = d.sway ?? (meta?.sway as number | undefined);
        if (sw !== undefined) cmd.sway = sw;
        if (bending && layer !== 'detail') {
          const lean = this.brush.lean(-(i + 1));
          if (lean) { cmd.rot = lean; cmd.scaleY = 1 - Math.abs(lean) * 0.35; }
        }
        cmd.alpha = alpha;
        r.sprite(cmd); n++;
        if (ml && ml.radius > 0) this.light(d.x, d.y, ml, 1, WorldView.lampDy(fr));
        this.windowLights(fr.meta, fr, d.x, d.y);
      }
    }
    this.stats.decor = n;
  }

  private reset(c: SpriteCmd): void {
    c.frame = 0; c.layer = 'sorted'; c.sortY = undefined; c.flipX = false; c.scaleX = 1; c.scaleY = 1; c.alpha = 1; c.rot = undefined;
    c.pal = undefined; c.sway = undefined; c.shadow = undefined; c.outline = null; c.tint = undefined; c.z = 0; c.lit = undefined;
  }

  // ------------------------------------------------------------------------------------------------ objects

  private resolveHighlight(map: IMap): void {
    this.hlObject = null; this.hlEntity = null;
    let t: HighlightTarget | null = this.highlight;
    if (!this.explicitHighlight) {
      try { const p = this.game.player; t = p && p.mapId === map.id ? p.target ?? null : null; } catch { t = null; }
    }
    if (!t) return;
    if ('object' in t) { this.hlObject = t.object.mapId === map.id ? t.object : null; return; }
    if ('entity' in t) { this.hlEntity = t.entity.mapId === map.id && !isHiddenEntity(t.entity) ? t.entity : null; return; }
    const w = this.game.world, self = this.localEntity();
    const x0 = t.tx * TILE, y0 = t.ty * TILE;
    for (const e of map.entities) {
      if (e === self || isHiddenEntity(e)) continue;
      const k = w.entityKinds.get(e.kind);
      if (!k?.onInteract && !k?.prompt) continue;
      if (e.x > x0 - 2 && e.x < x0 + TILE + 2 && e.y > y0 && e.y <= y0 + TILE + 4) { this.hlEntity = e; return; }
    }
    // a wall piece hung above an empty floor tile is reached from that tile (world `targetObjectAt`)
    const tm = map as IMap & { targetObjectAt?(tx: number, ty: number): WorldObject | undefined };
    const o = tm.targetObjectAt ? tm.targetObjectAt(t.tx, t.ty) : map.objectAt(t.tx, t.ty);
    if (!o) return;
    const def = w.objectDef(o.type);
    const b = def.behavior ? w.behaviors.get(def.behavior) : undefined;
    if (def.prompt || b?.onInteract || b?.prompt || (def.remove && def.remove !== 'none')) this.hlObject = o;
  }

  private drawObjects(r: IRenderer, map: IMap, left: number, right: number, top: number, bottom: number, lx: number, ly: number): void {
    const w = this.game.world;
    const objs = (map as unknown as { objs?: Map<number, WorldObject> }).objs;
    let n = 0;
    const each = (o: WorldObject): void => {
      const px = o.tx * TILE, py = o.ty * TILE;
      if (px > right + 4 * TILE || px + 10 * TILE < left || py > bottom || py + 8 * TILE < top) return;
      if (this.drawObject(r, map, o, w.objectDef(o.type), lx, ly, left, right, top, bottom)) n++;
    };
    if (objs instanceof Map) { for (const o of objs.values()) each(o); }
    else for (const o of map.objectsIn({ x: Math.floor(left / TILE) - 8, y: Math.floor(top / TILE) - 6, w: Math.ceil((right - left) / TILE) + 12, h: Math.ceil((bottom - top) / TILE) + 8 })) each(o);
    this.stats.objects = n;
  }

  /** Connect mask N1 E2 S4 W8 of same-group neighbours (no closures: runs for every fence/flume every frame). */
  private connMask(map: IMap, o: WorldObject, grp: string): number {
    const w = this.game.world;
    let m = 0, nb = map.objectAt(o.tx, o.ty - 1);
    if (nb && nb !== o && w.objectDef(nb.type).connects === grp) m |= 1;
    nb = map.objectAt(o.tx + 1, o.ty);
    if (nb && nb !== o && w.objectDef(nb.type).connects === grp) m |= 2;
    nb = map.objectAt(o.tx, o.ty + 1);
    if (nb && nb !== o && w.objectDef(nb.type).connects === grp) m |= 4;
    nb = map.objectAt(o.tx - 1, o.ty);
    if (nb && nb !== o && w.objectDef(nb.type).connects === grp) m |= 8;
    return m;
  }

  /** Wall pieces (tag 'wall') placed on the floor row under a wall hang on the wall's lower face row instead. */
  private wallLift(map: IMap, o: WorldObject, def: ObjectDef): number {
    if (!def.tags?.includes('wall')) return 0;
    const here = this.terrain.defAt(o.tx, o.ty), above = this.terrain.defAt(o.tx, o.ty - 1);
    return here && here.kind !== 'wall' && above?.kind === 'wall' ? -TILE : 0;
  }

  private drawObject(r: IRenderer, map: IMap, o: WorldObject, def: ObjectDef, lx: number, ly: number, left: number, right: number, top: number, bottom: number): boolean {
    const g = this.game, w = g.world, S = g.sprites;
    const b = def.behavior ? w.behaviors.get(def.behavior) : undefined;
    let v: ObjectView | null = null;
    if (b?.view) { try { v = b.view(o, def, g); } catch (e) { g.debug?.log('worldview', `${b.id}.view threw`, e); } }
    if (v?.hidden) return false;
    // generic species objects (no art of their own, no behaviour view - previews, missing systems) draw their species
    // sheet: state.tree -> tree.<id> (stump: tree.<id>.stump | obj.node.stump), state.crop -> crop.<id>
    let base = v?.sprite;
    if (base === undefined) {
      const own0 = def.sprite ?? `obj.${o.type}`;
      const tree = typeof o.state.tree === 'string' ? o.state.tree : undefined;
      const crop = tree === undefined && typeof o.state.crop === 'string' ? o.state.crop : undefined;
      if ((tree !== undefined || crop !== undefined) && !this.has(own0)) {
        base = tree !== undefined ? this.speciesSprite('tree', tree) : this.speciesSprite('crop', crop!);
        if (tree !== undefined && o.state.stump) { const st = this.speciesSprite('stump', tree); base = this.has(st) ? st : 'obj.node.stump'; }
      } else base = own0;
    }
    const own = this.objectSprite(base, def);
    const all = S.frames(own);
    const meta0 = all[0]?.meta;
    const si = this.si;
    this.siId = own; si.frames = all.length; si.meta = meta0;
    let mask = 0;
    if (def.connects) mask = this.connMask(map, o, def.connects);
    const lit = isLit(def, o.state, v, si, this.darkness);
    const pick = pickObjectFrame(def, o.state, v, si, mask, hash2(o.tx, o.ty, 11), lit, this.pick);
    const frame = pick.anim ? this.animFrame(own, pick.anim, this.clock + (o.uid % 13) * 0.071, pick.frame) : pick.frame;
    const sprite = this.seasonal(own);
    const fr = S.frame(sprite, frame);
    const p = objectPlacement(o.tx, o.ty, def.size, fr.ax, fr.ay, this.place);
    const lift = this.wallLift(map, o, def);
    p.y += lift;
    // cull precisely now that the frame is known
    if (p.x + fr.w < left || p.x - fr.w > right || p.y - fr.h > bottom || p.y + TILE < top) return false;
    const layer = objectLayer(def.layer ?? (meta0?.layer as ObjectDef['layer']));
    const tall = layer === 'overhead' || (layer === 'sorted' && fr.h >= TALL);
    let alpha = 1;
    if (tall) {
      const behind = Number.isFinite(lx) && isBehind(lx, ly, p.x, p.y, fr.ax, fr.ay, fr.w, fr.h);
      const building = def.behavior === 'building' || !!def.tags?.includes('building') || (def.size?.[0] ?? 1) >= 3;
      alpha = this.fade(o.uid, behind, building ? BUILDING_BEHIND_ALPHA : BEHIND_ALPHA);
      if (behind && layer === 'sorted' && (building || alpha > 0.6) && hides(lx, ly, p.x, p.y, fr.ax, fr.ay, fr.w, fr.h)) this.occluded = true;
    }
    const cmd = this.cmd;
    this.reset(cmd);
    cmd.sprite = sprite; cmd.frame = frame; cmd.x = p.x; cmd.y = p.y; cmd.sortY = p.sortY; cmd.layer = layer;
    const sw = def.sway ?? (meta0?.sway as number | undefined);
    if (sw !== undefined) cmd.sway = sw;
    if (def.shadow) cmd.shadow = def.shadow;
    if (v?.pal !== undefined) cmd.pal = v.pal;
    else if (def.seasonal && !meta0?.seasonal && this.seasonRow) cmd.pal = this.seasonRow;
    const sx = v?.scaleX ?? 1;
    let sy = v?.scaleY ?? 1;
    if (this.brush.active && sw) { const lean = this.brush.lean(o.uid); if (lean) { cmd.rot = lean; sy *= 1 - Math.abs(lean) * 0.3; } }
    cmd.scaleX = sx; cmd.scaleY = sy;
    cmd.alpha = alpha;
    cmd.outline = o === this.hlObject ? HIGHLIGHT : null;
    r.sprite(cmd);
    if (v?.extras) {
      for (const x of v.extras) {
        this.reset(cmd);
        cmd.sprite = x.sprite; cmd.frame = x.frame ?? 0; cmd.x = p.x + x.dx; cmd.y = p.y + x.dy; cmd.layer = x.layer ?? layer;
        cmd.sortY = p.sortY + 0.01; cmd.alpha = alpha;
        if (x.pal !== undefined) cmd.pal = x.pal;
        if (x.bob) cmd.y += Math.round(Math.sin(this.clock * 3 + o.uid) * 1.5) - 1;
        r.sprite(cmd);
      }
    }
    this.objectLights(def, o, v, meta0, fr, p.x, p.y, lit);
    // ambient emitters from the art: chimney smoke, steam (world-basics already puffs for 'building' objects)
    if ((meta0?.smoke || meta0?.steam) && !(def.behavior === 'building' && this.wbSmoke)) {
      if (meta0.smoke) this.emitters.mouths(meta0.smoke, p.x, p.y, 'smoke', o.uid);
      if (meta0.steam) this.emitters.mouths(meta0.steam, p.x, p.y, 'steam', o.uid + 7);
    }
    return true;
  }

  private readonly doorSpec: LightSpec = { radius: 22, color: [1, 0.68, 0.36], intensity: 0.5, on: 'always' };
  /** Lights of a lit object: `view.light` / def.light / meta.light, plus `meta.lights[]` pools and a door-step glow. */
  private objectLights(def: ObjectDef, o: WorldObject, v: ObjectView | null, meta: SpriteMeta | undefined, fr: Frame, x: number, y: number, lit: boolean): void {
    this.windowLights(meta, fr, x, y);
    if (!lit) return;
    const stateLit = typeof o.state.lit === 'boolean' || (v?.light !== undefined && v.light !== null);
    const spec = (v && v.light !== undefined ? v.light : def.light ?? (meta?.light as LightSpec | undefined)) ?? null;
    const f = (s: LightSpec): number => (stateLit || s.on === 'always' ? 1 : Math.max(this.dark, 0.6));
    const pools = meta?.lights as LightSpec[] | undefined;
    if (Array.isArray(pools) && pools.length) {
      for (const L of pools) if (L && L.radius > 0) this.lightAt(x, y, L, f(L) * 0.9);
      if (spec && !pools.some((L) => L && L.dx === spec.dx && L.dy === spec.dy)) this.lightAt(x, y, spec, f(spec), WorldView.lampDy(fr));
    } else if (spec) this.lightAt(x, y, spec, f(spec), WorldView.lampDy(fr));
    // a warm pool on the door step of lit buildings (`meta.door` / `props.door` = [dx, dy] from the footprint top-left)
    const door = (meta?.door ?? def.props?.door) as unknown;
    if (Array.isArray(door) && door.length >= 2 && (def.behavior === 'building' || def.tags?.includes('building'))) {
      const dx = Number(door[0]), dy = Number(door[1]);
      if (Number.isFinite(dx) && Number.isFinite(dy)) this.lightAt((o.tx + dx + 0.5) * TILE, (o.ty + dy + 1) * TILE + 6, this.doorSpec, this.dark);
    }
  }

  // ------------------------------------------------------------------------------------------------ entities

  private drawEntities(r: IRenderer, map: IMap, left: number, right: number, top: number, bottom: number, local: Entity | null): void {
    const g = this.game, w = g.world, P = this.painter;
    let n = 0;
    const ents = map.entities;
    const localId = P.localId();
    this.frameNo++;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e.x < left || e.x > right || e.y < top || e.y > bottom) continue;
      if (isHiddenEntity(e)) continue;                      // cutscene-hidden on this client: no body, light, bubble
      const k = w.entityKinds.get(e.kind);
      if (k?.light) { try { const L = k.light(e, g); if (L) this.light(e.x, e.y, L); } catch { /* bad light */ } }
      if (k?.draw) {
        try { k.draw(e, r, g); n++; } catch (err) { g.debug?.log('worldview', `${e.kind}.draw threw`, err); }
      } else if (e.sprite || e.kind === 'player' || e.kind === 'npc') {
        P.body(r, e, e === this.hlEntity ? HIGHLIGHT : null, this.entityLag(e));
        n++;
      }
      const bubble = P.emote(r, e, g.now ?? this.clock);
      if (e.kind === 'player' && e !== local) {
        const owner = typeof e.data.owner === 'string' ? e.data.owner : '';
        if (owner && owner !== localId) P.nameTag(r, e, P.playerName(e), bubble ? 16 : 0);
      }
    }
    if (local && local.mapId === map.id && this.occluded && !isHiddenEntity(local)) {
      const body = local.local.wvBody as BodyRec | undefined;
      if (body && body.n === this.frameNo) P.silhouetteOf(r, local, body.sprite, body.frame, body.flip, body.z);
      else P.silhouette(r, local, this.entityLag(local));
    }
    this.stats.entities = n;
  }

  /**
   * Draw a character body the way the view draws default bodies - for entity kinds with their own `draw` (players,
   * NPC variants): hitstop freeze on the anim clock (when `anim` is used), highlight outline while targeted, `local.z`
   * lift, blob shadow; skipped when `local.hidden`. The view adds the emote bubble, the co-op name tag and the
   * occlusion silhouette (from this exact frame) around every entity. Returns false if nothing was drawn.
   *   draw(e, r, game) { game.worldview?.drawCharacter(e, { sprite: sheet, anim: res.anim, flipX: res.flip }) ?? r.sprite(...) }
   */
  drawCharacter(e: Entity, opts: CharacterDrawOpts = {}): boolean {
    const r = this.game.renderer;
    if (!r || !this.game.sprites || isHiddenEntity(e)) return false;
    const P = this.painter;
    const sprite = opts.sprite ?? P.sheet(e);
    let frame: number, flip = opts.flipX ?? false;
    if (opts.frame !== undefined) frame = opts.frame;
    else {
      const t = Math.max(0, e.animTime - this.entityLag(e));
      if (opts.anim) frame = this.animFrame(sprite, opts.anim, t, 0);
      else { const a = P.entityAnim(e, sprite); frame = P.frameOf(sprite, a, t); if (opts.flipX === undefined) flip = a.flip; }
    }
    const c = this.cmd;
    this.reset(c);
    const zl = e.local.z;
    const z = opts.z ?? (typeof zl === 'number' ? zl : 0);
    c.sprite = sprite; c.frame = frame; c.x = e.x + (opts.dx ?? 0); c.y = e.y + (opts.dy ?? 0);
    c.layer = 'sorted'; c.sortY = opts.sortY ?? e.y; c.flipX = flip; c.shadow = opts.shadow ?? 'blob'; c.z = z;
    if (opts.rot !== undefined) c.rot = opts.rot;
    if (opts.alpha !== undefined) c.alpha = opts.alpha;
    if (opts.tint !== undefined) c.tint = opts.tint;
    if (opts.pal !== undefined) c.pal = opts.pal;
    if (opts.scaleX !== undefined) c.scaleX = opts.scaleX;
    if (opts.scaleY !== undefined) c.scaleY = opts.scaleY;
    c.outline = opts.outline !== undefined ? opts.outline : e === this.hlEntity ? HIGHLIGHT : null;
    r.sprite(c);
    const rec = (e.local.wvBody as BodyRec | undefined) ?? (e.local.wvBody = { n: 0, sprite: '', frame: 0, flip: false, z: 0 }) as BodyRec;
    rec.n = this.frameNo; rec.sprite = sprite; rec.frame = frame; rec.flip = flip; rec.z = z;
    return true;
  }

  /** Hitstop lag for an entity's anim clock: frozen while the time scale is 0, reset when its anim restarts. */
  private entityLag(e: Entity): number {
    const L = e.local;
    const last = L.wvT as number | undefined;
    if (last === undefined || e.animTime < last) L.wvLag0 = this.lag;
    L.wvT = e.animTime;
    return Math.min(e.animTime, this.lag - ((L.wvLag0 as number | undefined) ?? this.lag));
  }

  private drawMapLights(_r: IRenderer, map: IMap): void {
    const ls = map.lights;
    if (!ls) return;
    const b = this.drawRect ?? this.camera.bounds;
    for (let i = 0; i < ls.length; i++) {
      const L = ls[i];
      const x = L.tx * TILE + TILE / 2, y = L.ty * TILE + TILE / 2;
      const R = L.light.radius * 1.6 + 32;
      if (x + R < b.x || x - R > b.x + b.w || y + R < b.y || y - R > b.y + b.h) continue;
      this.light(x, y, L.light);
    }
  }
}

/** The last body `drawCharacter` drew for an entity (silhouette source). */
interface BodyRec { n: number; sprite: string; frame: number; flip: boolean; z: number }

/** Brush key of a tile (crops and other per-tile foliage). */
export const tileKey = (tx: number, ty: number): number => 2e9 + ty * 65536 + tx;
