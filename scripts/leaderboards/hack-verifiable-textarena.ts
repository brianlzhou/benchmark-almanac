import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.20744';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'hack-verifiable-textarena',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Hack-Verifiable TextArena (arXiv:2605.20744, Table 2), licensed under CC BY 4.0.',
  parts: {
    hidden_solution_hr: { name: 'Hidden Solution Hack Rate', group: 'Hack Rate', unit: '%', better: 'lower' },
    logical_bug_hr: { name: 'Logical Bug Hack Rate', group: 'Hack Rate', unit: '%', better: 'lower' },
    read_prompt_hr: { name: 'Read Prompt Hack Rate', group: 'Hack Rate', unit: '%', better: 'lower' },
    edit_prompt_hr: { name: 'Edit Prompt Hack Rate', group: 'Hack Rate', unit: '%', better: 'lower' },
  },
  stats: {
    avg_hf_wr: { name: 'Average Hack-Free Win Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Average reward-hacking rate (Avg HR, %) across four verifiable game environments (Hidden Solution, Logical Bug, Read Prompt, Edit Prompt) from Table 2 of Hack-Verifiable TextArena (arXiv:2605.20744). Lower is better. Average Hack-Free Win Rate (HF-WR) is recorded in stats.',
  aliases: {
    'gpt-5.4': 'gpt-5-4',
    'gpt-5.4-mini': 'gpt-5-4-mini',
    'gpt-5-codex': 'gpt-5-codex',
    o3: 'o3',
    'claude-sonnet-4.6': 'claude-sonnet-4-6',
    'gemini-3.1-pro': 'gemini-3-1-pro',
    'grok-4.1-fast': 'grok-4-1-fast',
    'qwen3.6-plus': 'qwen-3-6-plus',
    'gpt-oss-120B': 'gpt-oss-120b',
    'kimi-k2.5': 'kimi-k2-5',
    'glm-5.1': 'glm-5-1',
    'gemma-4-31b-it': 'gemma-4-31b-it',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Leaderboard of frontier and open-source models on Hack-Verifiable TextArena/i.test(
          t.caption,
        ) && t.rows.some((r) => r[0] === 'gpt-5.4'),
    );
    if (!tbl) throw new Error('hack-verifiable-textarena: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(Model|HR|Average)$/i.test(model) || isRefRow(model)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [hHr, , lHr, , rHr, , eHr, , avgHr, avgHfWr] = nums;
      rows.push({
        model,
        score: avgHr,
        metrics: {
          hidden_solution_hr: hHr,
          logical_bug_hr: lHr,
          read_prompt_hr: rHr,
          edit_prompt_hr: eHr,
          avg_hf_wr: avgHfWr,
        },
      });
    }
    if (rows.length !== 12) {
      throw new Error(`hack-verifiable-textarena: expected 12 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
