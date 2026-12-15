// Unity Obstacle Tower Challenge (AIcrowd, 2019).
// Round 2 (challenge_round_id=9) evaluates agents on held-out tower seeds across the 100-floor tower.
// Because Obstacle Tower has 100 floors (0 to 100), Mean number of Floors equals percent of the tower completed.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { AICROWD_TERMS, aicrowdDate, aicrowdParticipant, fetchAicrowdTable } from '../lib/boards/lb-sa-hf-aicrowd.ts';

const URL = 'https://www.aicrowd.com/challenges/unity-obstacle-tower-challenge/leaderboards';
const FEED = `${URL}?challenge_round_id=9`;

const board: Leaderboard = {
  benchmark: 'obstacle-tower',
  url: URL,
  feed: FEED,
  terms: AICROWD_TERMS,
  stats: {
    averageReward: { name: 'Average reward', unit: 'score', better: 'higher', note: 'Mean episode reward including floor and key bonuses.' },
    entries: { name: 'Submissions', unit: 'count', note: 'Total valid submissions made by the participant in Round 2.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tbl = await fetchAicrowdTable(FEED, 'Mean number of Floors');
    const iPart = tbl.col('Participants');
    const iFloors = tbl.col('Mean number of Floors');
    const iReward = tbl.col('Average Reward');
    const iEntries = tbl.col('Entries');
    const iDate = tbl.col('Last Submission');

    const trend = tbl.col('Submission Trend');
    if (trend < 0) throw new Error('Missing AIcrowd submission trend');
    // These are participant activity counts. They can span more days and rounds than the Entries column.
    const counts = (cell: string) => {
      const values: Record<string, number> = {};
      if (!cell.trim()) return values;
      const chart = /new Chartkick\["LineChart"\]\("chart-[^"]+",\s*(\[\[.*?\]\]),/.exec(cell);
      if (!chart) throw new Error('Unexpected AIcrowd chart');
      const data: unknown = JSON.parse(chart[1]);
      if (!Array.isArray(data)) throw new Error('Unexpected AIcrowd series');
      for (const entry of data) {
        if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Invalid AIcrowd point');
        const [day, count] = entry;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isSafeInteger(count) || count < 0) throw new Error('Invalid AIcrowd count');
        const key = 'submissionTrend:' + day;
        if (key in values) throw new Error('Repeated AIcrowd date');
        values[key] = count;
        board.stats![key] = {
          name: 'Submission trend on ' + day, unit: 'count',
          note: 'AIcrowd participant activity for this date. Its scope can differ from the Entries column.',
        };
      }
      return values;
    };
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = aicrowdParticipant(r[iPart]);
      const score = num(r[iFloors]?.text);
      if (!model || score === undefined) continue;
      const metrics = counts(r[trend].html);
      const avgReward = iReward >= 0 ? num(r[iReward]?.text) : undefined;
      if (avgReward !== undefined) metrics.averageReward = avgReward;
      const entries = iEntries >= 0 ? num(r[iEntries]?.text) : undefined;
      if (entries !== undefined) metrics.entries = Math.round(entries);
      const date = iDate >= 0 ? aicrowdDate(r[iDate]) : undefined;
      const path = r[trend + 1]?.html.match(/href="(\/challenges\/[^/"]+\/submissions\/\d+)"/)?.[1];
      rows.push({
        ...(path && path.startsWith(new globalThis.URL(FEED).pathname.replace(/leaderboards$/, 'submissions/'))
          ? { link: new globalThis.URL(path, FEED).href } : {}),
        model,
        submitter: model,
        setting: 'Round 2 (final)',
        score,
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 20);
  },
};

export default board;
