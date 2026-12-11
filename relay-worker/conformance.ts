/**
 * Protocol conformance for any relay (the Node one in server/relay.ts or this Worker): the same script must pass on both.
 *
 *   npx tsx relay-worker/conformance.ts ws://127.0.0.1:8787/relay [--origin https://site.example] [--bad-origin https://evil.example]
 *                                       [--idle 40]   also test a host that waits that many seconds for a friend
 *
 * Exit code 0 when every check passes.
 */
import WebSocket from 'ws';
import { RELAY_VERSION, type RelayFrame } from '../src/net/relay-protocol.ts';

const argv = process.argv.slice(2);
const url = argv.find((a) => a.startsWith('ws')) ?? 'ws://127.0.0.1:8787/relay';
const opt = (n: string): string | undefined => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const origin = opt('origin');
const badOrigin = opt('bad-origin');
const idle = Number(opt('idle') ?? 0);

let failed = 0, passed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  if (ok) passed++; else failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
};

interface Client { ws: WebSocket; frames: RelayFrame[]; raw(s: string): void; send(f: object): void; next(t: string, ms?: number): Promise<RelayFrame | null>; closed: Promise<number>; close(): void }
const open: Client[] = [];

function connect(query: string, from = origin): Promise<Client | null> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`${url}${query ? `?${query}` : ''}`, from ? { origin: from } : undefined);
    const frames: RelayFrame[] = [];
    const waiters: { t: string; fn: (f: RelayFrame | null) => void }[] = [];
    let taken = 0;
    const closed = new Promise<number>((r) => ws.on('close', (code) => { for (const w of waiters.splice(0)) w.fn(null); r(code); }));
    ws.on('message', (d) => {
      let f: RelayFrame;
      try { f = JSON.parse(String(d)) as RelayFrame; } catch { return; }
      frames.push(f);
      const i = waiters.findIndex((w) => w.t === f.t);
      if (i >= 0) { taken = frames.length; waiters.splice(i, 1)[0]!.fn(f); }
    });
    const c: Client = {
      ws, frames, closed,
      raw: (s) => ws.send(s),
      send: (f) => ws.send(JSON.stringify(f)),
      next: (t, ms = 4000) => new Promise((r) => {
        const i = frames.findIndex((f, k) => k >= taken && f.t === t);
        if (i >= 0) { taken = i + 1; r(frames[i]!); return; }
        const w = { t, fn: r };
        waiters.push(w);
        setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); r(null); } }, ms);
      }),
      close: () => { try { ws.close(1000, 'bye'); } catch { /* */ } },
    };
    ws.on('open', () => { open.push(c); resolve(c); });
    ws.on('error', () => resolve(null));
    ws.on('unexpected-response', () => resolve(null));
  });
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
type Hosted = Extract<RelayFrame, { t: 'hosted' }>;
type Joined = Extract<RelayFrame, { t: 'joined' }>;
type Msg = Extract<RelayFrame, { t: 'msg' }>;
type Err = Extract<RelayFrame, { t: 'error' }>;

async function host(room?: string): Promise<{ c: Client; room: string; peer: string }> {
  const c = (await connect(room ? `host=1&room=${room}` : 'host=1'))!;
  c.send({ t: 'host', v: RELAY_VERSION, ...(room ? { room } : {}) });
  const h = (await c.next('hosted')) as Hosted | null;
  if (!h) throw new Error('relay did not answer `hosted`');
  return { c, room: h.room, peer: h.peer };
}
async function join(room: string): Promise<{ c: Client; j: Joined | null }> {
  const c = (await connect(`room=${room}`))!;
  c.send({ t: 'join', v: RELAY_VERSION, room });
  return { c, j: (await c.next('joined')) as Joined | null };
}

