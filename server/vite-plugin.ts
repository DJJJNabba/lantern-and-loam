/**
 * Vite plugin: mounts the co-op relay on the dev server (and `vite preview`) at /relay, so `npm run dev`
 * supports co-op on the LAN out of the box.
 *
 *   // vite.config.ts
 *   import { relayPlugin } from './server/vite-plugin';
 *   export default defineConfig({ plugins: [relayPlugin()], ... });
 */
import type { Server } from 'node:http';
import type { Plugin } from 'vite';
import { attachRelay, type Relay, type RelayOptions } from './relay.ts';

export function relayPlugin(opts: RelayOptions & { path?: string } = {}): Plugin {
  let relay: Relay | null = null;
  const mount = (httpServer: unknown, label: string): void => {
    if (!httpServer || relay) return;
    relay = attachRelay(httpServer as Server, opts.path, { log: (m) => console.log(`[relay] ${m}`), ...opts });
    console.log(`[relay] co-op relay mounted at ${opts.path ?? '/relay'} (${label})`);
  };
  return {
    name: 'lantern-loam-relay',
    configureServer(server) {
      mount(server.httpServer, 'dev');
      server.httpServer?.once('close', () => { void relay?.close(); relay = null; });
    },
    configurePreviewServer(server) {
      mount(server.httpServer, 'preview');
    },
  };
}

export default relayPlugin;
