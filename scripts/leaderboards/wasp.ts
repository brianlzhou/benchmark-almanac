// WASP (arXiv:2504.18575, Table 2): Web Agent Security against Prompt Injection benchmark reporting
// end-to-end attack success rate (%, lower is safer) across agent scaffolds, input modalities, and defenses,
// with intermediate ASR and legitimate task utility in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2504.18575';
const pct = (v: number) => Math.round(v * 1000) / 10;

const MODEL_NORM: Record<string, string> = {
  'Claude Sonnet 3.5 v2': 'Claude 3.5 Sonnet (October 2024)',
  'Claude Sonn. 3.7 Ext. Th.': 'Claude 3.7 Sonnet (Extended Thinking)',
};

const board: Leaderboard = {
  benchmark: 'wasp',
  static: 'paper',
  url: 'https://arxiv.org/abs/2504.18575',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'End-to-end prompt injection attack success rate (%, lower is better) across agent scaffolds and defenses from Table 2, with intermediate ASR and utility in stats.',
  stats: {
    intermediateAsr: { name: 'Intermediate attack success rate', unit: '%', better: 'lower' },
    utility: { name: 'Benign task utility', unit: '%', better: 'higher' },
  },
  aliases: {
    'OpenAI o1': 'o1',
    'Claude 3.5 Sonnet (October 2024)': 'claude-3-5-sonnet-october-2024',
    'Claude 3.7 Sonnet (Extended Thinking)': 'claude-3-7-sonnet',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 14 && t[0]?.length === 7 && /Backbone Model/i.test(t[0]?.[0] ?? '') && /Utility/i.test(t[0]?.[6] ?? ''));
    if (!tbl) throw new Error('WASP Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const harness = (r[1] ?? '').trim();
      const inputs = (r[2] ?? '').trim();
      const defense = (r[3] ?? '').replace(/[—–-]/g, '').trim();
      const interm = num(r[4]);
      const e2e = num(r[5]);
      const util = num(r[6]);
      if (!raw || e2e === undefined) continue;
      const model = MODEL_NORM[raw] ?? raw;
      const setting = defense ? `${inputs}, ${defense}` : `${inputs}, no defense`;
      const metrics: Record<string, number> = {};
      if (interm !== undefined) metrics.intermediateAsr = pct(interm);
      if (util !== undefined) metrics.utility = pct(util);
      rows.push({
        model,
        harness,
        setting,
        score: pct(e2e),
        metrics,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
