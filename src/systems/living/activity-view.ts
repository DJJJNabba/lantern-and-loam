/**
 * LOCAL view of villager activities (every client, cosmetic only, culled to the camera, thinned on low quality):
 * hand props, work particles synced to the rig's `use` rhythm, quiet positional sounds, rare emote bubbles, the
 * fishing line + float, children's tag in the yard, and villagers hurrying (faster gait + splashes) in the rain.
 * Reads only replicated data: npc entities (`data.npc/act/mv`) + the npc API (`whereIs`, `planOf`).
 */
import type { Game } from '@/core/game';
import type { SpriteCmd } from '@/core/render';
import { TILE, type Dir } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { attachOffset, pickActivity, type Activity, type Attach } from './activity';
import { currentMap, dist, fx, localPos, onScreen, quality, sfx, wet } from './util';

interface LivState {
  doing?: string;
  act: Activity | null;
  refresh: number;
  emitT: number[];
  soundT: number;
  emoteT: number;
  prevAnim: number;
  float?: { x: number; y: number } | null;
  hidden?: boolean;
  splashT: number;
}

interface Active { e: Entity; st: LivState }

/** Max villagers given activity juice per frame (budget). */
export const MAX_ACTIVE = 14;

const rnd = (r: [number, number]): number => r[0] + Math.random() * (r[1] - r[0]);

export class ActivityView {
  readonly active: Active[] = [];
  private tagKids: Active[] = [];
  private tagDir = 1;
  private tagFlip = 6;
  private cmd: SpriteCmd = { sprite: 'living.px', x: 0, y: 0 };
  /** Number of prop/line sprites submitted last frame (stats/tests). */
  drawn = 0;

  constructor(private game: Game) {}

  private stateOf(e: Entity): LivState {
    let s = e.local.living as LivState | undefined;
    if (!s) { s = { act: null, refresh: 0, emitT: [], soundT: 2 + Math.random() * 4, emoteT: 8 + Math.random() * 10, prevAnim: 0, splashT: 0 }; e.local.living = s; }
    return s;
  }

  /** What is this villager doing at their stop right now (from the replicated plan)? */
  doingOf(npcId: string, mapId: string): string | undefined {
    const g = this.game;
    if (!g.systems.has('npc')) return undefined;
    const npc = g.systems.get('npc');
    const w = npc.whereIs(npcId);
    if (!w || w.map !== mapId || !w.spot) return undefined;
    const plan = npc.planOf(npcId);
    const stop = plan?.stops.find((s) => s.spot === w.spot && s.map === mapId);
    return stop?.doing;
  }

  update(dt: number): void {
    const g = this.game;
    this.active.length = 0;
    const map = currentMap(g);
    if (!map) { this.unhideAll(); return; }
    const q = quality(g);
    const me = localPos(g);
    const kids: Active[] = [];
    for (const e of map.entities) {
      if (e.kind !== 'npc') continue;
      const st = this.stateOf(e);
      const id = String(e.data.npc ?? '');
      const moving = e.data.mv === true;
      if (moving) {
        st.act = null; st.doing = undefined; st.refresh = 0;
        if (st.hidden) { e.local.hidden = false; st.hidden = false; }
        if (wet(g) && onScreen(g, e.x, e.y)) this.hurry(e, st, dt, map);
        continue;
      }
      st.refresh -= dt;
      if (st.refresh <= 0) {
        st.refresh = 0.8 + Math.random() * 0.4;
        const doing = this.doingOf(id, map.id);
        if (doing !== st.doing || (!st.act && doing)) {
          st.doing = doing;
          let spot: string | undefined;
          try { spot = g.systems.has('npc') ? g.systems.get('npc').whereIs(id)?.spot : undefined; } catch { spot = undefined; }
          st.act = pickActivity(doing, { npc: id, map: map.id, spot, age: g.content.npcs.find(id)?.age });
          st.emitT = (st.act?.emit ?? []).map(() => Math.random());
          st.float = st.act?.float ? this.findWater(map, e) : null;
        }
      }
      if (!st.act) { if (st.hidden) { e.local.hidden = false; st.hidden = false; } continue; }
      if (st.act.tag) { kids.push({ e, st }); continue; }
      if (st.hidden) { e.local.hidden = false; st.hidden = false; }
      if (!onScreen(g, e.x, e.y, 40) || this.active.length >= MAX_ACTIVE) continue;
      this.active.push({ e, st });
      this.tick(e, st, dt, q, me, map);
    }
    this.tagKids = kids;
    this.updateTag(dt, map);
  }

