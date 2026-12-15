import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2609.28197';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Gemini-3-Pro': 'gemini-3-pro',
  'Grok-3': 'grok-3',
  'QwQ-32B': 'qwq-32b',
  'Qwen2.5-72B': 'qwen2-5-72b',
  'Qwen2.5-32B': 'qwen2-5-32b',
  'Qwen2.5-14B': 'qwen2-5-14b',
  'Qwen2.5-7B': 'qwen2-5-7b',
  'Qwen3-4B-Thinking': 'qwen3-4b-thinking-2507',
  'Llama-4-Maverick': 'llama-4-maverick',
  'Llama-4-Scout': 'llama-4-scout',
  'Llama-3.3-70B': 'llama-3-3-70b-instruct',
  'Llama-3.1-70B': 'llama-3-1-70b-instruct',
  'Llama-3.1-8B': 'llama-3-1-8b',
};

export default {
  benchmark: 'pastabench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PASTABench (arXiv:2609.28197, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    perfect: { name: 'Perfect Interruption', group: 'Timing', unit: '%', better: 'higher' },
  },
  stats: {
    early: { name: 'Premature Interruption (Early)', unit: '%', better: 'lower' },
    late: { name: 'Late Interruption (Late)', unit: '%', better: 'lower' },
  },
  headline:
    'On-Time Rate (Optimal Intervention Window timeliness, %, computed as 100 - Early - Late) on the Decoupled Proactive Safety Monitoring Task from Table 2 of PASTABench (arXiv:2609.28197). Higher is better. Undated GPT-4o, Gemini-2.5-Pro, and DeepSeek-R1 snapshots are guarded.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Gemini-3-Pro') &&
        t.rows.some((r) => r[0] === 'Llama-4-Maverick'),
    );
    if (!tbl) throw new Error('pastabench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === 'Model' || /^Average$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [perfect, early, late, onTime] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: onTime,
        metrics: { perfect, early, late },
      });
    }
    if (rows.length !== 16) throw new Error(`pastabench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
