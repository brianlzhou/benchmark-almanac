// NeurIPS 2021 NetHack Challenge (NetHack Learning Environment).
// The post-challenge report (https://nethackchallenge.com/report.html) links the official final test
// leaderboard (challenge_leaderboard_extra_id=972&challenge_round_id=911), which ranks the 10 finalist agents
// over 4,128 evaluation episodes by Median Score (since no agent achieved an ascension) and tags each entry
// as scripted or neural.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { AICROWD_TERMS, aicrowdDate, aicrowdParticipant, fetchAicrowdTable } from '../lib/boards/lb-sa-hf-aicrowd.ts';

const URL = 'https://www.aicrowd.com/challenges/neurips-2021-the-nethack-challenge/leaderboards';
const FEED = `${URL}?challenge_leaderboard_extra_id=972&challenge_round_id=911`;

const board: Leaderboard = {
  benchmark: 'nethack-learning-environment',
  url: URL,
  feed: FEED,
  terms: AICROWD_TERMS,
  stats: {
    meanScore: { name: 'Mean score', unit: 'score', better: 'higher', note: 'Mean in-game NetHack score across test episodes.' },
    entries: { name: 'Submissions', unit: 'count', note: 'Final evaluation submissions counted for the team.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tbl = await fetchAicrowdTable(FEED, 'Median Score');
    const iPart = tbl.col('Participants');
    const iMed = tbl.col('Median Score');
    const iMean = tbl.col('Mean Score');
    const iEp = tbl.col('Total Episodes Run');
    const iTag = tbl.col('Tag');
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
      const score = num(r[iMed]?.text);
      if (!model || score === undefined) continue;
      const meanScore = iMean >= 0 ? num(r[iMean]?.text) : undefined;
      const episodes = iEp >= 0 ? num(r[iEp]?.text) : undefined;
      const tag = iTag >= 0 ? r[iTag]?.text.trim() : undefined;
      const entries = iEntries >= 0 ? num(r[iEntries]?.text) : undefined;
      const date = iDate >= 0 ? aicrowdDate(r[iDate]) : undefined;
      const metrics = counts(r[trend].html);
      if (meanScore !== undefined) metrics.meanScore = meanScore;
      if (entries !== undefined) metrics.entries = Math.round(entries);
      const path = r[trend + 1]?.html.match(/href="(\/challenges\/[^/"]+\/submissions\/\d+)"/)?.[1];
      rows.push({
        ...(path && path.startsWith(new globalThis.URL(FEED).pathname.replace(/leaderboards$/, 'submissions/'))
          ? { link: new globalThis.URL(path, FEED).href } : {}),
        model,
        submitter: model,
        ...(tag ? { setting: tag } : {}),
        score,
        ...(episodes !== undefined && episodes > 0 ? { trials: Math.round(episodes) } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 10);
  },
};

export default board;
