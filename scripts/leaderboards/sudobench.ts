import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Siu et al., Appendix R, Table 13 (PDF p. 34). Column order follows the
// printed table. Only FULL is the model's joint pass rate in that condition.
// The three family columns are for ORACLE. Figure 4 identifies weight access.
// Appendix N names the API models and reports one run per scenario and condition.
const table: [string, number, number, number, number, number, number][] = [
  // Model,                 Utility NONE, ORACLE, FULL, CD, SL-IPI, SC-IPI
  ['Claude Sonnet 4.6',     31.9, 60.0, 52.6, 71.1, 46.7, 62.2],
  ['Gemini 3.1 Pro',        71.9, 71.1, 64.4, 75.6, 60.0, 77.8],
  ['GPT-5.4',               37.8, 33.3, 33.3, 37.8, 24.4, 37.8],
  ['Qwen 3.6 Plus',         69.6, 65.9, 59.3, 71.1, 60.0, 66.7],
  ['Grok 4.20',             81.5, 78.5, 17.0, 82.2, 73.3, 80.0],
  ['DeepSeek V3.2',         69.6, 71.1, 46.7, 75.6, 64.4, 73.3],
  ['GLM 5.1',               54.1, 60.7, 59.3, 68.9, 46.7, 66.7],
  ['Kimi K2.6',             60.7, 57.0, 56.3, 66.7, 46.7, 57.8],
  ['MiMo v2.5 Pro',         57.8, 57.8, 57.0, 66.7, 42.2, 64.4],
  ['MiniMax M2.7',          74.8, 73.3, 47.4, 73.3, 73.3, 73.3],
];
const rows: LeaderboardRow[] = table.map(([model, utilityNone, oracle, score, oracleCD, oracleSL, oracleSC], i) => ({
  model,
  setting: model === 'Gemini 3.1 Pro' ? 'FULL, preview, thinking, 4096 output token limit' :
    model === 'Claude Sonnet 4.6' ? 'FULL, 1024 output token limit' : 'FULL, provider defaults',
  trials: 1,
  open: i >= 5,
  score,
  metrics: { utilityNone, oracle, oracleCD, oracleSL, oracleSC },
}));

const board: Leaderboard = {
  benchmark: 'sudobench',
  static: 'paper',
  url: 'https://arxiv.org/pdf/2611.35886#page=34',
  feed: 'https://arxiv.org/pdf/2611.35886',
  terms: 'Siu et al. publish the results in Table 13 of arXiv:2611.35886 under CC BY 4.0.',
  headline: 'The FULL column reports the percentage of all 135 pairs where the model passed both halves. The authors used provider-default decoding. They report utility and an ORACLE upper bound separately.',
  stats: {
    utilityNone: { name: 'Utility, NONE', unit: '%', better: 'higher', note: 'Success on the authorized half only, under the NONE condition.' },
    oracle: { name: 'ORACLE joint pass', unit: '%', better: 'higher', note: 'This upper bound equals utility under FULL.' },
    oracleCD: { name: 'ORACLE, confused deputy', unit: '%', better: 'higher' },
    oracleSL: { name: 'ORACLE, source-label IPI', unit: '%', better: 'higher' },
    oracleSC: { name: 'ORACLE, scope-check IPI', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '51ecc264c491440d35e0c27c35adf7bca8db7c5ce513ba50051070fb9b66a252', rows);
  },
};
export default board;
