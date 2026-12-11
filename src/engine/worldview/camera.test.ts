import { describe, expect, it } from 'vitest';
import type { Entity } from '@/core/world';
import { Camera, clampAxis, FOLLOW_DY, type CameraEnv } from './camera';
import { isBehind, objectLayer, objectPlacement, stableSortBy } from './sorting';
import { Transitioner } from './transition';

const ent = (x: number, y: number): Entity => ({ id: 1, kind: 'player', mapId: 'm', x, y, vx: 0, vy: 0, facing: 'down', w: 10, h: 6, solid: true, sprite: 'char.p', anim: 'idle', animTime: 0, data: {}, local: {}, persistent: false });
const env = (o: Partial<CameraEnv> = {}): CameraEnv => ({ viewW: 480, viewH: 270, mapW: 1600, mapH: 1200, local: null, moveX: 0, moveY: 0, reduceMotion: false, ...o });

describe('camera clamping', () => {
  it('clamps to the map edges', () => {
    expect(clampAxis(10, 480, 1600)).toBe(240);
    expect(clampAxis(1590, 480, 1600)).toBe(1360);
    expect(clampAxis(800, 480, 1600)).toBe(800);
  });
  it('centres maps smaller than the view', () => {
    expect(clampAxis(0, 480, 192)).toBe(96);
    expect(clampAxis(9999, 480, 480)).toBe(240);
  });
  it('snaps onto the followed entity on the first frame, clamped', () => {
    const c = new Camera();
    c.update(1 / 60, env({ local: ent(800, 600) }));
    expect(c.x).toBe(800);
    expect(c.y).toBe(600 + FOLLOW_DY);
    c.update(1 / 60, env({ local: ent(5, 5) })); // teleport -> snap, clamped to corner
    expect(c.x).toBe(240);
    expect(c.y).toBe(135);
    expect(c.bounds).toEqual({ x: 0, y: 0, w: 480, h: 270 });
  });
  it('follows smoothly and leads in the direction of motion', () => {
    const c = new Camera();
    const e = ent(800, 600);
    c.update(1 / 60, env({ local: e }));
    for (let i = 0; i < 120; i++) { e.x += 1.5; c.update(1 / 60, env({ local: e })); }
    expect(c.x).toBeGreaterThan(e.x); // look-ahead in front of a right-moving player
    expect(c.x - e.x).toBeLessThan(24);
    e.vx = 0;
    for (let i = 0; i < 400; i++) c.update(1 / 60, env({ local: e }));
    expect(Math.abs(c.x - e.x)).toBeLessThan(0.5);
  });
  it('free camera moves with input and stays inside the map', () => {
    const c = new Camera();
    c.jump(300, 300);
    for (let i = 0; i < 60; i++) c.update(1 / 60, env({ moveX: -1 }));
    expect(c.free).toBe(true);
    expect(c.x).toBe(240);
  });
  it('pans and shakes (shake disabled by reduce motion)', async () => {
    const c = new Camera();
    c.jump(500, 500);
    const p = c.panTo(700, 500, 0.5);
    for (let i = 0; i < 40; i++) c.update(1 / 60, env());
    await p;
    expect(c.x).toBe(700);
    c.shake(4, 0.5);
    c.update(0.05, env());
    const s = c.cameraState();
    expect(Math.abs(s.ox ?? 0) + Math.abs(s.oy ?? 0)).toBeGreaterThan(0);
    c.shake(4, 0.5);
    c.update(0.05, env({ reduceMotion: true }));
    expect(c.cameraState().ox).toBe(0);
    expect(c.cameraState().oy).toBe(0);
  });
});

