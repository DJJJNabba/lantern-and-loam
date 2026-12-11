/**
 * Trailer assembly and quality control.
 *
 *   npx tsx tools/trailer/assemble.ts check     verify every lossless cut (exists, 1920x1080, exact frame count)
 *   npx tsx tools/trailer/assemble.ts encode    cuts + audio/trailer.wav -> lantern-and-loam-trailer.mp4 (+ -web.mp4)
 *   npx tsx tools/trailer/assemble.ts qc        probe the result, black/silence scan, fidelity (SSIM), loudness, stills, sheets
 *   npx tsx tools/trailer/assemble.ts all       the three in order (stops at the first failure)
 *
 * Options: --work <dir> (default: $TRAILER_DIR, else .trailer/ in the repo)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BAR, CUTS, FPS, SECTIONS, TITLES, TOTAL_FRAMES } from './timeline.ts';

const argv = process.argv.slice(2);
const mode = argv.find((a) => !a.startsWith('--')) ?? 'all';
const wi = argv.indexOf('--work');
const WORK = resolve(wi >= 0 ? argv[wi + 1] : process.env.TRAILER_DIR ?? '.trailer').replace(/\\/g, '/');
const CUTS_DIR = `${WORK}/cuts`;
const AUDIO = `${WORK}/audio/trailer.wav`;
const OUT = `${WORK}/lantern-and-loam-trailer.mp4`;
const OUT_WEB = `${WORK}/lantern-and-loam-trailer-web.mp4`;
const QC = `${WORK}/qc`;
const LIST = `${WORK}/cuts/concat.txt`;
const W = 1920, H = 1080;

const cutFile = (n: number): string => `${CUTS_DIR}/${String(n).padStart(2, '0')}_${CUTS[n].shot}.mkv`;
let problems = 0;
const bad = (m: string): void => { problems++; console.error(`  ✗ ${m}`); };
const ok = (m: string): void => console.log(`  ✓ ${m}`);

function run(cmd: string, args: string[], quiet = false): { code: number; out: string; err: string } {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  if (!quiet && r.status !== 0) console.error(r.stderr?.slice(-2000));
  return { code: r.status ?? 1, out: r.stdout ?? '', err: r.stderr ?? '' };
}
const tc = (f: number): string => { const s = f / FPS; return `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`; };

// ------------------------------------------------------------------------------------------------ check
function check(): void {
  console.log(`\n== check: ${CUTS.length} cuts in ${CUTS_DIR}`);
  let at = 0;
  CUTS.forEach((c, n) => {
    if (c.at !== at) bad(`${c.shot}: starts at ${c.at}, expected ${at}`);
    at += c.frames;
    const f = cutFile(n);
    if (!existsSync(f)) { bad(`missing ${f}`); return; }
    const p = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets,width,height,r_frame_rate,pix_fmt', '-of', 'json', f]);
    try {
      const s = JSON.parse(p.out).streams[0] as { nb_read_packets: string; width: number; height: number; r_frame_rate: string; pix_fmt: string };
      const frames = Number(s.nb_read_packets);
      if (frames !== c.frames) bad(`${f}: ${frames} frames, the edit needs ${c.frames}`);
      if (s.width !== W || s.height !== H) bad(`${f}: ${s.width}x${s.height}`);
      if (s.r_frame_rate !== '60/1') bad(`${f}: frame rate ${s.r_frame_rate}`);
    } catch { bad(`${f}: unreadable`); }
    const j = f.replace(/\.mkv$/, '.json');
    if (!existsSync(j)) bad(`missing ${j}`);
  });
  if (at !== TOTAL_FRAMES) bad(`edit is ${at} frames, expected ${TOTAL_FRAMES}`);
  // stale files from an older edit would silently confuse a by-hand concat: report them
  const want = new Set(CUTS.flatMap((_, n) => { const b = cutFile(n).split('/').pop()!; return [b, b.replace(/\.mkv$/, '.json')]; }));
  const stale = readdirSync(CUTS_DIR).filter((f) => /\.(mkv|json)$/.test(f) && !want.has(f));
  if (stale.length) bad(`stale files in cuts/: ${stale.join(', ')}`);
  if (!existsSync(AUDIO)) bad(`missing ${AUDIO}`);
  else {
    const p = run('ffprobe', ['-v', 'error', '-show_entries', 'stream=sample_rate,channels,duration_ts,bits_per_raw_sample', '-of', 'json', AUDIO]);
    const s = JSON.parse(p.out).streams[0] as { sample_rate: string; channels: number; duration_ts: number };
    const need = (TOTAL_FRAMES / FPS) * Number(s.sample_rate);
    if (s.duration_ts !== need) bad(`audio is ${s.duration_ts} samples, expected ${need}`); else ok(`audio ${s.duration_ts} samples @ ${s.sample_rate} Hz, ${s.channels} ch`);
  }
  if (!problems) ok(`all ${CUTS.length} cuts present, ${W}x${H}, 60 fps, ${TOTAL_FRAMES} frames in total`);
}

// ------------------------------------------------------------------------------------------------ encode
function encode(): void {
  console.log('\n== encode');
  writeFileSync(LIST, CUTS.map((_, n) => `file '${cutFile(n)}'`).join('\n') + '\n');
  // RGB (full range) -> BT.709 limited 4:2:0 with accurate rounding; tagged so every player picks the right matrix
  const vf = 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p';
  const common = ['-y', '-loglevel', 'error', '-stats', '-f', 'concat', '-safe', '0', '-r', String(FPS), '-i', LIST, '-i', AUDIO, '-map', '0:v:0', '-map', '1:a:0', '-vf', vf,
    '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', '120', '-bf', '2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart',
    '-metadata', 'title=Lantern & Loam - Trailer', '-metadata', 'comment=Filmed in-engine. 1920x1080, 60 fps.'];
  const master = spawnSync('ffmpeg', [...common, '-preset', 'slow', '-crf', '13', '-maxrate', '48M', '-bufsize', '60M', OUT], { stdio: 'inherit' });
  if (master.status !== 0) { bad('master encode failed'); return; }
  ok(`${OUT} (${(statSync(OUT).size / 1048576).toFixed(1)} MB)`);
  const web = spawnSync('ffmpeg', [...common, '-preset', 'slow', '-crf', '18', '-maxrate', '20M', '-bufsize', '30M', OUT_WEB], { stdio: 'inherit' });
  if (web.status !== 0) { bad('web encode failed'); return; }
  ok(`${OUT_WEB} (${(statSync(OUT_WEB).size / 1048576).toFixed(1)} MB)`);
}

// ------------------------------------------------------------------------------------------------ qc
function probe(file: string): void {
  const p = run('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,profile,width,height,pix_fmt,avg_frame_rate,nb_read_frames,duration,sample_rate,channels,color_space,color_range,bit_rate:format=duration,size,bit_rate', '-of', 'json', file]);
  const j = JSON.parse(p.out) as { streams: Record<string, string | number>[]; format: Record<string, string> };
  const v = j.streams.find((s) => s.codec_type === 'video')!, a = j.streams.find((s) => s.codec_type === 'audio')!;
  console.log(`  ${file.split('/').pop()}: ${v.codec_name} ${v.profile} ${v.width}x${v.height} ${v.pix_fmt} ${v.avg_frame_rate} fps, ${v.nb_read_frames} frames, video ${Number(v.duration).toFixed(3)} s · ${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch ${Number(a.duration).toFixed(3)} s · ${(Number(j.format.bit_rate) / 1e6).toFixed(1)} Mbps · ${(Number(j.format.size) / 1048576).toFixed(1)} MB`);
  if (Number(v.nb_read_frames) !== TOTAL_FRAMES) bad(`${file}: ${v.nb_read_frames} frames, expected ${TOTAL_FRAMES}`);
  if (v.avg_frame_rate !== '60/1') bad(`${file}: frame rate ${v.avg_frame_rate}`);
  if (v.width !== W || v.height !== H) bad(`${file}: ${v.width}x${v.height}`);
  if (Math.abs(Number(v.duration) - TOTAL_FRAMES / FPS) > 0.001) bad(`${file}: video duration ${v.duration}`);
  if (Math.abs(Number(a.duration) - TOTAL_FRAMES / FPS) > 0.03) bad(`${file}: audio duration ${a.duration}`);
  if (v.color_space !== 'bt709') bad(`${file}: colour matrix tag is ${v.color_space}`);
}

function qc(): void {
  console.log('\n== qc');
  for (const f of [OUT, OUT_WEB]) { if (!existsSync(f)) { bad(`missing ${f}`); return; } probe(f); }
  rmSync(QC, { recursive: true, force: true });
  mkdirSync(QC, { recursive: true });

  // 1. fidelity of the encode against the lossless cuts
  const s = run('ffmpeg', ['-v', 'error', '-i', OUT, '-f', 'concat', '-safe', '0', '-r', String(FPS), '-i', LIST, '-lavfi', '[0:v]format=yuv420p[a];[1:v]scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p[b];[a][b]ssim=stats_file=-', '-an', '-f', 'null', '-'], true);
  const per = [...s.out.matchAll(/n:(\d+).*?All:([0-9.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
  if (per.length !== TOTAL_FRAMES) bad(`fidelity pass compared ${per.length} frames, expected ${TOTAL_FRAMES}`);
  else {
    const mean = per.reduce((t, x) => t + x[1], 0) / per.length;
    const worst = per.reduce((w, x) => (x[1] < w[1] ? x : w));
    console.log(`  SSIM vs lossless: mean ${mean.toFixed(4)}, worst ${worst[1].toFixed(4)} at frame ${worst[0] - 1} (${tc(worst[0] - 1)})`);
    if (mean < 0.97) bad(`mean SSIM ${mean.toFixed(4)} is too low`);
    if (worst[1] < 0.85) bad(`worst-frame SSIM ${worst[1].toFixed(4)} is too low`);
  }

  // 2. black frames: only where the edit fades through black
  const b = run('ffmpeg', ['-v', 'info', '-i', OUT, '-vf', 'blackdetect=d=0.05:pic_th=0.985:pix_th=0.06', '-an', '-f', 'null', '-'], true);
  const blacks = [...b.err.matchAll(/black_start:([0-9.]+) black_end:([0-9.]+)/g)].map((m) => [Math.round(Number(m[1]) * FPS), Math.round(Number(m[2]) * FPS)] as [number, number]);
  const allowed: [number, number, string][] = [[0, 150, 'opening fade-in'], [TOTAL_FRAMES - 110, TOTAL_FRAMES, 'closing fade-out']];
  CUTS.forEach((c) => {
    if (c.in?.type === 'fade') allowed.push([c.at - 2, c.at + (c.in.frames ?? 20), `fade into ${c.shot}`]);
    if (c.out?.type === 'fade') allowed.push([c.at + c.frames - (c.out.frames ?? 20), c.at + c.frames + 2, `fade out of ${c.shot}`]);
    if (c.shot === 'a1_dark' || c.shot === 'e7_breath') allowed.push([c.at, c.at + c.frames, `${c.shot} (dark by design)`]);
  });
  for (const [f0, f1] of blacks) {
    const why = allowed.filter((a) => f0 >= a[0] - 2 && f1 <= a[1] + 2).map((a) => a[2]);
    // a black run may span a fade-out followed by a fade-in
    const span = allowed.filter((a) => a[1] >= f0 - 2 && a[0] <= f1 + 2).map((a) => a[2]);
    const covered = why.length > 0 || (span.length > 0 && f0 >= Math.min(...allowed.filter((a) => a[1] >= f0 - 2 && a[0] <= f1 + 2).map((a) => a[0])) - 2 && f1 <= Math.max(...allowed.filter((a) => a[1] >= f0 - 2 && a[0] <= f1 + 2).map((a) => a[1])) + 2);
    console.log(`  black ${f0}-${f1} (${tc(f0)}-${tc(f1)}): ${covered ? (why.length ? why : span).join(' + ') : 'UNEXPECTED'}`);
    if (!covered) bad(`unexpected black frames ${f0}-${f1}`);
  }

  // 3. frozen picture (a stuck take)
  const fz = run('ffmpeg', ['-v', 'info', '-i', OUT, '-vf', 'freezedetect=n=-48dB:d=0.75', '-an', '-f', 'null', '-'], true);
  const freezes = [...fz.err.matchAll(/freeze_start: ([0-9.]+)[\s\S]*?freeze_end: ([0-9.]+)/g)].map((m) => [Math.round(Number(m[1]) * FPS), Math.round(Number(m[2]) * FPS)] as [number, number]);
  for (const [f0, f1] of freezes) console.log(`  still picture ${f0}-${f1} (${tc(f0)}-${tc(f1)}) in ${CUTS.find((c) => f0 >= c.at && f0 < c.at + c.frames)?.shot}`);
  if (!freezes.length) ok('no frozen stretches longer than 0.75 s');

  // 4. audio: loudness, true peak, silence
  const l = run('ffmpeg', ['-v', 'info', '-i', OUT, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'], true);
  // the summary block is printed last: take the last match of each figure
  const last = (re: RegExp): number => Number([...l.err.matchAll(re)].pop()?.[1]);
  const I = last(/Integrated loudness:\s+I:\s+(-?[0-9.]+) LUFS/g);
  const TP = last(/True peak:\s+Peak:\s+(-?[0-9.]+) dBFS/g);
  const LRA = last(/Loudness range:\s+LRA:\s+([0-9.]+) LU/g);
  console.log(`  loudness ${I} LUFS integrated, range ${LRA} LU, true peak ${TP} dBTP`);
  if (!(I > -16 && I < -12.5)) bad(`integrated loudness ${I} LUFS is outside -16..-12.5`);
  if (!(TP <= -0.5)) bad(`true peak ${TP} dBTP is above -0.5`);
  const si = run('ffmpeg', ['-v', 'info', '-i', OUT, '-af', 'silencedetect=n=-60dB:d=0.4', '-vn', '-f', 'null', '-'], true);
  const sil = [...si.err.matchAll(/silence_start: ([0-9.]+)[\s\S]*?silence_end: ([0-9.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
  for (const [a, e] of sil) { console.log(`  silence ${a.toFixed(2)}-${e.toFixed(2)} s`); if (a > 1 && e < TOTAL_FRAMES / FPS - 1.5) bad(`silence inside the trailer at ${a.toFixed(2)} s`); }
  if (!sil.length) ok('no silence longer than 0.4 s');

  // 5. stills: both sides of every cut, the middle of every title, and one per bar for the contact sheets
  const want = new Map<number, string>();
  CUTS.forEach((c, n) => {
    if (n) want.set(c.at - 1, `cut${String(n).padStart(2, '0')}_a_before_${c.shot}`);
    want.set(c.at, `cut${String(n).padStart(2, '0')}_b_${c.shot}`);
    want.set(c.at + Math.floor(c.frames / 2), `cut${String(n).padStart(2, '0')}_c_mid_${c.shot}`);
  });
  TITLES.forEach((t, n) => want.set(Math.floor((t.from + t.to) / 2), `title${String(n).padStart(2, '0')}_${t.text.replace(/[^a-z0-9]+/gi, '_').slice(0, 28)}`));
  const frames = [...want.keys()].sort((x, y) => x - y);
  // (a select expression has a length limit: extract in chunks of 24 frames)
  let got = 0;
  for (let c = 0; c < frames.length; c += 24) {
    const part = frames.slice(c, c + 24);
    const sel = part.map((f) => `eq(n\\,${f})`).join('+');
    const r = run('ffmpeg', ['-v', 'error', '-y', '-i', OUT, '-vf', `select='${sel}'`, '-fps_mode', 'vfr', '-start_number', '0', `${QC}/s_%04d.png`]);
    if (r.code !== 0) { bad('still extraction failed'); break; }
    const fs = readdirSync(QC).filter((f) => /^s_\d+\.png$/.test(f)).sort();
    if (fs.length !== part.length) bad(`extracted ${fs.length} stills, expected ${part.length}`);
    // rename s_0007.png -> f03564_<label>.png
    fs.forEach((f, i) => renameSync(`${QC}/${f}`, `${QC}/f${String(part[i]).padStart(4, '0')}_${want.get(part[i])}.png`));
    got += fs.length;
  }
  if (got === frames.length) ok(`${got} stills in ${QC}`);
  // contact sheets: one frame per beat (every 36 frames), 6x5 per sheet -> about 9 sheets
  const cs = run('ffmpeg', ['-v', 'error', '-y', '-i', OUT, '-vf', "select='not(mod(n\\,36))',scale=640:360:flags=lanczos,tile=6x5:padding=4:margin=4", '-fps_mode', 'vfr', `${QC}/sheet_%02d.png`]);
  if (cs.code !== 0) bad('contact sheets failed'); else ok(`contact sheets (one frame per beat) in ${QC}`);

  // 6. the edit, for the record
  const lines = ['frame  time     len  shot', ...CUTS.map((c) => `${String(c.at).padStart(5)}  ${tc(c.at).padEnd(8)} ${String(c.frames).padStart(3)}  ${c.shot}${c.in ? `  in:${c.in.type}` : ''}${c.out ? `  out:${c.out.type}` : ''}`), '',
    ...SECTIONS.map((x) => `section ${x.id} ${x.name}: ${tc(x.from)}-${tc(x.to)} (bars ${x.from / BAR + 1}-${x.to / BAR})`), '',
    ...TITLES.map((t) => `${tc(t.from)}-${tc(t.to)}  [${t.kind}] ${t.text}${t.sub ? ` / ${t.sub}` : ''}`)];
  writeFileSync(`${QC}/edit.txt`, lines.join('\n') + '\n');
}

if (mode === 'check' || mode === 'all') check();
if (!problems && (mode === 'encode' || mode === 'all')) encode();
if (!problems && (mode === 'qc' || mode === 'all')) qc();
console.log(problems ? `\n${problems} PROBLEM(S)` : '\nOK');
process.exit(problems ? 2 : 0);
