/**
 * IDebug: URL params, a command console (`game.debug.run('give tea_leaf 5')`) and channel logging.
 * Channels print only when enabled: URL `log=farming,net` or `log=*`, or setting 'debug.log' (string[]).
 * Every log line is also kept in a ring buffer (`debug.history`) for overlays/tests.
 */
import type { IDebug } from '@/core/services';

export interface DebugCommand { name: string; help: string; fn: (args: string[]) => unknown }

/** Parse a query string ('?a=1&b=x') into a plain record. */
export function parseParams(search: string): Record<string, string> {
  const out: Record<string, string> = {};
  const q = search.replace(/^\?/, '');
  if (!q) return out;
  for (const part of q.split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const k = decodeURIComponent((i < 0 ? part : part.slice(0, i)).replace(/\+/g, ' '));
    const v = i < 0 ? '1' : decodeURIComponent(part.slice(i + 1).replace(/\+/g, ' '));
    if (k) out[k] = v;
  }
  return out;
}

/** Split a command line into words, honouring "double" / 'single' quotes. */
export function splitArgs(line: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

/** Params that make boot skip the title screen (any debug/scenario param). */
export const SESSION_PARAMS = ['map', 'spot', 'tx', 'ty', 'time', 'day', 'season', 'year', 'weather', 'freeze', 'give', 'money', 'flags', 'hud', 'touch', 'seed', 'cmd', 'net', 'room', 'scenario', 'debug'];

export class Debug implements IDebug {
  readonly params: Readonly<Record<string, string>>;
  readonly enabled: boolean;
  readonly history: { channel: string; text: string; t: number }[] = [];
  private readonly commands = new Map<string, DebugCommand>();
  private channels: Set<string>;

  constructor(params: Record<string, string> = {}, opts: { enabled?: boolean; channels?: string[]; print?: (channel: string, args: unknown[]) => void } = {}) {
    this.params = Object.freeze({ ...params });
    this.enabled = opts.enabled ?? true;
    this.channels = new Set([...(opts.channels ?? []), ...(params.log ? params.log.split(',') : [])].map((s) => s.trim()).filter(Boolean));
    if (opts.print) this.print = opts.print;
    this.command('help', 'List commands, or `help <command>`', (a) => {
      if (a[0]) return this.commands.get(a[0])?.help ?? `unknown command "${a[0]}"`;
      return [...this.commands.values()].map((c) => `${c.name} - ${c.help}`).sort().join('\n');
    });
  }

  /**
   * A shared invite link (`?net=join&room=CODE`, maybe `&relay=` / `&name=` / tracking params a chat app appended) with
   * no debug params: the title opens its Join screen with the code filled in instead of boot joining blind and, on a
   * failed join, dropping the player into a throwaway solo farm.
   */
  get isInvite(): boolean {
    return this.params.net === 'join' && !!this.params.room
      && SESSION_PARAMS.every((k) => k === 'net' || k === 'room' || !(k in this.params));
  }

  /** True if any param that starts a throwaway debug session is present (an invite link is not one). */
  get hasSessionParams(): boolean { return !this.isInvite && SESSION_PARAMS.some((k) => k in this.params); }

  command(name: string, help: string, fn: (args: string[]) => unknown): void {
    this.commands.set(name.toLowerCase(), { name: name.toLowerCase(), help, fn });
  }
  list(): DebugCommand[] { return [...this.commands.values()]; }

  /** Run one command line (or several separated by ';'). Returns the (last) result; errors are returned as strings. */
  run(line: string): unknown {
    let result: unknown;
    for (const part of line.split(';')) {
      const words = splitArgs(part.trim());
      if (!words.length) continue;
      const cmd = this.commands.get(words[0].toLowerCase());
      if (!cmd) { result = `unknown command "${words[0]}" (try help)`; this.log('debug', result); continue; }
      try { result = cmd.fn(words.slice(1)); }
      catch (e) { result = `error: ${(e as Error)?.message ?? String(e)}`; }
      this.log('debug', `> ${part.trim()}`, result);
    }
    return result;
  }

  setChannels(channels: string[]): void { this.channels = new Set(channels); }
  channelEnabled(channel: string): boolean { return this.channels.has('*') || this.channels.has(channel); }

  log(channel: string, ...args: unknown[]): void {
    this.history.push({ channel, text: args.map(fmt).join(' '), t: Date.now() });
    if (this.history.length > 300) this.history.splice(0, this.history.length - 300);
    if (this.channelEnabled(channel)) this.print(channel, args);
  }

  private print = (channel: string, args: unknown[]): void => { console.log(`[${channel}]`, ...args); };
}

function fmt(v: unknown): string {
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v); } catch { return String(v); }
}
