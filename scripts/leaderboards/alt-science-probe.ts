// Alt-Science Probe on Kaggle Benchmarks (nikitamanaenkov).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'alt-science-probe',
  owner: 'nikitamanaenkov',
  slug: 'alt-science-probe',
  headline: 'Unweighted mean accuracy (%) across all seven counterfactual science reasoning tasks for models with complete results.',
  tasks: [
    { task: 'Max perimeter n-gon problem', key: 'maxPerimeterNgon', label: 'Max perimeter n-gon' },
    { task: 'Alien color arithmetic task', key: 'alienColorArithmetic', label: 'Alien color arithmetic' },
    { task: 'Abstract Rule Inference (Batch)', key: 'abstractRuleInference', label: 'Abstract rule inference' },
    { task: 'Alien DNA Transformation (Batch)', key: 'alienDnaTransformation', label: 'Alien DNA transformation' },
    { task: 'SMILES Halogen/Phenol Classification (Batch)', key: 'smilesClassification', label: 'SMILES halogen/phenol classification' },
    { task: 'Geospatial Field Coverage (Batch)', key: 'geospatialFieldCoverage', label: 'Geospatial field coverage' },
    { task: 'Constrained divisibility digit puzzle', key: 'constrainedDivisibility', label: 'Constrained divisibility puzzle' },
  ],
  minRows: 20,
});
