// Seizure-Semiology-Bench evaluates multimodal LLMs on clinical seizure video analysis across seven tasks.
// Tables 1 and 2 report results for 12 MLLMs across Tasks 3 through 7 using incompatible units (F1, MAE in
// seconds, edit distance, LCS, and Report Quality Index). The headline is Task 6 Report Quality Index (RQI,
// higher is better) from Table 2, with Task 3 through Task 7 metrics kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhang26el/zhang26el.pdf';

function cleanModel(raw: string): string {
  const s = raw.trim().replace(/^InternVL3\s+5-/, 'InternVL3.5-');
  return s;
}

const board: Leaderboard = {
  benchmark: 'seizure-semiology-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/zhang26el.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v306/zhang26el.html.',
  aliases: {
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen3-Omni-30B': 'qwen3-omni-30b-a3b',
  },
  headline: 'The paper reports no overall score across its mixed-unit tasks, so this is the Task 6 Report Quality Index (RQI) from Table 2.',
  parts: {
    task3HeadF1: { name: 'Task 3 Head turning F1', group: 'Task 3', unit: 'score' },
    task3ArmF1: { name: 'Task 3 Arm movement F1', group: 'Task 3', unit: 'score' },
    task3OnsetF1: { name: 'Task 3 Onset body part F1', group: 'Task 3', unit: 'score' },
    task4StartMae: { name: 'Task 4 Start MAE (s)', group: 'Task 4', unit: 'score', better: 'lower' },
    task4EndMae: { name: 'Task 4 End MAE (s)', group: 'Task 4', unit: 'score', better: 'lower' },
    task5EditDist: { name: 'Task 5 Edit distance', group: 'Task 5', unit: 'score', better: 'lower' },
    task5TempF1: { name: 'Task 5 Temporal F1', group: 'Task 5', unit: 'score' },
    task5Lcs: { name: 'Task 5 LCS ratio', group: 'Task 5', unit: 'score' },
    task7F1NoRpt: { name: 'Task 7 Diagnosis F1 (no report)', group: 'Task 7', unit: 'score' },
    task7F1Rpt: { name: 'Task 7 Diagnosis F1 (with report)', group: 'Task 7', unit: 'score' },
    task7F1TwoStage: { name: 'Task 7 Diagnosis F1 (two-stage)', group: 'Task 7', unit: 'score' },
    task7AccTwoStage: { name: 'Task 7 Diagnosis accuracy (two-stage)', group: 'Task 7', unit: 'score' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t1 = pdf.split('Table 1. Performance of all MLLMs across Tasks 3–5.')[0]?.split('\f').at(-1);
    const t2 = pdf.split('Table 1. Performance of all MLLMs across Tasks 3–5.')[1]?.split('Table 2. Performance of all MLLMs across Tasks 6-7.')[0];
    if (!t1?.includes('Head turning') || !t2?.includes('RQI')) {
      throw new Error('Missing Seizure-Semiology-Bench Tables 1 or 2');
    }

    const t1Map = new Map<string, number[]>();
    const num17 = Array.from({ length: 17 }, () => '(\\d+\\.\\d+)').join('\\s+');
    for (const m of t1.matchAll(new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num17}\\s*$`, 'gm'))) {
      t1Map.set(cleanModel(m[1]), m.slice(2).map(Number));
    }
    const rows: LeaderboardRow[] = [];
    const num13 = Array.from({ length: 13 }, () => '(\\d+\\.\\d+)').join('\\s+');
    for (const m of t2.matchAll(new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num13}\\s*$`, 'gm'))) {
      const model = cleanModel(m[1]);
      const v1 = t1Map.get(model);
      if (!v1) throw new Error(`Missing Table 1 row for ${model}`);
      const v2 = m.slice(2).map(Number);
      rows.push({
        model,
        score: v2[0],
        metrics: {
          task3HeadF1: v1[2],
          task3ArmF1: v1[6],
          task3OnsetF1: v1[10],
          task4StartMae: v1[12],
          task4EndMae: v1[13],
          task5EditDist: v1[14],
          task5TempF1: v1[15],
          task5Lcs: v1[16],
          task7F1NoRpt: v2[7],
          task7F1Rpt: v2[8],
          task7F1TwoStage: v2[9],
          task7AccTwoStage: v2[12],
        },
      });
    }
    return checked(rows, 12);
  },
};

export default board;
