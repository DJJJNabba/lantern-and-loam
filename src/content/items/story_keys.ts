/**
 * Story items: the Firstflame, courtship tokens, Ottilie Lark's keepsakes and quest tokens. Owner: storydata.
 * Design notes and who hands out each item: docs/design/story.md §7.
 *
 * Categories: `key` items cannot be sold, dropped or gifted (the Firstflame, letters that must reach one person).
 * `bouquet` and `keepsake` stay `misc` on purpose: the npc system gives them as gifts to start courting / partnering.
 * Tokens Kettlewick folk keep afterwards are `misc` with price 0 so the crate never eats them by accident.
 */
import type { ItemDef } from '@/core/schema';

export default [
  // ---- the Firstflame (Moon rite, finale)
  {
    id: 'firstflame', name: 'Firstflame Lantern', category: 'key', price: 0, stack: 1,
    tags: ['story', 'light', 'spirit', 'offering.moon'],
    description: 'Your hand lantern, lit from the ember of the First Kindling, burning on nothing and warm as a held cup against your ribs.',
    lore: 'Carried down into the Stair in the Year 41 so that one flame descended from the first would always exist. It cannot be put out, sold or set down anywhere but the Kindling Stone.',
  },

  // ---- courtship (npc system: `bouquet` at 8 bonds starts courting, `keepsake` at 10 while courting = partner)
  {
    id: 'bouquet', name: 'Mist-Bound Bouquet', category: 'misc', price: 0, stack: 10,
    tags: ['story', 'courtship', 'gift', 'flower'],
    description: 'Mountain flowers bound with a picker\'s green cord, still beaded with the morning mist they were gathered in.',
    lore: 'On the Grandmother you do not ask; you bind the flowers the way your family binds tea flags and hand them over with both hands. If they are taken with both hands, the answer is yes.',
  },
  {
    id: 'keepsake', name: 'Paired Cords', category: 'misc', price: 0, stack: 10,
    tags: ['story', 'courtship', 'gift', 'cloth'],
    description: 'Two cords, one indigo and one straw-gold, knotted into each other nine times and waxed with tea-seed oil until they smell faintly of a lantern.',
    lore: 'Friendship on the mountain is counted in knots; a partnership is two cords knotted into each other. Each keeps one end tied at the wrist or the door-latch, and the nine knots in the middle belong to both.',
  },

  // ---- Ottilie Lark's keepsakes
  {
    id: 'ottilie_straw_hat', name: "Ottilie's Straw Hat", category: 'gear', price: 0, stack: 1,
    tags: ['story', 'keepsake', 'gear', 'gear.hat'],
    gear: { slot: 'hat', defense: 0, stats: { farming: 1 } },
    description: 'A man\'s old straw hat, crown softened by sixty summers of sweat, with a tea flag still tucked in the band.',
    lore: 'Posy kept it on her own peg for a winter, then decided it was not hers to keep.',
  },
  {
    id: 'lark_ribbon_cutting', name: "Lark's Ribbon Cutting", category: 'misc', price: 0, stack: 99,
    tags: ['story', 'keepsake', 'tea_cutting'],
    description: 'A hand-long cutting with two wavy-edged leaves left on, wrapped in damp moss that smells of peach skin.',
    lore: 'From the last bush of Ottilie\'s cultivar, in the elbow of the step-house wall on the upper step.',
  },
  {
    id: 'letter_to_posy', name: 'Letter to Posy', category: 'key', price: 0, stack: 1,
    tags: ['story', 'letter'],
    description: 'A folded page in Ottilie\'s square hand, pressed so long between almanac leaves that it smells of old tea dust.',
    lore: 'Never sent. Addressed simply "Posy". Some letters are only finished when they arrive.',
  },
  {
    id: 'tin_lids_box', name: 'Box of Tin Lids', category: 'misc', price: 0, stack: 1,
    tags: ['story', 'keepsake', 'readable'],
    description: 'Sixty-three round tea-tin lids in a cedar box, each with a note pasted inside, and the whole box rattles like a spring rain.',
    lore: 'The tin exchange: every spring, Ottilie and Posy sent each other a tin of first tea with a note inside the lid. Posy kept every lid. Now you do.',
  },

  // ---- quest tokens (village storylines)
  {
    id: 'ropeway_mailsack', name: 'Ropeway Mail Sack', category: 'misc', price: 0, stack: 1,
    tags: ['story', 'letter'],
    description: 'A canvas sack stencilled KETTLEWICK ROPEWAY, stiff with thirty-three winters of weather, that crackles with letters when you lift it.',
    lore: 'It rode down the cable in the Splitting Winter of 1171 and stopped halfway when the cable did.',
  },
  {
    id: 'corra_letter', name: 'Undelivered Letter', category: 'key', price: 0, stack: 1,
    tags: ['story', 'letter'],
    description: 'An envelope addressed to Mistress Lark in a careful young hand, soft at the corners from two years in a courier\'s satchel.',
    lore: 'Nessa carried it for two years because the address no longer had anyone at it. Couriers do not throw letters away.',
  },
  {
    id: 'wenna_lantern', name: "Wenna's Lantern", category: 'misc', price: 0, stack: 1,
    tags: ['story', 'keepsake', 'light'],
    description: 'A delver\'s brass lantern with a dented hood and a wick burned down to a stub, cold as the floor it sat on for eleven years.',
    lore: 'Left at Dolm\'s shut Gates on floor 30 in 1193, as an offering, by Garrick Stonehand. It was his partner\'s.',
  },
  {
    id: 'bell_mould', name: 'Grandfather Hask\'s Bell Mould', category: 'misc', price: 0, stack: 1,
    tags: ['story', 'keepsake'],
    description: 'A heavy two-part clay mould bound with iron straps, the inside still glazed with a skin of old bronze that smells of struck flint.',
    lore: 'Found in the Delvers\' Lodge cellar, where Garrick has "never seen it".',
  },
  {
    id: 'bronze_oarlocks', name: 'Bronze Oarlocks', category: 'misc', price: 0, stack: 2,
    tags: ['story'],
    description: 'A pair of freshly cast oarlocks, still dull from the sand and ringing faintly when they knock together.',
    lore: 'Cast by Tobin in Hale\'s old moulds, which Hale does not admit to owning.',
  },
  {
    id: 'tam_letter', name: 'Letter from Tam', category: 'misc', price: 0, stack: 1,
    tags: ['story', 'letter'],
    description: 'A barge-stained envelope from the lowland river, addressed in a big square hand to "Odessa, the Pantry, the top of the world".',
    lore: 'Odessa will read it three times, put it in her apron and tell no one what it says. Then she will tell Thessaly.',
  },
  {
    id: 'school_charter', name: 'School Charter', category: 'key', price: 0, stack: 1,
    tags: ['story', 'readable'],
    description: 'A brittle sheet in a leather sleeve, the ink gone brown, smelling of the Archive\'s cedar drawers.',
    lore: 'Kettlewick school, founded 1031: "open to any person of the village who would learn". It does not say how old.',
  },
  {
    id: 'reader_mask', name: 'Old Reader\'s Mask', category: 'key', price: 0, stack: 1,
    tags: ['story', 'spirit'],
    description: 'A pale lacquered mask with no mouth, cracked across the brow, cool and slightly damp as if it had been breathing mist.',
    lore: 'Mist-readers pass the craft from one to one. This mask belonged to the reader who taught Sable.',
  },
] satisfies ItemDef[];
