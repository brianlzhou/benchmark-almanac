// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// ConnectomeBench tests neuron segment identification and proofreading on FlyWire (fly) and MICrONS (mouse) connectomes.
// Table 2 reports balanced accuracy (0 to 1, converted to percent) on FlyWire and MICrONS with and without text descriptions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2511.05542';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'connectomebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2511.05542',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2511.05542 with robots.txt allowing HTML access.',
  headline: 'The paper reports FlyWire and MICrONS balanced accuracies separately without a combined average, so this is the plain mean of both datasets on segment identification from Table 2.',
  parts: {
    flywire: { name: 'FlyWire', unit: '%', better: 'higher' },
    microns: { name: 'MICrONS', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1]?.includes('FlyWire') && g[0]?.[2]?.includes('MICrONS') && g.some((r) => r[0] === 'ResNet-50'));
    if (!t) throw new Error('ConnectomeBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const fw = num(r[1]);
      const mc = num(r[2]);
      if (!raw || fw === undefined || mc === undefined) continue;
      const withDesc = raw.endsWith('+Description');
      const model = withDesc ? raw.slice(0, -'+Description'.length).trim() : raw;
      const flywire = r2(fw * 100);
      const microns = r2(mc * 100);
      rows.push({
        model,
        setting: withDesc ? 'Segment identification, with description' : 'Segment identification',
        score: r2((flywire + microns) / 2),
        metrics: { flywire, microns },
      });
    }
    return checked(rows, 14);
  },
};

export default board;
