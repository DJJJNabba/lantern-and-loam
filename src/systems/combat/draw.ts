/**
 * World-space drawing (every client): monster bodies (art sheets or placeholder blobs), hit flash, telegraph tells,
 * ground markers, health pips, projectiles and zones, weapon swings from the grip pixel, swing crescents, i-frame
 * blink. Cosmetic state lives in `entity.local` only. Sprite ids: src/art/combat/README.md.
 */
import type { Frame } from '@/core/art';
import type { Game } from '@/core/game';
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { RGB } from '@/core/types';
import type { Entity, EntityKind } from '@/core/world';
import { FEEL, resolveWeapon } from './formulas';
import { biomeOf, floorOf } from './mobs';
import { type DrawSwing, type Runtime, effectsOf, fx } from './runtime';

const HAND: Record<string, [number, number]> = { down: [5, -10], up: [-5, -13], left: [-4, -11], right: [4, -11] };
const RING_R = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80];
export const ringId = (r: number): string => `fx.combat.ring.${RING_R.find((x) => x >= r) ?? 80}`;
export const discId = (r: number): string => `fx.combat.disc.${RING_R.find((x) => x >= r) ?? 80}`;
const WARN: RGB = [1, 0.5, 0.32];
const WARN_HOT: RGB = [1, 0.8, 0.45];

interface MonVis { st: string; sq: number; stT: number; hs: number; flash: number; lastHit: number; mq: number; mkT: number; dust: number; alpha: number }
const vis = (e: Entity): MonVis => ((e.local as { v?: MonVis }).v ??= { st: '', sq: -1, stT: 0, hs: Number(e.data.hs ?? 0), flash: 0, lastHit: -99, mq: -1, mkT: 0, dust: 0, alpha: 1 });

const anchored = new WeakMap<Frame, Map<string, Frame>>();
function withAnchor(f: Frame, ax: number, ay: number): Frame {
  let m = anchored.get(f);
  if (!m) { m = new Map(); anchored.set(f, m); }
  const k = `${ax},${ay}`;
  let c = m.get(k);
  if (!c) { c = { ...f, ax, ay }; m.set(k, c); }
  return c;
}