  private hurry(e: Entity, st: LivState, dt: number, map: IMap): void {
    e.animTime += dt * 0.5;                            // quicker steps under the rain (gait only; speed is the npc's)
    st.splashT -= dt;
    if (st.splashT <= 0) { st.splashT = 0.32 + Math.random() * 0.15; fx(this.game, 'splash', e.x, e.y, { count: 2, scale: 0.4, mapId: map.id, local: true }); }
  }

  private point(e: Entity, at: Attach, dy = 0): { x: number; y: number } {
    const [ox, oy] = attachOffset(at, e.facing);
    return { x: e.x + ox, y: e.y + oy + dy - (typeof e.local.z === 'number' ? e.local.z : 0) };
  }

  private tick(e: Entity, st: LivState, dt: number, q: number, me: { mapId: string; x: number; y: number } | null, map: IMap): void {
    const g = this.game;
    const a = st.act!;
    // work rhythm: the npc anims loop `use` every 1.2 s; the impact lands ~0.17 s in
    const t = e.animTime;
    const beat = e.anim === 'use' ? st.prevAnim < 0.17 && t >= 0.17 : false;
    st.prevAnim = t;
    a.emit?.forEach((em, i) => {
      let fire = false;
      if (em.beat) fire = beat || (e.anim !== 'use' && (st.emitT[i] -= dt) <= 0);
      else fire = (st.emitT[i] -= dt) <= 0;
      if (!fire) return;
      st.emitT[i] = rnd(em.beat ? [1.1, 1.4] : em.every) / q;
      const p = (em.near && this.nearObject(map, e, em.near)) || this.point(e, em.at, em.dy ?? 0);
      const n = Math.max(1, Math.round((em.count ?? 1) * (q < 1 ? 0.7 : 1)));
      fx(g, em.preset, p.x, p.y, { count: n, scale: em.scale, mapId: map.id, local: true, z: em.at === 'front' || em.at === 'ground' ? 4 : 0 });
    });
    if (a.sound && me && me.mapId === map.id) {
      const d = dist(me.x, me.y, e.x, e.y) / TILE;
      const fire = a.sound.beat ? beat && Math.random() < 0.7 : (st.soundT -= dt) <= 0;
      if (fire) {
        st.soundT = rnd(a.sound.every);
        if (d < a.sound.hearing) sfx(g, a.sound.ids, { x: e.x, y: e.y - 8, mapId: map.id, local: true, volume: a.sound.volume, vary: 0.12, throttle: 180 });
      }
    }
    if (a.emote) {
      st.emoteT -= dt;
      if (st.emoteT <= 0) {
        st.emoteT = rnd(a.emote.every);
        if (!e.local.emote) e.local.emote = { id: a.emote.ids[Math.floor(Math.random() * a.emote.ids.length)], until: g.now + 2.2 };
      }
    }
    if (a.float && st.float) {
      if (Math.random() < dt / 2.6) fx(g, 'ripple', st.float.x, st.float.y + 2, { count: 1, scale: 0.6, mapId: map.id, local: true });
    }
  }

