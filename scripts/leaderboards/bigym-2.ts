// BiGym2: 20 bimanual mobile manipulation tasks (9 Core + 11 Extended) evaluated across 3 sessions per task.
// Reads the official GitHub board.json (and results.json for learned baseline pi0.5), computing mean success rate (%) across all 20 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://bigym2.github.io/';
const FEED = 'https://raw.githubusercontent.com/bigym2/bigym2.github.io/HEAD/src/data/board.json';

interface EffortRun {
  effort: string;
  tested?: string;
  per: Record<string, number>;
  cost?: { core?: number | null; ext?: number | null };
}

interface BoardModel {
  id: string;
  name: string;
  harness?: string;
  efforts: EffortRun[];
}

interface BoardData {
  updated?: string;
  sessions_per_task?: number;
  core: string[];
  extended: string[];
  models: BoardModel[];
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const board: Leaderboard = {
  benchmark: 'bigym-2',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository JSON for BiGym2 (Apache-2.0 benchmark repository).',
  harnesses: 'system',
  parts: {
    core: { name: 'Core (9 tasks)', group: 'Split' },
    extended: { name: 'Extended (11 tasks)', group: 'Split' },
  },
  stats: {
    coreCostUsd: { name: 'Core split cost', unit: 'usd', better: 'lower' },
    extCostUsd: { name: 'Extended split cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<BoardData>(FEED);
    const core = data.core ?? [];
    const ext = data.extended ?? [];
    const allTasks = [...core, ...ext];
    if (allTasks.length < 15 || !Array.isArray(data.models)) throw new Error('BiGym2 board.json schema changed');
    const sessions = data.sessions_per_task ?? 3;
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      for (const e of m.efforts ?? []) {
        const coreVals = core.map((t) => e.per?.[t]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        const extVals = ext.map((t) => e.per?.[t]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        if (coreVals.length !== core.length || extVals.length !== ext.length) continue;
        const overall = mean([...coreVals, ...extVals]);
        const metrics: Record<string, number> = {
          core: Number(mean(coreVals).toFixed(2)),
          extended: Number(mean(extVals).toFixed(2)),
        };
        const cCore = e.cost?.core;
        const cExt = e.cost?.ext;
        if (typeof cCore === 'number' && Number.isFinite(cCore) && cCore > 0) metrics.coreCostUsd = Number(cCore.toFixed(2));
        if (typeof cExt === 'number' && Number.isFinite(cExt) && cExt > 0) metrics.extCostUsd = Number(cExt.toFixed(2));
        const cost = typeof cCore === 'number' && typeof cExt === 'number' && cCore > 0 && cExt > 0
          ? (cCore + cExt) / (allTasks.length * sessions)
          : undefined;
        rows.push({
          model: m.name,
          score: Number(overall.toFixed(1)),
          setting: e.effort || undefined,
          harness: m.harness || undefined,
          date: e.tested?.slice(0, 10) || data.updated?.slice(0, 10),
          trials: sessions,
          cost,
          metrics,
        });
      }
    }
    if (rows.length < 5) throw new Error(`BiGym2: only ${rows.length} complete rows`);
    return rows;
  },
};

export default board;
