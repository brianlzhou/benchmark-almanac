import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://promptpg.github.io/leaderboard.html';
const parts = {
  FREE: { name: 'Free text', group: 'Question type' }, MC: { name: 'Multiple choice', group: 'Question type' },
  INT: { name: 'Integer', group: 'Answer type' }, DEC: { name: 'Decimal', group: 'Answer type' },
  EXTR: { name: 'Extracted text', group: 'Answer type' }, BOOL: { name: 'Boolean', group: 'Answer type' },
  OTH: { name: 'Other text', group: 'Answer type' },
};
const board: Leaderboard = {
  benchmark: 'tabmwp', url, feed: url, parts,
  terms: 'The authors publish this public results table on GitHub Pages with no robots.txt restriction.',
  headline: 'Average test accuracy reported for each method. The authors list both full and mini evaluations without identifying the split per row.',
  async fetch() {
    const [[header, ...body]] = tables((await fetchText(url)).replace(/<!--[\s\S]*?-->/g, ''));
    const cols = ['#', 'Model', 'Table', 'Method', 'Type', 'Source', 'Date', 'Avg', ...Object.keys(parts)];
    if (header.map((c) => c.text).join('|') !== cols.join('|')) throw new Error('TabMWP: scores changed');
    const rows = body.filter((cells) => cells[1].text !== 'Human Performance' && cells[1].text !== 'Heuristic Guess').map((cells) => {
      const [, name, format, method, type, link, date, avg] = cells;
      const model = name.text.replace(/[🥇🥈🥉]/gu, '').trim();
      if (cells.length !== cols.length || !avg.text || !/^\d\d-\d\d-\d\d$/.test(date.text)) throw new Error('TabMWP: incomplete entry');
      const metrics: Record<string, number> = {};
      for (const [index, value] of cells.slice(7).entries()) {
        if (index && value.text === '-') continue;
        if (!value.text || !(+value.text >= 0 && +value.text <= 100)) throw new Error('TabMWP: invalid accuracy');
        if (index) metrics[cols[index + 7]] = +value.text;
      }
      return {
        model, setting: [format, method, type].map((c) => c.text).join(', '), score: +avg.text,
        date: '20' + date.text, link: link.html.match(/href="(https?:\/\/[^"\s]+)"/)?.[1], metrics,
      };
    });
    return verifyRows(rows, 48, 'TabMWP');
  },
};
export default board;
