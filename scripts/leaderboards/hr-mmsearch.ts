import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/OpenSenseNova/SenseNova-MARS';
const FEED = 'https://raw.githubusercontent.com/OpenSenseNova/SenseNova-MARS/main/README.md';

export default {
  benchmark: 'hr-mmsearch',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SenseNova-MARS / HR-MMSearch repository README (arXiv:2512.24330).',
  headline: 'Accuracy (%) on HR-MMSearch across Direct Answer, Agentic Model (zero-shot), and Agentic Model settings from the official SenseNova-MARS README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && g[0]?.some((c) => /^HR-MMSearch$/i.test(c)) && g[0]?.some((c) => /^Model$/i.test(c)),
    );
    if (!t) throw new Error('hr-mmsearch: main results HTML table not found');
    let section = '';
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length === 1) {
        const s = cleanCell(r[0] ?? '');
        if (/Direct Answer|Agentic Model/i.test(s)) section = s;
        continue;
      }
      if (r.length < 9) continue;
      const model = guardSnapshot(cleanCell(r[r.length - 9] ?? '').replace(/\s*\(Ours\)\s*$/i, ''));
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[r.length - 6]);
      if (score === undefined) continue;
      const setting = section || undefined;
      const key = `${model.toLowerCase()}||${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ model, ...(setting ? { setting } : {}), score });
    }
    if (rows.length < 15) throw new Error(`hr-mmsearch: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
