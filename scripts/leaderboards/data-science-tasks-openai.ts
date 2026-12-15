// OpenAI Data Science Tasks (Internal): embedded Vega chart in the GPT-6 Astra announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/gpt-6-astra/';

const board: Leaderboard = {
  benchmark: 'data-science-tasks-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Data Science Tasks Vega chart)`,
  terms: OPENAI_TERMS,
  stats: {
    latency: { name: 'Latency', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'Data Science Tasks (Internal)');
    const byKey = new Map<string, LeaderboardRow>();
    for (const v of values) {
      const model = String(v.model_display ?? v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const effort = typeof v.effort_display === 'string' ? v.effort_display.toLowerCase() : undefined;
      const k = `${model}|${effort ?? ''}`;
      const existing = byKey.get(k);
      const cost = typeof v.api_cost_usd === 'number' ? v.api_cost_usd : existing?.cost;
      const tokens = typeof v.output_tokens === 'number' ? v.output_tokens : existing?.tokens;
      const latency = typeof v.latency_minutes === 'number' ? v.latency_minutes : existing?.metrics?.latency;
      byKey.set(k, {
        model,
        setting: effort,
        score: score * 100,
        cost,
        tokens,
        metrics: latency !== undefined ? { latency } : undefined,
      });
    }
    const rows = [...byKey.values()];
    if (!rows.length) throw new Error('Data Science Tasks rows missing');
    return rows;
  },
};

export default board;
