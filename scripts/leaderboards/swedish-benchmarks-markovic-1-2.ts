// Markovic Swedish Benchmarks V1.2: composite score across 13 Swedish tasks (75% quality, 25% latency)
// matching the scale and schema of swedish-benchmarks-markovic-1-1.ts.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';

const feed = 'https://markovic.com/swedish_benchmark_V1.2.html';

type Row = {
  model: string;
  overall_score: number;
  coverage: number;
  avg_accuracy: number;
  invalid_predictions: number;
  avg_latency_seconds: number;
  benchmark_scores: { benchmark: string; score: number }[];
};

const board: Leaderboard = {
  benchmark: 'swedish-benchmarks-markovic-1-2',
  url: 'https://markovic.com/swedish-benchmark-v1-2-release.html',
  feed,
  terms: 'The dashboard embeds the scores in its HTML and gives no separate reuse license. Robots.txt allows the feed path.',
  aliases: {
    'zai-org_glm-4.7-flash': 'glm-4-7-flash',
    'nvidia_nemotron-3-nano': 'nemotron-3-nano-30b-a3b',
    'nvidia_nemotron-3-nano-omni': 'nemotron-3-nano-omni-30b-a3b',
    'poolside_laguna-s-2.1': 'laguna-s-2-1',
    'mistralai_ministral-3-14b-reasoning': 'ministral-3-14b',
  },
  parts: {
    new_synonym_benchmark: { name: 'New Synonym Benchmark', unit: '%' },
    sveaknow_culture: { name: 'SveaKnow Culture', unit: '%' },
    sveaknow_economy: { name: 'SveaKnow Economy', unit: '%' },
    sveaknow_society: { name: 'SveaKnow Society', unit: '%' },
    swediagnostics: { name: 'SweDiagnostics', unit: '%' },
    swefaq: { name: 'SweFAQ', unit: '%' },
    swenli: { name: 'SweNLI', unit: '%' },
    sweparaphrase: { name: 'SweParaphrase', unit: '%' },
    swepdf: { name: 'SwePDF', unit: '%' },
    swesat_synonyms: { name: 'SweSAT Synonyms', unit: '%' },
    swewic: { name: 'SweWiC', unit: '%' },
    swewinogender: { name: 'SweWinoGender', unit: '%' },
    swewinograd: { name: 'SweWinograd', unit: '%' },
  },
  stats: {
    accuracy: { name: 'Average accuracy', unit: '%', better: 'higher' },
    latencySeconds: { name: 'Average latency', unit: 'seconds', better: 'lower' },
    invalidPredictions: { name: 'Invalid predictions', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Overall score vs. average latency',
    x: { key: 'latencySeconds', label: 'Average latency', unit: 's', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall score', unit: '%', better: 'higher' },
    note: 'Overall task score against average latency on a log scale, matching the Swedish Benchmarks V1.2 dashboard.',
  },
  async fetch() {
    const data = jsonAfter<{ leaderboard: Row[]; benchmarks: { id: string; label: string }[] }>(
      await fetchText(feed),
      'const dashboard = ',
    );
    if (data.leaderboard.length < 18 || data.benchmarks.length < 13) {
      throw new Error(`Incomplete Swedish Benchmarks V1.2 suite: ${data.leaderboard.length} models`);
    }
    return data.leaderboard.map((r) => {
      if (!r.model || !Number.isFinite(r.overall_score)) throw new Error('Invalid Swedish V1.2 overall score');
      const metrics = Object.fromEntries(r.benchmark_scores.map((s) => [s.benchmark, Math.round(10000 * s.score) / 100]));
      return {
        model: r.model,
        score: Math.round(10000 * r.overall_score) / 100,
        metrics: {
          ...metrics,
          accuracy: Math.round(10000 * r.avg_accuracy) / 100,
          latencySeconds: r.avg_latency_seconds,
          invalidPredictions: r.invalid_predictions,
        },
      };
    });
  },
};

export default board;
