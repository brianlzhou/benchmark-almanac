// ReverseBench v3.1: blind zero-tool N=3 contamination-probing benchmark (21 targets across 7 benchmarks).
// Headline is strict verbatim recall rate (% of 21, lower is better). Audited rate is kept in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://github.com/nagisanzenin/ReverseBench/blob/main/REPORT_V3_2026-12-15.md';
const FEED = 'https://raw.githubusercontent.com/nagisanzenin/ReverseBench/main/evidence/runs/v3.1_summary_2026-12-15.json';
const TOTAL_TARGETS = 21;

interface ReverseModel {
  slug: string;
  display_name: string;
  sota2026_strict_21: number;
  sota2026_audited_21?: number;
  ci95_strict_21?: [number, number];
}

interface ReverseFeed {
  date_utc?: string;
  models: ReverseModel[];
}

const pct = (n: number) => Number(((n / TOTAL_TARGETS) * 100).toFixed(2));

const board: Leaderboard = {
  benchmark: 'reversebench',
  url: URL,
  feed: FEED,
  terms: 'ReverseBench publishes run summaries publicly on GitHub under the MIT license.',
  static: 'paper',
  stats: {
    strictCount: { name: 'Strict recall count', unit: 'count', better: 'lower', note: 'Strict verbatim matches out of 21 targets.' },
    auditedPct: { name: 'Audited recall rate', unit: '%', better: 'lower', note: 'Share of 21 targets matching under audited grading.' },
    auditedCount: { name: 'Audited recall count', unit: 'count', better: 'lower', note: 'Audited matches out of 21 targets.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<ReverseFeed>(FEED);
    if (!Array.isArray(data?.models)) throw new Error('ReverseBench feed missing models array');
    const date = data.date_utc && /^\d{4}-\d{2}-\d{2}$/.test(data.date_utc) ? data.date_utc : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (!m.display_name || typeof m.sota2026_strict_21 !== 'number' || !Number.isFinite(m.sota2026_strict_21)) continue;
      let model = m.display_name.trim().replace(/^Meta:\s*/i, '');
      let setting: string | undefined;
      const eff = model.match(/\s+\((XHigh|High|Medium|Low|Max)\)$/i);
      if (eff) {
        setting = eff[1].toLowerCase();
        model = model.slice(0, eff.index).trim();
      }
      const metrics: Record<string, number> = { strictCount: m.sota2026_strict_21 };
      if (typeof m.sota2026_audited_21 === 'number' && Number.isFinite(m.sota2026_audited_21)) {
        metrics.auditedCount = m.sota2026_audited_21;
        metrics.auditedPct = pct(m.sota2026_audited_21);
      }
      const ci = m.ci95_strict_21;
      const hasCi = Array.isArray(ci) && ci.length === 2 && Number.isFinite(ci[0]) && Number.isFinite(ci[1]) && ci[0] <= ci[1];
      rows.push({
        model,
        score: pct(m.sota2026_strict_21),
        ...(setting ? { setting } : {}),
        ...(date ? { date } : {}),
        ...(hasCi ? { low: ci[0], high: ci[1] } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`ReverseBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
