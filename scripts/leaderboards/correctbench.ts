import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.16062';

const MODEL_MAP: Record<string, string> = {
  'LLaMA3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'LLaMA3.1-70B': 'Llama-3.1-70B-Instruct',
  'LLaMA3.1-70B-Instruct': 'Llama-3.1-70B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen2.5-72B-Instruct': 'Qwen2.5-72B-Instruct',
  'Claude3.5': 'Claude 3.5 Sonnet',
  'Claude3.5-Sonnet': 'Claude 3.5 Sonnet',
  'GPT-3.5': 'GPT-3.5-Turbo',
  'QWQ-32B': 'QwQ-32B',
};

export default {
  benchmark: 'correctbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CorrectBench (arXiv:${ARXIV}) HTML Tables 5, 9, and 10, licensed under CC BY 4.0.`,
  headline: 'The paper reports no single aggregate across datasets, so this is the unweighted mean accuracy (%) across all seven CorrectBench datasets (HotpotQA, CommonsenseQA, GPQA, GSM8K, AQuA, MATH, and HumanEval) from Tables 5, 9, and 10.',
  harnesses: 'system',
  parts: {
    hotpotqa: { name: 'HotpotQA', group: 'Commonsense' },
    csqa: { name: 'CommonsenseQA', group: 'Commonsense' },
    gpqa: { name: 'GPQA', group: 'Commonsense' },
    gsm8k: { name: 'GSM8K', group: 'Math' },
    aqua: { name: 'AQuA', group: 'Math' },
    math: { name: 'MATH', group: 'Math' },
    humaneval: { name: 'HumanEval', group: 'Code' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /baseline performance/i.test(x.caption));
    if (!t5) throw new Error('correctbench: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    const access = new Map<string, boolean>();

    // Table 5: Base scores for all 11 instruction and reasoning LLMs.
    // Columns: [Type, LLM, HotpotQA, CS-QA, GPQA, GSM8K, AQUA, MATH, HumanEval]
    for (const r of t5.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const vals = [r[2], r[3], r[4], r[5], r[6], r[7], r[8]].map(firstNum);
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (r[0] === 'Open-source' || r[0] === 'Closed-source') access.set(model, r[0] === 'Open-source');
      rows.push({
        model,
        ...(access.has(model) ? { open: access.get(model) } : {}),
        setting: 'Base',
        score: round(nums.reduce((a, b) => a + b, 0) / nums.length, 2),
        metrics: {
          hotpotqa: round(nums[0], 2),
          csqa: round(nums[1], 2),
          gpqa: round(nums[2], 2),
          gsm8k: round(nums[3], 2),
          aqua: round(nums[4], 2),
          math: round(nums[5], 2),
          humaneval: round(nums[6], 2),
        },
      });
    }

    // Tables 9 & 10: Self-correction methods evaluated on all 7 datasets.
    // Columns: [LLM, Method, HotpotQA, CS-QA, AQUA, GSM8K, MATH, GPQA, HumanEval]
    const t9 = tables.find((x) => /Table 9\b/i.test(x.caption) && /Intrinsic Correction/i.test(x.caption));
    const t10 = tables.find((x) => /Table 10\b/i.test(x.caption) && /External Correction/i.test(x.caption));
    const specs: [typeof t9, Set<string>][] = [
      [t9, new Set(['CoT', 'RCI', 'CoVe'])],
      [t10, new Set(['RARR', 'RATT'])],
    ];
    for (const [tbl, allow] of specs) {
      if (!tbl) continue;
      for (const r of tbl.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const method = (r[1] ?? '').trim();
        if (!raw || !allow.has(method) || isRefRow(raw)) continue;
        const hotpotqa = firstNum(r[2]);
        const csqa = firstNum(r[3]);
        const aqua = firstNum(r[4]);
        const gsm8k = firstNum(r[5]);
        const math = firstNum(r[6]);
        const gpqa = firstNum(r[7]);
        const humaneval = firstNum(r[8]);
        const nums = [hotpotqa, csqa, gpqa, gsm8k, aqua, math, humaneval];
        if (nums.some((v) => v === undefined)) continue;
        const ok = nums as number[];
        const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
        rows.push({
          model,
          ...(access.has(model) ? { open: access.get(model) } : {}),
          ...(method === 'CoT' ? { setting: 'CoT' } : { harness: method }),
          score: round(ok.reduce((a, b) => a + b, 0) / ok.length, 2),
          metrics: {
            hotpotqa: round(ok[0], 2),
            csqa: round(ok[1], 2),
            gpqa: round(ok[2], 2),
            gsm8k: round(ok[3], 2),
            aqua: round(ok[4], 2),
            math: round(ok[5], 2),
            humaneval: round(ok[6], 2),
          },
        });
      }
    }

    if (rows.length < 11) throw new Error(`correctbench: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
