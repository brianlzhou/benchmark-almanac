import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://t2ragbench.demo.hcds.uni-hamburg.de/';

export default {
  benchmark: 't2-ragbench',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard hosted by University of Hamburg HCDS for T2-RAGBench (arXiv:2506.12071).',
  headline: 'T2-RAGBench weighted average total score (%) across FinQA, ConvFinQA, and TAT-DQA excluding oracle-context rows from the official leaderboard.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(URL)).replace(/<!--[\s\S]*?-->/g, '');
    const tbls = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
    const tblMatch = tbls.find((m) => /W Avg Total/i.test(m[1]) && /Generator/i.test(m[1]));
    if (!tblMatch) throw new Error('t2-ragbench: leaderboard table not found');
    const trs = [...tblMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const rows: LeaderboardRow[] = [];
    for (const tr of trs) {
      const tds = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 10) continue;
      const method = cleanCell(tds[3] ?? '');
      if (/oracle/i.test(method)) continue;
      const genHtml = (tds[1] ?? '').replace(/<br\b[\s\S]*$/i, '');
      const name = cleanCell(genHtml);
      if (!name || isRefRow(name)) continue;
      const score = firstNum(cleanCell(tds[tds.length - 1] ?? ''));
      if (score === undefined) continue;
      const match = cleanCell(tds[0]).match(/^([A-Za-z]+) (\d{1,2}), (\d{4})$/);
      const month = match ? months.indexOf(match[1]) + 1 : 0;
      const date = match && month ? [match[3], String(month).padStart(2, '0'), match[2].padStart(2, '0')].join('-') : undefined;
      rows.push({
        ...(date ? { date } : {}),
        model: guardSnapshot(name),
        score: round(score, 1),
        ...(method ? { setting: method } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`t2-ragbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
