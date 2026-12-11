import { describe, expect, it } from 'vitest';
import { parseMarkup, stripMarkup } from './markup';

describe('parseMarkup', () => {
  it('returns plain text as one node', () => {
    expect(parseMarkup('Hello there')).toEqual([{ t: 'text', s: 'Hello there', color: undefined, bold: false }]);
  });

  it('handles colour and bold, including nesting', () => {
    const n = parseMarkup('a{c:amber.2}b{b}c{/b}{c:ink.0}d{/c}e{/c}f');
    expect(n.map((x) => (x.t === 'text' ? [x.s, x.color ?? '-', x.bold] : x.t))).toEqual([
      ['a', '-', false], ['b', 'amber.2', false], ['c', 'amber.2', true], ['d', 'ink.0', false], ['e', 'amber.2', false], ['f', '-', false],
    ]);
  });

  it('parses icons, line breaks and tokens', () => {
    const n = parseMarkup('Hi {player}!\n{e:happy}Take {i:item.turnip}');
    expect(n).toEqual([
      { t: 'text', s: 'Hi ', color: undefined, bold: false },
      { t: 'token', name: 'player', raw: '{player}', color: undefined, bold: false },
      { t: 'text', s: '!', color: undefined, bold: false },
      { t: 'br' },
      { t: 'token', name: 'e', arg: 'happy', raw: '{e:happy}', color: undefined, bold: false },
      { t: 'text', s: 'Take ', color: undefined, bold: false },
      { t: 'icon', id: 'item.turnip', color: undefined, bold: false },
    ]);
  });

  it('keeps invalid braces, escapes {{ and ignores stray closers', () => {
    expect(stripMarkup('a { b {{c} d{/c}{/b}e')).toBe('a { b {c} de');
  });

  it('closes unclosed tags at the end and merges same-style runs', () => {
    const n = parseMarkup('{b}bold');
    expect(n).toEqual([{ t: 'text', s: 'bold', color: undefined, bold: true }]);
    expect(parseMarkup('ab{/c}cd')).toEqual([{ t: 'text', s: 'abcd', color: undefined, bold: false }]);
  });
});
