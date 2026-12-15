// The source reports Step Execution Rate (SER) separately for 5 to 10 tasks in Table 2. The headline is the unweighted mean SER across all six task counts (converted to percent), computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function parseModelSetting(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (/-nothinking$/i.test(s)) {
    return { model: guardSnapshot(s.replace(/-nothinking$/i, '')), setting: 'Non-thinking' };
  }
  if (/-thinking$/i.test(s)) {
    return { model: guardSnapshot(s.replace(/-thinking$/i, '')), setting: 'Thinking' };
  }
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'nl-to-schedule',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1648/',
  feed: 'https://aclanthology.org/2026.acl-long.1648.pdf',
  terms: 'Table 2 from the NL-to-Schedule paper in ACL 2026 (CC BY 4.0).',
  headline: 'Mean Step Execution Rate (SER) averaged across 5-task through 10-task scheduling instances.',
  stats: {
    meanTcr: { name: 'Mean Task Completion Rate (TCR)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /#Task=5\s+#Task=6\s+#Task=7/, /percentage of correctly executed steps/, 7000);
    const byModel = new Map<string, { sers: number[]; tcrs: number[] }>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(0\.\d+)\s+(0\.\d+)\s+(?:0\.\d+|-)\s+(0\.\d+)\s+(0\.\d+)\s+(?:0\.\d+|-)\s+(0\.\d+)\s+(0\.\d+)\s+(?:0\.\d+|-)\s*$/,
      );
      if (!m) continue;
      const key = cleanCell(m[1]);
      if (!key || isRefRow(key)) continue;
      const entry = byModel.get(key) ?? { sers: [], tcrs: [] };
      entry.sers.push(Number(m[2]), Number(m[4]), Number(m[6]));
      entry.tcrs.push(Number(m[3]), Number(m[5]), Number(m[7]));
      byModel.set(key, entry);
    }
    const rows: LeaderboardRow[] = [];
    for (const [key, { sers, tcrs }] of byModel) {
      if (sers.length < 6) continue;
      const { model, setting } = parseModelSetting(key);
      const serAvg = sers.reduce((a, b) => a + b, 0) / sers.length;
      const tcrAvg = tcrs.reduce((a, b) => a + b, 0) / tcrs.length;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(serAvg * 100, 2),
        metrics: { meanTcr: round(tcrAvg * 100, 2) },
      });
    }
    return rows;
  },
};

export default board;
