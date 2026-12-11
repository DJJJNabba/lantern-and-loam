import { describe, expect, it } from 'vitest';
import type { SpriteCmd } from '@/core/render';
import { EASINGS, ease } from './easing';
import { Tweener } from './tween';
import { PopSet } from './pop';
import { ParticleSystem, type ParticleHost } from './particles';
import { validatePreset } from './preset';
import { BUILTIN_PRESETS, HELPER_PRESETS } from './presets';
import { FxService } from './fx';
import type { Game } from '@/core/game';

const host: ParticleHost = { color: () => [1, 0.5, 0.25], frameCount: () => 4, season: () => 'autumn' };

describe('easing', () => {
  it('every easing hits its endpoints exactly', () => {
    for (const [name, fn] of Object.entries(EASINGS)) {
      expect(Math.abs(fn(0)), name).toBeLessThan(1e-9);
      expect(Math.abs(fn(1) - 1), name).toBeLessThan(1e-9);
      expect(ease(name, -1)).toBe(0);
      expect(ease(name, 2)).toBe(1);
    }
  });
  it('backOut and elasticOut overshoot, bounceOut stays within [0,1]', () => {
    const samples = (n: string) => Array.from({ length: 99 }, (_, i) => EASINGS[n]((i + 1) / 100));
    expect(Math.max(...samples('backOut'))).toBeGreaterThan(1);
    expect(Math.max(...samples('elasticOut'))).toBeGreaterThan(1);
    expect(Math.min(...samples('bounceOut'))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...samples('bounceOut'))).toBeLessThanOrEqual(1);
  });
  it('unknown easing falls back to quadOut', () => { expect(ease('nope', 0.5)).toBe(EASINGS.quadOut(0.5)); });
});

describe('tween', () => {
  it('completes, lands exactly on the target and resolves', async () => {
    const tw = new Tweener();
    const o = { x: 0, y: 10, label: 'keep' };
    let done = false;
    const p = tw.tween(o, { x: 100, y: 0 }, 0.5, 'backOut').then(() => { done = true; });
    for (let i = 0; i < 20; i++) tw.update(1 / 60);
    expect(o.x).toBeGreaterThan(0);
    expect(o.x).not.toBe(100);
    for (let i = 0; i < 20; i++) tw.update(1 / 60);
    await p;
    expect(done).toBe(true);
    expect(o).toEqual({ x: 100, y: 0, label: 'keep' });
    expect(tw.active).toBe(0);
  });
  it('a newer tween takes a field over; zero duration applies immediately', async () => {
    const tw = new Tweener();
    const o = { a: 0 };
    const first = tw.tween(o, { a: 10 }, 1);
    await tw.tween(o, { a: 5 }, 0);
    await first; // superseded -> resolved
    expect(o.a).toBe(5);
    expect(tw.active).toBe(0);
  });
});

describe('pop', () => {
  it('squashes then settles back to identity and recycles', () => {
    const p = new PopSet();
    const s = p.pop('rock', 1);
    expect(s.sx).toBeGreaterThan(1.1);
    expect(s.sy).toBeLessThan(0.95);
    for (let i = 0; i < 60; i++) p.update(1 / 60);
    expect(p.scale('rock')).toMatchObject({ sx: 1, sy: 1 });
    expect(p.size).toBe(0);
    expect(p.pop('other')).toBe(s); // recycled object, no growth
  });
});

