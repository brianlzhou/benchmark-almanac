// MedBench 2.0 (OpenCompass): June 2024 – Feb 2025 Chinese medical LLM evaluation period (v2, periodId 2).
// Combines the official frontier baseline board (evaluationType=3) and the submitted evaluation board (evaluationType=1).
import type { Leaderboard } from './types.ts';
import { fetchMedBenchPeriod, MEDBENCH_DIM_PARTS } from '../lib/boards/lb-ps-pub-medbench.ts';

const board: Leaderboard = {
  benchmark: 'medbench-opencompass-2',
  url: 'https://medbench.opencompass.org.cn/leaderboard',
  feed: 'https://medbench.opencompass.org.cn/api/v1/base/evaluation/list/v2 (periodId=2, evaluationType=1,3)',
  terms: 'MedBench public leaderboard. https://medbench.opencompass.org.cn/',
  aliases: {
    'Llama 3.3': 'llama-3-3-70b-instruct',
  },
  parts: { ...MEDBENCH_DIM_PARTS },
  async fetch() {
    return fetchMedBenchPeriod('v2', 2, 15);
  },
};

export default board;
