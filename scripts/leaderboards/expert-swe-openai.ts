// OpenAI Expert-SWE (Internal): embedded Vega chart in the GPT-5.5 announcement across reasoning efforts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/introducing-gpt-5-5/';

const board: Leaderboard = {
  benchmark: 'expert-swe-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Expert-SWE Vega chart)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'Expert-SWE (Internal)');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const model = String(v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const setting = typeof v.config === 'string' ? v.config.toLowerCase() : undefined;
      const tokens = typeof v.output_tokens === 'number' ? v.output_tokens : undefined;
      rows.push({ model, setting, score: score * 100, tokens });
    }
    if (!rows.length) throw new Error('Expert-SWE rows missing');
    return rows;
  },
};

export default board;
