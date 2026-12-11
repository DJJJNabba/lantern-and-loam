/** Shared types for the validator (tools/validate.ts). Owner: devtools. */
import type { Loaded } from './load';

/**
 * error   = broken now (dangling id into a populated registry, duplicate id, load failure, impossible data).
 * warning = probably wrong (suspicious numbers, unreachable spot, value-losing process).
 * gap     = not authored yet (missing map / shop / recipe / sprite / sfx). Expected while the project grows.
 * info    = smells and hints (orphan sprites, rare tags, unused items).
 */
export type Severity = 'error' | 'warning' | 'gap' | 'info';
export const SEVERITIES: readonly Severity[] = ['error', 'warning', 'gap', 'info'];

export type Domain = 'load' | 'refs' | 'world' | 'schema' | 'art' | 'audio' | 'economy';
export const DOMAINS: readonly Domain[] = ['load', 'refs', 'world', 'schema', 'art', 'audio', 'economy'];

export interface Finding {
  sev: Severity;
  domain: Domain;
  /** Short kebab-case check id, e.g. 'item-ref', 'dup-id', 'sprite-missing'. */
  check: string;
  /** Owning file (repo-relative, e.g. 'src/content/crops/annual.ts'), or '' when not attributable. */
  file: string;
  /** Registry:id the finding is about, if any. */
  subject?: string;
  msg: string;
}

/** Collector handed to every check. `where` = `registry:id` (file is looked up) or a path starting with 'src/'/'docs/'. */
export class Collector {
  readonly findings: Finding[] = [];
  constructor(readonly data: Loaded, private readonly domain: Domain = 'load') {}

  in(domain: Domain): Collector {
    const c = new Collector(this.data, domain);
    (c as { findings: Finding[] }).findings = this.findings;
    return c;
  }

  add(sev: Severity, check: string, where: string, msg: string): void {
    let file = '';
    let subject: string | undefined;
    if (/^(src|docs|tools|dev|tests)\//.test(where)) file = where;
    else if (where) { subject = where; file = this.data.fileOf(where) ?? ''; }
    this.findings.push({ sev, domain: this.domain, check, file, subject, msg });
  }
  error(check: string, where: string, msg: string): void { this.add('error', check, where, msg); }
  warn(check: string, where: string, msg: string): void { this.add('warning', check, where, msg); }
  gap(check: string, where: string, msg: string): void { this.add('gap', check, where, msg); }
  info(check: string, where: string, msg: string): void { this.add('info', check, where, msg); }
}
