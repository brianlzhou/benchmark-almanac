import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'internal-ai-research-evaluation-suite-2-anthropic',
  host: 'Anthropic',
  static: 'paper',
  url: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=115',
  feed: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf',
  terms: 'Anthropic publishes weighted results for its private second research suite in the Claude system cards.',
  headline: 'Weighted score across the research tasks, including partial credit. Original model results take precedence over conflicting later comparisons.',
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        'c358464289e24283fc9d5613d2a676fd8aaba510f1449bcedae01a74d8232ab4',
        [
          // PDF page 115, section 7.3.4.
          { model: 'Claude 3.7 Sonnet', score: 0.44, setting: 'Comparison in Claude 4 report',
            link: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=115' },
          { model: 'Claude Opus 4', score: 0.355,
            link: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=115' },
          { model: 'Claude Sonnet 4', score: 0.365,
            link: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=115' },
        ],
      ),
      chartRows(
        'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf',
        'd5d1ce28fea101ae3b201a5d4da100090a5d6b73246f7da820cafd7dbb11100e',
        [
          // PDF page 148, section 9.3.4, exclude the conflicting Sonnet 4 comparison.
          { model: 'Claude Opus 4.1', score: 0.507, setting: 'Comparison in Sonnet 4.5 report',
            link: 'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf#page=148' },
          { model: 'Claude Sonnet 4.5', score: 0.514,
            link: 'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf#page=148' },
        ],
      ),
      chartRows(
        'https://www-cdn.anthropic.com/bf10f64990cfda0ba858290be7b8cc6317685f47.pdf',
        '33be92efcb58f901d9d2c17e61bf277afbd514a1ac70a642f21e918c21ca25a8',
        [
          // PDF page 142, section 7.3.3.
          { model: 'Claude Opus 4.5', score: 0.604,
            link: 'https://www-cdn.anthropic.com/bf10f64990cfda0ba858290be7b8cc6317685f47.pdf#page=142' },
        ],
      ),
      chartRows(
        'https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf',
        '4db67c6b6aea0a87e7f8a784b83fc05a0f1a61a3e87615fe7956e3486b951b3c',
        [
          // PDF page 195, section 8.3.4, prefer four decimals to the later rounded value.
          { model: 'Claude Opus 4.6', score: 0.6124,
            link: 'https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf#page=195' },
        ],
      ),
      chartRows(
        'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf',
        '55f6ed1c0735ec1b5b14d99c91794fb759ac4647edc64381123b68be89fd3225',
        [
          // PDF page 36, Table 2.3.3.A.
          { model: 'Claude Mythos Preview', score: 0.65,
            link: 'https://assets.claude.com/7624816413e9b4d2e3ba620c5a5e091b98b190a5.pdf#page=36' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
