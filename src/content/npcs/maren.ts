import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, THU, SAT, SUN, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Maren)
 * love:    ginger tea, honey, a good book (lore texts), roasted rice tea, chestnut soup
 * like:    any tea, eggs, citrus (sunfruit), clean linen/silk, herbs
 * dislike: rice wine ("I see what it does"), very spicy food, anything from the Depths still dusty
 * hate:    moonshine-strength spirits, raw fish, "remedies" from Fen's cart
 */
export default {
  id: 'maren',
  name: 'Maren',
  fullName: 'Doc Maren Solace',
  role: 'Village healer',
  age: 'adult',
  birthday: { season: 'winter', day: 9 },
  home: { map: 'int.maren_house', spot: 'maren.bed' },
  look: {
    body: 'average',
    skin: 'skin5',
    hair: { style: 'long locs wrapped high in an indigo cloth, a few grey locs loose at the temple', color: 'black-blue' },
    face: ['half-moon reading glasses low on the nose', 'steady level gaze', 'small gold-straw earring in one ear'],
    outfit: { top: 'paper-cream long coat with plum trim and deep pockets', bottom: 'plum trousers, soft boots', colors: ['paper', 'plum', 'indigo'] },
    accessories: ['leather satchel tied with a vermilion cord knot', 'pocket watch on a straw-brass chain'],
    notes: 'Sturdy, calm, sensible boots. Silhouette = tall wrapped hair + satchel bouncing at the hip. Neutral portrait: eyebrows patiently raised over the glasses. Surprised portrait is barely different (she is unflappable) — glasses pushed up instead.',
  },
  bio: 'Doc Maren Solace has set bones on the Switchback in a blizzard, delivered half the village under thirty, and never once raised her voice. She rents the back room of the Vey Apothecary as a surgery and is training Sorrel to take it over, whether Sorrel likes the idea or not. She lives in a narrow house by the middle bridge; her wife Hollis lives in a cabin in Cedarhush; they have dinner together every Sunday and have done for nineteen years. She is afraid of heights and lives on a mountain anyway.',
  traits: ['unflappable', 'dry', 'kind', 'observant', 'stubborn', 'quietly ambitious'],
  relations: { hollis: 'wife', sorrel: 'protégée', linnet: 'book-club friend', garrick: 'difficult patient', posy: 'patient and friend', oriel: 'colleague' },
  gifts: {
    love: ['ginger_black_tea', 'brewed_ginger_black_tea', 'chestnut_honey', 'wild_honey', 'toasted_rice_tea', 'roasted_buckwheat_tea', 'lanternfall_chestnut_soup'],
    like: ['category:tea', 'tag:tea_drink', 'tag:egg', 'sunfruit', 'silk_bolt', 'tag:herb', 'ginger', 'wardwort', 'wardwort_tisane', 'tag:honey'],
    dislike: ['tag:wine', 'tag:spicy', 'category:artifact', 'tag:monster_part'],
    hate: ['category:fish', 'clear_rice_wine', 'ink_rice_wine'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('8:00', 'kettlewick', 'river.steps', 'down', 'walk'),
      s('9:00', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('12:30', 'kettlewick', 'square.bench.2', 'down', 'eat'),
      s('13:30', 'int.apothecary', 'surgery.cot', 'left', 'treat'),
      s('16:30', 'kettlewick', 'school.door', 'up', 'chat'),
      s('18:00', 'int.maren_house', 'reading.chair', 'up', 'read'),
      s('22:00', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
    // House calls: Garrick on Tuesday (he complains), Posy on Thursday (she makes her stay for tea).
    plan('tuesday', { dayOfWeek: TUE }, P.day, [
      s('6:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('8:00', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('11:00', 'int.lodge', 'hearth.chair.2', 'left', 'treat'),
      s('13:00', 'hollow_stair', 'lodge.porch', 'down', 'eat'),
      s('14:30', 'int.apothecary', 'surgery.cot', 'left', 'treat'),
      s('18:00', 'int.maren_house', 'reading.chair', 'up', 'read'),
      s('22:00', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
    plan('thursday', { dayOfWeek: THU }, P.day, [
      s('6:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('8:00', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('11:00', 'int.wick_cottage', 'tea.table', 'up', 'treat'),
      s('13:00', 'terrace_road', 'overlook', 'up', 'rest'),
      s('14:30', 'int.apothecary', 'surgery.cot', 'left', 'treat'),
      s('18:30', 'int.reed_farmstead', 'guest.seat', 'up', 'chat'),
      s('21:30', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
    plan('saturday', { dayOfWeek: SAT }, P.day, [
      s('7:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('9:00', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('12:00', 'terrace_road', 'fen.cart.browse.1', 'up', 'inspect'),
      s('13:30', 'kettlewick', 'square.bench.2', 'down', 'read'),
      s('16:00', 'int.pantry', 'shelves', 'up', 'shop'),
      s('18:00', 'int.maren_house', 'reading.chair', 'up', 'read'),
      s('22:00', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
    // Sunday: dinner at the ranger cabin. She stays the night and walks back at dawn.
    plan('sunday', { dayOfWeek: SUN }, P.weather + 5, [
      s('7:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('9:30', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('13:00', 'int.pantry', 'shelves', 'up', 'shop'),
      s('15:00', 'cedarhush', 'owl_tree.3', 'up', 'stand'),
      s('16:30', 'int.ranger_cabin', 'hearth', 'up', 'cook'),
      s('19:00', 'int.ranger_cabin', 'table.2', 'left', 'eat'),
      s('22:00', 'int.ranger_cabin', 'maren.guest_bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('8:30', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('12:30', 'int.apothecary', 'counter.front', 'down', 'chat'),
      s('13:30', 'int.apothecary', 'surgery.cot', 'left', 'treat'),
      s('17:00', 'int.maren_house', 'reading.chair', 'up', 'read'),
      s('22:00', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:30', 'int.maren_house', 'kitchen.table', 'up', 'drink_tea'),
      s('8:30', 'int.apothecary', 'surgery.desk', 'up', 'write'),
      s('11:00', 'int.smithy', 'hearth.bench.4', 'up', 'treat'),
      s('12:30', 'int.apothecary', 'surgery.cot', 'left', 'treat'),
      s('16:30', 'int.maren_house', 'reading.chair', 'up', 'read'),
      s('21:30', 'int.maren_house', 'maren.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
