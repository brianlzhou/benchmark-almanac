// ASSET evaluates English sentence simplification with multiple rewriting transformations on 359
// test sentences (10 human references each), scored by SARI (higher is better). The original ACL
// 2020 paper reports only dataset statistics and metric correlations without a model score table.
// This importer reads the official GEM Benchmark live submission scores JSON on Hugging Face for
// the ASSET test split (wiki_auto_asset_turk_test_asset), keeping SARI as the headline and BLEU,
// ROUGE-L, NIST, METEOR and the remaining ASSET measurements as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/datasets/GEM-submissions/submission-scores/resolve/main/filtered_scores.json';

interface GemEntry {
  submission_name?: string;
  param_count?: number | string;
  wiki_auto_asset_turk_test_asset?: {
    sari?: number;
    bleu?: number;
    nist?: number;
    meteor?: number;
    [metric: string]: number | Record<string, number> | undefined;
    rouge1?: Record<string, number>;
    rouge2?: Record<string, number>;
    rougeL?: Record<string, number>;
    bertscore?: Record<string, number>;
    nubia?: Record<string, number>;
  };
}

function cleanName(raw: string): { model: string; setting?: string } {
  if (raw.endsWith(' (Baseline)')) {
    return { model: raw.replace(/ \(Baseline\)$/, '').trim(), setting: 'GEM baseline' };
  }
  if (/^mT5_/i.test(raw)) {
    return { model: raw.replace('_', '-'), setting: 'GEM baseline' };
  }
  if (raw === 't5-small') {
    return { model: 'T5-small', setting: 'Community submission' };
  }
  return { model: raw.trim() };
}

