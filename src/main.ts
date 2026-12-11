// Entry point: boot the kernel (see src/kernel/README.md and docs/ARCHITECTURE.md §2).
import './engine/boot-screen';
import { boot } from './kernel/boot';

boot().catch((e) => {
  console.error('[boot] fatal', e);
  const w = window as unknown as { __errors?: { path: string; message: string; count: number; kind: string }[] };
  (w.__errors ??= []).push({ path: 'boot', message: e instanceof Error ? e.message : String(e), count: 1, kind: 'load' });
});
