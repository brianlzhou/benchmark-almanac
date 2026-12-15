import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/JiaQiSJTU/VisionInText';
const FEED = 'https://raw.githubusercontent.com/JiaQiSJTU/VisionInText/main/README.md';

export default {
  benchmark: 'asciieval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the ASCIIEval repository README (arXiv:2410.01733, ICLR 2026).',
  headline: 'ASCIIEval textual-input ASCII art recognition accuracy (%) across 37 LLMs from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const secIdx = md.indexOf('Leaderboard for Textual Input');
    if (secIdx < 0) throw new Error('asciieval: Textual Input leaderboard section not found');
    const t = parseMdTables(md.slice(secIdx)).find(
      (g) => /\bmodel\b/i.test((g[0] ?? []).join(' ')) && /\bscore\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('asciieval: Textual Input table not found');
    const modelIdx = t[0].findIndex((h) => /^model$/i.test(cleanCell(h)));
    const openIdx = t[0].findIndex(h => cleanCell(h) === 'Open-Source');
    const scoreIdx = t[0].findIndex((h) => /^score$/i.test(cleanCell(h)));
    if (modelIdx < 0 || scoreIdx < 0) throw new Error('asciieval: required columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[modelIdx] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      const flag = cleanCell(r[openIdx] ?? '');
      const open = flag === 'Yes' ? true : flag === 'No' ? false : undefined;
      rows.push({ model: guardSnapshot(name), score: round(score, 2), open });
    }
    if (rows.length < 20) throw new Error(`asciieval: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
