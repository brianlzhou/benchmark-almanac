// OpenAI Design Tasks (Internal): embedded Vega chart in the GPT-6 Astra announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/gpt-6-astra/';

const board: Leaderboard = {
  benchmark: 'design-tasks-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Design Tasks Vega chart)`,
  terms: OPENAI_TERMS,
  stats: {
    latency: { name: 'Latency', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'Design Tasks (Internal)');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const model = String(v.model_display ?? v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const effort = typeof v.reasoning_effort_display === 'string' ? v.reasoning_effort_display.toLowerCase() : undefined;
      const cost = typeof v.api_cost_usd === 'number' ? v.api_cost_usd : undefined;
      const tokens = typeof v.output_tokens === 'number' ? v.output_tokens : undefined;
      const latency = typeof v.latency_minutes === 'number' ? v.latency_minutes : undefined;
      rows.push({
        model,
        setting: effort,
        score: score * 100,
        cost,
        tokens,
        metrics: latency !== undefined ? { latency } : undefined,
      });
    }
    if (!rows.length) throw new Error('Design Tasks rows missing');
    return rows;
  },
};

export default board;
