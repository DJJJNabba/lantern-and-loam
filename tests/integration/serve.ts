/**
 * Private dev server without HMR / file watching, so other agents' edits never reload a page mid-script.
 *   npx tsx tests/integration/serve.ts 5391 &      then  npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script ...
 * Restart it to pick up source changes.
 */
import { createServer } from 'vite';

const port = Number(process.argv[2] ?? 5391);
const s = await createServer({ logLevel: 'error', clearScreen: false, server: { port, strictPort: true, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } } });
await s.listen();
console.log(`serving on ${port}`);
