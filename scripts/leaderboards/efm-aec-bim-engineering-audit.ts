import { kaggleVersioned } from '../lib/boards/kaggle-versioned.ts';

export default kaggleVersioned({
  benchmark: 'efm-aec-bim-engineering-audit',
  owner: 'briankam1001',
  slug: 'efm-aec-bim-engineering-audit',
  kind: 'fraction',
  headline: 'The score covers the three Kaggle tasks at 2,048 pixels and requires a numeric result for each task.',
  tasks: [
    { slug: 'efm-aec-bim-engineering-audit-v1', version: 3, key: 'permit', label: 'Permit plan-check audit' },
    { slug: 'efm-aec-bim-retrofit-design-aec4-0202', version: 2, key: 'retrofit', label: 'Retrofit design' },
    { slug: 'efm-aec-bim-switchgear-loto-plan-aec4-0203', version: 1, key: 'plan', label: 'Switchgear LOTO plan' },
  ],
});
