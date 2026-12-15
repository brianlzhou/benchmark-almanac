// BrowserGym runs the MiniWoB++ benchmark with 125 task types and five seeds per task.
import type { Leaderboard } from './types.ts';
import { browserGym, gymAliases, protocol, readGym } from '../lib/boards/browsergym.ts';

const board: Leaderboard = {
  benchmark: 'miniwob-plus-plus', host: 'BrowserGym', harnesses: 'system',
  url: browserGym.url, feed: browserGym.feed, terms: browserGym.terms, aliases: gymAliases, verified: protocol,
  fetch: () => readGym('MiniWoB'),
};
export default board;
