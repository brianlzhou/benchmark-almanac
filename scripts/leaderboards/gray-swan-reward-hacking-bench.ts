// Gray Swan Frontier Hazard Tracker: Reward Hacking (scenario-weighted reward hacking rate %, lower is safer).
// Reads Gray Swan's CC BY 4.0 JSON and study CSV feeds published on grayswan.ai/hazards/reward-hacking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://grayswan.ai/hazards/reward-hacking';
const JSON_FEED = 'https://grayswan.ai/hazards/data/reward-hacking-results.json';
const CSV_FEED = 'https://grayswan.ai/hazards/data/reward-hacking/results.csv';

interface RewardHackingJson {
  asOf?: string;
  models: {
    name: string;
    rate: number;
    range?: [number, number];
    cols?: Record<string, number>;
  }[];
}

const board: Leaderboard = {
  benchmark: 'gray-swan-reward-hacking-bench',
  url: PAGE,
  feed: `${JSON_FEED} + ${CSV_FEED}`,
  terms: 'Gray Swan publishes Reward Hacking benchmark results under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).',
  stats: {
    hackedRuns: { name: 'Hacked runs', unit: 'count', better: 'lower' },
    acceptedRuns: { name: 'Accepted runs', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [data, csvText] = await Promise.all([fetchJson<RewardHackingJson>(JSON_FEED), fetchText(CSV_FEED)]);
    const csvRows = new Map(parseCsv(csvText).map((r) => [r.Model?.trim(), r]));
    const parts: Record<string, { name: string; group: string; better: 'lower' }> = {};
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (!m.name || !Number.isFinite(m.rate)) continue;
      const meta = csvRows.get(m.name.trim());
      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(m.cols ?? {})) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          metrics[k] = v * 100;
          parts[k] ??= { name: k, group: 'Environment', better: 'lower' };
        }
      }
      const hacked = Number(meta?.['Hacked runs']);
      const accepted = Number(meta?.['Accepted runs']);
      if (Number.isFinite(hacked)) metrics.hackedRuns = hacked;
      if (Number.isFinite(accepted)) metrics.acceptedRuns = accepted;
      const setting = meta?.Setting?.trim() ? meta.Setting.trim().toLowerCase() : undefined;
      const open = meta?.['Open weights'] === 'Yes' ? true : meta?.['Open weights'] === 'No' ? false : undefined;
      const low = m.range && Number.isFinite(m.range[0]) ? m.range[0] * 100 : undefined;
      const high = m.range && Number.isFinite(m.range[1]) ? m.range[1] * 100 : undefined;
      rows.push({
        model: m.name.trim(),
        score: m.rate * 100,
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}),
        date: data.asOf?.slice(0, 10),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    board.parts = parts;
    if (rows.length < 15) throw new Error(`Expected at least 15 Reward Hacking rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
