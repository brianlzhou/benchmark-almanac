// Table 3b gives the authors' overall accuracy and four slices. Each
// model uses its best table orientation in Table 3a.
// Appendix B identifies TaPaS Large, not the catalog’s base checkpoint.
// These outcomes refer to whole groups of paraphrases, not individual questions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
const feed = 'https://aclanthology.org/2022.naacl-industry.34.pdf';
export function aitRows(source: string): LeaderboardRow[] {
  const s = source.replace(/\s+/g, ' ');
  if (
    !s.includes('Version TaBERT TaPaS RCI Data subset TaBERT TaPaS RCI') ||
    !s.includes('Table 3: Accuracy of Table QA models on AIT-QA') ||
    !s.includes('Paraphrase TaBERT TaPaS RCI') ||
    !s.includes('Table 4: Percentage of paraphrased question sets')
  )
    throw Error('Unexpected AIT-QA table');
  const block = s.slice(
    s.indexOf('Version TaBERT TaPaS RCI'),
    s.indexOf('Table 4: Percentage of paraphrased question sets'),
  );
  function rates(label: string) {
    const matches = [
      ...block.matchAll(
        new RegExp('(?:^| )' + label + ' (\\d+(?:\\.\\d+)?) (\\d+(?:\\.\\d+)?) (\\d+(?:\\.\\d+)?)(?= |$)', 'g'),
      ),
    ];
    if (matches.length !== 1 || matches[0].slice(1).some((x) => Number(x) > 100))
      throw Error('Invalid AIT-QA row ' + label);
    return matches[0].slice(1).map(Number);
  }
  const overall = rates('Overall accuracy');
  const cols = {
    original: rates('Base'),
    transpose: rates('All T'),
    partial: rates('Partial T'),
    kpi: rates('KPI-driven'),
    table: rates('Table-driven'),
    hierarchy: rates('Row header hierarchy'),
    flat: rates('No row header hierarchy'),
    allCorrect: rates('All correct'),
    mixed: rates('Any correct'),
    allWrong: rates('All wrong'),
  };
  return ['TaBERT + MAPO (WikiSQL)', 'TaPaS Large (WikiSQL)', 'RCI (WikiSQL)'].map((model, i) => {
    const metrics = Object.fromEntries(Object.entries(cols).map(([k, a]) => [k, a[i]]));
    if (
      overall[i] !== Math.max(metrics.original, metrics.transpose, metrics.partial) ||
      overall[i] !== (i === 1 ? metrics.original : metrics.partial) ||
      Math.abs(metrics.allCorrect + metrics.mixed + metrics.allWrong - 100) > 0.03
    )
      throw Error('Inconsistent AIT-QA percentages');
    return { model, score: overall[i], metrics, setting: i === 1 ? 'Original tables' : 'Partial transpose' };
  });
}
const board: Leaderboard = {
  benchmark: 'ait-qa',
  url: 'https://aclanthology.org/2022.naacl-industry.34/',
  feed,
  static: 'paper',
  terms: 'Katsis et al. report these results in Tables 3 and 4 of their NAACL 2022 industry paper (CC BY 4.0).',
  headline:
    'Table 3b reports accuracy across all 515 questions. The authors select the best table orientation for each model.',
  parts: {
    kpi: 'Key performance indicators',
    table: 'Questions from tables',
    hierarchy: 'Needs row header hierarchy',
    flat: 'No row header hierarchy needed',
  },
  stats: {
    original: { name: 'Original tables', unit: '%', better: 'higher' },
    transpose: { name: 'All tables transposed', unit: '%', better: 'higher' },
    partial: {
      name: 'Some tables transposed',
      unit: '%',
      better: 'higher',
      note: 'The authors transpose a table when its row headers contain more characters than its column headers.',
    },
    allCorrect: { name: 'Paraphrase groups entirely correct', unit: '%', better: 'higher' },
    mixed: {
      name: 'Paraphrase groups partly correct',
      unit: '%',
      note: 'At least one paraphrase has a correct answer and another has an incorrect answer.',
    },
    allWrong: { name: 'Paraphrase groups entirely wrong', unit: '%', better: 'lower' },
  },
  async fetch() {
    return aitRows(await pdfText(feed));
  },
};
export default board;
