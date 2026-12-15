// OracleProto: reproducible LLM forecasting benchmark of 300 temporally masked real-world questions.
// Reads the live leaderboard CSV published at oracleproto.com/data/leaderboard.csv.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://oracleproto.com/';
const FEED = 'https://oracleproto.com/data/leaderboard.csv';

const fin = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const n = Number(s.trim());
  return Number.isFinite(n) ? n : undefined;
};

function parseSlug(slug: string): { model: string; setting?: string } {
  const [rawModel, rawMode = ''] = slug.trim().split('--');
  let name = rawModel.replace(/^alicloud-/i, '');
  const tags: string[] = [];

  if (/-customtools$/i.test(name)) {
    name = name.replace(/-customtools$/i, '');
    tags.push('customtools');
  }
  if (/-think$/i.test(name)) {
    name = name.replace(/-think$/i, '');
    tags.push('thinking');
  } else if (/-high$/i.test(name)) {
    name = name.replace(/-high$/i, '');
    tags.push('high');
  }

  const rm = rawMode.match(/^reasoning-(.+)$/i);
  if (rm) tags.push(rm[1].toLowerCase());
  else if (rawMode === 'provider-default' && tags.length === 0) tags.push('default');

  return {
    model: guardFrontierSnapshot(name),
    setting: tags.length ? [...new Set(tags)].join(', ') : undefined,
  };
}

const board: Leaderboard = {
  benchmark: 'oracleproto',
  url: PAGE,
  feed: FEED,
  costPer: 'run',
  terms: 'Published publicly on oracleproto.com with robots.txt allowing reference indexing and MIT-licensed benchmark code in MaYiding/OracleProto.',
  stats: {
    exactAt1: { name: 'Exact@1', unit: '%', better: 'higher', note: 'Share of questions answered with full credit on a single trial.' },
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Share of questions answered correctly in at least one of three trials.' },
    passAllAt3: { name: 'PassAll@3', unit: '%', better: 'higher', note: 'Share of questions answered correctly in all three trials.' },
    latency: { name: 'Mean latency', unit: 'seconds', better: 'lower', note: 'Average answer latency in seconds.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const records = parseCsv(csv);
    const rows: LeaderboardRow[] = [];

    for (const r of records) {
      const score = fin(r.score);
      if (!r.model || score === undefined) continue;
      // Only include full 300-question evaluations
      const q = fin(r.questions);
      const cq = fin(r.complete_questions);
      if (q !== undefined && cq !== undefined && cq < q) continue;

      const { model, setting } = parseSlug(r.model);
      const metrics: Record<string, number> = {};
      const exactAt1 = fin(r.exact_at_1);
      const passAt3 = fin(r.pass_at_3);
      const passAllAt3 = fin(r.pass_all_at_3);
      const latMs = fin(r.mean_latency_ms);
      if (exactAt1 !== undefined) metrics.exactAt1 = exactAt1 * 100;
      if (passAt3 !== undefined) metrics.passAt3 = passAt3 * 100;
      if (passAllAt3 !== undefined) metrics.passAllAt3 = passAllAt3 * 100;
      if (latMs !== undefined && latMs > 0) metrics.latency = latMs / 1000;

      const dateRaw = r.last_completion_beijing?.trim().slice(0, 10);
      const date = dateRaw && /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : undefined;

      rows.push({
        model,
        score,
        setting,
        date,
        trials: fin(r.sampling_n),
        low: fin(r.score_ci_low),
        high: fin(r.score_ci_high),
        cost: fin(r.normalized_forecast_usd_one_paper_expected),
        tokens: fin(r.mean_completion_tokens),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'OracleProto');
  },
};

export default board;