  /** Top of the nearest object whose type contains `word` within 2 tiles (cached per entity). */
  nearObject(map: IMap, e: Entity, word: string): { x: number; y: number } | null {
    const key = `near:${word}`;
    const hit = e.local[key] as { x: number; y: number; at: number } | null | undefined;
    if (hit !== undefined && hit !== null && Math.hypot(hit.x - e.x, hit.y - e.y) < 48) return hit;
    if (hit === null && (e.local[key + ':t'] as number) > this.game.now) return null;
    const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
    let best: { x: number; y: number; at: number } | null = null, bd = Infinity;
    for (const o of map.objectsIn({ x: tx - 2, y: ty - 2, w: 5, h: 5 })) {
      if (!o.type.includes(word)) continue;
      const def = this.game.world.objectDef(o.type);
      const [w, h] = def.size ?? [1, 1];
      const x = (o.tx + w / 2) * TILE, y = (o.ty + h) * TILE - 12;
      const d = Math.hypot(x - e.x, y - e.y);
      if (d < bd) { bd = d; best = { x, y, at: 0 }; }
    }
    e.local[key] = best;
    if (!best) e.local[key + ':t'] = this.game.now + 5;
    return best;
  }

  /** Water 2..5 tiles out for the float: straight ahead first, then to either side / behind (schedules face roughly). */
  findWater(map: IMap, e: Entity): { x: number; y: number } | null {
    const v: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const order: Dir[] = [e.facing, ...(['right', 'left', 'down', 'up'] as Dir[]).filter((d) => d !== e.facing)];
    const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
    for (const f of order) {
      const [dx, dy] = v[f];
      for (let k = 2; k <= 5; k++) {
        const x = tx + dx * k, y = ty + dy * k;
        try { if (map.isWater(x, y) && map.isWater(x + dx, y + dy)) return { x: x * TILE + TILE / 2 + (dy ? 3 : 0), y: y * TILE + TILE / 2 }; } catch { return null; }
      }
    }
    return null;
  }

  // ------------------------------------------------------------------ children's tag
  private updateTag(dt: number, map: IMap): void {
    // one game at a time: the players within 8 tiles of the first one; everyone else just stands (unhidden)
    const all = this.tagKids;
    const anchor = all[0];
    const kids = anchor ? all.filter((k) => Math.hypot(k.e.x - anchor.e.x, k.e.y - anchor.e.y) < 8 * TILE) : [];
    for (const k of all) if (!kids.includes(k) && k.st.hidden) { k.e.local.hidden = false; k.st.hidden = false; }
    this.tagKids = kids;
    if (kids.length < 2) { for (const k of kids) { if (k.st.hidden) { k.e.local.hidden = false; k.st.hidden = false; } } this.tagKids = []; return; }
    this.tagFlip -= dt;
    if (this.tagFlip <= 0) { this.tagFlip = 5 + Math.random() * 4; this.tagDir *= -1; }
    for (const k of kids) { if (!k.st.hidden) { k.e.local.hidden = true; k.st.hidden = true; } }
    void map;
  }

  /** Give every hidden tag player back to the view (map change, system off). */
  unhideAll(): void {
    for (const k of this.tagKids) { k.e.local.hidden = false; k.st.hidden = false; }
    this.tagKids = [];
  }

  /** Tag positions: kids run one behind the other around a small loop centred on the group. */
  tagPositions(n: number, cx: number, cy: number, t: number, dir: number): { x: number; y: number; vx: number; vy: number }[] {
    const out: { x: number; y: number; vx: number; vy: number }[] = [];
    const w = 1.6 * dir;
    for (let i = 0; i < n; i++) {
      const ang = t * w + (i * Math.PI * 2) / n * 0.55;
      out.push({ x: cx + Math.cos(ang) * 26, y: cy + Math.sin(ang) * 13, vx: -Math.sin(ang) * w, vy: Math.cos(ang) * w * 0.5 });
    }
    return out;
  }