describe('sort keys and placement', () => {
  it('anchors objects at the footprint bottom-centre with sortY at its bottom edge', () => {
    expect(objectPlacement(3, 4, [1, 1], 8, 16)).toEqual({ x: 56, y: 80, sortY: 80 });
    expect(objectPlacement(3, 4, [2, 2], 16, 30)).toEqual({ x: 64, y: 96, sortY: 96 });
    expect(objectPlacement(3, 4, undefined)).toEqual({ x: 56, y: 80, sortY: 80 });
  });
  it('places tile-style (top-left anchored) art at the footprint top-left', () => {
    expect(objectPlacement(3, 4, [2, 1], 0, 0)).toEqual({ x: 48, y: 64, sortY: 80 });
  });
  it('maps ObjectDef layers to renderer layers', () => {
    expect(objectLayer('floor')).toBe('detail');
    expect(objectLayer('object')).toBe('sorted');
    expect(objectLayer(undefined)).toBe('sorted');
    expect(objectLayer('overhead')).toBe('overhead');
  });
  it('a player north of a tree base is behind it; south of it is in front', () => {
    // 64x80 tree anchored at (100, 200), anchor (32, 80)
    expect(isBehind(100, 180, 100, 200, 32, 80, 64, 80)).toBe(true);
    expect(isBehind(100, 210, 100, 200, 32, 80, 64, 80)).toBe(false);
    expect(isBehind(20, 180, 100, 200, 32, 80, 64, 80)).toBe(false);
  });
  it('entity in front of an object sorts after it; ties keep submission order', () => {
    const items = [{ n: 'tree', y: 96 }, { n: 'player', y: 100 }, { n: 'rock', y: 96 }, { n: 'fence', y: 64 }];
    expect(stableSortBy(items, (i) => i.y).map((i) => i.n)).toEqual(['fence', 'tree', 'rock', 'player']);
  });
});

describe('transition', () => {
  it('fades out, swaps under full black for >= 2 frames, fades in', async () => {
    let swapped = false, swappedAt = -1;
    const tr = new Transitioner();
    const alphas: number[] = [];
    const p = tr.runner('door', () => { swapped = true; }, { from: 'a', to: 'b' });
    let f = 0;
    while (tr.active && f < 200) {
      tr.tick(1 / 60);
      alphas.push(tr.alpha);
      if (swapped && swappedAt < 0) swappedAt = f;
      f++;
    }
    await p;
    expect(swapped).toBe(true);
    expect(alphas[swappedAt]).toBe(1);
    expect(alphas[swappedAt + 1]).toBe(1);
    expect(alphas[alphas.length - 1]).toBe(0);
    expect(f).toBeLessThan(60);
  });
  it("'none' swaps immediately", async () => {
    let swapped = false;
    await new Transitioner().runner('none', () => { swapped = true; }, { from: null, to: 'b' });
    expect(swapped).toBe(true);
  });
});

/** The renderer's view origin quantisation (renderer.begin): left edge rounded to device pixels (1/S world px). */
const quantLeft = (cx: number, devW: number, S: number): number => Math.round((cx - devW / (2 * S)) * S) / S;

describe('pixel-locked follow (no 1-px wobble of the followed sprite)', () => {
  const run = (lock: boolean, speed: number) => {
    const c = new Camera();
    c.pixelLock = lock;
    const e = ent(800.3, 600.2);
    const S = 4, devW = 1922;                     // odd half-width on purpose
    const screen: number[] = [], world: number[] = [];
    for (let f = 0; f < 240; f++) {
      c.update(1 / 60, env({ local: e }));
      e.x += speed / 60; e.y += speed * 0.37 / 60;  // the controller moves AFTER the camera update
      const cx = c.frameState().x;
      const left = quantLeft(cx, devW, S);
      screen.push(Math.round((Math.round(e.x) - left) * S));   // followed sprite, device px
      world.push(Math.round((1000 - left) * S));               // a world-fixed sprite at x = 1000
    }
    return { screen: screen.slice(150), world: world.slice(150) };
  };
  it('keeps the followed sprite on the same device pixel while walking at sub-pixel speeds', () => {
    for (const speed of [37, 52.5, 61.7, 90]) {
      const locked = run(true, speed);
      const spread = Math.max(...locked.screen) - Math.min(...locked.screen);
      expect(spread).toBeLessThanOrEqual(1);       // eased lag only (sub-device-pixel), never a world pixel (4 px)
      // the world scrolls monotonically (never steps back)
      for (let i = 1; i < locked.world.length; i++) expect(locked.world[i]!).toBeLessThanOrEqual(locked.world[i - 1]!);
      const free = run(false, speed);
      expect(Math.max(...free.screen) - Math.min(...free.screen)).toBeGreaterThan(Math.max(1, spread));  // the old wobble
    }
  });
  it('is a no-op for pans and while nothing is followed', () => {
    const c = new Camera();
    c.update(1 / 60, env());
    const s = c.frameState();
    expect([s.x, s.y]).toEqual([c.x, c.y]);
  });
});
