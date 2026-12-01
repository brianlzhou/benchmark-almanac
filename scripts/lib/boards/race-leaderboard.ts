// Official RACE leaderboard HTML table hosted by the authors (qizhex.com/data/RACE_leaderboard.html).
// Reports combined RACE, RACE-M (middle school), and RACE-H (high school) test accuracy (%).
// Human baseline rows are excluded.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { num, tables } from '../html.ts';

export const RACE_LEADERBOARD_URL = 'https://qizhex.com/data/RACE_leaderboard.html';
export const RACE_LEADERBOARD_TERMS = 'Public official RACE leaderboard maintained by the benchmark authors. The almanac credits and links the source.';

const MONTHS: Record<string, string> = {
  Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
  Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
};

function parseReportDate(raw: string): string | undefined {
  const m = raw.trim().match(/^([A-Z][a-z]{2})\s+(\d{1,2}),\s+(\d{4})$/);
  if (!m || !MONTHS[m[1]]) return undefined;
  return `${m[3]}-${MONTHS[m[1]]}-${m[2].padStart(2, '0')}`;
}

export function raceLeaderboard(split: 'RACE-H' | 'RACE-M'): Leaderboard {
  const id = split.toLowerCase();
  const otherSplit = split === 'RACE-H' ? 'RACE-M' : 'RACE-H';
  const otherKey = split === 'RACE-H' ? 'raceM' : 'raceH';
  const otherLabel = split === 'RACE-H' ? 'RACE-M' : 'RACE-H';
  return {
    benchmark: id,
    url: RACE_LEADERBOARD_URL,
    feed: `${RACE_LEADERBOARD_URL} (${split} column)`,
    terms: RACE_LEADERBOARD_TERMS,
    headline: `Test accuracy (%) on ${split} from the official RACE leaderboard, excluding human baselines.`,
    parts: {
      raceOverall: 'RACE overall',
      [otherKey]: otherLabel,
    },
    async fetch(): Promise<LeaderboardRow[]> {
      const html = await fetchText(RACE_LEADERBOARD_URL);
      const t = tables(html).find((tbl) => tbl[0]?.some((c) => c.text === 'RACE-H') && tbl[0]?.some((c) => c.text === 'RACE-M'));
      if (!t) throw new Error('RACE leaderboard table missing');
      const head = t[0].map((c) => c.text);
      const modelIdx = head.indexOf('Model');
      const dateIdx = head.indexOf('Report Time');
      const overallIdx = head.indexOf('RACE');
      const scoreIdx = head.indexOf(split);
      const otherIdx = head.indexOf(otherSplit);
      if (modelIdx < 0 || scoreIdx < 0) throw new Error(`RACE table missing ${split} column`);

      const rows: LeaderboardRow[] = [];
      for (const r of t.slice(1)) {
        const rawModel = (r[modelIdx]?.text ?? '').trim();
        if (!rawModel || /human|turker/i.test(rawModel)) continue;
        const score = num(r[scoreIdx]?.text ?? '');
        if (score === undefined) continue;
        const date = dateIdx >= 0 ? parseReportDate(r[dateIdx]?.text ?? '') : undefined;
        const metrics: Record<string, number> = {};
        const overall = overallIdx >= 0 ? num(r[overallIdx]?.text ?? '') : undefined;
        if (overall !== undefined) metrics.raceOverall = overall;
        const other = otherIdx >= 0 ? num(r[otherIdx]?.text ?? '') : undefined;
        if (other !== undefined) metrics[otherKey] = other;
        rows.push({
          model: rawModel,
          score,
          ...(date ? { date } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      if (rows.length < 30) throw new Error(`Expected at least 30 rows on RACE leaderboard, got ${rows.length}`);
      return rows;
    },
  };
}
