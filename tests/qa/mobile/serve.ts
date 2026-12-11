// Private dev server without HMR / file watching (20 agents edit the tree; HMR reloads would reset long flows).
//   npx tsx tests/qa/mobile/serve.ts 5420
import { createServer } from 'vite';

const port = Number(process.argv[2] ?? 5420);
const s = await createServer({
  logLevel: 'error', clearScreen: false,
  server: { port, strictPort: true, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } },
});
await s.listen();
console.log(`qa-mobile: serving on ${port}`);
