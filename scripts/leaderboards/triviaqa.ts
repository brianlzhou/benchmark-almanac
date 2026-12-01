// TriviaQA official CodaLab test leaderboards (Wikipedia and Web domains).
// Uses Full Exact Match (%) as headline score, keeping Full F1, Verified EM, and Verified F1 in metrics.
// Listed in scripts/lib/local-boards.ts because competitions.codalab.org is unreachable from GitHub runners.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const URL = 'https://competitions.codalab.org/competitions/17208';
const FEEDS = [
  { setting: 'Wikipedia domain', url: 'https://competitions.codalab.org/competitions/17208/results/29638/data' },
  { setting: 'Web domain', url: 'https://competitions.codalab.org/competitions/17208/results/29639/data' },
] as const;

function parseScoreCell(cell: string): number | undefined {
  // Format: "89.43 (1)" -> 89.43
  return num(cell.replace(/\s*\(\d+\)\s*$/, '').trim());
}

const board: Leaderboard = {
  benchmark: 'triviaqa',
  url: URL,
  feed: `${FEEDS[0].url} (Wikipedia) and ${FEEDS[1].url} (Web)`,
  terms: 'Public official TriviaQA CodaLab competition result CSVs. The almanac credits and links the official competition.',
  headline: 'Full test-set Exact Match (%) on the official TriviaQA CodaLab Wikipedia and Web leaderboards.',
  parts: {
    verifiedEm: 'Verified EM',
  },
  stats: {
    fullF1: { name: 'Full F1', unit: '%', better: 'higher' },
    verifiedF1: { name: 'Verified F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rows: LeaderboardRow[] = [];
    for (const feed of FEEDS) {
      const csv = await fetchText(feed.url);
      const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) throw new Error(`TriviaQA CodaLab ${feed.setting} CSV empty`);
      const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const userIdx = header.indexOf('user');
      const fullEmIdx = header.indexOf('full-em');
      const fullF1Idx = header.indexOf('full-f1');
      const verEmIdx = header.indexOf('verified-em');
      const verF1Idx = header.indexOf('verified-f1');
      if (userIdx < 0 || fullEmIdx < 0) throw new Error(`TriviaQA CSV missing expected columns: ${header.join(', ')}`);

      for (const line of lines.slice(1)) {
        const cols = line.split(',');
        const user = (cols[userIdx] ?? '').trim();
        const score = parseScoreCell(cols[fullEmIdx] ?? '');
        if (!user || score === undefined) continue;
        const metrics: Record<string, number> = {};
        const fullF1 = fullF1Idx >= 0 ? parseScoreCell(cols[fullF1Idx] ?? '') : undefined;
        const verEm = verEmIdx >= 0 ? parseScoreCell(cols[verEmIdx] ?? '') : undefined;
        const verF1 = verF1Idx >= 0 ? parseScoreCell(cols[verF1Idx] ?? '') : undefined;
        if (fullF1 !== undefined) metrics.fullF1 = fullF1;
        if (verEm !== undefined) metrics.verifiedEm = verEm;
        if (verF1 !== undefined) metrics.verifiedF1 = verF1;
        rows.push({
          model: user,
          score,
          setting: feed.setting,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 TriviaQA CodaLab rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
