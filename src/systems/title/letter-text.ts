/** Ottilie Lark's letter (canonical text: docs/design/lore.md §11.4). Paragraphs; '\n' keeps line breaks. */
export const LETTER: readonly string[] = [
  'My dear one,',
  'If Posy has handed you this, then I’ve gone on ahead and the farm is yours. Don’t be sad for long. I had eighty-one springs on this mountain and I liked nearly all of them.',
  'I won’t pretend the place is tidy. The upper steps have gone to bramble, the glasshouse lost its roof the winter after the long wind, and the walls on the middle step lean like old men at a gate. The lower field is good. Start there.',
  'You’ll have heard the lanterns are dark. All nine, now. I kept the Ninth as long as my knees would climb to Cloudgate, and one winter longer than that, and then I couldn’t. I’m sorry for it. It was never a thing one person could carry, which is the whole point of it, and I was too stubborn to say so while there were still people to say it to.',
  'The Wardens aren’t angry. They’re waiting. There’s a difference, and it matters.',
  'You don’t have to do any of it. A farm is plenty. But if you find yourself on the Switchback at dusk, looking up at the dark posts, and something in you says {c:vermilion.1}well, someone ought to{/c} — that’s the mountain talking. She was always glad of company.',
  'Some things you should know. Posy knows everything I forgot to write down. The spring runs cold but never runs out. Hale will grumble and then do good work. Don’t pay Fen’s first price. Leave the ninth furrow.',
  'The kettle is on its hook by the stove. Put it on. Then go outside and look at the view before you do anything else. That’s an order.',
  'With all my love, and a great deal of mud,\nYour grandmother,\nOttilie Lark',
  'P.S. The key to the tea chest is in the toad.',
];

/** Plain text (markup stripped) for measuring / tests. */
export const letterPlain = (p: string): string => p.replace(/\{\/?c(:[^}]*)?\}/g, '');

/**
 * Split paragraphs into pages that fit `maxH` px, using `measure(text) -> height`. A paragraph taller than a page gets
 * a page of its own. Pages keep paragraph order and are joined with blank lines.
 */
export function paginate(paras: readonly string[], maxH: number, measure: (text: string) => number): string[] {
  const pages: string[] = [];
  let cur: string[] = [];
  for (const p of paras) {
    const next = [...cur, p].join('\n\n');
    if (cur.length && measure(next) > maxH) { pages.push(cur.join('\n\n')); cur = [p]; }
    else cur.push(p);
  }
  if (cur.length) pages.push(cur.join('\n\n'));
  return pages;
}
