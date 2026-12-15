import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2307.13528';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'factool',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from FacTool (arXiv:2307.13528, Table 6), licensed under CC BY 4.0.',
  stats: {
    rl_acc: { name: 'Response-Level Factuality Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Weighted claim-level factuality accuracy (WCL Acc., %) across five chatbots evaluated by FacTool in Table 6 of Chern et al. (2023, arXiv:2307.13528). Higher is better. Footnote 8 specifies gpt-4-0314 for GPT-4 and gpt-3.5-turbo-0301 for ChatGPT. Claude-v1, Bard, and Vicuna-13B lack exact release tags and remain unlinked.',
  aliases: {
    'GPT-4': 'gpt-4-mar-2023',
    ChatGPT: 'gpt-3-5-turbo-mar-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        t.rows.some((r) => r[0] === 'GPT-4') &&
        t.rows.some((r) => r[0] === 'Vicuna-13B') &&
        t.rows.some((r) => r[0] === 'Bard'),
    );
    if (!tbl) throw new Error('factool: Table 6 not found');

    const rows: LeaderboardRow[] = [];
    for (const row of tbl.rows) {
      const raw = (row[0] ?? '').trim();
      if (!raw || raw === 'LLMs' || isRefRow(raw)) continue;
      const nums = row.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 2) continue;

      let model = raw;
      if (raw === 'Claude-v1' || raw === 'Bard' || raw === 'Vicuna-13B') {
        model = `${raw} (undated)`;
      }

      rows.push({
        model,
        score: nums[0],
        metrics: {
          rl_acc: nums[1],
        },
      });
    }
    if (rows.length < 4) throw new Error(`factool: too few rows (${rows.length})`);
    return rows;
  },
} satisfies Leaderboard;
