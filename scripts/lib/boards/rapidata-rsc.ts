// Shared reader for Rapidata benchmark.ai leaderboards backed by Next.js RSC streams.
// Scores are Bradley-Terry fits rescaled to Elo with 95% confidence intervals.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { nextFlight } from '../html.ts';
import { checked } from './arxiv-span-tables.ts';

export const RAPIDATA_TERMS =
  'Rapidata publishes benchmark.ai results publicly under CC BY-SA 4.0 and robots.txt allows /.';

export const BASE_RAPIDATA_STATS: Record<string, BoardStat> = {
  responses: { name: 'Human votes', unit: 'count' },
  wins: { name: 'Pairwise wins', unit: 'count', better: 'higher' },
  totalMatches: { name: 'Pairwise matches', unit: 'count' },
  winRate: { name: 'Win rate', unit: '%', better: 'higher' },
};

export const PRICE_PER_MTOK_STAT: Record<string, BoardStat> = {
  pricePerMtok: { name: 'Model token price', unit: 'usd-per-mtok', better: 'lower' },
};

export const PRICE_PER_IMAGE_STAT: Record<string, BoardStat> = {
  pricePerImage: { name: 'Price per image', unit: 'usd', better: 'lower' },
};

export const PRICE_PER_SAMPLE_STAT: Record<string, BoardStat> = {
  pricePerSample: { name: 'Price per sample', unit: 'usd', better: 'lower' },
};

export const PRICE_PER_VIDEO_SECOND_STAT: Record<string, BoardStat> = {
  pricePerVideoSecond: { name: 'Price per video second', unit: 'usd', better: 'lower' },
};

const COST_UNIT_TO_KEY: Record<string, string> = {
  UsdPerMillionTokens: 'pricePerMtok',
  UsdPerImage: 'pricePerImage',
  UsdPerSample: 'pricePerSample',
  UsdPerVideoSecond: 'pricePerVideoSecond',
};

export interface RapidataParticipant {
  id: string;
  name: string;
  benchmarkId: string;
  lab?: string | null;
  proprietaryName?: string | null;
  licenseType?: string | null;
  isDeprecated?: boolean;
  isPublic?: boolean;
  isCandidate?: boolean;
  isEvaluating?: boolean;
  isPartiallyEvaluated?: boolean;
  score: number | null;
  wins?: number;
  totalMatches?: number;
  responseCount?: number;
  confidenceInterval?: { lowerOffset: number; upperOffset: number } | null;
  cost?: { amountUsd: number; unit: string } | null;
}

export interface RapidataBoardOptions {
  benchmark: string;
  url: string;
  benchmarkId: string;
  minRows: number;
  stats?: Record<string, BoardStat>;
  /** Exact raw `name` or `proprietaryName` values to drop (such as a real-footage baseline). */
  exclude?: readonly string[];
  /** Prefer Rapidata's `proprietaryName` display label when present, matching the rendered table (default true). */
  useProprietaryName?: boolean;
  aliases?: Record<string, string>;
}

export function decodeRsc(html: string): string {
  return nextFlight(html);
}

const FILTER_ARRAY_KEYS = [
  'tags',
  'participants',
  'leaderboards',
  'countries',
  'languages',
  'genders',
  'ageBuckets',
  'occupations',
] as const;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function scanBalanced(text: string, start: number, open: string, close: string): number {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
  }
  return -1;
}

function parseJsonRoots(rsc: string): unknown[] {
  const roots: unknown[] = [];
  for (const rawLine of rsc.split('\n')) {
    if (!rawLine.includes('benchmark-standings-query')) continue;
    const prefix = rawLine.match(/^[0-9a-fA-F]+:/);
    let i = prefix ? prefix[0].length : 0;
    while (i < rawLine.length) {
      const ch = rawLine[i];
      if (ch === '{' || ch === '[') {
        const end = scanBalanced(rawLine, i, ch, ch === '{' ? '}' : ']');
        if (end > i) {
          try {
            roots.push(JSON.parse(rawLine.slice(i, end)) as unknown);
            i = end;
            continue;
          } catch {
            // Not a standalone JSON value at this offset; keep scanning.
          }
        }
      }
      i++;
    }
  }
  return roots;
}

function isUnfilteredDefault(params: Record<string, unknown>): boolean {
  if (params.weighted === true) return false;
  for (const key of FILTER_ARRAY_KEYS) {
    const val = params[key];
    if (Array.isArray(val) && val.length > 0) return false;
  }
  return true;
}

interface RawStandings {
  rawItems: unknown[];
  total?: number;
}

function readQueryStandings(query: Record<string, unknown>): RawStandings | undefined {
  let payload: unknown;
  if (isPlainObject(query.state)) {
    if (query.state.status !== undefined && query.state.status !== 'success') return undefined;
    payload = query.state.data;
  } else if ('data' in query) {
    payload = query.data;
  } else {
    return undefined;
  }
  if (Array.isArray(payload)) return { rawItems: payload };
  if (isPlainObject(payload) && Array.isArray(payload.items)) {
    const total = typeof payload.total === 'number' && Number.isFinite(payload.total) ? payload.total : undefined;
    return { rawItems: payload.items, total };
  }
  return undefined;
}

