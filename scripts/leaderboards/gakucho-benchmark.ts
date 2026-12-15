import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.11663';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Gemini 3.1 Pro': 'gemini-3-1-pro',
  'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  'Claude Sonnet 4': 'claude-sonnet-4',
  'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
  'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
  'Gemma-3-12B-it': 'gemma-3-12b',
};

export default {
  benchmark: 'gakucho-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Gakucho-Benchmark (arXiv:2605.11663, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    science_mc: { name: 'Science Multiple-Choice Acc', group: 'Multiple Choice', unit: '%', better: 'higher' },
    math_mc: { name: 'Math Multiple-Choice Acc', group: 'Multiple Choice', unit: '%', better: 'higher' },
    japanese_mc: { name: 'Japanese Multiple-Choice Acc', group: 'Multiple Choice', unit: '%', better: 'higher' },
  },
  stats: {
    science_f1: { name: 'Science Open-Ended Char F1', unit: '%', better: 'higher' },
    math_f1: { name: 'Math Open-Ended Char F1', unit: '%', better: 'higher' },
    japanese_f1: { name: 'Japanese Open-Ended Char F1', unit: '%', better: 'higher' },
  },
  headline:
    'Weighted multiple-choice accuracy (%) across 20 items (11 Science, 4 Math, 5 Japanese) from Table 3 of Gakucho-Benchmark (arXiv:2605.11663), scaled from 0 to 1 proportions to percentages with open-ended character F1 in stats. Higher is better. Exact API identifiers follow Table 2. Undated GPT-4o, GPT-4o-mini, Gemini 2.5 Pro, and Gemini 2.5 Flash remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Summary across three subjects/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5'),
    );
    if (!tbl) throw new Error('gakucho-benchmark: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|MC|Open-weight)/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [sciMc, sciF1, mathMc, mathF1, jpMc, jpF1] = nums;
      const weightedMc = (sciMc * 11 + mathMc * 4 + jpMc * 5) / 20;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: round(weightedMc * 100, 2),
        metrics: {
          science_mc: round(sciMc * 100, 1),
          math_mc: round(mathMc * 100, 1),
          japanese_mc: round(jpMc * 100, 1),
          science_f1: round(sciF1 * 100, 1),
          math_f1: round(mathF1 * 100, 1),
          japanese_f1: round(jpF1 * 100, 1),
        },
      });
    }
    if (rows.length !== 11) {
      throw new Error(`gakucho-benchmark: expected 11 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
