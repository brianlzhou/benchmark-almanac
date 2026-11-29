// PostTrainBench results version 1.1 (released 2026-07-28). The parser lives in posttrainbench.ts.
// Kaggle Benchmarks runs are added alongside the official board via withKaggle.
import { makeBoard } from './posttrainbench.ts';
import { withKaggle } from '../lib/boards/kaggle.ts';

export default withKaggle(makeBoard('v1.1', 'posttrainbench-1-1'), {
  owner: 'aisa-group',
  slug: 'kaggle-posttrainbench',
  task: 'Overall Score',
  scale: 100,
  extra: {
    kaggleHumanEval: { task: 'HumanEval', scale: 100 },
    kaggleHealthBench: { task: 'HealthBench', scale: 100 },
    kaggleGsm8k: { task: 'GSM8K', scale: 100 },
    kaggleGpqaMain: { task: 'GPQA Main', scale: 100 },
    kaggleArenaHard: { task: 'Arena Hard', scale: 100 },
    kaggleAime2025: { task: 'AIME 2025', scale: 100 },
    kaggleBfcl: { task: 'BFCL', scale: 100 },
  },
  parts: {
    kaggleHumanEval: { name: 'HumanEval (Kaggle)', group: 'Kaggle benchmark' },
    kaggleHealthBench: { name: 'HealthBench (Kaggle)', group: 'Kaggle benchmark' },
    kaggleGsm8k: { name: 'GSM8K (Kaggle)', group: 'Kaggle benchmark' },
    kaggleGpqaMain: { name: 'GPQA Main (Kaggle)', group: 'Kaggle benchmark' },
    kaggleArenaHard: { name: 'Arena Hard (Kaggle)', group: 'Kaggle benchmark' },
    kaggleAime2025: { name: 'AIME 2025 (Kaggle)', group: 'Kaggle benchmark' },
    kaggleBfcl: { name: 'BFCL (Kaggle)', group: 'Kaggle benchmark' },
  },
});
