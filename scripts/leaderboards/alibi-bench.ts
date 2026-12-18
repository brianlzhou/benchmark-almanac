import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// The project page lists 15 models. Table S3 adds eight under the same protocol.
// Rows 2, 4 and 5 are a human subset and two constant answers.
export default publishedArxiv({
  benchmark: 'alibi-bench',
  paper: '2612.13455v1',
  terms: 'Kei Katsumata and colleagues publish Table S3 under the arXiv.org perpetual non-exclusive license.',
  headline: 'GAcc@0.5 requires one match per target at 50% overlap and no extra predictions. Queries without a target require an empty answer.',
  stats: {
    gacc75: { name: 'GAcc@0.75', unit: '%', better: 'higher', note: 'The same query test at 75% overlap.' },
    meanIou: { name: 'Mean temporal IoU', unit: '%', better: 'higher', note: 'Mean interval overlap on queries with a target.' },
    f1At50: { name: 'F1@0.5', unit: '%', better: 'higher', note: 'Interval F1 at 50% overlap on queries with a target.' },
    f1At75: { name: 'F1@0.75', unit: '%', better: 'higher', note: 'Interval F1 at 75% overlap on queries with a target.' },
    violations: { name: 'Window violations', unit: '%', better: 'lower',
      note: 'Share of predicted intervals outside the event window on queries that require full containment.' },
  },
  blocks: [{
    anchor: 'A2.T3', digest: '00007fc76f80f93d08fb', figureDigest: '92bb08e0dcfb2abcf760',
    rows: [7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31],
    model: 0, setting: 2, score: 3, metrics: { gacc75: 4, meanIou: 5, f1At50: 6, f1At75: 7, violations: 8 },
    names: {
      7: 'Claude Fable 5.2', 8: 'Claude Opus 5.5', 9: 'GPT-6 Astra', 10: 'GPT-6.1 Sol',
      12: 'Qwen3.5-122B-A10B', 13: 'Qwen3.5-9B', 14: 'Qwen3.5-4B',
      15: 'Qwen3-VL-32B', 16: 'Qwen3-VL-8B', 17: 'Qwen3-VL-4B',
      18: 'InternVL3.5-38B', 19: 'InternVL3.5-8B', 20: 'InternVL3-14B', 21: 'InternVL3-8B',
      22: 'Gemma-4-12B', 23: 'LLaVA-Video-72B', 24: 'Eagle2.5-8B',
      26: 'TimeLens2-8B', 27: 'TimeLens-8B', 28: 'CycleGRPO-OMTG-4B', 29: 'Time-R1-7B', 30: 'UniVTG', 31: 'VideoChat-R1.5-7B',
    },
    settings: {
      18: '64 frames', 19: '64 frames', 20: '64 frames', 21: '64 frames', 22: '64 frames', 23: '64 frames',
      29: '512 frames', 31: '512 frames',
    },
    parameterCounts: {
      12: 122, 13: 9, 14: 4, 15: 32, 16: 8, 17: 4, 18: 38, 19: 8, 20: 14, 21: 8, 22: 12, 23: 72, 24: 8,
      26: 8, 27: 8, 28: 4, 29: 7, 30: 0.164, 31: 7,
    },
    weightRows: {
      7: false, 8: false, 9: false, 10: false, 12: true, 13: true, 14: true, 15: true, 16: true, 17: true,
      18: true, 19: true, 20: true, 21: true, 22: true, 23: true, 24: true,
    },
  }],
});
