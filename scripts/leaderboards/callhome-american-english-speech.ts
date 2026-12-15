import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// Nemotron 3.5 Transcribe technical report, Table 14, page 27. Full sessions, CH109 column.
const rows: LeaderboardRow[] = [
  { model: 'Nemotron 3.5 Transcribe', setting: 'full sessions, speaker-attributed transcription', score: 11.5 },
  {
    model: 'DiCoW v3.3',
    setting: 'full sessions, speaker-attributed transcription',
    score: 10.8,
    models: ['DiCoW v3.3', 'DiariZen-v2'],
  },
  {
    model: 'Multi-talker Parakeet',
    setting: 'full sessions, speaker-attributed transcription',
    score: 13.0,
    models: ['Multi-talker Parakeet', 'Nemotron 3 Diarization'],
  },
  { model: 'MOSS-Transcribe-Diarize', setting: 'full sessions, speaker-attributed transcription', score: 10.72 },
  { model: 'VibeVoice-ASR', setting: 'full sessions, speaker-attributed transcription', score: 12.08 },
];

const board: Leaderboard = {
  benchmark: 'callhome-american-english-speech',
  url: 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf',
  feed: 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf',
  terms: 'The NVIDIA Nemotron 3.5 Transcribe technical report publishes aggregate results in Table 14.',
  static: 'paper',
  headline:
    'The authors compare five systems on the same 109 two-speaker sessions. They use concatenated minimum-permutation word error rate. Lower values indicate fewer errors.',
  harnesses: 'system',
  reference: ['full sessions, speaker-attributed transcription'],
  async fetch() {
    return paperChartRows(board.feed, '8ff2bad60f5deb87966e90602c19c3b1681acf1ebd4b19ab866bf3e44792fda7', rows);
  },
};
export default board;
