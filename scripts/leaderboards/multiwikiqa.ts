// MultiWikiQA, LREC 2026, Table 1 and Tables 4–7. The appendix prints
// 260 rows. The official EuroEval log includes the missing Abkhaz row
// and reproduces the six published means and standard errors.
// The common Llama 3.1 8B catalog ID refers to the instruction-tuned release.
// The raw *_se fields are 1.96 times the standard error across ten runs.
// The appendix notebook scales the raw F1 margins by 1.96 again.
// The paper's ± values in Table 1 are one standard error across languages.
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
const feed =
  'https://raw.githubusercontent.com/alexandrainst/multi_wiki_qa/main/data/raw/euroeval_benchmark_results.jsonl';
const spec: Record<string, [string, number, number]> = {
  'mistralai/Mistral-Small-3.1-24B-Instruct-2503': ['Mistral-Small-3.1-24B-Instruct-2503', 55.83, 1.09],
  'mistralai/Mistral-Small-3.1-24B-Base-2503': ['Mistral-Small-3.1-24B-Base-2503', 54.71, 1.2],
  'meta-llama/Llama-3.1-8B-Instruct': ['Llama-3.1-8B-Instruct', 52.38, 0.91],
  'meta-llama/Llama-3.1-8B': ['Llama-3.1-8B (base model)', 47.26, 1.22],
  'intfloat/multilingual-e5-large': ['Multilingual-E5-large (fine-tuned for MultiWikiQA)', 23.82, 0.65],
  'FacebookAI/xlm-roberta-large': ['XLM-RoBERTa-large (fine-tuned for MultiWikiQA)', 20.23, 0.69],
};
type Counts = { mean: number; se: number };
export function summarizeWiki(a: number[]): Counts {
  if (a.length < 2 || a.some((v) => !Number.isFinite(v) || v < 0 || v > 100))
    throw Error('Invalid MultiWikiQA test scores');
  const mean = a.reduce((sum, n) => sum + n, 0) / a.length;
  const se = Math.sqrt(a.reduce((sum, n) => sum + (n - mean) ** 2, 0) / ((a.length - 1) * a.length));
  return { mean, se };
}
type RecordOfRuns = {
  dataset: string;
  task: string;
  dataset_languages: string[];
  model: string;
  results: { raw: Record<string, number>[]; total: Record<string, number> };
  num_model_parameters: number;
  validation_split: boolean;
};
const rounded = (n: number) => Number(n.toFixed(2));
const near = (a: number, b: number) => Number.isFinite(a) && Math.abs(a - b) < 1e-7;
function verify(data: RecordOfRuns, key: string) {
  const col = 'test_' + key;
  const { mean, se } = summarizeWiki(data.results.raw.map((v) => v[key] ?? v[col]));
  const m = data.results.total[col],
    w = data.results.total[col + '_se'];
  if (!near(m, mean) || !near(w, 1.96 * se)) throw Error('Inconsistent MultiWikiQA run summary');
  return [m, w];
}
export function multiWikiRows(body: string) {
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = { stderr: { name: 'Standard error across languages', unit: '%' } };
  const byModel = new Map<string, Map<string, RecordOfRuns>>();
  const languages = new Set<string>();
  for (const line of body.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const x: RecordOfRuns = JSON.parse(line);
    const code = x.dataset_languages?.[0];
    if (
      !Object.hasOwn(spec, x.model) ||
      x.task !== 'reading-comprehension' ||
      x.validation_split !== false ||
      x.dataset_languages?.length !== 1 ||
      !/^([a-z]{2,3})(-[a-z]{2})?$/.test(code) ||
      x.dataset !== 'multi-wiki-qa-' + code ||
      !Number.isInteger(x.num_model_parameters) ||
      x.num_model_parameters <= 0 ||
      x.results?.raw?.length !== 10
    )
      throw Error('Unexpected MultiWikiQA record');
    const table = byModel.get(x.model) ?? new Map<string, RecordOfRuns>();
    if (table.has(code)) throw Error('Duplicate MultiWikiQA language');
    table.set(code, x);
    byModel.set(x.model, table);
    languages.add(code);
  }
  if (languages.size !== 261 || !languages.has('ab') || byModel.size !== 6)
    throw Error('Incomplete MultiWikiQA model or language set');
  const codes = Array.from(languages).sort();
  const names = new Intl.DisplayNames('en', { type: 'language', fallback: 'none' });
  for (const code of codes) {
    const name = names.of(code);
    const label = name ? name + ' (' + code + ')' : code;
    const suffix = code.replace('-', '_');
    parts['f1_' + suffix] = { name: label, group: 'Language' };
    stats['em_' + suffix] = { name: 'Exact match · ' + label, unit: '%', better: 'higher' };
    stats['f1Margin_' + suffix] = {
      name: 'F1 margin · ' + label,
      unit: '%',
      note: 'The log reports 1.96 times the standard error, and the appendix multiplies this margin by 1.96 again.',
    };
    stats['emMargin_' + suffix] = {
      name: 'Exact match margin · ' + label,
      unit: '%',
      note: 'The log reports 1.96 times the standard error across ten runs.',
    };
  }
  const rows: LeaderboardRow[] = [];
  for (const [id, [model, score, error]] of Object.entries(spec)) {
    const table = byModel.get(id)!;
    const size = table.get('ab')?.num_model_parameters;
    const metrics: Record<string, number> = { stderr: error };
    const scores: number[] = [];
    for (const code of codes) {
      const x = table.get(code);
      if (!size || !x || size !== x.num_model_parameters)
        throw Error('Inconsistent MultiWikiQA model size or language set');
      const [f1, fw] = verify(x, 'f1'),
        [em, ew] = verify(x, 'em');
      scores.push(f1);
      const k = code.replace('-', '_');
      metrics['f1_' + k] = f1;
      metrics['em_' + k] = em;
      metrics['f1Margin_' + k] = fw;
      metrics['emMargin_' + k] = ew;
    }
    const { mean, se } = summarizeWiki(scores);
    if (rounded(mean) !== score || rounded(se) !== error) throw Error('MultiWikiQA does not reproduce Table 1');
    rows.push({ model, score, params: size! / 1e9, metrics });
  }
  return { rows, parts, stats };
}
const board: Leaderboard = {
  benchmark: 'multiwikiqa',
  url: 'https://aclanthology.org/2026.lrec-1.499/',
  feed,
  static: 'paper',
  terms:
    'The Alexandra Institute publishes all six models’ test runs and its analysis notebook with the LREC 2026 paper.',
  headline:
    'Table 1 averages F1 across 261 languages. Each language margin equals 1.96 times the standard error across ten runs.',
  async fetch() {
    const { rows, parts, stats } = multiWikiRows(await fetchText(feed));
    board.parts = parts;
    board.stats = stats;
    return rows;
  },
};
export default board;
