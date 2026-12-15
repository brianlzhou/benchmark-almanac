import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://raw.githubusercontent.com/MichaelTMatthews/Craftax/HEAD/README.md';
const budgets = ['Craftax-1B', 'Craftax-1M'];
const header = ['Algorithm', 'Reward (% max)', 'Code', 'Paper'];

function cells(line: string): string[] {
  if (!line.startsWith('|') || !line.endsWith('|')) throw new Error('Malformed Craftax table');
  const fields = line.slice(1, -1).split('|').map(s => s.trim());
  if (fields.length !== header.length || fields.some(s => !s)) throw new Error('Incomplete Craftax row');
  return fields;
}

export default {
  benchmark: 'craftax',
  url: 'https://github.com/MichaelTMatthews/Craftax#-scoreboard',
  feed,
  terms: 'The project publishes the scoreboard in its public GitHub README. The authors have not verified results from outside the original paper.',
  async fetch() {
    const lines = (await fetchText(feed)).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const start = lines.indexOf('# 📋 Scoreboard');
    const end = lines.findIndex((s, i) => i > start && s.startsWith('# '));
    if (start < 0 || start !== lines.lastIndexOf('# 📋 Scoreboard') || end < 0)
      throw new Error('Missing or ambiguous Craftax scoreboard');
    const section = lines.slice(start + 1, end);
    const headings = section.filter(s => s.startsWith('## '));
    const first = section.indexOf(headings[0]);
    if (headings.length !== budgets.length || budgets.some((b,i) => headings[i] !== '## ' + b)
        || !section.slice(0, first).includes('We report reward as a % of the maximum (226).')
        || section.slice(0, first).some(s => s.startsWith('|')))
      throw new Error('Craftax training budgets or reward scale changed');
    const rows: LeaderboardRow[] = [];
    for (const [i, setting] of budgets.entries()) {
      const table = section.slice(section.indexOf(headings[i]) + 1,
        i + 1 < headings.length ? section.indexOf(headings[i + 1]) : section.length);
      if (table.length < 3 || cells(table[0]).some((s,k) => s !== header[k])
          || cells(table[1]).some(s => !/^:?-+:?$/.test(s))) throw new Error('Missing Craftax columns');
      const seen = new Set<string>();
      for (const line of table.slice(2)) {
        const [model, value] = cells(line);
        const name = model.toLowerCase().replace(/\s+/g, ' ');
        if (!/^[\w][\w +.()/-]*$/.test(model) || seen.has(name) || !/^\d+(?:\.\d+)?$/.test(value)
            || Number(value) > 100) throw new Error('Invalid or repeated Craftax result');
        seen.add(name);
        rows.push({ model, setting, score: Number(value) });
      }
      // The sync's global size check skips small boards. Guard each budget independently.
      if (seen.size < [8, 7][i]) throw new Error('Truncated Craftax scoreboard');
    }
    return rows;
  },
} satisfies Leaderboard;
