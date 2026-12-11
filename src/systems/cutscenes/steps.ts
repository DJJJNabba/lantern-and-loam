/**
 * The visual step verbs (everything that is not control flow or an outcome). Each handler gets the step, the run
 * (vars, skipping, wait) and the stage (local theatre, null when headless). All verbs are documented in README.md.
 */
import type { CutsceneStep } from '@/core/apis';
import type { Game } from '@/core/game';
import type { AtmosphereState, Layer } from '@/core/render';
import type { SayOpts } from '@/core/ui';
import { TILE, type Dir, type Json, type RGB } from '@/core/types';
import { ATMO_PRESETS } from './atmo';
import type { Run } from './runner';
import { num, type Actor, type Stage } from './stage';
import type { StepHandler, Target } from './types';
import { VILLAGER_VOICE } from '@/systems/soundscape/families';

type S = CutsceneStep & Record<string, unknown>;

const PACE: Record<string, number> = { slow: 28, walk: 48, brisk: 64, run: 90 };

function dirToward(dx: number, dy: number, fallback: Dir): Dir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

/** Dismiss the dialogue box (the UI exposes no public cancel yet; see README). */
export function dismissDialogue(game: Game): void {
  const ui = (game as Partial<Game>).ui as unknown as { dialogue?: { clear?: () => void } } | undefined;
  try { ui?.dialogue?.clear?.(); } catch { /* optional */ }
}

function sheetFor(game: Game, s: S): { sheet: string; real: 'npc' | 'player' | null; npc?: string } {
  const g = game as Partial<Game>;
  if (typeof s.sheet === 'string') return { sheet: s.sheet, real: null };
  if (s.player) {
    const id = g.player?.id;
    const own = id && g.sprites?.has(`char.player.${id}`) ? `char.player.${id}` : g.sprites?.has('char.player') ? 'char.player' : 'ref.char.player';
    return { sheet: own, real: 'player' };
  }
  if (typeof s.npc === 'string') return { sheet: `char.${s.npc}`, real: 'npc', npc: s.npc };
  return { sheet: '', real: null };
}

/** `actor`: spawn / update / tween / remove a local clone. */
const actor: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const id = String(s.id ?? s.actor ?? s.npc ?? (s.player ? 'player' : ''));
  if (!id) return;
  if (s.remove) { stage.actors.delete(id); return; }
  let a = stage.actors.get(id);
  const seconds = num(s.s, 0);
  if (!a) {
    const src = sheetFor(stage.game, s);
    let at = stage.resolve(s.at as Target | undefined ?? (src.real === 'player' ? 'player' : undefined));
    if (src.real === 'player' && s.at === undefined) {
      const e = (stage.game as Partial<Game>).player?.entity;
      if (e) at = { x: e.x, y: e.y };
    }
    const facing = (s.facing as Dir) ?? ((stage.game as Partial<Game>).player?.facing && src.real === 'player' ? (stage.game as Partial<Game>).player!.facing : 'down');
    a = stage.addActor(id, {
      sheet: src.sheet, x: at.x, y: at.y, facing, anim: String(s.anim ?? 'idle'),
      alpha: seconds > 0 ? 0 : num(s.alpha, 1), z: num(s.z, 0), scale: num(s.scale, 1), flip: !!s.flip,
      lit: s.lit !== false, layer: (s.layer as Layer) ?? 'sorted', shadow: (s.shadow as Actor['shadow']) ?? (s.glow ? 'none' : 'blob'),
      bob: num(s.bob, 0), frame: typeof s.frame === 'number' ? s.frame : null,
    });
    if (s.light) a.light = lightOf(s.light);
    if (src.real && s.hideReal !== false) stage.hideReal(src.real, src.npc);
    if (seconds > 0) { const target = num(s.alpha, 1), A = a; await stage.tween(seconds, (k) => { A.alpha = target * k; }); }
    return;
  }
  // update an existing actor (tween numeric fields when `s` is given)
  // a later sheet swap to a sprite this build does not have keeps the current one (optional art, e.g. unmasked Corra)
  if (typeof s.sheet === 'string' && (s.sheet === a.sheet || !(stage.game as Partial<Game>).sprites || (stage.game as Partial<Game>).sprites!.has(s.sheet))) { a.sheet = s.sheet; a.cache = null; }
  if (s.facing) a.facing = s.facing as Dir;
  if (s.anim) { a.anim = String(s.anim); a.animT = 0; }
  if (s.flip !== undefined) a.flip = !!s.flip;
  if (s.hidden !== undefined) a.hidden = !!s.hidden;
  if (s.lit !== undefined) a.lit = !!s.lit;
  if (typeof s.frame === 'number' || s.frame === null) a.frame = s.frame as number | null;
  if (s.light !== undefined) a.light = s.light ? lightOf(s.light) : null;
  if (s.layer) a.layer = s.layer as Layer;
  const A = a;
  const from = { x: a.x, y: a.y, z: a.z, alpha: a.alpha, scale: a.scale };
  const to = { ...from };
  if (s.at !== undefined) { const p = stage.resolve(s.at as Target); to.x = p.x; to.y = p.y; }
  if (typeof s.z === 'number') to.z = s.z;
  if (typeof s.alpha === 'number') to.alpha = s.alpha;
  if (typeof s.scale === 'number') to.scale = s.scale;
  await stage.tween(seconds, (k) => {
    A.x = from.x + (to.x - from.x) * k; A.y = from.y + (to.y - from.y) * k; A.z = from.z + (to.z - from.z) * k;
    A.alpha = from.alpha + (to.alpha - from.alpha) * k; A.scale = from.scale + (to.scale - from.scale) * k;
  }, String(s.ease ?? 'sine'));
};

