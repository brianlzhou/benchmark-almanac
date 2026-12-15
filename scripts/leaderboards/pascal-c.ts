// PASCAL-C (robust-detection-benchmark, Michaelis et al. 2019): object detection on corrupted PASCAL VOC 2007.
// Reads the Pascal VOC Object detection tables under both the ResNet-50 Backbone Track and the Unrestricted Track
// in TABLE.md. Score is box AP50 under corruption (%); clean AP50 and relative performance under corruption (rPC %)
// are kept as metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/bethgelab/robust-detection-benchmark/HEAD/TABLE.md';

const board: Leaderboard = {
  benchmark: 'pascal-c',
  url: FEED,
  feed: FEED,
  static: 'paper',
  terms: 'Public Markdown results table in bethgelab/robust-detection-benchmark on GitHub (Apache-2.0 repository).',
  stats: {
    cleanAp50: { name: 'Clean box AP50', unit: '%', better: 'higher' },
    rpc: { name: 'Relative performance under corruption', unit: '%', better: 'higher', note: 'Ratio of corrupted box AP50 to clean box AP50 in percent.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split(/\r?\n/);
    let track = '';
    let dataset = '';
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const t = line.trim();
      if (t.startsWith('## ')) { track = t.replace(/^##\s+/, ''); dataset = ''; continue; }
      if (t.startsWith('### ')) { dataset = t.replace(/^###\s+/, ''); continue; }
      if (!/Pascal VOC/i.test(dataset) || !t.includes('|')) continue;
      const cells = t.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      if (cells.length < 5) continue;
      if (/^Model$/i.test(cells[0]) || cells.every((c) => /^:?-+:?$/.test(c))) continue;
      const name = cells[0];
      const backbone = cells[1];
      const clean = num(cells[2]);
      const corr = num(cells[3]);
      const rpc = num(cells[4]);
      if (!name || corr === undefined) continue;
      const model = backbone ? `${name} (${backbone})` : name;
      const metrics: Record<string, number> = {};
      if (clean !== undefined) metrics.cleanAp50 = clean;
      if (rpc !== undefined) metrics.rpc = rpc;
      rows.push({
        model,
        score: corr,
        setting: track || undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 3) throw new Error(`PASCAL-C expected >= 3 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
