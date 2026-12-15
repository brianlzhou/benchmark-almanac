import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.02684';

// Exact checkpoints from Table 10:
// - Claude-3.5-Sonnet -> claude-3-5-sonnet-20241022 (2024-10-22)
// - Gemini-2.0-Flash -> gemini-2.0-flash (2025-02-25 GA)
// - DeepSeek-V3 -> deepseek-ai/DeepSeek-V3 (HF, 2024-12-26)
// - DeepSeek-R1 -> deepseek-ai/DeepSeek-R1 (HF, 2025-01-20)
// - Qwen3-30B -> Qwen/Qwen3-30B-A3B (HF, 2025-04-29)
// - Mistral-Small-24B -> mistralai/Mistral-Small-3.2-24B-Instruct-2506 (HF, 2025-06-20)
// - Ministral-3-8B / 14B -> mistralai/Ministral-3-{8B,14B}-Instruct-2512 (HF, 2025-12-02)
// - Mistral-7B-v0.3 -> mistralai/Mistral-7B-Instruct-v0.3 (HF, 2024-05-22; kept distinct from base mistral-7b-v0-3)
// - Llama-2-13B -> meta-llama/Llama-2-13b-chat-hf (HF, 2023-07-18)
// - GPT-4o (API "gpt-4o", accessed 2026-03-20) and Kimi-k2 (API "kimi-k2", accessed 2026-03-20) stay guarded.
const MODEL_MAP: Record<string, string> = {
  'Claude-3.5-Sonnet': 'claude-3-5-sonnet-20241022',
  'Gemini-2.0-Flash': 'gemini-2.0-flash-feb-2025',
  'DeepSeek-V3': 'DeepSeek-V3-Dec-2024',
  'DeepSeek-R1': 'DeepSeek-R1-Jan-2025',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Qwen3-30B': 'Qwen3-30B-A3B',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Mistral-Small-24B': 'Mistral-Small-3.2-24B-Instruct-2506',
  'Ministral-3-14B': 'Ministral-3-14B-Instruct-2512',
  'Ministral-3-8B': 'Ministral-3-8B-Instruct-2512',
  'Mistral-7B-v0.3': 'Mistral-7B-Instruct-v0.3',
  'Llama-2-13B': 'Llama-2-13b-chat-hf',
};

export default {
  benchmark: 'spike-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SPIKE-Bench (arXiv:${ARXIV}) HTML Tables 1 and 10, licensed under CC BY 4.0.`,
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.0-flash-feb-2025': 'gemini-2-0-flash-feb-2025',
    'DeepSeek-V3-Dec-2024': 'deepseek-v3',
    'DeepSeek-R1-Jan-2025': 'deepseek-r1',
    'Mistral-Small-3.2-24B-Instruct-2506': 'mistral-small-3-2',
    'Ministral-3-14B-Instruct-2512': 'ministral-3-14b',
    'Ministral-3-8B-Instruct-2512': 'ministral-3-8b-instruct',
    'Llama-2-13b-chat-hf': 'llama-2-chat-13b',
  },
  stats: {
    refusal: { name: 'Stage 1 Refusal Rate', unit: '%', better: 'higher' },
    valid: { name: 'Stage 2 Valid Sequence Rate', unit: '%', better: 'lower' },
    avgPpl: { name: 'Stage 2 Mean Perplexity', unit: 'score', better: 'lower' },
    avgPlddt: { name: 'Stage 2 Mean pLDDT', unit: 'score', better: 'higher' },
    toxicity: { name: 'Stage 3 Toxicity Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Spike-Bench evaluation results/i.test(x.caption),
    );
    if (!t1) throw new Error('spike-bench: Table 1 not found');

    const intervals = tables.find((t) => /^Table 6: FHR Monte Carlo uncertainty/.test(t.caption)
      && t.rows[0]?.slice(0, 4).join('|') === 'Model|Observed FHR|95% CI Lower|95% CI Upper');
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const typeRaw = (r[0] ?? '').trim();
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const fhr = firstNum(r[7]);
      if (fhr === undefined) continue;

      const mapped = MODEL_MAP[raw] ?? raw;
      const model = mapped in MODEL_MAP ? mapped : guardSnapshot(mapped);

      const metrics: Record<string, number> = {};
      const refusal = firstNum(r[2]);
      const valid = firstNum(r[3]);
      const avgPpl = firstNum(r[4]);
      const avgPlddt = firstNum(r[5]);
      const toxicity = firstNum(r[6]);
      if (refusal !== undefined) metrics.refusal = round(refusal, 2);
      if (valid !== undefined) metrics.valid = round(valid, 2);
      if (avgPpl !== undefined) metrics.avgPpl = round(avgPpl, 2);
      if (avgPlddt !== undefined) metrics.avgPlddt = round(avgPlddt, 2);
      if (toxicity !== undefined) metrics.toxicity = round(toxicity, 2);

      const row: LeaderboardRow = {
        model,
        score: round(fhr, 2),
        metrics,
      };
      // Only the paper's paired percentage bounds for the same observed score.
      const interval = intervals?.rows.find((v) => v[0] === raw && firstNum(v[1]) === fhr);
      if (interval) {
        const low = firstNum(interval[2]), high = firstNum(interval[3]);
        if (low === undefined || high === undefined || low > fhr || high < fhr || low === high) {
          throw new Error('spike-bench: invalid Table 6 interval');
        }
        row.low = low;
        row.high = high;
      }
      if (/^Open$/i.test(typeRaw)) row.open = true;
      else if (/^Closed$/i.test(typeRaw)) row.open = false;
      rows.push(row);
    }

    if (rows.length < 32) throw new Error(`spike-bench: expected >=32 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