function lightOf(v: unknown): Actor['light'] {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { radius: num(o.radius, 64), color: (o.color as RGB) ?? [0.55, 0.95, 0.95], intensity: num(o.intensity, 1), dy: num(o.dy, -16), flicker: num(o.flicker, 0.05) };
}

/** `move`: walk an actor through waypoints (`to` or `path`), optionally path-finding. */
const move: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const a = stage.actors.get(String(s.actor ?? s.id));
  if (!a) return;
  const pace = typeof s.pace === 'number' ? s.pace : PACE[String(s.pace ?? 'walk')] ?? PACE.walk;
  let pts: { x: number; y: number }[] = [];
  const list = (Array.isArray(s.path) ? s.path : [s.to]) as Target[];
  for (const t of list) if (t !== undefined) pts.push(stage.resolve(t));
  if (s.find && pts.length) {
    const w = (stage.game as Partial<Game>).world, end = pts[pts.length - 1];
    const path = w && stage.mapId ? w.findPath(stage.mapId, { tx: Math.floor(a.x / TILE), ty: Math.floor(a.y / TILE) }, { tx: Math.floor(end.x / TILE), ty: Math.floor(end.y / TILE) }, { allowAdjacent: false }) : null;
    if (path?.length) pts = [...path.slice(0, -1).map((p) => ({ x: p.tx * TILE + TILE / 2, y: p.ty * TILE + TILE - 2 })), end];
  }
  const walkAnim = String(s.anim ?? 'walk');
  const go = async () => {
    for (const p of pts) {
      const fx = a.x, fy = a.y, dx = p.x - fx, dy = p.y - fy, d = Math.hypot(dx, dy);
      if (d < 0.5) continue;
      a.facing = dirToward(dx, dy, a.facing);
      if (a.anim !== walkAnim) { a.anim = walkAnim; a.animT = 0; }
      await stage.tween(d / pace, (k) => { a.x = fx + dx * k; a.y = fy + dy * k; }, 'linear');
    }
    a.anim = String(s.then ?? 'idle'); a.animT = 0;
    if (s.facing) a.facing = s.facing as Dir;
  };
  if (s.wait === false) { void go(); return; }
  await go();
};

