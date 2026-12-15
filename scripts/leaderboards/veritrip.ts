import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.28683';

const MODEL_MAP: Record<string, string> = {
  'claude-4.5-sonnet': 'claude-sonnet-4-5-20250929',
  'claude-3.7-sonnet': 'claude-3-7-sonnet-20250219',
  'gpt-5-mini': 'gpt-5-mini-2025-08-07',
  'gpt-4o': 'gpt-4o-2024-08-06',
  'gpt-4o-mini': 'gpt-4o-mini-2024-07-18',
  'gemini-2.5-flash': 'gemini-2.5-flash-2025-06-17',
  'o3': 'o3-2025-04-16',
  'o4-mini': 'o4-mini-2025-04-16',
  'qwen-vl-max': 'Qwen-VL-Max (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'veritrip',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 4 verifiable travel-planning results across Simple and Complex splits, reporting micro constraint pass rate alongside delivery, factual reliability, preference fulfillment, route margin, and tool calls.',
  headline: 'Unweighted mean of Simple and Complex micro constraint pass rate (PR_mi %) from Table 4.',
  parts: {
    simple: { name: 'Simple PR_mi', unit: '%', better: 'higher' },
    complex: { name: 'Complex PR_mi', unit: '%', better: 'higher' },
  },
  stats: {
    deliveryRate: { name: 'Delivery Rate', unit: '%', better: 'higher' },
    factualReliability: { name: 'Factual Reliability', unit: '%', better: 'higher' },
    preferenceFulfillment: { name: 'Preference Fulfillment', unit: '%', better: 'higher' },
    avgMargin: { name: 'Route Margin (10 km)', unit: 'score', better: 'lower' },
    toolCalls: { name: 'Tool Calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));
    if (!t4) throw new Error('veritrip: Table 4 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^MLLMs\s+(with|without)/i.test(raw)) continue;
      const simplePr = firstNum(r[4]);
      const complexPr = firstNum(r[10]);
      if (simplePr === undefined || complexPr === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw.toLowerCase()] ?? raw);
      const score = round((simplePr + complexPr) / 2, 2);

      const avgPair = (a: number | undefined, b: number | undefined): number | undefined =>
        a !== undefined && b !== undefined ? round((a + b) / 2, 2) : undefined;

      const metrics: Record<string, number> = { simple: simplePr, complex: complexPr };
      const dr = avgPair(firstNum(r[1]), firstNum(r[7]));
      const fr = avgPair(firstNum(r[2]), firstNum(r[8]));
      const pfr = avgPair(firstNum(r[3]), firstNum(r[9]));
      const am = avgPair(firstNum(r[5]), firstNum(r[11]));
      const tc = avgPair(firstNum(r[6]), firstNum(r[12]));
      if (dr !== undefined) metrics.deliveryRate = dr;
      if (fr !== undefined) metrics.factualReliability = fr;
      if (pfr !== undefined) metrics.preferenceFulfillment = pfr;
      if (am !== undefined) metrics.avgMargin = am;
      if (tc !== undefined) metrics.toolCalls = tc;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
