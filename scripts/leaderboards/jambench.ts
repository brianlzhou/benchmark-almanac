import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.19830';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'jambench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from JamBench (arXiv:2606.19830, Table 2), arXiv perpetual non-exclusive license.',
  harnesses: 'system',
  parts: {
    t1a_l3a: { name: 'Task 1a (Theme Only) L3a Pass Rate', group: 'L3a Pass Rate', unit: '%', better: 'higher' },
    t1b_l3a: { name: 'Task 1b (Theme + Desc) L3a Pass Rate', group: 'L3a Pass Rate', unit: '%', better: 'higher' },
    t1a_l1: { name: 'Task 1a L1 Compile Pass Rate', group: 'L1/L2 Pass Rate', unit: '%', better: 'higher' },
    t1b_l1: { name: 'Task 1b L1 Compile Pass Rate', group: 'L1/L2 Pass Rate', unit: '%', better: 'higher' },
    t1a_l2: { name: 'Task 1a L2 Run Pass Rate', group: 'L1/L2 Pass Rate', unit: '%', better: 'higher' },
    t1b_l2: { name: 'Task 1b L2 Run Pass Rate', group: 'L1/L2 Pass Rate', unit: '%', better: 'higher' },
  },
  stats: {
    t1a_scs: { name: 'Task 1a Structural Completeness (SCS)', unit: 'score', better: 'higher' },
    t1b_scs: { name: 'Task 1b Structural Completeness (SCS)', unit: 'score', better: 'higher' },
    t1a_bas: { name: 'Task 1a Behavioral Alignment (BAS)', unit: 'score', better: 'higher' },
    t1b_bas: { name: 'Task 1b Behavioral Alignment (BAS)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Task 1 from-scratch Godot game generation L3a execution pass rate (%) averaged across Task 1a (Theme Only) and Task 1b (Theme + Description) from Table 2 of JamBench (arXiv:2606.19830, released June 2026). Higher is better. Section 5 specifies Claude Code as the Code Agent harness. Fine-tuned Qwen3.5-27B-SFT remains unlinked.',
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'GPT-5.4': 'gpt-5-4',
    'DeepSeek V4 Pro': 'deepseek-v4-pro',
    'Kimi K2.5': 'kimi-k2-5',
    'GLM-5': 'glm-5',
    'Qwen3.5-397B': 'qwen3-5-397b-a17b',
    'Qwen3.5-27B': 'qwen3-5-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Task 1 from-scratch generation results/i.test(t.caption) &&
        t.rows.some((r) => r.includes('Claude Opus 4.6')),
    );
    if (!tbl) throw new Error('jambench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let isAgent = false;
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (/^LLM$/i.test(c0)) isAgent = false;
      else if (/^Agent$/i.test(c0)) isAgent = true;

      let model = '';
      let numStart = 1;
      if (/^(LLM|Agent)$/i.test(c0) || (!c0 && c1)) {
        model = c1;
        numStart = 2;
      } else {
        model = c0;
        numStart = 1;
      }
      if (!model || /^(Cate\.|Model|Task 1a)$/i.test(model) || isRefRow(model)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [l1a, l2a, l3a, scsa, basa, l1b, l2b, l3b, scsb, basb] = nums;
      rows.push({
        model,
        ...(isAgent ? { harness: 'Claude Code' } : {}),
        score: round((l3a + l3b) / 2, 2),
        metrics: {
          t1a_l3a: l3a,
          t1b_l3a: l3b,
          t1a_l1: l1a,
          t1b_l1: l1b,
          t1a_l2: l2a,
          t1b_l2: l2b,
          t1a_scs: scsa,
          t1b_scs: scsb,
          t1a_bas: basa,
          t1b_bas: basb,
        },
      });
    }
    if (rows.length !== 14) throw new Error(`jambench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
