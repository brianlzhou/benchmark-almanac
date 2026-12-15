import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'oxford-iiit-pet-dataset',
  name: 'OxfordPets',
  dataset: 'mteb/OxfordPets',
  metric: 'accuracy',
  unit: '%',
  headline: 'Breed classification accuracy under MTEB’s probe and zero-shot settings.',
  minRows: 52,
  zeroShot: { name: 'OxfordPetsZeroShot', dataset: 'mteb/OxfordPetsZeroShot', minRows: 46 },
});
