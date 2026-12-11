/** Pure dialogue selection: which line a villager says to a player right now. */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { FALLBACK, GENERIC, GIFT_LINES, type FallbackVoice } from '@/content/dialogue/_fallback';
import type { Taste } from './types';

/** Stable key of a line (for `once` and repeat-avoidance): npc + hash of its first page. */
export function lineKey(npc: string, line: DialogueLine): string {
  const s = (line.text ?? []).join('|');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${npc}:${(h >>> 0).toString(36)}`;
}

export interface PickCtx {
  test(c: Condition | undefined): boolean;
  /** once-lines already heard by this player. */
  seen: readonly string[];
  /** Recently said line keys (avoided when anything else qualifies). */
  recent: readonly string[];
  /** 0..1 random source. */
  random(): number;
}

/** Highest priority among qualifying lines, random among ties; avoids recent lines when possible. */
export function pickLine(npc: string, lines: readonly DialogueLine[], ctx: PickCtx): DialogueLine | null {
  const ok: DialogueLine[] = [];
  for (const l of lines) {
    if (!l || !Array.isArray(l.text) || !l.text.length) continue;
    if (l.once && ctx.seen.includes(lineKey(npc, l))) continue;
    let pass = false;
    try { pass = ctx.test(l.when); } catch { pass = false; }
    if (pass) ok.push(l);
  }
  if (!ok.length) return null;
  const fresh = ok.filter((l) => !ctx.recent.includes(lineKey(npc, l)));
  const pool = fresh.length ? fresh : ok;
  const top = Math.max(...pool.map((l) => l.priority ?? 0));
  const best = pool.filter((l) => (l.priority ?? 0) === top);
  return best[Math.min(best.length - 1, Math.floor(ctx.random() * best.length))] ?? null;
}

export function voiceOf(npc: string): FallbackVoice { return FALLBACK[npc] ?? GENERIC; }

/** Lines to choose from: the DialogueDef if it exists, else the fallback voice. */
export function linesFor(npc: string, def: DialogueDef | undefined): DialogueLine[] {
  return def?.lines?.length ? def.lines : voiceOf(npc).lines;
}

export function introFor(npc: string, def: DialogueDef | undefined): string[] {
  return def?.intro?.length ? def.intro : voiceOf(npc).intro;
}

/** Gift reaction pages. Birthday prepends a birthday line. */
export function giftReaction(def: DialogueDef | undefined, taste: Taste, birthday: boolean, random: () => number): string[] {
  const pick = (a: readonly string[] | undefined): string | null => (a?.length ? a[Math.floor(random() * a.length) % a.length]! : null);
  const pages: string[] = [];
  if (birthday) pages.push(pick(def?.gift?.birthday) ?? pick(GIFT_LINES.birthday)!);
  pages.push(pick(def?.gift?.[taste]) ?? pick(GIFT_LINES[taste])!);
  return pages;
}

/** Replace {name}/{item}/{other} placeholders ({player} and {e:..} are handled by the UI). */
export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(name|item|other)\}/g, (_, k: string) => vars[k] ?? '');
}
