// Four prompting protocols cover the entire test set. Average is the authors' reported accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/yuting-wei/AC-EVAL/HEAD/README.md';
const header = 'Model|General Historical Knowledge|Short Text Understanding|Long Text Understanding|Average';
const board: Leaderboard = {
  benchmark: 'ac-eval',
  url: 'https://github.com/yuting-wei/AC-EVAL#leaderboard',
  feed,
  terms: 'The authors list MIT for their work and CC BY-NC-SA 4.0 for the dataset.',
  headline: 'The leaderboard reports average accuracy across three levels for each shot count and prompting method.',
  parts: {
    history: 'General Historical Knowledge',
    shortText: 'Short Text Understanding',
    longText: 'Long Text Understanding',
  },
  async fetch() {
    const source = await fetchText(feed);
    const rows: LeaderboardRow[] = [];
    const settings = new Set<string>();
    for (const section of source.split(/^##+\s+/m)) {
      const setting = section.split(/\r?\n/, 1)[0].trim();
      const tables = markdownTables(section);
      if (!tables.some(t => t[0]?.join('|') === header)) continue;
      if (!/^(Zero|Five)-shot (AO|COT)$/.test(setting) || settings.has(setting)) throw new Error('AC-EVAL protocol changed');
      settings.add(setting);
      for (const [name, history, short, long, average] of scoredTable(tables, header)) {
        const model = /^(?:Qwen-max|GLM-4|ERNIE-Bot)$/i.test(name) ? name + ' (snapshot unspecified)' : guardFrontierSnapshot(name);
        rows.push({
          model, setting, score: value(average, 100),
          metrics: { history: value(history, 100), shortText: value(short, 100), longText: value(long, 100) },
        });
      }
    }
    if (settings.size !== 4) throw new Error('Missing AC-EVAL protocols');
    return checkedRows(rows, 41, 'AC-EVAL');
  },
};
export default board;
