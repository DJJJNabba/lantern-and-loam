/** Backtick console: runs `game.debug` commands, with history (↑/↓, persisted) and Tab autocomplete. */
import type { Game } from '@/core/game';
import { MONO, el, isolate, short } from './dom';

const HISTORY_KEY = 'devtools.history';

export type Completer = (word: string, argIndex: number, words: string[]) => string[];

export class DevConsole {
  readonly box: HTMLDivElement;
  private readonly out: HTMLDivElement;
  private readonly input: HTMLInputElement;
  private readonly hint: HTMLDivElement;
  private history: string[] = [];
  private hpos = -1;
  private visible = false;

  constructor(private readonly game: Game, private readonly argCompleters: Record<string, Completer>) {
    this.box = el('div', {
      position: 'fixed', left: '0', right: '0', bottom: '0', maxHeight: '45vh', display: 'none', flexDirection: 'column',
      background: 'rgba(16, 12, 24, 0.94)', borderTop: '1px solid #6a5a90', font: MONO, color: '#f3ead2', zIndex: '9995',
    });
    this.box.setAttribute('data-devtools', 'console');
    this.out = el('div', { overflowY: 'auto', padding: '6px 10px', whiteSpace: 'pre-wrap', flex: '1 1 auto', minHeight: '60px' });
    this.hint = el('div', { padding: '0 10px', color: '#9d8fc0', minHeight: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });
    this.input = el('input', {
      font: MONO, fontSize: '14px', color: '#fff6dc', background: '#241c36', border: 'none', borderTop: '1px solid #3a2f55',
      padding: '6px 10px', outline: 'none', width: '100%', boxSizing: 'border-box',
    });
    this.input.placeholder = 'command — Tab completes, ↑/↓ history, Esc closes, "help" lists commands';
    this.input.autocapitalize = 'off'; this.input.spellcheck = false; this.input.autocomplete = 'off';
    this.box.append(this.out, this.hint, this.input);
    isolate(this.box);
    document.body.appendChild(this.box);
    try { this.history = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as string[]; } catch { this.history = []; }

    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { this.submit(this.input.value); e.preventDefault(); }
      else if (e.key === 'Escape' || (e.code === 'Backquote' && !this.input.value)) { this.toggle(false); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { this.recall(1); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { this.recall(-1); e.preventDefault(); }
      else if (e.key === 'Tab') { this.complete(); e.preventDefault(); }
    });
    this.input.addEventListener('keyup', (e) => e.stopPropagation());
    this.input.addEventListener('input', () => this.showHint());
  }

  get shown(): boolean { return this.visible; }

  toggle(on = !this.visible): void {
    this.visible = on;
    this.box.style.display = on ? 'flex' : 'none';
    if (on) { setTimeout(() => this.input.focus(), 0); this.showHint(); } else this.input.blur();
  }

  print(text: string, color = '#f3ead2'): void {
    const line = el('div', { color }, text);
    this.out.appendChild(line);
    while (this.out.childElementCount > 400) this.out.firstElementChild?.remove();
    this.out.scrollTop = this.out.scrollHeight;
  }

  submit(line: string): void {
    const cmd = line.trim();
    this.input.value = ''; this.hpos = -1; this.showHint();
    if (!cmd) return;
    if (this.history[0] !== cmd) this.history.unshift(cmd);
    this.history = this.history.slice(0, 100);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history)); } catch { /* private mode */ }
    if (cmd === 'clear') { this.out.textContent = ''; return; }
    this.print(`> ${cmd}`, '#c8b8ff');
    let r: unknown;
    try { r = this.game.debug.run(cmd); } catch (e) { r = `error: ${(e as Error).message}`; }
    const show = (v: unknown) => {
      if (v === undefined) return;
      const text = typeof v === 'string' ? v : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join('\n') : short(v, 4000);
      this.print(text, /^(error|unknown)/.test(text) ? '#ff9a8a' : '#f3ead2');
    };
    if (r instanceof Promise) r.then(show, (e) => show(`error: ${(e as Error).message}`)); else show(r);
  }

  private recall(dir: number): void {
    if (!this.history.length) return;
    this.hpos = Math.max(-1, Math.min(this.history.length - 1, this.hpos + dir));
    this.input.value = this.hpos < 0 ? '' : this.history[this.hpos];
    this.showHint();
  }

  private commandNames(): string[] {
    const d = this.game.debug as unknown as { list?(): { name: string }[] };
    if (d.list) return d.list().map((c) => c.name).sort();
    const help = String(this.game.debug.run('help') ?? '');
    return help.split('\n').map((l) => l.split(' ')[0]).filter(Boolean).sort();
  }

  private candidates(): { word: string; list: string[] } {
    const v = this.input.value;
    const words = v.split(/\s+/);
    const word = words[words.length - 1] ?? '';
    if (words.length <= 1) return { word, list: this.commandNames().filter((n) => n.startsWith(word.toLowerCase())) };
    const comp = this.argCompleters[words[0].toLowerCase()];
    const list = comp ? comp(word, words.length - 2, words) : [];
    return { word, list: list.filter((x) => x.startsWith(word)).slice(0, 400) };
  }

  private showHint(): void {
    const { list } = this.candidates();
    const v = this.input.value.trim().split(/\s+/)[0];
    const d = this.game.debug as unknown as { list?(): { name: string; help: string }[] };
    const help = d.list?.().find((c) => c.name === v)?.help;
    this.hint.textContent = help && this.input.value.includes(' ') ? help : list.slice(0, 30).join('  ');
  }

  private complete(): void {
    const { word, list } = this.candidates();
    if (!list.length) return;
    let pre = list[0];
    for (const s of list) while (!s.startsWith(pre)) pre = pre.slice(0, -1);
    const base = this.input.value.slice(0, this.input.value.length - word.length);
    this.input.value = base + (list.length === 1 ? `${list[0]} ` : pre.length > word.length ? pre : word);
    if (list.length > 1) this.print(list.slice(0, 60).join('  ') + (list.length > 60 ? ` … (+${list.length - 60})` : ''), '#9d8fc0');
    this.showHint();
  }

  destroy(): void { this.box.remove(); }
}
