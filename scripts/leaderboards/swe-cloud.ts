import type { Leaderboard } from './types.ts';
import { fetchText, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/awslabs/swe-cloud/HEAD/README.md';
const details = 'https://awslabs.github.io/swe-cloud/site/data/leaderboard.json';
interface Split { 'pass@1': number; 'pass@3': number; cost_usd: number }
interface Entry {
  name: string; weights: string; effort: string; harness: string; cost_usd: number;
  issue_fixing: Split; program_construction: Split & { 'almost@1': number };
}
interface Results {
  placeholder: boolean; attempts: number; tasks: { issue_fixing: number; program_construction: number };
  models: Entry[]; score: { almost_threshold: number };
}
function percent(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid SWE-Cloud rate');
  return Number((100 * value).toFixed(10));
}
const board: Leaderboard = {
  benchmark: 'swe-cloud', url: 'https://github.com/awslabs/swe-cloud#readme', feed,
  terms: 'AWS publishes the overall score in the project README and split metrics in its public data file.',
  headline: 'Published SWE-Cloud Score, pass@1 on all 100 tasks with three attempts per task.',
  reference: ['Terminus 2'],
  parts: { issue: 'Issue fixing', program: 'Program construction' },
  stats: {
    issue3: { name: 'Issue fixing pass@3', unit: '%', better: 'higher' },
    program3: { name: 'Program construction pass@3', unit: '%', better: 'higher' },
    programAlmost: { name: 'Program construction almost@1', unit: '%', better: 'higher', note: 'The threshold is 0.95.' },
    issueCost: { name: 'Issue fixing cost per attempt', unit: 'usd', better: 'lower' },
    programCost: { name: 'Program construction cost per attempt', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const info = await fetchJson<Results>(details);
    const tables = markdownTables(md).filter(t => t[0].join('|') === '#|Model|SWE-Cloud Score|IF pass@1|PC pass@1|Cost / attempt');
    if (tables.length !== 1 || info.placeholder !== false || info.attempts !== 3 ||
        info.tasks.issue_fixing !== 60 || info.tasks.program_construction !== 40 ||
        info.score.almost_threshold !== 0.95 || tables[0].length !== info.models.length + 1 ||
        !md.includes('pass@1 over all 100 tasks')) throw new Error('SWE-Cloud protocol changed');
    const rows = tables[0].slice(1).map(([, name, score, issue, program, cost]) => {
      const matches = info.models.filter(m => m.name === name);
      const m = matches[0];
      if (matches.length !== 1 || !/^\d+(?:\.\d+)?%$/.test(score) || parseFloat(score) > 100 ||
          !['closed', 'open'].includes(m.weights) || !m.effort || m.harness !== 'Terminus 2' ||
          ![m.cost_usd, m.issue_fixing.cost_usd, m.program_construction.cost_usd].every(v => Number.isFinite(v) && v >= 0))
        throw new Error('Invalid SWE-Cloud model ' + name);
      const a = m.issue_fixing, b = m.program_construction;
      if (percent(a['pass@1']) !== parseFloat(issue) || percent(b['pass@1']) !== parseFloat(program) ||
          cost !== '$' + m.cost_usd.toFixed(2)) throw new Error('SWE-Cloud sources disagree on ' + name);
      // Do not estimate the published overall from rounded split percentages.
      return { model: guardFrontierSnapshot(name), score: parseFloat(score), setting: m.effort,
        harness: m.harness, trials: info.attempts, cost: m.cost_usd, open: m.weights === 'open',
        metrics: { issue: percent(a['pass@1']), program: percent(b['pass@1']), issue3: percent(a['pass@3']),
          program3: percent(b['pass@3']), programAlmost: percent(b['almost@1']),
          issueCost: a.cost_usd, programCost: b.cost_usd } };
    });
    return checkedRows(rows, 10, 'SWE-Cloud');
  },
};
export default board;
