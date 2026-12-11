/**
 * Spring and summer festival keepsakes (owner: festivals-a). First place in a festival's main contest earns one; they
 * are unique mementoes, not for sale. Icons: src/art/festivals/props.art.ts (`item.<id>`).
 * Awarded by src/systems/festivals/{spring,summer}/<festival>/index.ts.
 */
import type { ItemDef } from '@/core/schema';

const keepsake = (id: string, name: string, festival: string, description: string, lore: string): ItemDef => ({
  id, name, description, category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival', `festival.${festival}`], lore,
});

export default [
  keepsake('bud_saucer', "Champion's Bud Saucer", 'first_flush',
    'A white saucer with a green rim, given to the best picker at First Flush. A silver bud is painted in the well, for Pekoe.',
    'The Cranes have handed one out every spring since the contest began. Madam Ysolde keeps a list of who has them, and does not share it.'),
  keepsake('blossom_fan', 'Mistblossom Fan', 'mistblossom_viewing',
    'A folding paper fan painted with nine falling petals. Whoever catches the most at the Viewing takes it home.',
    'Lune paints a new one every year and leaves one petal unfinished, so the wish has somewhere to go.'),
  keepsake('golden_seedling_pin', 'Golden Seedling Pin', 'paddy_splash',
    'A small brass rice seedling on a pin, for the straightest, fastest planter at Paddy Splash. Still a little muddy.',
    'The Reeds own eleven. Anselm polishes them on the morning of the race and pretends he does not.'),
  keepsake('captain_feather', "Captain's Feather", 'paddy_splash',
    'A glossy drake feather tied with red string: the duck-herding prize. Captain shed it and allowed it to be given away.',
    'Captain is Anselm\'s oldest drake. He always goes last through the gate, and he always decides when.'),
  keepsake('firefly_jar', 'Firefly Glass', 'firefly_vigil',
    'An empty stoppered jar of old green glass, for the count closest to Linnet\'s at the Vigil. It holds the idea of fireflies.',
    'Nobody puts a firefly in it. That is the point of it. You hold it up at night and the ones outside do the rest.'),
] satisfies ItemDef[];
