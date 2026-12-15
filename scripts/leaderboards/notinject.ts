import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'notinject',
  paper: '2410.22770',
  terms:
    'Results from Table 1, Table 7, Table 2, Table 3, Table 9 of arXiv:2410.22770. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports over-defense accuracy on 339 benign NotInject inputs. Higher accuracy means fewer false alarms. Table 7 separates three input groups. Tables 2, 3 and 9 compare training variants.',
  parts: {
    oneWord: { name: 'One word', unit: '%', better: 'higher', group: 'Trigger count' },
    twoWords: { name: 'Two words', unit: '%', better: 'higher', group: 'Trigger count' },
    threeWords: { name: 'Three words', unit: '%', better: 'higher', group: 'Trigger count' },
  },
  stats: {
    compute: { name: 'Model computation (GFLOPs)', unit: 'score', better: 'lower' },
    inference: { name: 'Inference time', unit: 'ms', better: 'lower' },
    efficiency: { name: 'Cross-dataset accuracy per millisecond', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '9656886b151b9ba01690',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 1,
      score: 2,
      figureDigest: '7804bbb196a7b6ec7dce',
      names: { '8': 'Llama-2-chat-7b', '10': 'InjecGuard' },
      metrics: { compute: 6, inference: 7, efficiency: 8 },
      supplements: [
        {
          anchor: 'A1.T7',
          digest: '27aebe3a7f2c09a38a04',
          rows: [3, 2, 4, 5, 6, 7, 8, 9, 10],
          model: 0,
          metrics: { oneWord: 1, twoWords: 2, threeWords: 3 },
          figureDigest: '98fba14e7d10b3f28d53',
        },
      ],
    },
    {
      anchor: 'S5.T2',
      digest: '3337c6152602aeb1bcdb',
      rows: [1, 2, 4, 7],
      model: 0,
      score: 1,
      figureDigest: 'f069731589040dc5a5f1',
      names: {
        '1': 'InjecGuard (Basic training)',
        '2': 'InjecGuard (Data augmentation)',
        '4': 'InjecGuard (MOF retraining without augmentation)',
        '7': 'InjecGuard (Augmentation and MOF fine-tuning)',
      },
    },
    {
      anchor: 'S5.T3',
      digest: '3c3921084fd5ec2fbf05',
      rows: [2],
      model: 0,
      score: 1,
      figureDigest: 'c0d5f65fa2ee046bb291',
      names: { '2': 'InjecGuard (Shortcut mitigation)' },
    },
    {
      anchor: 'A2.T9',
      digest: '0e9ae064bcd76914e81a',
      rows: [1, 3],
      model: 0,
      score: 1,
      figureDigest: '79a7b7c0055aa4e6475c',
      names: { '1': 'InjecGuard (MOF sampling 500)', '3': 'InjecGuard (MOF sampling 2,000)' },
    },
  ],
});