describe('presets', () => {
  it('every built-in preset validates and references existing helper presets', () => {
    const ids = new Set(Object.keys(BUILTIN_PRESETS));
    for (const [id, def] of Object.entries(BUILTIN_PRESETS)) {
      expect(validatePreset(id, def), id).toEqual([]);
      for (const w of [def.with ?? []].flat()) expect(ids.has(w as string), `${id}.with ${w}`).toBe(true);
      if (def.land) expect(ids.has(def.land), `${id}.land`).toBe(true);
    }
    for (const h of HELPER_PRESETS) expect(ids.has(h)).toBe(true);
  });
  it('the brief\'s preset list is complete', () => {
    const need = 'dirt soil_dry water splash ripple leaves petals woodchips sawdust stone sparks dust sparkle stars hearts notes smoke steam ember glow_motes poof coins seeds feathers snow_puff mist_puff heal hit crit zzz spirit firefly_burst bubble'.split(' ');
    for (const id of need) expect(BUILTIN_PRESETS[id], id).toBeDefined();
  });
  it('rejects bad definitions with readable messages', () => {
    expect(validatePreset('x', { count: [5, 1] })[0]).toMatch(/x.count/);
    expect(validatePreset('x', { layer: 'nope' })[0]).toMatch(/layer/);
    expect(validatePreset('x', { bogus: 1 })[0]).toMatch(/unknown field/);
    expect(validatePreset('x', { alpha: [] })[0]).toMatch(/alpha/);
    expect(validatePreset('x', { bounce: 2 })[0]).toMatch(/bounce/);
    expect(validatePreset('x', { with: 'x' })[0]).toMatch(/itself/);
    expect(validatePreset('x', 'str')[0]).toMatch(/object/);
    expect(validatePreset('x', { light: { radius: 3 } })[0]).toMatch(/light/);
  });
});

describe('particle pool', () => {
  it('reuses slots without growing its buffers', () => {
    const ps = new ParticleSystem(host, 256, 200);
    ps.define('burst', { count: 50, life: 0.3, gravity: 300, up: 50 });
    const buf = ps.x, cap = ps.x.length;
    for (let round = 0; round < 40; round++) {
      ps.emit('burst', 0, 0, undefined, 0);
      for (let i = 0; i < 12; i++) ps.update(1 / 30);
    }
    expect(ps.x).toBe(buf);
    expect(ps.x.length).toBe(cap);
    expect(ps.live).toBeLessThanOrEqual(200);
    for (let i = 0; i < 60; i++) ps.update(1 / 30);
    expect(ps.live).toBe(0);
  });
  it('respects the budget by recycling, and low quality thins counts', () => {
    const ps = new ParticleSystem(host, 128, 100);
    ps.define('many', { count: 80, life: 5 });
    ps.emit('many', 0, 0, undefined, 0);
    ps.emit('many', 0, 0, undefined, 0);
    expect(ps.live).toBe(100);
    expect(ps.recycled).toBe(60);
    ps.clear();
    ps.low = true;
    expect(ps.emit('many', 0, 0, undefined, 0)).toBe(48);
    ps.define('cue', { count: 3, thin: 1 });
    expect(ps.emit('cue', 0, 0, undefined, 0)).toBe(3);
  });
  it('lands, bounces, spawns land presets, and composes with', () => {
    const ps = new ParticleSystem(host, 256, 256);
    ps.define('splat', { count: 1, life: 1, speed: 0 });
    ps.define('drop', { count: 4, life: 2, height: 10, up: 0, gravity: 400, speed: 0, dieOnLand: true, land: 'splat' });
    ps.define('combo', { count: 2, life: 1, with: ['drop'] });
    expect(ps.emit('combo', 0, 0, undefined, 0)).toBe(6);
    for (let i = 0; i < 30; i++) ps.update(1 / 60);
    // drops died on the ground and left one splat each; combo's own 2 remain
    expect(ps.live).toBe(6);
    for (let i = 0; i < ps.live; i++) expect(ps.z[i]).toBeGreaterThanOrEqual(-0.001);
  });
  it('draws without allocating new command objects and culls by map and rect', () => {
    const ps = new ParticleSystem(host, 64, 64);
    ps.define('p', { count: 10, life: 1, speed: 0, radius: 0 });
    ps.emit('p', 10, 10, undefined, 1);
    ps.emit('p', 500, 500, undefined, 1);
    ps.emit('p', 10, 10, undefined, 2);
    const seen = new Set<SpriteCmd>();
    let n = 0;
    const target = { sprite: (c: SpriteCmd) => { seen.add(c); n++; }, light: () => {} };
    expect(ps.draw(target, 1, 0, 0, 100, 100)).toBe(10);
    expect(n).toBe(10);
    expect(seen.size).toBe(1);
  });
  it('is deterministic with a seed', () => {
    const run = () => {
      const ps = new ParticleSystem(host, 64, 64);
      ps.reseed(42);
      ps.define('p', { count: 8, life: 1, speed: [10, 50], up: [10, 30], gravity: 100 });
      ps.emit('p', 0, 0, undefined, 0);
      for (let i = 0; i < 10; i++) ps.update(1 / 60);
      return Array.from(ps.x.slice(0, 8));
    };
    expect(run()).toEqual(run());
  });
  it('unknown presets and bad positions are ignored', () => {
    const ps = new ParticleSystem(host);
    expect(ps.emit('nope', 0, 0, undefined, 0)).toBe(0);
    ps.define('p', {});
    expect(ps.emit('p', NaN, 0, undefined, 0)).toBe(0);
  });
});

