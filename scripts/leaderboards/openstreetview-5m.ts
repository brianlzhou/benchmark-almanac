// OpenStreetView-5M evaluates worldwide street-level image geolocation using Geoscore, haversine distance, and administrative accuracy.
// Reads Table 2 from the OpenStreetView-5M arXiv HTML paper using flatPaperTables, reporting Geoscore (higher is better) across nine pretrained image backbones.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2404.18873';
const cleanNum = (s: string | undefined) => num((s ?? '').replace(/^0+\s+(?=\d)/, '').trim());

const board: Leaderboard = {
  benchmark: 'openstreetview-5m',
  url: 'https://arxiv.org/abs/2404.18873',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Geoscore (higher is better) across nine pretrained vision backbones on OpenStreetView-5M from Table 2, with Haversine distance (km) and Country/Region/Area/City accuracy (%) in stats.',
  stats: {
    distanceKm: { name: 'Mean Haversine Distance (km)', unit: 'score', better: 'lower' },
    countryAcc: { name: 'Country accuracy', unit: '%', better: 'higher' },
    regionAcc: { name: 'Region accuracy', unit: '%', better: 'higher' },
    areaAcc: { name: 'Area accuracy', unit: '%', better: 'higher' },
    cityAcc: { name: 'City accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find(
      (t) => t[0]?.includes('Architecture') && t[0]?.some((c) => /Geoscore/i.test(c)) && t[1]?.includes('Country'),
    );
    if (!table) throw new Error('OpenStreetView-5M Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const arch = (r[1] ?? '').trim();
      const obj = (r[3] ?? '').trim();
      const data = (r[4] ?? '').replace(/[†*]/g, '').trim();
      const geoscore = cleanNum(r[6]);
      if (!arch || geoscore === undefined) continue;
      const model = `${arch} (${obj}, ${data})`;
      const metrics: Record<string, number> = {};
      const dist = cleanNum(r[7]); if (dist !== undefined) metrics.distanceKm = dist;
      const ctry = cleanNum(r[8]); if (ctry !== undefined) metrics.countryAcc = ctry;
      const reg = cleanNum(r[9]); if (reg !== undefined) metrics.regionAcc = reg;
      const area = cleanNum(r[10]); if (area !== undefined) metrics.areaAcc = area;
      const city = cleanNum(r[11]); if (city !== undefined) metrics.cityAcc = city;
      rows.push({ model, score: geoscore, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
