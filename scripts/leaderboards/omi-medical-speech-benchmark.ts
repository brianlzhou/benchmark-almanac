// The former /research/stt-benchmark redirects to December's different audio set.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://omi.health/benchmark/2026-10/';
const columns = ['#', 'Model', 'Medical WER ↓', 'WER ↓', 'Drug errors ↓', 'Dose / unit matches ↑',
  'Dose / unit errors ↓', 'Dose precision ↑', 'Dose F1 ↑'];
const batch = [...columns, 'Median response ↓', 'p95 response ↓', 'Timing n'];
const live = [...columns, 'Median final latency ↓', 'p95 final latency ↓', 'Timing n'];

// Omi's November 5 run appeared at rank 2 in the October edition, before Omi retired Flash.
// The archive still skips that rank. The last published result has no timing measurements.
const flash = ['2', 'Omi Medical-1 Flash', '1.04% 30 / 2,872', '5.98%', '0.68% 3 / 442', '96.81% 91 / 94',
  '3.19% 3 / 94', '97.85%', '97.33%', '— Async only · see note', '—', '0'];

function percentage(cell: string, denominator?: number) {
  const result = /^(\d+\.\d{2})%(?: (\d+) \/ (\d[\d,]*))?$/.exec(cell);
  if (!result || +result[1] > 100 || (denominator === undefined) !== (result[2] === undefined)) {
    throw Error('Invalid Omi percentage');
  }
  if (denominator && (Number(result[3].replace(/,/g, '')) !== denominator ||
      Math.abs(100 * +result[2] / denominator - +result[1]) > 0.00501)) {
    throw Error('Omi counts and percentages disagree');
  }
  return { rate: +result[1], count: +result[2] };
}

function row(cells: string[], setting: 'batch' | 'realtime'): LeaderboardRow {
  if (cells.length !== 12 || !cells[1]) throw Error('Incomplete Omi result');
  const medical = percentage(cells[2], 2872);
  const drug = percentage(cells[4], 442);
  const matches = percentage(cells[5], 94);
  const misses = percentage(cells[6], 94);
  if (matches.count + misses.count !== 94) throw Error('Incomplete Omi dose results');
  const metrics: Record<string, number> = {
    wer: percentage(cells[3]).rate, drugErrors: drug.rate, doseF1: percentage(cells[8]).rate,
    doseMatchRate: matches.rate, doseErrorRate: misses.rate, dosePrecision: percentage(cells[7]).rate,
    medicalWordErrors: medical.count, drugErrorCount: drug.count, doseMatches: matches.count, doseErrors: misses.count,
  };
  const [median, p95, n] = cells.slice(9);
  const seconds = (value: string) => {
    if (!/^\d{1,3}(?:,\d{3})* ms$/.test(value)) throw Error('Invalid Omi latency');
    return Number(value.slice(0, -3).replace(/,/g, '')) / 1000;
  };
  if (median === '—' && p95 === '—' && n === '—') {
    if (!cells[1].startsWith('omi-medical-edge-1 ')) throw Error('Missing Omi timing');
  } else if (cells[1] === flash[1]) {
    if (cells.join('|') !== flash.join('|')) throw Error('Omi Flash result changed');
    metrics.timingSamples = 0;
  } else {
    if (!/^\d+$/.test(n) || +n < 1 || +n > 200) throw Error('Invalid Omi timing sample');
    metrics.latency = seconds(median);
    metrics.latencyP95 = seconds(p95);
    metrics.timingSamples = +n;
    if (metrics.latency > metrics.latencyP95) throw Error('Reversed Omi timing percentiles');
  }
  return { model: cells[1], setting, score: medical.rate, metrics };
}

export function octoberRows(html: string): LeaderboardRow[] {
  const payloads = [...html.matchAll(/<script\b[^>]*\bid="benchmark-data"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (payloads.length !== 1) throw Error('Missing October Omi edition');
  const data = JSON.parse(payloads[0][1]);
  if (data.edition !== '2026-10-18.1' || data.base_edition !== '2026-09-26.1' ||
      data.suite !== '2.0.0' || data.recordings !== 1513 || data.audio_hours !== 7.2096 ||
      data.word_references !== 63815 || data.dosage_panel !== '1.1') {
    throw Error('Omi October suite changed');
  }
  const grids = tables(html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ''))
    .map(t => t.map(r => r.map(c => c.text)));
  const result: LeaderboardRow[] = [];
  for (const [setting, header, count] of [['batch', batch, 21], ['realtime', live, 13]] as const) {
    const found = grids.filter(t => t[0]?.join('|') === header.join('|'));
    if (found.length !== 1) throw Error('Omi October columns changed');
    const rows = found[0].slice(1);
    if (setting === 'batch' && rows.length === 20 && rows[0][0] === '1' && rows[1][0] === '3' &&
        rows[0][1] === 'Omi Medical v1.1' && rows[1][1] === 'Voxtral Small Transcribe 3' &&
        !rows.some(r => r[1] === flash[1])) rows.splice(1, 0, flash);
    if (rows.length !== count || rows.some((r, i) => r[0] !== String(i + 1)) ||
        (setting === 'batch' && rows[1].join('|') !== flash.join('|'))) throw Error('Omi October ranks changed');
    result.push(...rows.map(c => row(c, setting)));
  }
  return checked(result, 34);
}

const board: Leaderboard = {
  benchmark: 'omi-medical-speech-benchmark', url, feed: url,
  terms: 'Omi Health publishes its October 2026 results in the benchmark archive.',
  headline: 'Medical word error rate covers 2,872 reference words. The archive omits the retired Flash model, whose batch result comes from the November update.',
  stats: {
    latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
    latencyP95: { name: '95th percentile latency', unit: 'seconds', better: 'lower' },
    timingSamples: { name: 'Clips with timing results', unit: 'count' },
    wer: { name: 'Word error rate', unit: '%', better: 'lower' },
    medicalWordErrors: { name: 'Medical word errors', unit: 'count', better: 'lower' },
    drugErrors: { name: 'Drug errors', unit: '%', better: 'lower' },
    drugErrorCount: { name: 'Drug errors in 442 mentions', unit: 'count', better: 'lower' },
    doseMatchRate: { name: 'Dose and unit match rate', unit: '%', better: 'higher' },
    doseMatches: { name: 'Matches in 94 doses', unit: 'count', better: 'higher' },
    doseErrorRate: { name: 'Dose and unit error rate', unit: '%', better: 'lower' },
    doseErrors: { name: 'Errors in 94 doses', unit: 'count', better: 'lower' },
    dosePrecision: { name: 'Dose precision', unit: '%', better: 'higher' },
    doseF1: { name: 'Dose F1', unit: '%', better: 'higher' },
  },
  async fetch() { return octoberRows(await fetchText(url)); },
};
export default board;
