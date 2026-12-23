import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import { tables, text } from '../lib/html.ts';
import { fetchJson, fetchText } from '../lib/util.ts';

const url = 'https://zhaoalexgoat.github.io/EMBER-Bench/leaderboard.html';
const columns = ['overall', 'p_all', 'p_l1', 'p_l2', 'p_l3', 'p_l4', 'c_all', 'c_l2', 'c_l3', 'c_l4'];
const combined = ['combined_l2', 'combined_l3', 'combined_l4'];
const scenarios = ['Task progress', 'Self-induced anomaly', 'External intervention', 'Compound long-horizon'];
const reviewed = [
  'Gemini 4 Argon', 'GPT-6 Astra (xhigh)', 'Gemini 3.8 Flash', 'Claude Opus 5.5', 'Gemini 3.1 Pro Preview',
  'Doubao-Seed-2.1-Pro', 'Qwen3.8 Max', 'GPT-6 Sol', 'Qwen3.8 Omni Flash', 'Qwen3.5 397B-A17B',
  'Qwen3.5 35B-A3B', 'Qwen3.5 122B-A10B', 'Qwen3.8 27B', 'Qwen3.8 Flash', 'MiMo V2.6 Pro',
  'Qwen3-VL 32B', 'MiMo V2.6 Flash', 'Qwen3-VL 8B', 'Qwen3-VL 235B-A22B',
];

type Entry = { name: string; category: string; source?: string } & Record<string, unknown>;
type Feed = { setting: string; metric: string; paper: string; rows: Entry[]; columns: string[] };

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Review EMBER-Bench ' + why);
}

function percent(n: unknown): n is number {
  return typeof n === 'number' && n >= 0 && n <= 100 && Number(n.toFixed(1)) === n;
}

