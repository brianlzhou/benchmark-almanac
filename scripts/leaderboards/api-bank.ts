// API-Bank evaluates tool-augmented LLMs on API calling, retrieval, and multi-step planning.
// Reads Table 3 (Main results of different LLMs on the API-Bank evaluation system) from the arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2304.08244';

const board: Leaderboard = {
  benchmark: 'api-bank',
  url: 'https://arxiv.org/abs/2304.08244',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  aliases: {
    'GPT-3 Davinci': 'gpt-3-175b-davinci',
  },
  parts: {
    call: 'Call',
    retrieveCall: 'Retrieve+Call',
    planRetrieveCall: 'Plan+Retrieve+Call',
  },
  stats: {
    rouge: { name: 'Total ROUGE', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Ability' && t[0]?.includes('Retrieve+Call') && t[0]?.includes('Total'));
    if (!table) throw new Error('API-Bank Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const setting = r[0]?.trim() || undefined;
      const model = r[1]?.trim();
      const score = num(r[8]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const call = num(r[2]); if (call !== undefined) metrics.call = call;
      const rc = num(r[4]); if (rc !== undefined) metrics.retrieveCall = rc;
      const prc = num(r[6]); if (prc !== undefined) metrics.planRetrieveCall = prc;
      const rouge = num(r[9]); if (rouge !== undefined) metrics.rouge = rouge;
      rows.push({ model, setting, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    return checked(rows, 6);
  },
};

export default board;
