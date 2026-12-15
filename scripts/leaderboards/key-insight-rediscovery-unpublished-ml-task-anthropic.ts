import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'key-insight-rediscovery-unpublished-ml-task-anthropic',
  host: 'Anthropic',
  static: 'paper',
  url: 'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf#page=45',
  feed: 'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf',
  terms: 'Anthropic reports the counts from an unnamed external testing partner in section 2.3.7 of the Mythos Preview system card.',
  headline: 'Share of the five key insights rediscovered on one unpublished ML task. The percentage is the count divided by five. No task completion rate was reported.',
  stats: { insights: { name: 'Insights rediscovered out of five', unit: 'count', better: 'higher' } },
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '55f6ed1c0735ec1b5b14d99c91794fb759ac4647edc64381123b68be89fd3225',
        [
          // PDF page 45, external testing, item 1.
          { model: 'Claude Mythos Preview (early snapshot)', score: 80, setting: 'External partner · pre-release', metrics: {'insights': 4},
            link: 'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf#page=45' },
          { model: 'Claude Opus 4.6', score: 40, setting: 'External partner', metrics: {'insights': 2},
            link: 'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf#page=45' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
