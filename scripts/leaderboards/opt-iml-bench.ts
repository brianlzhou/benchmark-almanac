import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2212.12017';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function parsePair(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const parts = cell.split('/').map((s) => firstNum(s));
  if (parts.length >= 2 && parts[0] !== undefined && parts[1] !== undefined) {
    return [parts[0], parts[1]];
  }
  return undefined;
}

export default {
  benchmark: 'opt-iml-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from OPT-IML Bench (arXiv:2212.12017, Table 11), licensed under CC BY 4.0.',
  parts: {
    fewShotAvg: { name: '32-Shot Average', group: 'Shot', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-shot average accuracy (%) across all 15 held-out OPT-IML Bench FLAN tasks spanning NLI, Reading Comprehension, Closed-Book QA, and Coreference in Table 11 of arXiv:2212.12017, with 32-shot average in parts. Higher is better.',
  aliases: {
    'OPT 175B': 'opt-175b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t11 = tables.find((t) => /Table 11\s*:\s*Comparing the performances of OPT-IML and FLAN/i.test(t.caption));
    if (!t11) throw new Error('opt-iml-bench: Table 11 not found');

    const secondHalfStart = t11.rows.findIndex((r, idx) => idx > 0 && /^Models$/i.test((r[0] ?? '').trim()));
    if (secondHalfStart < 0) throw new Error('opt-iml-bench: second half of Table 11 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t11.rows.slice(secondHalfStart + 1)) {
      const name = (r[0] ?? '').trim();
      const pair = parsePair(r[8]);
      if (!name || !pair) continue;
      rows.push({
        model: name,
        score: pair[0],
        metrics: { fewShotAvg: pair[1] },
      });
    }
    if (rows.length !== 6) throw new Error(`opt-iml-bench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
