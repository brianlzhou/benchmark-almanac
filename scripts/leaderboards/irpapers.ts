// The project ranks retrieval by the first page returned. Its independent QA
// comparison includes oracle contexts, which never enter the model rankings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const repo = 'https://github.com/weaviate/IRPAPERS';
const feed = 'https://raw.githubusercontent.com/weaviate/IRPAPERS/main/README.md';
const retrieval = ['Rank', 'Retriever', 'Type', 'Recall@1', 'Recall@5', 'Recall@20'];
const answering = ['Rank', 'System', 'Type', 'Alignment Score', 'Avg Input Tokens', 'Avg Output Tokens'];

function check(condition: unknown, issue: string): asserts condition {
  if (!condition) throw new Error('IRPAPERS changed ' + issue);
}

function ranked(section: string, headings: string[], minimum: number) {
  const tables = markdownTables(section);
  const table = tables[0];
  check(tables.length === 1 && table.length > minimum && JSON.stringify(table[0]) === JSON.stringify(headings),
    headings[1] + ' columns or coverage');
  const seen = new Set<string>();
  return table.slice(1).map((row, i) => {
    const [rank, name, modality] = row;
    const key = JSON.stringify([name.toLowerCase(), modality]);
    check(row.length === headings.length && rank === String(i + 1) && name && !seen.has(key) &&
      (['Text', 'Image', 'Hybrid'].includes(modality) ||
        (headings === answering && name === 'No Retrieval Baseline' && modality === '—')), 'rank, identity or modality');
    seen.add(key);
    return row;
  });
}

function percent(s: string) {
  check(/^\d+(?:\.\d+)?%$/.test(s) && Number(s.slice(0, -1)) <= 100, 'recall percentage');
  return Number(s.slice(0, -1));
}

function tokens(s: string) {
  check(/^(?:[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)$/.test(s), 'average token count');
  const n = Number(s.replaceAll(',', ''));
  check(Number.isSafeInteger(n), 'token precision');
  return n;
}

export function readIRPapers(md: string, retrieved: string): { rows: LeaderboardRow[]; table: MeasureTable } {
  const sections = md.split(/^## (?:Retrieval Leaderboard|Question Answering Leaderboard|Citation)\b.*$/gm);
  check(/^# IRPAPERS\s*$/m.test(md) && sections.length === 4 && sections[3].includes('eprint={2602.17687}') &&
    /^## Retrieval Leaderboard\b/m.test(md) && /^## Question Answering Leaderboard\b/m.test(md), 'project or edition');

  let previous = 100;
  const rows = ranked(sections[1], retrieval, 18).map(([, model, setting, first, fifth, twentieth]) => {
    const [score, recall5, recall20] = [first, fifth, twentieth].map(percent);
    check(score <= previous && score <= recall5 && recall5 <= recall20, 'retrieval order or cutoff');
    previous = score;
    return { model, setting, score, preserveScorePrecision: true as const, metrics: { recall5, recall20 } };
  });
  // The dataset card predates five additions and a documented rerun.
  // Refuse a return to that snapshot even if enough other systems appear.
  for (const model of ['Cohere Embed v4.0', 'Mixedbread Toast 1', 'Query Agent Search Mode (Voyage 4 Large)'])
    check(rows.some(row => row.model === model), 'missing retriever ' + model);

  previous = 1;
  const systems = ranked(sections[2], answering, 9).map(([, label, modality, alignment, input, output]) => {
    check(/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(alignment) && Number(alignment) <= previous, 'alignment score or order');
    previous = Number(alignment);
    return { label, ...(modality === '—' ? {} : { setting: modality }), values: [previous, tokens(input), tokens(output)] };
  });
  const table: MeasureTable = {
    key: 'question-answering', title: 'Answer quality and token use',
    source: repo + '#question-answering-leaderboard-', locator: 'README, Question Answering Leaderboard', retrieved,
    condition: 'The authors compare GPT-4.1 answers with reference answers. Three judge votes decide each match. The oracle receives the source page.',
    note: 'The alignment score is the fraction of answers that match. The authors report average token counts per question.',
    columns: [
      { name: 'Alignment', definition: 'Fraction of answers that match by majority vote.', kind: 'score', unit: 'score', better: 'higher' },
      { name: 'Input tokens', definition: 'Average input tokens per question.', kind: 'stat', unit: 'tokens', better: null },
      { name: 'Output tokens', definition: 'Average output tokens per question.', kind: 'stat', unit: 'tokens', better: null },
    ],
    rows: systems,
  };
  return { rows, table };
}

const board: Leaderboard = {
  benchmark: 'irpapers', url: repo + '#retrieval-leaderboard-', feed,
  terms: 'Weaviate publishes these aggregate results in the IRPAPERS repository. The dataset card lists the MIT license for the data.',
  headline: 'Recall@1 measures how often the system ranks the source page first. Text, image and hybrid settings describe how the system searches.',
  stats: {
    recall5: { name: 'Recall@5', unit: '%', better: 'higher' },
    recall20: { name: 'Recall@20', unit: '%', better: 'higher' },
  },
  exactMetrics: ['recall5', 'recall20'],
  async fetch() { return readIRPapers(await fetchText(feed), '').rows; },
  async fetchWithTables(_resolve, retrieved) {
    const { rows, table } = readIRPapers(await fetchText(feed), retrieved);
    return { rows, tables: { irpapers: [table] } };
  },
};
export default board;
