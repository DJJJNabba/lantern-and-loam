/**
 * Scripted anglers for the tension line: used by unit tests (winnable / not trivial), by the fish-* screenshot
 * scenarios and the `fish bot` debug command. A bot only reads what the player can see (the FightView: gauge, band,
 * telegraph phase) and reacts after a human-like delay.
 */
import { SIM_HZ, TensionSim, type FightParams, type FightView, type Outcome } from './tension';

export interface Bot { decide(v: FightView): boolean }

/**
 * A good angler: reel during rests while tension sits under the top of the band, ease off when the telegraph shows,
 * feather to keep the line from going slack, and tap when the fish leaps. `reaction` is in seconds.
 */
export function anglerBot(opts: { reaction?: number; margin?: number; feather?: boolean } = {}): Bot {
  const delay = Math.max(0, Math.round((opts.reaction ?? 0.18) * SIM_HZ));
  const margin = opts.margin ?? 0.06;
  const feather = opts.feather ?? true;
  const seen: FightView[] = [];
  let tapped = false;
  let prevPhase = '';
  let lastHold = false;
  return {
    decide(now: FightView): boolean {
      seen.push({ ...now });
      const v = seen.length > delay ? seen[seen.length - 1 - delay] : seen[0];
      if (seen.length > 240) seen.shift();
      const band = v.hi - v.lo;
      let hold: boolean;
      if (v.phase !== prevPhase && v.phase === 'leap') tapped = false;
      prevPhase = v.phase;
      if (v.phase === 'leap') {
        // release first, then tap once
        if (tapped) hold = false;
        else if (lastHold) hold = false;
        else { hold = true; tapped = true; }
      } else if (v.phase === 'surge' || (v.phase === 'tell' && v.phaseT > 0.25)) {
        hold = v.tension < v.lo + band * (feather ? 0.5 : 0.3);
      } else {
        hold = v.tension < v.hi - band * margin * 3 - (v.holding ? 0 : band * 0.15);
      }
      lastHold = hold;
      return hold;
    },
  };
}

/** Hold the button the whole time. */
export const alwaysHold: Bot = { decide: () => true };
/** Never touch the button. */
export const neverHold: Bot = { decide: () => false };
/** Hold in fixed rhythm, deaf to the fish (button-mashing). */
export function rhythmBot(onS: number, offS: number): Bot {
  let t = 0;
  return { decide: () => { t++; const c = (onS + offS) * SIM_HZ; return t % c < onS * SIM_HZ; } };
}

export interface BotRun { outcome: Outcome | null; steps: number; perfect: boolean; toggles: number[] }

/** Play a whole fight headlessly with a bot. */
export function playFight(params: FightParams, bot: Bot): BotRun {
  const sim = new TensionSim(params);
  const toggles: number[] = [];
  let last = false;
  const view = sim.view();
  while (!sim.done) {
    sim.view(view);
    const hold = bot.decide(view);
    if (hold !== last) { toggles.push(sim.step); last = hold; }
    sim.tick(hold);
  }
  return { outcome: sim.outcome, steps: sim.step, perfect: sim.perfect, toggles };
}
