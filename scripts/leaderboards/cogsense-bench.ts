import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const FEED = 'https://arxiv.org/html/2602.01541';
const hashes: Record<string, string> = {
  'S4.T1': '5205dc1f305143100f62', 'S5.T3': '3d859af830cce5568dce',
  'A3.T1': 'd0a7c13ee0aa6b7a3cdd', 'A6.T2': 'd3563cd59cbee0b19a9e',
  'A7.T1': '98d69440f31094016f9e', 'A7.T2': '085e5068e42233cce88c',
  'A10.T2': '2cb434927df093c5682f', 'A10.T3': '2ac9e2ee3903dce660b5',
  'A11.T1': 'd37fe108f6ec137c5278', 'A12.T1': 'b98b644fe0d6df6ca696',
  'A14.T1': '349ccde4fc8108908fb0',
};
const parts = [
  ['fluid', 'Fluid Intelligence', 276], ['crystallized', 'Crystallized Intelligence', 368],
  ['visuospatial', 'Visuospatial Cognition', 113], ['mental_simulation', 'Mental Simulation', 150],
  ['visual_routines', 'Visual Routines', 93],
] as const;
const sameName = new Map([
  ['Gemini 2.5 Flash', 'Gemini 2.5 Flash (snapshot unspecified)'],
  ['Qwen3-VL-30B', 'Qwen3-VL-30B (variant unspecified)'],
  ['Qwen3-VL-8B SFT w/o LVIP', 'Qwen3-VL-8B (FT)'],
]);
const ours = 'CogSense-8B (Ours)';
const lvip = 'Qwen3-VL-8B SFT w/ LVIP';
const changeKeys = [...parts.map(([key]) => key), 'overall'];
function pair(s: string) {
  const match = s.match(/^[[(](\d+(?:\.\d+)?), (\d+(?:\.\d+)?)[\])]$/);
  if (!match) throw new Error('Invalid CogSense paired statistic');
  return [Number(match[1]), Number(match[2])];
}
function percentage(s: string) {
  const v = s.split(' ↑')[0];
  if (!/^\d+\.\d$/.test(v) || Number(v) > 100) throw new Error('Invalid CogSense score');
  return Number(v);
}
function metric(values: string[], gains = false) {
  if (values.length !== 6) throw new Error('Missing CogSense component');
  const scores = values.map(percentage);
  const metrics: Record<string, number> = {};
  // Each printed percentage selects one integer count for its category.
  let total = 0;
  parts.forEach(([key, , count], i) => {
    const hits = Math.round(scores[i] * count / 100);
    if (Math.abs(100 * hits / count - scores[i]) > 0.050001) throw new Error('Invalid CogSense component count');
    total += hits;
    metrics[key] = scores[i];
  });
  if (scores[5] !== total / 10) throw new Error('Inconsistent CogSense total across 1,000 test questions');
  if (gains) changeKeys.forEach((k, i) => { metrics[k + 'Gain'] = percentage(values[i].split(' ↑')[1]); });
  return { score: scores[5], metrics };
}
export default {
  benchmark: 'cogsense-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.01541',
  feed: FEED,
  terms: 'CogSense-Bench, arXiv:2602.01541, arXiv perpetual non-exclusive license. Tables 1, 3, C1, F2, G1–G2, J2–J3, K1, L1 and N1.',
  headline: 'Accuracy covers all 1,000 test questions. Training variants keep their own names. For Qwen3-VL-8B SFT with LVIP, the five category scores imply 681 correct. Tables 3, J3 and L1 report 68.1%. Table G1 and the project page report 68.0%. The comparison statistics use Table G1.',
  aliases: {
    'GPT-o3': 'o3', 'GPT-5.2': 'gpt-5-2', 'Claude Sonnet 4': 'claude-sonnet-4',
    'Grok 4 Fast': 'grok-4-fast', 'Llama-4-Scout-17B': 'llama-4-scout',
    'Gemma-3-27B': 'gemma-3-27b', 'Ministral-3-14B': 'ministral-3-14b', 'Intern-S1': 'intern-s1',
  },
  parts: Object.fromEntries(parts.map(([k, name]) => [k, { name, group: 'Cognitive Ability', unit: '%' }])),
  stats: {
    samples: { name: 'Rationales sampled per question', unit: 'count' },
    latency: { name: 'Average inference latency', unit: 'seconds', better: 'lower' },
    comparisonScore: { name: 'Table G1 and website accuracy', unit: '%', better: 'higher' },
    comparisonLow: { name: 'Table G1 lower 95% bound', unit: '%' },
    comparisonHigh: { name: 'Table G1 upper 95% bound', unit: '%' },
    gap: { name: 'CogSense-8B lead in percentage points', unit: 'score', better: 'lower' },
    gapLow: { name: 'Lower 95% bound on lead in points', unit: 'score' },
    gapHigh: { name: 'Upper 95% bound on lead in points', unit: 'score' },
    onlyCogSense: { name: 'Only CogSense-8B correct', unit: 'count' },
    onlyComparison: { name: 'Only comparison model correct', unit: 'count' },
    mcNemarP: { name: 'McNemar p-value', unit: 'score' },
    mcNemarUpper: { name: 'McNemar p-value below this bound', unit: 'score' },
    ...Object.fromEntries(changeKeys.map((key, i) => [key + 'Gain', {
      name: (parts[i]?.[1] ?? 'Overall') + ' gain over fine-tuning in points', unit: 'score', better: 'higher',
    }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = publishedTables(await paperHtml(FEED));
    const get = (id: string) => {
      const selected = tables.filter(t => t.anchor === id && t.figureDigest === hashes[id]);
      if (selected.length !== 1) throw new Error('Review changed CogSense table ' + id);
      return selected[0].rows;
    };
    if (get('A3.T1').at(-1)?.[3] !== '1000') throw new Error('CogSense test set changed');
    const entries = new Map<string, LeaderboardRow>();
    const name = (label: string) => sameName.get(label) ?? label;
    function add(raw: string, details: {score: number; metrics: Record<string, number>}, setting?: string) {
      const model = name(raw);
      const id = setting ? model + '|' + setting : model;
      if (entries.has(id)) throw new Error('Duplicate CogSense row');
      const row: LeaderboardRow = { model, ...details };
      if (setting) row.setting = setting;
      // Llama-4-Scout's 17B denotes active parameters. Do not treat it as total size.
      const size = raw.match(/-(\d+)B\b/);
      if (size && !raw.includes('Scout')) row.params = Number(size[1]);
      entries.set(id, row);
      return row;
    }
    const main = get('S4.T1');
    for (let i = 2; i < main.length; i++) {
      const row = add(main[i][0], metric(main[i].slice(1)));
      if (i <= 11) row.open = i >= 7;
    }
    const modules = get('S5.T3');
    for (const [label, ...cells] of modules.slice(1)) {
      const value = metric(cells);
      const existing = entries.get(name(label));
      if (!existing) add(label, value);
      else if (existing.score !== value.score) throw new Error('Mismatched CogSense variant');
    }
    const ross = get('A6.T2')[1];
    add(ross[0], metric(ross.slice(1)));
    for (const [label, score, range] of get('A7.T1').slice(2)) {
      const row = entries.get(name(label))!;
      const [low, high] = pair(range);
      if (row.score === Number(score)) Object.assign(row, { low, high });
      else if (label === lvip && score === '68.0' && row.score === 68.1) {
        Object.assign(row.metrics!, { comparisonScore: Number(score), comparisonLow: low, comparisonHigh: high });
      } else throw new Error('Inconsistent CogSense interval');
    }
    for (const [label, delta, range, counts, p] of get('A7.T2').slice(1)) {
      const row = entries.get(name(label))!;
      const [gapLow, gapHigh] = pair(range);
      const [onlyCogSense, onlyComparison] = pair(counts);
      const gap = Number(delta);
      const center = row.metrics!.comparisonScore ?? row.score;
      if ((onlyCogSense - onlyComparison) / 10 !== gap || Math.abs(entries.get(ours)!.score - center - gap) > 1e-6) {
        throw new Error('Inconsistent CogSense paired comparison');
      }
      const result = p === '< 10 - 4' ? { mcNemarUpper: 0.0001 } : { mcNemarP: Number(p) };
      Object.assign(row.metrics!, { gap, gapLow, gapHigh, onlyCogSense, onlyComparison, ...result });
    }
    add(ours, metric(get('A10.T2')[1].slice(1)), 'No intermediate reasoning');
    const prefix = get('A10.T3');
    add(lvip, metric(prefix[1].slice(1)), 'Forced incorrect prefix');
    add(ours, metric(prefix[3].slice(1)), 'Forced incorrect prefix');
    for (const [n, value, seconds] of get('A11.T1').slice(1)) {
      const samples = parseInt(n, 10);
      const latency = Number(seconds.slice(0, -1));
      const score = percentage(value);
      if (samples === 8) {
        const row = entries.get(ours)!;
        if (score !== row.score) throw new Error('CogSense default changed');
        Object.assign(row.metrics!, { samples, latency });
      } else add(ours, { score, metrics: { samples, latency } }, n + (samples === 1 ? '' : ' rationales'));
    }
    for (const [label, strategy, ...values] of get('A12.T1').slice(1)) {
      const v = metric(values);
      if (strategy.startsWith('SC-')) {
        v.metrics.samples = 8;
        add(label, v, strategy);
      } else if (entries.get(name(label))?.score !== v.score) throw new Error('CogSense decoding mismatch');
    }
    const backbones = get('A14.T1');
    for (let i = 4; i <= 6; i++) {
      const [label, ...values] = backbones[i];
      const v = metric(values, true);
      if (i === 4) {
        const row = entries.get(ours)!;
        if (row.score !== v.score) throw new Error('CogSense backbone mismatch');
        Object.assign(row.metrics!, v.metrics);
      } else add(label, v);
    }
    if (entries.size !== 41) throw new Error('Incomplete CogSense table');
    return [...entries.values()];
  },
} satisfies Leaderboard;
