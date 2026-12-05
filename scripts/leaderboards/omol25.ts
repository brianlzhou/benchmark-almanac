import type { Leaderboard } from './types.ts';
import { fairchemFeed, fairchemRows } from '../lib/boards/fairchem.ts';
export default {
  benchmark: 'omol25', url: 'https://huggingface.co/spaces/facebook/fairchem_leaderboard', feed: fairchemFeed,
  terms: 'Meta publishes these results through its public Gradio app. The backing dataset is not accessed.',
  headline: 'S2EF energy MAE in meV over the entire test set. Lower is better. Application evaluations remain separate.',
  parts: { biomolecules: 'Biomolecules', electrolytes: 'Electrolytes', metal_complexes: 'Metal complexes', neutral_organics: 'Neutral organics' },
  stats: { forces: { name: 'Force MAE in meV per angstrom', unit: 'score', better: 'lower' } },
  fetch: () => fairchemRows('omol25'),
} satisfies Leaderboard;
