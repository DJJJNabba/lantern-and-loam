/** Helpers shared by festival modules: gathering villagers, the board + stall fixtures, keepsake prizes. */
import type { FestivalCtx } from './types';

/** Winner's prize: keepsake once per player (else extra ribbons). */
export function giveKeepsake(ctx: FestivalCtx, pid: string, item: string, fallback: { id: string; qty: number }): void {
  const p = ctx.game.players.get(pid);
  if (!p) return;
  const has = p.inventory.count(item) > 0 || ctx.game.flags.has(`festival.keepsake.${item}.${pid}`);
  ctx.reward(p, has ? { items: [fallback] } : { items: [{ id: item, qty: 1 }], note: 'First place! A keepsake for the shelf.' });
  try { ctx.game.flags.set(`festival.keepsake.${item}.${pid}`, true); } catch { /* */ }
}

/** Where everyone stands: an existing spot name, or [festival spot name, tx, ty, facing?] added for the day. */
export type Places = Record<string, string | [string, number, number, string?]>;

export function gather(ctx: FestivalCtx, places: Places, doing: Record<string, string> = {}): void {
  for (const [npc, p] of Object.entries(places)) {
    let spot: string;
    if (typeof p === 'string') spot = p;
    else {
      const free = ctx.decor.free(p[1], p[2], 3) ?? { tx: p[1], ty: p[2] };
      ctx.decor.spot(p[0], free.tx, free.ty, (p[3] as 'down' | undefined) ?? 'down');
      spot = p[0];
    }
    ctx.crowd.place(npc, spot, doing[npc] ? { doing: doing[npc] } : undefined);
  }
}

/** Place the host board and the festival stall near given tiles (first free spot). */
export function placeFixtures(ctx: FestivalCtx, post: [number, number], stall: [number, number]): void {
  const p = ctx.decor.free(post[0], post[1], 3);
  if (p) ctx.decor.place('fest.post', p.tx, p.ty);
  for (let r = 0; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (ctx.decor.place('fest.stall', stall[0] + dx, stall[1] + dy) !== null) return;
  }
}

