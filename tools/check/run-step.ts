/**
 * Child-process runner for tools/check.ts (owner: release): runs a shell command with a HARD timeout (kills the whole
 * process tree, also on Windows), captures stdout+stderr, never throws.
 */
import { spawn, spawnSync } from 'node:child_process';

export interface StepRun { code: number | null; out: string; ms: number; timedOut: boolean }

export function runCommand(cmd: string, opts: { timeoutMs: number; cwd: string; env?: Record<string, string>; echo?: boolean }): Promise<StepRun> {
  const t0 = Date.now();
  return new Promise((done) => {
    let out = '';
    let timedOut = false;
    // vite-node (which runs tools/check.ts) sets NODE_ENV=development; a child `vite build` would inherit it and
    // produce a DEV bundle (import.meta.env.DEV true). Children get a clean NODE_ENV.
    const env: Record<string, string | undefined> = { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...opts.env };
    if (!opts.env?.NODE_ENV) delete env.NODE_ENV;
    const child = spawn(cmd, { cwd: opts.cwd, shell: true, env, windowsHide: true });
    const take = (b: Buffer) => { const s = b.toString(); out += s; if (opts.echo) process.stdout.write(s); if (out.length > 4_000_000) out = out.slice(-2_000_000); };
    child.stdout?.on('data', take);
    child.stderr?.on('data', take);
    const timer = setTimeout(() => { timedOut = true; killTree(child.pid); }, opts.timeoutMs);
    child.on('error', (e) => { out += `\n[spawn error] ${e.message}`; });
    child.on('close', (code) => { clearTimeout(timer); done({ code: timedOut ? null : code, out: stripAnsi(out), ms: Date.now() - t0, timedOut }); });
  });
}

export function killTree(pid: number | undefined): void {
  if (!pid) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    else process.kill(-pid, 'SIGKILL');
  } catch { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } }
}

// eslint-disable-next-line no-control-regex
export const stripAnsi = (s: string): string => s.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
