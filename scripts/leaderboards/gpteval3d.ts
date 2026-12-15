// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'MVDream',
    setting: 'Default settings',
    score: 1362,
    metrics: { alignmentRank: 1, plausibilityRank: 1, colorGeoRank: 1, textureRank: 1, geometryRank: 1 },
  },
  {
    model: 'Latent-NeRF',
    setting: 'Threestudio implementation, default settings',
    score: 1238,
    metrics: { alignmentRank: 3, plausibilityRank: 2, colorGeoRank: 2, textureRank: 3, geometryRank: 3 },
  },
  {
    model: 'ProlificDreamer',
    setting: 'Threestudio implementation, default settings',
    score: 1236,
    metrics: { alignmentRank: 2, colorGeoRank: 3, textureRank: 2, geometryRank: 2 },
  },
  {
    model: 'Instant3D',
    setting: 'Default settings',
    score: 1208,
    metrics: { alignmentRank: 4, plausibilityRank: 3, colorGeoRank: 4, textureRank: 4, geometryRank: 4 },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 5 gives average Elo across all five criteria for the top four of 13 text-to-3D methods. GPT-4V judged paired renderings. The authors set DreamFusion to 1000 Elo for each criterion. Table R2 lists the top four ranks per criterion.',
  stats: {
    alignmentRank: {
      name: 'Text-asset alignment rank',
      unit: 'count',
      better: 'lower',
      note: 'Table R2 reports only the top four methods per criterion.',
    },
    plausibilityRank: {
      name: '3D plausibility rank',
      unit: 'count',
      better: 'lower',
      note: 'Table R2 reports only the top four methods per criterion.',
    },
    colorGeoRank: {
      name: 'Texture-geometry coherency rank',
      unit: 'count',
      better: 'lower',
      note: 'Table R2 reports only the top four methods per criterion.',
    },
    textureRank: {
      name: 'Texture detail rank',
      unit: 'count',
      better: 'lower',
      note: 'Table R2 reports only the top four methods per criterion.',
    },
    geometryRank: {
      name: 'Geometry detail rank',
      unit: 'count',
      better: 'lower',
      note: 'Table R2 reports only the top four methods per criterion.',
    },
  },
  benchmark: 'gpteval3d',
  terms:
    'Results from Figure 5 (p. 8) and Table R2 (p. 20) of arXiv:2401.04092. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2401.04092',
  feed: 'https://arxiv.org/pdf/2401.04092',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '2ca44436b1e468d0f221901d3815efe91e2ad1943f6817263342c8617290e116', rows);
  },
};
export default board;
