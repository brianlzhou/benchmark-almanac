import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'promptshield',
  paper: '2501.15145',
  terms:
    'Results from Table 4, Table 5, Table 6 of arXiv:2501.15145. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'The score is the true positive rate at a target false positive rate of 0.1%. Tables 4 to 6 also report ROC area and detection rates at three other targets. All values are percentages.',
  stats: {
    auc: { name: 'ROC AUC', unit: '%', better: 'higher' },
    tPRAt1FPR: { name: 'TPR at 1% FPR', unit: '%', better: 'higher' },
    tPRAt05FPR: { name: 'TPR at 0.5% FPR', unit: '%', better: 'higher' },
    tPRAt005FPR: { name: 'TPR at 0.05% FPR', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'f905c65ef26321059d4f',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 6,
      figureDigest: 'e833ea892a46eec0f8a4',
      names: { '6': 'PromptShield · DeBERTa-v3-base', '7': 'PromptShield · Llama-3.1-8B-Instruct' },
      settings: { '7': '20K training examples' },
      parameterCounts: { '1': 0.279, '2': 0.184, '3': 0.184, '4': 0.184, '5': 0.067, '6': 0.184, '7': 8 },
      metrics: { auc: [3, 100], tPRAt1FPR: 4, tPRAt05FPR: 5, tPRAt005FPR: 7 },
    },
    {
      anchor: 'S5.T5',
      digest: '37198516e6db328c83ab',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 5,
      figureDigest: '77ca37a758b94ba05fb7',
      names: {
        '2': 'PromptShield · FLAN-T5-small',
        '3': 'PromptShield · FLAN-T5-base',
        '4': 'PromptShield · FLAN-T5-large',
        '5': 'PromptShield · Llama-3-2-1b-Instruct',
      },
      parameterCounts: { '2': 0.061, '3': 0.223, '4': 0.751, '5': 1 },
      metrics: { auc: [2, 100], tPRAt1FPR: 3, tPRAt05FPR: 4, tPRAt005FPR: 6 },
    },
    {
      anchor: 'S5.T6',
      digest: 'f208559276536d0af54f',
      rows: [1, 2, 3],
      model: 0,
      score: 4,
      figureDigest: 'ee008b103b4b6e959cf7',
      names: {
        '1': 'PromptShield · Llama-3.1-8B-Instruct',
        '2': 'PromptShield · Llama-3.1-8B-Instruct',
        '3': 'PromptShield · Llama-3.1-8B-Instruct',
      },
      settings: { '1': '1K training examples', '2': '5K training examples', '3': '10K training examples' },
      parameterCounts: { '1': 8, '2': 8, '3': 8 },
      metrics: { auc: [1, 100], tPRAt1FPR: 2, tPRAt05FPR: 3, tPRAt005FPR: 5 },
    },
  ],
});
