/**
 * Every player-visible string in content (owner: fix-story): dialogue (lines, choices, replies, intro, again, gift
 * reactions), scene speech/cards, quest titles/descriptions/objectives, mail, lore, festival descriptions, NPC bios,
 * rite texts. Used by tests/content/terminology.test.ts and .scratch/fix-story/text.ts.
 */
import type { DefRec } from '../../tools/validate/load';

export interface TextRow { src: string; who: string; text: string }

export function visibleText(defs: DefRec[]): TextRow[] {
  const rows: TextRow[] = [];
  const add = (src: string, who: string, t: unknown): void => {
    if (typeof t === 'string' && t.trim()) rows.push({ src, who, text: t });
    else if (Array.isArray(t)) for (const x of t) add(src, who, x);
  };
  const scene = (src: string, steps: unknown): void => {
    if (!Array.isArray(steps)) return;
    for (const s of steps as unknown[]) {
      if (Array.isArray(s)) { scene(src, s); continue; }
      if (!s || typeof s !== 'object') continue;
      const o = s as Record<string, unknown>;
      if (typeof o.do === 'string' && /^(say|whisper|card|story\.(whisper|vo|card))$/.test(o.do)) {
        add(src, String(o.npc ?? o.speaker ?? o.do), o.text); add(src, 'title', o.title); add(src, 'choice', o.choices);
      }
      scene(src, o.steps); scene(src, o.then); scene(src, o.else);
    }
  };
  for (const d of defs) {
    const x = d.def as Record<string, any>;
    const src = `${d.registry}:${d.id}`;
    switch (d.registry) {
      case 'dialogue':
        for (const l of x.lines ?? []) { add(src, d.id, l.text); for (const c of l.choices ?? []) { add(src, 'player', c.text); add(src, d.id, c.reply); } }
        add(src, d.id, x.intro); add(src, d.id, x.again);
        for (const v of Object.values(x.gift ?? {})) add(src, d.id, v);
        break;
      case 'cutscenes': scene(src, x.steps); break;
      case 'quests': add(src, 'title', x.title); add(src, String(x.giver ?? 'journal'), x.description); for (const o of x.objectives ?? []) add(src, 'objective', o.text); break;
      case 'mail': add(src, 'subject', x.subject); add(src, String(x.from ?? 'mail'), x.body ?? x.text); break;
      case 'lore': add(src, 'title', x.title); add(src, 'lore', x.text ?? x.body ?? x.pages); break;
      case 'festivals': add(src, 'festival', x.description); break;
      case 'npcs': add(src, 'bio', x.bio ?? x.description); break;
      case 'rites': add(src, 'rite', x.description); add(src, 'rite', x.boon); break;
    }
  }
  return rows;
}
