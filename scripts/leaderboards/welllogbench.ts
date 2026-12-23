// The card publishes three scopes under two judges. Ranking uses only current,
// full-coverage results. The paper used a different judge and older references.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const dataset = 'https://huggingface.co/datasets/EnergyAI-MBZUAI/WellLogBench';
const feed = dataset + '/raw/main/README.md';
const source = dataset + '#leaderboard';
const headings = [
  'Public split (public60, 646 questions)',
  'Private split (private40, 429 questions)',
  'Full benchmark (1,075 questions)',
];
const partial = 'Qwen3.8-27B';
type Result = { label: string; setting: string; current: number; paper: number | null };
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review WellLogBench ' + what);
}

function splitTable(body: string, heading: string) {
  const tables = markdownTables(body);
  check(tables.length === 1 && tables[0][0]?.join('|') === 'Rank|Model|Context|Qwen4 judge|GPT-5 judge (paper)', heading);
  const rows = tables[0].slice(1);
  check(rows.length >= 14, 'coverage in ' + heading);
  const entries = new Map<string, Result>();
  let previous = 100;
  for (const [i, cells] of rows.entries()) {
    const [rank, label, mode, current, paper] = cells;
    check(cells.length === 5 && rank === String(i + 1) && label && (mode === 'Full' || mode === 'DFS'), 'row in ' + heading);
    const score = (v: string) => /^\d{1,3}\.\d$/.test(v) && Number(v) <= 100;
    check(score(current) && (score(paper) || /^(?:—|–|-|N\/A)$/i.test(paper)), 'score in ' + heading);
    const key = JSON.stringify([label, mode]);
    check(!entries.has(key) && Number(current) <= previous, 'identity or rank in ' + heading);
    previous = Number(current);
    entries.set(key, { label, setting: mode === 'Full' ? 'Full context' : 'Dynamic feature selection (DFS)',
      current: Number(current), paper: score(paper) ? Number(paper) : null });
  }
  return { rows, entries };
}

