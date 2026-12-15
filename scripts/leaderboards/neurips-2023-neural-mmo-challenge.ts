// NeurIPS 2023 Neural MMO Challenge (AIcrowd).
// Policies compete on unseen maps against unfamiliar opponents and are ranked by CompletedTaskCount.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { AICROWD_TERMS, aicrowdDate, aicrowdParticipant, fetchAicrowdTable } from '../lib/boards/lb-sa-hf-aicrowd.ts';

const URL = 'https://www.aicrowd.com/challenges/neurips-2023-the-neural-mmo-challenge/leaderboards';
const FEED = `${URL}?challenge_round_id=1285`;

const board: Leaderboard = {
  benchmark: 'neurips-2023-neural-mmo-challenge',
  url: URL,
  feed: FEED,
  terms: AICROWD_TERMS,
  stats: {
    totalScore: { name: 'Total score', unit: 'score', better: 'higher', note: 'Aggregate Neural MMO competition score.' },
    agentKills: { name: 'PVP agent kills', unit: 'count', better: 'higher', note: 'Mean opposing player agents defeated per evaluation.' },
    npcKills: { name: 'PVP NPC kills', unit: 'count', better: 'higher', note: 'Mean NPCs defeated per evaluation.' },
    itemsBought: { name: 'PVP items bought', unit: 'count', note: 'Mean items purchased in the market per evaluation.' },
    timeAlive: { name: 'PVP time alive', unit: 'count', better: 'higher', note: 'Mean survival ticks per evaluation.' },
    earnedGold: { name: 'PVP earned gold', unit: 'count', better: 'higher', note: 'Mean gold earned per evaluation.' },
    entries: { name: 'Submissions', unit: 'count', note: 'Total valid submissions made by the participant.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tbl = await fetchAicrowdTable(FEED, 'CompletedTaskCount');
    const iRank = tbl.col('#');
    const iPart = tbl.col('Participants');
    const iScore = tbl.col('CompletedTaskCount');
    const iTotal = tbl.col('TotalScore');
    const iAgentKills = tbl.col('PVP-FT4-AgentKillCount');
    const iNpcKills = tbl.col('PVP-FT4-NpcKillCount');
    const iItems = tbl.col('PVP-FT4-ItemBuyCount');
    const iTime = tbl.col('PVP-FT4-TimeAlive');
    const iGold = tbl.col('PVP-FT4-EarnedGold');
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
      let model = aicrowdParticipant(r[iPart]);
      const score = num(r[iScore]?.text);
      if (!model || score === undefined) continue;
      if (/^unknown user$/i.test(model)) {
        const rank = (iRank >= 0 ? r[iRank]?.text.trim() : '') || String(rows.length + 1);
        model = `Unknown User (#${rank})`;
      }
      const metrics = counts(r[trend].html);
      for (const [k, idx] of [
        ['totalScore', iTotal],
        ['agentKills', iAgentKills],
        ['npcKills', iNpcKills],
        ['itemsBought', iItems],
        ['timeAlive', iTime],
        ['earnedGold', iGold],
        ['entries', iEntries],
      ] as const) {
        if (idx >= 0) {
          const v = num(r[idx]?.text);
          if (v !== undefined) metrics[k] = k === 'entries' ? Math.round(v) : v;
        }
      }
      const date = iDate >= 0 ? aicrowdDate(r[iDate]) : undefined;
      const path = r[trend + 1]?.html.match(/href="(\/challenges\/[^/"]+\/submissions\/\d+)"/)?.[1];
      rows.push({
        ...(path && path.startsWith(new globalThis.URL(FEED).pathname.replace(/leaderboards$/, 'submissions/'))
          ? { link: new globalThis.URL(path, FEED).href } : {}),
        model,
        submitter: model,
        score,
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 25);
  },
};

export default board;