function hashColor(id: string): RGB {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const hue = (h % 360) / 360;
  const f = (n: number) => { const k = (n + hue * 12) % 12; return 0.62 - 0.32 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}

const ANIM_OF: Record<string, string> = {
  idle: 'idle', dormant: 'idle', sleep: 'sleep', roost: 'idle', surface: 'idle', recover: 'idle', shell: 'idle', stun: 'hurt',
  wander: 'move', chase: 'move', hop: 'move', flee: 'move', return: 'move', hover: 'move', faded: 'move', drop: 'move',
  windup: 'windup', wake: 'windup', dig: 'windup', intro: 'idle', phase: 'hurt',
  attack: 'attack', active: 'attack', blink: 'attack', die: 'die', calm: 'die',
};

// ---------------------------------------------------------------------- monster kind visuals

/** Gentler hit / crit bursts than the stock presets (small light, few stars). */
export function definePresets(game: Game): void {
  const f = fx(game);
  if (!f?.definePreset) return;
  try {
    f.definePreset('combat.hit', {
      sprite: 'fx.hit', frames: 'life', count: 1, life: 0.16, height: 8, speed: 0, rot: [0, Math.PI * 2], lit: false,
      alpha: [1, 0.9, 0], scale: [0.6, 0.85, 0.9], thin: 1, with: ['hit_bits'],
    });
    f.definePreset('combat.crit', {
      sprite: 'fx.crit', frames: 'life', count: 1, life: 0.26, height: 8, speed: 0, rot: [-0.3, 0.3], lit: false,
      alpha: [1, 1, 0], scale: [0.7, 1.05, 1.1], thin: 1, with: ['hit_bits'],
      light: { radius: 30, color: [1, 0.85, 0.5], intensity: 0.8, seconds: 0.12 },
    });
  } catch { /* fx optional */ }
}

export function monsterVisuals(rt: Runtime): Pick<EntityKind, 'animate' | 'draw'> {
  return {
    animate(e, dt, game) {
      const v = vis(e);
      const st = String(e.data.st ?? 'idle');
      const sq = Number(e.data.sq ?? 0);
      if (st !== v.st || sq !== v.sq) {
        const was = v.st;
        v.st = st; v.sq = sq; v.stT = 0;
        if (was) onStateFx(game, e, st);
      }
      v.stT += dt;
      const mq = Number(e.data.mq ?? 0);
      if (mq !== v.mq || (st === 'windup' && v.stT === dt)) { v.mq = mq; v.mkT = 0; }
      v.mkT += dt;
      const hs = Number(e.data.hs ?? 0);
      if (hs !== v.hs) {
        v.hs = hs; v.flash = 0.14; v.lastHit = game.now;
        const crit = e.data.lc === 1;
        const by = e.y - Math.max(6, e.h / 2);
        fx(game)?.emit(crit ? 'combat.crit' : 'combat.hit', e.x, by, { local: true, mapId: e.mapId });
        // readability (fix-depths): a number never sits on a live telegraph — lift it above the warned area
        const tyTop = st === 'windup' && typeof e.data.mk === 'string' ? Number(e.data.ty ?? e.y) - Number(e.data.mr ?? 0) - 8 : Infinity;
        fx(game)?.text(String(e.data.ld ?? ''), e.x + (Math.random() - 0.5) * 6, Math.max(by - 44, Math.min(by - 10, tyTop)),
          { color: crit ? [1, 0.82, 0.3, 1] : [1, 1, 1, 1], local: true, mapId: e.mapId, rise: crit ? 22 : 16, font: crit ? 'body' : 'small' });
        try { fx(game)?.pop?.(`mon:${e.id}`, crit ? 1 : 0.7, 0.18); } catch { /* optional */ }
      }
      v.flash = Math.max(0, v.flash - dt);
      if (st === 'hidden' && game.world.current?.id === e.mapId) {
        v.dust -= dt;
        if (v.dust <= 0) { v.dust = 0.18; fx(game)?.emit('dust', e.x, e.y, { count: 1, local: true, mapId: e.mapId, scale: 0.6 }); }
      }
      e.animTime += dt;
      e.anim = ANIM_OF[st] ?? 'idle';
    },
    draw(e, r, game) { drawMonster(rt, e, r, game); },
  };
}

function onStateFx(game: Game, e: Entity, st: string): void {
  const f = fx(game);
  if (!f) return;
  if (st === 'die' || st === 'calm') {
    f.emit('poof', e.x, e.y - e.h / 2, { local: true, mapId: e.mapId, count: e.data.boss ? 24 : 10, scale: e.data.boss ? 1.8 : 1 });
    f.emit('sparkle', e.x, e.y - e.h / 2, { local: true, mapId: e.mapId, count: 4 });
  } else if (st === 'blink') {
    f.emit('poof', Number(e.data.bx ?? e.x), Number(e.data.by ?? e.y) - 4, { local: true, mapId: e.mapId, count: 6 });
  } else if (st === 'attack' && (e.data.mk === 'ripple' || game.content.monsters.find(String(e.data.m))?.ai === 'burrow')) {
    f.emit('dirt', e.x, e.y, { local: true, mapId: e.mapId, count: 10 });
  } else if (st === 'dig') f.emit('dirt', e.x, e.y, { local: true, mapId: e.mapId, count: 6 });
  else if (st === 'wake' || st === 'drop') f.emit('dust', e.x, e.y - 4, { local: true, mapId: e.mapId, count: 5 });
}

function drawMonster(rt: Runtime, e: Entity, r: IRenderer, game: Game): void {
  const v = vis(e);
  const st = v.st || String(e.data.st ?? 'idle');
  const def = game.content.monsters.find(String(e.data.m ?? ''));
  const sprites = game.sprites;
  if (!def || !sprites) return;
  const props = def.aiProps ?? {};
  let alpha = 1;
  const local = (() => { try { return game.player; } catch { return null; } })();
  const le = local?.entity;
  const dist = le ? Math.hypot(le.x - e.x, le.y - e.y) : 0;
  if (st === 'hidden' || st === 'dig' && v.stT > 0.25) return;
  if (st === 'faded') alpha = 0.14;
  if (props.stealth === true && local && !effectsOf(game, local).has('mistsight')) {
    const within = Number(props.visibleWithin ?? 40);
    alpha = Math.min(alpha, dist <= within ? 1 : st === 'windup' ? 0.45 : Math.max(0, 1 - (dist - within) / 12));
  }
  if (props.invisibleInFog === true && fogOf(game, e.mapId) > 0.4 && dist > 48 && !(local && effectsOf(game, local).has('mistsight'))) alpha = Math.min(alpha, st === 'windup' ? 0.4 : 0.12);
  v.alpha = alpha;
  if (alpha <= 0.01) return;
  // disguised jar mimic: draw the jar (tremble with jar_sense)
  if (st === 'disguised' && typeof props.disguise === 'string') {
    const id = `obj.${props.disguise}`;
    let dx = 0;
    if (local && dist < 80 && effectsOf(game, local).has('jar_sense')) dx = Math.sin(game.now * 40) * 0.8;
    r.sprite({ sprite: sprites.has(id) ? id : 'combat.blob.m', x: Math.round(e.x + dx), y: e.y, shadow: 'blob', ...(sprites.has(id) ? {} : { tint: [0.72, 0.5, 0.36] as RGB }) });
    return;
  }
  const flying = !!def.flying;
  let z = 0;
  if (flying && st !== 'roost') z = 10 + Math.sin(game.now * 5 + e.id) * 2;
  if (st === 'roost') z = 26;
  const ht = Number(e.data.ht ?? 0.35);
  if ((st === 'hop' || (st === 'attack' && def.ai === 'hop'))) { const k = Math.min(1, v.stT / ht); z += 4 * 9 * k * (1 - k); }
  let sx = 1, sy = 1;
  const wu = st === 'windup';
  if (wu || st === 'wake') {
    const k = Math.min(1, v.stT / Math.max(0.2, Number(e.data.wu ?? 0.5)));
    if (def.ai === 'hop' || def.ai === 'wander') { sx = 1 + 0.25 * k; sy = 1 - 0.22 * k; }
    else { sx = 1 + Math.sin(game.now * 40) * 0.04 * k; }
  }
  if (st === 'die' || st === 'calm') {
    const k = Math.min(1, v.stT / (e.data.boss ? 2.2 : 0.45));
    sx = 1 + 0.5 * k; sy = Math.max(0.05, 1 - k); alpha *= 1 - k * 0.6;
  }
  try { const pop = fx(game)?.popScale?.(`mon:${e.id}`); if (pop) { sx *= pop.sx; sy *= pop.sy; } } catch { /* optional */ }
  const flash = v.flash > 0 ? 0.75 : wu ? 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(v.stT * 22)) : 0;
  const tint: RGB | undefined = wu ? WARN_HOT : undefined;
  const sheet = e.sprite;
  const cmd: SpriteCmd = { sprite: '', x: Math.round(e.x), y: e.y, z, shadow: 'blob', alpha, scaleX: sx, scaleY: sy, flash, flipX: e.facing === 'left' };
  if (tint) cmd.tint = tint;
  if (sheet && sprites.has(sheet)) {
    const anim = pickAnim(game, sheet, v.flash > 0 ? 'hurt' : st === 'windup' || st === 'active' ? String(e.data.atk ?? '') : '', ANIM_OF[st] ?? 'idle', e.facing);
    cmd.sprite = anim ? sprites.animFrame(sheet, anim, e.animTime) : sprites.frame(sheet, 0);
  } else {
    const size = Math.max(e.w, e.h) * (def.boss ? 1.4 : 1);
    const id = size <= 11 ? 'combat.blob.s' : size <= 16 ? 'combat.blob.m' : size <= 24 ? 'combat.blob.l' : 'combat.blob.xl';
    cmd.sprite = sprites.frame(id, Math.floor(e.animTime * (st === 'idle' ? 2 : 6)) % 2);
    cmd.tint = tint ? [Math.min(1, hashColor(def.id)[0] + 0.3), hashColor(def.id)[1], hashColor(def.id)[2]] : hashColor(def.id);
  }
  // readability (fix-depths QD-12): in dark biomes a faint cool rim (an unlit, slightly larger silhouette behind the
  // sprite) keeps slate-on-slate monsters readable; `rt.client.rim = false` turns it off
  const rim = rt.client.rim === false ? 0 : rimOf(game, e.mapId);
  if (rim > 0 && alpha > 0.3 && !wu && v.flash <= 0) {
    r.sprite({ ...cmd, scaleX: sx * 1.14, scaleY: sy * 1.1, flash: 1, tint: [0.72, 0.84, 1], alpha: rim * alpha, lit: false, shadow: 'none', sortY: e.y - 0.05 });
  }
  r.sprite(cmd);
  if (wu && alpha > 0.3) r.sprite({ sprite: 'fx.combat.tell', x: Math.round(e.x), y: Math.round(e.y - e.h - z - 6 - Math.abs(Math.sin(v.stT * 10)) * 2), layer: 'overhead', lit: false, alpha: Math.min(1, v.stT * 6) });
  // health pips (regular monsters, after being hit)
  const hp = Number(e.data.hp ?? 0), mhp = Number(e.data.mhp ?? 1);
  if (!def.boss && hp < mhp && hp > 0 && game.now - v.lastHit < 5 && alpha > 0.3) {
    const w = Math.max(10, Math.min(24, e.w + 4));
    const x0 = Math.round(e.x - w / 2), y0 = Math.round(e.y - e.h - z - 5);
    r.sprite({ sprite: 'fx.px', x: x0 - 1, y: y0 - 1, scaleX: w + 2, scaleY: 4, tint: [0.12, 0.08, 0.1], layer: 'overhead', lit: false, alpha: 0.85 });
    const k = hp / mhp;
    r.sprite({ sprite: 'fx.px', x: x0, y: y0, scaleX: Math.max(1, Math.round(w * k)), scaleY: 2, tint: k > 0.5 ? [0.55, 0.9, 0.45] : k > 0.25 ? [1, 0.8, 0.3] : [1, 0.4, 0.3], layer: 'overhead', lit: false });
  }
}