export function readWellLogBench(markdown: string, retrieved: string, resolve: (label: string) => string | undefined) {
  const card = markdown.replace(/\r\n/g, '\n');
  // Two later cards omit the reference revisions. The second also removes a
  // comparison note. Both retain the same 84 results as the labeled card.
  // https://huggingface.co/datasets/EnergyAI-MBZUAI/WellLogBench/blob/a574b49ed95c8d359328b10fd540a7c7864b8db7/README.md
  const reviewed = [
    '16da0a5f98054b25fec18b4c6f2fce271a22a3dc5d3d13659ec592a28c008528',
    'dd244c4aa840c76a25dfad2bb4547f675b9b9879c01c34d966a37c4291e4f614',
  ].includes(createHash('sha256').update(card).digest('hex'));
  check(/^# WellLogBench$/m.test(card) && /^license: cc-by-4\.0$/m.test(card) &&
    (reviewed || card.includes('Version revised_5 (December 2026)')) && card.includes('Qwen4-35B-A3B') &&
    card.includes('Overall = 0.4·RA + 0.2·Trust + 0.2·Style + 0.2·RQ'), 'identity, license or scoring rule');
  const summary = card.match(/^\| Splits \|.*$/gm) ?? [];
  check(!summary.length || (summary.length === 1 &&
    summary[0] === '| Splits | **public60**: 646 questions with reference answers · **private40**: 429 questions, reference answers held out for the leaderboard |'),
    'split summary');
  const pieces = card.split(/^## Leaderboard\n/m);
  check(pieces.length === 2, 'leaderboard section');
  const section = pieces[1].split(/^## /m, 1)[0];
  check(section.includes('Overall score (0–100), ranked by the Qwen4 judge within each split.') &&
    (reviewed || section.includes('reference answers (revised_4)')) && section.includes('Qwen3.8-27B is scored on the 1,053 questions it answered.'),
    'judge, reference revision or incomplete coverage');
  // The card may add another exception without changing any numeric cell.
  const outsideTables = section.replace(/^(?:\||### ).*$/gm, '')
    .replace('Qwen3.8-27B is scored on the 1,053 questions it answered.', '');
  check(!/\b(?:questions?|unanswered|answered|coverage|incomplete|excluded|skipped|partial|subset)\b/i.test(outsideTables) &&
    section.includes('**Full** = the full structured context') && section.includes('**DFS** = Dynamic Feature Selection') &&
    section.includes('**Qwen4-35B-A3B**'), 'coverage exception or context');
  const chunks = section.split(/^### /m);
  check(chunks.length === 4 && markdownTables(section).length === 3, 'split count');
  const splits = headings.map((heading, i) => {
    const chunk = chunks[i + 1];
    check(chunk.startsWith(heading + '\n'), 'split label');
    return splitTable(chunk, heading);
  });
  // The authors retired the original judge. New entries cannot have paper
  // scores. Remove only marked gaps and restore ranks before checking the
  // original 84 cells. New Qwen4 runs must still span exactly the same splits.
  const original = splits.map(s => s.rows.filter(row => Number.isFinite(Number(row[4])))
    .map((row, i) => [String(i + 1), ...row.slice(1)]));
  check(createHash('sha256').update(JSON.stringify(original)).digest('hex') ===
    '0976c447c3d1fe5996e931cb3a8592074ff7b6200e29a423e797be9e472e87d9', 'model, context or result changes');
  const [pub, held, full] = splits.map(s => s.entries);
  check(pub.size === full.size && held.size === full.size, 'same runs in all splits');
  const rows: LeaderboardRow[] = [];
  function table(key: string, isPaper: boolean, incomplete: boolean): MeasureTable {
    const judge = isPaper ? 'GPT-5' : 'Qwen4-35B-A3B';
    const version = isPaper ? 'revised_4' : 'revised_5';
    return {
      key, source, retrieved,
      title: (incomplete ? 'Qwen3.8-27B on 1,053 answered questions' : 'Paper results on all 1,075 questions') + ' · ' + judge,
      locator: 'Leaderboard, public split, private split and full benchmark, ' + (isPaper ? 'GPT-5 judge (paper)' : 'Qwen4 judge'),
      condition: judge + ' scored answers against ' + version + ' references. The judges use different reference answers.',
      ...(incomplete ? { note: 'The model answered 1,053 of 1,075 questions. The authors do not give its answered count for each split.' } : {}),
      columns: ['Overall', 'Public split', 'Private split'].map((name, i) => ({
        name, kind: 'score', better: 'higher', unit: 'score',
        definition: judge + ' score out of 100 on ' + ['both splits', 'public60', 'private40'][i] + (incomplete ? ', answered questions only.' : '.'),
      })),
      rows: [],
    };
  }
  const paper = table('paper-gpt5', true, false);
  const answered = table('answered-qwen4', false, true);
  const answeredPaper = table('answered-gpt5', true, true);
  for (const [key, result] of full) {
    const a = pub.get(key), b = held.get(key);
    check(a && b, 'split model and context match');
    const { label, setting } = result;
    const model = resolve(label);
    const base = { label, setting, ...(model ? { model } : {}) };
    check((result.paper === null) === (a.paper === null) && (result.paper === null) === (b.paper === null), 'prior judge coverage');
    const archived = { ...base, values: [result.paper, a.paper, b.paper] };
    if (label === partial) {
      answered.rows.push({ ...base, values: [result.current, a.current, b.current] });
      answeredPaper.rows.push(archived);
    } else {
      rows.push({ model: label, setting, score: result.current, metrics: { public60: a.current, private40: b.current } });
      if (result.paper !== null) paper.rows.push(archived);
    }
  }
  check(rows.length >= 13 && paper.rows.length === 13 && answered.rows.length === 1, 'full and partial coverage');
  return { rows, tables: { welllogbench: [paper, answered, answeredPaper] } };
}

const board: Leaderboard = {
  benchmark: 'welllogbench', url: source, feed,
  terms: 'EnergyAI-MBZUAI marks the dataset CC BY 4.0. This reader uses the aggregate leaderboard only.',
  headline: 'The ranking uses Qwen4-35B-A3B’s overall score out of 100 across all 1,075 questions. The separate tables retain the paper scores and one incomplete run.',
  parts: { public60: 'Public split (646 questions)', private40: 'Private split (429 questions)' },
  async fetch() { return readWellLogBench(await fetchText(feed), '', () => undefined).rows; },
  async fetchWithTables(resolve, retrieved) { return readWellLogBench(await fetchText(feed), retrieved, resolve); },
};
export default board;
