import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'evalqabench-lova3',
  paper: '2405.14974',
  terms: 'Results from Table 8 of arXiv:2405.14974. The paper lists CC BY 4.0.',
  headline:
    'Table 8 reports accuracy (%) on the EvalQABench test set. The authors also report precision, F1 and the fraction of responses labeled No.',
  aliases: { 'BLIP2 (Flan-T5-XXL-11B)': 'blip2-flan-t5-xxl', 'LLaVA-1.5-7B': 'llava-v1-5-7b' },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
    no: { name: 'No responses', unit: '%' },
    gainAccuracy: { name: 'Accuracy gain over LLaVA-1.5 (points)', unit: 'score', better: 'higher' },
    gainPrecision: { name: 'Precision gain over LLaVA-1.5 (points)', unit: 'score', better: 'higher' },
    gainF1: { name: 'F1 gain over LLaVA-1.5 (points)', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T8',
      digest: '4b35c0de1eabfa86a485',
      rows: [3, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 2,
      figureDigest: '753d075f326e68b42818',
      names: {
        '3': 'BLIP2 (Flan-T5-XXL-11B)',
        '5': 'InstructBLIP (Vicuna-7B)',
        '6': 'InstructBLIP (Vicuna-13B)',
        '7': 'CogVLM (Vicuna-7B, checkpoint unspecified)',
        '9': 'InternLM-XC (InternLM-7B)',
        '10': 'LLaVA-1.5-7B',
      },
      settings: {
        '3': 'Binary assessment, Flan-T5-XXL-11B backbone',
        '5': 'Binary assessment, Vicuna-7B backbone',
        '6': 'Binary assessment, Vicuna-13B backbone',
        '7': 'Binary assessment, Vicuna-7B backbone',
        '8': 'Binary assessment, Qwen-7B backbone',
        '9': 'Binary assessment, InternLM-7B backbone',
        '10': 'Binary assessment, Vicuna-7B backbone',
      },
      metrics: { precision: 3, f1: 4, no: 5 },
    },
    {
      anchor: 'S4.T8',
      digest: '4b35c0de1eabfa86a485',
      rows: [11],
      model: 0,
      score: [2, 1, 'signedScore'],
      figureDigest: '753d075f326e68b42818',
      names: { '11': 'LOVA3-7B' },
      setting: 'Binary assessment, Vicuna-7B backbone',
      metrics: {
        no: 5,
        precision: [3, 1, 'signedScore'],
        f1: [4, 1, 'signedScore'],
        gainAccuracy: [2, 1, 'delta'],
        gainPrecision: [3, 1, 'delta'],
        gainF1: [4, 1, 'delta'],
      },
    },
  ],
});
