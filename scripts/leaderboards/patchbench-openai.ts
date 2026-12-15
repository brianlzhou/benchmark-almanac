// OpenAI PatchBench (Internal): embedded Vega chart in the GPT-6.2 Astra and Sol announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/introducing-gpt-6-2-astra-sol/';

const board: Leaderboard = {
  benchmark: 'patchbench-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded PatchBench Vega chart)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'PatchBench');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const model = String(v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      const setting = typeof v.effortLabel === 'string' ? v.effortLabel.toLowerCase() : undefined;
      const cost = typeof v.cost === 'number' ? v.cost : undefined;
      rows.push({ model, setting, score: score * 100, cost });
    }
    if (!rows.length) throw new Error('PatchBench rows missing');
    return rows;
  },
};

export default board;