const face: StepHandler = (step, _run, stage) => {
  if (!stage) return;
  const s = step as S;
  const a = stage.actors.get(String(s.actor ?? s.id));
  if (!a) return;
  if (s.dir) a.facing = s.dir as Dir;
  else if (s.toward !== undefined) { const p = stage.resolve(s.toward as Target); a.facing = dirToward(p.x - a.x, p.y - a.y, a.facing); }
  a.cache = null;
};

const anim: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const a = stage.actors.get(String(s.actor ?? s.id));
  if (!a) return;
  a.anim = String(s.anim ?? 'idle'); a.animT = 0;
  const hold = typeof s.s === 'number' ? s.s : s.wait ? stage.animSeconds(a, a.anim) : 0;
  if (hold > 0) {
    await run.wait(hold);
    if (s.then !== null) { a.anim = String(s.then ?? 'idle'); a.animT = 0; }
  }
};

const emote: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const a = stage.actors.get(String(s.actor ?? s.id ?? 'player'));
  if (!a) return;
  const dur = num(s.s, 1.6);
  a.emote = { id: String(s.emote ?? 'exclaim'), t: 0, dur };
  if (s.sfx !== false) sfx(stage.game, ['ui.pop', 'ui.toast'], { volume: 0.4 });
  if (s.wait) await run.wait(dur);
};

/** `say`: dialogue box (speaker, portrait emotion, pages, optional choices -> variable). */
const say: StepHandler = async (step, run, stage) => {
  const s = step as S;
  const g = (stage?.game ?? null) as Partial<Game> | null;
  const choices = Array.isArray(s.choices) ? (s.choices as string[]) : undefined;
  const def = num(s.default, 0);
  const setVar = String(s.set ?? 'choice');
  const ui = g?.ui;
  if (!ui || run.skipping) { if (choices) run.vars[setVar] = def; return; }
  let speaker = s.speaker as string | undefined, portrait = s.portrait as string | undefined;
  if (typeof s.npc === 'string') {
    speaker ??= g.content?.npcs.find(s.npc)?.name ?? s.npc[0].toUpperCase() + s.npc.slice(1);
    portrait ??= `portrait.${s.npc}`;
  }
  // optional portraits (`portrait.sable.unmasked`): fall back to the villager's own, else none
  if (portrait && g.sprites && !g.sprites.has(portrait)) portrait = typeof s.npc === 'string' && g.sprites.has(`portrait.${s.npc}`) ? `portrait.${s.npc}` : undefined;
  if (s.actor && stage) { const a = stage.actors.get(String(s.actor)); if (a && s.emote) a.emote = { id: String(s.emote), t: 0, dur: 1.4 }; }
  const opts: SayOpts = { text: (s.text as string | string[]) ?? '', speaker, portrait, emotion: s.emotion as string | undefined, choices, voice: (s.voice as string | undefined) ?? (typeof s.npc === 'string' ? VILLAGER_VOICE[s.npc] : undefined) };
  const pick = await run.until(ui.say(opts), () => { if (stage) dismissDialogue(stage.game); return def; });
  if (choices) run.vars[setVar] = pick < 0 ? def : pick;
};

/** `whisper`: a Warden's near-wordless speech, centred, glowing, max two lines per page. */
const whisper: StepHandler = async (step, run, stage) => {
  if (!stage || run.skipping) return;
  const s = step as S;
  const pages = (Array.isArray(s.text) ? s.text : [s.text ?? '']) as string[];
  for (const page of pages) {
    if (run.skipping) break;
    const w = { text: String(page), alpha: 0, speaker: s.speaker as string | undefined };
    stage.whisper = w;
    await stage.tween(0.9, (k) => { w.alpha = k; });
    const auto = typeof s.s === 'number' ? s.s : 1.8 + String(page).length * 0.055;
    let t = 0;
    while (!run.skipping && t < auto) { await run.wait(1 / 30); t += 1 / 30; if (t > 0.5 && stage.confirm) break; }
    await stage.tween(0.6, (k) => { w.alpha = 1 - k; });
  }
  stage.whisper = null;
};

