// Eq. 2 averages lengths, depths and trials. Eq. 3 averages all three tasks.
// Table 6 supersets Table 2. Tables 7 and 8 split multi-reasoning by needle count.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2407.11963v3';
const tasks = ['Single-Retrieval', 'Multi-Retrieval', 'Multi-Reasoning'];
const langs = ['Chinese', 'English'];
const counts = [2, 3, 4, 5];
const parts: NonNullable<Leaderboard['parts']> = {};
for (const task of tasks) {
  for (const lang of [...langs, 'Overall']) {
    const name = lang === 'Overall' ? task : task + ' (' + lang + ')';
    parts[task.replace('-', '') + lang] = { name, group: task };
  }
}
for (const n of counts) {
  for (const lang of langs) {
    parts['reasoning' + n + lang] = { name: n + '-Needle (' + lang + ')', group: 'Multi-Reasoning' };
  }
}

function mean(values: number[], published: number) {
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  if (!Number.isFinite(avg) || Math.abs(avg - published) > 0.0101) throw new Error('NeedleBench V2 mean changed');
}

function results(html: string, id: string, detail: boolean, expected: number) {
  const [before, body, duplicate] = html.split('id="' + id + '"');
  if (!before || !body || duplicate !== undefined) throw new Error('Missing or repeated NeedleBench V2 table ' + id);
  const [t, extra] = flatPaperTables(body.split('</figure>')[0]).map(grid);
  const head = detail ? counts.flatMap(n => langs.map(() => n + '-Needle')) : tasks.flatMap(task => [task, task, task]);
  const labels = detail ? counts.flatMap(() => langs) : tasks.flatMap(() => [...langs, 'Overall']);
  if (!t || extra || t[0]?.join('|') !== ['Model', ...head, 'Overall'].join('|') ||
      t[1]?.join('|') !== ['', ...labels, ''].join('|')) throw new Error('Unexpected NeedleBench V2 schema ' + id);
  const data = new Map<string, number[]>();
  for (const [model, ...cells] of t.slice(2)) {
    if (/^Models /.test(model) && cells.every(c => c === model)) continue;
    const values = cells.map(numberCell);
    if (!model || data.has(model) || values.length !== labels.length + 1 ||
        values.some(v => v < 0 || v > 100 || !Number.isFinite(v))) throw new Error('Invalid NeedleBench V2 row ' + model);
    if (detail) mean(values.slice(0, 8), values[8]);
    else {
      for (const i of [0, 3, 6]) mean(values.slice(i, i + 2), values[i + 2]);
      mean([values[2], values[5], values[8]], values[9]);
    }
    data.set(model, values);
  }
  if (data.size !== expected) throw new Error('Missing NeedleBench V2 rows ' + id);
  return data;
}

export function needleV2(html: string): LeaderboardRow[] {
  const runs: LeaderboardRow[] = [];
  const keys = Object.keys(parts);
  for (const [setting, summary, detail, count] of [
    ['32K', 'S4.T1', 'A3.T7', 14], ['128K', 'A2.T6', 'A3.T8', 19],
  ] as const) {
    const main = results(html, summary, false, count);
    const subs = results(html, detail, true, setting === '32K' ? 16 : 19);
    if (setting === '128K') {
      for (const [model, row] of results(html, 'S4.T2', false, 12)) {
        if (main.get(model)?.join() !== row.join()) throw new Error('NeedleBench V2 tables disagree');
      }
    }
    for (const [model, values] of main) {
      const split = subs.get(model);
      if (!split || split[8] !== values[8]) throw new Error('NeedleBench V2 reasoning mismatch');
      const scores = [...values.slice(0, 9), ...split.slice(0, 8)];
      runs.push({ model, setting, score: values[9], metrics: Object.fromEntries(keys.map((k, i) => [k, scores[i]])) });
    }
  }
  return checked(runs, 33);
}

const board: Leaderboard = {
  benchmark: 'needlebench-v2', static: 'paper', url: feed + '#S4.T1', feed, terms: PAPER_TERMS,
  headline: 'Each window setting averages both languages across three equally weighted tasks. Compare models within a setting.',
  parts,
  // Section 4.1 explicitly identifies the instruction-tuned variants.
  aliases: { 'Qwen-1.5-4B': 'qwen1-5-4b-chat', 'Qwen-1.5-14B': 'qwen1-5-14b-chat' },
  async fetch() { return needleV2(await paperHtml(feed)); },
};
export default board;
