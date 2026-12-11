/**
 * In-page trailer runtime. Loaded into the running game by tools/trailer/render.ts:
 *   stage a shot -> freeze the clock -> step exactly 1/60 s per frame -> film through the post camera -> stream frames.
 */
import type { Game } from '@/core/game';
import { kernelOf } from '@/kernel/kernel';
import { DEFAULT_LOOK, FPS, type Ctx, type Look, type SfxCue, type Shot } from './shot';
import type { Cut, Transition } from './timeline';
import { Post } from './post';
import { Titles } from './titles';

interface VT { freeze(): void; step(ms: number): void; realSetTimeout: typeof setTimeout; realNow(): number; virtual: boolean }
interface TrailerWindow { __vt: VT; __game?: Game; __trailer?: unknown; __errors?: unknown[] }
const win = window as unknown as TrailerWindow;

export interface RunOpts {
  shot: string;
  frames: number;
  /** Global frame of this take's first frame (titles follow global time); -1 = standalone preview, no titles. */
  g0: number;
  cut?: Cut;
  ws: string;
  /** If set, only these frame indices are sent (as stills). */
  stills?: number[];
}

const shotModules = import.meta.glob('./shots/*.ts');

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeIn3 = (t: number): number => { t = clamp01(t); return t * t * t; };
const smooth = (t: number): number => { t = clamp01(t); return t * t * (3 - 2 * t); };

/** Fold a transition into the look. k: 0 = far from the cut, 1 = at the cut. */
function applyTransition(L: Look, tr: Transition, k: number, incoming: boolean, state: { whip: boolean }): void {
  if (k <= 0) return;
  const amt = tr.amount ?? 1;
  switch (tr.type) {
    case 'fade': L.fade = Math.max(L.fade, smooth(k)); L.fadeColor = tr.color ?? [0, 0, 0]; break;
    case 'flash': {
      const a = incoming ? k * k : easeIn3(k);
      L.flash += a * amt; if (tr.color) L.flashColor = tr.color;
      L.bloom += a * 0.5;
      break;
    }
    case 'whip': {
      const d = tr.dir ?? [1, 0];
      const m = easeIn3(k) * 0.95 * amt * (incoming ? -1 : 1);
      L.cx += d[0] * m; L.cy += d[1] * m;
      L.blur = Math.max(L.blur, k * 0.18);
      state.whip = true;
      break;
    }
    case 'zoom': {
      const z = easeIn3(k);
      L.zoom *= 1 + 0.9 * z * amt; L.blur = Math.max(L.blur, z * 0.7); L.flash += z * 0.35;
      break;
    }
    case 'defocus': L.blur = Math.max(L.blur, smooth(k)); L.exposure *= 1 + 0.2 * smooth(k); L.bloom += smooth(k) * 0.4; break;
    default: break;
  }
}

