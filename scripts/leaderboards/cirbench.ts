// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by this importer.
// CIRBench tests whether LLMs analyze, repair, refactor, and transform LLVM intermediate representation.
// Table 3 reports Analysis EM (%) and F1 (%), and Table 4 reports Valid@{1,5} and Equiv@{1,5} (%) across
// Repair-Hint, Repair-Hard, Refactor-Normal, and Transform for six flagship models. The headline averages
// Analysis EM with Equiv@1 across the four generation tracks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/yang26m/yang26m.pdf';

const board: Leaderboard = {
  benchmark: 'cirbench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/yang26m.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v306/yang26m.html.',
  headline: 'The paper reports no overall score across its tracks, so this is the plain mean of Analysis EM and Equiv@1 across Repair-Hint, Repair-Hard, Refactor-Normal, and Transform.',
  parts: {
    analysisEm: { name: 'Analysis EM', group: 'Analysis', unit: '%' },
    repairHintEquiv1: { name: 'Repair-Hint Equiv@1', group: 'Repair', unit: '%' },
    repairHardEquiv1: { name: 'Repair-Hard Equiv@1', group: 'Repair', unit: '%' },
    refactorNormalEquiv1: { name: 'Refactor-Normal Equiv@1', group: 'Refactor', unit: '%' },
    transformEquiv1: { name: 'Transform Equiv@1', group: 'Transform', unit: '%' },
  },
  stats: {
    analysisF1: { name: 'Analysis F1', unit: '%', better: 'higher' },
    repairHintEquiv5: { name: 'Repair-Hint Equiv@5', unit: '%', better: 'higher' },
    repairHardEquiv5: { name: 'Repair-Hard Equiv@5', unit: '%', better: 'higher' },
    refactorNormalEquiv5: { name: 'Refactor-Normal Equiv@5', unit: '%', better: 'higher' },
    transformEquiv5: { name: 'Transform Equiv@5', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t3 = pdf.split('Table 3. EM and F1 accuracy on five IR analysis subtasks.')[1]?.split('Overall performance. Table 3')[0];
    const t4 = pdf.split('Table 4. Valid@{1,5}, Equiv@{1,5} on the Repair, Refactor, and Transform tracks.')[1]?.split('Takeaway. Refactor')[0];
    if (!t3 || !t4) throw new Error('Missing CIRBench Tables 3 or 4');

    const analysisByShort = new Map<string, { em: number; f1: number }>();
    for (const m of t3.matchAll(/\b(GPT|Claude|Gemini|Grok|Qwen|Deepseek)\s+(\d+(?:\.\d+)?)\s+(\d+\.\d+)\b/g)) {
      analysisByShort.set(m[1], { em: Number(m[2]), f1: Number(m[3]) });
    }
    if (analysisByShort.size !== 6) throw new Error(`Expected 6 Analysis rows, found ${analysisByShort.size}`);

    const shortMap: [RegExp, string][] = [
      [/^GPT-5$/, 'GPT'],
      [/^Claude Sonnet 4\.5$/, 'Claude'],
      [/^Gemini 2\.5 Flash$/, 'Gemini'],
      [/^Grok 4 Fast$/, 'Grok'],
      [/^Qwen3-Max-Preview$/, 'Qwen'],
      [/^Deepseek-V3\.2-Exp$/, 'Deepseek'],
    ];

    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/gm;
    for (const m of t4.matchAll(rowRe)) {
      const rawModel = m[1].trim();
      const shortKey = shortMap.find(([re]) => re.test(rawModel))?.[1];
      if (!shortKey) continue;
      const a = analysisByShort.get(shortKey);
      if (!a) throw new Error(`Missing Analysis row for ${rawModel}`);
      const nums = m.slice(2).map(Number);
      const repairHintEquiv1 = nums[2];
      const repairHintEquiv5 = nums[3];
      const repairHardEquiv1 = nums[6];
      const repairHardEquiv5 = nums[7];
      const refactorNormalEquiv1 = nums[10];
      const refactorNormalEquiv5 = nums[11];
      const transformEquiv1 = nums[16];
      const transformEquiv5 = nums[17];
      const score = Number(((a.em + repairHintEquiv1 + repairHardEquiv1 + refactorNormalEquiv1 + transformEquiv1) / 5).toFixed(2));
      const model = rawModel === 'Gemini 2.5 Flash' ? 'Gemini 2.5 Flash (snapshot unspecified)' : rawModel;
      rows.push({
        model,
        score,
        metrics: {
          analysisEm: a.em,
          analysisF1: a.f1,
          repairHintEquiv1,
          repairHintEquiv5,
          repairHardEquiv1,
          repairHardEquiv5,
          refactorNormalEquiv1,
          refactorNormalEquiv5,
          transformEquiv1,
          transformEquiv5,
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
