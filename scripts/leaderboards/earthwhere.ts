import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/UCSC-VLAA/EarthWhere';
const FEED = 'https://raw.githubusercontent.com/UCSC-VLAA/EarthWhere/main/README.md';

export default {
  benchmark: 'earthwhere',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official EarthWhere repository README (arXiv:2510.10880).',
  headline: 'Overall geospatial localization accuracy (%) across frontier VLMs and tool-augmented search configurations from the official EarthWhere README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Overall Accuracy/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('earthwhere: Overall Performance table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      let base = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      if (sm) {
        base = sm[1].trim();
        setting = sm[2].trim();
      }
      base = base.replace(/^GPT5$/i, 'GPT-5');
      rows.push({ model: guardSnapshot(base), ...(setting ? { setting } : {}), score });
    }
    if (rows.length < 10) throw new Error(`earthwhere: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
