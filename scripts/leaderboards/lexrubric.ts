import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/foggpoy/LexRubric';
const FEED = 'https://raw.githubusercontent.com/foggpoy/LexRubric/main/README.md';

export default {
  benchmark: 'lexrubric',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official LexRubric repository README (arXiv:2606.09389).',
  headline: 'Overall rubric score rate (%) across 649 Chinese legal consultation and judicial examination tasks from the official LexRubric README.',
  parts: {
    consultation: 'Legal Consultation',
    judicialExam: 'Judicial Examination',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Consultation/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('lexrubric: Main Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const c = firstNum(r[1]); if (c !== undefined) metrics.consultation = c;
      const j = firstNum(r[2]); if (j !== undefined) metrics.judicialExam = j;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`lexrubric: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
