// Seed-TTS-Eval on Hugging Face Open TTS Leaderboard. Reads the Space's public Gradio refresh
// callback filtered strictly to the Seed-TTS evaluation set (both non-cloning and voice-cloning modes).
import type { Leaderboard } from './types.ts';
import {
  OPEN_TTS_FEED,
  OPEN_TTS_STATS,
  OPEN_TTS_TERMS,
  OPEN_TTS_URL,
  fetchOpenTtsDataset,
} from '../lib/boards/open-tts.ts';

const board: Leaderboard = {
  benchmark: 'seed-tts-eval',
  host: 'Hugging Face',
  url: OPEN_TTS_URL,
  feed: `${OPEN_TTS_FEED} (Seed-TTS)`,
  terms: OPEN_TTS_TERMS,
  headline: 'Average transcription error rate (%) on Seed-TTS-Eval from Hugging Face Open TTS Leaderboard, where lower is better.',
  parts: {
    englishWer: 'English WER',
    chineseCer: 'Chinese CER',
  },
  stats: OPEN_TTS_STATS,
  fetch: () => fetchOpenTtsDataset('Seed-TTS'),
};
export default board;
