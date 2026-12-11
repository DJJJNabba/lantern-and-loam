/**
 * Static helpers for the village scenes (owner: scenes-b): walk every step (through together / seq / branch lists),
 * estimate a scene's running time, and render it as a screenplay. Used by tests/content/scenes_village.test.ts and
 * the proofreading printer (.scratch/scenes-b/screenplay.ts). Never imported by the game.
 */
import type { Step, VillageScene } from './_kit';

export type Pos = { x: number; y: number };
export type SpotLookup = (spot: string) => Pos | null;

/** Visit every step in document order, depth-first (branch lists and together lists included). */
export function walkSteps(steps: readonly Step[], fn: (s: Step & Record<string, unknown>, depth: number) => void, depth = 0): void {
  for (const raw of steps) {
    const s = raw as Step & Record<string, unknown>;
    fn(s, depth);
    if (s.do === 'together') for (const it of (s.steps as (Step | Step[])[]) ?? []) walkSteps(Array.isArray(it) ? it : [it], fn, depth + 1);
    if (s.do === 'seq') walkSteps((s.steps as Step[]) ?? [], fn, depth + 1);
    if (s.do === 'branch') {
      if (Array.isArray(s.then)) walkSteps(s.then as Step[], fn, depth + 1);
      if (Array.isArray(s.else)) walkSteps(s.else as Step[], fn, depth + 1);
    }
  }
}

const PACE: Record<string, number> = { slow: 28, walk: 48, brisk: 64, run: 90 };
/** Reading time of one page (typewriter + a reader's pause). */
export const pageSeconds = (t: string): number => 1.4 + t.replace(/\{[^}]*\}/g, '').length / 24;
const pagesOf = (t: unknown): string[] => (Array.isArray(t) ? (t as string[]) : typeof t === 'string' ? [t] : []);

/**
 * Rough running time in seconds. Branches count their longest path (so a scene is judged by its fullest reading).
 * Movement uses spot positions when `spot` resolves, else 1.5 s per leg; actor positions are tracked loosely.
 */
export function estimate(steps: readonly Step[], spot: SpotLookup, pos: Map<string, Pos> = new Map()): number {
  const where = (t: unknown): Pos | null => {
    if (!t) return null;
    if (typeof t === 'string') return pos.get(t) ?? spot(t.replace(/^spot:/, ''));
    const o = t as { spot?: string; tx?: number; ty?: number; actor?: string; dx?: number; dy?: number; x?: number; y?: number };
    let p: Pos | null = null;
    if (typeof o.x === 'number' && typeof o.y === 'number') p = { x: o.x, y: o.y };
    else if (typeof o.tx === 'number' && typeof o.ty === 'number') p = { x: o.tx * 16 + 8, y: o.ty * 16 + 14 };
    else if (o.actor) p = pos.get(o.actor) ?? null;
    else if (o.spot) p = spot(o.spot);
    return p ? { x: p.x + (o.dx ?? 0), y: p.y + (o.dy ?? 0) } : null;
  };
  let total = 0;
  for (const raw of steps) {
    const s = raw as Step & Record<string, unknown>;
    switch (s.do) {
      case 'wait': total += Number(s.s ?? 0); break;
      case 'fade': total += Number(s.s ?? 0.6); break;
      case 'camera': if (s.pan !== undefined && s.wait !== false) total += Number(s.s ?? 1.2); break;
      case 'say': total += pagesOf(s.text).reduce((a, p) => a + pageSeconds(p), 0) + (s.choices ? 2 : 0); break;
      case 'whisper': total += pagesOf(s.text).reduce((a, p) => a + 2.7 + p.length * 0.055, 0); break;
      case 'card': total += 1 + Number(s.s ?? 3.5); break;
      case 'emote': if (s.wait) total += Number(s.s ?? 1.6); break;
      case 'anim': total += Number(s.s ?? 0); break;
      case 'atmosphere': if (s.wait) total += Number(s.s ?? 2); break;
      case 'actor': {
        const id = String(s.id ?? '');
        const p = s.at !== undefined ? where(s.at) : null;
        if (p) pos.set(id, p);
        if (typeof s.s === 'number') total += s.s;
        break;
      }
      case 'move': {
        const id = String(s.actor ?? '');
        const pace = typeof s.pace === 'number' ? s.pace : PACE[String(s.pace ?? 'walk')] ?? 48;
        let from = pos.get(id) ?? null, t = 0;
        for (const leg of (Array.isArray(s.path) ? s.path : [s.to]) as unknown[]) {
          const to = where(leg);
          t += from && to ? Math.hypot(to.x - from.x, to.y - from.y) / pace : 1.5;
          if (to) from = to;
        }
        if (from) pos.set(id, from);
        if (s.wait !== false) total += t;
        break;
      }
      case 'together': {
        let best = 0;
        for (const it of (s.steps as (Step | Step[])[]) ?? []) best = Math.max(best, estimate(Array.isArray(it) ? it : [it], spot, pos));
        total += best;
        break;
      }
      case 'seq': total += estimate((s.steps as Step[]) ?? [], spot, pos); break;
      case 'branch': {
        const a = Array.isArray(s.then) ? estimate(s.then as Step[], spot, new Map(pos)) : 0;
        const b = Array.isArray(s.else) ? estimate(s.else as Step[], spot, new Map(pos)) : 0;
        total += Math.max(a, b);
        break;
      }
      default: break;
    }
  }
  return total;
}

/** The scene as a screenplay (for proofreading). */
export function screenplay(d: VillageScene, secs: number): string {
  const lines: string[] = [];
  const w = d.when ?? {};
  lines.push(`=== ${d.id}  —  ${d.title}  (~${Math.round(secs)} s)`);
  lines.push(`    kind ${d.kind}${d.npc ? ` · ${d.npc} ${d.bonds}` : ''} · map ${String(w.map ?? '-')} · time ${w.time ? w.time.map((m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`).join('–') : 'any'}${d.serves ? ` · serves ${d.serves}` : ''}`);
  walkSteps(d.steps as Step[], (s, depth) => {
    const pad = '    ' + '  '.repeat(depth);
    if (s.do === 'say') {
      const who = String(s.speaker ?? s.npc ?? '?').toUpperCase();
      for (const p of pagesOf(s.text)) lines.push(`${pad}${who}${s.emotion ? ` (${s.emotion})` : ''}: ${p}`);
      if (Array.isArray(s.choices)) (s.choices as string[]).forEach((c, i) => lines.push(`${pad}  [${i}] ${c}`));
    } else if (s.do === 'whisper') lines.push(`${pad}~ ${pagesOf(s.text).join(' / ')} ~`);
    else if (s.do === 'card') lines.push(`${pad}[CARD ${String(s.title)}] ${String(s.text)}`);
    else if (s.do === 'branch') lines.push(`${pad}-- if ${String(s.var)} = ${String(s.eq)}`);
    else if (['flag', 'friendship', 'give', 'mail', 'money', 'quest', 'call'].includes(s.do)) lines.push(`${pad}>> ${s.do} ${JSON.stringify({ ...s, do: undefined })}`);
    else if (s.do === 'move') lines.push(`${pad}(${String(s.actor)} moves)`);
    else if (s.do === 'emote') lines.push(`${pad}(${String(s.actor)}: ${String(s.emote)})`);
    else if (s.do === 'sfx' && String(s.id).startsWith('bell')) lines.push(`${pad}(SFX ${String(s.id)})`);
  });
  return lines.join('\n');
}