const board: Leaderboard = {
  benchmark: 'asset',
  host: 'GEM Benchmark',
  url: 'https://gem-benchmark.com/results',
  feed,
  terms: 'Public GEM Benchmark submission scores published at https://huggingface.co/datasets/GEM-submissions/submission-scores.',
  stats: {
    meanLength: { name: 'Mean prediction length', unit: 'count' },
    distinct1: { name: 'Distinct-1', unit: 'score' },
    vocabulary1: { name: 'Unigram vocabulary size', unit: 'count' },
    unique1: { name: 'Unique unigrams', unit: 'count' },
    entropy1: { name: 'Unigram entropy', unit: 'score' },
    distinct2: { name: 'Distinct-2', unit: 'score' },
    vocabulary2: { name: 'Bigram vocabulary size', unit: 'count' },
    unique2: { name: 'Unique bigrams', unit: 'count' },
    entropy2: { name: 'Bigram entropy', unit: 'score' },
    conditionalEntropy2: { name: 'Conditional bigram entropy', unit: 'score' },
    msttr100: { name: 'MSTTR-100', unit: 'score' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    rouge1Precision: { name: 'ROUGE-1 precision', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rouge1Recall: { name: 'ROUGE-1 recall', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rouge1F1: { name: 'ROUGE-1 F1', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rouge2Precision: { name: 'ROUGE-2 precision', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rouge2Recall: { name: 'ROUGE-2 recall', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rouge2F1: { name: 'ROUGE-2 F1', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rougeLPrecision: { name: 'ROUGE-L precision', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    rougeLRecall: { name: 'ROUGE-L recall', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    bertscorePrecision: { name: 'BERTScore precision', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    bertscoreRecall: { name: 'BERTScore recall', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    bertscoreF1: { name: 'BERTScore F1', unit: 'score', better: 'higher', note: 'GEM reports this fraction on a zero to one scale.' },
    nubiaSemantic: { name: 'NUBIA semantic relation', unit: 'score' },
    nubiaContradiction: { name: 'NUBIA contradiction', unit: 'score', better: 'lower' },
    nubiaIrrelevancy: { name: 'NUBIA irrelevancy', unit: 'score', better: 'lower' },
    nubiaAgreement: { name: 'NUBIA logical agreement', unit: 'score', better: 'higher' },
    nubiaGrammarRef: { name: 'NUBIA reference grammar', unit: 'score' },
    nubiaGrammarHyp: { name: 'NUBIA hypothesis grammar', unit: 'score' },
    nubia: { name: 'NUBIA score', unit: 'score', better: 'higher' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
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
      const s = entry.wiki_auto_asset_turk_test_asset;
      if (!name || !s || typeof s.sari !== 'number' || !Number.isFinite(s.sari)) continue;
      if (/^This is a/i.test(name)) continue;
      const { model, setting } = cleanName(name);
      const metrics: Record<string, number> = {};
      if (typeof s.bleu === 'number') metrics.bleu = Number(s.bleu.toFixed(3));
      if (typeof s.rougeL?.fmeasure === 'number') metrics.rougeL = Number((s.rougeL.fmeasure * 100).toFixed(2));
      if (typeof s.nist === 'number') metrics.nist = Number(s.nist.toFixed(3));
      if (typeof s.meteor === 'number') metrics.meteor = Number(s.meteor.toFixed(3));
      // These are native GEM values. Only the existing ROUGE-L F-measure uses its legacy scale.
      if (typeof s['mean_pred_length'] === 'number') metrics.meanLength = s['mean_pred_length'];
      if (typeof s['distinct-1'] === 'number') metrics.distinct1 = s['distinct-1'];
      if (typeof s['vocab_size-1'] === 'number') metrics.vocabulary1 = s['vocab_size-1'];
      if (typeof s['unique-1'] === 'number') metrics.unique1 = s['unique-1'];
      if (typeof s['entropy-1'] === 'number') metrics.entropy1 = s['entropy-1'];
      if (typeof s['distinct-2'] === 'number') metrics.distinct2 = s['distinct-2'];
      if (typeof s['vocab_size-2'] === 'number') metrics.vocabulary2 = s['vocab_size-2'];
      if (typeof s['unique-2'] === 'number') metrics.unique2 = s['unique-2'];
      if (typeof s['entropy-2'] === 'number') metrics.entropy2 = s['entropy-2'];
      if (typeof s['cond_entropy-2'] === 'number') metrics.conditionalEntropy2 = s['cond_entropy-2'];
      if (typeof s['msttr-100'] === 'number') metrics.msttr100 = s['msttr-100'];
      if (typeof s['bleurt'] === 'number') metrics.bleurt = s['bleurt'];
      if (typeof s.rouge1?.precision === 'number') metrics.rouge1Precision = s.rouge1?.precision;
      if (typeof s.rouge1?.recall === 'number') metrics.rouge1Recall = s.rouge1?.recall;
      if (typeof s.rouge1?.fmeasure === 'number') metrics.rouge1F1 = s.rouge1?.fmeasure;
      if (typeof s.rouge2?.precision === 'number') metrics.rouge2Precision = s.rouge2?.precision;
      if (typeof s.rouge2?.recall === 'number') metrics.rouge2Recall = s.rouge2?.recall;
      if (typeof s.rouge2?.fmeasure === 'number') metrics.rouge2F1 = s.rouge2?.fmeasure;
      if (typeof s.rougeL?.precision === 'number') metrics.rougeLPrecision = s.rougeL?.precision;
      if (typeof s.rougeL?.recall === 'number') metrics.rougeLRecall = s.rougeL?.recall;
      if (typeof s.bertscore?.precision === 'number') metrics.bertscorePrecision = s.bertscore?.precision;
      if (typeof s.bertscore?.recall === 'number') metrics.bertscoreRecall = s.bertscore?.recall;
      if (typeof s.bertscore?.f1 === 'number') metrics.bertscoreF1 = s.bertscore?.f1;
      if (typeof s.nubia?.semantic_relation === 'number') metrics.nubiaSemantic = s.nubia?.semantic_relation;
      if (typeof s.nubia?.contradiction === 'number') metrics.nubiaContradiction = s.nubia?.contradiction;
      if (typeof s.nubia?.irrelevancy === 'number') metrics.nubiaIrrelevancy = s.nubia?.irrelevancy;
      if (typeof s.nubia?.logical_agreement === 'number') metrics.nubiaAgreement = s.nubia?.logical_agreement;
      if (typeof s.nubia?.grammar_ref === 'number') metrics.nubiaGrammarRef = s.nubia?.grammar_ref;
      if (typeof s.nubia?.grammar_hyp === 'number') metrics.nubiaGrammarHyp = s.nubia?.grammar_hyp;
      if (typeof s.nubia?.nubia_score === 'number') metrics.nubia = s.nubia?.nubia_score;
      const pCount = typeof entry.param_count === 'number' && entry.param_count > 0 ? Number((entry.param_count / 1e9).toFixed(4)) : undefined;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(pCount ? { params: pCount } : {}),
        score: Number(s.sari.toFixed(3)),
        metrics,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
