// One README has an omitted </tr> between two DeepSeek results. Parse a
// single grid for the umbrella and all four executable DevBench tracks.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { tables } from '../html.ts';
import { grid, checked } from './arxiv-span-tables.ts';

export const url = 'https://github.com/open-compass/DevEval';
export const feed = 'https://raw.githubusercontent.com/open-compass/DevEval/main/README.md';
export const terms = 'The authors license the data under CC BY 4.0. https://github.com/open-compass/DevEval#-license';
export const aliases = {
  'GPT-3.5-Turbo-1106': 'gpt-3-5-turbo-nov-2023',
  'GPT-4-Turbo-1106': 'gpt-4-turbo-nov-2023',
  'GPT-4-Turbo-0125': 'gpt-4-turbo-jan-2024',
};
export const measures = ['setup', 'implementationAcceptance', 'implementationUnit', 'acceptance', 'unit', 'coverage', 'validCoverage',
  'generalTie', 'faithfulTie', 'general', 'faithful'];
const studyModels = new Set(['GPT-3.5-Turbo', 'GPT-4-Turbo-0125', 'CodeLlama-7B-Instruct', 'CodeLlama-13B-Instruct',
  'CodeLlama-34B-Instruct', 'DeepSeek-Coder-1.3B-Instruct', 'DeepSeek-Coder-6.7B-Instruct', 'DeepSeek-Coder-33B-Instruct']);

export function percent(cell: string) {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Malformed DevBench percentage');
  return Number(cell);
}
export function coverage(s: string) {
  const pair = s.match(/^(\d+(?:\.\d+)?)\s*\((\d+(?:\.\d+)?)\)$/);
  if (!pair) throw new Error('Malformed DevBench coverage');
  return [percent(pair[1]), percent(pair[2])];
}

export function readDevBench(markdown: string): LeaderboardRow[] {
  const repaired = markdown.replace(/(<\/td>)\s*(<tr>)/gi, '$1</tr>$2');
  const [coding, design, extra] = tables(repaired).map(grid);
  if (extra || coding?.[0]?.join('|') !== 'Model|Environment Setup|Implementation|Implementation|Acceptance Testing|Unit Testing|Unit Testing' ||
      coding?.[1]?.join('|') !== 'Model|Pass@ Example Usage§|Pass@ Accept. Test¶|Pass@ Unit Test¶|Oracle Test§|Oracle Test§|Coverage$' ||
      design?.[0]?.join('|') !== 'Model|w/ Tie|w/ Tie|w/o Tie|w/o Tie' ||
      design?.[1]?.join('|') !== 'Model|General Principles†|Faithfulness‡|General Principles|Faithfulness') {
    throw new Error('DevBench schema changed');
  }
  // Footnotes 4 and 5 of arXiv 2403.08604 specify model versions and
  // review methods. Bind these only to exact matches to Table 6. The
  // additional GPT-4-Turbo-1106 row has no published prompt condition.
  const matched = coding.slice(2).filter(r => studyModels.has(r[0])).map(r => r.join('|')).sort();
  if (createHash('sha256').update(matched.join('\n')).digest('hex') !==
      '84210d77622fb625c9b787ce7cbbc1cf3e4231eaf1eb9960817d02a2962bffa3') {
    throw new Error('DevBench paper attribution needs review');
  }
  const designRows = new Map<string, number[]>();
  for (const [name, ...cells] of design.slice(2)) {
    if (!name || designRows.has(name) || cells.length !== 4) throw new Error('Invalid DevBench design row');
    if (name !== 'Agree w/ Human Majority') designRows.set(name, cells.map(percent));
  }
  const rows = coding.slice(2).map(([model, ...cells]): LeaderboardRow => {
    if (cells.length !== 6 || !model) throw new Error('Invalid DevBench coding row');
    const numbers = [...cells.slice(0, 5).map((c, i) => percent(i === 3 ? c.replace(/♡$/, '') : c)),
      ...coverage(cells[5]), ...(designRows.get(model) ?? [])];
    const metrics = Object.fromEntries(numbers.map((n, i) => [measures[i], n]));
    designRows.delete(model);
    return { model: model === 'GPT-3.5-Turbo' ? 'GPT-3.5-Turbo-1106' : model, score: metrics.setup, metrics };
  });
  if (designRows.size) throw new Error('Orphan DevBench design row');
  return checked(rows, 9);
}

const settings = {
  setup: 'Execution-Feedback',
  implementationAcceptance: 'Execution-Feedback',
  acceptance: 'Normal-Review with source code',
  unit: 'No-Review with source code',
};
type Track = keyof typeof settings;
export function devTrack(benchmark: string, track: Track): Leaderboard {
  const stats: NonNullable<Leaderboard['stats']> = {};
  if (track === 'implementationAcceptance') stats.unitPass = { name: 'Unit-test pass rate', unit: '%', better: 'higher' };
  if (track === 'unit') {
    stats.coverageAll = { name: 'Test coverage (all repositories)', unit: '%', better: 'higher' };
    stats.coverageValid = { name: 'Test coverage (valid repositories)', unit: '%', better: 'higher', note: 'Repositories with executable generated tests.' };
  }
  return {
    benchmark, url, feed, terms, aliases, stats,
    async fetch() {
      return readDevBench(await fetchText(feed)).map(({ model, metrics: m }): LeaderboardRow => ({
        model, score: m![track], setting: (model === 'GPT-3.5-Turbo-1106' || studyModels.has(model)) ? settings[track] : undefined,
        ...(track === 'implementationAcceptance' ? { metrics: { unitPass: m!.implementationUnit } } : {}),
        ...(track === 'unit' ? { metrics: { coverageAll: m!.coverage, coverageValid: m!.validCoverage } } : {}),
      }));
    },
  };
}
