/**
 * Quest UI showcase on `dev.quests`. `&view=journal|letter|parcel|board|tracker|fanfare` (default journal).
 *   npm run shot -- --params "scenario=quest-ui&seed=1&view=board" --ready "window.__scenarioDone === true" --out .scratch/quests/board.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'quest-ui',
  description: 'Journal, HUD tracker, letters, parcels, notice board and the completion fanfare on dev.quests.',
  params: { map: 'dev.quests', season: 'spring', day: '6', time: '1000', freeze: '1', weather: 'clear' },
  async run(game, h) {
    if (!game.systems.has('quests')) { h.log('quests system missing'); return; }
    const q = game.systems.get('quests');
    const view = game.debug.params.view ?? 'journal';
    const me = game.player.id;
    const ev = game.events;
    await h.wait(0.3);
    // A believable morning: the letter is read, Posy met, the field half done, a request accepted.
    for (const id of ['grandmother_letter', 'meet_posy']) q.complete(id);
    q.start('first_radishes');
    for (let i = 0; i < 5; i++) ev.emit('node:broken', { player: me, node: 'node.weeds', mapId: 'dev.quests', tx: 4, ty: 11 });
    for (let i = 0; i < 3; i++) ev.emit('crop:planted', { player: me, crop: 'radish', mapId: 'dev.quests', tx: 4 + i, ty: 12 });
    q.start('nessa_shortcut');
    ev.emit('npc:talked', { player: me, npc: 'odessa' });
    const board = (await import('@/systems/quests')).questsRuntime(game);
    const note = board?.board.store.value.notes[0];
    if (note && view !== 'board') await game.net.call('board.accept', { id: note.id }).catch(() => {});
    q.sendMail('posy_welcome', { now: true });
    await h.wait(5); // let toasts and the fanfare of the completed quests pass

    if (view === 'journal') q.openJournal('first_radishes');
    else if (view === 'letter' || view === 'parcel') {
      const rt = board!;
      const inbox = rt.mail.box.local.value.inbox;
      const target = inbox.find((m) => m.id === (view === 'letter' ? 'grandmother_letter' : 'posy_welcome'));
      q.openMail(target?.key);
    } else if (view === 'board') q.openBoard();
    else if (view === 'tracker') {
      await h.wait(0.5);
      ev.emit('crop:planted', { player: me, crop: 'radish', mapId: 'dev.quests', tx: 8, ty: 12 });
      await h.wait(0.25);
    } else if (view === 'fanfare') {
      for (let i = 0; i < 2; i++) ev.emit('crop:planted', { player: me, crop: 'radish', mapId: 'dev.quests', tx: 8, ty: 12 });
      for (let i = 0; i < 3; i++) ev.emit('crop:harvested', { player: me, crop: 'radish', item: 'radish', qty: 1, quality: 0, mapId: 'dev.quests', tx: 8, ty: 12 });
      await h.wait(1.4);
      return;
    }
    await h.wait(0.6);
  },
});
