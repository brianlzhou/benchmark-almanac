// MedBench 3.0 (OpenCompass): March 2025 – Oct 2025 Chinese medical LLM evaluation period (v3, periodId 3).
// Combines the official frontier baseline board (evaluationType=3) and the submitted evaluation board (evaluationType=1).
import type { Leaderboard } from './types.ts';
import { fetchMedBenchPeriod, MEDBENCH_DIM_PARTS } from '../lib/boards/lb-ps-pub-medbench.ts';

const board: Leaderboard = {
  benchmark: 'medbench-opencompass-3',
  url: 'https://medbench.opencompass.org.cn/leaderboard',
  feed: 'https://medbench.opencompass.org.cn/api/v1/base/evaluation/list/v3 (periodId=3, evaluationType=1,3)',
  terms: 'MedBench public leaderboard. https://medbench.opencompass.org.cn/',
  aliases: {
    'Llama-3.3': 'llama-3-3-70b-instruct',
  },
  parts: { ...MEDBENCH_DIM_PARTS },
  async fetch() {
    return fetchMedBenchPeriod('v3', 3, 15);
  },
};

export default board;
