// The public page renders 50 of the tested models. This window can move in
// both directions. Compare it with the dated results before replacing it.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const FEED = 'https://www.daxbench.com/';
const board: Leaderboard = {
  benchmark: 'daxbench-2', url: FEED, feed: FEED,
  terms: 'Public official results, subject to the source repository license and host terms.',
  headline: 'DAXBench v2 scores 94 tasks. The public table shows the first 50 results by score. Earlier results appear in a separate dated table.',
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    syntax: { name: 'Syntax accuracy', unit: '%', better: 'higher' },
    completed: { name: 'Completed tasks', unit: 'count' },
  },
  async fetch() { return daxRows(await fetchText(FEED)); },
};

// Avoid mapping an undated family name to a specific snapshot.
const family = /^(?:gpt[- ]?4o|gpt[- ]?4|gpt[- ]?3\.5(?:[- ]turbo)?|gemini[- ]?(?:1\.5[- ]?(?:pro|flash)|2\.5[- ]?(?:pro|flash)|2\.0[- ]?flash)|claude[- ]?3\.5[- ]?sonnet|deepseek[- ]?v3)$/i;
export function daxRows(source: string): LeaderboardRow[] {
  const data = tables(source);
  const page = text(source);
  if (data.length !== 1 || !page.includes('v2.0') || !page.includes('models tested on 94 DAX tasks') ||
    data[0][0]?.map(c => c.text).join('|') !== '# Rank|Model|Score|Accuracy|Syntax|Tasks')
    throw new Error('DAXBench: changed scope or headers');
  const percent = (s: string) => {
    const n = Number(s.match(/^(\d+(?:\.\d+)?)\s*%/)?.[1]);
    if (!Number.isFinite(n) || n > 100) throw new Error('DAXBench: missing percentage');
    return n;
  };
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const r of data[0].slice(1)) {
    if (r.length === 1 && /^\d+[–-]\d+% solved$/.test(r[0].text)) continue;
    if (r.length !== 6 || r[0].text !== String(rows.length + 1)) throw new Error('DAXBench: rank gap');
    const [name, setting] = [...r[1].html.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map(m => text(m[1]));
    const model = name === 'R1' ? 'DeepSeek-R1 (snapshot unspecified)' : family.test(name) ? name + ' (snapshot unspecified)' : name;
    const score = percent(r[2].text), accuracy = percent(r[3].text), syntax = percent(r[4].text);
    const completed = Number(r[5].text.match(/^(\d+)\s*\/\s*94$/)?.[1]);
    const id = JSON.stringify([model, setting]);
    if (!model || !setting || seen.has(id) || !Number.isInteger(completed) || completed > 94 ||
      Math.abs(completed * 100 / 94 - accuracy) > .005001 || (rows.length && score > rows[rows.length - 1].score))
      throw new Error('DAXBench: invalid result');
    seen.add(id);
    rows.push({ model, setting, score, metrics: { accuracy, syntax, completed } });
  }
  if (rows.length !== 50) throw new Error('DAXBench: expected 50 visible results');
  return rows;
}
export default board;
