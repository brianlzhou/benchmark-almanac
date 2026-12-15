import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.28514';

// Exact checkpoints from Table H.24:
// Sonnet 4.6 -> claude-sonnet-4-6-v1, GPT-5.2 -> gpt-5.2-2025-12-11,
// Gemini 3 Flash -> gemini-3-flash-preview, Qwen3.5 (27B) -> Qwen/Qwen3.5-27B,
// InternVL 3.5 (38B) -> OpenGVLab/InternVL3_5-38B.
const MODEL_MAP: Record<string, string> = {
  'Sonnet 4.6': 'Claude Sonnet 4.6',
  'GPT-5.2': 'GPT-5.2',
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'InternVL 3.5 (38B)': 'InternVL3.5-38B',
  'Qwen3.5 (27B)': 'Qwen3.5-27B',
};

function lastNum(cells: string[]): number | undefined {
  for (let i = cells.length - 1; i >= 1; i--) {
    const v = firstNum(cells[i]);
    if (v !== undefined) return v;
  }
  return undefined;
}

export default {
  benchmark: 'gptnt',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GPTNT (arXiv:${ARXIV}) HTML Tables 4, 5, 8, 9, 10, M.29, and M.30, licensed under CC BY 4.0.`,
  headline:
    'Average pass@1 self-play success rate (%) across 11 single-module mission types in real-time asynchronous mode from Table 4, with synchronous single-module, multi-module, and offline VQA and localization averages from Tables 5, 8, 9, 10, M.29, and M.30 in parts.',
  parts: {
    singleSync: { name: 'Single-Module (Synchronous)', group: 'Game Mode' },
    multiAsync: { name: 'Multi-Module Solved (Asynchronous)', group: 'Game Mode' },
    multiSync: { name: 'Multi-Module Solved (Synchronous)', group: 'Game Mode' },
    manualVqa: { name: 'Offline Manual VQA', group: 'Diagnostic' },
    simVqa: { name: 'Offline Simulator VQA', group: 'Diagnostic' },
    simLoc: { name: 'Offline Simulator Localization', group: 'Diagnostic' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /single-module missions in asynchronous/i.test(x.caption),
    );
    if (!t4) throw new Error('gptnt: Table 4 not found');

    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /single-module missions in synchronous/i.test(x.caption),
    );
    const t8 = tables.find(
      (x) => /Table 8\b/i.test(x.caption) && /offline Manual VQA/i.test(x.caption),
    );
    const t9 = tables.find(
      (x) => /Table 9\b/i.test(x.caption) && /offline Simulator VQA/i.test(x.caption),
    );
    const t10 = tables.find(
      (x) => /Table 10\b/i.test(x.caption) && /offline Simulator Localisation/i.test(x.caption),
    );
    const tm29 = tables.find(
      (x) => /Table M\.29\b/i.test(x.caption) && /asynchronous mode/i.test(x.caption),
    );
    const tm30 = tables.find(
      (x) => /Table M\.30\b/i.test(x.caption) && /synchronous mode/i.test(x.caption),
    );

    const extras = new Map<string, Record<string, number>>();
    const put = (raw: string, key: string, val: number | undefined) => {
      if (val === undefined) return;
      const m = MODEL_MAP[raw];
      if (!m) return;
      (extras.get(m) ?? extras.set(m, {}).get(m)!)[key] = round(val, 2);
    };

    if (t5) {
      for (const r of t5.rows.slice(1)) put((r[0] ?? '').trim(), 'singleSync', lastNum(r));
    }
    if (tm29) {
      for (const r of tm29.rows.slice(2)) put((r[0] ?? '').trim(), 'multiAsync', firstNum(r[1]));
    }
    if (tm30) {
      for (const r of tm30.rows.slice(2)) put((r[0] ?? '').trim(), 'multiSync', firstNum(r[1]));
    }
    if (t8) {
      for (const r of t8.rows.slice(1)) put((r[0] ?? '').trim(), 'manualVqa', lastNum(r));
    }
    if (t9) {
      for (const r of t9.rows.slice(1)) put((r[0] ?? '').trim(), 'simVqa', lastNum(r));
    }
    if (t10) {
      for (const r of t10.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        // Table 10 ends with Avg. then Errors*; Avg. is second-to-last numeric cell.
        const nums = r.slice(1).map((c) => firstNum(c)).filter((v): v is number => v !== undefined);
        if (nums.length >= 2) put(raw, 'simLoc', nums[nums.length - 2]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = lastNum(r);
      if (avg === undefined) continue;
      const mapped = MODEL_MAP[raw] ?? raw;
      const model = guardSnapshot(mapped);
      const metrics = extras.get(mapped) ?? {};
      rows.push({
        model,
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`gptnt: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
