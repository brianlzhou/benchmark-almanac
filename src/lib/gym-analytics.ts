// Pure analytics for interactive RL gyms, simulators, agent sandboxes and linked benchmarks.
// Imports no JSON directly so plain Node unit tests and scripts can import and test every helper.
import { boardKindOf, type BoardKind, type BoardRead } from './board-updates.ts';
import type { Benchmark, Gym, GymDomain, GymKind, RewardKind } from './types.ts';

export interface GymRepoMeta {
  stars?: number;
  license?: string | null;
  pushed?: string | null;
  archived?: boolean;
}

export interface GymAnalyticsInput {
  gyms: Gym[];
  benchmarks: Benchmark[];
  boards: Record<string, BoardRead>;
  asOf?: string;
  github: Record<string, GymRepoMeta>;
  areaOf: (category?: string) => string;
}

export interface LinkedBenchmark {
  id: string;
  name: string;
  area: string;
  released: string;
  gymScope: 'eval-split' | 'built-on' | 'paired-training-gym';
  hasBoard: boolean;
  boardKind: BoardKind;
}

export interface GymRow {
  gym: Gym;
  repoSlug: string | null;
  stars: number | null;
  lastPushed: string | null;
  linkedBenchmarks: LinkedBenchmark[];
  linkedCount: number;
  evalSplitCount: number;
  builtOnCount: number;
  pairedCount: number;
}

export interface GymAnnualPoint {
  year: string;
  total: number;
  simulator: number;
  agentSandbox: number;
  envHub: number;
}

export interface GymSummary {
  totalGyms: number;
  domainsCovered: number;
  verifiableCount: number;
  proceduralCount: number;
  heldOutEvalCount: number;
  linkedBenchmarksTotal: number;
  byKind: Record<GymKind, number>;
  byDomain: Partial<Record<GymDomain, number>>;
  byReward: Partial<Record<RewardKind, number>>;
  annual: GymAnnualPoint[];
}

