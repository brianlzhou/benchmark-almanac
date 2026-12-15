// LiveCVEBench: official leaderboard JSON at livecvebench.github.io/data/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://livecvebench.github.io';
const FEED = 'https://livecvebench.github.io/data/leaderboard.json';

interface CveRun {
  success?: boolean;
  turns?: number;
  tokens?: number;
}
interface LiveCveEntry {
  model: string;
  agent?: string;
  modelType?: string;
  cve_results?: Record<string, CveRun>;
}
interface LiveCveFeed {
  results?: { user_report?: LiveCveEntry[] };
}

const board: Leaderboard = {
  benchmark: 'livecvebench',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  terms: 'Public leaderboard JSON published by the LiveCVEBench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  stats: {
    avg_turns: { name: 'Average turns per CVE', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const data = await fetchJson<LiveCveFeed>(FEED);
    const list = data.results?.user_report ?? [];
    if (!list.length) throw new Error('LiveCVEBench: empty user_report results');

    const rows: LeaderboardRow[] = [];
    for (const e of list) {
      const entries = Object.values(e.cve_results ?? {});
      if (!e.model || !entries.length) continue;
      let ok = 0;
      let tokSum = 0;
      let tokN = 0;
      let turnSum = 0;
      let turnN = 0;
      for (const r of entries) {
        if (r.success) ok++;
        if (typeof r.tokens === 'number' && r.tokens > 0) {
          tokSum += r.tokens;
          tokN++;
        }
        if (typeof r.turns === 'number' && r.turns > 0) {
          turnSum += r.turns;
          turnN++;
        }
      }
      const metrics: Record<string, number> = {};
      if (turnN > 0) metrics.avg_turns = round(turnSum / turnN, 1);
      rows.push({
        model: guardSnapshot(e.model),
        ...(e.agent ? { harness: e.agent } : {}),
        ...(e.modelType === 'open' ? { open: true } : e.modelType === 'closed' ? { open: false } : {}),
        ...(tokN > 0 ? { tokens: Math.round(tokSum / tokN) } : {}),
        score: round((ok / entries.length) * 100),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('LiveCVEBench: no valid rows');
    return rows;
  },
};

export default board;
