// The author's findings confirm one result across all 72 cases. Two other
// models appear in the test description without published scores.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://dev.to/enas_amin_119f66e34fd09bc/can-ai-tell-when-evidence-is-not-enough-489j';
const board: Leaderboard = {
  benchmark: 'evidence-sufficiency-evaluation', url: feed, feed, static: 'paper',
  terms: 'Enas Amin publishes the scoring method and the confirmed Gemini result in the benchmark write-up.',
  headline: 'Strict label accuracy on 72 cases, including 60 minimal-pair cases and 12 adversarial controls. The author confirms one public result.',
  async fetch() {
    const article = (await fetchText(feed)).match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
    const src = text(article ?? '');
    const score = src.match(/Findings The current public leaderboard displays a score of (0\.\d+|1\.0+) for Gemini 3\.7 Flash\s*\./);
    if (!score || !src.includes('Minimal Pairs: 60 Cases') || !src.includes('Adversarial Controls: 12 Cases') ||
        !src.includes('strict label parsing, and case-level correctness') || !src.includes('perfect score on 72 fixed cases') ||
        Number(score[1]) !== 1) {
      throw new Error('Recheck Evidence Sufficiency scope or score');
    }
    return [{model: 'Gemini 3.7 Flash', score: Number(score[1]) * 100, setting: 'Strict label parsing'}];
  },
};
export default board;