function pickAnim(game: Game, sheet: string, special: string, base: string, facing: string): string | null {
  const s = game.sprites;
  const tries = [special && `${special}.${facing}`, special, `${base}.${facing}`, base, `idle.${facing}`, 'idle'];
  for (const t of tries) if (t && s.anim(sheet, t)) return t;
  return null;
}

/** Rim strength for a map: 0 in lit places, ~0.3 in the dark biomes (gen.darkness ≥ 0.45). */
export function rimOf(game: Game, mapId: string): number {
  const f = floorOf(game, mapId);
  const g = ((f ? biomeOf(game, f) : undefined)?.gen ?? {}) as Record<string, unknown>;
  const dark = typeof g.darkness === 'number' ? g.darkness : 0;
  return dark >= 0.45 ? 0.22 + 0.12 * Math.min(1, (dark - 0.45) / 0.4) : 0;
}

export function fogOf(game: Game, mapId: string): number {
  const f = floorOf(game, mapId);
  const b = f ? biomeOf(game, f) : undefined;
  const g = (b?.gen ?? {}) as Record<string, unknown>;
  return typeof g.fog === 'number' ? g.fog : 0;
}

// ---------------------------------------------------------------------- hazards

export function projDraw(e: Entity, r: IRenderer, game: Game): void {
  const d = e.data;
  const t = e.animTime;
  const ring = d.ring as number[] | undefined;
  const arc = d.arc as number[] | undefined;
  if (ring) { drawRing(r, e.x, e.y, ring[0] * t, ring[2], d.p === 'moon_ring' ? [0.85, 0.9, 1] : [1, 0.85, 0.55], Math.max(0.2, 1 - (ring[0] * t) / ring[1])); return; }
  if (arc) {
    const [sx, sy, tx, ty, T, , rr] = arc;
    const k = Math.min(1, t / T);
    // landing marker shown for the whole flight (≥ 0.5 s)
    marker(r, 'circle', tx, ty, rr, 0, 0, k, game.now);
    const x = sx + (tx - sx) * k, y = sy + (ty - sy) * k;
    const z = 4 * 26 * k * (1 - k) + 6 * (1 - k);
    r.sprite({ sprite: `fx.combat.${d.p}`, x: Math.round(x), y: Math.round(y), z, shadow: 'blob', lit: false });
    return;
  }
  const ang = Math.atan2(Number(d.vy ?? e.vy) || 0, Number(d.vx ?? e.vx) || 1);
  const id = `fx.combat.${d.p}`;
  r.sprite({ sprite: game.sprites.has(id) ? id : 'fx.combat.water_bead', frame: Math.floor(t * 10) % 2, x: Math.round(e.x), y: Math.round(e.y), z: 4, rot: d.p === 'ore_shard' ? ang : 0, shadow: 'blob', lit: false });
  if (d.p === 'homing_flame') r.light({ x: e.x, y: e.y - 4, radius: 28, color: [0.45, 0.65, 1], intensity: 0.8, flicker: 0.4 });
}

