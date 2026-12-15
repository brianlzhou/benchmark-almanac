// ViquiQuAD: Catalan Wikipedia extractive QA benchmark from CLUB (Armengol-Estapé et al., arXiv:2107.07903).
// Parses Table 4 of the paper PDF: F1 (%) as headline with Exact Match (%) in stats.
import type { Leaderboard } from './types.ts';
import { CLUB_PDF, CLUB_URL, fetchClubQa } from '../lib/boards/lb-ps-pub-club.ts';

const board: Leaderboard = {
  benchmark: 'viquiquad',
  static: 'paper',
  url: CLUB_URL,
  feed: `${CLUB_PDF} (Table 4)`,
  headline: 'F1 score (%)',
  terms: 'Published in Armengol-Estapé et al. (2021) on arXiv; paper license and citation terms apply.',
  stats: {
    em: { name: 'Exact match', unit: '%', better: 'higher' },
  },
  async fetch() {
    return fetchClubQa('viquiquad');
  },
};

export default board;
