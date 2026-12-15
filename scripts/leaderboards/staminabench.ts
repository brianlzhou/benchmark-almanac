import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

// Paper Section 3 specifies Nemotron 3 Super (120B/12B), Qwen3.5-122B-A10B, and provider harnesses.
const MODEL_MAP: Record<string, string> = {
  'Nemotron Super': 'Nemotron 3 Super',
  'Qwen3.5-122B': 'Qwen3.5-122B-A10B',
};

const PROVIDER_HARNESS: Record<string, string> = {
  'Devstral 2': 'Mistral Vibe',
  'Devstral Small 2': 'Mistral Vibe',
  'Kimi K2.5': 'Kimi Code',
  'Qwen3-Coder-Next': 'QwenCode',
  'Qwen3.5-122B': 'QwenCode',
};

const HARNESS_COLS = ['OpenCode', 'mini-SWE-agent', 'OpenHands', 'Model Provider Agent'] as const;

const board: Leaderboard = {
  benchmark: 'staminabench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.19613',
  feed: 'https://arxiv.org/html/2606.19613',
  terms: 'Tables 2, 3, 6, and 10 from the StaminaBench paper (arXiv:2606.19613, CC BY 4.0).',
  headline: 'Average consecutive REST API modification turns passed at R = 2 retries across coding-agent harnesses.',
  harnesses: 'system',
  stats: {
    passRate: { name: '100-turn completion rate (R = 2)', unit: '%', better: 'higher' },
    turnsR0: { name: 'Average turns passed (R = 0)', unit: 'score', better: 'higher' },
    turnsR10: { name: 'Average turns passed (R = 10)', unit: 'score', better: 'higher' },
    passRateR10: { name: '100-turn completion rate (R = 10)', unit: '%', better: 'higher' },
    experimentCost: { name: 'Estimated 20-scenario API cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.19613');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /R\s*=\s*2/i.test(t.caption));
    if (!t3) throw new Error('StaminaBench Table 3 not found');
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /R\s*=\s*0/i.test(t.caption));
    const t6 = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /API cost/i.test(t.caption));
    const t10 = tables.find((t) => /Table\s+10\b/i.test(t.caption) && /R\s*=\s*10/i.test(t.caption));

    const indexByModel = (tbl: typeof t2) => {
      const m = new Map<string, string[]>();
      if (!tbl) return m;
      for (const r of tbl.rows) {
        const k = r[0]?.trim() ?? '';
        if (k && !isRefRow(k)) m.set(k, r);
      }
      return m;
    };
    const r0Map = indexByModel(t2);
    const costMap = indexByModel(t6);
    const r10Map = indexByModel(t10);

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      for (let hi = 0; hi < HARNESS_COLS.length; hi++) {
        const cell = r[hi + 1]?.trim() ?? '';
        const score = firstNum(cell);
        if (score === undefined) continue;
        const harness = hi === 3 ? (PROVIDER_HARNESS[raw] ?? 'Model Provider Agent') : HARNESS_COLS[hi];
        const passM = cell.match(/\(\s*(\d+(?:\.\d+)?)\s*%\s*\)/);
        const r0 = firstNum(r0Map.get(raw)?.[hi + 1]);
        const r10Cell = r10Map.get(raw)?.[hi + 1];
        const r10 = firstNum(r10Cell);
        const r10PassM = r10Cell?.match(/\(\s*(\d+(?:\.\d+)?)\s*%\s*\)/);
        const cost = firstNum(costMap.get(raw)?.[hi + 1]);
        const metrics: Record<string, number> = {};
        if (passM) metrics.passRate = Number(passM[1]);
        if (r0 !== undefined) metrics.turnsR0 = r0;
        if (r10 !== undefined) metrics.turnsR10 = r10;
        if (r10PassM) metrics.passRateR10 = Number(r10PassM[1]);
        if (cost !== undefined) metrics.experimentCost = cost;
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          harness,
          score,
          metrics,
        });
      }
    }
    return rows;
  },
};

export default board;
