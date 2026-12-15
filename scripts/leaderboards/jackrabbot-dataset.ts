// JackRabbot Dataset (JRDB) 3D pedestrian detection leaderboard.
// Parses the outer submission rows from the 3D Detection Submissions section on jrdb.erc.monash.edu.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

const URL = 'https://jrdb.erc.monash.edu/leaderboards/detection';

const board: Leaderboard = {
  benchmark: 'jackrabbot-dataset',
  url: URL,
  feed: `${URL} (3D Detection Submissions table)`,
  headline: 'JRDB ranks 2D and 3D detection tracks separately, so the headline uses 3D detection AP at IoU 0.5 (percent).',
  terms: 'Public academic leaderboard hosted by Monash University for the JackRabbot Dataset (JRDB).',
  stats: {
    ospaIou: { name: 'OSPA IoU', unit: 'score', better: 'lower', note: 'Optimal Subpattern Assignment IoU distance.' },
    ap03: { name: 'AP at IoU 0.3', unit: '%', better: 'higher' },
    ap07: { name: 'AP at IoU 0.7', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const idx3d = html.indexOf('3D Detection Submissions');
    if (idx3d < 0) throw new Error('JRDB 3D Detection section not found');
    const sec = html.slice(idx3d);
    const rows: LeaderboardRow[] = [];
    for (const m of sec.matchAll(/<tr[^>]*scope="row"[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => text(c[1]));
      if (cells.length < 5) continue;
      const model = cells[0].trim();
      const ospa = num(cells[1]);
      const ap03 = num(cells[2]);
      const ap05 = num(cells[3]);
      const ap07 = num(cells[4]);
      if (!model || ap05 === undefined) continue;
      const ctrl = m[1].match(/href="#([^"]+)"/)?.[1];
      let date: string | undefined;
      if (ctrl) {
        const ci = sec.indexOf(`id="${ctrl}"`);
        if (ci > 0) date = sec.slice(ci, ci + 2500).match(/Submission Date[\s\S]{0,200}?(\d{4}-\d{2}-\d{2})/i)?.[1];
      }
      const metrics: Record<string, number> = {};
      if (ospa !== undefined) metrics.ospaIou = ospa;
      if (ap03 !== undefined) metrics.ap03 = ap03;
      if (ap07 !== undefined) metrics.ap07 = ap07;
      rows.push({
        model,
        score: ap05,
        setting: '3D Detection',
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`JRDB 3D Detection table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
