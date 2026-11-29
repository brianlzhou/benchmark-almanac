// EgoPlan-Bench: Benchmarking Multimodal Large Language Models for Human-level Planning.
// Reads the official leaderboard CSV from the ChenYi99/EgoPlan-Bench_Leaderboard Hugging Face Space.
// Headline is Test Split accuracy (%) where reported, falling back to Validation Split only if absent (rows without test split are skipped so all scores share one split).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://huggingface.co/spaces/ChenYi99/EgoPlan-Bench_Leaderboard/raw/main/file/result_egoplan_bench.csv';

const board: Leaderboard = {
  benchmark: 'egoplan-bench',
  url: 'https://huggingface.co/spaces/ChenYi99/EgoPlan-Bench_Leaderboard',
  feed: FEED,
  aliases: {
    'Gemini-Pro-Vision': 'gemini-1-0-pro-vision',
    'LLaVA-1.5': 'llava-v1-5-7b',
    'BLIP-2': 'blip2-flan-t5-xl',
    'InstructBLIP': 'instructblip-flan-t5-xl',
    'InstructBLIP Vicuna': 'instructblip-vicuna-7b',
  },
  terms: 'The EgoPlan-Bench authors publish the leaderboard CSV at https://huggingface.co/spaces/ChenYi99/EgoPlan-Bench_Leaderboard.',
  headline: 'Test split multiple-choice action planning accuracy (%) across first-person egocentric videos.',
  parts: {
    validation: { name: 'Validation split', group: 'Split', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csvRows = parseCsv(await fetchText(FEED));
    if (csvRows.length < 15) throw new Error(`EgoPlan-Bench expected at least 15 rows, got ${csvRows.length}`);
    const rows: LeaderboardRow[] = [];
    for (const r of csvRows) {
      const model = (r.Model ?? '').trim();
      const testScore = num(r['Test Split'] ?? '');
      if (!model || testScore === undefined) continue;
      const metrics: Record<string, number> = {};
      const valScore = num(r['Validation Split'] ?? '');
      if (valScore !== undefined) metrics.validation = valScore;
      const backbone = (r['Large Language Model'] ?? '').replace(/\\-/g, '').trim();
      rows.push({
        model,
        score: testScore,
        setting: backbone && backbone !== '-' ? `LLM backbone: ${backbone}` : undefined,
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`EgoPlan-Bench expected at least 20 test-split rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
