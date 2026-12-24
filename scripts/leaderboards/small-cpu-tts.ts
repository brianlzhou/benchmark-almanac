// The public source puts two aggregate tables before the listening section.
// Read exactly those bytes. A new release needs a range and digest review.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { type Cell, tables, text } from '../lib/html.ts';
import { bodyHooks } from '../lib/util.ts';
import { pausedURL } from '../../src/lib/source-pauses.ts';

const feed = 'https://raw.githubusercontent.com/erogol/erogol.github.io/main/small_tts_bench/index.html';
const rowsExpected = 44;
const mainColumns = ['Model', 'First audio', 'Speed', 'Memory', 'WER', 'UTMOS', 'License', 'Streaming'];
const detailColumns = ['Model', 'RTF · 1 thread', 'Max first audio · 1 thread', 'RTF · 4 threads', 'First audio · 4 threads',
  'Load time', 'Parameters', 'Languages', 'Streaming', 'Voice', 'HF repo created'];

// Measurement days from the publisher's Method and data section at revision 6f3b3e0.
// The first 12 models ran on November 11. Five November 18 rows carry November 19 badges.
const timingGroups: [string, string[]][] = [
  ['2026-11-11', ['Pocket TTS (baseline)', 'gradium/phonon-31m-en', 'Linnet en-35m', 'Mach Boom', 'Silencio-2',
    'Paradee-8M v1.3', 'Underdog Woof', 'Klein-TTS X1.5 Pro', 'Inflect-Micro-v2', 'Sopro v2 turbo',
    'SupraTTS-1.0-Preview', 'Silencio (base)']],
  ['2026-11-16', ['tiny-voca', 'nano-edge-tts (Kokoro)']],
  ['2026-11-18', ['PiVo-1.4M', 'Inflect-Micro-v3', 'Underdog Woof (Mira)', 'Scylla\'s Band', 'Supertonic 3']],
  ['2026-11-19', ['SmollerTTS']],
  ['2026-11-20', ['kale-tts-1-nano']],
  ['2026-11-27', ['sanoTTS (heart-nano)', 'Kitten TTS 2 Pico', 'Inflect-Atom-v3', 'Kitten TTS 2 Nano',
    'Kitten TTS 2 Mini']],
  ['2026-12-01', ['VelvetVoice Mini', 'VelvetVoice Small']],
  ['2026-12-02', ['PAWP-TTS 1.5M', 'nano-edge-tts-standalone v2.3', 'kale-tts-1-tiny', 'Mithi Tiny', 'Inflect-Mini-v3']],
  ['2026-12-03', ['Kokoro-Turbo']],
  ['2026-12-05', ['Wilga v0.3.0']],
  ['2026-12-16', ['Darian Pico', 'sanoTTS 0.7.0 (heart)', 'Darian Clear', 'gradium/phonon-4.5m-en-9voices',
    'gradium/phonon-6.8m-en', 'gradium/phonon-13.3m-en']],
];
const timingDay = new Map(timingGroups.flatMap(([day, names]) => names.map(name => [name, day] as const)));

// The December 24 additions have posting badges and repository creation dates.
// Neither gives the measurement day. Keep the earlier 41 timing days intact.
// https://github.com/erogol/erogol.github.io/commit/e61f22bb63ae33d46e54000265ed36f9162d6ec7
const undated = new Set(['Chotu-TTS v0.3', 'BHOLE', 'Pokka Mini (Q8)']);

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Small CPU TTS: review ' + what);
}

async function aggregate(): Promise<string> {
  if (pausedURL(feed)) throw new Error('Automated reads paused pending permission');
  const res = await fetch(feed, {
    redirect: 'error', signal: AbortSignal.timeout(30_000),
    headers: { Range: 'bytes=8666-49995', 'Accept-Encoding': 'identity',
      'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' },
  });
  if (res.status !== 206 || res.headers.get('content-range') !== 'bytes 8666-49995/197535' ||
      (res.headers.get('content-encoding') ?? 'identity') !== 'identity' ||
      (res.headers.has('content-length') && res.headers.get('content-length') !== '41330')) {
    await res.body?.cancel();
    throw new Error('Small CPU TTS: review aggregate range before refreshing');
  }
  const raw = new Uint8Array(await res.arrayBuffer());
  // https://github.com/erogol/erogol.github.io/blob/5f3486dc79b763581efc2b0d6e61574284367fbe/small_tts_bench/index.html
  check(raw.length === 41330 && createHash('sha256').update(raw).digest('hex') ===
    'd76b6984ae4ef47c2f1dbe788a38a3f28a39caeebdec7086b75ed8bdddc8c6a7', 'the result revision');
  const html = new TextDecoder().decode(raw);
  for (const hook of bodyHooks) hook(feed, html);
  return html;
}

function entries(table: Cell[][], columns: string[]) {
  const [header, ...body] = table;
  check(header?.length === columns.length && header.every((c, i) => c.text === columns[i]), 'the columns');
  check(body.length === rowsExpected && body.every(r => r.length === columns.length), 'the row count or width');
  return body;
}

