import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

// DUE publishes the full DeepForm test-set F1 separately from its KIE average.
// The three submission files for each T5 variant identify the actual seeds.
const site = 'https://duebenchmark.com';
const feed = 'https://www.duebenchmark.com/api/submission/';
const variants = new Map([
  ['T5 Baseline', 'nopre_1d'],
  ['T5 + Self-Supervised', 'pre_1d'],
  ['T5 + 2D', 'nopre_2d'],
  ['T5 + 2D + Self-supervised', 'pre_2d'],
]);
type Submission = {
  id: number; name: string; public: boolean; checked: boolean;
  deepform: string | null; deepform_std: string | null; kie: string | null;
  files: {submission_file: string}[];
};
function pct(v: string | null) {
  if (typeof v !== 'string' || !/^\d{1,3}\.\d\d$/.test(v) || +v > 100) throw new Error('Invalid DeepForm result');
  return +v;
}
const board: Leaderboard = {
  benchmark: 'deepform',
  url: site + '/leaderboard/key-information-extraction',
  feed,
  host: 'Document Understanding Evaluation',
  terms: 'DUE publishes checked submissions and per-dataset results through its public leaderboard API.',
  headline: 'Case-insensitive set F1 on the DUE test set for all five DeepForm fields. Each T5 variant uses three random seeds.',
  stats: {
    std: { name: 'F1 standard deviation', unit: '%', better: 'lower',
      note: 'The DeepForm column reports the standard deviation across seeds in percentage points.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const results = await fetchJson<Submission[]>(feed);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    const ids = new Set<number>();
    for (const result of results) {
      if (result.public !== true || result.checked !== true || result.kie === null || pct(result.kie) === 0) continue;
      const model = result.name;
      const variant = variants.get(model);
      if (!variant || seen.has(model) || !Number.isSafeInteger(result.id) || result.id < 1 || ids.has(result.id)) {
        throw new Error('Check the DUE DeepForm submission roster');
      }
      const files = result.files.map(f => f.submission_file.split('/').at(-1)!)
        .filter(f => f.startsWith('deepform_')).sort();
      const expected = [3, 4, 42].map(n => 'deepform_' + variant + '_' + n + '.jsonl').sort();
      if (files.join('|') !== expected.join('|')) throw new Error('Changed DeepForm seed files');
      seen.add(model);
      ids.add(result.id);
      rows.push({
        model, score: pct(result.deepform), metrics: { std: pct(result.deepform_std) }, trials: files.length,
        setting: 'DUE DeepForm test, ' + (variant.endsWith('2d') ? '2D' : '1D') + ', seeds 3, 4 and 42',
        link: site + '/details/' + result.id,
      });
    }
    if (seen.size !== variants.size) throw new Error('Incomplete DeepForm results');
    return rows;
  },
};
export default board;
