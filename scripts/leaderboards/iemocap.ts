// MTEB IEMOCAPEmotion scores API, task.reference = 10.1007/s10579-008-9076-6.
// Compare each accuracy with the single reported subset at subsetScores.default.train.
import type { Leaderboard } from './types.ts';
import { audioScores, audioStats } from '../lib/boards/doi-audio-mteb.ts';

const feed = 'https://mteb-leaderboard-backend.hf.space/v1/tasks/IEMOCAPEmotion/scores';

export default {
  benchmark: 'iemocap',
  url: 'https://leaderboard.mteb.org/tasks/IEMOCAPEmotion',
  feed,
  host: 'MTEB',
  terms: 'MTEB makes task results available through its public leaderboard API.',
  headline: 'MTEB reports mean five-fold accuracy for emotion classification with a logistic regression probe on audio embeddings. Each labeled utterance is held out once.',
  stats: audioStats,
  async fetch() {
    return audioScores(feed, 'IEMOCAPEmotion');
  },
} satisfies Leaderboard;
