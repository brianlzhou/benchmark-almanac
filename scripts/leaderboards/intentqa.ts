// Original ICCV 2023 test set. The later TPAMI article adds contrast sets.
// Table 7 gives the standard runs. Table 6 gives alternate prompts for CaVIR.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
const feed =
  'https://openaccess.thecvf.com/content/ICCV2023/papers/Li_IntentQA_Context-aware_Video_Intent_Reasoning_ICCV_2023_paper.pdf';

const promptStats: Record<string, BoardStat> = {};
const comparisons = [
  'Prompt 2',
  'Prompt 3',
  'Prompt 1, step by step',
  'Prompt 2, step by step',
  'Prompt 3, step by step',
];
const keys = ['Why', 'How', 'Temporal', 'Total'];
for (const [i, prompt] of comparisons.entries())
  for (const key of keys)
    promptStats['alternative' + (i + 1) + key] = { name: prompt + ' · ' + key, unit: '%', better: 'higher' };
function addPrompts(s: string, metrics: Record<string, number>) {
  const prompts = [
    ...s.matchAll(
      /(?:^| )(5(?:-[1-5])?) prompt ([123])(?: \+ ‘Let’s think step by step’)? - (\d+\.\d{2}) - (\d+\.\d{2}) - (\d+\.\d{2}) - (\d+\.\d{2})/g,
    ),
  ];
  if (prompts.length !== 6) throw Error('Incomplete IntentQA prompt controls');
  for (const [i, m] of prompts.entries()) {
    if (m[1] !== (i === 0 ? '5' : '5-' + i) || Number(m[2]) !== (i % 3) + 1 || m[0].includes('step') !== i >= 3)
      throw Error('Changed IntentQA prompt');
    for (const [j, v] of m.slice(3).entries()) {
      const n = Number(v);
      if (n > 100 || (!i && metrics[['why', 'how', 'temporal', 'score'][j]] !== n))
        throw Error('Inconsistent IntentQA prompt');
      if (i) metrics['alternative' + i + keys[j]] = n;
    }
  }
}
export function intentRows(pdf: string): LeaderboardRow[] {
  const s = pdf.replace(/\s+/g, ' ');
  const start = s.indexOf('CW CH TP&TN Total Model ID Model Text Rep. Val. Test Val. Test Val. Test Val. Test');
  const end = s.indexOf('Table 7: Comparison results with the established VideoQA baseline models.', start);
  const body = s.slice(start, end);
  if (start < 0 || end < 0 || !body.includes('- Human - - 77.76')) throw Error('Missing IntentQA comparison');
  const seen = new Set<string>();
  const lines = [
    ...body.matchAll(
      /(?:-|4|5) ([\w]+(?: GPT| w\/o GPT)?)(?: \[\d+\])? (GloVe|BERT|-) ((?:(?:\d+\.\d+|-) ){7}(?:\d+\.\d+))/g,
    ),
  ];
  const rows: LeaderboardRow[] = [];
  for (const [, label, embedding, raw] of lines) {
    if (label === 'Human') continue;
    const model =
      label === 'Ours'
        ? 'CaVIR'
        : label === 'Ours w/o GPT'
          ? 'CaVIR without GPT'
          : label === 'Blind GPT'
            ? 'Blind GPT (text only)'
            : label + ' (' + embedding + ')';
    const values = raw.split(' ');
    const metrics: Record<string, number> = {};
    const keys = [
      'validationWhy',
      'why',
      'validationHow',
      'how',
      'validationTemporal',
      'temporal',
      'validation',
      'score',
    ];
    for (const [i, v] of values.entries()) {
      if (i % 2 === 0 && (label === 'Ours' || label === 'Blind GPT') && v === '-') continue;
      if (!/^\d+\.\d{2}$/.test(v) || Number(v) > 100) throw Error('Invalid IntentQA percentage');
      metrics[keys[i]] = Number(v);
    }
    if (seen.has(model)) throw Error('Duplicate IntentQA method');
    seen.add(model);
    if (label === 'Ours') addPrompts(s, metrics);
    const { score, ...other } = metrics;
    rows.push({ model, score, metrics: other });
  }
  if (rows.length !== 13 || !seen.has('CaVIR') || !seen.has('VGT (BERT)') || !seen.has('Blind GPT (text only)'))
    throw Error('Incomplete IntentQA table');
  return rows;
}
const board: Leaderboard = {
  benchmark: 'intentqa',
  url: 'https://openaccess.thecvf.com/content/ICCV2023/html/Li_IntentQA_Context-aware_Video_Intent_Reasoning_ICCV_2023_paper.html',
  feed,
  static: 'paper',
  terms: 'The Computer Vision Foundation hosts the open-access ICCV 2023 paper by Li et al. We read Tables 6 and 7.',
  headline:
    'Table 7 reports accuracy on all 2,134 original test questions. The authors evaluate the later contrast sets separately.',
  parts: { why: 'Causal why', how: 'Causal how', temporal: 'Before or after' },
  stats: {
    ...promptStats,
    validation: { name: 'Validation accuracy', unit: '%', better: 'higher' },
    validationWhy: { name: 'Validation · Causal why', unit: '%', better: 'higher' },
    validationHow: { name: 'Validation · Causal how', unit: '%', better: 'higher' },
    validationTemporal: { name: 'Validation · Before or after', unit: '%', better: 'higher' },
  },
  async fetch() {
    return intentRows(await pdfText(feed));
  },
};
export default board;
