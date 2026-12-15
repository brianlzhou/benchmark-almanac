import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

// CAIA: Crypto AI Agent Benchmark (arXiv:2510.00332)
// Tables 2 (without tools) and 3 (with tools) evaluate 17 frontier models
// across 178 time-anchored cryptocurrency market tasks under a standardized
// ReAct-style framework (with tools: 23 specialized tools; without tools: closed-book).
// Paper Section 4.1 highlights Pass@1 (%) as the primary deployment metric;
// Majority Vote (0..1 scaled to %), Pass@5 (%), and Cost/Score are stored as stats,
// and Avg Cost ($) is stored in row.cost.
//
// Snapshot policy: paper gives bare model names without dated checkpoints.
// Single-snapshot catalog models match cleanly; undated multi-snapshot models
// (GPT-4o, Gemini 2.5 Flash/Pro, DeepSeek R1, Kimi K2 Instruct, Qwen 3 235B)
// are guarded via guardSnapshot() so they stay in others.

const ARXIV_ID = '2510.00332';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-o3$/i.test(s)) return 'o3';
  if (/^Grok 4 Fast Reasoning$/i.test(s)) return 'Grok 4 Fast';
  if (/^Qwen 3 235B$/i.test(s)) return 'Qwen3-235B-A22B (snapshot unspecified)';
  if (/^DeepSeek R1$/i.test(s)) return 'DeepSeek-R1 (snapshot unspecified)';
  if (/^Kimi K2 Instruct$/i.test(s)) return 'Kimi-K2-Instruct (snapshot unspecified)';
  return guardSnapshot(s);
}

export default {
  benchmark: 'caia-crypto',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Pass@1 accuracy (%) across 178 time-anchored cryptocurrency market tasks in CAIA (Tables 2 and 3), comparing 17 models with 23 specialized tools and without tools.',
  terms: 'Published under CC BY 4.0 (arXiv:2510.00332).',
  stats: {
    majorityVote: {
      name: 'Majority Vote',
      unit: '%',
      better: 'higher',
      note: 'Majority-vote accuracy across 5 trials (converted from 0 to 1 proportion).',
    },
    pass5: {
      name: 'Pass@5',
      unit: '%',
      better: 'higher',
    },
    costPerScore: {
      name: 'Cost per Score',
      unit: 'usd',
      better: 'lower',
      note: 'Average cost divided by majority-vote score.',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const tNoTools = tables.find(
      (t) =>
        /Table\s*2\b/i.test(t.caption) && /without tools/i.test(t.caption),
    );
    const tWithTools = tables.find(
      (t) => /Table\s*3\b/i.test(t.caption) && /with tools/i.test(t.caption),
    );
    if (!tNoTools || !tWithTools) {
      throw new Error('caia-crypto: Table 2 or Table 3 not found');
    }

    const rows: LeaderboardRow[] = [];

    const parseTable = (
      table: { rows: string[][] },
      setting: string,
    ): void => {
      for (const r of table.rows) {
        if (r.length < 6) continue;
        const rawName = cleanLtxCell(r[0] ?? '');
        if (!rawName || /^Model$/i.test(rawName)) continue;

        const majVote = firstNum(r[1]);
        const pass1 = firstNum(r[2]);
        const pass5 = firstNum(r[3]);
        const avgCost = firstNum(r[4]);
        const costPerScore = firstNum(r[5]);
        if (pass1 === undefined) continue;

        const metrics: Record<string, number> = {};
        if (majVote !== undefined) metrics.majorityVote = round(majVote * 100, 1);
        if (pass5 !== undefined) metrics.pass5 = pass5;
        if (costPerScore !== undefined) metrics.costPerScore = costPerScore;

        rows.push({
          model: mapModel(rawName),
          setting,
          score: pass1,
          ...(avgCost !== undefined ? { cost: avgCost } : {}),
          metrics,
        });
      }
    };

    parseTable(tWithTools, 'With tools');
    parseTable(tNoTools, 'Without tools');

    if (rows.length < 34) {
      throw new Error(
        `caia-crypto: expected 34 rows from Tables 2 and 3, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
