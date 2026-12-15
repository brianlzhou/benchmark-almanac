import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact judge identifiers from Appendix Tables A7 and A8 of the paper
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5.5': { model: 'GPT-5.5' },
  'Claude Sonnet 4.6': { model: 'Claude Sonnet 4.6' },
  DeepSeek: { model: 'DeepSeek-V4-Flash' },
  'Qwen2.5-14B-Instruct-AWQ': { model: 'Qwen2.5-14B', setting: 'awq' },
  'Gemma-3-12B-IT': { model: 'Gemma 3 12B' },
};

const board: Leaderboard = {
  benchmark: 'tracejudgebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1880/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1880.pdf',
  terms: 'Tables A7, A8, A11, and A12 from the TraceJudgeBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean better-plain quality resolution retention across the L0 to L4 anti-citation prompt ladder on moderate-gap pairs in TraceJudgeBench.',
  parts: {
    l0: { name: 'L0 (Plain)', group: 'Prompt level' },
    l1: { name: 'L1', group: 'Prompt level' },
    l2: { name: 'L2', group: 'Prompt level' },
    l3: { name: 'L3', group: 'Prompt level' },
    l4: { name: 'L4 (Strict)', group: 'Prompt level' },
  },
  stats: {
    traceRecovery: { name: 'TRACE Decoupled Recovery', unit: '%', better: 'higher' },
    l4Tie: { name: 'L4 Tie Collapse Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec11 = sliceBetween(text, /Judge\s+L0\s+L1\s+L2\s+L3\s+L4/, /Table\s+A11:\s*Moderate prompt frontier/, 3000);
    const sec12 = sliceBetween(text, /Judge\s+TRACE better-plain/, /Table\s+A12:\s*TRACE recovery/, 2000);

    const parsed11 = parsePdfRows(sec11, { minNums: 10, maxNums: 10 });
    const parsed12 = parsePdfRows(sec12, { minNums: 3, maxNums: 3 });

    const traceMap = new Map<string, number>();
    for (const r of parsed12) traceMap.set(cleanCell(r.label), r.nums[0]);

    const rows: LeaderboardRow[] = [];
    for (const r of parsed11) {
      const raw = cleanCell(r.label);
      const [l0, , l1, , l2, , l3, , l4, l4Tie] = r.nums;
      const mapped = MODEL_MAP[raw];
      const metrics: Record<string, number> = { l0, l1, l2, l3, l4, l4Tie };
      const tr = traceMap.get(raw);
      if (tr !== undefined) metrics.traceRecovery = tr;
      const row: LeaderboardRow = {
        model: mapped ? mapped.model : guardSnapshot(raw),
        score: round((l0 + l1 + l2 + l3 + l4) / 5, 1),
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 5) throw new Error(`TraceJudgeBench Table A11 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
