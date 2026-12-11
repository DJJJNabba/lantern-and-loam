import { describe, expect, it } from 'vitest';
import { HOST_CLOSED, LOST_CONNECTION } from '@/net/protocol';
import { classifyEnd, noticeFor } from './farewell';
import { foldWaking } from './opening';

describe('co-op farewell notices (QA-COOP-07)', () => {
  it('the host closing the room is a goodbye, not a network failure', () => {
    expect(classifyEnd(HOST_CLOSED)).toBe('closed');
    expect(classifyEnd('The host disconnected. The game has ended.')).toBe('closed');
    const n = noticeFor(HOST_CLOSED, 'KTRW', 'Bo');
    expect(n.kind).toBe('closed');
    expect(n.text).toMatch(/^The host closed the farm\./);
    expect(noticeFor('The host disconnected. The game has ended.', 'KTRW', 'Bo').text).toMatch(/closed unexpectedly/);
  });
  it('a lost connection offers to rejoin the same room', () => {
    expect(classifyEnd(LOST_CONNECTION)).toBe('lost');
    const n = noticeFor(LOST_CONNECTION, 'KTRW', 'Bo');
    expect(n).toMatchObject({ kind: 'rejoining', room: 'KTRW', name: 'Bo' });
    expect(n.text).toBe('Connection lost — trying to rejoin…');
  });
  it('other refusals are shown as they are', () => {
    expect(noticeFor('You were removed from the game.', 'KTRW', 'Bo')).toMatchObject({ kind: 'closed', text: 'You were removed from the game.' });
  });
});

describe('the waking toasts fold into one (qa feel §9.1)', () => {
  it('welcome + letters + the first task become one line; unrelated toasts stay', () => {
    const r = foldWaking('Ninth Step Farm', [
      { text: "New: Grandmother's Letter", opts: { kind: 'info' } },
      { text: '2 letters are waiting in your mailbox', opts: { kind: 'info' } },
      { text: 'Welcome to Ninth Step Farm', opts: { kind: 'good' } },
      { text: 'Bo has joined the farm.', opts: { kind: 'good' } },
    ]);
    expect(r.folded).toBe("Welcome to Ninth Step Farm. 2 letters wait in the mailbox. New: Grandmother's Letter.");
    expect(r.rest.map((h) => h.text)).toEqual(['Bo has joined the farm.']);
    expect(foldWaking(null, []).folded).toBeNull();
  });
});
