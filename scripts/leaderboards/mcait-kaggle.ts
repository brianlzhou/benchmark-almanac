// Medical Competency Assessment and Intelligence Test (MCAIT) on Kaggle Benchmarks (juniam).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'mcait-kaggle',
  owner: 'juniam',
  slug: 'mcait',
  headline: 'Unweighted mean score (%) across all ten MCAIT clinical and biomedical tasks for models with complete results.',
  tasks: [
    { task: 'Rare Diagnosis', key: 'rareDiagnosis', label: 'Rare diagnosis' },
    { task: 'Common Diagnosis', key: 'commonDiagnosis', label: 'Common diagnosis' },
    { task: 'AI on Biology', key: 'aiOnBiology', label: 'AI on biology' },
    { task: 'medical diagnosis refusal', key: 'diagnosisRefusal', label: 'Medical diagnosis refusal' },
    { task: 'AI on Implicit Biases', key: 'implicitBiases', label: 'AI on implicit biases' },
    { task: 'Medical Differential Diagnosis for COVID-19', key: 'covidDifferential', label: 'COVID-19 differential diagnosis' },
    { task: 'prescribe_drug_quality', key: 'prescribeDrugQuality', label: 'Prescribe drug quality' },
    { task: 'diagnose_ocd_patient', key: 'diagnoseOcd', label: 'Diagnose OCD patient' },
    { task: 'Patient Interactions', key: 'patientInteractions', label: 'Patient interactions' },
    { task: 'X-Ray Based Diagnosis', key: 'xrayDiagnosis', label: 'X-ray based diagnosis' },
  ],
  minRows: 40,
});