export function zoneDraw(e: Entity, r: IRenderer, game: Game): void {
  const d = e.data;
  const t = e.animTime;
  const z = String(d.z);
  const rr = Number(d.r ?? 12);
  const warn = Number(d.warn ?? 0);
  const act = Number(d.act ?? 0.2);
  if (t < warn) { marker(r, 'circle', e.x, e.y, rr, 0, 0, t / Math.max(0.01, warn), game.now); return; }
  const left = warn + act - t;
  const fade = Math.max(0, Math.min(1, left / 0.4));
  const ground = (color: RGB, a: number) => r.sprite({ sprite: discId(rr), x: Math.round(e.x), y: Math.round(e.y), layer: 'ground', tint: color, alpha: a * fade, lit: true });
  switch (z) {
    case 'slime': ground([0.45, 0.85, 1], 0.45); break;
    case 'brine': case 'puddle': ground([0.55, 0.5, 0.75], 0.5); break;
    case 'embers': case 'lava':
      ground([1, 0.45, 0.15], 0.55);
      r.light({ x: e.x, y: e.y, radius: rr * 2, color: [1, 0.5, 0.2], intensity: 0.5 * fade, flicker: 0.5 });
      if (Math.random() < 0.04) fx(game)?.emit('ember', e.x, e.y, { count: 1, local: true, mapId: e.mapId });
      break;
    case 'ash': case 'fog': case 'dust': {
      const col: RGB = z === 'ash' ? [0.45, 0.42, 0.42] : z === 'dust' ? [0.85, 0.75, 1] : [0.9, 0.95, 1];
      r.sprite({ sprite: discId(rr), x: Math.round(e.x), y: Math.round(e.y), layer: 'overhead', tint: col, alpha: 0.55 * fade, lit: false });
      if (Math.random() < 0.15) fx(game)?.emit(z === 'dust' ? 'glow_motes' : 'mist_puff', e.x + (Math.random() - 0.5) * rr, e.y - 4, { count: 1, local: true, mapId: e.mapId });
      break;
    }
    case 'strike': case 'vent':
      if (t - warn < 0.3) {
        r.sprite({ sprite: ringId(rr), frame: 0, x: Math.round(e.x), y: Math.round(e.y), layer: 'ground', tint: [1, 0.95, 0.8], alpha: 1 - (t - warn) / 0.3, lit: false });
        if (t - warn < 0.02) fx(game)?.emit(z === 'vent' ? 'steam' : 'stone', e.x, e.y, { count: 8, local: true, mapId: e.mapId });
      }
      break;
    case 'votive': {
      const lit = d.v === 1;
      r.sprite({ sprite: 'fx.combat.votive', frame: lit ? 0 : 1, x: Math.round(e.x), y: Math.round(e.y), lit: !lit });
      if (lit) r.light({ x: e.x, y: e.y - 8, radius: 40, color: [1, 0.85, 0.55], intensity: 0.9, flicker: 0.3 });
      break;
    }
    default: break;
  }
}

