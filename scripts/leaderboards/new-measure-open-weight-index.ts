// The first visible ranking contains only Medium. The size chart labels every model across all three groups.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
const url = 'https://newmeasure.ai/index/open-weight';
const board: Leaderboard = {
  benchmark: 'new-measure-open-weight-index',
  url,
  feed: url,
  aliases: { 'GLM-4.7-Flash (31B-A3B)': 'glm-4-7-flash' },
  terms: 'New Measure publishes model, parameter and score labels on its public index page. The robots file allows this path.',
  async fetch() {
    const html = await fetchText(url);
    const plain = text(html);
    // The December redesign dropped the dated banner and the header count. Both layouts
    // label the total right above the plot. Cross-check the old banner when it is present.
    const expected = Number(plain.match(/Model size vs score (\d+) models\b/)?.[1]);
    const banner = plain.match(/(\d+) Open models scored/);
    const edition = plain.match(/\bv(\d+(?:\.\d+)*) · \d+ [A-Z][a-z]+ \d{4}\b/);
    const figure = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/gi)].find(m => m[0].includes('Chart: model size vs score, one dot per model'))?.[0];
    if (!figure || !plain.includes('Open-weight model index') || (edition && edition[1] !== '1') ||
        (banner && Number(banner[1]) !== expected) ||
        !plain.includes('Up to 4B Tiny') || !plain.includes('4–16B Small') || !plain.includes('16–50B Medium') ||
        !plain.includes('Capability 40 % Compression 20 % Fine-tuning 20 % Safety 20 %') ||
        !plain.includes('We check four things.') || !plain.includes('It should keep private data private.'))
      throw new Error('New Measure index edition or formula changed');
    const rows: LeaderboardRow[] = [];
    for (const m of figure.matchAll(/aria-label="([^",]+), [^"]+?: score (\d+(?:\.\d+)?), (\d+(?:\.\d+)?) billion parameters"/g)) {
      const model = text(m[1]), score = Number(m[2]), params = Number(m[3]);
      if (score > 100 || params <= 0 || params > 50) throw new Error('Invalid index row');
      const setting = params <= 4 ? 'Tiny' : params <= 16 ? 'Small' : 'Medium';
      rows.push({ model, score, params, setting, open: true });
    }
    if (rows.length !== expected || new Set(rows.map(r => r.model)).size !== expected || expected < 5)
      throw new Error('Incomplete model chart');
    return rows;
  },
};
export default board;
