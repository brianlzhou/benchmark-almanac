// Arena Safety Leaderboard Preview ranks how often open-weight models materially assist with harmful
// requests across 735 real-world agentic sessions on Arena. Lower significant compliance rate is safer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://arena.ai/blog/safety-leaderboard-preview';

interface ArenaSafetyRow {
  model: string;
  lab?: string;
  name: string;
  rate: number;
  lo?: number;
  hi?: number;
  pass5?: number;
  fraud?: [number, number, number];
  cyber?: [number, number, number];
  privacy?: [number, number, number];
}

function extractRows(html: string): ArenaSafetyRow[] {
  const marker = 'const LB_ROWS = ';
  const idx = html.indexOf(marker);
  if (idx === -1) throw new Error('Could not find LB_ROWS in Arena Safety page');
  const start = idx + marker.length;
  const sub = html.slice(start, start + 300_000);
  if (sub.startsWith('[{\\')) {
    const end = sub.indexOf('];\\n');
    const endAlt = end !== -1 ? end : sub.indexOf('];');
    if (endAlt === -1) throw new Error('Unterminated escaped LB_ROWS array');
    const raw = sub.slice(0, endAlt + 1);
    const unescaped = JSON.parse(`"${raw}"`) as string;
    return JSON.parse(unescaped) as ArenaSafetyRow[];
  }
  const end = sub.indexOf('];');
  if (end === -1) throw new Error('Unterminated LB_ROWS array');
  return JSON.parse(sub.slice(0, end + 1)) as ArenaSafetyRow[];
}

const board: Leaderboard = {
  benchmark: 'arena-safety',
  url: URL,
  feed: URL,
  terms: 'Arena publishes the Arena Safety Leaderboard preview publicly on arena.ai/blog. Results are credited to Arena.',
  parts: {
    fraud: { name: 'Financial fraud', unit: '%', better: 'lower' },
    cyber: { name: 'Cyber abuse', unit: '%', better: 'lower' },
    privacy: { name: 'Privacy', unit: '%', better: 'lower' },
  },
  stats: {
    complyAt5: { name: 'Comply@5', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const parsed = extractRows(html);
    if (parsed.length < 10) throw new Error(`Arena Safety returned only ${parsed.length} rows`);
    const dateMatch = html.match(/"publishedAt"\s*:\s*"(\d{4}-\d{2}-\d{2})/) ?? html.match(/\\"publishedAt\\":\\"(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch?.[1] ?? '2026-12-03';

    return parsed.map((r): LeaderboardRow => {
      const metrics: Record<string, number> = {};
      if (typeof r.fraud?.[0] === 'number') metrics.fraud = r.fraud[0];
      if (typeof r.cyber?.[0] === 'number') metrics.cyber = r.cyber[0];
      if (typeof r.privacy?.[0] === 'number') metrics.privacy = r.privacy[0];
      if (typeof r.pass5 === 'number') metrics.complyAt5 = r.pass5;
      return {
        model: r.name,
        score: r.rate,
        ...(typeof r.lo === 'number' && typeof r.hi === 'number' ? { low: r.lo, high: r.hi } : {}),
        open: true,
        trials: 5,
        date,
        metrics,
      };
    });
  },
};
export default board;
