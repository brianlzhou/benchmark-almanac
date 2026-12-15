// GeoAnalystBench evaluates LLMs on 50 geospatial analysis tasks scored by CodeBLEU against expert Python code.
// Reads Table 3 (CodeBLEU and its four sub-metrics) and Table 2 (workflow valid rate and TS score) from the arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.05881';

const board: Leaderboard = {
  benchmark: 'geoanalystbench',
  static: 'paper',
  url: 'https://doi.org/10.1111/tgis.70135',
  feed: FEED,
  terms: 'Open-access author preprint on arXiv at https://arxiv.org/abs/2509.05881 accompanying the Transactions in GIS paper.',
  stats: {
    ngram: { name: 'N-gram match', unit: 'score', better: 'higher' },
    weightedNgram: { name: 'Weighted N-gram match', unit: 'score', better: 'higher' },
    astSyntax: { name: 'AST syntax match', unit: 'score', better: 'higher' },
    dataFlow: { name: 'Semantic data-flow match', unit: 'score', better: 'higher' },
    validRate: { name: 'Workflow valid rate', unit: '%', better: 'higher' },
    tsScore: { name: 'Workflow TS score', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) => t[0]?.includes('VR') && t[0]?.includes('TS'));
    const t3 = tables.find((t) => t[0]?.includes('CodeBLEU') && t[0]?.includes('AST Syntax'));
    if (!t2 || !t3) throw new Error('GeoAnalystBench Tables 2 or 3 missing');

    const wfMap = new Map<string, { validRate?: number; tsScore?: number }>();
    for (const r of t2.slice(2)) {
      const m = r[0]?.trim();
      const vr = num(r[1]);
      const ts = num(r[2]);
      if (m && vr !== undefined && ts !== undefined) wfMap.set(m, { validRate: vr, tsScore: ts });
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.slice(1)) {
      const raw = r[0]?.trim();
      if (raw === 'Open Source' || raw === 'Proprietary') {
        open = raw === 'Open Source';
        continue;
      }
      const score = num(r[1]);
      if (!raw || score === undefined) continue;
      const model = raw === 'ChatGPT-4o-mini' ? 'GPT-4o-mini' : raw;
      const metrics: Record<string, number> = {};
      const keys = ['ngram', 'weightedNgram', 'astSyntax', 'dataFlow'] as const;
      keys.forEach((k, i) => {
        const v = num(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      const wf = wfMap.get(raw);
      if (wf?.validRate !== undefined) metrics.validRate = wf.validRate;
      if (wf?.tsScore !== undefined) metrics.tsScore = wf.tsScore;
      rows.push({ model, score, metrics, ...(open !== undefined ? { open } : {}) });
    }
    return checked(rows, 6);
  },
};

export default board;
