import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'elt-bench',
  paper: '2504.04808',
  terms: 'Results from Table 4 of arXiv:2504.04808. The paper lists CC BY 4.0.',
  headline:
    'Table 4 gives the percentage of all 203 final data models correctly built across 100 pipelines. The extraction and loading rate measures the share of pipelines that completed the first stage. Costs and steps are averages per task.',
  costPer: 'task',
  aliases: { 'DeepSeek-R1': 'deepseek-r1' },
  harnesses: 'system',
  stats: {
    extractionAndLoadingSuccess: { name: 'Extraction and loading success', unit: '%', better: 'higher' },
    steps: { name: 'Mean steps', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S3.T4',
      digest: 'd51ffea40bcae3c80668',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 1,
      score: 3,
      figureDigest: '4b8aef6741fa0458b56a',
      names: { '11': 'Claude-3.7-Sonnet' },
      cost: 4,
      settings: { '11': 'Extended thinking' },
      harnessNames: {
        '1': 'Spider-Agent',
        '2': 'Spider-Agent',
        '3': 'Spider-Agent',
        '4': 'Spider-Agent',
        '5': 'Spider-Agent',
        '6': 'SWE-Agent',
        '7': 'SWE-Agent',
        '8': 'SWE-Agent',
        '9': 'SWE-Agent',
        '10': 'SWE-Agent',
        '11': 'Spider-Agent',
      },
      metrics: { extractionAndLoadingSuccess: 2, steps: 5 },
    },
  ],
});
