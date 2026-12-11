/**
 * The waking moment of a new game (qa feel §6/§9.1: "3 toasts in 2 s under the opening scene"): while the arrival
 * (or a guest's welcome beat) plays, informational toasts are held, then folded into ONE line:
 *   "Welcome to Ninth Step Farm. 2 letters wait in the mailbox. New: Grandmother's Letter."
 * Warnings (`kind: 'bad'`) always pass straight through; anything unrelated is replayed after the folded toast.
 * Local UI only (wraps this client's `ui.toast` while the gate is up).
 */
import type { Game } from '@/core/game';
import type { TitleCtx } from './ctx';

type ToastOpts = Parameters<Game['ui']['toast']>[1];
interface Held { text: string; opts: ToastOpts }

/** Fold the held waking toasts into one line (pure; tested). Returns [folded, rest]. */
export function foldWaking(farm: string | null, held: readonly Held[]): { folded: string | null; rest: Held[] } {
  let letters = 0;
  const news: string[] = [];
  const rest: Held[] = [];
  for (const h of held) {
    const t = h.text.trim();
    const n = /(\d+) letters? (?:are|is) waiting/i.exec(t);
    if (n) { letters = Math.max(letters, Number(n[1])); continue; }
    if (/^a letter is waiting/i.test(t)) { letters = Math.max(letters, 1); continue; }
    if (/^welcome to /i.test(t)) continue; // ours, re-made below
    const q = /^New: (.+)$/.exec(t);
    if (q) { news.push(q[1]!); continue; }
    rest.push(h);
  }
  const parts: string[] = [];
  if (farm) parts.push(`Welcome to ${farm}.`);
  if (letters) parts.push(letters === 1 ? 'A letter waits in the mailbox.' : `${letters} letters wait in the mailbox.`);
  if (news.length) parts.push(`New: ${news[0]}${news.length > 1 ? ` (+${news.length - 1})` : ''}.`);
  return { folded: parts.length ? parts.join(' ') : null, rest };
}

export interface Opening {
  tick(): void;
  /** Farm title for the folded welcome (set by the letter screen). */
  welcome: string | null;
  /** The title flow is starting a session (letter -> new game, Join): hold the waking toasts of the next session. */
  armed: boolean;
}

export function installOpening(game: Game, ctx: TitleCtx): Opening {
  const ui = (game as Partial<Game>).ui;
  let gate: { at: number; held: Held[]; saw: boolean; join: boolean } | null = null;
  const st: Opening = { welcome: null, armed: false, tick };
  void ctx;
  if (!ui) return st;
  const orig = ui.toast.bind(ui);
  (ui as { toast: Game['ui']['toast'] }).toast = (text, opts) => {
    if (gate && opts?.kind !== 'bad') { gate.held.push({ text: String(text), opts }); return; }
    orig(text, opts);
  };
  // open the gate as the session STARTS (systems toast from their start / 'game:ready', before 'session:start')
  game.events.on('session:state', (e) => {
    if (e.state === 'starting' && st.armed) gate = { at: game.now, held: [], saw: false, join: false };
    if (e.state === 'title') { if (gate) { const h = gate.held; gate = null; for (const x of h) orig(x.text, x.opts); } st.armed = false; }
  });
  game.events.on('session:start', (e) => {
    if (gate && e.kind !== 'new' && e.kind !== 'join') gate = null;
    if (gate) { gate.at = game.now; gate.join = e.kind === 'join'; }
    st.armed = false;
  });
  game.events.on('session:end', () => { gate = null; st.welcome = null; st.armed = false; });

  function tick(): void {
    const g = gate;
    if (!g) return;
    const cs = game.systems.has('cutscenes') ? game.systems.get('cutscenes') : null;
    const playing = !!cs?.playing;
    if (playing) g.saw = true;
    const age = game.now - g.at;
    const done = !playing && age > 1.5 && (g.saw || age > (g.join ? 6 : 5));
    if (!done && age < 60) return;
    gate = null;
    const { folded, rest } = foldWaking(g.join ? null : st.welcome, g.held);
    st.welcome = null;
    if (folded) orig(folded, { icon: g.join ? 'ui.icon.mail' : 'ui.icon.lantern', kind: 'good', ms: 6500 });
    rest.forEach((h, i) => setTimeout(() => { try { orig(h.text, h.opts); } catch { /* ui gone */ } }, 900 * (i + 1)));
  }
  return st;
}