/** Extract owner/repo from a GitHub URL for joining against data/github.json. */
export function githubSlug(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/github\.com\/([^/\s?#]+\/[^/\s?#]+)/i);
  return m ? m[1].replace(/\.git$/, '') : null;
}

function lookupStars(github: Record<string, GymRepoMeta>, slug: string | null): GymRepoMeta | undefined {
  if (!slug) return undefined;
  if (github[slug]) return github[slug];
  const lo = slug.toLowerCase();
  for (const [k, v] of Object.entries(github)) if (k.toLowerCase() === lo) return v;
  return undefined;
}

/** Compute enriched gym rows with live GitHub stars and linked catalog benchmarks. */
export function computeGymRows(input: GymAnalyticsInput): GymRow[] {
  const byGym = new Map<string, LinkedBenchmark[]>();
  const benchById = new Map(input.benchmarks.map((b) => [b.id, b]));

  const addLink = (gymId: string, b: Benchmark, scope: LinkedBenchmark['gymScope']) => {
    if (!byGym.has(gymId)) byGym.set(gymId, []);
    const list = byGym.get(gymId)!;
    if (list.some((x) => x.id === b.id)) return;
    const board = input.boards[b.id];
    list.push({
      id: b.id,
      name: b.name,
      area: input.areaOf(b.category),
      released: b.released ?? '',
      gymScope: scope,
      hasBoard: !!board,
      boardKind: boardKindOf(board, input.asOf, b.id),
    });
  };

  // Explicit Benchmark.envId links first
  for (const b of input.benchmarks) {
    if (b.envId) {
      addLink(b.envId, b, b.gymScope ?? 'built-on');
    }
  }
  // Companion Gym.benchmarkId back-links
  for (const g of input.gyms) {
    if (g.benchmarkId) {
      const b = benchById.get(g.benchmarkId);
      if (b) addLink(g.id, b, b.gymScope ?? 'eval-split');
    }
  }

  const rows: GymRow[] = input.gyms.map((gym) => {
    const slug = githubSlug(gym.links.repo);
    const meta = lookupStars(input.github, slug);
    const linked = (byGym.get(gym.id) ?? []).sort(
      (a, b) =>
        (a.gymScope === 'eval-split' ? 0 : a.gymScope === 'built-on' ? 1 : 2) -
          (b.gymScope === 'eval-split' ? 0 : b.gymScope === 'built-on' ? 1 : 2) ||
        (b.hasBoard ? 1 : 0) - (a.hasBoard ? 1 : 0) ||
        b.released.localeCompare(a.released) ||
        a.name.localeCompare(b.name),
    );
    return {
      gym,
      repoSlug: slug,
      stars: meta?.stars ?? null,
      lastPushed: meta?.pushed ?? null,
      linkedBenchmarks: linked,
      linkedCount: linked.length,
      evalSplitCount: linked.filter((x) => x.gymScope === 'eval-split').length,
      builtOnCount: linked.filter((x) => x.gymScope === 'built-on').length,
      pairedCount: linked.filter((x) => x.gymScope === 'paired-training-gym').length,
    };
  });

  return rows.sort(
    (a, b) =>
      b.linkedCount - a.linkedCount ||
      (b.stars ?? -1) - (a.stars ?? -1) ||
      (b.gym.released ?? '').localeCompare(a.gym.released ?? '') ||
      a.gym.name.localeCompare(b.gym.name),
  );
}

/** Aggregate summary statistics and annual launch counts across all tracked RL gyms. */
export function computeGymSummary(rows: GymRow[]): GymSummary {
  const domains = new Set<GymDomain>();
  const linkedIds = new Set<string>();
  const byKind: Record<GymKind, number> = { simulator: 0, 'agent-sandbox': 0, 'env-hub': 0 };
  const byDomain: Partial<Record<GymDomain, number>> = {};
  const byReward: Partial<Record<RewardKind, number>> = {};
  const byYear = new Map<string, { simulator: number; agentSandbox: number; envHub: number }>();

  let verifiableCount = 0;
  let proceduralCount = 0;
  let heldOutEvalCount = 0;

  for (const r of rows) {
    const g = r.gym;
    domains.add(g.domain);
    byKind[g.kind]++;
    byDomain[g.domain] = (byDomain[g.domain] ?? 0) + 1;
    byReward[g.reward] = (byReward[g.reward] ?? 0) + 1;
    if (g.reward === 'verifiable') verifiableCount++;
    if (g.taskMode === 'procedural' || g.taskMode === 'both') proceduralCount++;
    if (g.hasHeldOutEval) heldOutEvalCount++;
    for (const lb of r.linkedBenchmarks) linkedIds.add(lb.id);

    const yr = (g.released ?? '').slice(0, 4);
    if (/^\d{4}$/.test(yr)) {
      const bucket = Number(yr) <= 2021 ? '≤2021' : yr;
      const cur = byYear.get(bucket) ?? { simulator: 0, agentSandbox: 0, envHub: 0 };
      if (g.kind === 'simulator') cur.simulator++;
      else if (g.kind === 'agent-sandbox') cur.agentSandbox++;
      else cur.envHub++;
      byYear.set(bucket, cur);
    }
  }

  const orderedYears = ['≤2021', '2022', '2023', '2024', '2025', '2026'];
  const annual: GymAnnualPoint[] = orderedYears.map((year) => {
    const cur = byYear.get(year) ?? { simulator: 0, agentSandbox: 0, envHub: 0 };
    return {
      year,
      total: cur.simulator + cur.agentSandbox + cur.envHub,
      ...cur,
    };
  });

  return {
    totalGyms: rows.length,
    domainsCovered: domains.size,
    verifiableCount,
    proceduralCount,
    heldOutEvalCount,
    linkedBenchmarksTotal: linkedIds.size,
    byKind,
    byDomain,
    byReward,
    annual,
  };
}
