// The Longform tab uses the entire CORAAL dataset. See constants.py
// in the Open ASR Space for the coverage of each long-form corpus.
import type { Leaderboard } from './types.ts';
import { openASR, openASRCorpus } from '../lib/boards/open-asr-corpus.ts';

const board: Leaderboard = {
  benchmark: 'coraal', ...openASR,
  headline: 'Long-form word error rate on the entire 159-hour CORAAL corpus across all locations, as evaluated by the Open ASR Leaderboard. Odesa-1 Pro without the ensemble label is the earlier API run.',
  async fetch() {
    const rows = await openASRCorpus('CORAAL');
    // Open ASR v1.20 replaces the API submission with a separate open-weight ensemble.
    // https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/blob/475e81ad72000e8757894116fdd6259994da7b88/init.py
    const current = rows.filter(row => row.model.startsWith('SperoAI/odesa-1-pro'));
    if (current.length !== 1 || current[0].model !== 'SperoAI/odesa-1-pro (ensemble)' || !current[0].open)
      throw new Error('Review the CORAAL Odesa API and ensemble identities');
    // Keep the v1.19.1 API observation from the December 17 board.
    // https://github.com/brianlzhou/benchmark-almanac/blob/86fdd4f1566fdadfac3900c2b26d2bea3b6adb55/data/scores/rows/c.json
    rows.push({ model: 'SperoAI/odesa-1-pro', score: 12.36, open: false });
    return rows;
  },
};
export default board;
