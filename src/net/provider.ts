/**
 * Co-op provider (order 95, after players): installs the relay-backed transport into the kernel and drives it
 * every frame (batched sends, motion streams, pings). Boot handles `net=host` / `net=join&room=` by calling
 * game.net.host()/join(); `relay=ws://...` overrides the relay URL, `pid=` the guest's player id.
 */
import { defineProvider } from '@/core/game';
import { coopOf, installCoop } from './transport';
import { wsConnector, defaultRelayUrl } from './ws-connector';

export default defineProvider({
  id: 'net',
  order: 95,
  create(game) {
    installCoop(game, { connect: (url) => wsConnector(url ?? defaultRelayUrl()) });
  },
  update(dt, game) {
    coopOf(game)?.update(dt);
  },
});
