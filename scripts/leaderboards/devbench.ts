// The live README supplies the two main tables. Paper Tables 3–5 vary
// prompting on a subset. None of their values can replace the headline.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { aliases, coverage, percent, readDevBench, terms, url } from '../lib/boards/devbench.ts';

const feed = 'https://raw.githubusercontent.com/open-compass/DevEval/HEAD/README.md';
const paper = 'https://arxiv.org/html/2403.08604';
const parts = {
  setup: 'Environment Setup: Pass@ Example Usage', implementationAcceptance: 'Implementation: Pass@ Acceptance Test',
  implementationUnit: 'Implementation: Pass@ Unit Test', acceptance: 'Acceptance Testing: Oracle Test',
  unit: 'Unit Testing: Oracle Test', coverage: 'Unit Testing: Coverage', validCoverage: 'Coverage on valid repositories',
  generalTie: 'General Principles with ties', faithfulTie: 'Faithfulness with ties',
  general: 'General Principles without ties', faithful: 'Faithfulness without ties',
};
const experiments = [
  {
    id: 'S4.T3', name: 'Implementation', header: 'Pass@ Accept. Test ¶|Pass@ Unit Test ¶',
    modes: ['No-Review', 'Normal-Review', 'Execution-Feedback'],
    measures: { implementationAcceptance: 'Acceptance pass', implementationUnit: 'Unit pass' },
  },
  {
    id: 'S4.T4', name: 'Unit Testing', header: 'Oracle Test §|Coverage $',
    modes: ['No-Review w/ Src Code', 'Normal-Review w/ Src Code'],
    measures: { oracle: 'Oracle test', coverage: 'Coverage', validCoverage: 'Coverage on valid repositories' },
  },
  {
    id: 'S4.T5', name: 'Accept. Testing', header: 'Oracle Test §',
    modes: ['No-Review', 'Normal-Review', 'Normal-Review w/ Src Code'],
    measures: { acceptanceOracle: 'Oracle test' },
  },
] as const;
const stats: NonNullable<Leaderboard['stats']> = {};
for (const exp of experiments) {
  for (const [i, mode] of exp.modes.entries()) {
    for (const [k, label] of Object.entries(exp.measures)) {
      stats[k + 'Subset' + i] = { name: exp.name + ' subset, ' + mode + ', ' + label, unit: '%', better: 'higher' };
    }
  }
}

export function devBenchRows(md: string, html: string) {
  const rows = readDevBench(md);
  if (!html.includes('gpt-3.5-turbo-1106') || !html.includes('gpt-4-0125-preview')) throw new Error('DevBench model versions changed');
  for (const exp of experiments) {
    const [, section, duplicate] = html.split('id="' + exp.id + '"');
    if (!section || duplicate !== undefined) throw new Error('Missing or duplicate DevBench study');
    const [table, extra] = flatPaperTables(section.split('</figure>')[0]).map(grid);
    if (extra || table?.[0]?.[0] !== 'Task' || table[0].slice(1).some(n => n !== exp.name) ||
        table[1]?.join('|') !== 'Evaluation Metric (%)|' + exp.header ||
        table.length !== 2 + 3 * (exp.modes.length + 1)) throw new Error('DevBench study schema changed');
    let index = 2;
    for (const label of ['GPT-4-Turbo', 'CodeLlama-34B-Instruct', 'DeepSeek-Coder-33B-Instruct']) {
      const [heading, ...rest] = table[index++];
      const name = label === 'GPT-4-Turbo' ? 'GPT-4-Turbo-0125' : label;
      const row = rows.find(r => r.model === name);
      if (!row || heading !== label || rest.some(Boolean)) throw new Error('DevBench study model changed');
      for (const [i, mode] of exp.modes.entries()) {
        const [prompt, ...cells] = table[index++];
        if (prompt !== mode || cells.length !== table[1].length - 1) throw new Error('DevBench review method changed');
        const numbers = exp.id === 'S4.T4' ? [percent(cells[0]), ...coverage(cells[1])] : cells.map(percent);
        for (const [j, k] of Object.keys(exp.measures).entries()) row.metrics![k + 'Subset' + i] = numbers[j];
      }
    }
  }
  return rows;
}

export default {
  benchmark: 'devbench', url, feed, parts, stats, aliases, terms: terms + ' ' + PAPER_TERMS,
  headline: 'The authors report different measures for each task. The headline shows the environment setup pass rate.',
  async fetch() { return devBenchRows(await fetchText(feed), await paperHtml(paper)); },
} satisfies Leaderboard;
