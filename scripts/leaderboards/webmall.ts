// WebMall (University of Mannheim, SIGIR 2026): offline multi-shop benchmark of 91 tasks across 11 categories
// in 5 task groups. The official project page reports per-group (Table 2), per-category (Table 3) and
// efficiency (Table 4) results across four LLMs and four browser observation spaces.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { numberCell } from '../lib/boards/arxiv-throttled.ts';

const FEED = 'https://wbsg-uni-mannheim.github.io/WebMall/';
const r2 = (v: number) => Math.round(v * 100) / 100;

const SETTINGS = ['AX-Tree', 'AX-Tree + Memory', 'AX-Tree + Vision', 'Vision'] as const;

const GROUPS = [
  ['Specific Product Search', 'specificProductSearch'],
  ['Cheapest Product Search', 'cheapestProductSearch'],
  ['Vague Product Search', 'vagueProductSearch'],
  ['Action & Transaction', 'actionTransaction'],
  ['End To End', 'endToEnd'],
] as const;

const CATEGORIES: [string, number][] = [
  ['Find Specific Product', 12],
  ['Products Fulfilling Specific Requirements', 11],
  ['Find Cheapest Offer', 10],
  ['Cheapest Offer Specific Requirements', 10],
  ['Cheapest Offer Vague Requirements', 6],
  ['Products Satisfying Vague Requirements', 8],
  ['Find Substitutes', 6],
  ['Find Compatible Products', 5],
  ['Add to Cart', 7],
  ['Checkout', 8],
  ['End To End', 8],
];
const TOTAL_TASKS = 91;

