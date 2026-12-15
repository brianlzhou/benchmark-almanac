// TaxBench (Rivet): professional tax proficiency benchmark over 500+ accountant-validated client prompts.
// Reads the server-rendered HTML leaderboard table on rivet.tax/taxbench ranked by Total Score pass^5.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://www.rivet.tax/taxbench';

const board: Leaderboard = {
  benchmark: 'taxbench-rivet',
  url: PAGE,
  feed: PAGE,
  headline: 'Total Score pass^5 across 500 tax prompts, matching the leaderboard default sort, with pass@1 and category scores in metrics.',
  terms: 'Published publicly on rivet.tax/taxbench with robots.txt allowing all paths outside /experiments/.',
  parts: {
    taxKnowledge: { name: 'Tax Knowledge (pass^5)', group: 'Pass^5', unit: '%' },
    taxCalculations: { name: 'Tax Calculations (pass^5)', group: 'Pass^5', unit: '%' },
    dataRetrieval: { name: 'Data Retrieval (pass^5)', group: 'Pass^5', unit: '%' },
    taxKnowledgePassAt1: { name: 'Tax Knowledge (pass@1)', group: 'Pass@1', unit: '%' },
    taxCalculationsPassAt1: { name: 'Tax Calculations (pass@1)', group: 'Pass@1', unit: '%' },
    dataRetrievalPassAt1: { name: 'Data Retrieval (pass@1)', group: 'Pass@1', unit: '%' },
  },
  stats: {
    passAt1: { name: 'Total Score pass@1', unit: '%', better: 'higher', note: 'Single-attempt average accuracy across all tax prompts.' },
    netImprovement: { name: 'Net improvement', unit: '%', better: 'higher', note: 'Rivet net improvement metric reported alongside Total Score.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => t[0]?.some((c) => /tax knowledge/i.test(c.text)) && t[0]?.some((c) => /total score/i.test(c.text)));
    if (!table) throw new Error('TaxBench leaderboard table missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 10) continue;
      const rawModel = r[0]?.text.trim();
      const passAt1 = num(r[2]?.text);
      const pass5 = num(r[3]?.text);
      if (!rawModel || pass5 === undefined) continue;

      const metrics: Record<string, number> = {};
      if (passAt1 !== undefined) metrics.passAt1 = passAt1;
      const net = num(r[1]?.text);
      if (net !== undefined) metrics.netImprovement = net;
      const cols: [string, number][] = [
        ['taxKnowledgePassAt1', 4],
        ['taxKnowledge', 5],
        ['taxCalculationsPassAt1', 6],
        ['taxCalculations', 7],
        ['dataRetrievalPassAt1', 8],
        ['dataRetrieval', 9],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score: pass5,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 10, 'TaxBench');
  },
};

export default board;
