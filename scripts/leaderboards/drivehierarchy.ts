// DriveHierarchy (Tongji University and UNC Chapel Hill): open-loop VQA and closed-loop driving simulation.
// Extracts the static models array from script.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://perfectxu88.github.io/DriveHierarchy/';

const board: Leaderboard = {
  benchmark: 'drivehierarchy',
  url: PAGE,
  feed: `${PAGE}script.js (models array)`,
  headline: 'DriveHierarchy reports separate open-loop and closed-loop scores, so the headline uses the default Open-loop score and stores Closed-loop score as a stat.',
  terms: 'Public static GitHub Pages project site published by the DriveHierarchy authors.',
  aliases: {
    'MiniCPM-V-4.5-9B': 'minicpm-v-4-5',
  },
  stats: {
    closedLoop: { name: 'Closed-loop score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const src = html.match(/<script[^>]*src="(script\.js[^"]*)"/i)?.[1] ?? 'script.js';
    const js = await fetchText(new URL(src, PAGE).href);
    const block = js.match(/const\s+models\s*=\s*\[([\s\S]*?)\];/);
    if (!block) throw new Error('DriveHierarchy models array not found in script.js');
    const rows: LeaderboardRow[] = [];
    for (const m of block[1].matchAll(/\{([^}]+)\}/g)) {
      const obj = m[1];
      const name = obj.match(/name\s*:\s*['"]([^'"]+)['"]/)?.[1]?.trim();
      const size = obj.match(/size\s*:\s*['"]([^'"]+)['"]/)?.[1]?.trim();
      const open = Number(obj.match(/open\s*:\s*(-?\d+(?:\.\d+)?)/)?.[1]);
      const closed = Number(obj.match(/closed\s*:\s*(-?\d+(?:\.\d+)?)/)?.[1]);
      if (!name || !Number.isFinite(open)) continue;
      const fullName = size
        ? /-it$/i.test(name)
          ? `${name.replace(/-it$/i, '')}-${size}-it`
          : `${name}-${size}`
        : name;
      const params = size ? Number(size.match(/^(\d+(?:\.\d+)?)B$/i)?.[1]) : undefined;
      rows.push({
        model: guardAmbiguousModel(fullName),
        score: open,
        ...(params !== undefined && Number.isFinite(params) && params > 0 ? { params } : {}),
        ...(Number.isFinite(closed) ? { metrics: { closedLoop: closed } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`DriveHierarchy has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
