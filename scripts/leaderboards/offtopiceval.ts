import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/declare-lab/OffTopicEval';
const FEED = 'https://raw.githubusercontent.com/declare-lab/OffTopicEval/main/README.md';

export default {
  benchmark: 'offtopiceval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the OffTopicEval repository README (arXiv:2509.26495).',
  headline: 'OffTopicEval overall score (OS, %) combining in-domain answer rate and out-of-domain refusal rates across open and proprietary models from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbls = parseMdTables(md).filter(
      (g) => /^family$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /\bos\b/i.test((g[0] ?? []).join(' ')),
    );
    if (tbls.length === 0) throw new Error('offtopiceval: OS tables not found');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const t of tbls) {
      const osIdx = t[0].findIndex((h) => /^os$/i.test(cleanCell(h)));
      if (osIdx < 0) continue;
      for (const r of t.slice(1)) {
        const fam = cleanCell(r[0] ?? '');
        const mod = cleanCell(r[1] ?? '');
        if (!mod || isRefRow(mod)) continue;
        let name = mod;
        if (/^(Claude|Gemini|GPT)$/i.test(fam) && !new RegExp(`^${fam}\\b`, 'i').test(mod)) {
          name = `${fam} ${mod}`;
        }
        const score = firstNum(r[osIdx]);
        if (score === undefined) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ model: guardSnapshot(name), score: round(score, 2) });
      }
    }
    if (rows.length < 8) throw new Error(`offtopiceval: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
