import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/DEEP-PolyU/RV-Bench/main/README.md';
const paper = 'https://arxiv.org/abs/2501.11790v5';
const columns = [
  '#',
  'Model',
  'Size',
  'MATH-Sp Acc',
  'MATH-RV Acc',
  'MATH-RV GA@5',
  'MATH-RV CR',
  'MATH-RV OOR',
  'LC-Sp Acc',
  'LC-RV Acc',
  'LC-RV GA@5',
  'LC-RV CR',
  'LC-RV OOR',
  'RV-Bench Acc',
];
const keys = [
  'mathOriginal',
  'math',
  'mathGA',
  'mathComplete',
  'mathOriginalOnly',
  'leetOriginal',
  'leet',
  'leetGA',
  'leetComplete',
  'leetOriginalOnly',
];
const errorTypes = [
  'originalQuestion',
  'originalInference',
  'originalNumerical',
  'rvQuestion',
  'rvInference',
  'rvNumerical',
  'numericalChange',
];
// Table 1 adds 18 models after the README's first 15. Table 5 describes the error composition for five runs.
// arXiv:2501.11790v5, HTML SHA-256 cca779cdac115ee4bda115bb5ab49ae773e356b2d0066d23d6ccee0355a90aa0
const additional: [string, string, number[]][] = [
  ['Llama-3.3-70B-It', '70B', [83.48, 74.43, 52.17, 62.61, 9.57, 60.0, 45.57, 18.26, 22.61, 15.65, 60.0]],
  ['Qwen2.5-7B-It', '7B', [81.74, 71.65, 52.17, 60.0, 8.7, 53.91, 46.78, 20.87, 26.09, 13.04, 59.22]],
  ['Qwen2.5-Math-It', '7B', [87.83, 72.7, 51.3, 62.61, 12.17, 54.78, 37.91, 10.43, 17.39, 14.78, 55.31]],
  ['Qwen2.5-3B-It', '3B', [82.61, 67.65, 43.48, 60.0, 8.7, 43.48, 37.04, 12.17, 19.13, 14.78, 52.35]],
  ['Llama-3.1-70B-It', '70B', [73.04, 62.78, 39.13, 50.43, 9.57, 57.39, 40.35, 14.78, 23.48, 15.65, 51.57]],
  ['Gemma-2-27B-It', '27B', [66.09, 59.13, 34.78, 46.96, 6.09, 43.48, 35.65, 13.04, 17.39, 13.91, 47.39]],
  ['Phi-3-medium-4k-It', '14B', [64.35, 53.04, 24.35, 35.65, 11.3, 50.43, 37.22, 8.7, 19.13, 13.91, 45.13]],
  ['Yi-1.5-Chat', '34B', [64.35, 50.96, 21.74, 31.3, 11.3, 38.26, 33.74, 8.7, 13.04, 13.04, 42.35]],
  ['Phi-3-mini-4k-It', '3.8B', [63.48, 50.26, 26.09, 37.39, 14.78, 41.74, 34.26, 9.57, 16.52, 11.3, 42.26]],
  ['Qwen2.5-7B-Base', '7B', [66.96, 53.22, 25.22, 36.52, 13.04, 48.7, 31.13, 7.83, 12.17, 21.74, 42.18]],
  ['Gemma-2-9B-It', '9B', [65.22, 51.3, 30.43, 36.52, 13.04, 38.26, 29.91, 5.22, 12.17, 13.91, 40.61]],
  ['GPT-3.5 Turbo', '~', [60.0, 48.35, 20.87, 30.43, 11.3, 35.65, 31.48, 9.57, 14.78, 12.17, 39.92]],
  ['Mathstral-7B', '7B', [59.17, 45.22, 19.13, 29.57, 14.78, 35.65, 28.7, 6.96, 12.17, 11.3, 36.96]],
  ['Llama-3.1-8B-It', '8B', [57.39, 46.43, 25.22, 30.43, 16.52, 33.04, 27.13, 6.96, 10.43, 15.65, 36.78]],
  ['DeepSeek-Math-It', '7B', [59.13, 48.17, 18.26, 33.04, 11.3, 29.57, 24.7, 6.09, 7.83, 12.17, 36.44]],
  ['Mixtral-8x7B-It-v0.1', '46.7B', [44.35, 33.22, 11.3, 13.91, 17.39, 41.74, 27.65, 6.09, 9.57, 20.0, 30.44]],
  ['Llama-3.2-3B-It', '3B', [50.43, 36.7, 15.65, 22.61, 14.78, 38.26, 23.83, 5.22, 9.57, 20.0, 30.27]],
  ['Llama-3.1-8B-Base', '8B', [39.13, 24.52, 6.09, 12.17, 17.39, 34.78, 21.57, 5.22, 7.83, 16.52, 23.05]],
];
const errors = new Map<string, { baseline: number[]; shares: number[] }>([
  [
    'DeepSeek-R1',
    {
      baseline: [100.0, 92.52, 85.22, 88.7, 6.09, 80.0, 72.17, 52.17, 57.39, 5.22, 82.35],
      shares: [30.43, 47.83, 21.74, 32.51, 44.33, 23.15, 1.41],
    },
  ],
  [
    'GPT-4o',
    {
      baseline: [83.48, 76.7, 57.39, 63.48, 6.09, 61.74, 50.09, 20.0, 32.17, 13.04, 63.4],
      shares: [20.63, 52.38, 26.98, 22.8, 52.02, 25.18, -1.8],
    },
  ],
  [
    'Qwen2.5-7B-It',
    {
      baseline: [81.74, 71.65, 52.17, 60.0, 8.7, 53.91, 46.78, 20.87, 26.09, 13.04, 59.22],
      shares: [29.41, 44.12, 26.47, 27.08, 47.12, 25.8, -0.67],
    },
  ],
  [
    'GPT-3.5 Turbo',
    {
      baseline: [60.0, 48.35, 20.87, 30.43, 11.3, 35.65, 31.48, 9.57, 14.78, 12.17, 39.92],
      shares: [25.37, 49.68, 24.95, 26.92, 47.85, 25.23, 0.28],
    },
  ],
  [
    'Llama-3.2-3B-It',
    {
      baseline: [50.43, 36.7, 15.65, 22.61, 14.78, 38.26, 23.83, 5.22, 9.57, 20.0, 30.27],
      shares: [31.62, 45.77, 22.61, 31.04, 44.21, 24.75, 2.14],
    },
  ],
]);
const names = new Map([
  ['Gemini-2.0-Pro', 'Gemini 2.0 Pro (snapshot unspecified)'],
  ['Qwen2.5-Math-It', 'Qwen2.5-Math-7B-Instruct'],
  ['Yi-1.5-Chat', 'Yi-1.5-34B-Chat'],
  ['DeepSeek-Math-It', 'DeepSeek-Math-7B-Instruct'],
  ['Mixtral-8x7B-It-v0.1', 'Mixtral-8x7B-Instruct-v0.1'],
]);
function label(raw: string) {
  return names.get(raw) ?? guardFrontierSnapshot(raw.replace(/-It$/i, '-Instruct'));
}
const cells = (row: string) =>
  row
    .trim()
    .slice(1, -1)
    .split('|')
    .map((x) => x.trim().replace(/^\*\*([^*]+)\*\*$/, '$1'));