function canonicalSignature(items: RapidataParticipant[]): string {
  const sorted = [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify(sorted);
}

/**
 * Extract the default active-only standings list (`includeDeprecated: false`) from a benchmark.ai RSC payload.
 * Pages dehydrate two TanStack Query objects (`includeDeprecated: false` and `true`) whose Elo scores are refit
 * on different pools. Each `queryKey` and its `includeDeprecated` flag are read strictly from the same parsed
 * enclosing query object as its participant array, and we fail closed if the `false` fit is missing or ambiguous.
 */
export function extractParticipants(rsc: string, benchmarkId: string): RapidataParticipant[] {
  const fits = new Map<string, RapidataParticipant[]>();
  let sawDeprecatedTrue = false;
  let sawMissingFlag = false;

  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) visit(el);
      return;
    }
    if (!isPlainObject(node)) return;

    const qk = node.queryKey;
    if (
      Array.isArray(qk) &&
      qk[0] === 'benchmark-standings-query' &&
      qk[1] === benchmarkId &&
      isPlainObject(qk[2]) &&
      isUnfilteredDefault(qk[2])
    ) {
      const standings = readQueryStandings(node);
      if (standings) {
        const flag = qk[2].includeDeprecated;
        if (flag === true) {
          sawDeprecatedTrue = true;
        } else if (flag !== false) {
          sawMissingFlag = true;
        } else {
          if (standings.total !== undefined && standings.rawItems.length < standings.total) {
            throw new Error(
              `Rapidata ${benchmarkId}: truncated standings query (${standings.rawItems.length} of ${standings.total} items)`,
            );
          }
          const items: RapidataParticipant[] = [];
          for (const el of standings.rawItems) {
            if (!isPlainObject(el)) continue;
            if (typeof el.benchmarkId === 'string' && el.benchmarkId !== benchmarkId) {
              throw new Error(
                `Rapidata ${benchmarkId}: unexpected participant benchmarkId ${el.benchmarkId} inside matching query`,
              );
            }
            if (typeof el.id === 'string' && el.benchmarkId === benchmarkId) {
              items.push(el as unknown as RapidataParticipant);
            }
          }
          if (items.length > 0) {
            fits.set(canonicalSignature(items), items);
          }
        }
        return;
      }
    }

    for (const val of Object.values(node)) visit(val);
  };

  for (const root of parseJsonRoots(rsc)) visit(root);

  if (fits.size === 1) return [...fits.values()][0];
  if (fits.size > 1) {
    throw new Error(
      `Rapidata ${benchmarkId}: ambiguous standings (${fits.size} distinct includeDeprecated=false queries)`,
    );
  }
  if (sawDeprecatedTrue) {
    throw new Error(
      `Rapidata ${benchmarkId}: only includeDeprecated=true standings query found (missing includeDeprecated=false fit)`,
    );
  }
  if (sawMissingFlag) {
    throw new Error(`Rapidata ${benchmarkId}: standings query missing explicit includeDeprecated=false flag`);
  }
  throw new Error(`Rapidata ${benchmarkId}: no matching benchmark-standings-query found in RSC payload`);
}

export function rapidataBoard(options: RapidataBoardOptions): Leaderboard {
  const {
    benchmark,
    url,
    benchmarkId,
    minRows,
    stats = BASE_RAPIDATA_STATS,
    exclude = [],
    useProprietaryName = true,
    aliases,
  } = options;
  const excluded = new Set(exclude);

  return {
    benchmark,
    url,
    feed: url,
    terms: RAPIDATA_TERMS,
    stats,
    ...(aliases ? { aliases } : {}),
    async fetch(): Promise<LeaderboardRow[]> {
      const html = await fetchText(url);
      const rsc = decodeRsc(html);
      const items = extractParticipants(rsc, benchmarkId);
      const rows: LeaderboardRow[] = [];

      for (const item of items) {
        if (!item.name || typeof item.score !== 'number' || !Number.isFinite(item.score)) continue;
        if (item.isDeprecated || item.isPublic === false || item.isCandidate) continue;
        if (excluded.has(item.name) || (item.proprietaryName && excluded.has(item.proprietaryName))) continue;

        const lo = item.confidenceInterval?.lowerOffset;
        const hi = item.confidenceInterval?.upperOffset;
        const hasCi =
          typeof lo === 'number' &&
          Number.isFinite(lo) &&
          lo > 0 &&
          typeof hi === 'number' &&
          Number.isFinite(hi) &&
          hi > 0;

        const metrics: Record<string, number> = {};
        if (typeof item.responseCount === 'number' && Number.isFinite(item.responseCount)) {
          metrics.responses = item.responseCount;
        }
        if (typeof item.wins === 'number' && Number.isFinite(item.wins)) {
          metrics.wins = item.wins;
        }
        if (typeof item.totalMatches === 'number' && Number.isFinite(item.totalMatches) && item.totalMatches > 0) {
          metrics.totalMatches = item.totalMatches;
          if (typeof item.wins === 'number' && Number.isFinite(item.wins)) {
            metrics.winRate = Number(((item.wins / item.totalMatches) * 100).toFixed(2));
          }
        }
        if (item.cost && Number.isFinite(item.cost.amountUsd)) {
          const metricKey = COST_UNIT_TO_KEY[item.cost.unit];
          if (metricKey && metricKey in stats) {
            metrics[metricKey] = item.cost.amountUsd;
          }
        }

        const model = useProprietaryName && item.proprietaryName ? item.proprietaryName : item.name;
        const open =
          item.licenseType === 'Open' || item.licenseType === 'OpenSource'
            ? true
            : item.licenseType === 'Proprietary'
              ? false
              : undefined;

        rows.push({
          model,
          score: item.score,
          low: hasCi ? item.score - lo : undefined,
          high: hasCi ? item.score + hi : undefined,
          submitter: item.lab ?? undefined,
          open,
          metrics,
        });
      }

      if (rows.length < minRows) {
        throw new Error(`Rapidata ${benchmark}: only ${rows.length} active rows (expected at least ${minRows})`);
      }
      return checked(rows, minRows);
    },
  };
}
