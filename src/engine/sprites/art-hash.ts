/**
 * Content hash of the art sources (pure, Node + browser). The bake tool and the dev runtime hash exactly the same
 * files (see `art-sources.dev.ts`, which owns the glob) with this function, so equal hashes mean "the prebaked atlas
 * was baked from the art that is running now".
 *
 * Two independent 32-bit FNV-1a lanes over `path \0 text \0` of every file in sorted path order; CRLF is normalised
 * to LF so a Windows checkout and a Linux CI checkout hash the same. Bump ATLAS_FORMAT (atlas-format.ts) instead of
 * this function when the binary layout changes - the format number is mixed in.
 */
export function hashArtSources(files: Readonly<Record<string, string>>, salt = ''): string {
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  const feed = (s: string): void => {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c === 13 && s.charCodeAt(i + 1) === 10) continue; // CRLF -> LF
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b ^ c, 0x5bd1e995);
      b ^= b >>> 15;
    }
    a = Math.imul(a ^ 0, 16777619);
    b = Math.imul(b ^ 0x9e37, 0x5bd1e995);
  };
  feed(salt);
  const entries = Object.keys(files).map((p) => [normalisePath(p), p] as const).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
  for (const [norm, p] of entries) {
    feed(norm);
    feed(files[p]);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

/** '/src/art/x.ts', 'src/art/x.ts' and 'C:\\repo\\src\\art\\x.ts' all become '/src/art/x.ts'. */
export function normalisePath(p: string): string {
  const s = p.replace(/\\/g, '/');
  const i = s.lastIndexOf('/src/');
  return i >= 0 ? s.slice(i) : s.startsWith('src/') ? '/' + s : s;
}

/** Files that count as art inputs: everything the input globs return except unit tests. */
export function isArtInput(path: string): boolean {
  return !/\.test\.ts$/.test(path);
}