// Table 6 measures current-frame prediction only. Keep it and the paired ablations in supplementary tables.
export function readEmberBoard(html: string, feed: Feed, retrieved: string) {
  const page = text(html);
  check(feed.setting === 'V' && feed.metric === 'Accuracy (%)' && feed.paper === 'https://arxiv.org/abs/2610.05013' &&
    JSON.stringify(feed.columns) === JSON.stringify(columns) && Array.isArray(feed.rows), 'feed schema');
  const size = feed.rows.length - 1;
  check(size === reviewed.length, 'model coverage');
  check(['Video-history setting (V) · Accuracy (%)', 'P covers 548 questions and C covers 151.',
    'Overall pools correctness across all 699 questions.', 'Unanswered items count as incorrect.',
    ...scenarios.map((name, i) => 'L' + (i + 1) + ' / ' + name.toUpperCase()),
    '205 P · 0 C', '113 P · 58 C', '128 P · 60 C', '102 P · 33 C',
    'Overall ranks cover ' + size + ' models. Ties share rank. The human reference is unranked.',
  ].every(s => page.includes(s)), 'scope');
  const grids = tables(html);
  const visible = grids[0]?.slice(2);
  check(grids.length === 1 && visible?.length === feed.rows.length, 'table coverage');
  const out: LeaderboardRow[] = [];
  const reference: MeasureTable = {
    key: 'human-reference', title: 'Human accuracy with video history',
    source: url, locator: 'Unranked human reference above the model results.', retrieved,
    condition: 'The authors report the mean accuracy of two people on the same 699 questions. The human reference has no rank.',
    displayDecimals: 1,
    columns: columns.map(key => {
      if (key === 'overall') return {
        name: 'Overall', definition: 'Accuracy across all 699 questions.', kind: 'score', unit: '%', better: 'higher',
      };
      const [task, level] = key.split('_');
      const name = task === 'p' ? 'Prediction' : 'Traceback';
      const group = level === 'all' ? (task === 'p' ? 'all 548 predictions' : 'all 151 traceback questions')
        : scenarios[Number(level.slice(1)) - 1];
      return {
        name: name + (level === 'all' ? '' : ' · ' + level.toUpperCase()),
        definition: name + ' accuracy for ' + group + '.',
        kind: 'score', unit: '%', better: 'higher',
      };
    }),
    rows: [],
  };
  const seen = new Set<string>();
  let rank = 0;
  for (const [i, row] of feed.rows.entries()) {
    const cells = visible[i];
    const name = row.name;
    const human = i === 0;
    check(typeof name === 'string' && name.trim() && !seen.has(name) && cells.length === 12 &&
      text(cells[1].html.split('<span')[0]) === name, 'model identity');
    seen.add(name);
    check(human ? name === 'Human (mean of 2)' && row.category === 'human' && cells[0].text === '—'
      : (row.category === 'open' || row.category === 'closed') && name !== 'Human (mean of 2)', 'reference');
    check((row.source === undefined || row.source === 'follow_up') &&
      (row.source === 'follow_up') === cells[1].text.includes('Follow-up'), 'source for ' + name);
    const values: Record<string, number> = {};
    // Two follow-ups publish joint level accuracies instead of the six direction-specific cells.
    const pooled = [...cells[1].html.matchAll(/<span>L([234]) · (\d+\.\d)%<\/span>/g)];
    const joint = name === 'Gemini 4 Argon' || name === 'Claude Opus 5.5';
    check((row.source === 'follow_up') === (joint || name === 'GPT-6 Astra (xhigh)'), 'publication for ' + name);
    const keys = ['name', 'category', ...columns, ...(row.source ? ['source'] : []), ...(joint ? combined : [])];
    check(Object.keys(row).length === keys.length && keys.every(k => k in row), 'row fields for ' + name);
    check(pooled.length === (joint ? 3 : 0) && cells[1].text.includes('P + C by level') === joint, 'level coverage');
    for (const [j, key] of columns.entries()) {
      const cell = cells[j + 2];
      const n = row[key];
      check(cell.attrs['data-key'] === key, 'column order');
      if (joint && /^[pc]_l[234]$/.test(key)) {
        check(n === null && cell.text === '—', 'unreported level for ' + name);
      } else {
        check(percent(n) && cell.text === n.toFixed(1), key + ' for ' + name);
        values[key] = n;
      }
    }
    for (const [j, key] of combined.entries()) {
      const n = row[key];
      if (!joint) check(n === undefined, 'unexpected pooled score');
      else {
        check(percent(n) && pooled[j][1] === String(j + 2) && pooled[j][2] === n.toFixed(1), key + ' for ' + name);
        values[key] = n;
      }
    }
    const { overall, ...metrics } = values;
    // Each side may differ by half a tenth from the underlying rate. Keep the published scores.
    function consistent(total: number, counts: number[], parts: number[]) {
      const difference = counts.reduce((sum, n, i) => sum + n * (Math.round(parts[i] * 10) - Math.round(total * 10)), 0);
      return Math.abs(difference) <= counts.reduce((a, b) => a + b, 0);
    }
    check(consistent(overall, [548, 151], [metrics.p_all, metrics.c_all]), 'overall for ' + name);
    if (joint) {
      check(consistent(overall, [205, 171, 188, 135],
        [metrics.p_l1, metrics.combined_l2, metrics.combined_l3, metrics.combined_l4]), 'joint levels for ' + name);
    } else {
      check(consistent(metrics.p_all, [205, 113, 128, 102], [metrics.p_l1, metrics.p_l2, metrics.p_l3, metrics.p_l4]) &&
        consistent(metrics.c_all, [58, 60, 33], [metrics.c_l2, metrics.c_l3, metrics.c_l4]), 'directional levels for ' + name);
    }
    if (human) {
      reference.rows.push({ label: name, values: columns.map(key => values[key]) });
      continue;
    }
    if (!out.length || overall < out.at(-1)!.score) rank = i;
    check((!out.length || overall <= out.at(-1)!.score) && cells[0].text === String(rank), 'rank');
    const variant = name === 'GPT-6 Astra (xhigh)' ? ', xhigh' : name === 'Gemini 3.1 Pro Preview' ? ', Preview' : '';
    out.push({ model: name, score: overall, setting: 'Video history (V)' + variant, metrics });
  }
  check(reviewed.every(n => seen.has(n)), 'missing reviewed model');
  return { rows: out, tables: { 'ember-bench': [reference] } };
}

async function load(retrieved: string) {
  const html = await fetchText(url);
  const link = html.match(/href="(data\/leaderboard\.json(?:\?v=[a-z0-9-]+)?)"/);
  check(link, 'source data link');
  return readEmberBoard(html, await fetchJson<Feed>(new URL(link[1], url).href), retrieved);
}

const board: Leaderboard = {
  benchmark: 'ember-bench', url,
  feed: url + ' and the linked data/leaderboard.json',
  terms: 'Public aggregate results from the EMBER-Bench authors. The site links no leaderboard terms. Robots.txt returned 404. No questions or videos are read.',
  headline: 'Accuracy over 548 next-action predictions and 151 causal traceback questions with video history. The current-frame comparison appears separately.',
  parts: {
    p_all: 'Next-action prediction', c_all: 'Causal traceback',
    ...Object.fromEntries(['p', 'c', 'combined'].flatMap(prefix =>
      scenarios.flatMap((scenario, i) =>
        i === 0 && prefix !== 'p' ? [] : [[prefix + '_l' + (i + 1), {
          name: 'L' + (i + 1) + ' · ' + scenario,
          group: prefix === 'p' ? 'Prediction' : prefix === 'c' ? 'Traceback' : 'Prediction and traceback combined',
        }]]))),
  },
  fetchWithTables: (_, retrieved) => load(retrieved),
  fetch: async () => (await load(new Date().toISOString().slice(0, 10))).rows,
};
export default board;
