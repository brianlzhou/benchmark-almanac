// Altered Riddles: reasoning-versus-memorization benchmark on the public development candidate.
// Reads the live core leaderboard JSON published by the author at marcodsn/altered-riddles.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://marcodsn.me/altered-riddles';
const FEED = 'https://raw.githubusercontent.com/marcodsn/altered-riddles/main/results/core/leaderboard.json';

interface AlteredTypeMetrics {
  cor?: number;
  alt_acc?: number;
}

interface AlteredRow {
  id: string;
  model: string;
  thinking?: string;
  mean_output_tokens?: number;
  median_reasoning_tokens?: number;
  samples?: number;
  cor?: number;
  cor_ci95?: [number, number];
  alt_acc?: number;
  original_acc?: number;
  warned_acc?: number;
  by_type?: Record<string, AlteredTypeMetrics>;
}

interface AlteredFeed {
  rows?: AlteredRow[];
}

const TYPES = [
  ['hard_constraint', 'hardConstraint', 'Hard constraint'],
  ['negated_premise', 'negatedPremise', 'Negated premise'],
  ['question_swap', 'questionSwap', 'Question swap'],
  ['stated', 'stated', 'Stated answer'],
  ['trivialized', 'trivialized', 'Trivialized'],
] as const;

const round2 = (x: number) => Math.round(x * 10000) / 100;

function normalizeModel(raw: string): string {
  // Strip provider prefixes ("jalapeno:", "nous:") and ":free" suffix.
  const stripped = raw
    .trim()
    .replace(/^[a-z0-9_-]+:/i, '')
    .replace(/:free$/i, '')
    .trim();
  if (/^(?:deepseek-v4-pro|deepseek-v4-flash)$/i.test(stripped)) {
    return `${stripped} (snapshot unspecified)`;
  }
  return stripped;
}

const board: Leaderboard = {
  benchmark: 'altered-riddles',
  url: URL,
  feed: FEED,
  headline: 'The public candidate reports Conditioned Override Rate (%, lower is better) on altered riddles after the model solves the original riddle.',
  terms: 'Public leaderboard JSON published by Marco De Santis at marcodsn.me/altered-riddles and github.com/marcodsn/altered-riddles.',
  parts: Object.fromEntries(
    TYPES.map(([, key, name]) => [key, { name, group: 'Alteration type', unit: '%', better: 'lower' }]),
  ),
  stats: {
    medianReasoningTokens: { name: 'Median reasoning tokens', unit: 'tokens' },
    altAcc: { name: 'Altered accuracy', unit: '%', better: 'higher' },
    originalAcc: { name: 'Original accuracy', unit: '%', better: 'higher' },
    warnedAcc: { name: 'Warned accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<AlteredFeed>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data.rows ?? []) {
      if (!r.model || typeof r.cor !== 'number' || !Number.isFinite(r.cor)) continue;
      const metrics: Record<string, number> = {};
      for (const [src, dst] of TYPES) {
        const v = r.by_type?.[src]?.cor;
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = round2(v);
      }
      if (typeof r.alt_acc === 'number' && Number.isFinite(r.alt_acc)) metrics.altAcc = round2(r.alt_acc);
      if (typeof r.original_acc === 'number' && Number.isFinite(r.original_acc)) metrics.originalAcc = round2(r.original_acc);
      if (typeof r.warned_acc === 'number' && Number.isFinite(r.warned_acc)) metrics.warnedAcc = round2(r.warned_acc);

      if (typeof r.median_reasoning_tokens === 'number' && Number.isFinite(r.median_reasoning_tokens) && r.median_reasoning_tokens >= 0) {
        metrics.medianReasoningTokens = r.median_reasoning_tokens;
      }
      const setting = r.thinking === 'on' ? 'thinking' : r.thinking === 'off' ? 'non-thinking' : undefined;
      const ci = r.cor_ci95;
      rows.push({
        model: normalizeModel(r.model),
        score: round2(r.cor),
        tokens: typeof r.mean_output_tokens === 'number' && Number.isFinite(r.mean_output_tokens) && r.mean_output_tokens >= 0
          ? r.mean_output_tokens : undefined,
        trials: typeof r.samples === 'number' && Number.isSafeInteger(r.samples) && r.samples > 0 ? r.samples : undefined,
        ...(setting ? { setting } : {}),
        ...(Array.isArray(ci) && Number.isFinite(ci[0]) && Number.isFinite(ci[1])
          ? { low: round2(ci[0]), high: round2(ci[1]) }
          : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Altered Riddles returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
