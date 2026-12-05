import type { Leaderboard } from './types.ts';
import { fairchemFeed, fairchemRows } from '../lib/boards/fairchem.ts';
export default {
  benchmark: 'oc20', url: 'https://huggingface.co/spaces/facebook/fairchem_leaderboard', feed: fairchemFeed,
  terms: 'Meta publishes these results through its public Gradio app. The backing dataset is not accessed.',
  headline: 'IS2RE test energy MAE in meV, averaged across the four test splits. Lower is better. S2EF is a separate task.',
  parts: { id: 'ID', ood_ads: 'OOD adsorbates', ood_cat: 'OOD catalysts', ood_both: 'OOD both' },
  fetch: () => fairchemRows('oc20'),
} satisfies Leaderboard;
