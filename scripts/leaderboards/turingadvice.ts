// TuringAdvice: open-ended real-world advice generation evaluated by human preference win rate vs humans.
// Reads the static HTML leaderboard table on rowanzellers.com/advice/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';
import { parseHumanDate } from '../lib/boards/lb-sa-html-util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://rowanzellers.com/advice/';

function parseParams(raw: string): number | undefined {
  const m = raw.match(/([\d.]+)\s*(billion|million)/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return /billion/i.test(m[2]) ? v : v / 1000;
}

const board: Leaderboard = {
  benchmark: 'turingadvice',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly on rowanzellers.com/advice/ with robots.txt allowing /advice/ at Crawl-delay 10.',
  notModels: /^(?:tf-idf retrieval|human performance)$/i,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tblMatch = html.match(/<table\b[\s\S]*?<\/table>/i);
    if (!tblMatch) throw new Error('TuringAdvice leaderboard table missing');

    const rows: LeaderboardRow[] = [];
    for (const tr of tblMatch[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const tds = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 3) continue;
      // Extract model name before institution/link elements
      const modelHtml = tds[1]
        .replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, '')
        .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, '');
      const rawModel = text(modelHtml).trim();
      const score = num(text(tds[2]));
      if (!rawModel || score === undefined) continue;

      const dateMatch = tds[0].match(/<span\b[^>]*class="date"[^>]*>([\s\S]*?)<\/span>/i);
      const date = parseHumanDate(dateMatch ? text(dateMatch[1]) : undefined);
      const instMatch = tds[1].match(/<p\b[^>]*class="institution"[^>]*>([\s\S]*?)<\/p>/i);
      const submitter = instMatch ? text(instMatch[1]).trim() : undefined;
      const linkMatch = tds[1].match(/href="(https?:\/\/[^"]+)"/i);
      const params = tds[3] ? parseParams(text(tds[3])) : undefined;

      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        date,
        submitter: submitter || undefined,
        link: linkMatch?.[1],
        params,
      });
    }
    return checkedRows(rows, 3, 'TuringAdvice');
  },
};

export default board;
