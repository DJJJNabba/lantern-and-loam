// E5 — the boss: Old Kilnback wakes in its basalt chamber, rears and stomps on the beat, the player dodges and
// answers with a charged maul blow.
import { defineShot, ease, key, lerp } from '../shot';
import type { Entity } from '@/core/world';
import { runtimeOf } from '@/systems/combat';
import { monOf } from '@/systems/combat/monster';

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'e5_boss',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=1&marker=0&seed=11&give=heartstone_mallet:1,hand_lantern:1&flags=rite.stone',
  seconds: 4.8,
  worldScale: 8,
  ambience: { 'cave.ember': 0.7 },
  async setup(t) {
    const g = t.game;
    // a clean frame: only the combat HUD (boss bar, banner, letterbox), no toasts or prompts
    const ui = g.ui as unknown as { hudList: { el: { id: string; visible?: () => boolean } }[]; toast: unknown; prompt: unknown };
    ui.toast = () => {}; ui.prompt = () => {};
    (ui as unknown as { toasts: { draw(): void } }).toasts.draw = () => {};
    const api = g.systems.get('depths');
    api.enter(g.player, 50);
    await t.until(() => g.world.current.id === 'depths:50');
    await t.wait(1.0);
    const map = g.world.current;
    await t.until(() => map.entities.some((e) => e.kind === 'monster' && e.data.boss !== undefined), 10);
    t.cmd('godmode on');
    for (const h of ui.hudList) if (!h.el.id.startsWith('combat.') || h.el.id === 'combat.dodge') h.el.visible = () => false;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    const boss = map.entities.find((e) => e.kind === 'monster' && e.data.boss !== undefined) as Entity;
    t.s.boss = boss.id;
    const p = g.player;
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'heartstone_mallet');
    await g.net.call('player.hotbar', { slot });
    t.s.bx = boss.x; t.s.by = boss.y;
    t.cam.hold(boss.x, boss.y - 12);
    seedRandom(5);
    g.world.teleport(p.entity, map.id, boss.x + 6, boss.y + 72, 'up');
  },
  preroll: 1.45,
  frame(t, i) {
    const g = t.game, map = g.world.current;
    const boss = map.entities.find((e) => e.id === t.s.boss);
    const pe = g.player.entity;
    for (const [f, n] of [[0, 'boss_intro_banner'], [72, 'stomp_telegraph'], [137, 'dodge'], [144, 'stomp_slam'], [216, 'maul_hit'], [255, 'next_windup']] as const) if (i === f) t.mark(n);
    const m = boss ? monOf(runtimeOf(g)!, boss) : null;
    const B = m?.ai.boss as { cds: Record<string, number>; extra: { gap: number } } | undefined;
    // the script: the Stomp Quake comes first, on the beat; then the chimney stokes for a Kiln Belch at the end
    if (B) {
      if (i < 71) { B.cds.stomp_quake = 9; B.cds.kiln_belch = 9; B.cds.shell_slide = 99; }
      if (i === 71) { B.cds.stomp_quake = 0; B.extra.gap = 0; }
      if (i > 71 && i < 236) { B.cds.kiln_belch = 9; B.cds.shell_slide = 99; }
      if (i === 236) B.cds.kiln_belch = 0;
    }
    // dodge-step up THROUGH the shockwave (i-frames), landing at the boss's feet
    if (i === 137) { t.move(0, -1); runtimeOf(g)!.client.wantDodge = true; }
    if (i === 138) t.move(0, 0);
    // wind up the maul while it recovers, and bring it down on the beat
    if (i === 150) { pe.facing = 'up'; t.hold('use', true); }
    if (i === 197) t.hold('use', false);
    if (B && i > 240 && boss?.data.st === 'idle' && !t.s.g2) { t.s.g2 = 1; B.extra.gap = 0.05; }
    // the game's intro pans to the boss (name banner above it); then the camera settles to hold both fighters
    const by = t.s.by as number;
    t.cam.hold(t.s.bx as number, key(i, [[0, by - 12], [58, by - 12], [104, by + 22]], ease.inOut));
    const ui = g.ui as unknown as { hudList: { el: { id: string; visible?: () => boolean } }[] };
    for (const h of ui.hudList) if (!h.el.id.startsWith('combat.') || h.el.id === 'combat.dodge') h.el.visible = () => false;
  },
  look(t, i) {
    // top-aligned crop: the boss bar stays in frame; a slow push-in from the counter's wind-up to the blow
    const z = lerp(1.06, 1.16, ease.inOut((i - 150) / 66));
    const hit = i >= 216 ? Math.exp(-(i - 216) / 7) : 0, slam = i >= 144 ? Math.exp(-(i - 144) / 7) : 0;
    return { zoom: z, cy: 0.5 / z, drift: 0, exposure: 1.22 + 0.06 * hit + 0.1 * slam, bloom: 0.45 + 0.15 * hit + 0.3 * slam, bloomThreshold: 0.8, roll: 0.006 * (hit - slam), streak: 0.15 + 0.3 * hit, vignette: 0.42 };
  },
});
