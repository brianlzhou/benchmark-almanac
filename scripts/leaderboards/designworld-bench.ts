// DesignWorld-Bench tests whether computer-use agents can rebuild layered graphic designs in 14 apps.
// Reads the official scores config from the perpetual-research/designworld-bench Hugging Face dataset.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://datasets-server.huggingface.co/rows?dataset=perpetual-research%2Fdesignworld-bench&config=scores&split=results&offset=0&length=100';

interface ScoreRow {
  model: string;
  effort?: string | null;
  protocol?: string | null;
  screenshots_in_context?: number | null;
  time_limit_min?: number | null;
  score: number;
  ci_low?: number | null;
  ci_high?: number | null;
  attempts?: number | null;
}

const board: Leaderboard = {
  benchmark: 'designworld-bench',
  url: 'https://huggingface.co/datasets/perpetual-research/designworld-bench',
  feed: FEED,
  terms: 'Published in the perpetual-research/designworld-bench dataset under NOTICE.md at https://huggingface.co/datasets/perpetual-research/designworld-bench/blob/main/NOTICE.md.',
  aliases: {
    'DesignWorld-35B base (Qwen3.6-35B-A3B)': 'qwen-3-6-35b-a3b',
  },
  stats: {
    timeLimitMinutes: { name: 'Configured time limit', unit: 'minutes' },
  },
  async fetch() {
    const data = await fetchJson<{ rows: { row: ScoreRow }[] }>(FEED);
    if (!Array.isArray(data?.rows)) throw new Error('DesignWorld-Bench rows missing');
    const rows: LeaderboardRow[] = data.rows.map(({ row: r }) => {
      const proto = r.protocol === 'frontier'
        ? `${r.effort ?? 'default'} effort, 4 screenshots, 60 min`
        : `${r.effort ?? 'default'}, ${r.screenshots_in_context ?? 200} screenshots, ${r.time_limit_min ?? 30} min`;
      return {
        model: r.model,
        score: r.score,
        setting: proto,
        ...(typeof r.time_limit_min === 'number' ? { metrics: { timeLimitMinutes: r.time_limit_min } } : {}),
        ...(typeof r.ci_low === 'number' && typeof r.ci_high === 'number' ? { low: r.ci_low, high: r.ci_high } : {}),
        ...(typeof r.attempts === 'number' && r.attempts > 0 ? { trials: r.attempts } : {}),
      };
    });
    return checked(rows, 28);
  },
};

export default board;
