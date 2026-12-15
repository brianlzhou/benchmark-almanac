import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { isoDate, round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://target-bench.github.io/';
const FEED = 'https://target-bench.github.io/resources/results/vggt_omega_leaderboard.json';

interface TargetRow {
  model: string;
  overall_score_mean?: number;
  ade_mean?: number;
  fde_mean?: number;
  miss_rate_mean?: number;
  se_mean?: number;
  ac_mean?: number;
  tags?: (string | { label: string; url?: string })[];
  submitted?: string;
  evaluated?: string;
}

interface TargetData {
  rows: TargetRow[];
}

const board: Leaderboard = {
  benchmark: 'target-bench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public JSON leaderboard on GitHub Pages under their repository and site terms.',
  notModels: /^gt_videos$/i,
  aliases: {
    'wan2.2-ti2v-5B-base': 'wan2-2-ti2v-5b',
  },
  stats: {
    ade: { name: 'Average Displacement Error (ADE)', unit: 'score', better: 'lower' },
    fde: { name: 'Final Displacement Error (FDE)', unit: 'score', better: 'lower' },
    miss_rate: { name: 'Miss Rate (MR)', unit: '%', better: 'lower' },
    se: { name: 'Semantic Efficiency (SE)', unit: 'score', better: 'higher' },
    ac: { name: 'Action Consistency (AC)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<TargetData>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const r of data.rows ?? []) {
      if (!r.model || typeof r.overall_score_mean !== 'number') continue;
      if (/^gt_videos$/i.test(r.model)) continue;

      const metrics: Record<string, number> = {};
      if (typeof r.ade_mean === 'number') metrics.ade = round(r.ade_mean, 3);
      if (typeof r.fde_mean === 'number') metrics.fde = round(r.fde_mean, 3);
      if (typeof r.miss_rate_mean === 'number') metrics.miss_rate = round(r.miss_rate_mean, 1);
      if (typeof r.se_mean === 'number') metrics.se = round(r.se_mean, 3);
      if (typeof r.ac_mean === 'number') metrics.ac = round(r.ac_mean, 3);

      const row: LeaderboardRow = {
        model: r.model.trim(),
        score: round(r.overall_score_mean, 3),
        metrics,
      };
      const tags = (r.tags ?? []).map((t) => (typeof t === 'string' ? t : t.label)).filter(Boolean);
      if (tags.length) row.setting = tags.join(', ');
      const date = isoDate(r.evaluated || r.submitted);
      if (date) row.date = date;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No Target-Bench rows parsed');
    return rows;
  },
};

export default board;
