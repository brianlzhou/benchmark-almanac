// DriveStreamBench evaluates user-conditioned watch-and-notify alerting in streaming driving video.
// Table 3 reports the main L4-Core leaderboard (CoreMacro@2s across five event categories S1 to S5) for 12 models, joined with 95% confidence intervals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.40972v1';
const cleanName = (s: string) => s.replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').trim();

const board: Leaderboard = {
  benchmark: 'drivestreambench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.40972',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.40972 with robots.txt allowing HTML access.',
  parts: {
    s1: { name: 'S1: Lead-vehicle start', unit: '%', better: 'higher' },
    s2: { name: 'S2: Lead-vehicle brake', unit: '%', better: 'higher' },
    s3: { name: 'S3: Traffic-light change', unit: '%', better: 'higher' },
    s4: { name: 'S4: Adjacent cut-in', unit: '%', better: 'higher' },
    s5: { name: 'S5: VRU crossing', unit: '%', better: 'higher' },
  },
  stats: {
    hitAt2s: { name: 'Hit@2s', unit: '%', better: 'higher' },
    nsr: { name: 'Negative silence rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t3 = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'fps' && g[1]?.[9] === 'Core Macro (%)');
    if (!t3) throw new Error('DriveStreamBench Table 3 not found');

    const ciTable = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Core Macro' && g[0]?.[2] === '95% CI');
    const ciMap = new Map<string, { low: number; high: number }>();
    if (ciTable) {
      for (const r of ciTable.slice(1)) {
        const m = (r[2] ?? '').replace(/\s+/g, ' ').match(/\[\s*(?:0\s+)?(\d+(?:\.\d+)?)\s*,\s*(?:0\s+)?(\d+(?:\.\d+)?)\s*\]/);
        const name = cleanName(r[0] ?? '');
        if (name && m) ciMap.set(name.toLowerCase(), { low: Number(m[1]), high: Number(m[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    let openGroup = false;
    for (const r of t3.slice(2)) {
      const model = cleanName(r[0] ?? '');
      if (model && r[1] === model) {
        openGroup = model === 'Open-source VLMs, zero-shot; strict literal parser';
        continue;
      }
      const score = num(r[9]);
      if (!model || /^Human\b/i.test(model) || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['s1', 2], ['s2', 3], ['s3', 4], ['s4', 5], ['s5', 6], ['hitAt2s', 7], ['nsr', 8],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      const ci = ciMap.get(model.toLowerCase());
      rows.push({
        model,
        score,
        ...(openGroup ? { open: true } : {}),
        ...(ci && ci.low < ci.high ? { low: ci.low, high: ci.high } : {}),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