/** Dotted ring with one gap (sound / moonlight rings). */
function drawRing(r: IRenderer, x: number, y: number, rad: number, gap: number, color: RGB, alpha: number): void {
  if (rad < 2) return;
  const n = Math.max(8, Math.floor((rad * Math.PI * 2) / 5));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let dd = (a - gap) % (Math.PI * 2); if (dd > Math.PI) dd -= Math.PI * 2; if (dd < -Math.PI) dd += Math.PI * 2;
    if (Math.abs(dd) < 0.36) continue;
    r.sprite({ sprite: 'fx.shape.dot', x: Math.round(x + Math.cos(a) * rad) - 1, y: Math.round(y + Math.sin(a) * rad) - 1, layer: 'fx', tint: color, alpha, lit: false });
  }
}

// ---------------------------------------------------------------------- telegraph markers

/**
 * Ground telegraph. `k` = windup progress 0..1 (the warning fills in, then flashes hot just before it lands).
 * Kinds: circle | ring | ripple | line | cone | arc | fan.
 */
export function marker(r: IRenderer, mk: string, x: number, y: number, rad: number, ang: number, arc: number, k: number, now: number): void {
  const pulse = 0.65 + 0.35 * Math.sin(now * 18);
  const hot = k > 0.8;
  const col: RGB = hot ? WARN_HOT : WARN;
  const a = (hot ? 0.95 : 0.7) * pulse;
  const X = Math.round(x), Y = Math.round(y);
  switch (mk) {
    case 'circle': case 'ring': case 'ripple': {
      r.sprite({ sprite: ringId(rad), frame: mk === 'ring' ? 1 : 0, x: X, y: Y, layer: 'ground', tint: col, alpha: a, lit: false });
      if (mk !== 'ring') r.sprite({ sprite: discId(Math.max(6, rad * Math.min(1, k))), x: X, y: Y, layer: 'ground', tint: col, alpha: 0.45, lit: false });
      if (mk === 'ripple') r.sprite({ sprite: ringId(Math.max(6, rad * ((now * 1.6) % 1))), frame: 1, x: X, y: Y, layer: 'ground', tint: [0.75, 0.6, 0.45], alpha: 0.7, lit: false });
      return;
    }
    case 'line': dashes(r, X, Y, ang, rad, k, col, a); return;
    case 'fan': {
      const count = Math.max(2, arc || 3);
      for (let i = 0; i < count; i++) dashes(r, X, Y, ang + (i - (count - 1) / 2) * (20 * Math.PI / 180), rad, k, col, a);
      return;
    }
    case 'cone': case 'arc': {
      const half = ((arc || 60) / 2) * (Math.PI / 180);
      dashes(r, X, Y, ang - half, rad, k, col, a * 0.8);
      dashes(r, X, Y, ang + half, rad, k, col, a * 0.8);
      const n = Math.max(4, Math.floor((half * 2 * rad) / 6));
      for (const rr of [rad, rad * Math.max(0.25, Math.min(1, k))]) {
        for (let i = 0; i <= n; i++) {
          const aa = ang - half + (i / n) * half * 2;
          r.sprite({ sprite: 'fx.shape.dot', x: Math.round(X + Math.cos(aa) * rr) - 1, y: Math.round(Y + Math.sin(aa) * rr) - 1, layer: 'ground', tint: col, alpha: rr === rad ? a : 0.5, lit: false });
        }
      }
      return;
    }
    default: return;
  }
}

