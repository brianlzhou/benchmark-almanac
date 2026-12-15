import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/project-site-tables.ts';
import { udpipe, udStats } from '../lib/boards/project-site-ud.ts';

const feed = 'https://ufal.mff.cuni.cz/udpipe/2/models';

const board: Leaderboard = {
  benchmark: 'ud-ancient-hebrew-ptnk', url: 'https://ufal.mff.cuni.cz/udpipe/2/models#ancient_hebrew-ptnk-ud-2.17-251125', feed, host: 'UDPipe',
  terms: 'ÚFAL publishes the test results and model licenses on its public UDPipe 2 Models page.',
  headline: 'UDPipe reports labeled attachment F1 on all of the UD 2.17 Ancient Hebrew PTNK test set, with raw text or supplied word boundaries.',
  stats: udStats,
  async fetch() {
    return checked(udpipe(await fetchText(feed), 'ancient_hebrew-ptnk-ud-2.17-251125'), 0, 100);
  },
};
export default board;