// Sort values use seconds and fractions. Confirm their units against each rounded label.
function value(cell: Cell, unit = '', scale = 1) {
  const raw = cell.attrs['data-v'];
  check(/^\d+(?:\.\d+)?$/.test(raw ?? ''), 'a missing numeric value');
  const n = Number(raw) * scale;
  const shown = cell.text.match(/^(\d+(?:\.(\d+))?)(.*)$/);
  check(shown && shown[3].trim() === unit && Number.isFinite(n) &&
    Math.abs(n - Number(shown[1])) <= 0.5 * 10 ** -(shown[2]?.length ?? 0) + 1e-9, 'the displayed units');
  return n;
}

export function smallCpuTtsRows(html: string): LeaderboardRow[] {
  const all = tables(html);
  check(all.length === 2, 'the two tables');
  const more = new Map(entries(all[1], detailColumns).map(r => [r[0].text, r]));
  check(more.size === rowsExpected, 'duplicate detail rows');
  return entries(all[0], mainColumns).map(r => {
    const anchor = r[0].html.match(/<a href="(https:\/\/(?:huggingface\.co|github\.com)\/[^"?#]+)">([^<]+)<\/a>/);
    check(anchor, 'the model link');
    const [, link, label] = anchor;
    const name = text(label);
    const d = more.get(name);
    check(d && more.delete(name), 'the row pairing for ' + name);
    const score = value(r[1], 'ms', 1000);
    const metrics = {
      speed: value(r[2], '×'), memoryMb: value(r[3], 'MB'), wer: value(r[4], '%', 100), utmos: value(r[5]),
      rtf: value(d[1]), maxFirstAudioMs: value(d[2], 'ms', 1000), rtf4: value(d[3]),
      firstAudio4Ms: value(d[4], 'ms', 1000), loadSeconds: value(d[5], 's'),
    };
    check(score > 0 && metrics.maxFirstAudioMs >= score && metrics.firstAudio4Ms > 0 &&
      metrics.rtf4 > 0 && Math.abs(metrics.speed * metrics.rtf - 1) < 1e-9 &&
      metrics.memoryMb > 0 && metrics.utmos >= 1 && metrics.utmos <= 5, 'the measurements for ' + name);
    const streaming = d[8].text === 'yes';
    check(r[7].text === (streaming ? 'Yes' : 'No') && r[6].text && d[9].text, 'the voice configuration');
    const mode = streaming ? 'streaming' : d[8].text.match(/per (?:sentence|chunk|piece)/)?.[0];
    check(mode, 'the playback mode');
    // The linked repository distinguishes languages, sizes and the nine-voice variant.
    const phonon = link.match(/^https:\/\/huggingface\.co\/(gradium\/phonon-[^/]+)$/)?.[1];
    const setting = (phonon ? 'ptts, ' : '') + mode + ', voice ' + d[9].text;
    const model = phonon ?? name;
    const date = timingDay.get(model);
    return { model, setting, score, preserveScorePrecision: true,
      metrics, license: r[6].text, link, ...(date ? { date } : {}) };
  });
}

const stats: Record<string, BoardStat> = {
  speed: { name: 'Speed on one thread', unit: 'speedup', better: 'higher', note: 'Audio duration divided by compute time.' },
  memoryMb: { name: 'Peak process memory (MB)', better: 'lower' },
  wer: { name: 'Word error rate', unit: '%', better: 'lower', note: 'Whisper large-v3 transcribes the speech to measure intelligibility.' },
  utmos: { name: 'UTMOS', unit: 'score', better: 'higher', note: 'UTMOS22 predicts naturalness on a scale from 1 to 5.' },
  rtf: { name: 'Real-time factor on one thread', unit: 'score', better: 'lower', note: 'Compute time divided by audio duration.' },
  maxFirstAudioMs: { name: 'Maximum time to first audio on one thread', unit: 'ms', better: 'lower' },
  rtf4: { name: 'Real-time factor on four threads', unit: 'score', better: 'lower' },
  firstAudio4Ms: { name: 'Time to first audio on four threads', unit: 'ms', better: 'lower' },
  loadSeconds: { name: 'Load time', unit: 'seconds', better: 'lower' },
};

const board: Leaderboard = {
  benchmark: 'small-cpu-tts',
  url: 'https://erogol.com/small_tts_bench/',
  feed,
  terms: 'Eren Golge publishes the aggregate measurements on GitHub. Model licenses apply separately.',
  headline: 'Median milliseconds to first audio on one CPU thread, the default sort. Nonstreaming systems return a complete sentence or piece first.',
  // The Q8 variant lives at bgub/pokka/tree/main/pokka-mini-q8, alongside the larger model.
  aliases: { 'Underdog Woof (Mira)': 'underdog-woof', 'Pokka Mini (Q8)': 'pokka-mini-1-0' },
  stats,
  exactMetrics: Object.keys(stats),
  async fetch() {
    const rows = smallCpuTtsRows(await aggregate());
    check(timingDay.size + undated.size === rows.length && new Set(rows.map(r => r.model)).size === rows.length &&
      rows.every(row => row.date || undated.has(row.model)), 'the measurement dates');
    return rows;
  },
};

export default board;
