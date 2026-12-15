import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { value, checked } from '../lib/boards/project-site-tables.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://openai.com/index/introducing-gpt-5-for-developers/';

const board: Leaderboard = {
  benchmark: 'browsecomp-long-context-256k', url: 'https://openai.com/index/introducing-gpt-5-for-developers/#detailed-benchmarks', feed,
  terms: 'OpenAI publishes these results in its public GPT-5 developer launch article. The site terms apply.',
  headline: 'OpenAI reports accuracy on the 256k edition of BrowseComp Long Context.',
  async fetch() {
    const label = 'BrowseComp Long Context 256k';
    const matches = tables(await fetchText(feed)).filter((t) => t.some((row) => row[0]?.text === label));
    if (matches.length !== 1) throw new Error('Expected the 256k table');
    const [header] = matches[0];
    const target = matches[0].filter((r) => r[0]?.text === label);
    if (target.length !== 1 || target[0].length !== header.length) throw new Error('Changed 256k row');
    const rows: LeaderboardRow[] = [];
    for (const [j, cell] of target[0].entries()) {
      if (j === 0 || /^[-–—]$/.test(cell.text)) continue;
      if (!cell.text.endsWith('%')) throw new Error('Expected an accuracy percentage');
      const name = header[j].text;
      const effort = name.match(/\s*\((high|medium|low|minimal)\)$/i);
      rows.push({ model: name.slice(0, effort?.index), setting: effort?.[1], score: value(cell.text) });
    }
    return checked(rows, 0, 100);
  },
};
export default board;