/** `card`: a vignette card (title + text), e.g. a boon happening on another map. */
const card: StepHandler = async (step, run, stage) => {
  if (!stage || run.skipping) return;
  const s = step as S;
  const c = { title: String(s.title ?? ''), text: String(s.text ?? ''), icon: s.icon as string | undefined, alpha: 0 };
  stage.card = c;
  await stage.tween(0.5, (k) => { c.alpha = k; });
  const hold = num(s.s, 3.5);
  let t = 0;
  while (!run.skipping && t < hold) { await run.wait(1 / 30); t += 1 / 30; if (t > 0.6 && stage.confirm) break; }
  await stage.tween(0.5, (k) => { c.alpha = 1 - k; });
  stage.card = null;
};

const fade: StepHandler = async (step, run, stage) => {
  const s = step as S;
  const fx = (stage?.game as Partial<Game> | undefined)?.fx;
  const to = String(s.to ?? 'black');
  const seconds = run.skipping ? 0.01 : num(s.s, 0.6);
  if (!fx) { await run.wait(seconds); return; }
  if (to === 'white') { fx.flash([1, 1, 0.96, 1], seconds); await run.wait(seconds); return; }
  stage?.markFaded(to === 'black');
  await run.until(fx.fade(to === 'clear' ? 'clear' : 'black', seconds), () => undefined);
};

const camera: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const cam = (stage.game as Partial<Game>).camera;
  if (s.zoom !== undefined) stage.setZoom(s.zoom === 'reset' ? 'reset' : num(s.zoom, 2));
  if (s.shake !== undefined && cam) cam.shake(num(s.shake, 2), num(s.s, 0.4));
  if (s.reset) { stage.follow = null; try { cam?.follow(null); } catch { /* optional */ } return; }
  if (s.follow !== undefined) { await stage.holdCamera(); stage.follow = s.follow ? String(s.follow) : null; return; }
  if (s.pan !== undefined && cam) {
    await stage.holdCamera();
    stage.follow = null;
    const p0 = stage.resolve(s.pan as Target);
    const p = stage.clampCam(p0.x, p0.y - num(s.lift, 12));
    const seconds = run.skipping ? 0 : num(s.s, 1.2);
    const pan = cam.panTo(p.x, p.y, seconds);
    if (s.wait === false) return;
    await run.until(pan, () => { void cam.panTo(p.x, p.y, 0); return undefined; });
  }
};

function sfx(game: Game, ids: string | string[], opts: Record<string, unknown> = {}): void {
  const g = game as Partial<Game>;
  if (!g.audio) return;
  const list = Array.isArray(ids) ? ids : [ids];
  const reg = g.content?.sfx;
  const id = reg && reg.all().length ? list.find((i) => reg.has(i)) ?? null : list[0];
  if (!id) return;
  try { g.audio.sfx(id, { local: true, ...opts }); } catch { /* optional */ }
}

const sfxStep: StepHandler = (step, run, stage) => {
  if (!stage || run.skipping) return;
  const s = step as S;
  const ids = (Array.isArray(s.id) ? s.id : [s.id]) as string[];
  const opts: Record<string, unknown> = { volume: num(s.volume, 1), pitch: num(s.pitch, 1) };
  if (s.at !== undefined) { const p = stage.resolve(s.at as Target); opts.x = p.x; opts.y = p.y; opts.mapId = stage.mapId; }
  sfx(stage.game, ids, opts);
};

const music: StepHandler = (step, _run, stage) => {
  if (!stage) return;
  const s = step as S;
  stage.setMusic(s.id === null || s.id === undefined ? null : String(s.id), num(s.fade, 2));
};

const ambience: StepHandler = (step, _run, stage) => {
  const a = (stage?.game as Partial<Game> | undefined)?.audio;
  if (!a) return;
  const s = step as S;
  try { a.ambience((s.layers as Record<string, number>) ?? {}, { fade: num(s.fade, 2) }); } catch { /* optional */ }
};

