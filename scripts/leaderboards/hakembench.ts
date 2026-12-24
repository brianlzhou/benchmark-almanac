import { createHash } from 'node:crypto';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

// ufak AI's v1.0 release. Table 3 prints abbreviated model names and the
// same composites. The first leaderboard table also gives the axis intervals.
const feed = 'https://huggingface.co/datasets/ufakai/HakemBench/raw/153484bce92b34e29dc3e81cfce60fe4be2bafdc/README.md';
const digest = '13b6220379815cf28ffffc47cf577db4d8b5e4fe29e4425db76a5fe70ecb8dcc';
const header = 'Rank|Model|Composite|Decision quality|Calibration|Selective automation|Median time (ms)';
const runs = [
  'Gemini 3.8 Flash', 'GPT-5.6 Sol', 'GLM 5.3', 'Jev 1.13',
  'jaredpalmer/kev-4b', 'jaredpalmer/kev-9b', 'ufakzeka-karar', 'Qwen/Qwen3.5-4B',
  'DeepSeek V4 Pro', 'Mapika/decider-2b',
  'convaiinnovations/laya-multilingual (max_len 1024)', 'convaiinnovations/laya-multilingual (max_len 2048)',
  'Surface-cue baseline◇', 'com-kotobalabs/open-jev-deberta-v3-large',
  'convaiinnovations/laya (max_len 512)', 'convaiinnovations/laya (max_len 2048)',
];

function configuration(name: string): Pick<LeaderboardRow, 'model' | 'setting' | 'date'> {
  const length = name.match(/^(.+) \((max_len \d+)\)$/);
  if (length) return { model: length[1], setting: length[2] };
  if (name === 'Surface-cue baseline◇') return { model: 'Surface-cue baseline', setting: 'Fitted on part A' };
  if (name === 'ufakzeka-karar') return { model: name, setting: 'Training informed by earlier test results' };
  if (name === 'Qwen/Qwen3.5-4B') return { model: name, setting: 'Option-letter probabilities' };
  // The log dates only establish a single UTC day for four API runs. Jev spans two days.
  if (name === 'Jev 1.13') return { model: name, setting: 'Hosted typed-decision endpoint' };
  if (name === 'DeepSeek V4 Pro') return { model: name, setting: 'Option-label log probabilities', date: '2026-09-27' };
  if (['Gemini 3.8 Flash', 'GPT-5.6 Sol', 'GLM 5.3'].includes(name))
    return { model: name, setting: 'Structured probabilities', date: '2026-09-27' };
  return { model: name };
}

function interval(cell: string): [number, number, number] {
  const match = /^([01]\.\d{3}) \[([01]\.\d{3}), ([01]\.\d{3})\]$/.exec(cell);
  if (!match) throw new Error('HakemBench requires a score with both interval bounds');
  const [value, low, high] = match.slice(1).map(Number);
  if (low > value || value > high || high > 1) throw new Error('HakemBench interval is out of range');
  return [value, low, high];
}

export function hakemRows(source: string): LeaderboardRow[] {
  const sections = source.split(/^## Leaderboard\r?$/m);
  if (sections.length !== 2 || !sections[1].trimStart().startsWith('Board of 2026-09-27, open set, 2,000 bootstrap draws.'))
    throw new Error('Expected the September 27 HakemBench open set');
  const tables = markdownTables(sections[1].split(/^## /m)[0]);
  const table = tables[0];
  if (tables.filter(t => t[0].join('|') === header).length !== 1 || table?.[0].join('|') !== header || table.length !== runs.length + 1)
    throw new Error('Expected one complete HakemBench open test ranking');
  return table.slice(1).map((cells, i) => {
    const [rank, name, composite, quality, calibration, selective, ms] = cells;
    if (cells.length !== 7 || rank !== String(i + 1) || name !== runs[i])
      throw new Error('Unexpected HakemBench configuration at rank ' + (i + 1));
    const [score, low, high] = interval(composite);
    const metrics: Record<string, number> = {};
    for (const [key, cell] of Object.entries({ quality, calibration, selective })) {
      const [value, lower, upper] = interval(cell);
      metrics[key] = value;
      metrics[key + 'Low'] = lower;
      metrics[key + 'High'] = upper;
    }
    // A literal 0.0 belongs to the fitted surface-cue model. A blank is never a time.
    if (!/^(?:0|[1-9]\d{0,2}(?:,\d{3})*)\.\d$/.test(ms)) throw new Error('Invalid HakemBench median time');
    metrics.medianTimeMs = Number(ms.replaceAll(',', ''));
    if (!Number.isFinite(metrics.medianTimeMs)) throw new Error('Invalid HakemBench median time');
    return { ...configuration(name), score, low, high, metrics };
  });
}

const stats: Record<string, BoardStat> = {
  medianTimeMs: { name: 'Median time per question', unit: 'ms', note: 'Hardware varied across runs. Hosted times include network delays.' },
};
for (const [key, name] of Object.entries({ quality: 'Decision quality', calibration: 'Calibration', selective: 'Selective automation' })) {
  stats[key] = { name, unit: 'score', better: 'higher' };
  stats[key + 'Low'] = { name: name + ' lower 95% bound', unit: 'score' };
  stats[key + 'High'] = { name: name + ' upper 95% bound', unit: 'score' };
}

export default {
  benchmark: 'hakembench',
  static: 'paper',
  url: 'https://arxiv.org/html/2610.02293v1#S6.T3',
  feed,
  terms: 'ufak AI publishes the September 27 HakemBench v1.0 ranking on its public dataset card under CC BY 4.0.',
  headline: 'The published composite gives equal weight to decision quality, calibration and selective automation across seven tracks and 4,275 questions. The authors use a geometric mean and report 95% bootstrap intervals.',
  // The paper gives no DeepSeek checkpoint. Jev 1.13 is distinct from later releases.
  aliasesOnly: true,
  aliases: {
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'GLM 5.3': 'glm-5-3',
    'Qwen/Qwen3.5-4B': 'qwen3-5-4b',
  },
  stats,
  preserveSpreadLabels: true,
  async fetch() {
    const source = await fetchText(feed, { redirect: 'error' });
    // The scoring rule and configuration notes live outside the table.
    if (createHash('sha256').update(source).digest('hex') !== digest)
      throw new Error('Review the changed ufak AI HakemBench v1.0 release');
    return hakemRows(source);
  },
} satisfies Leaderboard;
