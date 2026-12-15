// CUA KnowledgeBench (Coarena): 12-hour horizon computer-use knowledge work pass rate from coarena.ai.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://coarena.ai/benchmark/cua-knowledgework';

interface CuaRow {
  model: string;
  solved?: number;
  distinctTasks?: number;
  successPct: number;
  medianSteps?: number;
  medianSolveTime?: string;
}

interface CuaBlock {
  runs?: number;
  rows: CuaRow[];
}

function parseDurationMinutes(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const h = raw.match(/(\d+(?:\.\d+)?)\s*h/i);
  const m = raw.match(/(\d+(?:\.\d+)?)\s*m/i);
  if (!h && !m) return undefined;
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

const board: Leaderboard = {
  benchmark: 'cua-knowledgebench',
  url: URL,
  feed: URL,
  terms: 'Coarena publishes this public benchmark page under a path permitted by robots.txt. Their site terms apply.',
  headline: 'Success rate across 50 runs (10 tasks by 5 seeds) on the published 12-hour horizon.',
  stats: {
    solved: { name: 'Runs solved', unit: 'count', better: 'higher', note: 'Total episodes solved out of 50.' },
    distinctTasks: { name: 'Distinct tasks solved', unit: 'count', better: 'higher', note: 'Unique tasks solved out of 10.' },
    steps: { name: 'Median steps', unit: 'count', better: 'lower' },
    medianSolveTime: { name: 'Median solve time', unit: 'minutes', better: 'lower' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const flight = nextFlight(html);
    const marker = flight.indexOf('"seedsPerTask":');
    if (marker < 0) throw new Error('CUA KnowledgeBench results block not found in page');
    const objStart = flight.lastIndexOf('{', marker);
    if (objStart < 0) throw new Error('CUA KnowledgeBench object start not found');
    const block = jsonAt<CuaBlock>(flight, objStart);

    const rows: LeaderboardRow[] = [];
    for (const r of block.rows ?? []) {
      if (!r.model || typeof r.successPct !== 'number' || !Number.isFinite(r.successPct)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.solved === 'number' && Number.isFinite(r.solved)) metrics.solved = r.solved;
      if (typeof r.distinctTasks === 'number' && Number.isFinite(r.distinctTasks)) metrics.distinctTasks = r.distinctTasks;
      if (typeof r.medianSteps === 'number' && Number.isFinite(r.medianSteps)) metrics.steps = r.medianSteps;
      const mins = parseDurationMinutes(r.medianSolveTime);
      if (mins !== undefined && Number.isFinite(mins)) metrics.medianSolveTime = mins;

      rows.push({
        model: guardModelSnapshot(r.model),
        score: r.successPct,
        ...(typeof block.runs === 'number' && block.runs > 0 ? { trials: Math.round(block.runs) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
