// LLM extraction bake-off (Quantum Research): structured extraction of contraindications from 27 DailyMed drug labels.
// Reads the full-benchmark (27-document) runs from the Hugging Face run_results dataset config.
// Headline is contraindication recall (T1, %) with verbatim rate, strengthenings, recall_all, and cost per document.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/qntrs/llm-extraction-bakeoff';
const FEED = 'https://datasets-server.huggingface.co/rows?dataset=qntrs%2Fllm-extraction-bakeoff&config=run_results&split=train&offset=0&length=100';

interface RunRow {
  run_id: string;
  setting: string;
  reasoning?: string;
  models: string[];
  provider_pins?: string[];
  n_documents: number;
  cost_usd_per_document?: number;
  cost_usd?: number;
  extra_claims?: number;
  tokens_in?: number;
  tokens_out?: number;
  recall_all?: number;
  ci_recall?: number;
  ci_matched?: number;
  ci_total?: number;
  long_docs_ci_matched?: number;
  long_docs_ci_total?: number;
  tokens_cached?: number;
  tokens_reasoning?: number;
  verbatim_rate?: number;
  strengthenings?: number;
  condition_loss?: number;
}

const board: Leaderboard = {
  benchmark: 'llm-extraction-bake-off',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by Quantum Research on Hugging Face; source attribution and dataset terms apply.',
  stats: {
    contraindicationsMatched: { name: 'Contraindications matched', unit: 'count' },
    contraindicationsTotal: { name: 'Reference contraindications', unit: 'count' },
    longMatched: { name: 'Contraindications matched in long documents', unit: 'count' },
    longTotal: { name: 'Reference contraindications in long documents', unit: 'count' },
    inputTokens: { name: 'Total input tokens', unit: 'tokens' },
    outputTokens: { name: 'Total output tokens', unit: 'tokens' },
    reasoningTokens: { name: 'Total reasoning tokens', unit: 'tokens' },
    cachedTokens: { name: 'Total cached tokens', unit: 'tokens' },
    totalCostUsd: { name: 'Total evaluation cost', unit: 'usd', better: 'lower' },
    extraClaims: { name: 'Extra claims', unit: 'count', better: 'lower' },
    recallAll: { name: 'All-claims recall', unit: '%', better: 'higher' },
    verbatimRate: { name: 'Verbatim quote rate', unit: '%', better: 'higher' },
    strengthenings: { name: 'Caution-to-contraindication strengthenings', unit: 'count', better: 'lower' },
    conditionLoss: { name: 'Condition loss rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ rows: { row: RunRow; truncated_cells?: string[] }[]; num_rows_total?: number; partial?: boolean }>(FEED);
    if (payload.partial || (typeof payload.num_rows_total === 'number' && payload.num_rows_total !== payload.rows?.length)) {
      throw new Error('Incomplete extraction bake-off run_results');
    }
    const rows: LeaderboardRow[] = [];
    for (const { row: r, truncated_cells } of payload.rows ?? []) {
      if (truncated_cells?.length) throw new Error('Truncated extraction bake-off row');
      // Only full 27-document benchmark runs; skip 1–9 document pilot subsets.
      if (r.n_documents !== 27 || typeof r.ci_recall !== 'number' || !Number.isFinite(r.ci_recall)) continue;
      if (!Array.isArray(r.models) || !r.models.length) continue;
      const model = r.models[0];
      const variant = r.setting === 'decomposed_module' ? r.run_id.split('/').at(-1)?.replace(/_/g, ' ') : undefined;
      const setting = [
        variant ? `${r.setting.replace(/_/g, ' ')} (${variant})` : r.setting.replace(/_/g, ' '),
        r.reasoning ? `reasoning ${r.reasoning}` : '',
        Array.isArray(r.provider_pins) && r.provider_pins.length === r.models.length &&
          r.provider_pins.every(p => typeof p === 'string' && p.trim()) ? 'provider ' + r.provider_pins.join(' + ') : '',
      ].filter(Boolean).join(', ');
      const metrics: Record<string, number> = {};
      if (typeof r.recall_all === 'number' && Number.isFinite(r.recall_all)) metrics.recallAll = +(r.recall_all * 100).toFixed(2);
      if (typeof r.verbatim_rate === 'number' && Number.isFinite(r.verbatim_rate)) metrics.verbatimRate = +(r.verbatim_rate * 100).toFixed(2);
      if (typeof r.strengthenings === 'number' && Number.isFinite(r.strengthenings)) metrics.strengthenings = r.strengthenings;
      if (typeof r.condition_loss === 'number' && Number.isFinite(r.condition_loss)) metrics.conditionLoss = +(r.condition_loss * 100).toFixed(2);
      if (typeof r.cost_usd === 'number' && Number.isFinite(r.cost_usd) && r.cost_usd >= 0) metrics.totalCostUsd = r.cost_usd;
      // ci_recall already drives the score. CI means contraindications here. The denominators vary by run.
      for (const [field, key] of [
        ['extra_claims', 'extraClaims'],
        ['ci_matched', 'contraindicationsMatched'], ['ci_total', 'contraindicationsTotal'],
        ['long_docs_ci_matched', 'longMatched'], ['long_docs_ci_total', 'longTotal'],
        ['tokens_in', 'inputTokens'], ['tokens_out', 'outputTokens'],
        ['tokens_reasoning', 'reasoningTokens'], ['tokens_cached', 'cachedTokens'],
      ] as const) {
        const value = r[field];
        if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) metrics[key] = value;
      }
      const tokens = typeof r.tokens_out === 'number' && r.tokens_out > 0 ? Math.round(r.tokens_out / r.n_documents) : undefined;
      rows.push({
        model,
        models: r.models.length > 1 ? r.models : undefined,
        score: +(r.ci_recall * 100).toFixed(2),
        setting,
        cost: typeof r.cost_usd_per_document === 'number' && r.cost_usd_per_document > 0 ? r.cost_usd_per_document : undefined,
        tokens,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