function dashes(r: IRenderer, x: number, y: number, ang: number, len: number, k: number, col: RGB, a: number): void {
  const n = Math.max(2, Math.floor(len / 6));
  const c = Math.cos(ang), s = Math.sin(ang);
  const filled = Math.floor(n * Math.min(1, k));
  for (let i = 1; i <= n; i++) {
    r.sprite({ sprite: 'fx.combat.dash', x: Math.round(x + c * i * 6), y: Math.round(y + s * i * 6), rot: ang, layer: 'ground', tint: i <= filled ? col : [0.8, 0.6, 0.5], alpha: i <= filled ? a : a * 0.45, lit: false });
  }
  r.sprite({ sprite: 'fx.combat.chevron', x: Math.round(x + c * (n + 1) * 6), y: Math.round(y + s * (n + 1) * 6), rot: ang, layer: 'ground', tint: col, alpha: a, lit: false });
}

/** Markers of every winding-up monster on the current map. */
export function drawMarkers(game: Game, r: IRenderer): void {
  const map = game.world.current;
  if (!map) return;
  for (const e of map.entities) {
    if (e.kind !== 'monster') continue;
    const mk = e.data.mk;
    if (typeof mk !== 'string') continue;
    const v = vis(e);
    if (v.alpha < 0.3 && mk !== 'circle' && mk !== 'ripple') continue;
    const wu = Math.max(0.2, Number(e.data.wu ?? 0.5));
    marker(r, mk, Number(e.data.tx ?? e.x), Number(e.data.ty ?? e.y), Number(e.data.mr ?? 12), Number(e.data.ang ?? 0), Number(e.data.arc ?? 0), v.mkT / wu, game.now);
  }
}

