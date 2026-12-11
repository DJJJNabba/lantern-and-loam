/**
 * Fx provider (order 70): installs `game.fx` (FxService). Hitstop is unified with the kernel: `fx.hitstop(ms)` also
 * calls `kernelOf(game).hitstop(ms)` (scaled update dt = 0), and a kernel hitstop freezes the fx visual sims;
 * `fxExt(game).timeScale` stays 0 during either.
 * Debug command: `fx <preset> [count]` emits at the local player.
 */
import { defineProvider } from '@/core/game';
import { FxService } from './fx';
import { attachFx } from './index';

export default defineProvider({
  id: 'fx',
  order: 70,
  create(game) {
    const fx = new FxService(game);
    game.fx = fx;
    attachFx(game, fx);
    try {
      game.debug?.command('fx', 'fx <preset> [count] - emit a particle preset at the local player', (args) => {
        const e = game.player?.entity;
        if (!e) return 'no player';
        if (args[0] === 'text') { fx.text(args.slice(1).join(' ') || '+1', e.x, e.y - 24); return 'ok'; }
        fx.emit(args[0] ?? 'sparkle', e.x, e.y - 4, args[1] ? { count: Number(args[1]) } : undefined);
        return fx.particles.has(args[0] ?? 'sparkle') ? 'ok' : `unknown preset; known: ${fx.particles.ids().join(' ')}`;
      });
    } catch { /* debug optional */ }
  },
  update(dt, game) { (game.fx as FxService | undefined)?.update?.(dt); },
  draw(game) { (game.fx as FxService | undefined)?.draw?.(); },
  drawUi(game) { (game.fx as FxService | undefined)?.drawUi?.(); },
});
