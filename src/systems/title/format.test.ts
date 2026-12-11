import { describe, expect, it } from 'vitest';
import {
  asPronoun, checkCode, cleanName, farmTitle, formatChimes, formatDate, formatPlaytime, formatSavedAt, inviteLink, readableNetError,
  sanitizeCode, slotCard,
} from './format';

const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);

describe('slot card formatting', () => {
  it('uses the poetic season names', () => {
    expect(formatDate({ year: 1, season: 'spring', day: 1 })).toBe('Mistbloom 1, Year 1');
    expect(formatDate({ year: 2, season: 'summer', day: 14 })).toBe('Highsun 14, Year 2');
    expect(formatDate({ year: 3, season: 'autumn', day: 28 })).toBe('Lanternfall 28, Year 3');
    expect(formatDate({ year: 1, season: 'winter', day: 99 })).toBe('Stillsnow 28, Year 1');
    expect(formatDate(undefined)).toBe('An unknown day');
  });

  it('formats chimes, playtime and save times', () => {
    expect(formatChimes(1)).toBe('1 chime');
    expect(formatChimes(12345)).toBe('12,345 chimes');
    expect(formatPlaytime(5)).toBe('under a minute');
    expect(formatPlaytime(12 * 60 + 5)).toBe('12m');
    expect(formatPlaytime(2 * 3600 + 5 * 60)).toBe('2h 05m');
    expect(formatSavedAt(NOW - 10_000, NOW)).toBe('just now');
    expect(formatSavedAt(NOW - 60_000, NOW)).toBe('1 minute ago');
    expect(formatSavedAt(NOW - 5 * 60_000, NOW)).toBe('5 minutes ago');
    expect(formatSavedAt(NOW - 3 * 3600_000, NOW)).toBe('3 hours ago');
    expect(formatSavedAt(NOW - 30 * 3600_000, NOW)).toBe('yesterday');
    expect(formatSavedAt(NOW - 4 * 86400_000, NOW)).toBe('4 days ago');
    expect(formatSavedAt(Date.UTC(2026, 2, 4, 12), NOW)).toMatch(/^[34] Mar 2026$/);
    expect(formatSavedAt(0, NOW)).toBe('never');
  });

  it('builds a full card from good metadata', () => {
    const c = slotCard({ slot: 's1', name: '  Wren  ', farm: 'Ninth Step', date: { year: 1, season: 'autumn', day: 3 }, money: 1500, playtime: 3700, savedAt: NOW - 120_000, version: 1 }, NOW);
    expect(c).toEqual({ slot: 's1', damaged: false, name: 'Wren', farm: 'Ninth Step', date: 'Lanternfall 3, Year 1', chimes: '1,500 chimes', playtime: '1h 01m', saved: '2 minutes ago' });
  });

  it('marks broken metadata as damaged instead of throwing', () => {
    for (const bad of [null, undefined, 42, 'x', {}, { slot: 's2' }, { slot: 's3', date: { season: 'monsoon' } }]) {
      const c = slotCard(bad, NOW);
      expect(c.damaged).toBe(true);
      expect(c.problem).toBeTruthy();
      expect(c.name).toBe('Farmer');
    }
  });

  it('farm titles and names', () => {
    expect(farmTitle('Ninth Step')).toBe('Ninth Step Farm');
    expect(farmTitle('Lark’s Rest')).toBe('Lark’s Rest');
    expect(farmTitle('Moss Farm')).toBe('Moss Farm');
    expect(farmTitle('  ')).toBe('Ninth Step Farm');
    expect(cleanName('  a   b  ', 'x')).toBe('a b');
    expect(cleanName('{c:red}hi{/c}', 'x')).toBe('c:redhi/c');
    expect(cleanName('', 'Farmer')).toBe('Farmer');
    expect(cleanName('abcdefghijklmnopqrstuvwxyz', 'x')).toHaveLength(16);
  });
});

describe('join codes', () => {
  it('sanitises typed input', () => {
    expect(sanitizeCode('ab-cd')).toBe('ABCD');
    expect(sanitizeCode('kt rw extra')).toBe('KTRW');
    expect(sanitizeCode('io01')).toBe('');
  });

  it('validates with readable reasons', () => {
    expect(checkCode('KTRW')).toEqual({ ok: true, code: 'KTRW' });
    expect(checkCode('k-t r w')).toEqual({ ok: true, code: 'KTRW' });
    expect(checkCode('')).toMatchObject({ ok: false });
    expect(checkCode('KTR')).toEqual({ ok: false, reason: '1 more letter.' });
    expect(checkCode('KT')).toEqual({ ok: false, reason: '2 more letters.' });
    expect(checkCode('KTRWX')).toMatchObject({ ok: false, reason: 'Room codes are exactly 4 letters.' });
    expect(checkCode('KOIW')).toMatchObject({ ok: false, reason: 'Room codes never use I or O.' });
    expect(checkCode('K7RW')).toMatchObject({ ok: false, reason: 'Room codes are letters only.' });
  });

  it('invite links and errors', () => {
    expect(inviteLink('http://192.168.1.5:5173', '/', 'KTRW')).toBe('http://192.168.1.5:5173/?net=join&room=KTRW');
    expect(readableNetError(new Error('[net] no_room: room not found'))).toMatch(/No game with that code/);
    expect(readableNetError(new Error('room full'))).toMatch(/full/);
    expect(readableNetError(new Error('WebSocket connection failed'))).toMatch(/relay/);
    expect(readableNetError('')).toMatch(/went wrong/);
    expect(asPronoun('she')).toBe('she');
    expect(asPronoun('xyz')).toBe('they');
  });
});
