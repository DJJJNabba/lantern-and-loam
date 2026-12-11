/**
 * Co-op provider (order 95, after players): installs the relay-backed transport into the kernel and drives it
 * every frame (batched sends, motion streams, pings). Boot handles `net=host` / `net=join&room=` by calling
 * game.net.host()/join(); `relay=ws://...` overrides the relay URL, `pid=` the guest's player id, `direct=0` keeps
 * every link on the relay.
 */
import { defineProvider } from '@/core/game';
import { coopOf, installCoop } from './transport';
import { kernelOf } from '@/kernel';
import { directConnector, webrtcFactory } from './direct';
import { wsConnector, defaultConnector } from './ws-connector';

export default defineProvider({
  id: 'net',
  order: 95,
  create(game) {
    // Direct connections (direct.ts) unless the player switched them off: Settings, or `direct=0` in the address.
    const direct = (): boolean => game.debug?.params?.direct !== '0' && kernelOf(game)?.settings.get<boolean>('net.direct', true) !== false;
    installCoop(game, {
      connect: (url) => {
        const relay = url ? wsConnector(url) : defaultConnector();
        return direct() ? directConnector(relay, webrtcFactory(), { log: (m) => game.debug?.log('net', m) }) : relay;
      },
    });
  },
  update(dt, game) {
    coopOf(game)?.update(dt);
  },
});
