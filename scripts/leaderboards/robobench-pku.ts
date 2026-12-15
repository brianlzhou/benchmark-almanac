import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  parseAllHtmlTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.17801';

// Exact API names / HuggingFace IDs explicitly listed in Table 6 of the paper:
// GPT-4o -> gpt-4o-2024-11-20; Qwen3-VL-8B -> Qwen/Qwen3-VL-8B-Instruct;
// Gemini-2.5-Pro / Gemini-2.5-Flash have no dated snapshot in Table 6 (left guarded).
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
  'Qwen2.5-VL-7B-Ins': 'Qwen2.5-VL-7B-Instruct',
  'RoboBrain-2.0-7B': 'RoboBrain2.0-7B',
  'RoboBrain-2.5-4B': 'RoboBrain2.5-4B',
};

export default {
  benchmark: 'robobench-pku',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoboBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2, 3, and 5.`,
  headline:
    'Unweighted mean (%) across all five RoboBench embodied cognitive dimensions (Perception Reasoning from Table 2, Instruction Comprehension and Generalized Planning from Table 3, and Affordance Prediction and Failure Analysis from Table 5), with all five dimension averages in parts.',
  parts: {
    perception: { name: 'Perception Reasoning', group: 'Dimension' },
    instruction: { name: 'Instruction Comprehension', group: 'Dimension' },
    planning: { name: 'Generalized Planning', group: 'Dimension' },
    affordance: { name: 'Affordance Prediction', group: 'Dimension' },
    failureAnalysis: { name: 'Failure Analysis', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const ltxTables = parseLtxTablesRaw(html);
    const t2 = ltxTables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Perception Reasoning/i.test(x.caption),
    );
    const t3 = ltxTables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Instruction Comprehension/i.test(x.caption),
    );
    // Table 5 shares a composite figure with Table 4, so locate it via parseAllHtmlTables
    const t5 = parseAllHtmlTables(html).find((x) => {
      const h = (x.rows[0] ?? []).join(' ');
      return /Affordance Prediction/i.test(h) && /Failure Analysis/i.test(h);
    });
    if (!t2 || !t3 || !t5) throw new Error('robobench-pku: Table 2, 3, or 5 not found');

    const skip = (raw: string) =>
      !raw ||
      isRefRow(raw) ||
      /^(?:basic reference|human evaluation|closed-source|open-source|embodied mllms|gpt-5\.4-text-only)/i.test(
        raw,
      );

    const percMap = new Map<string, number>();
    for (const r of t2.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (skip(raw)) continue;
      const v = firstNum(r[9]);
      if (v !== undefined) percMap.set(raw, v);
    }

    const instrMap = new Map<string, number>();
    const planMap = new Map<string, number>();
    for (const r of t3.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (skip(raw)) continue;
      const iv = firstNum(r[3]);
      const pv = firstNum(r[14]);
      if (iv !== undefined) instrMap.set(raw, iv);
      if (pv !== undefined) planMap.set(raw, pv);
    }

    const affMap = new Map<string, number>();
    const failMap = new Map<string, number>();
    for (const r of t5.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (skip(raw)) continue;
      const av = firstNum(r[4]);
      const fv = firstNum(r[7]);
      if (av !== undefined) affMap.set(raw, av);
      if (fv !== undefined) failMap.set(raw, fv);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, p] of percMap) {
      const ins = instrMap.get(raw);
      const pl = planMap.get(raw);
      const af = affMap.get(raw);
      const fa = failMap.get(raw);
      if (ins === undefined || pl === undefined || af === undefined || fa === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      rows.push({
        model,
        score: round((p + ins + pl + af + fa) / 5, 2),
        metrics: {
          perception: round(p, 2),
          instruction: round(ins, 2),
          planning: round(pl, 2),
          affordance: round(af, 2),
          failureAnalysis: round(fa, 2),
        },
      });
    }

    if (rows.length < 18) throw new Error(`robobench-pku: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
