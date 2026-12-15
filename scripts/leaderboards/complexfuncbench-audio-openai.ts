// OpenAI ComplexFuncBench Audio: embedded Vega chart in the gpt-realtime launch announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/introducing-gpt-realtime/';

const board: Leaderboard = {
  benchmark: 'complexfuncbench-audio-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded ComplexFuncBench Audio Vega chart)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'ComplexFuncBench Audio Function Calling');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const model = String(v.model ?? '').replace(/\s*\n\s*/g, '').trim();
      const score = typeof v.value === 'number' ? v.value : Number(v.value);
      if (model && Number.isFinite(score)) rows.push({ model, score });
    }
    if (!rows.length) throw new Error('ComplexFuncBench Audio rows missing');
    return rows;
  },
};

export default board;
