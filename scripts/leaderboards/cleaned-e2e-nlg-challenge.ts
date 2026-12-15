// The GEM/e2e_nlg card identifies its data as the cleaned release. Only e2e_nlg_test
// covers the complete test set. Use the original BLEU scale and preserve other measures as published.
import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://huggingface.co/datasets/GEM-submissions/submission-scores/resolve/main/filtered_scores.json';
const split = 'e2e_nlg_test';
const attributes = [
  ['nist', 'NIST'], ['meteor', 'METEOR'], ['bleurt', 'BLEURT'],
  ['rouge1.fmeasure', 'ROUGE-1 F1'], ['rouge1.precision', 'ROUGE-1 precision'], ['rouge1.recall', 'ROUGE-1 recall'],
  ['rouge2.fmeasure', 'ROUGE-2 F1'], ['rouge2.precision', 'ROUGE-2 precision'], ['rouge2.recall', 'ROUGE-2 recall'],
  ['rougeL.fmeasure', 'ROUGE-L F1'], ['rougeL.precision', 'ROUGE-L precision'], ['rougeL.recall', 'ROUGE-L recall'],
  ['bertscore.f1', 'BERTScore F1'], ['bertscore.precision', 'BERTScore precision'], ['bertscore.recall', 'BERTScore recall'],
  ['nubia.nubia_score', 'NUBIA'], ['nubia.semantic_relation', 'NUBIA semantic relation'],
  ['nubia.logical_agreement', 'NUBIA logical agreement'], ['nubia.grammar_hyp', 'NUBIA hypothesis grammar'],
  ['nubia.grammar_ref', 'NUBIA reference grammar', 'neutral'], ['nubia.contradiction', 'NUBIA contradiction', 'lower'],
  ['nubia.irrelevancy', 'NUBIA irrelevancy', 'lower'],
  ['mean_pred_length', 'Mean prediction length', 'neutral'], ['msttr-100', 'MSTTR (100)', 'neutral'],
  ['distinct-1', 'Distinct unigrams', 'neutral'], ['distinct-2', 'Distinct bigrams', 'neutral'],
  ['vocab_size-1', 'Unigram vocabulary size', 'count'], ['vocab_size-2', 'Bigram vocabulary size', 'count'],
  ['unique-1', 'Unique unigrams', 'count'], ['unique-2', 'Unique bigrams', 'count'],
  ['entropy-1', 'Unigram entropy', 'neutral'], ['entropy-2', 'Bigram entropy', 'neutral'],
  ['cond_entropy-2', 'Bigram conditional entropy', 'neutral'],
] as const;

const stats: Record<string, BoardStat> = {};
for (const [key, name, kind] of attributes) {
  stats[key] = { name, unit: kind === 'count' ? 'count' : 'score',
    ...(kind === 'lower' || !kind ? { better: kind ?? 'higher' } : {}) };
}
const groups: Record<string, [string, BoardPart]> = {
  scramble: ['e2e_nlg_challenge_test_scramble', { name: 'Scrambled input', group: 'Test challenge' }],
  parent: ['e2e_nlg_challenge_test_scramble_parent', { name: 'Original input', group: 'Test challenge' }],
};
for (let i = 2; i <= 10; i++) {
  groups['length' + i] = [split + '_contrast_challenge_input_size-input_length_' + i,
    { name: i + ' properties', group: 'Input size' }];
}
function number(x: unknown, key: string): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error('Invalid GEM ' + key);
  return x;
}

type Entry = { submission_name: string; param_count?: string | number; e2e_nlg_test?: Record<string, unknown> };
const board: Leaderboard = {
  benchmark: 'cleaned-e2e-nlg-challenge',
  host: 'GEM Benchmark',
  url: 'https://gem-benchmark.com/results',
  feed,
  terms: 'GEM publishes its submission scores on Hugging Face and documents the cleaned E2E data in the GEM/e2e_nlg dataset card.',
  headline: 'BLEU on the cleaned E2E test set. The input size and scrambling challenges use subsets of that test set.',
  stats,
  parts: Object.fromEntries(Object.entries(groups).map(([key, [, part]]) => [key, part])),
  async fetch() {
    const entries = await fetchJson<Entry[]>(feed);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const entry of entries) {
      const scores = entry[split];
      if (!scores) continue;
      const name = entry.submission_name.trim();
      if (!name || seen.has(name)) throw new Error('Missing or duplicate GEM submission');
      seen.add(name);
      const metrics: Record<string, number> = {};
      for (const [key] of attributes) {
        const [field, sub] = key.split('.');
        const value = scores[field];
        metrics[key] = number(sub ? (value as Record<string, unknown>)?.[sub] : value, key);
      }
      for (const [key, [field]] of Object.entries(groups)) {
        const part = (entry as Record<string, unknown>)[field] as { bleu?: number } | undefined;
        if (part) metrics[key] = number(part.bleu, field);
      }
      const count = Number(entry.param_count);
      const baseline = name.endsWith(' (Baseline)');
      rows.push({
        model: name.replace(/ \(Baseline\)$/, ''), score: number(scores.bleu, 'test BLEU'), metrics,
        ...(baseline ? { setting: 'GEM baseline' } : {}),
        ...(Number.isSafeInteger(count) && count > 0 ? { params: count / 1e9 } : {}),
      });
    }
    if (rows.length < 14) throw new Error('Incomplete GEM E2E scores');
    return rows;
  },
};
export default board;
