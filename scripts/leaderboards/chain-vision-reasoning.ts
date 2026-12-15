import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.21015';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'chain-vision-reasoning',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from CHAIN (arXiv:2602.21015, Tables 1 and 5), licensed under CC BY-NC-ND 4.0.',
  parts: {
    puzzle: { name: 'Puzzle Pass@1', group: 'Subsets', unit: '%', better: 'higher' },
    stacking: { name: 'Stacking Pass@1', group: 'Subsets', unit: '%', better: 'higher' },
  },
  stats: {
    avg_steps: { name: 'Average Steps (Solved)', unit: 'count', better: 'lower' },
  },
  headline:
    'Overall Pass@1 task success rate (%) on CHAIN across Puzzle and Stacking interactive 3D reasoning tasks from Table 1 of arXiv:2602.21015. Higher is better. Exact model release dates follow Table 5.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'GPT-5-mini': 'gpt-5-mini',
    'OpenAI-o3': 'o3',
    'Claude-Opus-4.5': 'claude-opus-4-5',
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
    'Gemini-3-Pro': 'gemini-3-pro',
    'Gemini-3-Flash': 'gemini-3-flash',
    'Seed-1.6': 'doubao-seed-1-6',
    'Kimi-k2.5': 'kimi-k2-5',
    'GLM-4.6V': 'glm-4-6v',
    'Qwen3-VL-235B-A22B-Thk.': 'qwen3-vl-235b-a22b',
    'Qwen3-VL-30B-A3B-Thk.': 'qwen3-vl-30b-a3b-thinking',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-235B-A22B-Inst': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-30B-A3B-Inst': 'qwen3-vl-30b-a3b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1\s*:\s*Main model evaluation results/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.2'),
    );
    if (!tbl) throw new Error('chain-vision-reasoning: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source Models$/i.test(heading)) open = true;
        else if (/^Closed-source Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Models|Pass@1|Closed-source Models|Open-source Models)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [pass1, , puzzle, stacking, avgSteps] = nums;
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: raw,
        score: pass1,
        metrics: {
          puzzle,
          stacking,
          avg_steps: avgSteps,
        },
      });
    }
    if (rows.length !== 16) {
      throw new Error(`chain-vision-reasoning: expected 16 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
