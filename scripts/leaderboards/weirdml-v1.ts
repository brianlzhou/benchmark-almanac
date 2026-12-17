// V1's archive has two overlapping releases. The two incomplete runs in the
// original release have printed averages over fewer tasks. Show them separately.
import { createHash } from 'node:crypto';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';

const id = 'weirdml-v1';
const url = 'https://htihle.github.io/weirdml_v1.html';
const tasks = {
  shapes_easy: 'Shapes Easy', shapes_hard: 'Shapes Hard', shuffle_easy: 'Shuffle Easy',
  shuffle_hard: 'Shuffle Hard', digits_unsup: 'Digits Unsup', chess_winners: 'Chess Winners',
};
const headings = ['Model', ...Object.values(tasks), 'Average'];
const check = (ok: boolean) => { if (!ok) throw new Error('Review WeirdML v1 archive'); };

export function weirdV1Table(records: string[][], original: boolean) {
  const complete = new Map<string, LeaderboardRow>();
  const partial: MeasureTable['rows'] = [];
  const seen = new Set<string>();
  for (const [label, ...cells] of records) {
    check(Boolean(label) && !seen.has(label) && cells.length === 7);
    seen.add(label);
    const values = cells.map(s => {
      if (s === '-' && original) return null;
      check(/^\d{1,3}\.\d{2}%$/.test(s));
      const n = Number(s.slice(0, -1));
      check(n <= 100);
      return n;
    });
    const score = values[6];
    if (score === null) throw new Error('Missing WeirdML average');
    const parts = values.slice(0, 6).filter(v => v !== null);
    // Numbers in the archive are rounded independently to two decimal places.
    check(parts.length > 0 && Math.abs(parts.reduce((a, b) => a + b) / parts.length - score) <= 0.010001);
    if (parts.length < 6) {
      partial.push({ label, values });
      continue;
    }
    const [, model, setting] = label.match(/^(.+?)(?: \((high|thinking \d+k)\))?$/)!;
    const metrics = Object.fromEntries(Object.keys(tasks).map((key, i) => [key, parts[i]]));
    complete.set(label, { model, ...(setting ? { setting } : {}), score, metrics });
  }
  return { complete, partial };
}

export function weirdV1Results(html: string, retrieved: string) {
  check(html.includes('id="weirdml-benchmark-v1-archived"'));
  const blocks = tables(html);
  check(blocks.length === 2);
  const parse = (index: number, count: number, digest: string) => {
    const [headers, ...rows] = blocks[index].map(row => row.map(c => c.text));
    check(JSON.stringify(headers) === JSON.stringify(headings) && rows.length === count);
    // Pin the cells of each archived table, so a changed score or missing
    // task triggers review without making the site template part of the data.
    check(createHash('sha256').update(JSON.stringify(rows)).digest('hex') === digest);
    return weirdV1Table(rows, index === 1);
  };
  const updated = parse(0, 44, '562e5bbcf736d623745dd11e3316785be42bd92aceab85dfc6f9960301d92120');
  const original = parse(1, 20, 'e591993c477e0359de7e87fd8e2bec6e51f895de8464a2d2b4ffa7357c4ffbfe');
  const rows = [...updated.complete.values()];
  for (const [label, entry] of original.complete) {
    const later = updated.complete.get(label);
    if (later) check(JSON.stringify(later) === JSON.stringify(entry));
    else {
      // The December experiment predates the first cataloged Thinking
      // checkpoint. Keep its exact label visible and avoid a January match.
      const model = label === 'gemini-2.0-flash-thinking-exp-1219' ? label + ' (December 2024)' : label;
      rows.push({ ...entry, model, setting: 'Original release' });
    }
  }
  check(rows.length === 46 && original.partial.length === 2);
  const partial: MeasureTable = {
    key: 'original-incomplete', title: 'Original release · Incomplete runs',
    source: url + '#results', locator: 'Results, the two rows with missing tasks.', retrieved,
    condition: 'Gemini 1.5 Flash has results for four tasks and Llama 3.1 70B for three. The full benchmark requires six.',
    note: 'The author reports the last column over the available tasks. These averages do not enter the ranking.',
    columns: [...Object.values(tasks), 'Reported average'].map((name, i) => ({
      name, kind: 'score', unit: '%', better: 'higher',
      definition: i === 6 ? 'Average over the tasks with a published result.' : 'Mean best accuracy in five submissions per run.',
    })), rows: original.partial,
  };
  return { rows, tables: { [id]: [partial] } };
}

export default {
  benchmark: id, url, feed: url, static: 'paper',
  // Short names in the 2024 release must not resolve to later snapshots.
  // The May 2 archive includes Flash Preview before the May 20 update.
  aliases: {
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview': 'gemini-2-5-flash-apr-2025',
    'gemini-2.0-flash-exp': 'gemini-2-0-flash-dec-2024',
    'deepseek-R1': 'deepseek-r1',
    'deepseek-r1-0528': 'deepseek-r1-may-2025',
    'deepseek-v3': 'deepseek-v3',
    'deepseek-chat-v3-0324': 'deepseek-v3-mar-2025',
  },
  terms: 'Håvard Tveit Ihle publishes both result tables in the public WeirdML v1 archive.',
  headline: 'The author reports average accuracy across all six tasks. The updated table has 44 entries. Two more complete entries appear only in the original release.',
  parts: Object.fromEntries(Object.entries(tasks).map(([key, name]) => [key, { name, unit: '%', better: 'higher' as const, group: 'Task' }])),
  async fetch() { return weirdV1Results(await fetchText(url), '').rows; },
  async fetchWithTables(_resolve, retrieved) { return weirdV1Results(await fetchText(url), retrieved); },
} satisfies Leaderboard;
