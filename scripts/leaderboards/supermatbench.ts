// SuperMatBench (Ant Group and Peking University): materials chemistry QA and Agent scores from the
// Ling-3.1-flash Hugging Face model card benchmark table image, SHA-256 verified.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://huggingface.co/inclusionAI/Ling-3.1-flash';
const IMAGE = 'https://cdn-uploads.huggingface.co/production/uploads/678143d4ddb1f1ce16daca8e/VNCYlkUqCCY-QN-_dAmy0.png';
const SHA256 = '4bb67975dc613864b7729aa60d7d7c34c97d9929f7390b0860f7b049c54f3b44';

const board: Leaderboard = {
  benchmark: 'supermatbench',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (Supermatbench QA and Agent rows, transcribed 2026-12-10)`,
  headline: 'SuperMatBench QA accuracy (%) with SuperMatBench Agent accuracy (%) in parts.',
  terms: 'Public inclusionAI Ling-3.1-flash model card on Hugging Face. Benchmark Almanac credits Ant Group, Peking University, and inclusionAI and links the source.',
  aliases: {
    'Ling-3.1-flash': 'ling-3-1-flash',
    'Deepseek-V4.1-Flash': 'deepseek-v4-1-flash',
    'Kimi K3': 'kimi-k3',
    'GLM 5.3': 'glm-5-3',
  },
  parts: {
    agent: { name: 'Agent', unit: '%', better: 'higher', note: 'Materials science tasks solved with tools.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Ling-3.1-flash', score: 51.23, metrics: { agent: 31.75 } },
      { model: 'Kimi K3', score: 50.62, metrics: { agent: 57.74 } },
      { model: 'Deepseek-V4.1-Flash', score: 43.21, metrics: { agent: 37.25 } },
      { model: 'GLM 5.3', score: 34.57, metrics: { agent: 27.73 } },
    ]);
  },
};

export default board;
