// Models identify interface layout regions. The score is the published intersection over union percentage.
// Score: layout IoU (%).
import type { Leaderboard } from './types.ts';
import { sourceBoard, trackRows } from '../lib/boards/ui-vision.ts';
import { includePaper } from '../lib/boards/ui-vision-paper.ts';
const board: Leaderboard = {
  benchmark: 'ui-vision-layout-grounding',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    paperTokens: {
      name: 'Mean output tokens',
      unit: 'tokens',
      note: 'The authors counted output tokens with the GPT-4 tokenizer.',
    },
    paperLatency: {
      name: 'Mean latency per query',
      unit: 'seconds',
      better: 'lower',
    },
    paperGpus: {
      name: 'H100 GPUs',
      unit: 'count',
    },
  },
  url: sourceBoard.url,
  feed: sourceBoard.feed,
  terms: sourceBoard.terms,
  aliases: sourceBoard.aliases,
  fetch: async () => includePaper('layout', await trackRows('^Layout grounding', '^.*$')),
};
export default board;
