/** The starter quests and letters only reference ids that exist. */
import { describe, expect, it } from 'vitest';
import type { Reward } from '@/core/schema/common';
import type { ItemDef } from '@/core/schema/item';
import type { NpcDef } from '@/core/schema/npc';
import starterMail from '@/content/mail/starter';
import starterQuestsRaw from '@/content/quests/starter';
import type { MailDef, QuestDef } from '@/core/schema/story';

const starterQuests: QuestDef[] = starterQuestsRaw;
const starterMailDefs: MailDef[] = starterMail;

const load = <T extends { id: string }>(mods: Record<string, unknown>): Set<string> => {
  const ids = new Set<string>();
  for (const [path, m] of Object.entries(mods)) {
    if (path.split('/').some((p) => p.startsWith('_'))) continue;
    const d = (m as { default?: T | T[] }).default;
    for (const x of Array.isArray(d) ? d : d ? [d] : []) if (x && typeof x.id === 'string') ids.add(x.id);
  }
  return ids;
};
const itemIds = load<ItemDef>(import.meta.glob('/src/content/items/**/*.ts', { eager: true }));
const npcIds = load<NpcDef>(import.meta.glob('/src/content/npcs/**/*.ts', { eager: true }));
const questIds = new Set(starterQuests.map((q) => q.id));
const mailIds = new Set(starterMail.map((m) => m.id));

function checkReward(r: Reward, where: string, bad: string[]): void {
  if (r.type === 'item' && !itemIds.has(r.id)) bad.push(`${where}: item ${r.id}`);
  if (r.type === 'friendship' && !npcIds.has(r.npc)) bad.push(`${where}: npc ${r.npc}`);
  if (r.type === 'mail' && !mailIds.has(r.id)) bad.push(`${where}: mail ${r.id}`);
}

describe('starter content', () => {
  it('references existing items, villagers, quests and letters', () => {
    const bad: string[] = [];
    for (const q of starterQuests) {
      if (q.giver && !npcIds.has(q.giver)) bad.push(`${q.id}: giver ${q.giver}`);
      for (const n of q.next ?? []) if (!questIds.has(n)) bad.push(`${q.id}: next ${n}`);
      for (const o of q.objectives) {
        if ((o.type === 'deliver' || o.type === 'collect' || o.type === 'ship') && o.item && !itemIds.has(o.item)) bad.push(`${q.id}: item ${o.item}`);
        if ((o.type === 'deliver' && !npcIds.has(o.to)) || (o.type === 'talk' && !npcIds.has(o.npc))) bad.push(`${q.id}: npc`);
      }
      q.rewards.forEach((r) => checkReward(r, q.id, bad));
    }
    for (const m of starterMailDefs) {
      if (!npcIds.has(m.from) && !/^[A-Z]/.test(m.from)) bad.push(`${m.id}: from ${m.from}`);
      (m.attachments ?? []).forEach((r) => checkReward(r, m.id, bad));
    }
    expect(bad).toEqual([]);
    expect(starterQuests.length).toBeGreaterThanOrEqual(8);
    expect(starterMail.length).toBeGreaterThanOrEqual(6);
  });
});
