// Decagon reports seconds per reply and sample standard deviation across runs. Fireworks' generic
// metric labels use different definitions. The adherence-bench row builder and raw fields agree.
import { fireworksBoard } from '../lib/boards/fireworks.ts';

const source = fireworksBoard('adherence-bench', 'customer-support/adherence-bench', (row, raw) => {
  const m = row.metrics;
  if (!m || m.duration_per_task !== raw.lat || m.publishedSpread !== raw.publishedSpread ||
      typeof raw.spreadTitle !== 'string' || !/sample standard deviation/i.test(raw.spreadTitle)) {
    throw new Error('Unexpected adherence-bench time or spread');
  }
  if (typeof raw.p90 === 'number' && Number.isFinite(raw.p90) && raw.p90 >= 0) m.replyP90 = raw.p90;
  if (typeof raw.passed === 'number' && Number.isSafeInteger(raw.passed) && raw.passed >= 0) m.passed = raw.passed;
  // The feed's last_updated dates the entire benchmark. It does not date any one evaluation.
  delete row.date;
});
source.host = 'Fireworks AI';
source.stats = {
  cost_per_task: { name: 'Cost per task', unit: 'usd', better: 'lower' },
  duration_per_task: { name: 'Estimated reply time (p50)', unit: 'seconds', better: 'lower',
    note: 'Decagon measures the time to each agent reply.' },
  replyP90: { name: 'Estimated reply time (p90)', unit: 'seconds', better: 'lower' },
  k: { name: 'Trials per task', unit: 'count' },
  passed: { name: 'Trials passed', unit: 'count', better: 'higher' },
  publishedSpread: {
    name: 'Pass-rate standard deviation', unit: '%', better: 'lower',
    note: 'Decagon reports the sample standard deviation across five runs in percentage points.',
  },
};
export default source;
