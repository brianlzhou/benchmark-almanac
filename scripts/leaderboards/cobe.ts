// CoBe (Counterfactual Benchmark) tests conversational counterfactual text editing across 2,000 scenarios.
// Reads the official paper-results.json feed loaded by the leaderboard at cobe-bench.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://cobe-bench.com/';
const FEED = 'https://cobe-bench.com/eval-results/paper-results.json';

interface CobePayload {
  models: string[];
  overall: Record<string, { accuracy: number; std: number }>;
  by_graph: { values: Record<string, Record<string, number>> };
  by_query: { values: Record<string, Record<string, number>> };
  by_criterion: { values: Record<string, Record<string, number>> };
}

const MODEL_META: Record<string, { name: string; open: boolean; params?: number }> = {
  gpt: { name: 'GPT-5.4-Pro', open: false },
  gemini: { name: 'Gemini-3.1-Pro', open: false },
  claude: { name: 'Claude-Opus-4.7', open: false },
  'gemma-27b': { name: 'Gemma-2-27B', open: true, params: 27 },
  'llama3-70b': { name: 'Llama-3.1-70B', open: true, params: 70 },
  phi4: { name: 'Phi-4', open: true, params: 14 },
  'qwen-7b': { name: 'Qwen-2.5-7B', open: true, params: 7 },
  'mistral-7b': { name: 'Mistral-7B (version unspecified)', open: true, params: 7 },
  'llama3-8b': { name: 'Llama-3.1-8B', open: true, params: 8 },
};

const GRAPHS: [string, string, string][] = [
  ['Chain-like', 'chain', 'Chain'],
  ['Collider-like', 'collider', 'Collider'],
  ['Correlated', 'correlated', 'Correlated'],
  ['Diamond-like', 'diamond', 'Diamond'],
  ['Fork-like', 'fork', 'Fork'],
  ['Hydrid', 'hybrid', 'Hybrid'],
];

const QUERIES: [string, string, string][] = [
  ['A', 'queryA', 'Query phrasing A'],
  ['B', 'queryB', 'Query phrasing B'],
  ['C', 'queryC', 'Query phrasing C'],
];

const CRITERIA: [string, string, string][] = [
  ['upstream', 'failUpstream', 'Upstream failure rate'],
  ['downstream', 'failDownstream', 'Downstream failure rate'],
  ['connectors', 'failConnectors', 'Connector failure rate'],
  ['numeric', 'failNumeric', 'Numeric failure rate'],
  ['latent', 'failLatent', 'Latent failure rate'],
];

const board: Leaderboard = {
  benchmark: 'cobe',
  url: URL,
  feed: FEED,
  terms: 'The CoBe authors publish eval-results/paper-results.json publicly on GitHub Pages at https://cobe-bench.com/.',
  parts: {
    ...Object.fromEntries(GRAPHS.map(([, k, label]) => [k, { name: label, group: 'Causal graph' }])),
    ...Object.fromEntries(QUERIES.map(([, k, label]) => [k, { name: label, group: 'Query phrasing' }])),
  },
  stats: Object.fromEntries(
    CRITERIA.map(([, k, label]) => [k, { name: label, unit: '%', better: 'lower' as const }]),
  ),
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<CobePayload>(FEED);
    if (!Array.isArray(data.models) || data.models.length < 9) throw new Error('Incomplete CoBe model list');

    const rows: LeaderboardRow[] = data.models.map((key) => {
      const meta = MODEL_META[key];
      const ov = data.overall?.[key];
      if (!meta || !ov || !Number.isFinite(ov.accuracy)) {
        throw new Error(`Missing CoBe model metadata or score for ${key}`);
      }
      const metrics: Record<string, number> = {};
      if (Number.isFinite(ov.std)) metrics.std = ov.std;
      for (const [src, dst] of GRAPHS) {
        const v = data.by_graph?.values?.[src]?.[key];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      for (const [src, dst] of QUERIES) {
        const v = data.by_query?.values?.[src]?.[key];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      for (const [src, dst] of CRITERIA) {
        const v = data.by_criterion?.values?.[src]?.[key];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      return {
        model: meta.name,
        score: ov.accuracy,
        open: meta.open,
        params: meta.params,
        trials: 3,
        metrics,
      };
    });
    return checked(rows, 9);
  },
};

export default board;
