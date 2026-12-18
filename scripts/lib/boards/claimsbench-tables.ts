import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { tables, text } from '../html.ts';

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('ClaimsBench: review ' + what);
}

const score = (name: string, definition: string, unit = '%', better: 'higher' | 'lower' = 'higher'): MeasureColumn =>
  ({ name, definition, unit, kind: 'score', better });
const stat = (name: string, definition: string, unit = '%', better: 'lower' | null = null): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better });

function percent(s: string) {
  const value = Number(s.slice(0, -1));
  check(/^\d+\.\d%$/.test(s) && value <= 100, 'accuracy or share');
  return value;
}

function cost(s: string, decimals: 2 | 3) {
  const value = Number(s.slice(1));
  check(/^\$\d+\.\d+$/.test(s) && s.split('.')[1].length === decimals && Number.isFinite(value) && value > 0, 'USD cost');
  return value;
}

export function claimsBenchTables(html: string, headline: LeaderboardRow[], source: string, retrieved: string): MeasureTable[] {
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const sections = [...page.matchAll(/<section\b[^>]*\sid="([^"]+)"[^>]*>/gi)];
  const visible = text(page);
  const models = new Map(headline.map(r => [r.model, r.metrics]));

  // The November report is fixed. Pin the normalized cells, including headers, signs and price precision.
  function read(id: string, scope: string[], digest: string) {
    const found = sections.filter(s => s[1] === id);
    check(found.length === 1, id + ' section');
    const rest = page.slice(found[0].index + found[0][0].length);
    const end = /<\/?section\b[^>]*>/i.exec(rest);
    check(end && end[0] === '</section>', id + ' boundary');
    const block = rest.slice(0, end.index);
    const grids = tables(block);
    const intro = text(block.split(/<table\b/i, 1)[0]);
    check(intro.startsWith(scope[0] + ' ') && intro.endsWith(scope[scope.length - 1]) &&
      scope.every(s => intro.includes(s)), id + ' scope');
    check(grids.length === 1 && block.match(/<\/?table\b/gi)?.length === 2 &&
      !/\b(?:rowspan|colspan)\s*=/i.test(block), id + ' structure');
    const grid = grids[0].map(row => row.map(c => c.text));
    check(createHash('sha256').update(JSON.stringify(grid)).digest('hex') === digest &&
      visible.split(grid[0].join(' ')).length === 2, id + ' table');
    return grid.slice(1);
  }

  const prompts = read('instructions', [
    '5. From a naive prompt to production instructions', 'Label and paid accuracy by level of instructions',
  ], '1151222d3ab15d3a15e7695c83240d90736b6c55531df883f4f3bc01fa1bc6f2');
  const held = read('automatic-prompt-search', [
    'Automatic prompt search', 'The search started from the expert instructions and ran on German claims',
    'We scored the result on 197 cases from four insurers the search never saw.',
    "Prompt search from the expert instructions: label and paid accuracy on held-out insurers, and the change on the search's own cases, German cases",
  ], '53c0d51993dfcccdd9e6ff0df5369f00264f87c483391df5eb2b1fb066db43e1');
  const pairs = read('which-second-model-to-use', [
    'Which second model to use', 'Both models on every claim, mean of German and US claims',
    'Two models on every claim, mean of German and US claims',
  ], 'ecf87289642310426230e1f66213a6a03cf8902c47d3c497a14fd6ee0ff0b857');
  const labelOf = (name: string) => name.replace(/ \([^()]+\)$/, '');

  return [{
    key: 'instructions-by-market', title: 'Effect of claim instructions', source,
    locator: 'Section 5, market and instructions table', retrieved,
    condition: 'These rows use the market and model combinations that Taktile selected for its prompt comparison.',
    columns: [
      score('Naive prompt', 'Accuracy with a one-line question and response format.'),
      score('Plain instructions', 'Accuracy with a short description of the task and labels.'),
      score('Expert instructions', 'Accuracy with guidance from a claims specialist.'),
    ],
    rows: prompts.map(([setting, name, ...cells]) => {
      const label = labelOf(name);
      const values = cells.map(percent);
      check(models.get(label)?.[setting.toLowerCase()] === values[2], 'expert instructions for ' + label + ' in ' + setting);
      return { label, values, setting };
    }),
  }, {
    key: 'held-out-insurers', title: 'Prompt search on German claims', source,
    locator: 'Section 5, Automatic prompt search', retrieved,
    condition: 'Taktile tested the selected prompts on 197 cases from four insurers outside the search set. The report gives changes before rounding.',
    columns: [
      score('Expert instructions', 'Accuracy before prompt search.'),
      score('After search', 'Accuracy after prompt search.'),
      score('Change', 'Published difference in accuracy.', 'percentage points'),
      stat('Lower limit', 'Lower end of the reported 95% interval for the difference.', 'percentage points'),
      stat('Upper limit', 'Upper end of the reported 95% interval for the difference.', 'percentage points'),
      stat('Search cost', 'Total cost of prompt search.', 'USD', 'lower'),
    ],
    rows: held.map(([market, name, before, after, interval, , price]) => {
      // The skipped column scores the search's own cases. The held-out change precedes rounding of both rates.
      const match = /^([+-]\d+\.\d) \(([+-]\d+\.\d) to ([+-]\d+\.\d)\)$/.exec(interval);
      check(market === 'Germany' && match, 'held-out market and change');
      const [delta, low, high] = match.slice(1).map(Number);
      const first = percent(before), last = percent(after);
      check(low <= delta && delta <= high && Math.abs(last - first - delta) <= 0.100001, 'held-out interval');
      return { label: labelOf(name), values: [first, last, delta, low, high, cost(price, 2)] };
    }),
  }, {
    key: 'model-pairs', title: 'Two models per claim', source,
    locator: 'Section 6, Which second model to use', retrieved,
    condition: 'Taktile ran both models on every claim. The figures are the reported means of the two markets.',
    columns: [
      stat('Agree', 'Share where the models agreed.'),
      score('Right when they agree', 'Accuracy among agreements.'),
      stat('Sent to a person', 'Share that went to a human reviewer.'),
      score('Wrong without review', 'Share of all claims the system decided incorrectly without review.', '%', 'lower'),
      stat('Better model alone', 'Error rate of the stronger model working alone.', '%', 'lower'),
      stat('Model cost', 'Model cost per claim.', 'USD', 'lower'),
    ],
    rows: pairs.map(([label, ...cells]) => {
      check(label.split(' + ').every(name => models.has(name)), 'pair participants');
      return { label, values: [...cells.slice(0, 5).map(percent), cost(cells[5], 3)] };
    }),
  }];
}