describe('FxService without neighbours', () => {
  it('never throws when renderer, camera, players and world are absent', async () => {
    const fx = new FxService({} as Partial<Game>);
    expect(() => {
      fx.emit('dirt', 0, 0); fx.emit('nope', 0, 0); fx.text('+1', 0, 0); fx.itemFly('turnip', 0, 0, 'p1');
      fx.shake(3); fx.hitstop(50); fx.flash([1, 1, 1, 1], 0.2); fx.update(1 / 60); fx.draw(); fx.drawUi();
      fx.definePreset('bad', { count: 'x' } as unknown as Record<string, unknown>);
    }).not.toThrow();
    const f = fx.fade('black', 0.1);
    for (let i = 0; i < 10; i++) fx.update(1 / 60);
    await f;
    expect(fx.fadeAlpha).toBe(1);
  });
  it('hitstop freezes particles but not tweens', () => {
    const fx = new FxService({} as Partial<Game>);
    fx.emit('dirt', 0, 0);
    const o = { v: 0 };
    void fx.tween(o, { v: 1 }, 0.1, 'linear');
    const z0 = fx.particles.z[0];
    fx.hitstop(100);
    fx.update(0.05);
    expect(fx.timeScale).toBe(0);
    expect(fx.particles.z[0]).toBe(z0);
    expect(o.v).toBeGreaterThan(0.4);
    fx.update(0.06);
    expect(fx.timeScale).toBe(1);
    expect(fx.particles.z[0]).not.toBe(z0);
  });
  it('mirrors authority calls to listeners, skips local ones, and applyRemote never re-mirrors', () => {
    const fx = new FxService({ net: { isAuthority: true } } as unknown as Partial<Game>);
    const msgs: unknown[] = [];
    fx.onEmit((m) => msgs.push(m));
    fx.emit('dirt', 1, 2, { count: 3 });
    fx.emit('dirt', 1, 2, { local: true });
    fx.text('+1', 3, 4);
    fx.itemFly('turnip', 5, 6, 'p2', { delay: 0.1 });
    expect(msgs).toEqual([
      { k: 'emit', id: 'dirt', x: 1, y: 2, mapId: '', o: { count: 3 } },
      { k: 'text', text: '+1', x: 3, y: 4, mapId: '' },
      { k: 'fly', item: 'turnip', x: 5, y: 6, to: 'p2', mapId: '', o: { delay: 0.1 } },
    ]);
    fx.applyRemote(msgs[0] as never);
    expect(msgs.length).toBe(3);
    const guest = new FxService({ net: { isAuthority: false } } as unknown as Partial<Game>);
    const g: unknown[] = [];
    guest.onEmit((m) => g.push(m));
    guest.emit('dirt', 0, 0);
    expect(g).toEqual([]);
    guest.applyRemote({ k: 'emit', id: 'dirt', x: 0, y: 0, mapId: 'elsewhere' });
    expect(guest.particles.live).toBeGreaterThan(0); // its own local emit
  });
  it('respects reduce motion for shake and flash', () => {
    const fx = new FxService({ settings: { get: (k: string, d: unknown) => (k === 'reduceMotion' ? true : d) } } as unknown as Partial<Game>);
    fx.shake(5, 0.3);
    fx.update(0.016);
    expect(fx.shakeOffset).toEqual({ x: 0, y: 0 });
  });
});
