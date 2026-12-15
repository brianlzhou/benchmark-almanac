// The IFScale site posts two files from the same fixed comparison. Join by the
// authors' identifiers and instruction count, then cross-check every accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://distylai.github.io/IFScale/';
const FEED = PAGE + 'results.csv';
const LATENCY = PAGE + 'merged_accuracy_latency_data.csv';
const counts = [10, 50, 100, 250, 500];
const names: Record<string, string> = {
  'gemini-2.5-flash-preview-05-20': 'gemini-2.5-flash-preview',
  'claude-opus-4-high-reasoning': 'claude-opus-4 (r)',
  'claude-sonnet-4-high-reasoning': 'claude-sonnet-4 (r)',
  'o3': 'o3 (medium)',
  'o3-high-reasoning': 'o3 (high)',
  'o4-mini': 'o4-mini (medium)',
};

function pct(value: string): number {
  if (!/^\d+(?:\.\d+)?%$/.test(value) || Number(value.slice(0, -1)) > 100) {
    throw new Error('IFScale invalid accuracy or standard deviation');
  }
  return Number(value.slice(0, -1));
}

const board: Leaderboard = {
  benchmark: 'ifscale', url: PAGE, feed: FEED, static: 'paper',
  terms: 'The authors publish accuracy and standard deviation in results.csv and mean latency in merged_accuracy_latency_data.csv. They state no separate score reuse terms.',
  headline: 'Accuracy at 500 instructions measures performance at the highest density the authors tested.',
  aliases: { 'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025' },
  chart: {
    title: 'IFScale at 500 instructions',
    x: { key: 'latencyAt500', label: 'Mean latency', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
    note: 'This view shows the 500-instruction slice of the authors’ three-dimensional plot.',
  },
  parts: Object.fromEntries(counts.slice(0, -1).map(n =>
    ['instructions' + n, { name: n + ' instructions', group: 'Instruction density', unit: '%' as const }])),
  stats: Object.fromEntries(counts.flatMap(n => [
    ['stdAt' + n, { name: 'Accuracy standard deviation at ' + n + ' instructions', unit: '%' as const }],
    ['latencyAt' + n, { name: 'Mean latency at ' + n + ' instructions', unit: 'seconds' as const, better: 'lower' as const }],
  ])),
  async fetch(): Promise<LeaderboardRow[]> {
    const scores = parseCsv(await fetchText(FEED));
    const timings = parseCsv(await fetchText(LATENCY));
    const byName = new Map(scores.map(row => [row.Model, row]));
    if (byName.size !== scores.length || scores.length !== 23 || timings.length !== scores.length * counts.length) {
      throw new Error('IFScale comparison changed');
    }
    const joined = new Map<string, { source: string; metrics: Record<string, number> }>();
    for (const t of timings) {
      const id = t.model?.match(/^[^/]+\/([^/]+)$/)?.[1];
      if (!id) throw new Error('IFScale missing model identifier');
      const name = names[id] ?? id;
      const score = byName.get(name);
      const n = Number(t.num_rules);
      if (!score || !counts.includes(n) || String(n) !== t.num_rules) throw new Error('IFScale unknown model or density');
      const row = joined.get(name) ?? { source: t.model, metrics: {} as Record<string, number> };
      if (row.source !== t.model || ('latencyAt' + n) in row.metrics) throw new Error('IFScale conflicting model or duplicate density');
      const value = pct(score[n + ' Instructions accuracy']);
      if (!/^\d+(?:\.\d+)?$/.test(t.accuracy) || value !== Number(t.accuracy)) throw new Error('IFScale accuracy differs between files');
      if (!/^\d+(?:\.\d+)?$/.test(t.mean_latency) || !Number.isFinite(+t.mean_latency) || +t.mean_latency <= 0) {
        throw new Error('IFScale invalid mean latency');
      }
      if (n !== 500) row.metrics['instructions' + n] = value;
      row.metrics['stdAt' + n] = pct(score[n + ' Instructions std.dev']);
      row.metrics['latencyAt' + n] = +t.mean_latency;
      joined.set(name, row);
    }
    return scores.map(r => {
      const row = joined.get(r.Model);
      if (!row || Object.keys(row.metrics).length !== 14) throw new Error('IFScale incomplete result');
      const id = row.source.split('/')[1];
      const model = id.replace(/-high-reasoning$/, '');
      const setting = id.endsWith('-high-reasoning') ? 'high' : r.Model.endsWith(' (medium)') ? 'medium' : undefined;
      return { model, setting, score: pct(r['500 Instructions accuracy']), metrics: row.metrics };
    });
  },
};
export default board;
