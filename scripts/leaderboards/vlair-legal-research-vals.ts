// Vals Legal AI Report (VLAIR Legal Research, Oct 2025): legal AI systems and ChatGPT on 200 US legal research questions.
// Rows were transcribed twice from printed bar labels across the four score charts on 2026-12-10 and verified against the 50/40/10 weighting.
// Aggregate chart: https://www.vals.ai/_astro/4.Dt9Ve1K5_Z14HmKs.webp?dpl=dpl_5xuGs9GW9wESASigm971z4SxBtpR
// SHA-256: fb7f2d3e371699c628bdb9186dfe8dc4738df99d2cabfd97ff28f104b8e8ad78
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://www.vals.ai/industry-reports/vlair-10-14-25';
const AGG_CHART = 'https://www.vals.ai/_astro/4.Dt9Ve1K5_Z14HmKs.webp?dpl=dpl_5xuGs9GW9wESASigm971z4SxBtpR';
// Pair each public chart with the SHA-256 of the image we transcribed.
const componentCharts = {
  accuracy: {
    url: 'https://www.vals.ai/_astro/1.q_tUpFdQ_Z2ndo8g.webp?dpl=dpl_5xuGs9GW9wESASigm971z4SxBtpR',
    sha256: 'e2352fb025eb89734a19b72b8403d0de4207a29c64fa5589fbee6e0b98ae96a9',
  },
  authoritativeness: {
    url: 'https://www.vals.ai/_astro/2.HPMbGKqv_ZhrO2x.webp?dpl=dpl_5xuGs9GW9wESASigm971z4SxBtpR',
    sha256: '202fe9112d1cd30a65e60cc4b2528e963c9690a6ad97787df8aa003423595494',
  },
  appropriateness: {
    url: 'https://www.vals.ai/_astro/3.DlD9OMVQ_1ng8Nj.webp?dpl=dpl_5xuGs9GW9wESASigm971z4SxBtpR',
    sha256: 'c3f4854767055dc4ef75a229d9dd27042792590217441fde51652fcb7ff064e5',
  },
};

const board: Leaderboard = {
  benchmark: 'vlair-legal-research-vals',
  static: 'paper',
  url: PAGE,
  feed: `${AGG_CHART} (transcribed 2026-12-10)`,
  terms: 'Public industry report published on vals.ai. Robots.txt allows the page and scores are credited to Vals AI.',
  headline: 'Aggregate weighted score (50% accuracy, 40% authoritativeness, 10% appropriateness) across 200 US legal research questions. The lawyer control group scored 69%.',
  parts: {
    accuracy: 'Accuracy',
    authoritativeness: 'Authoritativeness',
    appropriateness: 'Appropriateness',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    for (const { url, sha256 } of Object.values(componentCharts)) await chartRows(url, sha256, []);
    return checked(await chartRows(AGG_CHART, 'fb7f2d3e371699c628bdb9186dfe8dc4738df99d2cabfd97ff28f104b8e8ad78', [
      { model: 'Counsel Stack', score: 78, date: '2025-10-14', metrics: { accuracy: 81, authoritativeness: 77, appropriateness: 71 } },
      { model: 'Alexi', score: 77, date: '2025-10-14', metrics: { accuracy: 80, authoritativeness: 75, appropriateness: 70 } },
      { model: 'Midpage', score: 76, date: '2025-10-14', metrics: { accuracy: 78, authoritativeness: 74, appropriateness: 70 } },
      { model: 'ChatGPT', score: 74, date: '2025-10-14', metrics: { accuracy: 80, authoritativeness: 70, appropriateness: 67 } },
    ]), 4);
  },
};

export default board;
