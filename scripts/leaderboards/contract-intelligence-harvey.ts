// Contract Intelligence (Harvey): scaled legal contract understanding accuracy across five contract types.
// Transcribed from the outlined-path SVG table published on Harvey's blog (2 passes on rendered PNG, guarded by
// exact SHA-256 of the source SVG). Headline is the plain mean across the 5 contract types (%).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://www.harvey.ai/blog/contract-intelligence-benchmark';
const IMG = 'https://cdn.sanity.io/images/07s0r5r6/production/3b32daf8fffa84735223dcbae9708c3cec14cc8f-1200x675.svg';
const SHA256 = '46108cb0b91997cae0ecd0b349bed9d13515212cbd8e920bd081408839b573dc';
const DATE = '2025-11-21';

const PARTS = {
  sideLetters: 95.0,
  licenseAgreements: 89.71,
  ndas: 95.0,
  msas: 88.48,
  lpas: 90.27,
};

const MEAN = +(Object.values(PARTS).reduce((a, b) => a + b, 0) / Object.values(PARTS).length).toFixed(2);

const board: Leaderboard = {
  benchmark: 'contract-intelligence-harvey',
  static: 'paper',
  url: PAGE,
  feed: IMG,
  headline: 'Mean Vault Review Table accuracy across 5 contract types (%)',
  terms: 'Published by Harvey on harvey.ai/blog/contract-intelligence-benchmark; source attribution applies.',
  parts: {
    sideLetters: { name: 'Side Letters', group: 'Contract type' },
    licenseAgreements: { name: 'License Agreements', group: 'Contract type' },
    ndas: { name: 'NDAs', group: 'Contract type' },
    msas: { name: 'MSAs', group: 'Contract type' },
    lpas: { name: 'LPAs', group: 'Contract type' },
  },
  async fetch() {
    return checked(
      await chartRows(IMG, SHA256, [
        {
          model: 'Harvey Vault Review Table',
          score: MEAN,
          date: DATE,
          metrics: { ...PARTS },
        },
      ]),
      1,
    );
  },
};

export default board;
