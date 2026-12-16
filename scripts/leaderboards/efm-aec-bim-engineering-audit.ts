import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

// The December 14 runs used versions 3/2/1. A second retrofit score changed
// the denominator on December 15. The earlier results have a separate table.
export default kaggleVersioned({
  benchmark: 'efm-aec-bim-engineering-audit',
  owner: 'briankam1001',
  slug: 'efm-aec-bim-engineering-audit',
  kind: 'fraction',
  preserveScorePrecision: true,
  headline: 'Kaggle averages four scores. Retrofit design gets one score for the final answer and one for intermediate work. Each entry needs all four numeric results.',
  tasks: [
    { slug: 'efm-aec-bim-engineering-audit-v1', version: 5, key: 'permit', label: 'Permit plan-check audit' },
    { slug: 'efm-aec-bim-retrofit-design-aec4-0202', version: 4, key: 'retrofit', label: 'Retrofit design · final answer' },
    { slug: 'efm-aec-bim-retrofit-rlvr-shaped-aec4-0202', version: 2, key: 'intermediate', label: 'Retrofit design · intermediate credit' },
    { slug: 'efm-aec-bim-switchgear-loto-plan-aec4-0203', version: 3, key: 'plan', label: 'Switchgear LOTO plan' },
  ],
});
