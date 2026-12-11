/**
 * REQUIRED SPOTS for the twelve interiors of map-interiors-a (docs/design/cast.md Appendix B), plus the door/entry
 * spots every interior needs. The interiors test asserts each exists and is reachable from `entry`.
 */
export const HOSTS: Record<string, string> = {
  'int.pantry': 'kettlewick', 'int.teahouse': 'kettlewick', 'int.smithy': 'kettlewick', 'int.carpenter': 'kettlewick',
  'int.inn': 'kettlewick', 'int.apothecary': 'kettlewick', 'int.archive': 'kettlewick', 'int.school': 'kettlewick',
  'int.fishmonger': 'kettlewick', 'int.elder_hall': 'kettlewick', 'int.shrine_hall': 'shrine_ruins', 'int.lodge': 'hollow_stair',
};

/** Shop zone id per interior (zone `shop.<id>`), where the room is a shop. */
export const SHOPS: Record<string, string> = {
  'int.pantry': 'pantry', 'int.teahouse': 'teahouse', 'int.smithy': 'forge', 'int.carpenter': 'carpentry',
  'int.inn': 'inn', 'int.apothecary': 'apothecary', 'int.fishmonger': 'fishmonger', 'int.lodge': 'lodge',
};

export const REQUIRED: Record<string, string[]> = {
  'int.apothecary': ['counter', 'counter.front', 'drying.rack', 'mortar.bench', 'shelves', 'sorrel.bed', 'surgery.cot', 'surgery.desk'],
  'int.archive': ['desk', 'desk.front', 'display.hall', 'dorian.cot', 'reading.table', 'reading.table.2', 'shelves.1', 'window'],
  'int.carpenter': ['counter', 'drafting.table', 'lumber.rack', 'workbench'],
  'int.elder_hall': ['chess.seat.1', 'chess.seat.2', 'hall.bench', 'records.shelf', 'records.shelf.2', 'reeve.desk', 'reeve.desk.front'],
  'int.fishmonger': ['counter', 'counter.front', 'guest.seat', 'ice.box', 'kitchen.stove', 'kitchen.table', 'tackle.wall', 'thessaly.bed'],
  'int.inn': ['berto.bed', 'counter', 'dining.table.1', 'dining.table.2', 'dining.table.3', 'dining.table.4', 'kitchen.door',
    'kitchen.prep', 'kitchen.stove', 'stage', 'bath.door'],
  'int.lodge': ['counter', 'garrick.bed', 'hearth.chair', 'hearth.chair.2', 'map.wall', 'table.1', 'table.2'],
  'int.pantry': ['counter', 'counter.front', 'counter.front.2', 'counter.front.3', 'mail.bag', 'post.counter', 'post.counter.2',
    'shelves', 'storeroom', 'storeroom.crates'],
  'int.school': ['blackboard', 'desk.1', 'desk.2', 'stove', 'teacher.desk'],
  'int.shrine_hall': ['altar', 'meditation.mat', 'yew.bed'],
  'int.smithy': ['anvil', 'anvil.2', 'counter', 'counter.front', 'forge.bellows', 'forge.fire', 'hearth.bench.1', 'hearth.bench.2',
    'hearth.bench.3', 'hearth.bench.4', 'quench.trough'],
  'int.teahouse': ['counter', 'counter.2', 'drying.room', 'kettle.hearth', 'kettle.hearth.2', 'table.1', 'table.2', 'table.3',
    'tasting.table', 'tasting.table.head', 'wren.bed', 'ysolde.bed', 'ysolde.study'],
};
