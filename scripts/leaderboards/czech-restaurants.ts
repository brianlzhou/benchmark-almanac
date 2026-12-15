// Czech Restaurants evaluates Czech dialogue response generation from structured meaning
// representations. While the original INLG 2019 paper evaluates only ablations of its own TGen
// baseline, the official GEM Benchmark hosts the Czech Restaurants test split (cs_restaurants_test)
// and publishes scores across 15 models (mT5, ByT5, T5, and TGen variants). This importer reads
// the live GEM submission scores JSON on Hugging Face, using BLEU as the headline and keeping
// ROUGE-L, NIST, and METEOR as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/datasets/GEM-submissions/submission-scores/resolve/main/filtered_scores.json';

interface GemEntry {
  submission_name?: string;
  param_count?: number;
  cs_restaurants_test?: {
    bleu?: number;
    nist?: number;
    meteor?: number;
    rougeL?: { fmeasure?: number };
  };
}

function cleanName(raw: string): { model: string; setting?: string } {
  if (raw.endsWith(' (Baseline)')) {
    return { model: raw.replace(/ \(Baseline\)$/, '').trim(), setting: 'GEM baseline' };
  }
  if (/^mT5_/i.test(raw)) {
    return { model: raw.replace('_', '-'), setting: 'GEM baseline' };
  }
  return { model: raw.trim() };
}

const board: Leaderboard = {
  benchmark: 'czech-restaurants',
  host: 'GEM Benchmark',
  url: 'https://gem-benchmark.com/results',
  feed,
  terms: 'Public GEM Benchmark submission scores published at https://huggingface.co/datasets/GEM-submissions/submission-scores.',
  headline: 'GEM reports BLEU, ROUGE-L, NIST, and METEOR on the Czech Restaurants test split. The headline is BLEU.',
  stats: {
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    nist: { name: 'NIST', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<GemEntry[]>(feed);
    if (!Array.isArray(data)) throw new Error('GEM submission scores feed changed');
    const rows: LeaderboardRow[] = [];
    for (const entry of data) {
      const name = entry.submission_name?.trim();
      const s = entry.cs_restaurants_test;
      if (!name || !s || typeof s.bleu !== 'number' || !Number.isFinite(s.bleu)) continue;
      if (/^This is a/i.test(name)) continue;
      const { model, setting } = cleanName(name);
      const metrics: Record<string, number> = {};
      if (typeof s.rougeL?.fmeasure === 'number') metrics.rougeL = Number((s.rougeL.fmeasure * 100).toFixed(2));
      if (typeof s.nist === 'number') metrics.nist = Number(s.nist.toFixed(3));
      if (typeof s.meteor === 'number') metrics.meteor = Number(s.meteor.toFixed(3));
      rows.push({
        model,
        params: typeof entry.param_count === 'number' && Number.isSafeInteger(entry.param_count) && entry.param_count > 0
          ? entry.param_count / 1e9 : undefined,
        ...(setting ? { setting } : {}),
        score: Number(s.bleu.toFixed(3)),
        metrics,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
