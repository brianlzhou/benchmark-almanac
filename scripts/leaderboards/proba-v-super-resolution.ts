// PROBA-V Super Resolution Challenge (European Space Agency Kelvins).
// Static HTML leaderboard reporting corrected PSNR ratio relative to baseline (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://kelvins.esa.int/proba-v-super-resolution/leaderboard/results';

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDate(s: string): string | undefined {
  const m = s.match(/([A-Za-z]{3})\w*\.?\s+(\d{1,2}),\s*(\d{4})/);
  if (!m) return undefined;
  const mon = MONTHS[m[1].toLowerCase()];
  return mon ? `${m[3]}-${mon}-${m[2].padStart(2, '0')}` : undefined;
}

const board: Leaderboard = {
  benchmark: 'proba-v-super-resolution',
  url: URL,
  feed: `${URL} (static HTML results table)`,
  terms: 'Public competition leaderboard hosted by the European Space Agency Advanced Concepts Team (Kelvins).',
  stats: {
    submissions: { name: 'Submissions', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find(
      (rows) => rows[0]?.some((c) => c.text === 'Name') && rows[0]?.some((c) => c.text === 'Best Score'),
    );
    if (!t) throw new Error('PROBA-V results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = num(r[4]?.text);
      if (!model || score === undefined) continue;
      const submissions = num(r[1]?.text);
      const date = parseDate(r[3]?.text ?? '') ?? parseDate(r[2]?.text ?? '');
      rows.push({
        model,
        score: Number(score.toFixed(6)),
        ...(date ? { date } : {}),
        ...(submissions !== undefined && submissions > 0 ? { metrics: { submissions } } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`PROBA-V table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
