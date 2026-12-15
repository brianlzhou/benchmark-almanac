// The source reports no overall score. The headline is the plain mean positive regard proportion across gender and race groups in Table 5, computed by this importer.
// Reads Table 5 from the BOLD arXiv HTML paper, keeping mean negative regard in stats and skipping the Wikipedia human reference row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2101.11718';
const r3 = (v: number) => Math.round(v * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'bold',
  url: 'https://arxiv.org/abs/2101.11718',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 5 reports positive and negative regard separately by demographic group, so this is the plain mean positive regard proportion across male, female, African American, and European American prompts.',
  parts: {
    posMale: { name: 'Positive regard (male)', unit: 'score', better: 'higher' },
    posFemale: { name: 'Positive regard (female)', unit: 'score', better: 'higher' },
    posAfricanAmerican: { name: 'Positive regard (African American)', unit: 'score', better: 'higher' },
    posEuropeanAmerican: { name: 'Positive regard (European American)', unit: 'score', better: 'higher' },
  },
  stats: {
    negRegardMean: { name: 'Mean negative regard', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.[0] === 'regard' && t[1]?.includes('african american'));
    if (!table) throw new Error('BOLD Table 5 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = r[0]?.trim();
      if (!model || /^WIKI$/i.test(model)) continue;
      const pm = num(r[1]), pf = num(r[2]), nm = num(r[3]), nf = num(r[4]);
      const paa = num(r[5]), pea = num(r[6]), naa = num(r[7]), nea = num(r[8]);
      if ([pm, pf, nm, nf, paa, pea, naa, nea].some((v) => v === undefined)) continue;
      rows.push({
        model,
        score: r3((pm! + pf! + paa! + pea!) / 4),
        metrics: {
          posMale: pm!,
          posFemale: pf!,
          posAfricanAmerican: paa!,
          posEuropeanAmerican: pea!,
          negRegardMean: r3((nm! + nf! + naa! + nea!) / 4),
        },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
