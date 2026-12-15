// The source reports split averages across Easy and Medium (Table 2) and Hard Serial and Hard Parallel (Table 3). The headline is the unweighted mean across all four difficulty levels, computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'unseentimeqa',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.94/',
  feed: 'https://aclanthology.org/2025.acl-long.94.pdf',
  terms: 'Tables 2 and 3 from the UnSeenTimeQA paper in ACL 2025 (CC BY 4.0).',
  headline: 'Mean accuracy across Easy, Medium, Hard Serial, and Hard Parallel temporal reasoning splits.',
  stats: {
    easyAvg: { name: 'Easy Average', unit: '%' },
    mediumAvg: { name: 'Medium Average', unit: '%' },
    hardSerialAvg: { name: 'Hard (Serial) Average', unit: '%' },
    hardParallelAvg: { name: 'Hard (Parallel) Average', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec1 = sliceBetween(text, /Static-Time\s+Relative-Time\s+Hypothetical-Time\s+Average/, /Table 2:\s*Average accuracy/, 4000);
    const sec2 = sliceBetween(text, /Hard \(Serial\)\s+Hard \(Parallel\)/, /Table 3:\s*Average accuracy/, 4000);
    const byModel = new Map<string, number[]>();
    for (const sec of [sec1, sec2]) {
      for (const rawLine of sec.split(/\r?\n/)) {
        const cleaned = rawLine.replace(/±\d+\.\d+/g, '');
        const m = cleaned.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(?:\d+\.\d+\s+){3}(\d+\.\d+)\s+(?:\d+\.\d+\s+){3}(\d+\.\d+)\s*$/);
        if (!m) continue;
        const name = cleanCell(m[1]);
        if (!name || isRefRow(name)) continue;
        const arr = byModel.get(name) ?? [];
        arr.push(Number(m[2]), Number(m[3]));
        byModel.set(name, arr);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, vals] of byModel) {
      if (vals.length !== 4) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((vals[0] + vals[1] + vals[2] + vals[3]) / 4, 2),
        metrics: {
          easyAvg: vals[0],
          mediumAvg: vals[1],
          hardSerialAvg: vals[2],
          hardParallelAvg: vals[3],
        },
      });
    }
    return rows;
  },
};

export default board;
