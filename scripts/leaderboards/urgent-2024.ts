// https://github.com/huggingface/open_asr_leaderboard/blob/main/scripts/prepare_urgent2024.py
// Open ASR names the non-blind noisy recognition test URGENT24. The blind
// speech enhancement competition reports a different metric on other audio.
import type { Leaderboard } from './types.ts';
import { openASR, openASRCorpus } from '../lib/boards/open-asr-corpus.ts';

const board: Leaderboard = {
  benchmark: 'urgent-2024', ...openASR,
  headline: 'Word error rate (WER) on the noisy non-blind URGENT24 test. The Open ASR Leaderboard evaluates short-form English recognition on all 1,000 clips (1.92 hours).',
  stats: {
    spelling: {
      name: 'Reference spelling copy rate', unit: '%',
      note: 'How often the model follows the reference spelling when valid alternatives exist. A high rate alone cannot establish training on test data.',
    },
  },
  fetch: () => openASRCorpus('URGENT24'),
};
export default board;
