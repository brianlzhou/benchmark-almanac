// Hallucination-Free? Assessing the Reliability of Leading AI Legal Research Tools
// (arXiv:2405.20362, Magesh et al., Stanford RegLab & Yale; JELS 2025, doi:10.1111/jels.12413).
// 202 legal research queries evaluated across three commercial RAG products and gpt-4-turbo-2024-04-09.
// Pass 1: visual reading of printed integer percentage labels on Figure 4 left panel (accurate,
// incomplete, hallucination). Pass 2: exact vector bar coordinates in the source SVG
// (y span 460 to 2038.6 = 1578.6) verify exact integer counts over n = 202 and the right-panel
// conditional hallucination rates when responsive (34/165, 34/74, 66/151, 87/185).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

const URL = 'https://arxiv.org/html/2405.20362#S6.F4';
const FEED = 'https://arxiv.org/html/2405.20362v1/facet_stacked_and_responsive-eps-converted-to.svg';
const SHA256 = 'a6244af2f8a750796a5dbd48a1cbbf3cf749e372c64e809241090837fa2c5800';

const ROWS: LeaderboardRow[] = [
  {
    model: 'Lexis+ AI',
    score: 17,
    metrics: { accurate: 65, incomplete: 18, hallucinationWhenResponsive: 20.6 },
  },
  {
    model: 'Ask Practical Law AI',
    score: 17,
    metrics: { accurate: 20, incomplete: 63, hallucinationWhenResponsive: 45.9 },
  },
  {
    model: 'Westlaw AI-Assisted Research',
    score: 33,
    metrics: { accurate: 42, incomplete: 25, hallucinationWhenResponsive: 43.7 },
  },
  {
    model: 'gpt-4-turbo-2024-04-09',
    score: 43,
    metrics: { accurate: 49, incomplete: 8, hallucinationWhenResponsive: 47.0 },
  },
];

const board: Leaderboard = {
  benchmark: 'stanford-reglab-legal-rag',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  stats: {
    accurate: { name: 'Accurate (correct and grounded)', unit: '%', better: 'higher' },
    incomplete: { name: 'Incomplete (refusal or ungrounded)', unit: '%' },
    hallucinationWhenResponsive: { name: 'Hallucination rate when responsive', unit: '%', better: 'lower', note: 'Share of non-incomplete responses that hallucinate (Figure 4 right panel).' },
  },
  fetch() {
    return paperChartRows(FEED, SHA256, ROWS);
  },
};

export default board;
