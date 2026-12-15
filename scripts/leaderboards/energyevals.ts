import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.26346';

const MODEL_MAP: Record<string, string> = {
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'Qwen3-Max-Thinking': 'Qwen3-Max-Thinking',
  'DeepSeek V3.2': 'DeepSeek-V3.2',
  'Kimi-K2.5': 'Kimi K2.5',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
  'GPT-5-mini': 'GPT-5 Mini',
  'GPT-5.2': 'GPT-5.2',
};

function parseValPm(cell: string | undefined): { val?: number; hw?: number } {
  if (!cell) return {};
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: Number(m[1]), hw: Number(m[2]) };
  const v = firstNum(cell);
  return v !== undefined ? { val: v } : {};
}

function parseTokK(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*k/i);
  if (m) return Math.round(Number(m[1]) * 1000);
  const v = firstNum(cell);
  return v !== undefined ? Math.round(v) : undefined;
}

export default {
  benchmark: 'energyevals',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EnergyEvals (arXiv:${ARXIV}) HTML Tables 1 and A.5 through A.7, licensed under CC BY 4.0.`,
  headline:
    'Overall answer accuracy (%, scaled from 0 to 1) across 243 energy analytics tasks from Table 1, with market data, knowledge retrieval, and quantitative modeling accuracies from Tables A.5 through A.7 in parts and rubric, token, tool-call, and failure metrics in stats.',
  costPer: 'task',
  parts: {
    marketDataAcc: { name: 'Market Data Retrieval and Analysis', group: 'Capability Area' },
    knowledgeAcc: { name: 'Knowledge Retrieval and Interpretation', group: 'Capability Area' },
    quantAcc: { name: 'Quantitative Modeling and Decision Analytics', group: 'Capability Area' },
  },
  stats: {
    approach: {
      name: 'Approach Correctness',
      unit: 'score',
      better: 'higher',
      note: 'Mean rubric score on a 1 to 5 scale.',
    },
    sourceValidity: {
      name: 'Source Validity',
      unit: 'score',
      better: 'higher',
      note: 'Mean source citation validity rubric score on a 1 to 5 scale.',
    },
    avgTokens: { name: 'Mean Tokens per Task', unit: 'tokens', better: 'lower' },
    toolCalls: { name: 'Mean Tool Calls per Task', unit: 'count', better: 'lower' },
    failureRate: { name: 'Task Failure Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);

    const t1 = tables.find((t) => /Table 1\b/i.test(t.caption) && /Evaluation Metrics Across Models/i.test(t.caption));
    const ta5 = tables.find((t) => /Table A\.5\b/i.test(t.caption));
    const ta6 = tables.find((t) => /Table A\.6\b/i.test(t.caption));
    const ta7 = tables.find((t) => /Table A\.7\b/i.test(t.caption));
    if (!t1) throw new Error('energyevals: Table 1 not found');

    const partMap = new Map<string, Record<string, number>>();
    const loadPart = (tbl: typeof t1 | undefined, key: string) => {
      if (!tbl) return;
      for (const r of tbl.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const acc = parseValPm(r[1]).val;
        if (!raw || acc === undefined) continue;
        const rec = partMap.get(raw) ?? {};
        rec[key] = round(acc * 100, 1);
        partMap.set(raw, rec);
      }
    };
    loadPart(ta5, 'marketDataAcc');
    loadPart(ta6, 'knowledgeAcc');
    loadPart(ta7, 'quantAcc');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const acc = parseValPm(r[1]);
      if (acc.val === undefined) continue;
      const approach = parseValPm(r[2]).val;
      const sourceValidity = parseValPm(r[3]).val;
      const avgTokens = parseTokK(r[4]);
      const toolCalls = firstNum(r[5]);
      const cost = firstNum(r[6]);
      const failureRate = firstNum(r[7]);

      const metrics: Record<string, number> = { ...(partMap.get(raw) ?? {}) };
      if (approach !== undefined) metrics.approach = round(approach, 2);
      if (sourceValidity !== undefined) metrics.sourceValidity = round(sourceValidity, 2);
      if (avgTokens !== undefined) metrics.avgTokens = avgTokens;
      if (toolCalls !== undefined) metrics.toolCalls = round(toolCalls, 1);
      if (failureRate !== undefined) metrics.failureRate = round(failureRate, 1);

      const row: LeaderboardRow = {
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(acc.val * 100, 1),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        metrics,
      };
      if (acc.hw !== undefined) {
        row.low = round(Math.max(0, (acc.val - acc.hw) * 100), 1);
        row.high = round(Math.min(100, (acc.val + acc.hw) * 100), 1);
      }
      rows.push(row);
    }

    if (rows.length < 7) throw new Error(`energyevals: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
