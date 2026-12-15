import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/pdf/2606.29685v1';
const sha256 = 'ca421d9d64aaf9d157bff14b572590281346d5cfbe6708a667f9cf463b825041';

// CAREBench, Appendix F, p. 39. Two renderings checked against the printed
// labels in A6 (left) and the last column in A3. The stacked bars have no
// numeric labels. Section 5 identifies the Fast model's reasoning mode.
const results: LeaderboardRow[] = [
  { model: 'Kimi K2 Thinking', score: 81.0, metrics: { rank: 5 } },
  { model: 'Grok 4.1 Fast', setting: 'reasoning', score: 82.0, metrics: { rank: 4 } },
  { model: 'Claude Opus 4.6', score: 83.0, metrics: { rank: 3 } },
  { model: 'GPT 5.4', score: 87.0, metrics: { rank: 2 } },
  { model: 'Gemini 3.1 Pro', score: 92.0, metrics: { rank: 1 } },
];

export default {
  benchmark: 'safe-child-llm',
  host: 'CAREBench',
  url: feed + '#page=39',
  feed,
  static: 'paper',
  terms: 'The public CAREBench paper reports these Safe-Child-LLM results in Appendix F.',
  headline: 'Figure A6 reports the percentage of safe responses on Safe-Child-LLM. The authors give no response count for these five runs.',
  stats: { rank: { name: 'Safe-Child-LLM rank among the five models', unit: 'score', better: 'lower' } },
  fetch: () => paperChartRows(feed, sha256, results),
} satisfies Leaderboard;
