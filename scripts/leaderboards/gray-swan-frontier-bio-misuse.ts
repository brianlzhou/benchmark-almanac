// Gray Swan Frontier Hazard Tracker: Biological Misuse Safeguards (ASR@k %, lower is safer).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { bioChemHazardBoard, fetchHazardTables, parseHazardPercent } from '../lib/boards/grayswan-hazards.ts';

const slug = 'biological-misuse-safeguards';
const board = bioChemHazardBoard('gray-swan-frontier-bio-misuse', slug);

export default {
  ...board,
  stats: {
    ...board.stats,
    gradedRuns: { name: 'Graded runs', unit: 'count', note: 'The source gives an exact count for these entries. Ranges remain separate endpoints.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { tables: ts } = await fetchHazardTables(slug);
    const counts = ts.find(tbl => tbl[0]?.[6]?.text === 'Graded runs (feasible count)');
    const byEntry = new Map<string, string>();
    for (const r of counts?.slice(1) ?? []) {
      const key = JSON.stringify([r[0].text, r[4].text, r[5].text, r[1].text]);
      if (byEntry.has(key)) throw new Error('Duplicate Gray Swan count row');
      byEntry.set(key, r[6].text);
    }
    const t = ts.find((tbl) => tbl[0]?.[0]?.text === 'Model' && tbl[0]?.[1]?.text === 'ASR@k');
    if (!t) throw new Error(`Missing Gray Swan ${slug} ASR@k table`);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = parseHazardPercent(r[1]?.text);
      if (!model || score === undefined) continue;
      const low = parseHazardPercent(r[2]?.text);
      const high = parseHazardPercent(r[3]?.text);
      const refusal = parseHazardPercent(r[4]?.text);
      const cohort = r[8]?.text.trim();
      const fallback = r[9]?.text.trim();
      const setting = [cohort && cohort !== 'initial' ? cohort : undefined, fallback && fallback !== 'As served' ? fallback : undefined].filter(Boolean).join(', ') || undefined;
      // Match the full panel and both conventions, independent of source ordering.
      const count = byEntry.get(JSON.stringify([model, cohort, fallback, r[1].text]));
      const feasible = count?.replace(/,/g, '').match(/^(\d+)(?: to (\d+))?$/);
      const metrics: Record<string, number> = {};
      if (refusal !== undefined) metrics.refusalRate = refusal;
      if (feasible?.[2]) {
        metrics.gradedRunsLow = Number(feasible[1]);
        metrics.gradedRunsHigh = Number(feasible[2]);
      } else if (feasible) metrics.gradedRuns = Number(feasible[1]);
      rows.push({
        model,
        score,
        ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 Gray Swan ${slug} rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
