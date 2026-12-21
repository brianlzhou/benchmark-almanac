import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

const board = kaggleVersioned({
  benchmark: 'understanding-of-time',
  owner: 'shaimahaque',
  slug: 'understanding-of-time',
  kind: 'pass-rate',
  count: 3,
  taskDigest: '11563d8df41907a64ebfa82a4f701c7270b0b0713629d938813c4d8cf02b7914',
  headline: 'Kaggle reports the percentage of three UTC conversions passed.',
});

const read = board.fetch.bind(board);
board.fetch = async () => {
  const rows = await read();
  // A partial result can still have a published overall. Keep the original coverage.
  if (new Set(rows.map(r => r.model)).size < 23) throw new Error('Expected 23 complete model versions for Understanding of time');
  return rows.map(r => ({ ...r, preserveSourceNumbers: true }));
};

export default board;
