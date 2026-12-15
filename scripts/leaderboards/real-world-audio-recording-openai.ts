// OpenAI Real-World Audio Recording benchmark: WER chart published in the GPT-Live-Transcribe launch announcement (lower is better).
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://community.openai.com/t/gpt-live-transcribe-and-gpt-transcribe-two-new-transcription-models-in-the-api/1388318';
const IMAGE = 'https://us1.discourse-cdn.com/openai1/optimized/4X/8/1/5/815b8a44ee8cee522d556f01a231cea1db77e781_2_690x443.png';

const board: Leaderboard = {
  benchmark: 'real-world-audio-recording-openai',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, '245867ff2ee4c272182c8bc5369c5fb04901077d41e7e976013ce6cb2316cbc9', [
      { model: 'gpt-live-transcribe', score: 9.6 },
      { model: 'gpt-realtime-whisper', score: 11.65 },
    ]);
  },
};

export default board;