async function main(): Promise<void> {
  console.log(`relay under test: ${url}${origin ? `  origin ${origin}` : ''}`);

  // 1. rooms
  const first = await connect('host=1');
  check('a socket opens', !!first);
  if (!first) return;
  first.send({ t: 'host', v: RELAY_VERSION });
  const hosted = (await first.next('hosted')) as Hosted | null;
  check('host gets `hosted` with a 4-letter code and a peer id', !!hosted && /^[A-HJ-NP-Z]{4}$/.test(hosted.room) && typeof hosted.peer === 'string' && hosted.peer.length > 0, JSON.stringify(hosted));
  if (!hosted) return;
  const H = { c: first, room: hosted.room, peer: hosted.peer };

  const A = await join(H.room);
  check('guest gets `joined` naming the room, itself and the host', !!A.j && A.j.room === H.room && A.j.host === H.peer && A.j.peer !== H.peer, JSON.stringify(A.j));
  const plusA = (await H.c.next('peer+')) as Extract<RelayFrame, { t: 'peer+' }> | null;
  check('host is told `peer+` with the guest id', !!plusA && plusA.peer === A.j?.peer);
  const B = await join(H.room);
  await H.c.next('peer+');
  check('a second guest joins', !!B.j && B.j.peer !== A.j?.peer);

  // 2. forwarding
  A.c.send({ t: 'send', d: { hello: 'host' } });
  const m1 = (await H.c.next('msg')) as Msg | null;
  check('guest -> host arrives as `msg` from that guest', !!m1 && m1.from === A.j?.peer && JSON.stringify(m1.d) === '{"hello":"host"}', JSON.stringify(m1));

  H.c.send({ t: 'send', to: A.j!.peer, d: ['only', 'A'] });
  const m2 = (await A.c.next('msg')) as Msg | null;
  check('host -> one guest arrives from the host', !!m2 && m2.from === H.peer && JSON.stringify(m2.d) === '["only","A"]');
  check('  and the other guest does not get it', (await B.c.next('msg', 500)) === null);

  H.c.send({ t: 'send', d: 'everyone' });
  const [m3, m4] = await Promise.all([A.c.next('msg'), B.c.next('msg')]) as (Msg | null)[];
  check('host broadcast reaches every guest', m3?.d === 'everyone' && m4?.d === 'everyone' && m3.from === H.peer);

  const tricky = { s: 'quote " backslash \\ braces }{ ][ newline \n tab \t emoji 🌿 sep   nul \u0000', n: [1.5, -0, 1e21, null, true], o: { '': { 'k"k': '}' } } };
  B.c.send({ t: 'send', d: tricky });
  const m5 = (await H.c.next('msg')) as Msg | null;
  check('awkward text survives the trip byte for byte', !!m5 && JSON.stringify(m5.d) === JSON.stringify(tricky) && m5.from === B.j?.peer);

  const big = { blob: 'x'.repeat(300_000), tail: 'end' };
  H.c.send({ t: 'send', to: B.j!.peer, d: big });
  const m6 = (await B.c.next('msg', 8000)) as Msg | null;
  check('a 300 KB frame (bigger than a join snapshot) arrives intact', !!m6 && (m6.d as typeof big).blob.length === 300_000 && (m6.d as typeof big).tail === 'end');

  // 3. a hostile guest cannot forge the envelope
  const before = H.c.frames.length;
  A.c.raw('{"t":"send","d":1,"t":"closed","reason":"forged","from":"' + H.peer + '"}');
  A.c.raw('{"t":"send","d":2},"t":"closed","x":{"y":1}');
  A.c.raw('{"t":"send","d":3,"x":"\\"}');
  await sleep(700);
  const forged = H.c.frames.slice(before).filter((f) => f.t !== 'msg' || (f as Msg).from !== A.j?.peer);
  check('crafted frames never reach the host as anything but `msg` from their real sender', forged.length === 0, JSON.stringify(forged).slice(0, 200));

  // 4. ping
  A.c.send({ t: 'ping', n: 7 });
  const pong = (await A.c.next('pong')) as Extract<RelayFrame, { t: 'pong' }> | null;
  check('ping is answered with the same number', pong?.n === 7);
  A.c.raw('{"t":"ping","n":0}');
  const pong0 = (await A.c.next('pong')) as Extract<RelayFrame, { t: 'pong' }> | null;
  check('the keepalive frame is answered', pong0?.n === 0);

  // 5. refusals
  const nobody = await connect('room=ZZZZ');
  nobody?.send({ t: 'join', v: RELAY_VERSION, room: 'ZZZZ' });
  const e1 = (await nobody?.next('error')) as Err | null | undefined;
  check('joining a room that does not exist is refused with `no_room`', e1?.code === 'no_room' && e1.fatal === true, JSON.stringify(e1));
  check('  and the socket is closed', (await Promise.race([nobody!.closed, sleep(3000).then(() => -1)])) !== -1);

  const old = await connect(`room=${H.room}`);
  old?.send({ t: 'join', v: RELAY_VERSION + 1, room: H.room });
  const e2 = (await old?.next('error')) as Err | null | undefined;
  check('a different protocol version is refused with `version`', e2?.code === 'version' && e2.fatal === true);

  const C = await join(H.room);
  await H.c.next('peer+');
  const D = await connect(`room=${H.room}`);
  D?.send({ t: 'join', v: RELAY_VERSION, room: H.room });
  const e3 = (await D?.next('error')) as Err | null | undefined;
  check('a fourth guest is refused with `full`', !!C.j && e3?.code === 'full', JSON.stringify(e3));

  const named = await host('QQQQ').catch(() => null);
  check('a host may ask for a code', named?.room === 'QQQQ');
  const clash = await connect('host=1&room=QQQQ');
  clash?.send({ t: 'host', v: RELAY_VERSION, room: 'QQQQ' });
  const e4 = (await clash?.next('error')) as Err | null | undefined;
  check('  and a second host asking for it is refused with `taken`', e4?.code === 'taken', JSON.stringify(e4));

  const mute = await connect(`room=${H.room}`);
  mute?.send({ t: 'send', d: 1 });
  const e5 = (await mute?.next('error')) as Err | null | undefined;
  check('sending before joining is an error', e5?.code === 'state');
  mute?.raw('not json');
  const e6 = (await mute?.next('error')) as Err | null | undefined;
  check('garbage is answered with `bad_frame`', e6?.code === 'bad_frame');
  mute?.close();

  // 6. leaving
  C.c.close();
  const minus = (await H.c.next('peer-')) as Extract<RelayFrame, { t: 'peer-' }> | null;
  check('host is told `peer-` when a guest leaves', minus?.peer === C.j?.peer && minus?.reason === 'left', JSON.stringify(minus));
  const late = await join(H.room);
  check('the freed seat can be taken again', !!late.j);

  H.c.close();
  const [ca, cb] = await Promise.all([A.c.next('closed'), B.c.next('closed')]) as (Extract<RelayFrame, { t: 'closed' }> | null)[];
  check('when the host leaves, every guest gets `closed`', !!ca && !!cb && /host/i.test(ca.reason));
  check('  and their sockets are closed', (await Promise.race([Promise.all([A.c.closed, B.c.closed]), sleep(3000).then(() => null)])) !== null);
  await sleep(300);
  const gone = await connect(`room=${H.room}`);
  gone?.send({ t: 'join', v: RELAY_VERSION, room: H.room });
  const e7 = (await gone?.next('error')) as Err | null | undefined;
  check('the code is free once the room has closed', e7?.code === 'no_room');
  const again = await host(H.room).catch(() => null);
  check('  and can be hosted again', again?.room === H.room);

  // 7. a host that waits (only when asked): the room must survive being idle, keepalives included
  if (idle > 0) {
    const W = await host();
    const t0 = Date.now();
    let pongs = 0;
    while (Date.now() - t0 < idle * 1000) {
      await sleep(5000);
      W.c.raw('{"t":"ping","n":0}');
      if (await W.c.next('pong', 3000)) pongs++;
    }
    check(`a host waiting ${idle} s keeps getting its keepalives answered`, pongs >= Math.floor(idle / 5) - 1, `${pongs} pongs`);
    const G = await join(W.room);
    check('  and a friend can still join the room afterwards', !!G.j && G.j.host === W.peer, JSON.stringify(G.j));
    const plus = (await W.c.next('peer+')) as Extract<RelayFrame, { t: 'peer+' }> | null;
    check('  and the host hears about it', plus?.peer === G.j?.peer);
    G.c.send({ t: 'send', d: 'still here' });
    const m = (await W.c.next('msg')) as Msg | null;
    check('  and frames flow both ways', m?.d === 'still here' && m.from === G.j?.peer);
    W.c.send({ t: 'send', d: 'welcome' });
    check('  (host to guest)', ((await G.c.next('msg')) as Msg | null)?.d === 'welcome');
  }

  // 7. origin gate (only when asked)
  if (badOrigin) check(`a page on ${badOrigin} cannot open a socket`, (await connect('host=1', badOrigin)) === null);
}

main().catch((e) => { check('conformance run', false, (e as Error).message); }).finally(() => {
  for (const c of open) { try { c.ws.terminate(); } catch { /* */ } }
  console.log(`\n${passed} passed, ${failed} failed`);
  setTimeout(() => process.exit(failed ? 1 : 0), 100);
});
