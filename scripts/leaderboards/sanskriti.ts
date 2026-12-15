// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemma-2-2b',
    score: 48.0,
    metrics: { associationPrediction: 53.0, statePrediction: 40.0, generalKnowledge: 20.0, countryPrediction: 81.0 },
  },
  {
    model: 'Qwen2-1.5B-Instruct',
    score: 74.0,
    metrics: { associationPrediction: 75.0, statePrediction: 51.0, generalKnowledge: 82.0, countryPrediction: 90.0 },
  },
  {
    model: 'Llama-3.2-3B-Instruct',
    score: 52.0,
    metrics: { associationPrediction: 43.0, statePrediction: 50.0, generalKnowledge: 79.0, countryPrediction: 36.0 },
  },
  {
    model: 'SmolLM-1.7B-Instruct',
    score: 16.0,
    metrics: { associationPrediction: 18.0, statePrediction: 18.0, generalKnowledge: 16.0, countryPrediction: 13.0 },
  },
  {
    model: 'Navarasa-2.0',
    score: 40.0,
    metrics: { associationPrediction: 26.0, statePrediction: 28.0, generalKnowledge: 56.0, countryPrediction: 50.0 },
  },
  {
    model: 'OpenHathi-7B-Instruct',
    score: 32.0,
    metrics: { associationPrediction: 30.0, statePrediction: 20.0, generalKnowledge: 35.0, countryPrediction: 43.0 },
  },
  {
    model: 'Phi-3-medium-4k-Instruct',
    score: 77.0,
    metrics: { associationPrediction: 71.0, statePrediction: 70.0, generalKnowledge: 85.0, countryPrediction: 84.0 },
  },
  {
    model: 'Mistral-7B-Instruct-v0.3',
    score: 70.0,
    metrics: { associationPrediction: 58.0, statePrediction: 61.0, generalKnowledge: 81.0, countryPrediction: 80.0 },
  },
  {
    model: 'Llama-3.1-70B-Instruct',
    score: 86.0,
    metrics: { associationPrediction: 85.0, statePrediction: 78.0, generalKnowledge: 93.0, countryPrediction: 88.0 },
  },
  {
    model: 'Qwen2.5-72B-Instruct',
    score: 84.0,
    metrics: { associationPrediction: 80.0, statePrediction: 72.0, generalKnowledge: 94.0, countryPrediction: 92.0 },
  },
  {
    model: 'GPT-4o',
    score: 87.0,
    metrics: { associationPrediction: 82.0, statePrediction: 80.0, generalKnowledge: 96.0, countryPrediction: 93.0 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports mean accuracy on the entire SANSKRITI dataset. Table 1 breaks down four question types. The values here express both tables as percentages.',
  parts: {
    associationPrediction: { name: 'Association prediction', unit: '%', better: 'higher' },
    statePrediction: { name: 'State prediction', unit: '%', better: 'higher' },
    generalKnowledge: { name: 'General knowledge', unit: '%', better: 'higher' },
    countryPrediction: { name: 'Country prediction', unit: '%', better: 'higher' },
  },
  benchmark: 'sanskriti',
  terms: 'Results from Tables 1 and 2 on page 7 of arXiv:2506.15355. The authors list CC BY-SA 4.0.',
  url: 'https://arxiv.org/abs/2506.15355',
  feed: 'https://arxiv.org/pdf/2506.15355',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '6ca1f29a49779c4732d543fb3eef49271ebc79813cd3086d72c23b9ba8065a83', rows);
  },
};
export default board;
