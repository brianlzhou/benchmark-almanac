import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

export default kaggleVersioned({
  benchmark: 'rclaim-twin-pair-and-decoy-audit',
  owner: 'drpashamd4r',
  slug: 'rclaim-twin-pair-and-decoy-audit-benchmark',
  kind: 'fraction',
  tasks: [
    { slug: 'rclaim-twin-pair-audit', version: 3, key: 'twinPair', label: 'Twin-pair audit' },
    { slug: 'rclaim-holdout-ledger-audit', version: 3, key: 'ledger', label: 'Holdout ledger audit' },
    { slug: 'rclaim-receipt-gate-audit', version: 3, key: 'receipt', label: 'Receipt gate audit' },
  ],
});
