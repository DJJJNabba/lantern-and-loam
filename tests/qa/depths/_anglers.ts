/**
 * Human-like anglers for the tension line (qa-depths): the fishing system's own anglerBot (reads only what the player
 * sees, after a reaction delay) seen through noisy eyes (gauge read ± `noise`), a thumb that cannot re-toggle faster
 * than `minHold` s, and faint telegraphs (phantom fish, mist, night) that are missed with probability `faint`.
 */
import { anglerBot, type Bot } from '@/systems/fishing/bot';
import type { TackleSet } from '@/systems/fishing/quality';

export function human(reaction: number, noise: number, minHold: number, seed: number, faint = 0): Bot {
  const inner = anglerBot({ reaction });
  let s = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let last = false, since = 999, tellSeen = true, prevPhase = '';
  return {
    decide(v) {
      if (v.phase !== prevPhase) { if (v.phase === 'tell') tellSeen = rnd() >= faint * 0.5; prevPhase = v.phase; }
      const seen = { ...v, tension: v.tension + (rnd() * 2 - 1) * noise, phase: v.phase === 'tell' && !tellSeen ? 'rest' as const : v.phase };
      const want = inner.decide(seen);
      since++;
      if (want !== last && since >= Math.round(minHold * 60)) { last = want; since = 0; }
      return last;
    },
  };
}

/** The tackle a good angler ties on for a pattern (moonsteel rod: 2 slots). */
export function bestTackle(pattern: string): TackleSet {
  const t: TackleSet = { 'tackle.leader': 0.15 };
  if (pattern === 'phantom') t['tackle.quill'] = 0.3;
  else if (pattern === 'diver' || pattern === 'bulldog') t['tackle.sinker'] = 0.2;
  else if (pattern === 'darter' || pattern === 'leaper') t['tackle.spinner'] = 0.3;
  else t['tackle.float'] = 0.25;
  return t;
}

let botSeed = 1;
export const NOVICE = (faint = 0): Bot => human(0.3, 0.06, 0.16, botSeed++, faint);
export const MID = (faint = 0): Bot => human(0.24, 0.045, 0.12, botSeed++, faint);
export const EXPERT = (faint = 0): Bot => human(0.18, 0.03, 0.1, botSeed++, faint);
