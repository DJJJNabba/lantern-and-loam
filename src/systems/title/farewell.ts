/**
 * What a guest sees when the co-op room ends under them (QA-COOP-07): never a silent title.
 *  - host closed the room            -> title notice "The host closed the farm." (persistent, OK)
 *  - network lost for good           -> title notice "Connection lost — trying to rejoin…" that retries the same
 *                                       room by itself, then offers Retry / Cancel
 *  - while the net layer reconnects  -> in-game banner "Connection lost — trying to rejoin… (n/3)"
 * The notice lives on `TitleCtx.notice` and is drawn by the main screen until dismissed.
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import { HOST_CLOSED, LOST_CONNECTION } from '@/net/protocol';
import type { TitleCtx } from './ctx';
import { readableNetError } from './format';
import { joinRoom, quitToTitle, sessionOf } from './session';
import { R } from './ui-kit';

export type NoticeKind = 'closed' | 'rejoining' | 'failed';
export interface Notice { kind: NoticeKind; title: string; text: string; room: string | null; name: string; attempt: number; /** UI: focus was placed (local). */ focused?: boolean }

/** How a room ended, from the net status error text. */
export function classifyEnd(error: string): 'closed' | 'lost' {
  if (error === LOST_CONNECTION || /lost connection|reconnect|timed? ?out|did not answer/i.test(error)) return 'lost';
  return 'closed';
}

/** Title-side text for a room that ended (pure; tested). */
export function noticeFor(error: string, room: string | null, name: string): Notice {
  if (classifyEnd(error) === 'lost') {
    return { kind: 'rejoining', title: 'Connection lost', text: 'Connection lost — trying to rejoin…', room, name, attempt: 0 };
  }
  const host = error === HOST_CLOSED || /host (closed|left)/i.test(error);
  const unexpected = /disconnected|has ended/i.test(error);
  return {
    kind: 'closed', title: 'The farm has closed',
    text: host ? 'The host closed the farm. Your bag and progress stay on their save for next time.'
      : unexpected ? 'The host’s game closed unexpectedly. Your bag and progress stay on their save for next time.'
        : error,
    room, name, attempt: 0,
  };
}

const ATTEMPTS = 3;

export interface Farewell {
  /** In-game reconnect line while the net layer retries (null when connected). */
  readonly reconnecting: string | null;
  retry(): void;
  cancel(): void;
}

