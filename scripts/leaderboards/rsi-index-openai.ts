// OpenAI RSI Index: embedded Vega chart in the GPT-5.6 announcement, combining latency, cost and token series.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/gpt-5-6/';

const board: Leaderboard = {
  benchmark: 'rsi-index-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded RSI Index Vega chart)`,
  terms: OPENAI_TERMS,
  stats: {
    latency: { name: 'Latency', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'RSI Index');
    const byKey = new Map<string, LeaderboardRow>();
    for (const v of values) {
      const model = String(v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const setting = typeof v.juice_level === 'string' ? v.juice_level.toLowerCase() : undefined;
      const k = `${model}|${setting ?? ''}`;
      const row = byKey.get(k) ?? { model, setting, score: score * 100 };
      const xVal = typeof v.x_value === 'number' ? v.x_value : undefined;
      if (v.x_metric === 'api_cost_usd' && xVal !== undefined) row.cost = xVal;
      else if (v.x_metric === 'output_tokens' && xVal !== undefined) row.tokens = xVal;
      else if (v.x_metric === 'latency_s' && xVal !== undefined) row.metrics = { ...(row.metrics ?? {}), latency: xVal };
      byKey.set(k, row);
    }
    const rows = [...byKey.values()];
    if (!rows.length) throw new Error('RSI Index rows missing');
    return rows;
  },
};

export default board;
