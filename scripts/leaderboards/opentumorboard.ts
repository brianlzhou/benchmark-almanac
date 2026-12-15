// OpenTumorBoard: multidisciplinary oncology tumor-board simulation across 611 patient cases.
// Reads the live results.json from the official al1219/OpenTumorBoard-Leaderboard Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/al1219/OpenTumorBoard-Leaderboard';
const FEED = 'https://huggingface.co/spaces/al1219/OpenTumorBoard-Leaderboard/raw/main/results.json';

interface OtbEntry {
  model_id?: string;
  model_name?: string;
  reasoning_mode?: string;
  primary_score?: number;
  output_tokens_mean?: number;
  scores?: {
    bertscore_raw_f1?: number;
    rouge_l_f1?: number;
  };
}

interface OtbFeed {
  leaderboard?: {
    task1?: OtbEntry[];
  };
}

const round2 = (x: number) => Math.round(x * 100) / 100;

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^(?:deepseek-ai\/)?deepseek-v4-(?:flash|pro)$/i.test(s)) {
    return `${s.replace(/^deepseek-ai\//i, '')} (snapshot unspecified)`;
  }
  return s;
}

const board: Leaderboard = {
  benchmark: 'opentumorboard',
  url: URL,
  feed: FEED,
  headline: 'Task 1 Board Simulation conclusion alignment score on a 0 to 5 clinical rubric scale (higher is better).',
  terms: 'Public evaluation JSON hosted in the official al1219/OpenTumorBoard-Leaderboard Hugging Face Space.',
  aliases: {
    'mistralai/Ministral-3-14B-Instruct-2512': 'ministral-3-14b',
  },
  stats: {
    bertscoreF1: { name: 'Raw BERTScore-F1', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L F1', unit: '%', better: 'higher' },
    outputTokens: { name: 'Mean output tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<OtbFeed>(FEED);
    const list = data.leaderboard?.task1 ?? [];
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const raw = (r.model_id ?? r.model_name ?? '').trim();
      if (!raw || typeof r.primary_score !== 'number' || !Number.isFinite(r.primary_score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.scores?.bertscore_raw_f1 === 'number') metrics.bertscoreF1 = round2(r.scores.bertscore_raw_f1 * 100);
      if (typeof r.scores?.rouge_l_f1 === 'number') metrics.rougeL = round2(r.scores.rouge_l_f1 * 100);
      if (typeof r.output_tokens_mean === 'number' && r.output_tokens_mean > 0) {
        metrics.outputTokens = Math.round(r.output_tokens_mean);
      }
      const setting = r.reasoning_mode === 'reasoning' ? 'reasoning' : r.reasoning_mode === 'non_reasoning' ? 'non-reasoning' : undefined;
      rows.push({
        model: normalizeModel(raw),
        score: round2(r.primary_score),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`OpenTumorBoard returned too few Task 1 rows: ${rows.length}`);
    return rows;
  },
};

export default board;
