// Arena's November 23 launch report. Read the public slope chart without executing any embedded code.
// Its tooltip identifies d as the 3D rating, ci as its ± interval and w as the separate Code Arena rating.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://arena.ai/blog/introducing-the-arena-3d-leaderboard';
const digest = '7008450b11d157a3828939c48b3579957843ceb7ce6992a602f967888c9b5a66';
const snapshot = 'Arena 3D launch, 2026-11-23';
type Rating = { n: string; w: number; d: number; ci: number };

function readChart(html: string): Rating[] {
  if (!html.includes('The 3D leaderboard at launch (Nov 23, 2026 snapshot)') ||
      !html.includes('3D leaderboard score (right)') || !html.includes("3D score's 95% interval") ||
      !html.includes('a Bradley–Terry model turns those human votes') ||
      !html.includes('3D ${r.d.d}') || !html.includes('3D interval: ±${r.d.ci}')) {
    throw new Error('Arena 3D launch snapshot or chart definitions changed');
  }
  const copies = [...html.matchAll(/slope chart\\n\(function\(\)\{\\n const D=(\[\{[^\r\n;]+\}\]);\\n const el=document\.getElementById\('slope'\)/g)];
  if (copies.length !== 2 || copies.some(m => m[1] !== copies[0][1])) throw new Error('Missing or conflicting Arena 3D launch charts');
  const rows: Rating[] = JSON.parse(JSON.parse('"' + copies[0][1] + '"'));
  if (!Array.isArray(rows) || rows.length !== 94 || new Set(rows.map(r => r.n)).size !== rows.length ||
      createHash('sha256').update(JSON.stringify(rows)).digest('hex') !== digest) {
    throw new Error('Arena 3D launch ratings changed');
  }
  return rows;
}

function result({ n, d, ci }: Rating): LeaderboardRow {
  // Keep dated releases apart. The default resolver would remove the date from both Flash names.
  const labels: Record<string, [string, string]> = {
    'DeepSeek-V4.1-Flash-20261017 (Max)': ['DeepSeek-V4.1-Flash-1017', 'Max, 20261017'],
    'DeepSeek-V4.1-Flash-20260910 (Max)': ['DeepSeek-V4.1-Flash (20260910)', 'Max, 20260910'],
    'DeepSeek-V4-Pro (High, 20260813)': ['DeepSeek-V4-Pro-0813', 'High, 20260813'],
    // Keep these public preview labels unlisted when only an unqualified release is available.
    'Seed2.1 Pro Preview': ['Seed2.1 Pro (preview release)', 'Preview'],
    'Gemini 3.1 Pro Preview': ['Gemini 3.1 Pro (preview release)', 'Preview'],
  };
  const suffix = n.match(/^(.+) \((xHigh|High|Max|Medium|Thinking|NVFP4)?(?:, )?(Codex Harness)?\)$/);
  const [model, effort] = labels[n] ?? [suffix?.[1] ?? n, suffix?.[2]];
  const setting = effort ? snapshot + ', ' + effort : snapshot;
  return {
    model, setting, score: d, low: d - ci, high: d + ci,
    ...(suffix?.[3] ? { harness: suffix[3] } : {}),
  };
}

export default {
  benchmark: 'arena-3d',
  static: 'paper',
  url: feed,
  feed,
  host: 'Arena',
  terms: 'Arena publishes these aggregate ratings and intervals in its public 3D launch report. Credit and source link go to Arena.',
  headline: 'Arena reports Bradley–Terry ratings for human votes on 3D requests. Its November 23, 2026 comparison chart names 94 entries.',
  harnesses: 'system',
  async fetch(): Promise<LeaderboardRow[]> {
    return readChart(await fetchText(feed)).map(result);
  },
} satisfies Leaderboard;
