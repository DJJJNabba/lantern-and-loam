/**
 * Interior stations with FIXED ids other agents rely on (owner: art-interiors). Sprites: src/art/interiors/stations.art.ts.
 * Station objects carry `props.station` ('workbench' | 'kitchen' | 'tea_table'), which crafting recipes name in
 * `RecipeDef.station`; behaviour 'station' = interact opens that crafting list.
 */
import type { ObjectDef } from '@/core/schema';
import { furnObject, type FurnSpec } from './furn_lib';

export const STATIONS: FurnSpec[] = [
  { id: 'furn.bed', name: 'Bed', size: [1, 2], behavior: 'bed', prompt: 'Sleep', desc: 'A low timber bed with a quilted futon. Sleep here to end the day.', price: 200, shadow: 'none' },
  { id: 'furn.bed_double', name: 'Double Bed', size: [2, 2], behavior: 'bed', prompt: 'Sleep', props: { double: true }, desc: 'A wide bed with two pillows and an indigo quilt.', price: 600 },
  { id: 'furn.chest', name: 'Chest', item: 'chest', behavior: 'chest', props: { slots: 36 }, prompt: 'Open', desc: 'A lacquered wooden chest with brass corners. Holds 36 stacks.', price: 50, tags: ['storage'] },
  { id: 'furn.workbench', name: 'Workbench', item: 'workbench', size: [2, 1], behavior: 'station', props: { station: 'workbench' }, prompt: 'Craft', desc: 'A sturdy bench with a vise. Lets you craft tools, furniture and fittings.', price: 150, tags: ['station'] },
  { id: 'furn.stove', name: 'Kitchen Stove', item: 'kitchen_stove', size: [2, 1], behavior: 'station', props: { station: 'kitchen' }, prompt: 'Cook', desc: 'A clay range with two fire mouths, a pot and a kettle. Cook meals here.', price: 400, tags: ['station', 'light'] },
  { id: 'furn.tea_table', name: 'Tea Table', item: 'tea_table', size: [2, 1], behavior: 'station', props: { station: 'tea_table' }, prompt: 'Brew', desc: 'A dark lacquered table set with a clay pot and three cups. Brew tea here.', price: 300, tags: ['station', 'table'] },
  { id: 'furn.shop_counter', name: 'Shop Counter', connects: 'shop_counter', behavior: 'shop_counter', desc: 'A long wooden counter with a brass rail. Joins up with its neighbours.', price: 120, tags: ['counter'] },
  { id: 'furn.notice_board', name: 'Notice Board', size: [2, 1], behavior: 'notice_board', prompt: 'Read', item: false, desc: 'Requests and news pinned under a little slate roof.', price: 0 },
  { id: 'furn.bookshelf', name: 'Bookshelf', size: [2, 1], behavior: 'sign', prompt: 'Browse', props: { text: 'Rows of well-thumbed books: almanacs, recipes, and someone\'s pressed-leaf diary.' }, desc: 'A tall shelf full of books. Browse it for a moment of quiet.', price: 350, tags: ['readable'] },
  { id: 'furn.bookshelf_small', name: 'Small Bookshelf', behavior: 'sign', prompt: 'Browse', props: { text: 'A few favourite books and a little jar of buttons.' }, desc: 'A narrow shelf of books.', price: 180, tags: ['readable'] },
  { id: 'furn.mailbox', name: 'Mailbox', behavior: 'mailbox', prompt: 'Check mail', item: false, shadow: 'cast', desc: 'A post box with a little slate roof. The flag goes up when mail arrives.', price: 0, tags: ['outdoor'] },
];

export default STATIONS.map(furnObject) satisfies ObjectDef[];
