import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { aliases, publicResults } from '../lib/boards/blobfish-clb.ts';

const files = 'https://raw.githubusercontent.com/blobfishai/consumer-litigation-bench/main/';
const board: Leaderboard = {
  benchmark: 'blobfish-consumer-litigation-bench',
  url: 'https://github.com/blobfishai/consumer-litigation-bench/blob/main/README.md#L151-L162',
  feed: files + 'edition_manifest.json',
  terms: 'Blobfish publishes the aggregate results on GitHub. The data license covers the task files. This reader uses only the results table and edition summary.',
  headline: 'Stage 1 pass@1 on the 50 public tasks. Each model had one attempt per task in Harbor DatedWorld 5.0.0. Grader 3.1.2 checked findings, citations and the supporting document. The separate memo scores use two model judges.',
  aliases,
  aliasesOnly: true,
  retainParticipants: true,
  reference: ['Harbor'],
  parts: {
    strict: { name: 'Strict pass@1', group: 'Task results' },
    fields: { name: 'Mean field score', group: 'Task results' },
    grounding: { name: 'Pinpoint grounding', group: 'Task results' },
    rubric: { name: 'Mean rubric score', group: 'Memo quality' },
    threshold: { name: 'Rubric score of 80% or more', group: 'Memo quality' },
  },
  stats: {
    publishedComposite: { name: 'Reported composite', unit: '%', note: 'The published weights are 45% for fields, 15% for grounding and 40% for memo quality. Several results differ from the weighted means beyond rounding.' },
    passes: { name: 'Stage 1 passes', unit: 'count' },
    tasks: { name: 'Public tasks', unit: 'count' },
    replays: { name: 'Replays', unit: 'count' },
    mismatches: { name: 'Replay mismatches', unit: 'count' },
  },
  async fetch() {
    const [summary, readme] = await Promise.all([fetchText(board.feed), fetchText(files + 'README.md')]);
    return publicResults(JSON.parse(summary), readme);
  },
};
export default board;
