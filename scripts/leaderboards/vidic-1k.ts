import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/NJU-LINK/ViDiC-1K';
const FEED = 'https://raw.githubusercontent.com/NJU-LINK/ViDiC-1K/main/README.md';

const PARTS: [string, string, number][] = [
  ['diff', 'Difference', 3],
  ['sim', 'Similarity', 4],
  ['subject', 'Subject', 5],
  ['motion', 'Motion', 6],
  ['pos', 'Position', 7],
  ['backgr', 'Background', 8],
  ['cam', 'Camera', 9],
  ['style', 'Style', 10],
  ['tech', 'Technical', 11],
];

export default {
  benchmark: 'vidic-1k',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ViDiC-1K repository README (arXiv:2512.03405).',
  headline: 'Overall average video difference captioning score (0 to 100 scale, higher is better) from the official ViDiC-1K README, with Difference, Similarity, and seven category breakdowns in parts.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Avg\.?$/i.test(cleanCell(g[0]?.[2] ?? '')) && /Subject/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('vidic-1k: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 4) continue;
      const rawName = r[0] ?? '';
      const hasThink = /💡/.test(rawName);
      const base = cleanCell(rawName);
      if (!base || isRefRow(base)) continue;
      const param = cleanCell(r[1] ?? '');
      const fullName = param && !/^-+$/.test(param) && !new RegExp(param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(base)
        ? `${base}-${param}`
        : base;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      const size = param.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: guardSnapshot(fullName),
        ...(hasThink ? { setting: 'thinking' } : {}),
        score,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`vidic-1k: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