export function installFarewell(game: Game, ctx: TitleCtx): Farewell {
  let playingAs: { room: string; name: string } | null = null;
  let reconnecting: string | null = null;
  let run = 0; // bumps on cancel / new attempt run

  game.net.onStatus((s) => {
    if (s.mode === 'guest') {
      if (s.connected && s.room) {
        playingAs = { room: s.room, name: avatarName() };
        reconnecting = null;
      } else if (s.error && playingAs) reconnecting = `Connection lost — trying to rejoin… ${/\((\d\/\d)\)/.exec(s.error)?.[0] ?? ''}`.trim();
      return;
    }
    if (s.mode === 'solo' && !s.error) { playingAs = null; reconnecting = null; return; } // left on purpose
    if (s.mode === 'solo' && s.error && playingAs) {
      const was = playingAs;
      playingAs = null; reconnecting = null;
      ctx.notice = noticeFor(s.error, was.room, was.name);
      if (ctx.notice.kind === 'rejoining') void rejoin();
    }
  });
  game.events.on('session:end', () => { reconnecting = null; });
  // in game: the net layer is retrying (guest) -> say so instead of freezing silently
  game.ui?.hud.add({
    id: 'title.reconnecting', order: 96, hideInMenus: false,
    visible: () => !!reconnecting && game.net.mode === 'guest',
    draw(f) {
      const text = reconnecting ?? '';
      const w = f.measure(text).w + 24;
      const r = R((f.w - w) / 2, 6, w, 18);
      f.panel(r, 'dark');
      f.text(text, r.x + 12, r.y + 5, { color: 'paper.4' });
    },
  });

  function avatarName(): string {
    try { const n = game.state.perPlayer<{ name?: string }>('avatar', () => ({})).of(game.net.localId).value.name; if (n) return n; } catch { /* no avatar store */ }
    return game.settings.get<string>('player.name', '');
  }

  async function waitTitle(): Promise<boolean> {
    for (let i = 0; i < 100; i++) {
      const st = sessionOf(game)?.state;
      if (!st || st === 'title') return true;
      await sleep(100);
    }
    return false;
  }

  async function rejoin(): Promise<void> {
    const n = ctx.notice;
    if (!n?.room) return;
    const my = ++run;
    let last = '';
    for (let i = 0; i < ATTEMPTS; i++) {
      if (run !== my) return;
      ctx.notice = { ...n, kind: 'rejoining', title: 'Connection lost', text: 'Connection lost — trying to rejoin…', attempt: i + 1 };
      if (!(await waitTitle()) || run !== my) return;
      try {
        await joinRoom(game, n.room, n.name || undefined);
        if (run !== my) { void quitToTitle(game, false); return; } // cancelled while knocking: leave again
        ctx.notice = null;
        return;
      } catch (e) {
        last = readableNetError(e);
        if (/no game|full|mismatch|version/i.test(last)) break; // the room is gone: retrying cannot help
        await sleep(1200 * (i + 1));
      }
    }
    if (run !== my) return;
    ctx.notice = { ...n, kind: 'failed', title: 'Could not rejoin', text: `Could not get back to room ${n.room}. ${last}`.trim(), attempt: 0 };
  }

  return {
    get reconnecting() { return reconnecting; },
    retry() { if (ctx.notice?.room) void rejoin(); },
    cancel() { run++; ctx.notice = null; },
  };
}

/** Draws the persistent notice card (title main screen). Returns true while it is showing. */
export function drawNotice(f: UiFrame, ctx: TitleCtx, fw: Farewell): boolean {
  const n = ctx.notice;
  if (!n) return false;
  const s = f.safe;
  const w = Math.min(s.w - 24, 280);
  const body = n.kind === 'rejoining' ? `${n.text}${n.attempt ? ` (${n.attempt}/${ATTEMPTS})` : ''}` : n.text;
  const th = f.measure(body, { wrap: w - 20 }).h;
  const bh = f.touch ? 20 : 16;
  const h = 26 + th + 10 + bh + 8;
  const r = R(s.x + (s.w - w) / 2, s.y + s.h - h - 8, w, h);
  f.panel(r, 'panel');
  f.sprite(n.kind === 'closed' ? 'ui.icon.lantern' : 'ui.icon.players', r.x + 10, r.y + 8);
  f.text(`{b}${n.title}{/b}`, r.x + 28, r.y + 9, { color: 'ink.0' });
  f.text(body, r.x + 10, r.y + 26, { color: 'ink.1', wrap: w - 20 });
  const by = r.y + r.h - bh - 8;
  const first = !n.focused;
  n.focused = true;
  if (n.kind === 'closed') {
    if (f.button('fw.ok', R(r.x + r.w - 70, by, 60, bh), 'OK', { icon: 'ui.icon.check' })) fw.cancel();
    if (first) f.focus('fw.ok');
  } else if (n.kind === 'rejoining') {
    if (f.button('fw.cancel', R(r.x + r.w - 80, by, 70, bh), 'Cancel', { icon: 'ui.close' })) fw.cancel();
    if (first) f.focus('fw.cancel');
  } else {
    if (f.button('fw.retry', R(r.x + r.w - 160, by, 80, bh), 'Try again', { icon: 'ui.icon.players' })) fw.retry();
    if (f.button('fw.cancel', R(r.x + r.w - 74, by, 64, bh), 'Cancel', { icon: 'ui.close' })) fw.cancel();
    if (first) f.focus('fw.retry');
  }
  return true;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
