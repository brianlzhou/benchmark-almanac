// Human & GPT-4 Evaluation of LLMs Leaderboard (Hugging Face H4 and Scale AI, June 2023).
// The retired Space's backing datasets (HuggingFaceH4/scale-human-eval, open_llm_leaderboard_oai_evals) are
// private (HTTP 401), so this importer reads the official Hugging Face H4 announcement blog markdown, which
// publishes the full bootstrapped Human Elo and GPT-4 Elo tables with percentile intervals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/huggingface/blog/main/open-llm-leaderboard-rlhf.md';

const CANONICAL: Record<string, string> = {
  'vicuna-13b': 'Vicuna-13B',
  'koala-13b': 'Koala-13B',
  'oasst-12b': 'Oasst-12B',
  'dolly-12b': 'Dolly-12B',
};

function parseInterval(cell: string | undefined): [number, number] | undefined {
  const m = (cell ?? '').match(/(\d+(?:\.\d+)?)\s*(?:↔|<->|-|to)\s*(\d+(?:\.\d+)?)/i);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

const board: Leaderboard = {
  benchmark: 'human-eval-llm-leaderboard',
  static: 'paper',
  url: 'https://huggingface.co/spaces/HuggingFaceH4/human_eval_llm_leaderboard',
  feed: FEED,
  terms: 'Official Hugging Face blog post hosted on GitHub under the huggingface/blog repository license.',
  stats: {
    humanWithTies: { name: 'Human Elo (with ties)', unit: 'elo', better: 'higher', note: 'Bootstrapped median Elo treating Likert 4 and 5 as ties.' },
    gpt4: { name: 'GPT-4 Elo (no ties)', unit: 'elo', better: 'higher', note: 'Bootstrapped median Elo from GPT-4 pairwise comparisons.' },
    gpt4WithTies: { name: 'GPT-4 Elo (with ties)', unit: 'elo', better: 'higher', note: 'Bootstrapped median GPT-4 Elo treating Likert 4 and 5 as ties.' },
  },
  aliases: {
    'Vicuna-13B': 'vicuna-13b-v1-1',
    'Dolly-12B': 'dolly-2-0-12b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = markdownTables(md).filter((t) => /^Model$/i.test(t[0]?.[0] ?? '') && /Elo ranking/i.test(t[0]?.[1] ?? ''));
    // First 4 Elo tables in order: Human (no ties), Human (with ties), GPT-4 (no ties), GPT-4 (with ties)
    if (tables.length < 4) throw new Error(`Expected at least 4 Elo tables in H4 blog, found ${tables.length}`);
    const [humanNoTies, humanTies, gpt4NoTies, gpt4Ties] = tables;

    const byModel = new Map<string, { score: number; low?: number; high?: number; metrics: Record<string, number> }>();
    const canon = (raw: string) => CANONICAL[raw.trim().toLowerCase()];

    for (const r of humanNoTies.slice(1)) {
      const model = canon(r[0] ?? '');
      const score = Number(r[1]);
      if (!model || !Number.isFinite(score)) continue;
      const ci = parseInterval(r[2]);
      byModel.set(model, { score, ...(ci ? { low: ci[0], high: ci[1] } : {}), metrics: {} });
    }
    const attach = (tbl: string[][], key: string) => {
      for (const r of tbl.slice(1)) {
        const model = canon(r[0] ?? '');
        const val = Number(r[1]);
        const entry = model ? byModel.get(model) : undefined;
        if (entry && Number.isFinite(val)) entry.metrics[key] = val;
      }
    };
    attach(humanTies, 'humanWithTies');
    attach(gpt4NoTies, 'gpt4');
    attach(gpt4Ties, 'gpt4WithTies');

    const rows: LeaderboardRow[] = [];
    for (const [model, v] of byModel) {
      rows.push({
        model,
        score: v.score,
        ...(v.low !== undefined && v.high !== undefined ? { low: v.low, high: v.high } : {}),
        date: '2023-06-12',
        metrics: v.metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
