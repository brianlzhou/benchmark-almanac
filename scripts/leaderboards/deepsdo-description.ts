// AstraQ-VL v2, evaluations/deepsdo/metrics/deepsdo_results_corrected.csv, rows 2–6, explicit mean of 102 saved per-item METEOR scores. The paper_tables/deepsdo_original_prompt.csv copy is byte-identical.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const feed = 'https://huggingface.co/grKnight/astraq-vl/resolve/main/evaluations/deepsdo/metrics/deepsdo_results_corrected.csv';

export default {
  benchmark: 'deepsdo-description',
  url: 'https://huggingface.co/grKnight/astraq-vl#deepsdo',
  feed,
  host: 'AstraQ-VL team',
  static: 'paper',
  terms: 'The authors publish the v2 evaluation files in the AstraQ-VL artifact repository under CC BY-SA 4.0.',
  headline: 'The AstraQ-VL team reports mean per-image METEOR for 102 DeepSDO test captions. This measures text overlap with reference captions.',
  stats: {
    bootstrapSeed: { name: 'Bootstrap seed', unit: 'count', note: 'Seed for interval estimation only.' },
    bootstrapResamples: { name: 'Resamples per interval', unit: 'count', note: 'Record-level percentile bootstrap.' },
    images: { name: 'Test images', unit: 'count' },
    valid: { name: 'Valid response rate', unit: '%', better: 'higher' },
    capped: { name: 'Token cap rate', unit: '%', better: 'lower' },
    cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
    cider_lower: { name: 'CIDEr 95% interval lower bound', unit: 'score' },
    cider_upper: { name: 'CIDEr 95% interval upper bound', unit: 'score' },
    rouge_l: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    rouge_l_lower: { name: 'ROUGE-L 95% interval lower bound', unit: 'score' },
    rouge_l_upper: { name: 'ROUGE-L 95% interval upper bound', unit: 'score' },
    bleu_1: { name: 'BLEU-1', unit: 'score', better: 'higher' },
    bleu_1_lower: { name: 'BLEU-1 95% interval lower bound', unit: 'score' },
    bleu_1_upper: { name: 'BLEU-1 95% interval upper bound', unit: 'score' },
    bleu_2: { name: 'BLEU-2', unit: 'score', better: 'higher' },
    bleu_2_lower: { name: 'BLEU-2 95% interval lower bound', unit: 'score' },
    bleu_2_upper: { name: 'BLEU-2 95% interval upper bound', unit: 'score' },
    bleu_3: { name: 'BLEU-3', unit: 'score', better: 'higher' },
    bleu_3_lower: { name: 'BLEU-3 95% interval lower bound', unit: 'score' },
    bleu_3_upper: { name: 'BLEU-3 95% interval upper bound', unit: 'score' },
    bleu_4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    bleu_4_lower: { name: 'BLEU-4 95% interval lower bound', unit: 'score' },
    bleu_4_upper: { name: 'BLEU-4 95% interval upper bound', unit: 'score' },
  },
  async fetch() {
    const names: Record<string, string> = {
      astraq_stage1: 'AstraQ-VL Stage 1', astraq_stage2: 'AstraQ-VL Stage 2', astrollava: 'AstroLLaVA',
      qwen3_vl_4b: 'Qwen3-VL-4B (variant unspecified)', internvl3_5_4b: 'InternVL3.5-4B',
    };
    const results = parseCsv(await fetchText(feed));
    const ci = parseCsv(await fetchText(feed.replace('results_corrected.csv', 'absolute_ci.csv')));
    const rows = results.map(r => {
      if (r.task !== 'caption' || r.n !== '102' || r.condition_id !== 'original_1024' || !names[r.model] ||
          r.meteor_definition !== 'mean of 102 saved per-item METEOR scores') throw new Error('Unknown DeepSDO evaluation');
      const metrics: Record<string, number> = {
        images: numberIn(r.n), valid: 100 * numberIn(r.valid_response_rate), capped: 100 * numberIn(r.token_cap_rate),
      };
      for (const field of ['meteor', 'cider', 'rouge_l', 'bleu_1', 'bleu_2', 'bleu_3', 'bleu_4']) {
        const matching = ci.filter(c => c.model === r.model && c.metric === field && c.condition_id === r.condition_id);
        const c = matching[0];
        if (matching.length !== 1 || c.n_items !== r.n || c.confidence !== '0.95' || c.method !== 'percentile' ||
            numberIn(c.estimate) !== numberIn(r[field])) throw new Error('Mismatched DeepSDO interval ' + field);
        if (c.task !== r.task || c.resampling_unit !== 'record' || !/^\d+$/.test(c.seed) || !/^[1-9]\d*$/.test(c.n_resamples) ||
            !Number.isSafeInteger(+c.seed) || !Number.isSafeInteger(+c.n_resamples)) throw new Error('Invalid DeepSDO resampling metadata');
        if (field === 'meteor') {
          metrics.bootstrapSeed = +c.seed;
          metrics.bootstrapResamples = +c.n_resamples;
          if (numberIn(c.lower) !== numberIn(r.meteor_ci_lower) || numberIn(c.upper) !== numberIn(r.meteor_ci_upper)) {
            throw new Error('Inconsistent METEOR interval');
          }
        } else {
          if (+c.seed !== metrics.bootstrapSeed || +c.n_resamples !== metrics.bootstrapResamples) {
            throw new Error('Inconsistent DeepSDO resampling across metrics');
          }
          metrics[field] = numberIn(r[field]);
          metrics[field + '_lower'] = numberIn(c.lower);
          metrics[field + '_upper'] = numberIn(c.upper);
        }
      }
      return {
        model: names[r.model], score: numberIn(r.meteor), low: numberIn(r.meteor_ci_lower), high: numberIn(r.meteor_ci_upper),
        setting: 'Zero-shot, original prompt, 1,024-token limit', metrics,
      };
    });
    return checked(rows, 5);
  },
} satisfies Leaderboard;
