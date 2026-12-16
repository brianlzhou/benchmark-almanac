import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 3 compares five schedulers with seven ReflecSched variants. The
// appendix gives the same twelve columns in the same order, with two
// capitalization differences. Only five variants appear in Table 4.
const instances = [
  ...Array.from({ length: 18 }, (_, i) => ['small' + (i + 1), { name: 'Small instance ' + (i + 1), group: 'Small instances' }] as const),
  ...Array.from({ length: 20 }, (_, i) => ['normal' + (i + 1), { name: 'Normal instance ' + (i + 1), group: 'Normal instances' }] as const),
];

const summary = {
  anchor: 'S6.T3', digest: '3e3a8b53e76bfe9355b0', figureDigest: '1fe43d1ad593c171edea',
  transpose: true, model: 1, score: 2, metrics: { avgRank: 3 },
  names: {
    6: 'Qwen3-8B', 7: 'Qwen3-14B', 8: 'Qwen3-32B',
    9: 'DeepSeek-V3 (snapshot unspecified)', 10: 'DeepSeek-V3.2',
    11: 'GPT-4o (snapshot unspecified)', 12: 'GPT-5 nano',
  },
};
function appendix(rows: number[]) {
  return {
    anchor: 'A7.T1', digest: '0a0265d16df0b5e032e1', figureDigest: '0eae7c9aa39f7876b2af',
    transpose: true, model: 1, rows,
    labels: { 'DS-v3': 'DS-V3', 'DS-v3.2': 'DS-V3.2' },
    metrics: Object.fromEntries(instances.map(([key], i) => [key, i + 2])),
  };
}

const baselines = [1, 2, 3, 4, 5];
const withTokens = [6, 7, 8, 9, 11];
const withoutTokens = [10, 12];
export default publishedArxiv({
  benchmark: 'gen-bench-dynamic-scheduling',
  paper: '2508.01724',
  terms: 'Paper and license at https://arxiv.org/abs/2508.01724',
  parts: Object.fromEntries(instances),
  stats: {
    avgRank: { name: 'Average rank', unit: 'score', better: 'lower' },
    smallTokens: { name: 'Small-instance tokens', unit: 'tokens', better: 'lower' },
    normalTokens: { name: 'Normal-instance tokens', unit: 'tokens', better: 'lower' },
  },
  blocks: [
    { ...summary, rows: baselines, supplements: [appendix(baselines)] },
    {
      ...summary, rows: withTokens, harness: 'ReflecSched',
      supplements: [appendix(withTokens), {
        anchor: 'S6.T4', digest: 'a259ee56b7a770189358', figureDigest: '2b83c55b8d113c002ac0',
        model: 0, rows: [6, 5, 4, 3, 2],
        labels: { 'Q3-8b': 'Qwen3-8B', 'Q3-14b': 'Qwen3-14B', 'Q3-32b': 'Qwen3-32B', 'DS-v3': 'DeepSeek-V3' },
        metrics: { normalTokens: [2, 1, 'kilo'], smallTokens: [4, 1, 'kilo'] },
      }],
    },
    { ...summary, rows: withoutTokens, harness: 'ReflecSched', supplements: [appendix(withoutTokens)] },
  ],
});
