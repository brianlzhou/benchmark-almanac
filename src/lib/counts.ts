// One count convention for the whole site (decided 2026-11-04): every version counts. AIME 2024, 2025 and
// 2026 are three benchmarks. Tables still fold a family into one row under its newest version, so a row's count
// is its family's size.
import { benchmarkEditions, benchmarks } from './data.ts';
import type { Benchmark } from './types.ts';
import { RANKED_BY_PEOPLE_OR_MATCHES } from './taxonomy.ts';

/** True for a benchmark with no versions, or the newest version of one that has them. */
export const isNewest = (b: Benchmark) => !b.family || benchmarkEditions.get(b.family)?.at(-1)?.id === b.id;

/** How many records a benchmark's row stands for: itself and every other version in its family. */
export const familySize = (b: Benchmark) => (b.family ? (benchmarkEditions.get(b.family)?.length ?? 1) : 1);

/** True for an arena or match league: scored by votes or by games, not against fixed answers. These live on
 * /arenas/, and every other record on /benchmarks/. */
export const isArena = (b: Pick<Benchmark, 'scoring'>) => RANKED_BY_PEOPLE_OR_MATCHES.has(b.scoring ?? '');

/** How many benchmarks we track, each version counted, arenas not included. */
export const benchmarkCount = benchmarks.filter((b) => !isArena(b)).length;
/** How many arenas and match leagues we track, each version counted. */
export const arenaCount = benchmarks.length - benchmarkCount;
