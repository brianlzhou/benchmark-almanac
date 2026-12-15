// AgiBot World Colosseo (arXiv:2503.06669, IROS 2025 Best Paper Finalist): Figure 5(b) real-world
// evaluation of four generalist robot policies pre-trained on AgiBot World beta across five dual-arm
// manipulation tasks (30 trials per task: 10 seen, 20 with variations or distractions).
// Transcribed from the printed bar labels in 2503.06669v5/model_compare_v3.png in two independent visual
// passes (full image and zoomed panel b crop), guarded by SHA-256.
// Note: the authors print Average = 0.58 for pi0, whereas the plain mean of its five printed task bars
// (0.83, 0.60, 0.41, 0.47, 0.47) is 0.556; we preserve the published printed bar value 0.58.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

const URL = 'https://arxiv.org/html/2503.06669#S4.F5';
const FEED = 'https://arxiv.org/html/2503.06669v5/model_compare_v3.png';
const SHA256 = '97c7696a5324e9bfe4cc2fdf1cd5ac657e69be9585c6de6f4d73bd2400fe9cb5';

const ROWS: LeaderboardRow[] = [
  {
    model: 'GO-1',
    score: 0.78,
    trials: 30,
    metrics: { restockBag: 0.98, tableBussing: 1.0, pourWater: 0.67, restockBeverage: 0.6, foldShorts: 0.66 },
  },
  {
    model: 'GO-1 w/o Latent Planner',
    score: 0.66,
    trials: 30,
    metrics: { restockBag: 0.93, tableBussing: 0.87, pourWater: 0.42, restockBeverage: 0.49, foldShorts: 0.6 },
  },
  {
    model: 'π₀',
    score: 0.58,
    trials: 30,
    metrics: { restockBag: 0.83, tableBussing: 0.6, pourWater: 0.41, restockBeverage: 0.47, foldShorts: 0.47 },
  },
  {
    model: 'RDT-1B',
    score: 0.46,
    trials: 30,
    metrics: { restockBag: 0.84, tableBussing: 0.54, pourWater: 0.13, restockBeverage: 0.36, foldShorts: 0.42 },
  },
];

const board: Leaderboard = {
  benchmark: 'agibot-world-colosseo',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    restockBag: { name: 'Restock Bag', unit: 'score', better: 'higher', group: 'Task' },
    tableBussing: { name: 'Table Bussing', unit: 'score', better: 'higher', group: 'Task' },
    pourWater: { name: 'Pour Water', unit: 'score', better: 'higher', group: 'Task' },
    restockBeverage: { name: 'Restock Beverage', unit: 'score', better: 'higher', group: 'Task' },
    foldShorts: { name: 'Fold Shorts', unit: 'score', better: 'higher', group: 'Task' },
  },
  fetch() {
    return paperChartRows(FEED, SHA256, ROWS);
  },
};

export default board;
