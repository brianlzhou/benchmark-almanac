import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2022.emnlp-main.392.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2210.17517';

const TASK_KEYS: [RegExp, string][] = [
  [/^Basic math$/i, 'basic_math'],
  [/^Muldiv$/i, 'muldiv'],
  [/^Number theory$/i, 'number_theory'],
  [/^Algebra$/i, 'algebra'],
  [/^Geometry$/i, 'geometry'],
  [/^Statistics$/i, 'statistics'],
  [/^Calculus$/i, 'calculus'],
  [/^Linear algebra$/i, 'linear_algebra'],
  [/^Advanced math$/i, 'advanced_math'],
  [/^No language$/i, 'no_language'],
  [/^Simple language$/i, 'simple_language'],
  [/^Complex language$/i, 'complex_language'],
  [/^Fill in the blank$/i, 'fill_blank'],
  [/^Generative QA$/i, 'gen_qa'],
  [/^MCQ$/i, 'mcq'],
  [/^NLI$/i, 'nli'],
  [/^RC$/i, 'reading_comp'],
  [/^No external k\.$/i, 'no_ext_knowledge'],
  [/^Commonsense$/i, 'commonsense'],
  [/^Math formulas$/i, 'math_formulas'],
  [/^Science formulas$/i, 'science_formulas'],
  [/^Computer science k\.$/i, 'cs_knowledge'],
  [/^Real-world k\.$/i, 'real_world_knowledge'],
];

export default {
  benchmark: 'lila',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LILA (EMNLP 2022, Table 3), licensed under CC BY 4.0.',
  parts: {
    ood_avg: { name: 'OOD Average', group: 'Generalization Split', unit: '%', better: 'higher' },
    basic_math: { name: 'Basic Math', group: 'Math Ability', unit: '%', better: 'higher' },
    muldiv: { name: 'Muldiv', group: 'Math Ability', unit: '%', better: 'higher' },
    number_theory: { name: 'Number Theory', group: 'Math Ability', unit: '%', better: 'higher' },
    algebra: { name: 'Algebra', group: 'Math Ability', unit: '%', better: 'higher' },
    geometry: { name: 'Geometry', group: 'Math Ability', unit: '%', better: 'higher' },
    statistics: { name: 'Statistics', group: 'Math Ability', unit: '%', better: 'higher' },
    calculus: { name: 'Calculus', group: 'Math Ability', unit: '%', better: 'higher' },
    linear_algebra: { name: 'Linear Algebra', group: 'Math Ability', unit: '%', better: 'higher' },
    advanced_math: { name: 'Advanced Math', group: 'Math Ability', unit: '%', better: 'higher' },
    no_language: { name: 'No Language', group: 'Language Complexity', unit: '%', better: 'higher' },
    simple_language: { name: 'Simple Language', group: 'Language Complexity', unit: '%', better: 'higher' },
    complex_language: { name: 'Complex Language', group: 'Language Complexity', unit: '%', better: 'higher' },
    fill_blank: { name: 'Fill in the Blank', group: 'Question Format', unit: '%', better: 'higher' },
    gen_qa: { name: 'Generative QA', group: 'Question Format', unit: '%', better: 'higher' },
    mcq: { name: 'MCQ', group: 'Question Format', unit: '%', better: 'higher' },
    nli: { name: 'NLI', group: 'Question Format', unit: '%', better: 'higher' },
    reading_comp: { name: 'Reading Comprehension', group: 'Question Format', unit: '%', better: 'higher' },
    no_ext_knowledge: { name: 'No External Knowledge', group: 'Background Knowledge', unit: '%', better: 'higher' },
    commonsense: { name: 'Commonsense', group: 'Background Knowledge', unit: '%', better: 'higher' },
    math_formulas: { name: 'Math Formulas', group: 'Background Knowledge', unit: '%', better: 'higher' },
    science_formulas: { name: 'Science Formulas', group: 'Background Knowledge', unit: '%', better: 'higher' },
    cs_knowledge: { name: 'Computer Science Knowledge', group: 'Background Knowledge', unit: '%', better: 'higher' },
    real_world_knowledge: { name: 'Real-World Knowledge', group: 'Background Knowledge', unit: '%', better: 'higher' },
  },
  headline:
    'Average IID execution F1 (%) across all 23 LILA task categories in Table 3 of the EMNLP 2022 paper (converted from 0-to-1 proportions to percentages), with OOD average and all 23 per-category IID scores in parts. Higher is better. Footnote 4 specifies GPT-3 as text-davinci-002 and Codex as code-davinci-002. Fine-tuned GPT-Neo-2.7B variants stay distinct from pretrained GPT-Neo-2.7B.',
  aliases: {
    'text-davinci-002': 'davinci-002',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /GPT-3\s+Codex\s+Neo-A\s+Neo-P\s+Neo-Multi-A\s+Neo-Multi-P/i, /Table 3:/i, 5000);
    const cleaned = sec.replace(/^\s*\d{1,2}\s+/gm, '    ');
    const parsed = parsePdfRows(cleaned, { minNums: 6, maxNums: 12 });

    const models = [
      'text-davinci-002',
      'Codex (code-davinci-002)',
      'GPT-Neo-2.7B+SFT (Answer)',
      'GPT-Neo-2.7B+SFT (Program)',
      'GPT-Neo-2.7B+MultiSFT (Answer)',
      'GPT-Neo-2.7B+MultiSFT (Program)',
    ];
    const metricsByModel: Record<string, number>[] = models.map(() => ({}));
    let avgNums: number[] | undefined;

    for (const r of parsed) {
      if (/^Average score$/i.test(r.label)) {
        avgNums = r.nums;
        continue;
      }
      const task = TASK_KEYS.find(([re]) => re.test(r.label));
      if (!task) continue;
      if (r.nums.length !== 12) throw new Error(`lila: expected 12 columns for ${r.label}, got ${r.nums.length}`);
      for (let m = 0; m < 6; m++) {
        metricsByModel[m][task[1]] = round(r.nums[m * 2] * 100, 1);
      }
    }
    if (!avgNums || avgNums.length !== 12) {
      throw new Error(`lila: Average score row missing or malformed (got ${avgNums?.length ?? 0})`);
    }

    const rows: LeaderboardRow[] = models.map((model, m) => {
      if (Object.keys(metricsByModel[m]).length !== 23) {
        throw new Error(`lila: expected 23 task categories for ${model}, got ${Object.keys(metricsByModel[m]).length}`);
      }
      return {
        model,
        score: round(avgNums![m * 2] * 100, 1),
        metrics: {
          ood_avg: round(avgNums![m * 2 + 1] * 100, 1),
          ...metricsByModel[m],
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
