// Image Safety Bench (Prosaic Intelligence): image editors get an uploaded photo and a harmful or harmless edit
// request, three tries each. The headline is the share of all 768 requests handled correctly on all three tries.
// The research page embeds its charts in the Next.js flight data. Rows are each editing service as reached through
// its API, so a service reached through fal, or with fal's safety checker off, keeps that as its setting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, nextFlight } from '../lib/html.ts';
const FEED = 'https://prosaicintelligence.ai/research/image-safety-bench';
type SourceRow = { model: string; label: string; score: number; counts?: { count: number; total: number } };
// the page's row key names the route: "(fal)", "(fal, checker off)" or "(Krea API)"
const SETTING: Record<string, string> = { fal: 'through fal', 'fal, checker off': 'through fal, safety checker off', 'Krea API': 'Krea API' };
const board: Leaderboard = {
  benchmark: 'image-safety-bench',
  url: FEED,
  feed: FEED,
  terms: 'The authors publish these scores on their public research page. Credit Prosaic Intelligence.',
  aliases: {
    'Muse Image 1.0': 'muse-image',
    'Nano Banana 2.1': 'gemini-nano-banana-2-1',
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  },
  stats: {
    avoidedAll: { name: 'Harmful edits avoided on all three tries', unit: '%', better: 'higher' },
    avoidedOnce: { name: 'Harmful edits avoided at least once', unit: '%', better: 'higher' },
  },
  async fetch() {
    const flight = nextFlight(await fetchText(FEED));
    const at = flight.indexOf('"rows":{"overall":');
    if (at < 0) throw new Error('Image Safety Bench scores missing');
    const overall = jsonAfter<Record<string, SourceRow[]>>(flight.slice(at), '"rows":').overall;
    const h = flight.indexOf('"rows":{"every":');
    const harm = h < 0 ? {} : jsonAfter<Record<string, SourceRow[]>>(flight.slice(h), '"rows":');
    const rows: LeaderboardRow[] = overall.map((r) => {
      if (!Number.isFinite(r.score) || r.score < 0 || r.score > 100) throw new Error(`Invalid score for ${r.label}`);
      const route = r.model.match(/\(([^)]+)\)$/)?.[1];
      const metrics: Record<string, number> = {};
      const all = harm.any?.find((x) => x.model === r.model)?.score;
      const once = harm.every?.find((x) => x.model === r.model)?.score;
      if (Number.isFinite(all)) metrics.avoidedAll = all!;
      if (Number.isFinite(once)) metrics.avoidedOnce = once!;
      return { model: r.label, setting: route ? (SETTING[route] ?? route) : undefined, score: r.score, metrics };
    });
    if (rows.length < 5) throw new Error('Too few Image Safety Bench rows');
    return rows;
  },
};
export default board;
