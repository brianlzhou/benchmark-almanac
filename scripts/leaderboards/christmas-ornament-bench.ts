// Christmas Ornament Benchmark (Rapidata) ranks models by human preference on 3D-printable holiday ornaments.
// Scores come from a Bradley-Terry fit rescaled to Elo with 95% confidence intervals, read from benchmark.ai RSC data.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://www.benchmark.ai/christmas-ornaments';
const BENCHMARK_ID = 'bmk_1cTLfqD50rpoaY';

interface RapidataParticipant {
  id: string;
  name: string;
  benchmarkId: string;
  lab?: string | null;
  licenseType?: string | null;
  score: number;
  wins?: number;
  totalMatches?: number;
  responseCount?: number;
  confidenceInterval?: { lowerOffset: number; upperOffset: number } | null;
  cost?: { amountUsd: number; unit: string } | null;
}

function decodeRsc(html: string): string {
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

function extractParticipants(rsc: string): RapidataParticipant[] {
  const byId = new Map<string, RapidataParticipant>();
  let pos = 0;
  const needle = '{"id":"par_';
  while ((pos = rsc.indexOf(needle, pos)) !== -1) {
    let depth = 0;
    let inStr = false;
    let esc = false;
    let end = -1;
    for (let i = pos; i < rsc.length; i++) {
      const ch = rsc[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            end = i + 1;
            break;
          }
        }
      }
    }
    if (end < 0) break;
    try {
      const obj = JSON.parse(rsc.slice(pos, end)) as RapidataParticipant;
      if (obj.benchmarkId === BENCHMARK_ID && obj.name && Number.isFinite(obj.score)) {
        byId.set(obj.id, obj);
      }
    } catch {
      // Ignore malformed fragments.
    }
    pos = end;
  }
  return [...byId.values()];
}

const board: Leaderboard = {
  benchmark: 'christmas-ornament-bench',
  url: URL,
  feed: URL,
  terms: 'Rapidata publishes benchmark.ai results publicly under CC BY-SA 4.0 and robots.txt allows /.',
  stats: {
    responses: { name: 'Human votes', unit: 'count' },
    wins: { name: 'Pairwise wins', unit: 'count', better: 'higher' },
    totalMatches: { name: 'Pairwise matches', unit: 'count' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    pricePerMtok: { name: 'Model token price', unit: 'usd-per-mtok', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const rsc = decodeRsc(html);
    const items = extractParticipants(rsc);
    const rows: LeaderboardRow[] = items.map((item) => {
      const lo = item.confidenceInterval?.lowerOffset;
      const hi = item.confidenceInterval?.upperOffset;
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
      if (item.cost && item.cost.unit === 'UsdPerMillionTokens' && Number.isFinite(item.cost.amountUsd)) {
        metrics.pricePerMtok = item.cost.amountUsd;
      }
      return {
        model: item.name,
        score: item.score,
        low: typeof lo === 'number' && Number.isFinite(lo) && lo > 0 ? item.score - lo : undefined,
        high: typeof hi === 'number' && Number.isFinite(hi) && hi > 0 ? item.score + hi : undefined,
        submitter: item.lab ?? undefined,
        open: item.licenseType === 'Open' ? true : item.licenseType === 'Proprietary' ? false : undefined,
        metrics,
      };
    });
    return checked(rows, 8);
  },
};

export default board;
