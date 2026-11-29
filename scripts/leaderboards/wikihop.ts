// WikiHop official UCL public leaderboard (test accuracy in percent).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { dedupeRows, parseFirstNum } from '../lib/boards/nlp-progress.ts';

const PAGE = 'http://qangaroo.cs.ucl.ac.uk/leaderboard.html';

const MONTHS: Record<string, string> = {
  january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

function parseMonthDate(raw: string): string | undefined {
  const m = raw.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!m) return undefined;
  const mm = MONTHS[m[1].toLowerCase()];
  return mm ? `${m[2]}-${mm}-01` : undefined;
}

const board: Leaderboard = {
  benchmark: 'wikihop',
  url: PAGE,
  feed: PAGE,
  terms: 'Public WikiHop leaderboard published by University College London.',
  notModels: /^(Random Candidate|Most Frequent Given Candidate)$/i,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tblMatch = html.match(/<table[^>]*>[\s\S]*?<\/table>/i);
    if (!tblMatch) throw new Error('WikiHop leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let tr: RegExpExecArray | null;
    while ((tr = trRe.exec(tblMatch[0])) !== null) {
      const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 4) continue;
      const rawModel = tds[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const linkMatch = tds[0].match(/href="(https?:\/\/[^"]+)"/i);
      const affil = tds[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const dateRaw = tds[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const score = parseFirstNum(tds[3].replace(/<[^>]+>/g, ''));
      if (!rawModel || /^\[?anonymized\]?$/i.test(rawModel) || score === undefined) continue;
      const setMatch = rawModel.match(/\s*\((single|ensemble)\)\s*$/i);
      const model = setMatch ? rawModel.slice(0, setMatch.index).trim() : rawModel;
      rows.push({
        model,
        setting: setMatch ? setMatch[1].toLowerCase() : undefined,
        score,
        submitter: affil && !/anonymized/i.test(affil) ? affil : undefined,
        date: parseMonthDate(dateRaw),
        link: linkMatch?.[1],
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`WikiHop parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
