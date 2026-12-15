// Shadow publishes two different benchmarks on this page. Only read the four
// named Gretel sections. The language labels are those printed by the source.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const url = 'https://getshadow.dev/benchmarks/';
const labels = ['address', 'credit card', 'date of birth', 'email', 'iban', 'ip', 'national id', 'org', 'person', 'phone', 'secret', 'username'];
const languages = ['dutch', 'english', 'france', 'german', 'italian', 'spanish', 'swedish'];
const labelsById: Record<string, string> = { iban: 'IBAN', ip: 'IP', 'national id': 'National ID', org: 'Organization' };
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const key = (prefix: string, name: string) => prefix + name.split(' ').map(title).join('');
const parts: Record<string, BoardPart> = {};
const groups: [string, string, string, string[], string, 'higher' | 'lower'][] = [
  ['leak-rate-by-type-of-value-gretel', 'Label', 'leak', labels, 'Leak rate by value type', 'lower'],
  ['detection-recall-by-type-of-value-gretel', 'Label', 'recall', labels, 'Recall by value type', 'higher'],
  ['leak-rate-by-language-gretel', 'Scenario', 'language', languages, 'Leak rate by language', 'lower'],
];
for (const [, , prefix, names, group, better] of groups) {
  for (const name of names) parts[key(prefix, name)] = { name: labelsById[name] ?? title(name), group, unit: '%', better };
}

function percent(s: string, suffix = '%') {
  if (!s.endsWith(suffix)) throw new Error('Gretel: invalid unit ' + s);
  const n = s.slice(0, s.length - suffix.length);
  if (!/^\d+(?:\.\d+)?$/.test(n) || Number(n) > 100) throw new Error('Gretel: invalid percentage ' + s);
  return Number(n);
}

const board: Leaderboard = {
  benchmark: 'gretel-synthetic-pii-finance', host: 'Shadow', static: 'paper',
  url, feed: url,
  headline: 'Span F1 on 1,000 multilingual financial documents. Shadow gives F1 on a 0 to 100 scale, shown here on a 0 to 1 scale.',
  terms: 'Shadow publishes the aggregate tool comparisons for gretel-finance-1000 on its public benchmarks page.',
  parts,
  stats: {
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    leakRate: { name: 'Leak rate', unit: '%', better: 'lower' },
    textKept: { name: 'Text kept', unit: '%', better: 'higher' },
    p50Latency: { name: 'p50 latency', unit: 'ms', better: 'lower' },
    partialName: { name: 'Partial name leak', unit: '%', better: 'lower' },
    roundTrip: { name: 'Round trip', unit: '%', better: 'higher', note: 'Share of documents restored exactly by reversible masking.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(url);
    if (!html.includes('1 November 2026')) throw new Error('Gretel: check the new run date');
    function section(id: string) {
      const split = html.split('id="' + id + '"');
      if (split.length !== 2) throw new Error('Gretel: missing or repeated section ' + id);
      const tables = parseHtmlTables(split[1].split(/<h[23]\b/i)[0]);
      if (tables.length !== 1) throw new Error('Gretel: unexpected tables in ' + id);
      return tables[0];
    }
    const table = section('third-party-test-set-gretel-synthetic-pii-finance');
    if (table[0].join('|') !== 'Tool|Leak rate ↓|Partial name leak ↓|Public names changed ↓|Text kept ↑|Precision|Recall|F1|Round trip|p50 latency') {
      throw new Error('Gretel: summary columns changed');
    }
    const rows = new Map<string, LeaderboardRow>();
    for (const row of table.slice(1)) {
      const [model, leak, partial, publicNames, kept, precision, recall, f1, reversible, ms] = row;
      if (row.length !== 10 || !model || rows.has(model) || publicNames !== 'n/a') throw new Error('Gretel: unexpected summary row');
      if (model === 'LLM Guard (Anonymize)' && f1 === 'n/a') continue;
      if (!/^\d+(?:\.\d+)? ms$/.test(ms)) throw new Error('Gretel: latency unit changed');
      const metrics: Record<string, number> = {
        precision: +(percent(precision) / 100).toFixed(4), recall: +(percent(recall) / 100).toFixed(4),
        leakRate: percent(leak), partialName: percent(partial), textKept: percent(kept), p50Latency: Number(ms.slice(0, -3)),
      };
      if (reversible !== 'not reversible') metrics.roundTrip = percent(reversible);
      rows.set(model, { model, score: +(percent(f1, '') / 100).toFixed(4), date: '2026-11-01', metrics });
    }
    if (rows.size < 7) throw new Error('Gretel: missing aggregate results');
    for (const [id, first, prefix, names] of groups) {
      const [head, ...body] = section(id);
      if (head[0] !== first || body.length !== names.length || body.some(r => r.length !== head.length) ||
          new Set(head).size !== head.length) throw new Error('Gretel: invalid breakdown');
      for (const row of rows.values()) {
        const label = row.model === 'Shadow (built-in rules)' ? 'Shadow' : row.model;
        const col = head.indexOf(label);
        if (col < 1) throw new Error('Gretel: missing tool ' + label);
        for (const name of names) {
          const cells = body.find(r => r[0] === name);
          if (!cells) throw new Error('Gretel: missing category ' + name);
          row.metrics![key(prefix, name)] = percent(cells[col]);
        }
      }
    }
    return [...rows.values()];
  },
};
export default board;
