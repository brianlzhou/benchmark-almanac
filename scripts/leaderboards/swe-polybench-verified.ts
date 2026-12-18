import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const feed = 'https://amazon-science.github.io/SWE-PolyBench/';
const languages = { java: 'Java', py: 'Python', js: 'JavaScript', ts: 'TypeScript' };
const complexity = {
  single_func: 'Single function', func_only: 'Functions only', single_class: 'Single class',
  class_only: 'Classes only', none: 'No class or function', mixed: 'Classes and functions',
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
for (const [key, name] of Object.entries(languages)) parts['resolved_' + key] = { name, group: 'Language' };
for (const [key, name] of Object.entries(complexity)) parts['resolved_' + key] = { name, group: 'Patch complexity' };
for (const scope of ['file','node']) {
  for (const [suffix, label] of Object.entries({ all: 'overall', py: 'Python', java: 'Java', js: 'JavaScript', ts: 'TypeScript' })) {
    for (const measure of ['recall', 'precision']) {
      stats[[scope, measure, suffix].join('_')] = {
        name: (scope === 'file' ? 'File' : 'Node') + ' ' + measure + ' · ' + label, unit: '%', better: 'higher',
      };
    }
  }
}
const columns = [
  'name', 'resolved', ...Object.keys(languages).map(k => 'resolved_' + k), 'resolved',
  ...Object.keys(complexity).map(k => 'resolved_' + k), ...Object.keys(stats), '', 'date', '', '', '',
];

export function polyVerifiedRows(html: string): LeaderboardRow[] {
  const blocks = [...html.matchAll(/<div\b[^>]*\bid="leaderboard-Verified"[^>]*>\s*(<table\b[\s\S]*?<\/table>)/gi)];
  requireBoard(blocks.length === 1, 'Verified tab');
  const [t] = tables(blocks[0][1]);
  requireBoard(t?.length >= 19 && t[3].map(c => c.attrs['data-sort'] ?? '').join('|') === columns.join('|') &&
    t[3].slice(0, 6).map(c => c.text).join('|') === 'Model|Overall|Java|Python|JavaScript|TypeScript', 'Verified metric layout');
  const out: LeaderboardRow[] = [];
  const names = new Set<string>();
  const rowTags = [...blocks[0][1].matchAll(/<tr\b([^>]*)>/gi)].slice(4);
  requireBoard(rowTags.length === t.length - 4, 'Verified row attributes');
  for (const [index,row] of t.slice(4).entries()) {
    const attributes = [...rowTags[index][1].matchAll(/data-([\w-]+)="([^"]*)"/g)];
    const data = Object.fromEntries(attributes.map(a => [a[1],a[2]]));
    requireBoard(attributes.length === Object.keys(data).length, 'duplicate Verified attributes');
    requireBoard(row.length === columns.length, 'Verified cell count');
    const name = row[0].text.replace(/^[🥇🥈🥉]\s*/u, '');
    const date = row[34].text;
    requireBoard(name && !names.has(name) && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      new Date(date).toISOString().slice(0,10) === date, 'Verified system name or date');
    names.add(name);
    requireBoard(name === data.name && date === data.date, 'Verified row label');
    // Amazon supplies full precision for sorting. Every visible cell must agree with its own key.
    for (let i = 1; i <= 32; i++) {
      const raw = data[columns[i]];
      requireBoard(raw === '-' ? row[i].text === 'N/A' : Math.abs(value(raw) - value(row[i].text)) <= .00501,
        'Verified sort value or display cell');
    }
    if (name === 'iSWE-Agent') {
      // This system has no whole-benchmark score. Review the separate table if Amazon adds it.
      const partial: Record<number, string> = {
        2: '46.38', 3: '58.41', 15: '85.86', 16: '78.98', 17: '67.87', 18: '87.92',
        25: '70.09', 26: '63.01', 27: '51.07', 28: '74.71',
      };
      requireBoard(date === '2026-06-16' && row.slice(1,33).every((cell,i) =>
        cell.text === (partial[i+1] ?? 'N/A')), 'iSWE-Agent scope changed');
      continue;
    }
    const score = value(data.resolved);
    requireBoard(value(row[1].text) === value(row[6].text), 'Verified overall mismatch');
    const metrics: Record<string, number> = {};
    for (let i = 2; i <= 32; i++) if (i !== 6) metrics[columns[i]] = value(data[columns[i]]);
    const paren = name.match(/^(.+?)\s+\(([^()]+)\)$/);
    const pair = paren && !/^v\d/.test(paren[2]) ? paren : name.match(/^(.+?)\s+\+\s+(.+)$/);
    // Keep an ambiguous system label intact. The resolver otherwise chooses a specific release
    // for Deepseek R1 and Mistral-Large that the Verified table never identifies.
    const ambiguous = pair && ['Deepseek R1', 'Mistral-Large', 'Sonnet 3.5', 'Haiku'].includes(pair[2]);
    const model = ambiguous ? name : pair?.[2] ?? name;
    const harness = ambiguous ? undefined : pair?.[1];
    const org = row[33].text;
    const link = row[35].html.match(/href="(https:\/\/github\.com\/amazon-science\/SWE-PolyBench\/tree\/submission\/evaluation\/PBVerified\/[^"]+)"/i)?.[1];
    out.push({ model, ...(harness ? { harness } : {}), date, score, metrics, preserveScorePrecision: true,
      ...(org ? { submitter: org } : {}), ...(link ? { link } : {}) });
  }
  requireBoard(names.has('iSWE-Agent') && names.has('Amazon Q Developer Agent (v20240402)'), 'Verified coverage anchors');
  return unique(out, 14);
}

export default {
  benchmark: 'swe-polybench-verified', url: feed + '#verified', feed, harnesses: 'system',
  terms: 'Amazon Science publishes system results in a public HTML table on the Verified tab.',
  headline: 'Overall resolve rate covers the Verified split. The authors report iSWE-Agent only for Java and Python.',
  parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() { return polyVerifiedRows(await fetchText(feed)); },
} satisfies Leaderboard;
