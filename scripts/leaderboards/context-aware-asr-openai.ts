// OpenAI Context Aware ASR Benchmark: chart published in the GPT-Live-Transcribe API launch announcement.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://community.openai.com/t/gpt-live-transcribe-and-gpt-transcribe-two-new-transcription-models-in-the-api/1388318';
const IMAGE = 'https://us1.discourse-cdn.com/openai1/optimized/4X/8/a/b/8ab8645d9aa0ead1d62d4839333ecfd00ea6bede_2_690x436.png';

const board: Leaderboard = {
  benchmark: 'context-aware-asr-openai',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, 'fe5a842307ba23df88b591a42d73ac6e25bfcb2cd0fbd8efba6f3d2f186a9dc8', [
      { model: 'gpt-live-transcribe', setting: 'with context', score: 44.6 },
      { model: 'gpt-live-transcribe', setting: 'without context', score: 38.5 },
      { model: 'gpt-realtime-whisper', setting: 'with context', score: 32.2 },
      { model: 'gpt-realtime-whisper', setting: 'without context', score: 32.4 },
    ]);
  },
};

export default board;
