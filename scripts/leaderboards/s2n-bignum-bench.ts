import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://kings-crown.github.io/s2n-bignum-leaderboard/';
const FEED = 'https://kings-crown.github.io/s2n-bignum-leaderboard/';

interface S2nCategory {
  attempted: number;
  solved: number;
}

interface S2nEntry {
  model: string;
  submitter?: string;
  date?: string;
  badge?: string;
  total_problems: number;
  solved: number;
  benchmark_version?: string;
  categories?: Record<string, S2nCategory>;
  cost_estimate_usd?: number | null;
}

interface S2nData {
  benchmark_version: string;
  total_problems: number;
  entries: S2nEntry[];
}

const board: Leaderboard = {
  benchmark: 's2n-bignum-bench',
  url: URL,
  feed: FEED,
  costPer: 'run',
  headline: 'Verified proof Pass@1 rate on the current benchmark version (2,622 problems), excluding legacy 2,301-problem runs that are not comparable across versions.',
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  parts: {
    bit_vector: { name: 'Bit Vector', group: 'Category' },
    functional_correctness_arm: { name: 'Functional Correctness (ARM)', group: 'Category' },
    functional_correctness_x86: { name: 'Functional Correctness (x86)', group: 'Category' },
    generic: { name: 'Generic', group: 'Category' },
    program_state: { name: 'Program State', group: 'Category' },
  },
  stats: {
    solved: { name: 'Problems Solved', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const data = jsonAfter<S2nData>(html, 'INLINE_DATA = ');
    const currentVersion = data.benchmark_version;

    const rows: LeaderboardRow[] = [];
    for (const e of data.entries ?? []) {
      const ver = e.benchmark_version || `legacy-${e.total_problems || data.total_problems}`;
      if (ver !== currentVersion) continue;
      if (!e.model || !e.total_problems) continue;

      const metrics: Record<string, number> = { solved: e.solved };
      for (const k of ['bit_vector', 'functional_correctness_arm', 'functional_correctness_x86', 'generic', 'program_state']) {
        const cat = e.categories?.[k];
        if (cat && cat.attempted > 0) {
          metrics[k] = round((cat.solved / cat.attempted) * 100, 2);
        }
      }

      const row: LeaderboardRow = {
        model: guardSnapshot(e.model.trim()),
        score: round((e.solved / e.total_problems) * 100, 2),
        metrics,
      };
      const date = isoDate(e.date);
      if (date) row.date = date;
      if (e.submitter) row.submitter = e.submitter.trim();
      if (e.badge === 'open') row.open = true;
      else if (e.badge === 'closed') row.open = false;
      if (typeof e.cost_estimate_usd === 'number' && Number.isFinite(e.cost_estimate_usd)) {
        row.cost = round(e.cost_estimate_usd, 4);
      }
      rows.push(row);
    }
    if (!rows.length) throw new Error('No current-version s2n-bignum-bench rows parsed');
    return rows;
  },
};

export default board;
