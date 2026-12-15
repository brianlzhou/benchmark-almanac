// DELEGATE-52. Table 1 reports reconstruction after each round trip of the main 20-interaction relay.
// Table A2 expands Table 9's critical error series. Table A4 gives the exact provider IDs.
// Table 2 is a binned visualization. Single-round experiments and tool ablations have different protocols.
import type { Leaderboard } from './types.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2604.15597';
const steps = ['2', '4', '6', '8', '10', '12', '14', '16', '18', '20'];
const stats: NonNullable<Leaderboard['stats']> = {
  criticalShare: { name: 'Share of degradation from critical errors', unit: '%', better: 'lower' },
  averageDrop: { name: 'Average drop per run', unit: 'score', better: 'lower' },
  criticalDrop: { name: 'Average critical drop per run', unit: 'score', better: 'lower' },
};
for (const step of steps) {
  if (step !== '20') stats['score' + step] = { name: `Reconstruction after ${step} interactions`, unit: '%', better: 'higher' };
  stats['critical' + step] = {
    name: `Critical errors by interaction ${step}`, unit: '%', better: 'lower',
    note: 'Share of relays with at least one drop of 10 points or more within a round.',
  };
}

function readTable(html: string, anchor: string, skip: number, columns: string[]) {
  const chunk = html.split(`id="${anchor}"`);
  if (chunk.length !== 2) throw new Error(`Missing or duplicate DELEGATE-52 table: ${anchor}`);
  const tables = paperTables(chunk[1].split('</figure>')[0]);
  if (tables.length !== 1) throw new Error(`Unexpected DELEGATE-52 layout: ${anchor}`);
  const [head, ...rows] = grid(tables[0]).slice(skip).map(row => row.map(c => c.replace(/ width 7pt$/, '')));
  if (head.join('|') !== columns.join('|') || rows.length !== 19 ||
      rows.some(row => row.length !== columns.length || !row[0]) || new Set(rows.map(r => r[0])).size !== 19) {
    throw new Error(`DELEGATE-52 columns or models changed: ${anchor}`);
  }
  return new Map(rows.map(([name, ...values]) => [name, values]));
}
function value(cell: string) {
  const n = numberCell(cell);
  if (n < 0 || n > 100) throw new Error('Invalid DELEGATE-52 measurement');
  return n;
}

const board: Leaderboard = {
  benchmark: 'delegate-52', url: feed + '#S4.T1', feed, terms: PAPER_TERMS, static: 'paper', stats,
  aliases: {
    'gpt-4o_2024-11-20': 'gpt-4o-nov-2024',
    'gpt-4.1_2025-04-14': 'gpt-4-1',
    'gpt-5-nano_2025-08-07': 'gpt-5-nano',
    'gpt-5-mini_2025-08-07': 'gpt-5-mini',
    'gpt-5_2025-08-07': 'gpt-5',
    'gpt-5.1_2025-11-13': 'gpt-5-1',
    'gpt-5.2_2025-12-11': 'gpt-5-2',
    'gpt-5.4_2026-03-05': 'gpt-5-4',
    'o1_2024-12-17': 'o1',
    'o3_2025-04-16': 'o3',
    'gpt-oss-120b_1': 'gpt-oss-120b',
    'gemini-3-flash-preview': 'gemini-3-flash',
    'gemini-3.1-pro-preview': 'gemini-3-1-pro',
    'Mistral-Large-3_1': 'mistral-large-3',
    'grok-4_1': 'grok-4',
    'moonshotai/Kimi-K2.5': 'kimi-k2-5',
  },
  async fetch() {
    const html = await paperHtml(feed);
    const scores = readTable(html, 'S4.T1', 3, ['Model', ...steps]);
    const errors = readTable(html, 'A5.T2', 2, ['Model', ...steps, '% Critical', 'Avg Drop', 'Avg Crit Drop']);
    const models = readTable(html, 'A12.T4', 0, ['Paper Name', 'Provider', 'Model ID', 'Ref.']);
    return checked(Array.from(scores, ([name, series]) => {
      const details = models.get(name), crit = errors.get(name);
      if (!details?.[0] || !details[1] || !crit) throw new Error(`Missing DELEGATE-52 details for ${name}`);
      const [provider, id] = details;
      // Azure identifies the October Chat snapshot separately from the August catalog release.
      const model = id === 'gpt-5-chat_2025-10-03' ? id + ' (Azure)' : id;
      const metrics: Record<string, number> = {
        criticalShare: value(crit[10]), averageDrop: value(crit[11]), criticalDrop: value(crit[12]),
      };
      steps.forEach((step, i) => {
        if (step !== '20') metrics['score' + step] = value(series[i]);
        metrics['critical' + step] = value(crit[i]);
      });
      return { model, score: value(series[9]), setting: `20 interactions, no tools, ${provider}`, metrics };
    }), 19);
  },
};

export default board;