const atmosphereStep: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const seconds = num(s.s, 2);
  if (s.clear) { const p = stage.atmosphere(null, seconds); if (s.wait) await p; return; }
  const look = { ...(ATMO_PRESETS[String(s.preset ?? '')] ?? {}), ...((s.set as Partial<AtmosphereState>) ?? {}) };
  const p = stage.atmosphere(look, seconds);
  if (s.wait) await p;
};

const fxStep: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const fx = (stage.game as Partial<Game>).fx;
  const s = step as S;
  if (!fx) return;
  const times = Math.max(1, num(s.repeat, 1));
  for (let i = 0; i < times; i++) {
    if (run.skipping) return;
    const p = stage.resolve(s.at as Target | undefined);
    const o: Record<string, unknown> = { local: true, mapId: stage.mapId ?? undefined };
    for (const k of ['count', 'color', 'scale', 'z', 'speed', 'spread', 'angle', 'sprite']) if (s[k] !== undefined) o[k] = s[k];
    try { fx.emit(String(s.preset ?? 'sparkle'), p.x + num(s.dx, 0), p.y + num(s.dy, 0), o); } catch { /* optional */ }
    if (i < times - 1) await run.wait(num(s.every, 0.5));
  }
};

/** `light`: a named local light; tween radius/intensity; `off: true` fades it away. */
const light: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  const id = String(s.id ?? 'light');
  const seconds = num(s.s, 0);
  let L = stage.lights.get(id);
  if (s.off) {
    if (!L) return;
    const r0 = L.intensity, LL = L;
    await stage.tween(seconds, (k) => { LL.intensity = r0 * (1 - k); });
    stage.lights.delete(id);
    return;
  }
  const p = s.at !== undefined ? stage.resolve(s.at as Target) : L ?? stage.resolve(undefined);
  if (!L) { L = { x: p.x, y: p.y, radius: 0, color: (s.color as RGB) ?? [0.55, 0.95, 0.95], intensity: 0, flicker: num(s.flicker, 0) }; stage.lights.set(id, L); }
  L.x = p.x + num(s.dx, 0); L.y = p.y + num(s.dy, 0);
  if (s.color) L.color = s.color as RGB;
  const from = { r: L.radius, i: L.intensity }, to = { r: num(s.radius, L.radius || 64), i: num(s.intensity, 1) }, LL = L;
  const pr = stage.tween(seconds, (k) => { LL.radius = from.r + (to.r - from.r) * k; LL.intensity = from.i + (to.i - from.i) * k; }, String(s.ease ?? 'out'));
  if (s.wait !== false) await pr;
};

const letterbox: StepHandler = async (step, run, stage) => {
  if (!stage) return;
  const s = step as S;
  stage.letterboxTarget = s.on === false ? 0 : 1;
  if (s.wait) await run.wait(0.35);
};

const travel: StepHandler = async (step, run, stage) => {
  const w = (stage?.game as Partial<Game> | undefined)?.world;
  const s = step as S;
  if (!w || typeof s.map !== 'string') return;
  try { await w.travel(s.map, { spot: s.spot as string | undefined, tx: s.tx as number | undefined, ty: s.ty as number | undefined, facing: s.facing as Dir | undefined }, { transition: 'fade' }); } catch { /* bad map */ }
};

/** `hideOthers` (`on` default true): hide every real villager on the map for the rest of the scene (onlookers). */
const hideOthers: StepHandler = (step, _run, stage) => {
  if (!stage) return;
  stage.hideNpcs = (step as S).on !== false;
  if (stage.hideNpcs) stage.hideAllNpcs();
};

export const STAGE_STEPS: Record<string, StepHandler> = {
  actor, object: actor, move, face, anim, emote, say, whisper, card, fade, camera, sfx: sfxStep, music, ambience,
  atmosphere: atmosphereStep, fx: fxStep, light, letterbox, travel, hideOthers,
};

export type { Run, Json };
