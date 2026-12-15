// MRNet Knee MRI Competition (Stanford ML Group).
// Static HTML leaderboard reporting mean AUC across abnormality, ACL tear and meniscal tear detection.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const URL = 'https://stanfordmlgroup.github.io/competitions/mrnet/';

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDate(s: string): string | undefined {
  const m = s.match(/([A-Za-z]{3})\w*\s+(\d{1,2}),\s*(\d{4})/);
  if (!m) return undefined;
  const mon = MONTHS[m[1].toLowerCase()];
  return mon ? `${m[3]}-${mon}-${m[2].padStart(2, '0')}` : undefined;
}

const board: Leaderboard = {
  benchmark: 'mrnet',
  url: URL,
  feed: `${URL} (static HTML leaderboard table)`,
  terms: 'Public academic competition page published by the Stanford ML Group.',
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find(
      (rows) => rows[0]?.some((c) => c.text === 'Model') && rows[0]?.some((c) => c.text === 'AUC'),
    );
    if (!t) throw new Error('MRNet leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const score = num(r[3]?.text);
      if (score === undefined || !r[2]) continue;
      const cellHtml = r[2].html;
      const em = cellHtml.match(/<em[^>]*>([\s\S]*?)<\/em>/i);
      const emText = em ? text(em[1]) : undefined;
      const rawModel = text(cellHtml.replace(/<em[^>]*>[\s\S]*?<\/em>/gi, '').replace(/<a[^>]*>[\s\S]*?<\/a>/gi, ''));
      const single = /\(single(?:\s+model)?\)/i.test(rawModel) || /^single model$/i.test(emText ?? '');
      const model = rawModel.replace(/\s*\(single(?:\s+model)?\)/gi, '').trim();
      if (!model) continue;
      const submitter = emText && !/^(single model|anonymous)$/i.test(emText) ? emText : undefined;
      const link = cellHtml.match(/href=["'](https?:\/\/[^"']+)["']/i)?.[1];
      const date = parseDate(r[1]?.text ?? '');
      rows.push({
        model,
        score,
        ...(single ? { setting: 'single model' } : {}),
        ...(date ? { date } : {}),
        ...(submitter ? { submitter } : {}),
        ...(link ? { link } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`MRNet table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