const board: Leaderboard = {
  benchmark: 'webmall',
  url: FEED,
  feed: FEED,
  terms: 'The University of Mannheim Web-based Systems Group publishes this benchmark page under CC BY-SA 4.0 at https://wbsg-uni-mannheim.github.io/WebMall/.',
  headline: 'Task-weighted completion rate across all 91 tasks, computed from the 11 published task-category completion rates and their exact task counts.',
  parts: {
    specificProductSearch: { name: 'Specific product search', unit: '%', better: 'higher', note: 'Macro-averaged completion rate across 2 categories (23 tasks).' },
    cheapestProductSearch: { name: 'Cheapest product search', unit: '%', better: 'higher', note: 'Macro-averaged completion rate across 3 categories (26 tasks).' },
    vagueProductSearch: { name: 'Vague product search', unit: '%', better: 'higher', note: 'Macro-averaged completion rate across 3 categories (19 tasks).' },
    actionTransaction: { name: 'Action and transaction', unit: '%', better: 'higher', note: 'Macro-averaged completion rate across 2 categories (15 tasks).' },
    endToEnd: { name: 'End to end', unit: '%', better: 'higher', note: 'Completion rate on 8 end-to-end tasks.' },
  },
  stats: {
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
    inputTokens: { name: 'Average input tokens', unit: 'tokens', better: 'lower' },
    latency: { name: 'Average runtime', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const ts = paperTables(html);
    if (ts.length < 5) throw new Error(`WebMall expected at least 5 tables, got ${ts.length}`);

    const g0 = grid(ts[0]);
    const catCount = new Map<string, number>();
    for (let i = 1; i < g0.length; i++) {
      const cat = g0[i][0].trim();
      const n = Number(g0[i][2].trim());
      if (cat && Number.isInteger(n)) catCount.set(cat, n);
    }
    for (const [cat, expected] of CATEGORIES) {
      const got = catCount.get(cat);
      if (got !== expected) throw new Error(`WebMall category count mismatch for ${cat}: ${got} vs ${expected}`);
    }

    const g2 = grid(ts[2]);
    const g3 = grid(ts[3]);
    const g4 = grid(ts[4]);
    if (g2[0].length !== 18 || g3[0].length !== 18) throw new Error('WebMall result table width changed');
    for (let s = 0; s < 4; s++) {
      if (g2[0][2 + s * 4].trim() !== SETTINGS[s] || g3[0][2 + s * 4].trim() !== SETTINGS[s]) {
        throw new Error(`WebMall setting header mismatch at index ${s}`);
      }
    }

    const models: string[] = [];
    for (let i = 2; i < g2.length; i++) {
      const m = g2[i][0].trim();
      if (m && !models.includes(m)) models.push(m);
    }
    if (models.length < 4 || (g2.length - 2) !== models.length * 5 || (g3.length - 2) !== models.length * 11) {
      throw new Error(`WebMall table row structure changed: models=${models.length}, g2=${g2.length}, g3=${g3.length}`);
    }

    const eff = new Map<string, { steps: number; inputTokens: number; tokens: number; latency: number; cost: number }>();
    for (let i = 1; i < g4.length; i++) {
      const m = g4[i][0].trim();
      const setting = g4[i][1].trim();
      const steps = numberCell(g4[i][2]);
      const inputTokens = Number(g4[i][3].replace(/,/g, '').trim());
      const tokens = Number(g4[i][4].replace(/,/g, '').trim());
      const rtM = g4[i][5].trim().match(/^(\d+(?:\.\d+)?)s$/);
      const costM = g4[i][6].trim().match(/^\$?\s*(\d+(?:\.\d+)?)\$?$/);
      if (!rtM || !costM || !Number.isFinite(inputTokens) || !Number.isFinite(tokens)) {
        throw new Error(`WebMall bad efficiency row for ${m} / ${setting}`);
      }
      eff.set(`${m}|${setting}`, { steps, inputTokens, tokens, latency: Number(rtM[1]), cost: Number(costM[1]) });
    }

    const rows: LeaderboardRow[] = [];
    for (let mi = 0; mi < models.length; mi++) {
      const model = models[mi];
      for (let si = 0; si < SETTINGS.length; si++) {
        const setting = SETTINGS[si];
        const col = 2 + si * 4;
        const metrics: Record<string, number> = {};
        for (let gi = 0; gi < GROUPS.length; gi++) {
          const row = g2[2 + mi * 5 + gi];
          const [gLabel, gKey] = GROUPS[gi];
          if (row[0].trim() !== model || row[1].trim() !== gLabel) {
            throw new Error(`WebMall T2 mismatch at ${model} / ${gLabel}`);
          }
          metrics[gKey] = numberCell(row[col]);
        }
        let solved = 0;
        let weighted = 0;
        for (let ci = 0; ci < CATEGORIES.length; ci++) {
          const row = g3[2 + mi * 11 + ci];
          const [cLabel, n] = CATEGORIES[ci];
          if (row[0].trim() !== model || row[1].trim() !== cLabel) {
            throw new Error(`WebMall T3 mismatch at ${model} / ${cLabel}`);
          }
          const cr = numberCell(row[col]);
          const k = Math.round((cr * n) / 100);
          if (Math.abs(cr - (k * 100) / n) > 0.02) {
            throw new Error(`WebMall T3 non-integer count for ${model}/${setting}/${cLabel}: ${cr} on ${n}`);
          }
          solved += k;
          weighted += cr * n;
        }
        const e = eff.get(`${model}|${setting}`);
        if (!e) throw new Error(`WebMall missing efficiency row for ${model} / ${setting}`);
        metrics.steps = e.steps;
        metrics.inputTokens = e.inputTokens;
        metrics.latency = e.latency;
        rows.push({
          model,
          setting,
          score: r2((solved * 100) / TOTAL_TASKS),
          tokens: e.tokens,
          cost: e.cost,
          metrics,
        });
        if (Math.abs((solved * 100) / TOTAL_TASKS - weighted / TOTAL_TASKS) > 0.02) {
          throw new Error(`WebMall weighted check failed for ${model} / ${setting}`);
        }
      }
    }
    return checked(rows, 16);
  },
};

export default board;
