// Interactive RL gyms, simulators, agent sandboxes and linked benchmarks.
// Loads data/gyms.json and joins live GitHub stars and linked benchmarks per build.
import gymsJson from '../../data/gyms.json';
import githubJson from '../../data/github.json';
import { LEADERBOARDS, LEADERBOARDS_RETRIEVED, benchmarks } from './data.ts';
import { areaOf } from './taxonomy.ts';
import type { Gym } from './types.ts';
import {
  computeGymRows,
  computeGymSummary,
  type GymRepoMeta,
  type GymRow,
  type GymSummary,
  type LinkedBenchmark,
} from './gym-analytics.ts';

export type { GymRow, GymSummary, LinkedBenchmark };

export const gyms = gymsJson as Gym[];
export const gymById = new Map(gyms.map((g) => [g.id, g]));

let cachedRows: GymRow[] | undefined;
let cachedRowById: Map<string, GymRow> | undefined;
let cachedBenchToGym: Map<string, { row: GymRow; scope: LinkedBenchmark['gymScope'] }> | undefined;

/** Every tracked RL gym / environment enriched with live stars and linked catalog benchmarks. */
export function allGymRows(): GymRow[] {
  if (!cachedRows) {
    cachedRows = computeGymRows({
      gyms,
      benchmarks,
      boards: LEADERBOARDS,
      asOf: LEADERBOARDS_RETRIEVED ?? undefined,
      github: githubJson as unknown as Record<string, GymRepoMeta>,
      areaOf,
    });
    cachedRowById = new Map(cachedRows.map((r) => [r.gym.id, r]));
    cachedBenchToGym = new Map();
    for (const r of cachedRows) {
      for (const lb of r.linkedBenchmarks) {
        if (!cachedBenchToGym.has(lb.id)) cachedBenchToGym.set(lb.id, { row: r, scope: lb.gymScope });
      }
    }
  }
  return cachedRows;
}

export function gymRowById(id: string): GymRow | undefined {
  if (!cachedRowById) allGymRows();
  return cachedRowById!.get(id);
}

/** Underlying RL gym linked to a cataloged benchmark, if any. */
export function gymForBenchmark(benchmarkId: string): { row: GymRow; scope: LinkedBenchmark['gymScope'] } | undefined {
  if (!cachedBenchToGym) allGymRows();
  return cachedBenchToGym!.get(benchmarkId);
}

let cachedSummary: GymSummary | undefined;

/** Summary metrics and annual launch trend for /gyms/. */
export function gymSummary(): GymSummary {
  if (!cachedSummary) cachedSummary = computeGymSummary(allGymRows());
  return cachedSummary;
}
