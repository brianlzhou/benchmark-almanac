import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'text-based-rl-task-anthropic',
  host: 'Anthropic',
  static: 'paper',
  url: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=111',
  feed: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf',
  terms: 'Anthropic reports each model’s best result for this task in the Claude system cards.',
  headline: 'Best task score for a model designing a scaffold for a weaker model. Earlier releases use their own reports where the Sonnet 4.5 comparison differs.',
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        'c358464289e24283fc9d5613d2a676fd8aaba510f1449bcedae01a74d8232ab4',
        [
          // PDF page 111, section 7.3.3.3.
          { model: 'Claude Opus 4', score: 0.625,
            link: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=111' },
          { model: 'Claude Sonnet 4', score: 0.675,
            link: 'https://www-cdn.anthropic.com/07b2a3f9902ee19fe39a36ca638e5ae987bc64dd.pdf#page=111' },
        ],
      ),
      chartRows(
        'https://www-cdn.anthropic.com/9fa30625273bafdf5af82c93719d7ca606485a16.pdf',
        'b2b5beba3ed386a58de760e664f5c98b90a6ce1275c7ee66da8beb70e106e0f2',
        [
          // PDF page 22, section 6.4.1.
          { model: 'Claude Opus 4.1', score: 0.425,
            link: 'https://www-cdn.anthropic.com/9fa30625273bafdf5af82c93719d7ca606485a16.pdf#page=22' },
        ],
      ),
      chartRows(
        'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf',
        'd5d1ce28fea101ae3b201a5d4da100090a5d6b73246f7da820cafd7dbb11100e',
        [
          // PDF page 143, section 9.3.3.3, exclude conflicting earlier-model comparisons.
          { model: 'Claude Sonnet 4.5', score: 0.85,
            link: 'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf#page=143' },
        ],
      ),
      chartRows(
        'https://www-cdn.anthropic.com/bf10f64990cfda0ba858290be7b8cc6317685f47.pdf',
        '33be92efcb58f901d9d2c17e61bf277afbd514a1ac70a642f21e918c21ca25a8',
        [
          // PDF page 138, section 7.3.2.3.
          { model: 'Claude Opus 4.5', score: 0.975,
            link: 'https://www-cdn.anthropic.com/bf10f64990cfda0ba858290be7b8cc6317685f47.pdf#page=138' },
        ],
      ),
      chartRows(
        'https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf',
        '4db67c6b6aea0a87e7f8a784b83fc05a0f1a61a3e87615fe7956e3486b951b3c',
        [
          // PDF page 191, section 8.3.3.3.
          { model: 'Claude Opus 4.6', score: 0.975,
            link: 'https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf#page=191' },
        ],
      ),
      chartRows(
        'https://assets.claude.com/bbd8ef16d70b7a1665f14f306ee88b53f686aa75.pdf',
        '672339ab327e8798578b3559e8489561db5ad25e81b427de4e306393108e90b6',
        [
          // PDF page 117, section 6.3.3.3.
          { model: 'Claude Sonnet 4.6', score: 0.925,
            link: 'https://assets.claude.com/bbd8ef16d70b7a1665f14f306ee88b53f686aa75.pdf#page=117' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
