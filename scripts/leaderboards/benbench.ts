import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2404.18824';
const details = [
  ['TrainRef1', 'Train reference 1', '%'], ['TrainRef2', 'Train reference 2', '%'], ['TrainRef3', 'Train reference 3', '%'],
  ['TrainRefMean', 'Train reference mean', '%'], ['Train', 'Train accuracy', '%'],
  ['TrainDelta', 'Train Δ (percentage points)', ''], ['TrainLeak', 'Train leakage δ', '%'],
  ['TestRef1', 'Test reference 1', '%'], ['TestRef2', 'Test reference 2', '%'], ['TestRef3', 'Test reference 3', '%'],
  ['TestRefMean', 'Test reference mean', '%'], ['Test', 'Test accuracy', '%'], ['TestDelta', 'Test Δ (percentage points)', ''],
];
function detailValues(dataset: string, row: string[]): Record<string, number> {
  return Object.fromEntries(details.map(([key], i) => {
    const value = firstNum(row[i + 1]?.replace('−', '-'));
    if (value === undefined) throw new Error('Missing BenBench ' + dataset + key);
    return [dataset + key, value];
  }));
}
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'benbench',
  static: 'paper',
  stats: Object.fromEntries(['gsm8k', 'math'].flatMap(dataset =>
    details.map(([key, name, unit]) => [dataset + key, {
      name: dataset.toUpperCase() + ' ' + name, ...(unit ? { unit } : {}),
      note: 'Published 5-gram results from ' + (dataset === 'math' ? 'Table 11.' : 'Table 9.'),
    }]))),
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from BenBench (arXiv:2404.18824, Tables 9 and 11).',
  parts: {
    gsm8kTestLeak: { name: 'GSM8K Test Leakage (delta_test)', group: '5-Gram Leakage', unit: '%', better: 'lower' },
    mathTestLeak: { name: 'MATH Test Leakage (delta_test)', group: '5-Gram Leakage', unit: '%', better: 'lower' },
    gsm8kTrainTestGap: { name: 'GSM8K Train-Test Gap', group: 'Gap', unit: '%', better: 'lower' },
    mathTrainTestGap: { name: 'MATH Train-Test Gap', group: 'Gap', unit: '%', better: 'lower' },
  },
  headline:
    'Mean test-set 5-gram relative contamination score (delta_test, %, lower is better) averaged across GSM8K (Table 9) and MATH (Table 11) in the BenBench paper (arXiv:2404.18824), with per-benchmark test leakage and train-test gaps in parts. All 31 evaluated open-weight checkpoints are included, keeping Base and Chat/Instruct siblings separate.',
  aliases: {
    'Qwen-7B': 'qwen-7b',
    'Qwen-14B': 'qwen-14b',
    'Baichuan2-13B-Base': 'baichuan2-13b',
    'Baichuan2-7B-Base': 'baichuan-2-7b',
    'Baichuan-7B': 'baichuan1-7b',
    'Baichuan-13B-Base': 'baichuan-1-13b',
    'ChatGLM2-6B': 'chatglm2-6b',
    'ChatGLM3-6B': 'chatglm3-6b',
    'Yi-34B': 'yi-34b',
    'Yi-6B': 'yi-6b',
    'InternLM-20B': 'internlm-20b',
    'InternLM-7B': 'internlm-7b',
    'Phi-2': 'phi-2',
    'Phi-1.5': 'phi-1-5',
    'LLaMA2-7B': 'llama-2-7b',
    'LLaMA-7B': 'llama-7b',
    'Mistral-7B-v0.1': 'mistral-7b-v0-1',
    'Grok-1': 'grok-1',
    'Gemma-2B': 'gemma-2b',
    'Gemma-7B': 'gemma-7b',
    'Llama-3-8B': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tGsm = tables.find((t) => /Table 9:\s*LLMs ordered by.*5-gram accuracy on GSM8K/i.test(t.caption));
    const tMath = tables.find((t) => /Table 11:\s*LLMs ordered by.*5-gram accuracy on MATH/i.test(t.caption));
    if (!tGsm || !tMath) throw new Error('benbench: Tables 9 or 11 not found');

    const mathByKey = new Map<string, { testLeak: number; ttGap: number; cells: string[] }>();
    for (const r of tMath.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const testLeak = firstNum(r[14]);
      const ttGap = firstNum(r[15]);
      if (name && testLeak !== undefined && ttGap !== undefined) {
        mathByKey.set(name.toLowerCase(), { testLeak, ttGap, cells: r });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tGsm.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const gsmTestLeak = firstNum(r[14]);
      const gsmTtGap = firstNum(r[15]);
      const m = mathByKey.get(name.toLowerCase());
      if (!name || gsmTestLeak === undefined || gsmTtGap === undefined || !m) continue;
      rows.push({
        model: name,
        score: round((gsmTestLeak + m.testLeak) / 2, 2),
        metrics: {
          ...detailValues('gsm8k', r),
          ...detailValues('math', m.cells),
          gsm8kTestLeak: gsmTestLeak,
          mathTestLeak: m.testLeak,
          gsm8kTrainTestGap: gsmTtGap,
          mathTrainTestGap: m.ttGap,
        },
      });
    }
    if (rows.length !== 31) throw new Error(`benbench: expected 31 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
