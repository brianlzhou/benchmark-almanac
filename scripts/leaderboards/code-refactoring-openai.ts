// OpenAI Code refactoring tasks: embedded Vega chart in the Codex upgrades announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/introducing-upgrades-to-codex/';

const board: Leaderboard = {
  benchmark: 'code-refactoring-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Code refactoring tasks Vega chart)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const values = chartValues(await openaiSpecs(PAGE), 'Code refactoring tasks');
    const rows: LeaderboardRow[] = [];
    for (const v of values) {
      const raw = String(v.model ?? '').trim();
      const val = typeof v.value === 'number' ? v.value : Number(v.value);
      if (!raw || !Number.isFinite(val)) continue;
      const m = raw.match(/\s*\((low|medium|high|xhigh|max)\)$/i);
      rows.push({
        model: m ? raw.slice(0, m.index).trim() : raw,
        setting: m ? m[1].toLowerCase() : undefined,
        score: val * 100,
      });
    }
    if (!rows.length) throw new Error('Code refactoring tasks rows missing');
    return rows;
  },
};

export default board;
