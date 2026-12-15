import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

// The author specifies percentage points and lower is better despite the feed's descending order.
export default kaggleVersioned({
  benchmark: '3i-atlas-return-forecasting',
  owner: 'tianlinzhao1',
  slug: '3i-atlas-volatility-forecast',
  kind: 'percentage-points',
  tasks: [{ slug: 'atlas-vol-forecast', version: 11 }],
  headline: 'The hosted score covers 54 frozen windows. The author reports percentage points, with lower scores better.',
});
