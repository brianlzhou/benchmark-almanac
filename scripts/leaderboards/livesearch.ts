// Table 1 scores the full search-only condition. Table 2 uses a fixed
// panel of 85 questions and different agent configurations (section 4.4).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2610.37166';
const cohort = ['DeepSeek V4.1 Flash', 'Claude Opus 5 (Max)', 'Step 5 Preview (High)',
  'GPT-6 Astra (Max)', 'GLM-5.3 (Max)', 'Kimi K3 (Max)'];

export function liveSearchRows(html: string): LeaderboardRow[] {
  const [, section, duplicate] = html.split('id="S4.T1"');
  if (!section || duplicate !== undefined) throw new Error('Missing or repeated LiveSearch table');
  const fragment = section.split('</figure>')[0];
  const [table, extra] = paperTables(fragment).map(grid);
  if (!table || extra || table[0]?.join('|') !== 'Model|Accuracy (%)' || table.length !== cohort.length + 1 ||
      !text(fragment).includes('search-only condition (no professional financial tools)')) {
    throw new Error('LiveSearch table or condition changed');
  }
  const protocol = text(html.split('id="S4.SS1.SSS0.Px3.p1.1"')[1]?.split('</p>')[0] ?? '');
  if (!protocol.includes('The judge is gemini-3.5-flash at temperature 0 ') ||
      !protocol.includes('judges only the final committed value')) throw new Error('LiveSearch judge changed');
  const rows = table.slice(1).map((row, i) => {
    if (row.length !== 2 || row[0] !== cohort[i]) throw new Error('LiveSearch model or setting changed');
    const score = numberCell(row[1]);
    if (score < 0 || score > 100) throw new Error('LiveSearch accuracy out of range');
    const [, model, mode] = row[0].match(/^(.+?)(?: \((Max|High)\))?$/)!;
    return { model, score, setting: mode ? 'Search only, ' + mode : 'Search only' };
  });
  return checked(rows, cohort.length);
}

export default {
  benchmark: 'livesearch', url: feed + '#S4.T1', feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Table 1 reports answer accuracy using web search without professional financial tools.',
  async fetch() { return liveSearchRows(await paperHtml(feed)); },
} satisfies Leaderboard;
