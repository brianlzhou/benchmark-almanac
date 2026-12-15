import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
import { distinct, readmeRows, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://raw.githubusercontent.com/THU-KEG/RM-Bench-Leaderboard/HEAD/README.md';
const baseline = 'https://raw.githubusercontent.com/THU-KEG/RM-Bench/HEAD/README.md';
const header = [
  'Model Name', 'Model Type', 'Chat', 'Math', 'Code', 'Safety', 'Easy', 'Normal', 'Hard',
  'Domain Avg', 'Difficulty Avg', 'Overall', 'Potentially Score Mismatch', 'License Type',
];
const fields = ['chat', 'math', 'code', 'safety', 'easy', 'normal', 'hard', 'domainAvg', 'difficultyAvg'];
const domains = ['Chat', 'Code', 'Math', 'Safety'];

// The leaderboard R1 row reverses Code and Math relative to the authors' more precise release.
// Use the complete baseline block with its own printed name and source. Never combine the two.
async function publishedBaseline(): Promise<LeaderboardRow> {
  const source = (await fetchText(baseline)).replace(/\r/g, '');
  const section = source.split('### DPSK-R1 Results\n');
  if (!source.includes('2410.16184') || section.length !== 2) throw new Error('RM-Bench baseline changed');
  const [all, hard] = ['All', 'Hard'].map(level => {
    const match = section[1].split('#### RM-Bench-' + level + '\n');
    if (match.length !== 2) throw new Error('Missing RM-Bench-' + level);
    const lines = match[1].trimStart().split('\n');
    return ['All', ...domains].map((label, i) => {
      const prefix = '- **' + label + ':** ';
      if (!lines[i]?.startsWith(prefix)) throw new Error('RM-Bench baseline fields changed');
      return value(lines[i].slice(prefix.length).trim());
    });
  });
  const metrics: Record<string, number> = { hard: hard[0] };
  domains.forEach((name, i) => {
    metrics[name.toLowerCase()] = all[i + 1];
    metrics['hard' + name] = hard[i + 1];
  });
  return { model: 'DPSK-R1', score: all[0], metrics, source: 'baseline' };
}

const board: Leaderboard = {
  benchmark: 'rm-bench-reward-models',
  url: 'https://github.com/THU-KEG/RM-Bench-Leaderboard#detailed-leaderboard',
  feed,
  terms: 'The RM-Bench authors publish the Detailed Leaderboard in their public GitHub README.',
  headline: 'Overall accuracy in percent excludes flagged discrepancies and conflicting averages. The authors report DPSK-R1 separately under RM-Bench-All.',
  sources: {
    baseline: {
      name: 'RM-Bench baseline release', url: 'https://github.com/THU-KEG/RM-Bench#dpsk-r1-results',
      feed: baseline, terms: 'The RM-Bench authors publish the DPSK-R1 results in the project README.',
    },
  },
  parts: {
    ...Object.fromEntries(domains.map(name => [name.toLowerCase(), { name, group: 'Domain' }])),
    ...Object.fromEntries(['Easy', 'Normal', 'Hard'].map(name => [name.toLowerCase(), { name, group: 'Difficulty' }])),
    ...Object.fromEntries(domains.map(name => ['hard' + name, { name, group: 'Hard by domain' }])),
  },
  stats: {
    domainAvg: { name: 'Domain Avg', unit: '%', better: 'higher' },
    difficultyAvg: { name: 'Difficulty Avg', unit: '%', better: 'higher' },
  },
  async fetch() {
    const table = await readmeRows(feed, ['2410.16184', '## Detailed Leaderboard',
      'Overall = Domain Avg = Difficulty Avg = (Chat + Code + Math + Safety) / 4'], header, 51);
    if (!table.some(r => r[0] === 'DeepSeek R1')) throw new Error('Review RM-Bench R1 baseline overlap');
    const rows: LeaderboardRow[] = [];
    for (const row of table) {
      const [name, type] = row;
      const [raw, flag, license] = row.slice(11);
      if (!['True', 'False', 'Not Available'].includes(flag)) throw new Error('RM-Bench mismatch field changed');
      if (flag === 'True' || name === 'DeepSeek R1') continue;
      const score = value(raw);
      const metrics: Record<string, number> = {};
      fields.forEach((key, i) => {
        const cell = row[2 + i];
        if (cell !== '-') metrics[key] = value(cell);
      });
      // A discrepancy larger than one displayed tenth contradicts the stated equality of the averages.
      if ([metrics.domainAvg, metrics.difficultyAvg].some(n => n !== undefined && Math.abs(n - score) > 0.100001)) continue;
      for (const split of [fields.slice(0, 4), fields.slice(4, 7)]) {
        if (split.every(key => metrics[key] !== undefined) &&
            Math.abs(split.reduce((n, key) => n + metrics[key], 0) / split.length - score) > 0.100001) {
          throw new Error('Review RM-Bench components for ' + name);
        }
      }
      const voting = name.endsWith(' + voting@32');
      const model = guardAmbiguousModel(name.replace(/ \+ voting@32$/, ''));
      const open = ['Open Weight', 'Open Source'].includes(license) ? true : license === 'Proprietary' ? false : undefined;
      rows.push({ model, score, metrics, license, open, setting: voting ? type + ', voting@32' : type });
    }
    if (rows.length < 41) throw new Error('RM-Bench lost eligible model scores');
    rows.push(await publishedBaseline());
    return distinct(rows);
  },
};
export default board;
