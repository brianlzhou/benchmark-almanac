import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.20531';

// References explicitly identify qwen3.6-35b as Qwen3.6-35B-A3B.
// arXiv v2 is dated 2026-08-31 (post 2026-08-13 DeepSeek-V4-Pro snapshot) without a pinned snapshot, so deepseek-v4-pro is guarded.
const MODEL_MAP: Record<string, string> = {
  'qwen3.6-35b': 'Qwen3.6-35B-A3B',
  'gemma4-31b': 'Gemma 4 31B IT',
  'gemma4-e4b': 'Gemma 4 E4B',
  'gemma4-e2b': 'Gemma 4 E2B',
  'ministral3-3b': 'Ministral 3 3B Instruct',
};

function parseTokensK(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const v = firstNum(raw);
  if (v === undefined) return undefined;
  return /k\b/i.test(raw) ? round(v * 1000, 0) : round(v, 0);
}

function parseCi(raw: string | undefined): { score?: number; low?: number; high?: number } {
  if (!raw) return {};
  const m = raw.match(/(\d+(?:\.\d+)?)\s*\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]/);
  if (m) return { score: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
  const s = firstNum(raw);
  return s !== undefined ? { score: s } : {};
}

export default {
  benchmark: 'dynamicmcpbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DynamicMCPBench (arXiv:${ARXIV}) HTML Tables 1, 8, and 10, licensed under CC BY 4.0.`,
  stats: {
    pass1: { name: 'Single-Attempt Pass Rate (p@1)', unit: '%', better: 'higher' },
    lofoPass3: { name: 'Leave-Own-Family-Out pass^3', unit: '%', better: 'higher' },
    promptTokens: { name: 'Mean Prompt Tokens per Attempt', unit: 'tokens', better: 'lower' },
    completionTokens: { name: 'Mean Completion Tokens per Attempt', unit: 'tokens', better: 'lower' },
    calls: { name: 'Mean Tool/Model Calls per Attempt', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Full leaderboard/i.test(x.caption),
    );
    if (!t1) throw new Error('dynamicmcpbench: Table 1 not found');
    const t8 = tables.find(
      (x) => /Table 8\b/i.test(x.caption) && /single-attempt accuracy/i.test(x.caption),
    );
    const t10 = tables.find(
      (x) => /Table 10\b/i.test(x.caption) && /Leave-own-family-out/i.test(x.caption),
    );

    const t8Map = new Map<
      string,
      { pass1?: number; promptTokens?: number; completionTokens?: number; calls?: number }
    >();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        t8Map.set(key, {
          pass1: firstNum(r[3]),
          promptTokens: parseTokensK(r[4]),
          completionTokens: parseTokensK(r[5]),
          calls: firstNum(r[6]),
        });
      }
    }

    const lofoMap = new Map<string, number>();
    if (t10) {
      for (const r of t10.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const v = firstNum(r[2]);
        if (key && v !== undefined) lofoMap.set(key, v);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const rawCell = (r[0] ?? '').trim();
      const raw = rawCell.split(/\s+/)[0] ?? '';
      if (!raw || isRefRow(raw)) continue;
      const grp = (r[1] ?? '').trim().toLowerCase();
      const ci = parseCi(r[2]);
      if (ci.score === undefined) continue;

      const key = raw.toLowerCase();
      const mapped = MODEL_MAP[key] ?? raw;
      const model = guardSnapshot(mapped, { postAug2026: true });

      const metrics: Record<string, number> = {};
      const s8 = t8Map.get(key);
      if (s8?.pass1 !== undefined) metrics.pass1 = round(s8.pass1, 2);
      const lofo = lofoMap.get(key);
      if (lofo !== undefined) metrics.lofoPass3 = round(lofo, 2);
      if (s8?.promptTokens !== undefined) metrics.promptTokens = s8.promptTokens;
      if (s8?.completionTokens !== undefined) metrics.completionTokens = s8.completionTokens;
      if (s8?.calls !== undefined) metrics.calls = round(s8.calls, 2);

      const row: LeaderboardRow = {
        model,
        score: round(ci.score, 2),
        trials: 3,
      };
      if (ci.low !== undefined && ci.high !== undefined) {
        row.low = round(ci.low, 2);
        row.high = round(ci.high, 2);
      }
      if (grp === 'local') row.open = true;
      if (Object.keys(metrics).length) row.metrics = metrics;
      rows.push(row);
    }

    if (rows.length < 24) throw new Error(`dynamicmcpbench: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