  draw(): void {
    const g = this.game;
    const r = (g as Partial<Game>).renderer;
    const sp = (g as Partial<Game>).sprites;
    this.drawn = 0;
    if (!r || !sp) return;
    const c = this.cmd;
    for (const { e, st } of this.active) {
      const a = st.act;
      if (!a) continue;
      if (a.prop && sp.has(a.prop.sprite)) {
        const p = this.point(e, a.prop.at, a.prop.dy ?? 0);
        const pr = a.prop;
        let frame = pr.frame ?? 0;
        if (pr.frames?.length) frame = pr.frames[Math.floor(e.animTime * (pr.fps ?? 2)) % pr.frames.length];
        const bob = pr.bob ? Math.round(Math.sin(g.now * 3 + e.id) * pr.bob) : 0;
        reset(c);
        c.sprite = pr.anim ? sp.animFrame(pr.sprite, pr.anim, e.animTime) : pr.sprite; c.frame = frame;
        c.x = Math.round(p.x + (pr.dx ?? 0)); c.y = Math.round(p.y + bob);
        c.flipX = e.facing === 'left';
        // in front of the body unless it faces away (then the prop is hidden behind it)
        c.sortY = e.y + (e.facing === 'up' ? -0.5 : 0.5) + (pr.at === 'ground' && e.facing === 'down' ? 12 : 0);
        c.layer = 'sorted';
        r.sprite(c); this.drawn++;
      }
      if (a.float && st.float && sp.has('living.float')) {
        const tip = this.point(e, 'pole');
        const fx0 = st.float.x, fy0 = st.float.y;
        const len = Math.hypot(fx0 - tip.x, fy0 - tip.y);
        if (sp.has('living.px') && len > 2) {
          reset(c);
          c.sprite = 'living.px'; c.x = tip.x; c.y = tip.y; c.scaleX = len; c.scaleY = 1;
          c.rot = Math.atan2(fy0 - tip.y, fx0 - tip.x); c.tint = [0.85, 0.85, 0.8]; c.alpha = 0.55; c.layer = 'sorted'; c.sortY = e.y + 1;
          r.sprite(c); this.drawn++;
        }
        reset(c);
        c.sprite = 'living.float'; c.frame = Math.floor(g.now * 1.6 + e.id) % 2; c.x = Math.round(fx0); c.y = Math.round(fy0);
        c.layer = 'sorted'; c.sortY = fy0;
        r.sprite(c); this.drawn++;
      }
    }
    this.drawTag();
  }

  private drawTag(): void {
    const kids = this.tagKids;
    const g = this.game;
    if (kids.length < 2) return;
    let cx = 0, cy = 0;
    for (const k of kids) { cx += k.e.x; cy += k.e.y; }
    cx /= kids.length; cy /= kids.length;
    if (!onScreen(g, cx, cy, 60)) return;
    const pos = this.tagPositions(kids.length, cx, cy, g.now, this.tagDir);
    const c = this.cmd;
    kids.forEach((k, i) => {
      const p = pos[i];
      const dir: Dir = Math.abs(p.vx) > Math.abs(p.vy) * 1.2 ? (p.vx < 0 ? 'left' : 'right') : p.vy < 0 ? 'up' : 'down';
      let frame;
      try { frame = g.sprites.animFrame(k.e.sprite, `walk.${dir}`, g.now * 1.4 + i * 0.13); } catch { return; }
      reset(c);
      c.sprite = frame; c.x = Math.round(p.x); c.y = Math.round(p.y); c.sortY = p.y; c.layer = 'sorted'; c.shadow = 'blob';
      g.renderer.sprite(c); this.drawn++;
    });
  }
}

function reset(c: SpriteCmd): void {
  c.frame = 0; c.flipX = false; c.scaleX = 1; c.scaleY = 1; c.rot = 0; c.alpha = 1; c.tint = undefined; c.z = 0;
  c.shadow = 'none'; c.layer = 'sorted'; c.sortY = undefined; c.lit = true; c.pal = undefined;
}
