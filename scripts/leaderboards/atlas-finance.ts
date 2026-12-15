// ATLAS-Finance (v1.0.0): task pass rate, distinct from rubric score and pass@3.
// Reads the v1.0 archive JSON from Handshake's benchmark-version API (archive-v1-0).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://joinhandshake.com/research/benchmarks/atlas-finance/?version=archive-v1-0';
const FEED = 'https://joinhandshake.com/api/benchmark-version?slug=atlas-finance&version=archive-v1-0';

interface HandshakeRow {
  model?: string;
  reasoningEffort?: string;
  metrics?: Record<string, number>;
}

const board: Leaderboard = {
  benchmark: 'atlas-finance',
  url: PAGE,
  feed: FEED,
  terms: 'Handshake terms restrict automated extraction. Benchmark Almanac credits Handshake and links the original source.',
  stats: {
    passCiMargin: { name: 'Pass rate 95% CI margin (percentage points)', unit: '%', note: 'The published margin before the lower endpoint is limited to zero.' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher' },
    rubric: { name: 'Rubric score', unit: '%', better: 'higher' },
    minutes: { name: 'Average rollout time', unit: 'minutes', better: 'lower' },
    inputTokens: { name: 'Input tokens per task', unit: 'tokens', better: 'lower' },
  },
  chart: {
    title: 'Performance vs. cost',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
    note: 'Handshake ATLAS-Finance Performance vs. cost scatter plot.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ uploadedResults?: { results?: { version?: string; rows?: HandshakeRow[] } } }>(FEED);
    const results = data.uploadedResults?.results;
    if (results?.version !== 'v1.0.0' || !Array.isArray(results.rows)) {
      throw new Error('ATLAS-Finance v1.0.0 archive JSON missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of results.rows) {
      const m = r.metrics ?? {};
      const model = r.model?.trim();
      const score = m.pass_rate_percent;
      if (!model || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const setting = r.reasoningEffort?.trim().toLowerCase() || undefined;
      const ciMargin = m.pass_95_ci;
      const passAt3 = m.pass_rate_at_3_percent;
      const rubric = m.rubric_score_percent;
      const cost = m.cost_usd_per_task;
      const minutes = m.avg_rollout_time_minutes;
      const inputTokens = m.input_tokens_per_task;
      const tokens = m.output_tokens_per_attempt;

      const metrics: Record<string, number> = {};
      if (typeof ciMargin === 'number' && Number.isFinite(ciMargin)) metrics.passCiMargin = ciMargin;
      if (typeof passAt3 === 'number' && Number.isFinite(passAt3)) metrics.passAt3 = passAt3;
      if (typeof rubric === 'number' && Number.isFinite(rubric)) metrics.rubric = rubric;
      if (typeof minutes === 'number' && Number.isFinite(minutes)) metrics.minutes = minutes;
      if (typeof inputTokens === 'number' && Number.isFinite(inputTokens)) metrics.inputTokens = inputTokens;

      rows.push({
        model,
        setting,
        score,
        ...(typeof ciMargin === 'number' && Number.isFinite(ciMargin)
          ? { low: Number(Math.max(0, score - ciMargin).toFixed(2)), high: Number((score + ciMargin).toFixed(2)) }
          : {}),
        ...(typeof cost === 'number' && Number.isFinite(cost) ? { cost } : {}),
        ...(typeof tokens === 'number' && Number.isFinite(tokens) ? { tokens } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 ATLAS-Finance v1.0 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
