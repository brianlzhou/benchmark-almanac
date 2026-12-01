// MiniMax TTS Multilingual Test Set on Hugging Face Open TTS Leaderboard. Reads the Space's public
// Gradio refresh callback filtered strictly to the MiniMax dataset (both non-cloning and voice-cloning).
import type { Leaderboard } from './types.ts';
import {
  OPEN_TTS_FEED,
  OPEN_TTS_PARTS,
  OPEN_TTS_STATS,
  OPEN_TTS_TERMS,
  OPEN_TTS_URL,
  fetchOpenTtsDataset,
} from '../lib/boards/open-tts.ts';

const UNCOVERED = new Set([
  'persianCer', 'ukrainianWer', 'swedishWer', 'danishWer', 'norwegianWer',
  'filipinoWer', 'malayWer', 'hungarianWer', 'hebrewWer', 'bulgarianWer',
  'croatianWer', 'slovakWer', 'catalanWer',
]);

const board: Leaderboard = {
  benchmark: 'minimax-tts-multilingual-test-set',
  host: 'Hugging Face',
  url: OPEN_TTS_URL,
  feed: `${OPEN_TTS_FEED} (MiniMax)`,
  terms: OPEN_TTS_TERMS,
  headline: 'Average transcription error rate (%) on the MiniMax TTS Multilingual Test Set from Hugging Face Open TTS Leaderboard, where lower is better.',
  parts: Object.fromEntries(Object.entries(OPEN_TTS_PARTS).filter(([k]) => !UNCOVERED.has(k))),
  stats: OPEN_TTS_STATS,
  fetch: () => fetchOpenTtsDataset('MiniMax'),
};
export default board;
