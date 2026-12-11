// Private dev server without HMR / file watching (many agents edit the tree; HMR reloads would reset long flows).
//   npx tsx tests/qa/ui/serve.ts 5620
import { createServer } from 'vite';

const port = Number(process.argv[2] ?? 5620);
const s = await createServer({
  logLevel: 'error', clearScreen: false,
  server: { port, strictPort: true, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } },
});
await s.listen();
console.log(`qa-ui: serving on ${port}`);
