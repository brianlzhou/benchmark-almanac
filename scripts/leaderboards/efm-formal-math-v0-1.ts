import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

export default kaggleVersioned({
  benchmark: 'efm-formal-math-v0-1',
  owner: 'michaelspletstoser',
  slug: 'efm-formal-math-v0-1',
  kind: 'ladder',
  // Stored separately in the dated pass-fail-v4-dec-21 table. Flag any other
  // binary result for review instead of silently omitting a new measurement.
  binaryRuns: [
    ['Grok 4.7', 'grok-4.7', '2026-12-21T00:39:56.314195Z', false],
    ['Kimi K3.1 Pro', 'kimi-k3.1-pro', '2026-12-21T00:31:26.746661Z', false],
  ],
  tasks: [{ slug: 'efm-formal-math-v0-1-5-tier-exact-certificate-ladder', version: 4 }],
  revision: { version: 1, setting: 'Five-tier task v4', since: '2026-12-16', minimum: 17 },
  headline: 'Task version 4 reports a five-tier score. The table excludes Boolean results and keeps the earlier task version separate.',
});
