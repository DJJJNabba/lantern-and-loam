/**
 * Flag ledger (owner: fix-story): no content may wait on a flag that nothing sets. Reads = every Condition `flag` /
 * `notFlag`, `flag` objectives and scene `branch` flags in every content registry; sets = content outcomes plus the
 * system-set patterns in ./flag-ledger.ts. Audit print: npx vite-node .scratch/fix-story/ledger.ts
 * Run: npx vitest run tests/content/flags.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentDefs } from '../../tools/validate/load';
import { buildLedger, readNeverSet, type Ledger } from './flag-ledger';

/** Flags that may be read although no content or system sets them yet (each with the reason). Keep it empty. */
const ALLOW: Record<string, string> = {};

/** Dialogue choice flags must be read somewhere (a follow-up line), or they are dead ends. */
const CHOICE_FLAG = /^(bram|hollis|pim)\./;

let ledger: Ledger;
beforeAll(async () => {
  const warn = console.warn; console.warn = () => {};
  try { ledger = buildLedger((await loadContentDefs()).defs); } finally { console.warn = warn; }
}, 120_000);

describe('flag ledger', () => {
  it('finds the reads and sets', () => {
    expect(ledger.reads.size).toBeGreaterThan(50);
    expect(ledger.sets.size).toBeGreaterThan(50);
  });
  it('every flag read by content is set by content or a system', () => {
    const missing = readNeverSet(ledger).filter((f) => !(f in ALLOW)).map((f) => `${f} (read by ${ledger.reads.get(f)!.slice(0, 3).join(', ')})`);
    expect(missing).toEqual([]);
  });
  it('every ad-hoc dialogue choice flag is read by a follow-up', () => {
    const dead = [...ledger.sets.keys()].filter((f) => CHOICE_FLAG.test(f) && !ledger.reads.has(f));
    expect(dead).toEqual([]);
  });
});
