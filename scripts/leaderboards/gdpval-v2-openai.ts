// OpenAI GDPval v2 (Internal): embedded Vega chart in the GPT-6.2 Astra and Sol announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/introducing-gpt-6-2-astra-sol/';

const board: Leaderboard = {
  benchmark: 'gdpval-v2-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded GDPval v2 Vega chart)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'GDPval v2 (Internal)');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const model = String(v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const setting = typeof v.effortLabel === 'string' ? v.effortLabel.toLowerCase() : undefined;
      const tokens = typeof v.outputTokens === 'number' ? v.outputTokens : undefined;
      rows.push({ model, setting, score: score * 100, tokens });
    }
    if (!rows.length) throw new Error('GDPval v2 rows missing');
    return rows;
  },
};

export default board;
