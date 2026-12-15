import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2502.11569';

// Paper Section 4 and Table 12 confirm all Table 3 entries are Instruct checkpoints.
// We include only full-precision unquantized (Quantization === "None") rows so quantized
// variants are never credited to full-precision catalog models.
// Mistral-7B-Instruct-v0.3 is not in data/models.json (only base mistral-7b-v0-3 is), so it
// stays an unlisted entry rather than mis-crediting Instruct to base.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5|0.5B': 'Qwen2.5-0.5B',
  'Qwen2.5|1.5B': 'Qwen2.5-1.5B',
  'Qwen2.5|3B': 'Qwen2.5-3B',
  'Qwen2.5|7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5|14B': 'Qwen2.5-14B',
  'Qwen2.5|32B': 'Qwen2.5-32B-Instruct',
  'Qwen2|0.5B': 'Qwen2-0.5B-Instruct',
  'Qwen2|1.5B': 'Qwen2-1.5B-Instruct',
  'Qwen2|7B': 'Qwen2-7B-Instruct',
  'Llama3.2|1B': 'Llama 3.2 1B',
  'Llama3.2|3B': 'Llama-3.2-3B-Instruct',
  'Llama3.1|8B': 'Llama-3.1-8B-Instruct',
  'Llama3.1|70B': 'Llama-3.1-70B-Instruct',
  'Mistral v0.3|7B': 'Mistral-7B-Instruct-v0.3',
  'Mistral Nemo|12B': 'Mistral NeMo',
  'Phi-3.5|3.8B': 'Phi-3.5-mini',
  'Phi-3-small|7B': 'Phi-3 Small 8K Instruct',
  'SmolLM2|1.7B': 'SmolLM2-1.7B-Instruct',
  'Hymba|1.5B': 'Hymba-1.5B-Instruct',
};

export default {
  benchmark: 'thinkslm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ThinkSLM (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  headline: 'Overall average reasoning accuracy (%) of full-precision unquantized small language models across GSM8K, ARC-Easy, ARC-Challenge, CommonsenseQA, and algorithmic sorting from Table 3, with per-benchmark accuracies in parts and GPU memory and disk usage in stats.',
  parts: {
    gsm8k: { name: 'GSM8K', group: 'Reasoning Task' },
    arcEasy: { name: 'ARC-Easy', group: 'Reasoning Task' },
    arcChallenge: { name: 'ARC-Challenge', group: 'Reasoning Task' },
    commonsenseQa: { name: 'CommonsenseQA', group: 'Reasoning Task' },
    sortingAvg: { name: 'Sorting Average', group: 'Reasoning Task' },
  },
  stats: {
    gpuMemory: { name: 'GPU Memory', unit: 'gb', better: 'lower', note: 'Peak GPU memory requirement in GB from Table 3.' },
    diskSpace: { name: 'Disk Space', unit: 'gb', better: 'lower', note: 'Model disk footprint in GB from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = parseLtxSpanTables(html).find(
      (t) => /Table 3:/i.test(t.caption) && /ThinkSLM Leaderboard/i.test(t.caption),
    );
    if (!t3) throw new Error('thinkslm: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const fam = (r[0] ?? '').trim();
      const param = (r[1] ?? '').trim();
      const quant = (r[2] ?? '').trim();
      if (!fam || !param || quant !== 'None') continue;

      const overall = firstNum(r[10]);
      if (overall === undefined) continue;

      const key = `${fam}|${param}`;
      const modelName = MODEL_MAP[key] ?? `${fam}-${param}`;

      const metrics: Record<string, number> = {};
      const gpu = firstNum(r[3]);
      const disk = firstNum(r[4]);
      const gsm = firstNum(r[5]);
      const arcE = firstNum(r[6]);
      const arcC = firstNum(r[7]);
      const csqa = firstNum(r[8]);
      const sort = firstNum(r[9]);

      if (gsm !== undefined) metrics.gsm8k = round(gsm, 2);
      if (arcE !== undefined) metrics.arcEasy = round(arcE, 2);
      if (arcC !== undefined) metrics.arcChallenge = round(arcC, 2);
      if (csqa !== undefined) metrics.commonsenseQa = round(csqa, 2);
      if (sort !== undefined) metrics.sortingAvg = round(sort, 2);
      if (gpu !== undefined) metrics.gpuMemory = round(gpu, 2);
      if (disk !== undefined) metrics.diskSpace = round(disk, 2);

      rows.push({
        model: guardSnapshot(modelName),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length !== 19) throw new Error(`thinkslm: expected 19 unquantized rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
