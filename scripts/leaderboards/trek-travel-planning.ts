import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.26977';

// Exact model identities verified from Table 14 (Bedrock model identifiers from trek_models.json) and text.
const MODEL_MAP: Record<string, string> = {
  'GPT-5.6': 'GPT-5.6 Sol',
  'Kimi-K2.5': 'Kimi K2.5',
  'Kimi-K2-Thinking': 'Kimi K2 Thinking',
  'Gemma-4-31B': 'Gemma 4 31B',
  'Grok-4.3': 'Grok 4.3',
  'Mistral-Large-3': 'Mistral Large 3',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'Nova-2-Lite': 'Nova 2 Lite',
  'Llama-4-Maverick': 'Llama 4 Maverick',
  'Qwen3-Next-80B': 'Qwen3-Next-80B-A3B-Instruct',
  'Nova-Pro': 'Amazon Nova Pro',
};

function parseTokK(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*k/i);
  if (m) return Math.round(Number(m[1]) * 1000);
  const v = firstNum(cell);
  return v !== undefined ? Math.round(v) : undefined;
}

function parseCi(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

export default {
  benchmark: 'trek-travel-planning',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TREK (arXiv:${ARXIV}) HTML Tables 2, 14, and 16, licensed under CC BY 4.0.`,
  headline:
    'Feasible task-perfect rate (TP-feas, %) over the 533 feasible travel-planning tasks from Table 2 (with 95% confidence intervals from Table 16), with infeasible task-perfect and category correctness rates in parts and efficiency and token usage in stats.',
  parts: {
    tpInf: { name: 'Infeasible Task-Perfect (TP-inf)', group: 'Task-Perfect' },
    satisfaction: { name: 'Satisfaction', group: 'Correctness Category' },
    truthfulness: { name: 'Truthfulness', group: 'Correctness Category' },
    executability: { name: 'Executability', group: 'Correctness Category' },
  },
  stats: {
    efficiency: { name: 'Tool-Use Efficiency', unit: '%', better: 'higher' },
    ovrGeo: { name: 'Overall Composite (Geometric Mean)', unit: '%', better: 'higher' },
    providerTokens: { name: 'Mean Provider Tokens per Query', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table 2\./i.test(t.caption) && /Main results on TREK/i.test(t.caption));
    const t16 = tables.find((t) => /Table 16\./i.test(t.caption) && /Leaderboard robustness/i.test(t.caption));
    if (!t2) throw new Error('trek-travel-planning: Table 2 not found');

    const extraByModel = new Map<string, { ci?: [number, number]; ovrGeo?: number }>();
    if (t16) {
      for (const r of t16.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw) continue;
        extraByModel.set(raw, {
          ci: parseCi(r[2]),
          ovrGeo: firstNum(r[4]),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const tpFeas = firstNum(r[1]);
      if (tpFeas === undefined) continue;
      const tpInf = firstNum(r[2]);
      const sat = firstNum(r[3]);
      const tru = firstNum(r[4]);
      const exe = firstNum(r[5]);
      const eff = firstNum(r[7]);
      const tok = parseTokK(r[8]);

      const metrics: Record<string, number> = {};
      if (tpInf !== undefined) metrics.tpInf = round(tpInf, 1);
      if (sat !== undefined) metrics.satisfaction = round(sat, 1);
      if (tru !== undefined) metrics.truthfulness = round(tru, 1);
      if (exe !== undefined) metrics.executability = round(exe, 1);
      if (eff !== undefined) metrics.efficiency = round(eff, 1);
      if (tok !== undefined) metrics.providerTokens = tok;

      const extra = extraByModel.get(raw);
      if (extra?.ovrGeo !== undefined) metrics.ovrGeo = round(extra.ovrGeo, 1);

      const row: LeaderboardRow = {
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(tpFeas, 1),
        metrics,
      };
      if (extra?.ci) {
        row.low = round(extra.ci[0], 1);
        row.high = round(extra.ci[1], 1);
      }
      rows.push(row);
    }

    if (rows.length < 15) throw new Error(`trek-travel-planning: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
