// The Longform tab uses the entire CORAAL dataset. See constants.py
// in the Open ASR Space for the coverage of each long-form corpus.
import type { Leaderboard } from './types.ts';
import { openASR, openASRCorpus } from '../lib/boards/open-asr-corpus.ts';

const board: Leaderboard = {
  benchmark: 'coraal', ...openASR,
  headline: 'Long-form word error rate on the entire 159-hour CORAAL corpus across all locations, as evaluated by the Open ASR Leaderboard.',
  fetch: () => openASRCorpus('CORAAL'),
};
export default board;
