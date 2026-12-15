import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2412.15280';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'confiqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Context-DPO / ConFiQA (arXiv:2412.15280, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    qa: { name: 'Single-hop QA (P_c)', group: 'Tasks', unit: '%', better: 'higher' },
    mr: { name: 'Multi-hop Reasoning MR (P_c)', group: 'Tasks', unit: '%', better: 'higher' },
    mc: { name: 'Multi-conflicts MC (P_c)', group: 'Tasks', unit: '%', better: 'higher' },
  },
  stats: {
    mean_po: { name: 'Mean original-memory rate P_o', unit: '%', better: 'lower' },
    mean_mr: { name: 'Mean memorization ratio M_R', unit: '%', better: 'lower' },
  },
  headline:
    'Mean context-faithfulness accuracy P_c (%) across single-hop QA, multi-hop reasoning (MR), and multi-conflicts (MC) from Table 2 of Bi et al. (2024, arXiv:2412.15280). Higher is better. Section 3.1 specifies Llama2-7B-chat, Llama2-13B-chat, Llama3-8B-instruct, Mistral-7B-instruct-v0.2, and Qwen2-7B-instruct. Undated closed-source API models remain unlinked.',
  aliases: {
    'LLaMA2-7B': 'llama-2-chat-7b',
    'LLaMA2-13B': 'llama-2-chat-13b',
    'LLaMA3-8B': 'llama-3-8b',
    'Mistral-7B': 'mistral-7b-instruct-v0-2',
    'Qwen2-7B': 'qwen2-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        t.rows.some((r) => r[0] === 'LLaMA2-7B') &&
        t.rows.some((r) => r[0] === 'ChatGPT-4o'),
    );
    if (!tbl) throw new Error('confiqa: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const row of tbl.rows) {
      const raw = (row[0] ?? '').trim();
      if (!raw || raw === 'Model' || isRefRow(raw)) continue;
      const nums = row.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;

      const qaPc = nums[0];
      const qaPo = nums[1];
      const qaMr = nums[2];
      const mrPc = nums[4];
      const mrPo = nums[5];
      const mrMr = nums[6];
      const mcPc = nums[8];
      const mcPo = nums[9];
      const mcMr = nums[10];

      let model = raw;
      if (raw === 'ChatGPT-4' || raw === 'ChatGPT-4o') {
        model = `${raw} (undated)`;
      } else if (!['LLaMA2-7B', 'LLaMA2-13B', 'LLaMA3-8B', 'Mistral-7B', 'Qwen2-7B'].includes(raw)) {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        score: round((qaPc + mrPc + mcPc) / 3, 2),
        metrics: {
          qa: qaPc,
          mr: mrPc,
          mc: mcPc,
          mean_po: round((qaPo + mrPo + mcPo) / 3, 2),
          mean_mr: round((qaMr + mrMr + mcMr) / 3, 2),
        },
      });
    }
    if (rows.length < 6) throw new Error(`confiqa: too few rows (${rows.length})`);
    return rows;
  },
} satisfies Leaderboard;
