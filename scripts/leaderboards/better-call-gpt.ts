// Better Call GPT (arXiv:2401.16212, Onit AI Center of Excellence): six LLMs compared against human
// reviewers (Senior Lawyer ground truth; Junior Lawyer and LPO excluded) on ten anonymized real-world
// procurement contracts. Table 2 scores determining legal issues (F-score headline, scaled 0 to 100);
// Table 3 scores locating legal issues; Table 4 reports minutes per document; Table 5 reports USD cost.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2401.16212';
const r1 = (v: number) => Math.round(v * 10) / 10;

function getFigTable(html: string, id: string): string[][] {
  const parts = html.split(`id="${id}"`);
  if (parts.length !== 2) throw new Error(`Better Call GPT figure ${id} not found`);
  const ts = paperTables(parts[1].split('</figure>')[0]);
  if (!ts.length) throw new Error(`Better Call GPT table missing in ${id}`);
  return grid(ts[0]);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// Canonical names from Table 1 (Model Settings) paired with the short keys in Tables 2 through 5.
const MODELS: { model: string; key: string }[] = [
  { model: 'GPT-4-1106', key: 'gpt41106' },
  { model: 'GPT-4-32k', key: 'gpt432k' },
  { model: 'GPT-3.5-turbo-16k', key: 'gpt35' },
  { model: 'Claude 2.1', key: 'claude21' },
  { model: 'Claude 2.0', key: 'claude20' },
  { model: 'PaLM 2 text-bison-32k-2', key: 'palm2textbison' },
];

const board: Leaderboard = {
  benchmark: 'better-call-gpt',
  url: `${FEED}#S4.T2`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  notModels: /^(?:LPO|Junior(?: Lawyer)?|Senior Lawyer)$/i,
  stats: {
    precision: { name: 'Determination precision', unit: '%', better: 'higher' },
    recall: { name: 'Determination recall', unit: '%', better: 'higher' },
    locatingF1: { name: 'Locating F-score', unit: '%', better: 'higher', note: 'F-score for identifying the exact contract clause location (Table 3).' },
    locatingPrecision: { name: 'Locating precision', unit: '%', better: 'higher' },
    locatingRecall: { name: 'Locating recall', unit: '%', better: 'higher' },
    minutesPerDoc: { name: 'Average time per document', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const t2 = getFigTable(html, 'S4.T2');
    const t3 = getFigTable(html, 'S4.T3');
    const t4 = getFigTable(html, 'S4.T4');
    const t5 = getFigTable(html, 'S4.T5');
    if (t2[0].join('|') !== '|Precision|Recall|F-score|Loss' || t3[0].join('|') !== '|Precision|Recall|F-score|Loss') {
      throw new Error('Better Call GPT Table 2 or 3 header changed');
    }

    const find = (g: string[][], k: string, label: string) => {
      const r = g.find((x) => norm(x[0] ?? '') === k);
      if (!r) throw new Error(`Better Call GPT ${label} missing ${k}`);
      return r;
    };

    const rows: LeaderboardRow[] = MODELS.map(({ model, key }) => {
      const r2 = find(t2, key, 'Table 2');
      const r3 = find(t3, key, 'Table 3');
      const r4 = find(t4, key, 'Table 4');
      const r5 = find(t5, key, 'Table 5');
      return {
        model,
        score: r1(numberCell(r2[3]) * 100),
        cost: numberCell(r5[1]),
        metrics: {
          precision: r1(numberCell(r2[1]) * 100),
          recall: r1(numberCell(r2[2]) * 100),
          locatingF1: r1(numberCell(r3[3]) * 100),
          locatingPrecision: r1(numberCell(r3[1]) * 100),
          locatingRecall: r1(numberCell(r3[2]) * 100),
          minutesPerDoc: numberCell(r4[1]),
        },
      };
    });
    return checked(rows, 6);
  },
};

export default board;