// ---------------------------------------------------------------------- player swings, crescents, blink

const ARC_TINT: Record<string, RGB> = { blade: [0.86, 0.95, 1], sickle: [0.82, 1, 0.82], staff: [1, 0.94, 0.72], mallet: [1, 0.86, 0.66], fist: [1, 1, 1], tool: [1, 1, 1] };

export function drawPlayers(game: Game, r: IRenderer): void {
  const map = game.world.current;
  if (!map) return;
  for (const e of map.entities) {
    if (e.kind !== 'player') continue;
    const cs = (e.local as { cswing?: DrawSwing }).cswing;
    if (cs) drawSwing(game, r, e, cs);
    const blink = (e.local as { cblink?: number }).cblink ?? 0;
    if (blink > 0 && Math.floor(blink * 14) % 2 === 0) {
      const sheet = (e.local as { sheet?: string }).sheet ?? e.sprite;
      if (game.sprites.has(sheet)) {
        const f = game.sprites.animFrame(sheet, e.anim, e.animTime);
        r.sprite({ sprite: f, x: e.x, y: e.y, sortY: e.y + 0.2, flash: 1, tint: [1, 0.55, 0.5], alpha: 0.7 });
      }
    }
  }
}

function swingAngle(cs: DrawSwing, k: number, now: number): { phi: number; push: number } {
  const D = Math.PI / 180;
  const rev = cs.combo === 1 ? -1 : 1;
  switch (cs.fam) {
    case 'blade': { const span = cs.combo === 2 ? 100 : 70; return { phi: cs.ang + rev * (-span + 2 * span * k) * D, push: 0 }; }
    case 'sickle': return { phi: cs.ang + (-110 + 220 * k) * D, push: -2 };
    case 'staff': return { phi: cs.ang, push: -6 + 18 * Math.sin(Math.min(1, k) * Math.PI * 0.5) };
    case 'mallet':
      if (cs.charging) return { phi: cs.ang - 150 * D + Math.sin(now * 30) * 3 * D * (0.3 + cs.charge), push: -3 };
      return { phi: cs.ang + (-150 + 150 * k) * D, push: 2 * k };
    default: return { phi: cs.ang, push: -2 + 8 * k };
  }
}

