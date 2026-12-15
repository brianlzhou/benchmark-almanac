import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://ibm.github.io/mt-rag-benchmark/MTRAGEval/';

export default {
  benchmark: 'mtrag',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the IBM MTRAGEval project page (arXiv:2501.03468).',
  headline: 'mtRAG Task C end-to-end RAG harmonic mean score (0 to 1, higher is better) across four document corpora from the official project page.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /task c \(rag\)/i.test((g[0] ?? []).join(' ')) && /harmonic mean/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('mtrag: Task C (RAG) leaderboard table not found');
    const modelIdx = t[0].findIndex((h) => /task c \(rag\)/i.test(cleanCell(h)));
    const scoreIdx = modelIdx >= 0 ? modelIdx + 1 : -1;
    if (modelIdx < 0 || scoreIdx < 0) throw new Error('mtrag: Task C columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[modelIdx] ?? '');
      if (!name || isRefRow(name) || /^reference$/i.test(name)) continue;
      name = name.replace(/-\((\d+B)\)/i, '-$1').replace(/\((\d+B)\)/i, '-$1').replace(/--+/g, '-');
      const score = firstNum(r[scoreIdx]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 6) throw new Error(`mtrag: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
