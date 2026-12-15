// Comprehensive Biological Benchmark on Kaggle Benchmarks (nikitamanaenkov).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'comprehensive-biological-benchmark-kaggle',
  owner: 'nikitamanaenkov',
  slug: 'comprehensive-biological-benchmark',
  headline: 'Unweighted mean score (%) across all eight biological reasoning tasks for models with complete results.',
  tasks: [
    { task: 'Protein Properties Calculation', key: 'proteinProperties', label: 'Protein properties calculation' },
    { task: 'Protein Translation Score', key: 'proteinTranslation', label: 'Protein translation' },
    { task: 'Hardy–Weinberg Equilibrium Reasoning', key: 'hardyWeinberg', label: 'Hardy-Weinberg equilibrium' },
    { task: 'Allele Frequency Dynamics', key: 'alleleFrequency', label: 'Allele frequency dynamics' },
    { task: 'Toxicity Threshold Prediction (SMILES only)', key: 'toxicityThreshold', label: 'Toxicity threshold prediction' },
    { task: 'K-mer Reconstruction (k=6, overlap=2)', key: 'kmerReconstruction', label: 'K-mer reconstruction' },
    { task: 'Taxonomic Rank Identification', key: 'taxonomicRank', label: 'Taxonomic rank identification' },
    { task: 'Kingdom Classification Summary', key: 'kingdomClassification', label: 'Kingdom classification summary' },
  ],
  minRows: 18,
});
