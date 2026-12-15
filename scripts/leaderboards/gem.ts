// The source reports no overall score. The headline is the plain mean of the 11 parts, computed by
// this importer. GEM (Generation, Evaluation, and Metrics) evaluates natural language generation
// across summarization, data-to-text, simplification, and dialogue tasks. This importer reads the
// official live GEM Benchmark submission scores JSON on Hugging Face and averages ROUGE-L F1
// (scaled 0 to 100) across the 11 GEM v1 test splits that have complete scores for all baseline
// families, leaving out submissions that omit any of the 11 splits (such as ByT5-xl, which lacks
// the two simplification splits).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/datasets/GEM-submissions/submission-scores/resolve/main/filtered_scores.json';

const splits = [
  ['csRestaurants', 'cs_restaurants_test', 'Czech Restaurants'],
  ['e2eNlg', 'e2e_nlg_test', 'E2E NLG'],
  ['mlsumDe', 'mlsum_de_test', 'MLSUM (German)'],
  ['mlsumEs', 'mlsum_es_test', 'MLSUM (Spanish)'],
  ['sgd', 'schema_guided_dialog_test', 'Schema-Guided Dialog'],
  ['totto', 'totto_test', 'ToTTo'],
  ['webNlgEn', 'web_nlg_en_test', 'WebNLG (English)'],
  ['webNlgRu', 'web_nlg_ru_test', 'WebNLG (Russian)'],
  ['asset', 'wiki_auto_asset_turk_test_asset', 'WikiAuto (ASSET)'],
  ['turk', 'wiki_auto_asset_turk_test_turk', 'WikiAuto (TurkCorpus)'],
  ['xsum', 'xsum_test', 'XSum'],
] as const;

type GemSplitScore = {
  rougeL?: { fmeasure?: number };
  bleu?: number;
};

type GemEntry = Record<string, unknown> & {
  submission_name?: string;
  param_count?: number;
};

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
  benchmark: 'gem',
  url: 'https://gem-benchmark.com/results',
  feed,
  terms: 'Public GEM Benchmark submission scores published at https://huggingface.co/datasets/GEM-submissions/submission-scores.',
  headline: 'GEM reports no overall score, so this is the plain mean of ROUGE-L F1 (0 to 100) across the 11 scored GEM v1 test splits.',
  parts: Object.fromEntries(splits.map(([key, , name]) => [key, { name, group: 'Task', unit: 'score' }])),
  stats: {
    meanBleu: { name: 'Mean BLEU (11 splits)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<GemEntry[]>(feed);
    if (!Array.isArray(data)) throw new Error('GEM submission scores feed changed');
    const rows: LeaderboardRow[] = [];
    for (const entry of data) {
      const name = entry.submission_name?.trim();
      if (!name || /^This is a/i.test(name)) continue;
      const metrics: Record<string, number> = {};
      const rls: number[] = [];
      const bleus: number[] = [];
      let complete = true;
      for (const [key, splitKey] of splits) {
        const s = entry[splitKey] as GemSplitScore | undefined;
        const rl = s?.rougeL?.fmeasure;
        if (typeof rl !== 'number' || !Number.isFinite(rl)) {
          complete = false;
          break;
        }
        const scaled = Number((rl * 100).toFixed(2));
        metrics[key] = scaled;
        rls.push(scaled);
        if (typeof s?.bleu === 'number' && Number.isFinite(s.bleu)) bleus.push(s.bleu);
      }
      if (!complete) continue;
      const score = Number((rls.reduce((a, b) => a + b, 0) / rls.length).toFixed(2));
      if (bleus.length === splits.length) {
        metrics.meanBleu = Number((bleus.reduce((a, b) => a + b, 0) / bleus.length).toFixed(2));
      }
      const { model, setting } = cleanName(name);
      rows.push({
        model,
        params: typeof entry.param_count === 'number' && Number.isSafeInteger(entry.param_count) && entry.param_count > 0
          ? entry.param_count / 1e9 : undefined,
        ...(setting ? { setting } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 11);
  },
};

export default board;
