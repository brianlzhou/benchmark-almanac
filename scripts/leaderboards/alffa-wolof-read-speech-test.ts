// ALFFA Wolof Read Speech Test. Table 5.
// The score is Wolof test word error rate with diacritics and speaker adaptation. Lower is better.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/L16-1611.pdf';
const digest = '105f1c988cc83e3591b9f3ab61c87098344abf4bbb1282724811cb72cebc570c';
const board: Leaderboard = {
  benchmark: 'alffa-wolof-read-speech-test',
  static: 'paper',
  url: 'https://aclanthology.org/L16-1611/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is Wolof test word error rate with diacritics and speaker adaptation. Lower is better.",
  stats: {
    "plain": {"name": "Test without diacritics", "unit": "%", "better": "lower"},
    "dev": {"name": "Development", "unit": "%", "better": "lower"},
    "devPlain": {"name": "Development without diacritics", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "HMM/GMM", "score": 37.95, "setting": "Speaker adaptation, LM1", "metrics": {"plain": 36.2, "dev": 33.51, "devPlain": 31.6}},
      {"model": "HMM/GMM", "score": 35.97, "setting": "Speaker adaptation, LM2", "metrics": {"plain": 34.1, "dev": 31.7, "devPlain": 29.7}},
      {"model": "SGMM+MMI", "score": 35.24, "setting": "Speaker adaptation, LM1", "metrics": {"plain": 33.5, "dev": 30.37, "devPlain": 28.4}},
      {"model": "SGMM+MMI", "score": 33.56, "setting": "Speaker adaptation, LM2", "metrics": {"plain": 31.7, "dev": 28.56, "devPlain": 26.6}},
      {"model": "DNN+sMBR", "score": 35.45, "setting": "Speaker adaptation, LM1", "metrics": {"plain": 33.6, "dev": 29.1, "devPlain": 27.2}},
      {"model": "DNN+sMBR", "score": 33.63, "setting": "Speaker adaptation, LM2", "metrics": {"plain": 31.7, "dev": 27.21, "devPlain": 25.1}},
    ];
    return checked(rows, 6);
  },
};
export default board;
