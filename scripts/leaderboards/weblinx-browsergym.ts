// The authors distinguish WebLINX 1.1 from the original leaderboard. It changes which steps count,
// includes tab actions and uses 2,650 test episodes. https://github.com/McGill-NLP/weblinx-browsergym
import type { Leaderboard } from './types.ts';
import { browserGym, gymAliases, protocol, readGym } from '../lib/boards/browsergym.ts';

const board: Leaderboard = {
  benchmark: 'weblinx-browsergym', host: 'BrowserGym', harnesses: 'system',
  url: browserGym.url, feed: browserGym.feed, terms: browserGym.terms, aliases: gymAliases, verified: protocol,
  headline: 'BrowserGym reports the mean partial credit for predicting one action per episode on the WebLINX 1.1 test split.',
  fetch: () => readGym('WebLINX'),
};
export default board;
