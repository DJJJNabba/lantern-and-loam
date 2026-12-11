/**
 * Action matrix: EVERY registered net.action, invoked by a GUEST with junk/empty arguments, must either succeed or
 * refuse with a readable ActionError — never crash with a TypeError — and host and guest must agree afterwards.
 * Results: .scratch/qa-coop/matrix.json (+ printed table with QA_VERBOSE=1).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { ActionError } from '@/core/net';
import { createCoop, type Coop } from './_coop';

const ARGS: [string, unknown][] = [
  ['empty', {}],
  ['null', null],
  ['junk', { slot: 9999, tx: 'x', ty: -5, uid: -1, qty: -3, id: 42, npc: {}, rite: 7, shop: null, item: ['?'], from: 'nope', to: 1e9, index: NaN }],
];

export interface MatrixRow { action: string; variant: string; outcome: 'ok' | 'refused' | 'crash' | 'timeout'; code?: string; msg?: string; diff: number }

const rows: MatrixRow[] = [];
let c: Coop;

afterAll(() => {
  c?.close();
  mkdirSync('.scratch/qa-coop', { recursive: true });
  writeFileSync('.scratch/qa-coop/matrix.json', JSON.stringify(rows, null, 1));
});

describe('qa-coop action matrix (guest, junk args)', () => {
  it('every action refuses junk cleanly and leaves host + guest identical', async () => {
    c = await createCoop({ guests: 1 });
    const ids = c.host.t.kernel.net.actionIds().sort();
    expect(ids.length).toBeGreaterThan(40);
    // stand somewhere ordinary: the farm start
    for (const id of ids) {
      for (const [variant, args] of ARGS) {
        const r = await c.act(c.guest, id, args);
        let outcome: MatrixRow['outcome'] = 'ok';
        let code: string | undefined, msg: string | undefined;
        if (!r.ok) {
          msg = r.err.message;
          code = (r.err as { code?: string }).code;
          outcome = r.err instanceof ActionError ? 'refused' : msg === 'pending' ? 'timeout' : 'crash';
        }
        await c.pump(2);
        const d = await c.check();
        rows.push({ action: id, variant, outcome, code, msg: msg?.slice(0, 160), diff: d.length });
        if (d.length && process.env.QA_VERBOSE) console.log(id, variant, d.slice(0, 5));
      }
    }
    const crashes = rows.filter((r) => r.outcome === 'crash' || r.outcome === 'timeout');
    const desync = rows.filter((r) => r.diff > 0);
    if (process.env.QA_VERBOSE) {
      for (const r of rows) console.log(`${r.action.padEnd(24)} ${r.variant.padEnd(6)} ${r.outcome.padEnd(8)} ${String(r.code ?? '').padEnd(12)} ${r.diff} ${r.msg ?? ''}`);
    }
    console.log(`actions ${ids.length}, calls ${rows.length}, crash ${crashes.length} (${[...new Set(crashes.map((r) => r.action))].join(', ')}), desync ${desync.length}`);
    expect(desync.map((r) => `${r.action}/${r.variant}`)).toEqual([]);
    expect(crashes.map((r) => `${r.action}/${r.variant}: ${r.msg}`)).toEqual([]);
  }, 600000);
});