async function run(o: RunOpts): Promise<{ frames: number; ms: number }> {
  const game = win.__game;
  if (!game) throw new Error('trailer: window.__game is missing (did the game boot?)');
  const kernel = kernelOf(game);
  if (!kernel) throw new Error('trailer: kernel not found');
  const load = shotModules[`./shots/${o.shot}.ts`];
  if (!load) throw new Error(`trailer: no shot module tools/trailer/shots/${o.shot}.ts`);
  const shot = ((await load()) as { default: Shot }).default;
  const vt = win.__vt;
  const realSleep = (ms: number): Promise<void> => new Promise((r) => vt.realSetTimeout(r, ms));
  // a real macrotask turn between frames, so real async work (fetches, decodes, message ports) keeps flowing
  const chan = new MessageChannel();
  let yieldDone: (() => void) | null = null;
  chan.port1.onmessage = () => { const d = yieldDone; yieldDone = null; d?.(); };
  const realYield = (): Promise<void> => new Promise((res) => { yieldDone = res; chan.port2.postMessage(0); });

  // ---- transport
  const sock = new WebSocket(o.ws);
  sock.binaryType = 'arraybuffer';
  await new Promise<void>((res, rej) => { sock.onopen = () => res(); sock.onerror = () => rej(new Error('trailer: cannot reach the frame server')); });
  let ack: (() => void) | null = null;
  sock.onmessage = () => { const a = ack; ack = null; a?.(); };
  const sendFrame = (i: number, px: Uint8Array): Promise<void> => new Promise((res) => { ack = res; sock.send(JSON.stringify({ type: 'frame', i })); sock.send(px.buffer as ArrayBuffer); });
  const say = (m: Record<string, unknown>): void => sock.send(JSON.stringify(m));

  // ---- renderer setup for filming
  const r = game.renderer as unknown as { setScale(w: number | 'auto', u: number | 'auto'): void; setQualityMode?(m: string): void; lightBudget?: number; canvas: HTMLCanvasElement; view: { w: number; h: number; scale: number } };
  r.setQualityMode?.('high');
  if (typeof r.lightBudget === 'number') r.lightBudget = 220;
  const loop = (kernel as unknown as { loop: { idleWhen: unknown } }).loop;
  loop.idleWhen = null;
  try { game.settings.set('guide.hints', false); game.settings.set('guide.marker', false); } catch { /* optional system */ }
  let scale = shot.worldScale ?? 8;
  r.setScale(scale, 'auto');

  // ---- shot context
  const cam = ((game as Partial<Game>).camera ?? { x: 0, y: 0, hold: false, pan: null, follow() { /* no camera on the title screen */ } }) as unknown as { x: number; y: number; hold: boolean; pan: unknown; follow(e: null, o?: { snap?: boolean }): void };
  const input = kernel.input as unknown as { setVirtual(a: string, d: boolean): void; setVirtualMove(v: { x: number; y: number } | null): void };
  const releases: string[] = [];
  const marks: { f: number; name: string }[] = [];
  let frameNo = -1;
  const ctx: Ctx = {
    game, kernel, frames: o.frames, s: {}, speed: 1,
    cmd: (line) => game.debug.run(line),
    wait: (s) => { if (vt.virtual) throw new Error('t.wait() is for setup(); use t.advance() once the clock is frozen'); return realSleep(s * 1000); },
    until: async (fn, timeout = 20) => {
      const t0 = vt.realNow();
      while (!fn()) { if (vt.realNow() - t0 > timeout * 1000) throw new Error('t.until() timed out'); await realSleep(50); }
    },
    advance: (s) => { if (!vt.virtual) vt.freeze(); for (let n = Math.round(s * FPS); n > 0; n--) vt.step(1000 / FPS); },
    cam: {
      get x() { return cam.x; }, set x(v: number) { cam.x = v; },
      get y() { return cam.y; }, set y(v: number) { cam.y = v; },
      get held() { return cam.hold; },
      hold(x?: number, y?: number) { cam.pan = null; cam.hold = true; if (x !== undefined) cam.x = x; if (y !== undefined) cam.y = y; },
      followPlayer(snap = true) { cam.follow(null, { snap }); },
    },
    worldScale: (n) => { scale = n; r.setScale(n, 'auto'); },
    move: (x, y) => input.setVirtualMove(x || y ? { x, y } : null),
    press: (a) => { input.setVirtual(a, true); releases.push(a); },
    hold: (a, d) => input.setVirtual(a, d),
    mark: (name) => marks.push({ f: frameNo, name }),
  };

  // ---- record game sounds so the soundtrack can replay them frame-accurately
  const cues: SfxCue[] = [];
  const audio = game.audio as unknown as { sfx(id: string, opts?: { volume?: number; pitch?: number; x?: number; y?: number }): void };
  const realSfx = audio.sfx.bind(audio);
  audio.sfx = (id, opts) => {
    if (frameNo >= 0) cues.push({ f: frameNo, id, volume: opts?.volume, pitch: opts?.pitch, x: opts?.x, y: opts?.y, lx: cam.x, ly: cam.y });
    realSfx(id, opts);
  };

  await shot.setup?.(ctx);

  // ---- freeze time, settle
  vt.freeze();
  for (let n = Math.round((shot.preroll ?? 0.5) * FPS); n > 0; n--) { vt.step(1000 / FPS); if (n % 4 === 0) await realYield(); }

  const post = new Post(1920, 1080);
  const titles = o.g0 >= 0 ? new Titles() : null;
  const stills = o.stills ? new Set(o.stills) : null;
  const cut = o.cut;
  const t0 = vt.realNow();
  let lastCamX = cam.x, lastCamY = cam.y;
  say({ type: 'start', shot: shot.id, frames: o.frames, ambience: shot.ambience ?? null });

  for (let i = 0; i < o.frames; i++) {
    frameNo = i;
    const s = i / FPS;
    for (const a of releases.splice(0)) input.setVirtual(a, false);
    shot.frame?.(ctx, i, s);
    for (let n = Math.max(1, Math.round(ctx.speed)); n > 0; n--) vt.step(1000 / FPS);
    await Promise.resolve();

    const L: Look = { ...DEFAULT_LOOK, ...(shot.look?.(ctx, i, s) ?? {}), ...(cut?.look ?? {}) };
    if (L.drift > 0) {
      const tt = (o.g0 >= 0 ? o.g0 + i : i) / FPS;
      L.zoom = Math.max(L.zoom, 1.014);
      L.cx += L.drift * (0.0016 * Math.sin(tt * 0.41 + 1.3) + 0.0010 * Math.sin(tt * 0.97 + 0.2));
      L.cy += L.drift * (0.0013 * Math.sin(tt * 0.53 + 2.1) + 0.0008 * Math.sin(tt * 1.13 + 4.0));
      L.roll += L.drift * 0.0011 * Math.sin(tt * 0.31 + 0.7);
    }
    const st = { whip: false };
    if (cut?.in && cut.in.type !== 'cut') applyTransition(L, cut.in, 1 - i / Math.max(1, cut.in.frames ?? 12), true, st);
    if (cut?.out && cut.out.type !== 'cut') applyTransition(L, cut.out, 1 - (o.frames - 1 - i) / Math.max(1, cut.out.frames ?? 12), false, st);

    const hasTitles = titles ? titles.draw(o.g0 + i) : false;
    // world camera motion this frame, as a fraction of the visible frame, for motion blur
    const shift: [number, number] = [(cam.x - lastCamX) / r.view.w, (cam.y - lastCamY) / r.view.h];
    lastCamX = cam.x; lastCamY = cam.y;
    if (i === 0 || Math.hypot(shift[0], shift[1]) > 0.5) { shift[0] = 0; shift[1] = 0; if (i === 0) post.resetMotion(); }
    const px = post.render(r.canvas, L, hasTitles && titles ? titles.canvas : null, (o.g0 >= 0 ? o.g0 + i : i) / FPS, shift, st.whip);
    if (!stills || stills.has(i)) await sendFrame(i, px);
    else await realYield();
  }
  const ms = vt.realNow() - t0;
  say({ type: 'done', shot: shot.id, frames: o.frames, cues, marks, ms, ambience: shot.ambience ?? null, errors: (win.__errors ?? []).length });
  await realSleep(60);
  sock.close();
  return { frames: o.frames, ms };
}

win.__trailer = { run };
