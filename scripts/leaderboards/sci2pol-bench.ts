import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.21493';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Grok-3-beta') return 'Grok 3 Beta';
  if (s === 'DeepSeek-R1') return guardSnapshot('DeepSeek-R1');
  if (s === 'Qwen3-235B') return 'Qwen3-235B-A22B (snapshot unspecified)';
  if (s === 'DeepSeek-V3') return guardSnapshot('DeepSeek-V3');
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemma-3-27B') return 'Gemma-3-27B';
  if (s === 'Claude-3.7-Sonnet') return 'Claude-3.7-Sonnet';
  if (s === 'Mistral-Large') return guardSnapshot('Mistral-Large');
  if (s === 'LLaMA-3.3-70B-IT') return 'Llama-3.3-70B-Instruct';
  if (s === 'LLaMA-4-Maverick') return 'Llama-4-Maverick';
  if (s === 'Qwen3-8B') return 'Qwen3-8B';
  if (s === 'Gemma-3-12B') return 'Gemma-3-12B';
  if (s === 'LLaMA-3.1-8B-IT') return 'Llama-3.1-8B-Instruct';
  if (s === 'LLaMA-3.1-8B-SFT') return 'Llama-3.1-8B-Instruct + Sci2Pol-SFT';
  if (s === 'Gemma-3-12B-SFT') return 'Gemma-3-12B + Sci2Pol-SFT';
  if (s === 'Gemma-3-27B-SFT') return 'Gemma-3-27B + Sci2Pol-SFT';
  return s;
}

export default {
  benchmark: 'sci2pol-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Sci2Pol-Bench (arXiv:${ARXIV}, Tables 2 and 3), licensed under CC BY 4.0.`,
  parts: {
    auto: { name: 'Autocompletion (Tasks 1-4)', unit: 'score', better: 'higher' },
    under: { name: 'Understanding (Tasks 5-6)', unit: 'score', better: 'higher' },
    sum: { name: 'Summarization (Tasks 7-10)', unit: 'score', better: 'higher' },
    gene: { name: 'Generation (Tasks 11-15)', unit: 'score', better: 'higher' },
    ver: { name: 'Verification (Tasks 16-18)', unit: 'score', better: 'higher' },
  },
  headline:
    'Average score (0 to 100 scale) across all 18 tasks in five Sci2Pol-Taxonomy categories from Table 2 (13 off-the-shelf LLMs) and Table 3 (three Sci2Pol-Corpus SFT checkpoints) of Sci2Pol-Bench (arXiv:2509.21493), with per-category averages in parts. Higher is better. Undated DeepSeek-R1, DeepSeek-V3, Qwen3-235B-A22B, GPT-4o, and Mistral-Large are guarded, and SFT checkpoints remain separate from base models.',
  aliases: {
    'Grok 3 Beta': 'grok-3',
    'Gemma-3-27B': 'gemma-3-27b',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Llama-4-Maverick': 'llama-4-maverick',
    'Qwen3-8B': 'qwen3-8b',
    'Gemma-3-12B': 'gemma-3-12b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && /Sci2Pol-Bench/i.test(tbl.caption),
    );
    const t3 = tables.find(
      (tbl) => /Table 3:/i.test(tbl.caption) && /Supervised Fine-tuning/i.test(tbl.caption),
    );
    if (!t2 || !t3) throw new Error('sci2pol-bench: Table 2 or Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      if (r.length < 7) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const nums = r.slice(1, 7).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[5],
        metrics: {
          auto: v[0],
          under: v[1],
          sum: v[2],
          gene: v[3],
          ver: v[4],
        },
      });
    }

    // Add only the 3 SFT rows from Table 3 (non-SFT rows duplicate Table 2)
    for (const r of t3.rows.slice(2)) {
      if (r.length < 7) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || !/-SFT$/i.test(rawModel)) continue;
      const nums = r.slice(1, 7).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[5],
        metrics: {
          auto: v[0],
          under: v[1],
          sum: v[2],
          gene: v[3],
          ver: v[4],
        },
      });
    }
    if (rows.length !== 16) throw new Error(`sci2pol-bench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
