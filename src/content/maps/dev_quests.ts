/**
 * `dev.quests` - quest/mail/board test yard (owner: quests agent): a mailbox, the village notice board, a shipping
 * crate, the Lantern of Loam (spot `lantern_loam`), a weedy patch of soil and two villager stand-ins (spawned by the
 * quests system at spots `standin.posy` / `standin.odessa`).   ?map=dev.quests
 */
import type { MapDef } from '@/core/schema/world';

export default {
  id: 'dev.quests',
  name: 'Quest Yard',
  kind: 'outdoor',
  region: 'farm',
  width: 30,
  height: 18,
  build(m) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 30, h: 18 }, { scale: 5, threshold: 0.6, on: ['grass'] });
    m.rect('hedge', 0, 0, 30, 1);
    // path from the mailbox to the board
    m.path('path_stone', [[4, 7], [14, 7], [14, 12], [24, 12]], 2, 0.4);
    m.rect('dirt', 4, 11, 7, 4);
    m.object('furn.mailbox', 5, 5);
    m.object('yard.shipping_crate', 8, 5);
    m.object('struct.notice_board', 14, 4);
    m.object('struct.lantern_loam', 22, 4);
    m.object('struct.offering_stone', 22, 6);
    m.object('lantern.post', 12, 9);
    m.light(12, 9, { radius: 56, color: [1, 0.78, 0.45], flicker: 0.3, dy: -18 });
    m.scatter([['node.weeds', 4], 'node.rock_small'], { x: 4, y: 11, w: 7, h: 4 }, { density: 0.35, spacing: 0 });
    m.scatterDecor(['decor.flower_white', 'decor.flower_yellow', 'decor.tuft'], { x: 0, y: 1, w: 30, h: 17 }, { density: 0.04, on: ['grass', 'grass_lush'], sway: 1 });
    m.spot('default', 9, 8, 'down');
    m.spot('start', 9, 8, 'down');
    m.spot('mailbox', 5, 7, 'up');
    m.spot('board', 14, 6, 'up');
    m.spot('lantern_loam', 22, 4);
    m.spot('standin.posy', 18, 9, 'down');
    m.spot('standin.odessa', 20, 9, 'down');
    m.zone('field_lower', { x: 4, y: 11, w: 7, h: 4 }, { tillable: true });
  },
} satisfies MapDef;
