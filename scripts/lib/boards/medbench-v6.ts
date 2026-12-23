import type { BoardPart } from '../../leaderboards/types.ts';

// The three December 2026 tabs share the same release label. Only their
// period metadata is common. In particular, agents use a separate list API.
export interface MedBenchField extends BoardPart {
  source: string;
  key: string;
}

function dimension(source: string, name: string, note?: string): MedBenchField {
  return { source, key: source, name, group: 'Dimension', ...(note ? { note } : {}) };
}
function dataset(source: string, name: string, note: string): MedBenchField {
  return { source, key: source, name, note, group: 'Evaluation set' };
}

// Names and scoring methods follow the individual dimension views (6, 7, 8).
const judged = 'MedBench reports macro recall and an agent judgment.';
export const omniFields = [
  dimension('medVisualPerTxtDim', 'Medical Visual Perception and Text Extraction'),
  dimension('medCrossSemanticUnderstandDim', 'Multimodal Semantic Reasoning'),
  dimension('medClinicalSupportDim', 'Multimodal Clinical Decision Support'),
  dataset('medDetectDim', 'MedDetect', 'MedBench reports intersection over union and accuracy.'),
  dataset('medClassDim', 'MedClass', 'MedBench reports accuracy.'),
  dataset('medOcrDim', 'MedOCR', 'MedBench subtracts normalized edit distance from one.'),
  dataset('medVqaDim', 'MedVQA', judged),
  dataset('medGenDim', 'MedGen', judged),
  dataset('medQcDim', 'MedQC', 'MedBench reports micro F1.'),
  dataset('medSeqImDim', 'MedSeqIm', judged),
  dataset('med3dVqaDim', 'Med3DVQA', 'MedBench reports accuracy.'),
  dataset('medDiffDxDim', 'MedDiffDx', judged),
  dataset('medTherapyDim', 'MedTherapy', judged),
  dataset('medCourseDim', 'MedCourse', judged),
  dataset('medRealMmDim', 'MedRealMM', 'An agent judges the responses.'),
];
export const atomicFields = [
  dimension('medLhabenchDim', 'MedLHAbench', 'An agent judges long-horizon tasks.'),
  dimension('dataAgentDim', 'DataAgent', 'MedBench reports accuracy.'),
  dimension('ragAgentDim', 'RAGAgent', 'MedBench reports mean average precision and an agent judgment.'),
  dimension('deepResearchDim', 'DeepResearch', 'MedBench reports SemRec and an agent judgment.'),
  dimension('safetyAgentDim', 'SafetyAgent', 'MedBench reports the defense success rate.'),
];

// The agent board prints the scoring rule below each heading. Changing that
// rule changes the meaning of the stored result even if its name stays put.
export const atomicRules: Record<string, string> = {
  medLhabenchDim: 'Agent-as-a-Judge',
  dataAgentDim: 'Accuracy',
  ragAgentDim: 'MAP&Agent-as-a-Judge',
  deepResearchDim: 'SemRec&Agent-as-a-Judge',
  safetyAgentDim: 'Defense Success Rate',
};

// Only the seven reviewed source labels resolve. Doubao-Seed-2.1-pro-260915
// has no exact catalog match. The issuer's release dates stay in the feed.
const releases = new Map([
  ['Claude Fable 5.2', ['claude-fable-5-2', '2026-11-09']],
  ['Qwen4-Max', ['qwen4-max', '2026-11-16']],
  ['Kimi K3.1 Pro', ['kimi-k3-1-pro', '2026-10-24']],
  ['GPT-6.1 Sol', ['gpt-6-1-sol', '2026-09-29']],
  ['GLM-5.3-Flash', ['glm-5-3-flash', '2026-08-26']],
  ['DeepSeek-V4.1-Flash-1017', ['deepseek-v4-1-flash-1017', '2026-10-17']],
  ['Grok 4.7', ['grok-4-7', '2026-09-21']],
]);
export const v6Labels: Record<string, string> = Object.fromEntries([...releases].map(([name, [id]]) => [name, id]));

export function checkRelease(name: string, release: string) {
  const known = releases.get(name);
  if (known && release !== known[1]) throw new Error('MedBench model release changed for ' + name);
}

// The leaderboard displays these signed figures beside selected dataset
// scores. The publisher does not give a formula or a separate ranking.
const secondaryFields = {
  1: [
    'medHcDim', 'medMcDim', 'medSpeQaDim', 'medLitQaDim', 'medRehabDim', 'medRxPlanDim',
    'medPsychCareDim', 'medPsychQaDim', 'medRecordGenDim', 'medPopularDim', 'medSummaryDim',
    'medExplainDim', 'medTeachDim', 'cmbClinExtendedDim', 'medTreatDim', 'medOutcomeDim',
    'medAnalysisDim', 'medDiagDim', 'medDifferDim', 'medCareDim', 'medPrimaryDim', 'medPhmDim',
    'medRxCheckDim', 'medInsureCheckDim', 'medChartQcDim', 'medReportQcDim', 'medPathQcDim',
    'medTermDim', 'medSynonymDim',
  ],
  3: ['medVqaDim', 'medGenDim', 'medSeqImDim', 'medDiffDxDim', 'medTherapyDim', 'medCourseDim', 'medRealMmDim'],
  4: ['dataAgentDim', 'ragAgentDim', 'deepResearchDim', 'safetyAgentDim'],
};

export function signedValues(genre: 1 | 3 | 4, data: Record<string, unknown> | undefined) {
  const keys = secondaryFields[genre];
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length ||
      Object.keys(data).some(k => !keys.includes(k)) || (genre !== 1 && Object.keys(data).length !== keys.length))
    throw new Error('MedBench secondary fields changed');
  return keys.map(key => {
    if (!Object.hasOwn(data, key)) return null;
    const raw = data[key];
    if (typeof raw !== 'string' || !/^-?(0|[1-9]\d*)\.\d\d$/.test(raw) || !Number.isFinite(Number(raw)))
      throw new Error('Invalid MedBench secondary value');
    return Number(raw);
  });
}

export function signedColumns(genre: 1 | 3 | 4, fields: MedBenchField[]) {
  const names = new Map(fields.map(f => [f.source, f.name]));
  return secondaryFields[genre].map(key => {
    const name = names.get(key);
    if (!name) throw new Error('Unrecognized MedBench dataset ' + key);
    return { name, definition: 'Signed value beside the ' + name + ' score.', unit: 'value', kind: 'stat' as const, better: null };
  });
}
