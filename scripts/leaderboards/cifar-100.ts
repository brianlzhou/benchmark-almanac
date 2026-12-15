import { mtebTask } from '../lib/boards/mteb-scores.ts';

export default mtebTask({
  benchmark: 'cifar-100',
  name: 'CIFAR100',
  dataset: 'mteb/cifar100',
  metric: 'accuracy',
  unit: '%',
  headline: 'Image classification accuracy across 100 classes under MTEB’s probe and zero-shot settings.',
  minRows: 45,
  zeroShot: { name: 'CIFAR100ZeroShot', dataset: 'mteb/CIFAR100ZeroShot', minRows: 47 },
});
