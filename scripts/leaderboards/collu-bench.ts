import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'collu-bench',
  paper: '2410.09997',
  terms: 'Results from Table 2, Table 4 of arXiv:2410.09997. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Tables 2 and 4 give accuracy for locating the first hallucinated token. The all-in-one split uses five-fold cross-validation across all datasets and models. The other columns train a separate predictor per dataset.',
  stats: {
    mBPPSeparateTraining: { name: 'MBPP, separate training', unit: '%', better: 'higher' },
    humanEvalSeparateTraining: { name: 'HumanEval, separate training', unit: '%', better: 'higher' },
    humanEvalJavaSeparateTraining: { name: 'HumanEval-Java, separate training', unit: '%', better: 'higher' },
    defects4JSeparateTraining: { name: 'Defects4J, separate training', unit: '%', better: 'higher' },
    sWEBenchSeparateTraining: { name: 'SWE-bench, separate training', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '967be27031b89d02132d',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: 'c43b7eb8038fc5d86bae',
      setting: 'All-in-one, per token',
      metrics: {
        mBPPSeparateTraining: 2,
        humanEvalSeparateTraining: 3,
        humanEvalJavaSeparateTraining: 4,
        defects4JSeparateTraining: 5,
        sWEBenchSeparateTraining: 6,
      },
    },
    {
      anchor: 'S5.T4',
      digest: '3115c2e35bb5daec78d9',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 1,
      figureDigest: 'bd5cc4e1e95d130d4788',
      setting: 'All-in-one, per sample',
      metrics: {
        mBPPSeparateTraining: 2,
        humanEvalSeparateTraining: 3,
        humanEvalJavaSeparateTraining: 4,
        defects4JSeparateTraining: 5,
        sWEBenchSeparateTraining: 6,
      },
    },
  ],
});
