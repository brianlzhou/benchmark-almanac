import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://thunderbolt215.github.io/Unipercept-project/';

function firstPairVal(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const parts = cell.split('/');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  return a !== undefined && b !== undefined ? [a, b] : undefined;
}

export default {
  benchmark: 'unipercept-bench',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official UniPercept project page (arXiv:2512.21675).',
  headline: 'Average SRCC visual perception alignment score across ArtiMuse-10K, AVA, TAD66K, and FLICKR-AES from the official UniPercept project page, with Average PLCC in stats and per-dataset SRCC in parts.',
  parts: {
    artimuse: 'ArtiMuse-10K SRCC',
    ava: 'AVA SRCC',
    tad66k: 'TAD66K SRCC',
    flickrAes: 'FLICKR-AES SRCC',
  },
  stats: {
    avgPlcc: { name: 'Average PLCC', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 12 && /^Models$/i.test(g[0]?.[0] ?? '') && /ArtiMuse-10K/i.test(g[0]?.[1] ?? '') && /^Avg$/i.test(g[0]?.[5] ?? ''),
    );
    if (!t) throw new Error('unipercept-bench: main leaderboard table not found');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 6) continue;
      const raw = cleanCell((r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '')).replace(/\*+$/g, '').trim();
      if (!raw || isRefRow(raw) || seen.has(raw.toLowerCase())) continue;
      const avg = firstPairVal(r[5]);
      if (!avg) continue;
      seen.add(raw.toLowerCase());
      const metrics: Record<string, number> = { avgPlcc: avg[1] };
      const am = firstPairVal(r[1]); if (am) metrics.artimuse = am[0];
      const ava = firstPairVal(r[2]); if (ava) metrics.ava = ava[0];
      const tad = firstPairVal(r[3]); if (tad) metrics.tad66k = tad[0];
      const flk = firstPairVal(r[4]); if (flk) metrics.flickrAes = flk[0];
      rows.push({ model: guardSnapshot(raw), score: avg[0], metrics });
    }
    if (rows.length < 12) throw new Error(`unipercept-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
