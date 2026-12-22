import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

const board = kaggleVersioned({
  benchmark: 'rattlebench-upgrade-review',
  owner: 'devpratapsingh05',
  slug: 'rattlebench-upgrade-review',
  kind: 'pass-rate',
  count: 6,
  taskDigest: '9c070fb2d038d4734e487697d5a37a9b97fca3cb196958a5f0fcbbbc2a553147',
  grades: {
    'rattlestack-windows-review': 'Windows',
    'rattlestack-frames-review': 'Frames',
    'rattlestack-cursor-review': 'Cursor',
    'rattlestack-cascade-review': 'Cascade',
    'rattlestack-strided-review': 'Strided',
    'rattlestack-ring-review': 'Ring',
  },
  headline: 'Kaggle reports the percentage of six upgrade reviews passed. Each task shows 100 for a pass and 0 for a failure.',
});

board.retainDatedRuns = true;
const read = board.fetch.bind(board);
board.fetch = async () => {
  const rows = await read();
  if (new Set(rows.map(r => r.model)).size < 11) throw new Error('Expected 11 complete RattleBench model versions');
  return rows.map(r => ({ ...r, preserveSourceNumbers: true }));
};
export default board;
