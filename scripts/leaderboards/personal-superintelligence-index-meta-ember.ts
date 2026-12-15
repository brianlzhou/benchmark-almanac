// The November comparison changes both the set of tasks and the participants.
// Validate the model labels and percentages in the accessible chart separately.
import type { Leaderboard } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://research.meta.ai/blog/muse-ember';
const title = 'Personal Superintelligence Index';
const names = ['Muse Ember', 'Claude Haiku 5.5', 'GPT-6 Luna'];
const labels = names.map((model) => model + ' (max)');
const composition =
  "Agents' Last Exam, AutomationBench, FocusBench, JobBench, OfficeQA Pro, GDP.pdf, GDP.xlsx and VBT.";
function one<T>(matches: T[], what: string): T {
  if (matches.length !== 1) throw new Error('Muse Ember: missing or ambiguous ' + what);
  return matches[0];
}
function rate(cell: string, suffix: string): number {
  const value = cell.replace(/^Best result\. /, '');
  const match = /^(\d{1,3}(?:\.\d+)?)(%?)$/.exec(value);
  if (!match || match[2] !== suffix || Number(match[1]) > 100) throw new Error('Muse Ember: invalid score');
  return Number(match[1]);
}
const board: Leaderboard = {
  benchmark: 'personal-superintelligence-index-meta-ember',
  host: 'Meta',
  static: 'paper',
  url: feed,
  feed,
  terms: 'Meta publishes the comparison and the corresponding chart in its November 2026 Muse Ember announcement.',
  headline:
    'Meta reports percentages for eight evaluations at maximum reasoning effort. The earlier Muse Wonder comparison uses seven evaluations. Meta does not publish the weights.',
  async fetch() {
    const html = await fetchText(feed);
    if (!text(html).includes(title + ' (PSI) is an internal composite of eight evaluations: ' + composition)) {
      throw new Error('Muse Ember: index composition changed');
    }
    const blocks = html.match(/<table\b[\s\S]*?<\/table>/gi) ?? [];
    const grid = blocks.flatMap((t) => tables(t)).map((t) => t.map((row) => row.map((cell) => cell.text)));
    const table = one(
      grid.filter((t) => t[0]?.[0] === 'Evaluation results'),
      'comparison',
    );
    const headers = table[0].slice(1).map((s) => s.replace(/^Featured model\. /, ''));
    if (headers.length !== labels.length || !labels.every((s) => headers.includes(s)))
      throw new Error('Muse Ember: model set changed');
    const row = one(
      table.filter((r) => r[0]?.startsWith(title)),
      'index row',
    );
    if (row.length !== 4 || row[0] !== title + ' Internal composite index of personal and knowledge work')
      throw new Error('Muse Ember: index row changed');
    const chart = one(
      blocks.filter(
        (t) => text(t.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? '') === title + ': ' + title,
      ),
      'index chart',
    );
    const [columns, ...entries] = one(tables(chart), 'chart table').map((r) => r.map((c) => c.text));
    if (
      columns.join('|') !== 'Series|Measurement|Value' ||
      entries.length !== labels.length * 2 ||
      entries.some((e) => e.length !== 3)
    )
      throw new Error('Muse Ember: chart columns changed');
    return names.map((model, i) => {
      const label = labels[i];
      const score = rate(row[headers.indexOf(label) + 1], '');
      const item = (kind: string) =>
        one(
          entries.filter((r) => r[0] === label && r[1] === kind),
          label + ' ' + kind,
        )[2];
      if (item('Model') !== label || rate(item('Score'), '%') !== score)
        throw new Error('Muse Ember: chart disagrees with comparison');
      return { model, setting: 'max', score };
    });
  },
};
export default board;
