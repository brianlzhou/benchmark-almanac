// SpectroBench ships its ranking code with per-clip results. Reproduce its published
// summarizeModels() on the default All (32) filter, and its explicit public, private and round tabs.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText, fetchJson } from '../lib/util.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://spectrobench.ssh.codes/data.json';
const app = 'https://spectrobench.ssh.codes/app.js?v=3';
const columns = {
  accuracy: ['Phonetic accuracy', 'score', 'higher'],
  voice_quality: ['Voice quality', 'score', 'higher'],
  physics: ['Physics and prosody', 'score', 'higher'],
  per_ctc: ['Phoneme error rate', '%', 'lower'],
  cer_ctc: ['CTC character error rate', '%', 'lower'],
  utmos22: ['UTMOS22 naturalness', 'score', 'higher'],
  sc: ['Spectral convergence', 'score', 'lower'],
} as const;
type Field = keyof typeof columns;
type Clip = Record<Field, number> & { round: number; private: boolean; overall: number };
type Data = {
  total_clips: number;
  splits: { public_prompts: number; private_prompts: number; total_prompts: number };
  models: { label: string; clips: Record<string, Clip> }[];
};
const fields = Object.keys(columns) as Field[];
const groups: [string, string, number, (c: Clip) => boolean][] = [
  ['', 'All', 32, () => true],
  ['public', 'Public', 24, c => !c.private],
  ['private', 'Private', 8, c => c.private],
];
for (let i = 1; i <= 8; i++) groups.push(['r' + i, 'Round ' + i, 4, c => c.round === i]);
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
for (const [id, label] of groups) {
  const prefix = id ? id + '_' : '';
  if (id) parts[id] = { name: label, group: id.startsWith('r') ? 'Round' : 'Split' };
  stats[prefix + 'clips'] = { name: label + ' clips', unit: 'count' };
  stats[prefix + 'ci95'] = { name: label + ' 95% interval half-width', unit: 'score' };
  for (const key of fields) {
    const [name, unit, better] = columns[key];
    stats[prefix + key] = { name: label + ' · ' + name, unit, better };
  }
}

function mean(xs: number[]) {
  if (!xs.length || !xs.every(Number.isFinite)) throw new Error('Missing SpectroBench data');
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
const board: Leaderboard = {
  benchmark: 'spectrobench-v1', url: 'https://spectrobench.ssh.codes', feed, parts, stats,
  terms: 'The public SpectroBench v1 leaderboard publishes its numeric results and scoring code. The site terms apply.',
  headline: 'The All tab averages Overall across all 32 clips, including eight held-out clips. Its 95% interval uses 1.96 standard errors.',
  async fetch() {
    const data = await fetchJson<Data>(feed);
    const script = await fetchText(app);
    const required = ['let currentRound = "all";', 'let sortKey = "overall";', 'if (roundFilter === "all") return true;',
      'const ovrs = clips.map((c) => c.overall);', 'overall: mean(ovrs)', 'ci95: 1.96 * se(ovrs)',
      'arr.reduce((a, b) => a + b, 0) / arr.length', '(b - m) ** 2, 0) / (arr.length - 1)', 'Math.sqrt(v / arr.length)',
      'per: mean(clips.map((c) => c.per_ctc)) * 100', 'ctc_cer: mean(clips.map((c) => c.cer_ctc)) * 100',
      'utmos: mean(clips.map((c) => c.utmos22 || 1.2))',
      ...['accuracy', 'voice_quality', 'physics', 'sc'].map(k => k + ': mean(clips.map((c) => c.' + k + '))')];
    if (!required.every(x => script.includes(x)) || data.splits.total_prompts !== 32 ||
        data.splits.public_prompts !== 24 || data.splits.private_prompts !== 8 ||
        data.total_clips !== data.models.length * 32) throw new Error('Check SpectroBench v1 coverage and scoring');
    const slots = Object.keys(data.models[0].clips).sort().join('|');
    const rows = data.models.map(m => {
      const metrics: Record<string, number> = {};
      const clips = Object.values(m.clips);
      if (Object.keys(m.clips).sort().join('|') !== slots ||
          clips.some(c => !Number.isInteger(c.round) || c.private !== (c.round > 6) ||
            !Number.isFinite(c.overall) || c.overall < 0 || c.overall > 100))
        throw new Error('SpectroBench clip coverage changed');
      let score = 0;
      for (const [id, , count, select] of groups) {
        const segment = clips.filter(select);
        if (segment.length !== count) throw new Error('Incomplete SpectroBench split');
        const values = segment.map(c => c.overall);
        const avg = mean(values);
        if (id) metrics[id] = avg;
        else score = avg;
        const prefix = id ? id + '_' : '';
        metrics[prefix + 'clips'] = count;
        const variance = values.reduce((a, b) => a + (b - avg) ** 2, 0) / (count - 1);
        metrics[prefix + 'ci95'] = 1.96 * Math.sqrt(variance / count);
        for (const k of fields) {
          const factor = k === 'per_ctc' || k === 'cer_ctc' ? 100 : 1;
          metrics[prefix + k] = mean(segment.map(c => k === 'utmos22' ? c[k] || 1.2 : c[k])) * factor;
        }
      }
      return { model: guardFrontierSnapshot(m.label), score, low: score - metrics.ci95, high: score + metrics.ci95, metrics };
    });
    return checkedRows(rows, 31, 'SpectroBench v1');
  },
};
export default board;
