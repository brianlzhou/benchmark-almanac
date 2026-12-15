// MS MARCO Web Search evaluates large-scale dense and sparse retrieval systems over ClueWeb22 web documents.
// Reads Table 6 from the MS MARCO Web Search arXiv HTML paper, reporting MRR@10 as headline with Recall@1, 5, 10, 20, and 100 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2405.07526';

const board: Leaderboard = {
  benchmark: 'ms-marco-web-search',
  url: 'https://arxiv.org/abs/2405.07526',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'MRR@10 on MS MARCO Web Search from Table 6 (baseline retrieval systems), with Recall@1, 5, 10, 20, and 100 (%) in stats.',
  stats: {
    p50Latency: { name: 'P50 latency', unit: 'ms', better: 'lower', note: 'Table 7 reports one shared SPANN measurement for DPR, ANCE and SimANS.' },
    p90Latency: { name: 'P90 latency', unit: 'ms', better: 'lower', note: 'Table 7 reports one shared SPANN measurement for DPR, ANCE and SimANS.' },
    p99Latency: { name: 'P99 latency', unit: 'ms', better: 'lower', note: 'Table 7 reports one shared SPANN measurement for DPR, ANCE and SimANS.' },
    qps: { name: 'Queries per second', unit: 'count', better: 'higher', note: 'Load at the reported latency percentiles (Table 7).' },
    recall1: { name: 'Recall@1', unit: '%', better: 'higher' },
    recall5: { name: 'Recall@5', unit: '%', better: 'higher' },
    recall10: { name: 'Recall@10', unit: '%', better: 'higher' },
    recall20: { name: 'Recall@20', unit: '%', better: 'higher' },
    recall100: { name: 'Recall@100', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const systems = tables.find((t) => t[0]?.join('|') === 'Baselines|QPS|P50 latency|P90 latency|P99 latency');
    const table = tables.find(
      (t) => t[0]?.[0] === 'Baselines' && t[0]?.[1] === 'MRR@10' && t[0]?.includes('recall@100'),
    );
    if (!table) throw new Error('MS MARCO Web Search Table 6 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const mrr = num(r[1]);
      if (!model || mrr === undefined) continue;
      const metrics: Record<string, number> = {};
      const system = systems?.slice(1).find((s) => s[0].split('/').includes(model));
      if (system) {
        if (/^\d+$/.test(system[1])) metrics.qps = Number(system[1]);
        ['p50Latency', 'p90Latency', 'p99Latency'].forEach((k, i) => {
          const cell = system[i + 2]?.match(/^(\d+(?:\.\d+)?) ms$/);
          if (cell) metrics[k] = Number(cell[1]);
        });
      }
      const r1 = num(r[2]); if (r1 !== undefined) metrics.recall1 = r1;
      const r5 = num(r[3]); if (r5 !== undefined) metrics.recall5 = r5;
      const r10 = num(r[4]); if (r10 !== undefined) metrics.recall10 = r10;
      const r20 = num(r[5]); if (r20 !== undefined) metrics.recall20 = r20;
      const r100 = num(r[6]); if (r100 !== undefined) metrics.recall100 = r100;
      rows.push({ model, score: mrr, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