export function rvRows(readme: string): LeaderboardRow[] {
  const parts = readme.replace(/<!--[\s\S]*?-->/g, '').split(/^## RV-Bench Leaderboard\s*$/m);
  if (parts.length !== 2) throw new Error('RV-Bench: missing or duplicate leaderboard section');
  const section = parts[1].split(/^#{1,3}\s/m)[0];
  const table = section
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('|'));
  if (
    table.length < 17 ||
    table.some((s) => !s.endsWith('|')) ||
    JSON.stringify(cells(table[0])) !== JSON.stringify(columns) ||
    cells(table[1]).length !== columns.length ||
    !cells(table[1]).every((x) => /^:?-{3,}:?$/.test(x))
  )
    throw new Error('RV-Bench: missing rows or changed schema');
  const out: LeaderboardRow[] = [];
  const seen = new Set<string>();
  function append(raw: string, size: string, values: number[], fromPaper = false) {
    const model = label(raw);
    if (!model || !raw || model.includes('*') || !/^(?:~|[1-9]\d*(?:\.\d+)?B)$/.test(size))
      throw new Error('RV-Bench: invalid identity or parameter count');
    if (values.length !== 11 || values.some((x) => !Number.isFinite(x) || x < 0 || x > 100))
      throw new Error('RV-Bench: invalid measurements');
    const key = model.toLowerCase();
    if (seen.has(key)) {
      if (fromPaper) return;
      throw new Error('RV-Bench: duplicate model');
    }
    seen.add(key);
    const metrics: Record<string, number> = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
    const error = errors.get(raw);
    if (error && values.every((v, i) => error.baseline[i] === v))
      errorTypes.forEach((k, i) => (metrics[k] = error.shares[i]));
    out.push({
      model,
      score: values[10],
      metrics,
      ...(size === '~' ? {} : { params: Number(size.slice(0, -1)) }),
      ...(fromPaper ? { link: paper } : {}),
    });
  }
  for (const line of table.slice(2)) {
    const [rank, name, size, ...scores] = cells(line);
    if (!/^[1-9]\d*$/.test(rank) || scores.length !== 11 || !scores.every((x) => /^\d+(?:\.\d+)?$/.test(x)))
      throw new Error('RV-Bench: invalid table row');
    append(name, size, scores.map(Number));
  }
  for (const [name, size, values] of additional) append(name, size, values, true);
  return checkedRows(out, 15, 'RV-Bench');
}
const higher = (name: string) => ({ name, unit: '%', better: 'higher' as const });
const lower = (name: string) => ({ name, unit: '%', better: 'lower' as const });
const share = (name: string) => ({ name, unit: '%', note: 'Share among errors for this model.' });
const board: Leaderboard = {
  benchmark: 'rv-bench',
  url: 'https://github.com/DEEP-PolyU/RV-Bench#rv-bench-leaderboard',
  feed,
  terms:
    'The project publishes a public leaderboard in its GitHub README. Tables 1 and 5 of arXiv:2501.11790v5 supply additional models and error shares.',
  headline:
    'Exact match accuracy covers random-variable questions from MATH and LeetCode. Group accuracy requires five correct variants. The complete ratio requires the original and at least four correct variants. The original-only ratio requires the original and at least four wrong variants. Table 1 supplies models outside the live list.',
  parts: { math: 'MATH-RV', leet: 'LeetCode-RV' },
  stats: {
    mathOriginal: higher('MATH original'),
    mathGA: higher('MATH group accuracy at five'),
    mathComplete: higher('MATH complete ratio'),
    mathOriginalOnly: lower('MATH original-only ratio'),
    leetOriginal: higher('LeetCode original'),
    leetGA: higher('LeetCode group accuracy at five'),
    leetComplete: higher('LeetCode complete ratio'),
    leetOriginalOnly: lower('LeetCode original-only ratio'),
    originalQuestion: share('Original · Question understanding'),
    originalInference: share('Original · Inference logic'),
    originalNumerical: share('Original · Numerical computation'),
    rvQuestion: share('Random variables · Question understanding'),
    rvInference: share('Random variables · Inference logic'),
    rvNumerical: share('Random variables · Numerical computation'),
    numericalChange: {
      name: 'Change in numerical error share',
      unit: 'score',
      note: 'Percentage points relative to the original problems.',
    },
  },
  async fetch() {
    return rvRows(await fetchText(feed));
  },
};
export default board;
