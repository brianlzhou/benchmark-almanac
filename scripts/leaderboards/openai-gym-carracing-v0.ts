import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';

const feed = 'https://worldmodels.github.io/';

const board: Leaderboard = {
  benchmark: 'openai-gym-carracing-v0', url: feed, feed, static: 'paper',
  terms: 'The World Models authors publish the CarRacing-v0 comparison on their project site. The site terms apply.',
  headline: 'The table reports mean episode return on 100 random tracks.',
  async fetch() {
    const page = (await fetchText(feed)).replace(/<span class="katex-mathml">[\s\S]*?<\/span>/g, '');
    if (!page.includes('CarRacing-v0')) throw new Error('Check the CarRacing edition');
    const table = siteTable(page, 'Method|Average Score over 100 Random Tracks');
    return checked(table.filter((r) => !r[0].text.startsWith('V model only')).map((r) => {
      const result = /^(\d+)\s*±\s*(\d+)$/.exec(r[1].text);
      if (!result) throw new Error('Expected mean and spread');
      const label = r[0].text.replace(/\s+,/g, ',');
      const a3c = /^A3C \((continuous|discrete)\)$/.exec(label);
      const full = label === 'Full World Model, z and h';
      const model = a3c ? 'A3C' : full ? 'Full World Model' : label;
      const setting = a3c?.[1] ?? (full ? 'z and h' : undefined);
      return { model, setting, score: value(result[1]), trials: 100, metrics: { spread: value(result[2]) } };
    }));
  },
};
export default board;
