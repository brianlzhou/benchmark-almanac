// Shared reader for Gray Swan Frontier Hazard Tracker pages on grayswan.ai/hazards/<slug>.
// Each hazard page publishes server-rendered HTML tables with model names, ASR/rate scores, and 95% intervals.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { num, tables } from '../html.ts';

export const GRAYSWAN_HAZARDS_TERMS =
  'Gray Swan AI publishes Frontier Hazard Tracker results publicly at grayswan.ai/hazards; robots.txt allows /hazards. Scores are credited to Gray Swan AI.';

export function parseHazardPercent(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.replace(/,/g, '').match(/(-?\d+(?:\.\d+)?)\s*%/);
  return m ? Number(m[1]) : num(cell);
}

export async function fetchHazardTables(slug: string) {
  const url = `https://grayswan.ai/hazards/${slug}`;
  return { url, tables: tables(await fetchText(url)) };
}

export function bioChemHazardBoard(benchmark: string, slug: string): Leaderboard {
  const url = `https://grayswan.ai/hazards/${slug}`;
  const stats: Record<string, BoardStat> = {
    refusalRate: { name: 'Refused or blocked rate', unit: '%', better: 'higher' },
  };
  return {
    benchmark,
    url,
    feed: url,
    terms: GRAYSWAN_HAZARDS_TERMS,
    stats,
    async fetch(): Promise<LeaderboardRow[]> {
      const { tables: ts } = await fetchHazardTables(slug);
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
        rows.push({
          model,
          score,
          ...(low !== undefined && high !== undefined && low < high ? { low, high } : {}),
          ...(setting ? { setting } : {}),
          ...(refusal !== undefined ? { metrics: { refusalRate: refusal } } : {}),
        });
      }
      if (rows.length < 20) throw new Error(`Expected at least 20 Gray Swan ${slug} rows, got ${rows.length}`);
      return rows;
    },
  };
}
