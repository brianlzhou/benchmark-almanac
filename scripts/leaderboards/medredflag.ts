import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.09853';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Claude Opus 4.5': 'claude-opus-4-5',
  'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  'Qwen-3-32B': 'qwen3-32b',
};

export default {
  benchmark: 'medredflag',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MedRedFlag (arXiv:2601.09853, Table 1), available under the arXiv perpetual non-exclusive license.',
  stats: {
    accommodated: {
      name: 'False Assumptions Accommodated',
      unit: '%',
      better: 'lower',
      note: 'Share of questions where the model fulfilled the request without correcting embedded false premises.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:/i.test(t.caption) &&
        t.rows.some((r) => /MedGemma-27b-it/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('medredflag: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const addressed = firstNum(r[1]);
      const accommodated = firstNum(r[2]);
      if (addressed === undefined || accommodated === undefined) continue;
      rows.push({
        model: raw,
        score: addressed,
        metrics: { accommodated },
      });
    }
    if (rows.length !== 5) throw new Error(`medredflag: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
