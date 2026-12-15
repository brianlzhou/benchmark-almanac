// The source reports no overall score. The headline is the plain mean of the 6 task accuracies, computed by this importer.
// SocialMaze evaluates social reasoning across six tasks under deep reasoning, dynamic interaction, and uncertainty.
// Reads Table 4 (5-run mean accuracy across all 6 tasks) from the EMNLP 2026 Findings ACL Anthology PDF, skipping Human (avg.).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1213.pdf';

const board: Leaderboard = {
  benchmark: 'socialmaze',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1213/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.findings-emnlp.1213/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its 6 task accuracies in Table 4.',
  parts: {
    hrd: { name: 'Hidden Role Deduction', unit: '%' },
    findTheSpy: { name: 'Find the Spy', unit: '%' },
    ratingEstimation: { name: 'Rating Estimation', unit: '%' },
    socialGraph: { name: 'Social Graph Analysis', unit: '%' },
    reviewDecision: { name: 'Review Decision Prediction', unit: '%' },
    userProfile: { name: 'User Profile Inference', unit: '%' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 4: Overall Accuracy (%) on SocialMaze Tasks.')[1]?.split('Human (avg.)')[0];
    if (!block?.includes('Gemini-2.5-Pro') || !block.includes('Llama-3.1-8B')) {
      throw new Error('SocialMaze Table 4 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/,
      );
      if (!m) continue;
      const model = m[1].trim();
      const vals = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]), Number(m[7])];
      const score = Number((vals.reduce((a, b) => a + b, 0) / 6).toFixed(4));
      rows.push({
        model,
        score,
        trials: 5,
        metrics: {
          hrd: vals[0],
          findTheSpy: vals[1],
          ratingEstimation: vals[2],
          socialGraph: vals[3],
          reviewDecision: vals[4],
          userProfile: vals[5],
        },
      });
    }
    return checked(rows, 12);
  },
};

export default board;
