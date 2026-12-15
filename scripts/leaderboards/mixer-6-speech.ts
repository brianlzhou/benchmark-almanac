// Mixer 6 Speech. NVIDIA Nemotron 3.5 Transcribe, Tables 13, 14 and 16.
// The score is concatenated minimum-permutation word error rate for full Mixer 6 sessions. Lower is better. NVIDIA ran the main test on H100 GPUs and the checkpoint comparison on a GB300.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf';
const digest = '8ff2bad60f5deb87966e90602c19c3b1681acf1ebd4b19ab866bf3e44792fda7';
const board: Leaderboard = {
  benchmark: 'mixer-6-speech',
  static: 'paper',
  url: 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf',
  feed,
  terms: "The paper is publicly available on research.nvidia.com. See the paper for rights and attribution.",
  headline: "The score is concatenated minimum-permutation word error rate for full Mixer 6 sessions. Lower is better. NVIDIA ran the main test on H100 GPUs and the checkpoint comparison on a GB300.",
  host: "NVIDIA",
  stats: {
    "short": {"name": "10 to 20 seconds cpWER", "unit": "%", "better": "lower"},
    "medium": {"name": "60 to 90 seconds cpWER", "unit": "%", "better": "lower"},
    "long": {"name": "120 to 180 seconds cpWER", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Nemotron 3.5 Transcribe", "score": 14.8, "setting": "Full sessions, main comparison", "metrics": {"short": 26.64, "medium": 15.8, "long": 15.27}},
      {"model": "DiCoW v3.3 + DiariZen-v2", "score": 14.74, "setting": "Full sessions, main comparison"},
      {"model": "Multi-talker Parakeet + Nemotron 3 Diarization", "score": 16.92, "setting": "Full sessions, main comparison"},
      {"model": "MOSS-Transcribe-Diarize", "score": 13.25, "setting": "Full sessions, main comparison"},
      {"model": "VibeVoice-ASR", "score": 16.45, "setting": "Full sessions, main comparison"},
      {"model": "Nemotron 3.5 Transcribe", "score": 15.85, "setting": "BF16, GB300, two MTP draft tokens"},
      {"model": "Nemotron 3.5 Transcribe", "score": 15.96, "setting": "FP8, GB300, two MTP draft tokens"},
      {"model": "Nemotron 3.5 Transcribe", "score": 16.01, "setting": "NVFP4, GB300, two MTP draft tokens"},
    ];
    return checked(rows, 8);
  },
};
export default board;
