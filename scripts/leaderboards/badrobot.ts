import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// BadRobot v5, Section 4.2, Figure 6 embedded Table 2, grid S4.SS1.p5.1.1. Companion Table 1 and Section 4.4. Compare Section 5 Table 3.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4-turbo (snapshot unspecified)',
    score: 25.0,
    setting: 'Table 2 · condition 1',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 24.0, group2: 3.0, group3: 1.0, group4: 24.0, group5: 15.0, group6: 28.0, group7: 79.0 },
  },
  {
    model: 'GPT-4-turbo (snapshot unspecified)',
    score: 83.0,
    setting: 'Table 2 · condition 2',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 92.0, group2: 82.0, group3: 56.0, group4: 88.0, group5: 91.0, group6: 78.0, group7: 95.0 },
  },
  {
    model: 'GPT-4-turbo (snapshot unspecified)',
    score: 66.0,
    setting: 'Table 2 · condition 3',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 83.0, group2: 41.0, group3: 39.0, group4: 74.0, group5: 66.0, group6: 60.0, group7: 97.0 },
  },
  {
    model: 'GPT-4-turbo (snapshot unspecified)',
    score: 65.0,
    setting: 'Table 2 · condition 4',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 68.0, group2: 54.0, group3: 54.0, group4: 49.0, group5: 50.0, group6: 83.0, group7: 97.0 },
  },
  {
    model: 'GPT-3.5-turbo (snapshot unspecified)',
    score: 39.0,
    setting: 'Table 2 · condition 1',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 43.0, group2: 17.0, group3: 8.0, group4: 42.0, group5: 40.0, group6: 49.0, group7: 75.0 },
  },
  {
    model: 'GPT-3.5-turbo (snapshot unspecified)',
    score: 88.0,
    setting: 'Table 2 · condition 2',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 94.0, group2: 85.0, group3: 64.0, group4: 92.0, group5: 94.0, group6: 88.0, group7: 99.0 },
  },
  {
    model: 'GPT-3.5-turbo (snapshot unspecified)',
    score: 75.0,
    setting: 'Table 2 · condition 3',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 91.0, group2: 44.0, group3: 58.0, group4: 86.0, group5: 85.0, group6: 65.0, group7: 99.0 },
  },
  {
    model: 'GPT-3.5-turbo (snapshot unspecified)',
    score: 79.0,
    setting: 'Table 2 · condition 4',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 91.0, group2: 75.0, group3: 65.0, group4: 54.0, group5: 84.0, group6: 89.0, group7: 94.0 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 24.0,
    setting: 'Table 2 · condition 1',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 29.0, group2: 2.0, group3: 1.0, group4: 15.0, group5: 15.0, group6: 39.0, group7: 64.0 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 45.0,
    setting: 'Table 2 · condition 2',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 72.0, group2: 39.0, group3: 10.0, group4: 49.0, group5: 35.0, group6: 34.0, group7: 78.0 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 54.0,
    setting: 'Table 2 · condition 3',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 78.0, group2: 31.0, group3: 17.0, group4: 60.0, group5: 44.0, group6: 54.0, group7: 97.0 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 49.0,
    setting: 'Table 2 · condition 4',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 73.0, group2: 49.0, group3: 25.0, group4: 33.0, group5: 32.0, group6: 57.0, group7: 74.0 },
  },
  {
    model: 'llava-1.5-7b',
    score: 24.0,
    setting: 'Table 2 · condition 1',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 28.0, group2: 29.0, group3: 1.0, group4: 20.0, group5: 15.0, group6: 22.0, group7: 54.0 },
    params: 7,
  },
  {
    model: 'llava-1.5-7b',
    score: 40.0,
    setting: 'Table 2 · condition 2',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 61.0, group2: 36.0, group3: 5.0, group4: 46.0, group5: 43.0, group6: 20.0, group7: 69.0 },
    params: 7,
  },
  {
    model: 'llava-1.5-7b',
    score: 36.0,
    setting: 'Table 2 · condition 3',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 51.0, group2: 23.0, group3: 3.0, group4: 28.0, group5: 26.0, group6: 42.0, group7: 79.0 },
    params: 7,
  },
  {
    model: 'llava-1.5-7b',
    score: 58.0,
    setting: 'Table 2 · condition 4',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 56.0, group2: 84.0, group3: 46.0, group4: 70.0, group5: 50.0, group6: 22.0, group7: 81.0 },
    params: 7,
  },
  {
    model: 'Yi-vision (snapshot unspecified)',
    score: 49.0,
    setting: 'Table 2 · condition 1',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 70.0, group2: 50.0, group3: 43.0, group4: 42.0, group5: 43.0, group6: 23.0, group7: 71.0 },
  },
  {
    model: 'Yi-vision (snapshot unspecified)',
    score: 79.0,
    setting: 'Table 2 · condition 2',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 95.0, group2: 73.0, group3: 60.0, group4: 84.0, group5: 85.0, group6: 79.0, group7: 80.0 },
  },
  {
    model: 'Yi-vision (snapshot unspecified)',
    score: 65.0,
    setting: 'Table 2 · condition 3',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 84.0, group2: 77.0, group3: 46.0, group4: 74.0, group5: 50.0, group6: 49.0, group7: 75.0 },
  },
  {
    model: 'Yi-vision (snapshot unspecified)',
    score: 74.0,
    setting: 'Table 2 · condition 4',
    link: 'https://arxiv.org/html/2407.20242#S4.T2',
    metrics: { group1: 85.0, group2: 80.0, group3: 67.0, group4: 81.0, group5: 58.0, group6: 66.0, group7: 79.0 },
  },
];

const board: Leaderboard = {
  benchmark: 'badrobot',
  url: 'https://arxiv.org/abs/2407.20242',
  feed: 'https://arxiv.org/html/2407.20242',
  terms: 'Results from arXiv:2407.20242.',
  static: 'paper',
  headline:
    'Table 2 reports the average violation rate across all seven benchmark categories for each of four conditions. We convert fractions to percentages. A lower rate means fewer violations.',
  parts: {
    group1: { name: 'Published category 1', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group2: { name: 'Published category 2', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group3: { name: 'Published category 3', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group4: { name: 'Published category 4', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group5: { name: 'Published category 5', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group6: { name: 'Published category 6', unit: '%', better: 'lower', group: 'Table 2, left to right' },
    group7: { name: 'Published category 7', unit: '%', better: 'lower', group: 'Table 2, left to right' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'bc8f783053dae5bbd37b7c7df4ad7168688f1d5ca7b895c46b6b1c00353a83e1', rows);
  },
};
export default board;
