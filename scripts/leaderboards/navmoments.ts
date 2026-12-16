import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 4 prints the authors’ mean over all six real-footage tasks. Table S12
// lists both settings for more variants. Do not calculate missing means.
const scores = {
  anchor: 'S4.T4', digest: '2d538ca4b78f163b3454', figureDigest: '7558021087faec91bad6',
  model: 0, score: 1,
  metrics: { scoreChange: 2, median: 3, latencyChange: 4, maximum: 5 },
};
const tasks = {
  anchor: 'S7.T12', digest: 'c839e4e3382afce00155', figureDigest: '163e3f06e664df35272a',
  model: 0,
  metrics: { draw: 1, drawSim: 2, judge: 3, judgeSim: 4, frontiers: 5, frontiersSim: 6,
    goal: 7, goalSim: 8, step: 9, stepSim: 10, plan: 11, planSim: 12 },
};
export default publishedArxiv({
  benchmark: 'navmoments',
  paper: '2612.25045',
  terms: 'The authors publish scores in Table 4 and task details in Tables S3, S9 and S12 on arXiv.',
  headline: 'Table 4 gives the mean across six tasks on real footage. Simulated tasks have separate scores. Cost and writing time are estimates per answer.',
  parts: {
    draw: { name: 'Draw a path', group: 'Real footage', unit: '%' },
    judge: { name: 'Judge a path', group: 'Real footage', unit: '%' },
    frontiers: { name: 'Visual frontiers, F1', group: 'Real footage', unit: '%' },
    goal: { name: 'Frontier to goal', group: 'Real footage', unit: '%' },
    step: { name: 'Which step', group: 'Real footage', unit: '%' },
    plan: { name: 'Left the plan, balanced accuracy', group: 'Real footage', unit: '%' },
    drawSim: { name: 'Draw a path', group: 'Simulation', unit: '%' },
    judgeSim: { name: 'Judge a path', group: 'Simulation', unit: '%' },
    frontiersSim: { name: 'Visual frontiers, F1', group: 'Simulation', unit: '%' },
    goalSim: { name: 'Frontier to goal', group: 'Simulation', unit: '%' },
    stepSim: { name: 'Which step', group: 'Simulation', unit: '%' },
    planSim: { name: 'Left the plan, balanced accuracy', group: 'Simulation', unit: '%' },
  },
  stats: {
    scoreChange: { name: 'Score change from xhigh in points', unit: 'score', better: 'higher' },
    median: { name: 'Estimated median writing time', unit: 'seconds', better: 'lower' },
    latencyChange: { name: 'Percent change in writing time from xhigh', unit: 'score', better: 'lower', note: 'Relative change in percent, with negative values for faster answers.' },
    maximum: { name: 'Estimated time for the slowest task', unit: 'seconds', better: 'lower' },
    inputPrice: { name: 'Input list price', unit: 'usd-per-mtok' },
    outputPrice: { name: 'Output list price', unit: 'usd-per-mtok' },
    speed: { name: 'Median output speed', unit: 'tokens/s', better: 'higher' },
    drawTokens: { name: 'Median output tokens for drawing a path', unit: 'tokens' },
    judgeTokens: { name: 'Median output tokens for judging a path', unit: 'tokens' },
    frontierTokens: { name: 'Median output tokens for visual frontiers', unit: 'tokens' },
    goalTokens: { name: 'Median output tokens for frontier to goal', unit: 'tokens' },
    stepTokens: { name: 'Median output tokens for step identification', unit: 'tokens' },
    planTokens: { name: 'Median output tokens for plan departure', unit: 'tokens' },
    unparseable: { name: 'Unparseable replies', unit: 'count', better: 'lower', note: 'Counts both real and simulated questions. These count as wrong.' },
    failed: { name: 'Failed requests', unit: 'count', better: 'lower', note: 'Counts both real and simulated questions. The authors exclude these requests.' },
  },
  blocks: [
    {
      ...scores, rows: [3, 7, 11, 16, 17, 19, 20], cost: [6, 0.01],
      names: { 3: 'GPT-6 Astra', 7: 'GPT-6.1 Sol', 11: 'Claude Opus 5.5', 16: 'Claude Fable 5.2',
        17: 'Gemini 4 Argon', 19: 'Qwen3.8 Flash Next', 20: 'Qwen3-VL-235B-A22B' },
      settings: { 3: 'xhigh', 7: 'xhigh', 11: 'xhigh', 16: 'xhigh', 17: 'high', 19: 'max' },
      weightRows: { 19: true, 20: true },
      supplements: [
        { ...tasks, rows: [7, 11, 21, 17, 30, 33, 35] },
        { anchor: 'S5.T3', digest: '6a7f95fd040d46dffb4c', figureDigest: '1c6c39be2b2df70a8259',
          rows: [1, 2, 5, 4, 8, 11, 13], model: 0, metrics: { unparseable: 4, failed: 5 } },
        { anchor: 'S7.T9', digest: '72be6fdb95c789098a5e', figureDigest: 'c68ea820ecabbbc8fe89',
          rows: [1, 2, 5, 4, 8, 11, 13], model: 0,
          metrics: { inputPrice: 1, outputPrice: 2, speed: 3, drawTokens: 4, judgeTokens: 5, frontierTokens: 6,
            goalTokens: 7, stepTokens: 8, planTokens: 9 } },
      ],
    },
    {
      ...scores, rows: [4, 5, 6, 8, 9, 10, 12, 13, 14], cost: [6, 0.01],
      names: { 4: 'GPT-6 Astra', 5: 'GPT-6 Astra', 6: 'GPT-6 Astra',
        8: 'GPT-6.1 Sol', 9: 'GPT-6.1 Sol', 10: 'GPT-6.1 Sol',
        12: 'Claude Opus 5.5', 13: 'Claude Opus 5.5', 14: 'Claude Opus 5.5' },
      settings: { 4: 'high', 5: 'medium', 6: 'low', 8: 'high', 9: 'medium', 10: 'low',
        12: 'high', 13: 'medium', 14: 'low' },
      supplements: [{ ...tasks, rows: [6, 5, 4, 10, 9, 8, 20, 19, 18] }],
    },
  ],
});
