// Interactive Gibson Benchmark (iGibson 0.5, Stanford University and Google).
// Reads both robot tabs (Turtlebot and Fetch) from the official leaderboard Google Sheet via CSV export
// (docs.google.com robots.txt allows /spreadsheet paths). The published comparison gives path efficiency and physical
// effort equal weight (INS_0.5, alpha = 0.5), which is the headline score (higher is better), with the other four
// alpha weightings (INS_0, INS_0.25, INS_0.75, INS_1) kept in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const SHEET = 'https://docs.google.com/spreadsheets/d/10dHiSdxwyxvRX9-PcaTSzIDjPm3VU5U2zU529rdh4zM';
const TURTLEBOT = `${SHEET}/export?format=csv&gid=0`;
const FETCH_ROBOT = `${SHEET}/export?format=csv&gid=1419353754`;

const board: Leaderboard = {
  benchmark: 'interactive-gibson-benchmark',
  url: `${SHEET}/htmlembed`,
  feed: `${TURTLEBOT} (and Fetch tab gid=1419353754)`,
  terms: 'Public Google Sheet read through its CSV export; docs.google.com robots.txt allows /spreadsheet paths and the sheet states no terms.',
  stats: {
    ins0: { name: 'INS (alpha=0, effort only)', unit: 'score', better: 'higher' },
    ins025: { name: 'INS (alpha=0.25)', unit: 'score', better: 'higher' },
    ins075: { name: 'INS (alpha=0.75)', unit: 'score', better: 'higher' },
    ins1: { name: 'INS (alpha=1, path only)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [turtleCsv, fetchCsv] = await Promise.all([
      fetchText(TURTLEBOT),
      fetchText(FETCH_ROBOT),
    ]);
    const rows: LeaderboardRow[] = [];
    const read = (csv: string, robot: string) => {
      for (const r of parseCsv(csv)) {
        const name = (r[''] ?? Object.values(r)[0] ?? '').trim();
        const score = Number(r['INS_0.5']);
        if (!name || !Number.isFinite(score)) continue;
        const metrics: Record<string, number> = {};
        const pairs: [string, string][] = [
          ['INS_0', 'ins0'],
          ['INS_0.25', 'ins025'],
          ['INS_0.75', 'ins075'],
          ['INS_1', 'ins1'],
        ];
        for (const [col, key] of pairs) {
          const v = Number(r[col]);
          if (r[col]?.trim() && Number.isFinite(v)) metrics[key] = Number(v.toFixed(4));
        }
        rows.push({
          model: name,
          setting: robot,
          score: Number(score.toFixed(4)),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    };
    read(turtleCsv, 'Turtlebot');
    read(fetchCsv, 'Fetch');
    if (rows.length < 9) throw new Error(`Interactive Gibson: expected at least 9 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