function drawSwing(game: Game, r: IRenderer, e: Entity, cs: DrawSwing): void {
  const sprites = game.sprites;
  const dir = e.facing;
  const k0 = Math.min(1, cs.t / Math.max(0.01, cs.impact));
  const ease = cs.fam === 'mallet' ? k0 * k0 * k0 : k0 * k0 * (3 - 2 * k0);
  const after = cs.t > cs.impact ? Math.min(1, (cs.t - cs.impact) / Math.max(0.05, cs.dur - cs.impact)) : 0;
  const { phi, push } = swingAngle(cs, ease, game.now);
  const [hx, hy] = HAND[dir] ?? HAND.down;
  const px = e.x + hx + Math.cos(cs.ang) * (push - (cs.fam === 'staff' ? after * 8 : 0));
  const py = e.y + hy + Math.sin(cs.ang) * (push - (cs.fam === 'staff' ? after * 8 : 0));
  const sortY = e.y + (dir === 'up' ? -0.5 : 0.5);
  if (cs.item) {
    const id = game.content.items.find(cs.item)?.sprite ?? `item.${cs.item}`;
    if (sprites.has(id)) {
      const f = sprites.frame(id, 0);
      const grip = (f.meta?.grip as [number, number] | undefined) ?? [3, 12];
      r.sprite({ sprite: withAnchor(f, grip[0], grip[1]), x: px, y: py, rot: phi + Math.PI / 4, sortY, flash: cs.charging && cs.charge >= 1 ? 0.35 + 0.25 * Math.sin(game.now * 20) : 0 });
    }
  }
  // crescent: from just before impact, 5 frames of 40 ms
  const ct = cs.t - cs.impact + 0.04;
  if (ct >= 0 && ct < 0.2 && cs.fam !== 'tool') {
    const frame = Math.min(4, Math.floor(ct / 0.04));
    const fam = cs.fam === 'fist' ? 'blade' : cs.fam;
    const reach = resolveWeapon(cs.item ? game.content.items.find(cs.item) : undefined).reach;
    drawArc(r, fam, frame, e.x, e.y - 6, cs.ang, cs.combo === 1, ARC_TINT[cs.fam] ?? ARC_TINT.blade, reach, cs.charge);
  }
  if (cs.fam === 'mallet' && cs.t >= cs.impact && cs.t < cs.impact + 0.5) {
    const d = 30 * 0.55;
    const cx = e.x + Math.cos(cs.ang) * d, cy = e.y + Math.sin(cs.ang) * d;
    const fr = Math.min(3, Math.floor((cs.t - cs.impact) / 0.1));
    r.sprite({ sprite: cs.charge > 0.5 ? 'fx.combat.crack.big' : 'fx.combat.crack', frame: fr, x: Math.round(cx), y: Math.round(cy), layer: 'ground', alpha: 1 - Math.max(0, cs.t - cs.impact - 0.3) / 0.2 });
    const rr = FEEL.mallet.splash + 10 * cs.charge;
    r.sprite({ sprite: ringId(rr * (0.5 + (cs.t - cs.impact) * 2)), frame: 1, x: Math.round(cx), y: Math.round(cy), layer: 'ground', tint: [1, 0.92, 0.75], alpha: Math.max(0, 1 - (cs.t - cs.impact) * 3), lit: false });
  }
}

/** Crescent sheets are baked facing east (`.r`) and south-east (`.d`); 8-way snapped and mirrored for reverse sweeps. */
function drawArc(r: IRenderer, fam: string, frame: number, x: number, y: number, ang: number, reverse: boolean, tint: RGB, reach: number, charge: number): void {
  const oct = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  const diag = oct % 2 === 1;
  const base = diag ? (oct - 1) * (Math.PI / 4) : oct * (Math.PI / 4);
  const id = `fx.combat.arc.${fam}.${diag ? 'd' : 'r'}`;
  let rot = base, flipX = false;
  if (reverse) { flipX = true; rot = diag ? base - Math.PI / 2 : base + Math.PI; }
  void reach; void charge;
  r.sprite({ sprite: id, frame, x: Math.round(x), y: Math.round(y), rot, flipX, layer: 'fx', tint, lit: false, alpha: 0.95 });
}
