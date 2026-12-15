import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.26130';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Claude Haiku 4.5': 'claude-haiku-4-5',
  'Claude Sonnet 4.6': 'claude-sonnet-4-6',
  'Mistral Large 3': 'mistral-large-3',
  'Llama 3.3 70B': 'llama-3-3-70b-instruct',
};

export default {
  benchmark: 'swe-prbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SWE-PRBench (arXiv:2603.26130, Table 8), licensed under CC BY 4.0.',
  parts: {
    config_a: { name: 'Config A Composite Score', group: 'Configs', unit: '%', better: 'higher' },
    config_b: { name: 'Config B Composite Score', group: 'Configs', unit: '%', better: 'higher' },
    config_c: { name: 'Config C Composite Score', group: 'Configs', unit: '%', better: 'higher' },
  },
  stats: {
    dr_a: { name: 'Detection Rate Config A', unit: '%', better: 'higher' },
    fpr_avg: { name: 'Average False Positive Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Mean difficulty-weighted composite score (%) across context configurations A, B, and C on the 100-PR SWE-PRBench sample from Table 8 of arXiv:2603.26130, scaled from 0 to 1 proportions to percentages. Higher is better. Undated DeepSeek V3, GPT-4o, GPT-4o-mini, and Mistral Small remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 8:\s*SWE-PRBench leaderboard/i.test(t.caption) &&
        t.rows.some((r) => /Claude Haiku 4\.5/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('swe-prbench: Table 8 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').replace(/[†‡§]+/g, '').trim();
      if (!raw || /^(Model|1 parse|30 judge)/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [sA, sB, sC, sBar, drA, fprAvg] = nums;
      const model = KNOWN[raw]
        ? raw
        : raw === 'Mistral Small'
          ? 'Mistral Small (version unspecified)'
          : guardSnapshot(raw);
      rows.push({
        model,
        score: round(sBar * 100, 1),
        metrics: {
          config_a: round(sA * 100, 1),
          config_b: round(sB * 100, 1),
          config_c: round(sC * 100, 1),
          dr_a: round(drA * 100, 1),
          fpr_avg: round(fprAvg * 100, 1),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`swe-prbench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
