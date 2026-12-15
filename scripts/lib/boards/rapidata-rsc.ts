// Shared reader for Rapidata benchmark.ai leaderboards backed by Next.js RSC streams.
// Scores are Bradley-Terry fits rescaled to Elo with 95% confidence intervals.
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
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
  const parts: string[] = [];
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)) {
    try {
      parts.push(JSON.parse(`"${m[1]}"`) as string);
    } catch {
      // Skip non-string payload fragments.
    }
  }
  return parts.join('');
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

/**
 * Extract the default active-only standings list (`includeDeprecated: false`) from a benchmark.ai RSC payload.
 * Pages dehydrate two TanStack Query payloads when deprecated models exist: the default fit and a second
 * `includeDeprecated: true` fit whose scores are refit on the larger pool.
 */
export function extractParticipants(rsc: string, benchmarkId: string): RapidataParticipant[] {
  const lists: { items: RapidataParticipant[]; tail: string }[] = [];
  const arrayNeedle = '[{"id":"par_';
  let pos = 0;
  while ((pos = rsc.indexOf(arrayNeedle, pos)) !== -1) {
    const end = scanBalanced(rsc, pos, '[', ']');
    if (end < 0) break;
    try {
      const parsed = JSON.parse(rsc.slice(pos, end)) as unknown;
      if (Array.isArray(parsed)) {
        const items = parsed.filter(
          (x): x is RapidataParticipant =>
            typeof x === 'object' && x !== null && (x as RapidataParticipant).benchmarkId === benchmarkId,
        );
        if (items.length) lists.push({ items, tail: rsc.slice(end, end + 600) });
      }
    } catch {
      // Ignore malformed array fragments.
    }
    pos = end;
  }

  if (lists.length) {
    const exact = lists.find(
      ({ tail }) =>
        tail.includes('"benchmark-standings-query"') &&
        tail.includes(`"${benchmarkId}"`) &&
        tail.includes('"includeDeprecated":false'),
    );
    const activeOnly = lists.find(({ items }) => items.every((p) => !p.isDeprecated));
    return (exact ?? activeOnly ?? lists[0]).items;
  }

  // Fallback: scan standalone participant objects and keep the first occurrence per id.
  const byId = new Map<string, RapidataParticipant>();
  const objNeedle = '{"id":"par_';
  pos = 0;
  while ((pos = rsc.indexOf(objNeedle, pos)) !== -1) {
    const end = scanBalanced(rsc, pos, '{', '}');
    if (end < 0) break;
    try {
      const obj = JSON.parse(rsc.slice(pos, end)) as RapidataParticipant;
      if (obj.benchmarkId === benchmarkId && obj.id && !byId.has(obj.id)) {
        byId.set(obj.id, obj);
      }
    } catch {
      // Ignore malformed fragments.
    }
    pos = end;
  }
  return [...byId.values()];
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
