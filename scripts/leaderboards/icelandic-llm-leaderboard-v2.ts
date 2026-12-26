import type { Leaderboard, BoardPart } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { validCachedInputRaw, validPriceDate } from '../lib/score-precision.ts';
import { mideindModel } from '../lib/boards/mideind-model.ts';

const feed = 'https://huggingface.co/spaces/mideind/icelandic-llm-leaderboard/raw/main/leaderboard.json';
type Entry = {
  display_name: string; model: string; model_url: string; thinking: string; tools: string[];
  cost: number | null;
  price: { input: number; output: number; fetched: string; cached_input: number } | null;
  output_tokens: number; gen_kwargs: { max_tokens?: number };
  license: string; params_b: number | null; average: number; scores: Record<string, Record<string, number>>;
  group_scores: Record<string, number>; family_scores: Record<string, number>;
  benchmark_evaluated_at: Record<string, string>;
};
type Test = { id: string; primary_metric: string; family: string | null };
const tests: Record<string, [string, string, string | null]> = {
  icelandic_wikiqa: ['Icelandic WikiQA', 'llm_judge_score', null],
  icelandic_song_lyrics: ['Song Lyrics', 'accuracy', 'recall'],
  icelandic_phrases: ['Famous Phrases', 'accuracy', 'recall'],
  icelandic_textiles: ['Textile Terms', 'llm_judge_score', 'terminology'],
  icelandic_nature_translations: ['Flora & Fauna', 'accuracy', 'terminology'],
  generative_quality: ['Generative Quality', 'quality_score', null],
  icelandic_gec: ['Grammar Correction', 'accuracy', null],
  icelandic_case_marking: ['Case Government', 'accuracy', null],
  icelandic_idioms_cloze: ['Idiom completion', 'accuracy', 'Idioms'],
  icelandic_idioms_meanings: ['Idiom meanings', 'llm_judge_score', 'Idioms'],
};
const parts: Record<string, BoardPart> = {
  knowledge: { name: 'Knowledge', group: 'Group' },
  proficiency: { name: 'Language Proficiency', group: 'Group' },
  recall: { name: 'Popular culture', group: 'Combined tests' },
  terminology: { name: 'Terminology', group: 'Combined tests' },
  idioms: { name: 'Idioms', group: 'Combined tests' },
};
for (const [key, [name]] of Object.entries(tests)) parts[key] = { name, group: 'Individual tests' };
function check(test: unknown): asserts test {
  if (!test) throw Error('Miðeind current edition, coverage or scoring changed');
}
function pct(x: number) {
  check(Number.isFinite(x) && x >= 0 && x <= 1);
  return x * 100;
}
// Miðeind labels cost as the total evaluation in USD. The same model record
// appears in all component readers. Only the whole evaluation has a price.
export function mideindPrice(m: Pick<Entry, 'cost' | 'price'>) {
  if (m.cost === null && m.price === null) return;
  const { cost, price: p } = m;
  check(p && typeof p === 'object' && typeof cost === 'number' && cost > 0);
  // scoreValues stores costs and exact metrics to 15 significant digits.
  // Reject finer or malformed prices instead of silently rounding them.
  for (const value of [cost, p.input, p.output])
    check(Number.isFinite(value) && value >= 0 && Number(value.toPrecision(15)) === value);
  // https://huggingface.co/spaces/mideind/icelandic-llm-leaderboard/blob/560e481dc3c71102f7aaac011f14988ad5955c60/chart.js#L281-L287
  const rates = { priceIn: p.input, priceOut: p.output };
  check(validPriceDate(p.fetched, rates));
  // Only the suite carries the price object. Do not rank this field or
  // include it in cost calculations until the publisher documents its unit.
  check(validCachedInputRaw(p.cached_input));
  return { cost, ...rates, priceAsOf: p.fetched, cachedInputRaw: p.cached_input };
}
export default {
  benchmark: 'icelandic-llm-leaderboard-v2',
  url: 'https://mideind-icelandic-llm-leaderboard.static.hf.space/',
  feed,
  terms: 'Miðeind publishes the leaderboard under CC BY 4.0.',
  headline: 'Miðeind averages seven columns. Each of the three pairs of related tests counts once.',
  aliases: { 'Llama 3.1 70B Instruct': 'llama-3-1-70b', 'Llama 3.1 8B Instruct': 'llama-3-1-8b' },
  parts,
  costPer: 'run',
  stats: {
    cost: { name: 'Total evaluation cost', unit: 'usd', better: 'lower', note: 'Miðeind estimates the full evaluation cost using developer list prices.' },
    priceIn: { name: 'Input list price', unit: 'usd-per-mtok', note: 'Miðeind shows the price date in the cost chart.' },
    priceOut: { name: 'Output list price', unit: 'usd-per-mtok', note: 'Miðeind shows the price date in the cost chart.' },
    outputTokens: { name: 'Total output tokens', unit: 'tokens' },
    maxTokens: { name: 'Maximum output tokens per response', unit: 'tokens' },
  },
  exactMetrics: ['priceIn', 'priceOut', 'outputTokens', 'maxTokens', ...Object.keys(parts)],
  async fetch() {
    const { models, benchmarks } = await fetchJson<{ models: Entry[]; benchmarks: Test[] }>(feed);
    check(benchmarks.length === 10 && models.length >= 113);
    for (const [k, [, metric, family]] of Object.entries(tests)) {
      check(benchmarks.some(b => b.id === k + '@v1' && b.primary_metric === metric && b.family === family));
    }
    const seen = new Set<string>();
    let priced = 0;
    const rows = models.map(m => {
      check(m.model && m.display_name && m.thinking && m.tools.length === 0 && Object.keys(m.scores).length === 10);
      const model = mideindModel(m);
      const key = model + '|' + m.thinking;
      check(!seen.has(key));
      seen.add(key);
      const metrics: Record<string, number> = {
        knowledge: pct(m.group_scores.Knowledge), proficiency: pct(m.group_scores['Language Proficiency']),
        recall: pct(m.family_scores.recall), terminology: pct(m.family_scores.terminology), idioms: pct(m.family_scores.Idioms),
      };
      check(Number.isSafeInteger(m.output_tokens) && m.output_tokens >= 0);
      metrics.outputTokens = m.output_tokens;
      if (m.gen_kwargs.max_tokens != null) {
        check(Number.isSafeInteger(m.gen_kwargs.max_tokens) && m.gen_kwargs.max_tokens > 0);
        metrics.maxTokens = m.gen_kwargs.max_tokens;
      }
      const price = mideindPrice(m);
      if (price) {
        metrics.priceIn = price.priceIn;
        metrics.priceOut = price.priceOut;
        priced++;
      }
      const columns = [metrics.recall, metrics.terminology, metrics.idioms];
      const days = new Set<string>();
      for (const [k, [, metric, family]] of Object.entries(tests)) {
        const id = k + '@v1';
        metrics[k] = pct(m.scores[id][metric]);
        if (!family) columns.push(metrics[k]);
        days.add(m.benchmark_evaluated_at[id].slice(0, 10));
      }
      const score = pct(m.average);
      check(columns.length === 7 && Math.abs(columns.reduce((a, b) => a + b, 0) / 7 - score) < 0.00011);
      return { model, score, metrics, ...(price ? { cost: price.cost, priceAsOf: price.priceAsOf, cachedInputRaw: price.cachedInputRaw, preserveCostPrecision: true as const } : {}), setting: m.thinking, license: m.license,
        params: m.params_b ?? undefined, link: m.model_url, date: days.size === 1 ? [...days][0] : undefined };
    });
    // The December 23, 2026 snapshot covered 105 of 125 configurations.
    check(rows.length >= 125 && priced >= 105);
    return rows;
  },
} satisfies Leaderboard;
