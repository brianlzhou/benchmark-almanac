import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.18693';

const MODEL_MAP: Record<string, string> = {
  'sonnet 4.5': 'Claude Sonnet 4.5',
  'gpt-5': 'GPT-5',
  'kimi k2.5': 'Kimi K2.5',
  'glm-5': 'GLM-5',
  'minimax m2.7': 'MiniMax M2.7',
  'qwen3.6 plus': 'Qwen3.6-Plus',
};

function parseScoreWithCi(cell: string | undefined): { score: number; low?: number; high?: number } | undefined {
  if (!cell) return undefined;
  const score = firstNum(cell);
  if (score === undefined) return undefined;
  const ciM = cell.match(/\[\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\]/);
  if (!ciM) return { score };
  const low = Number(ciM[1]);
  const high = Number(ciM[2]);
  return {
    score,
    ...(Number.isFinite(low) ? { low } : {}),
    ...(Number.isFinite(high) ? { high } : {}),
  };
}

const board: Leaderboard = {
  benchmark: 'skillgenbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 4 overall pass@3 (%) with 95% task-level bootstrap confidence intervals over 187 tasks across six LLM backbones and five skill-generation pipelines, paired with Table 2 Code Repo and Document task breakdowns.',
  harnesses: 'system',
  parts: {
    code: { name: 'Code Repo Pass@3', unit: '%', better: 'higher' },
    doc: { name: 'Document Pass@3', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));
    if (!t4) throw new Error('skillgenbench: Table 4 not found');
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));

    const t4Models = (t4.rows[0] ?? []).slice(1).map((s) => s.trim());
    const t2ByMethodModel = new Map<string, { code?: number; doc?: number }>();
    if (t2) {
      const mRow = t2.rows[0] ?? [];
      const modelCols: { name: string; ci: number }[] = [];
      for (let ci = 1; ci < mRow.length; ci += 2) {
        const mn = (mRow[ci] ?? '').trim();
        if (mn && !/^Avg\.?$/i.test(mn)) modelCols.push({ name: mn.toLowerCase(), ci });
      }
      for (const r of t2.rows.slice(2)) {
        const meth = (r[0] ?? '').trim().toLowerCase();
        if (!meth || /^no\s+skill$/i.test(meth)) continue;
        for (const { name, ci } of modelCols) {
          const code = firstNum(r[ci]);
          const doc = firstNum(r[ci + 1]);
          if (code !== undefined || doc !== undefined) {
            t2ByMethodModel.set(`${meth}||${name}`, { code, doc });
          }
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const harness = (r[0] ?? '').trim();
      if (!harness) continue;
      for (let i = 0; i < t4Models.length; i++) {
        const rawM = t4Models[i];
        if (!rawM) continue;
        const parsed = parseScoreWithCi(r[1 + i]);
        if (!parsed) continue;
        const model = MODEL_MAP[rawM.toLowerCase()] ?? rawM;
        const parts = t2ByMethodModel.get(`${harness.toLowerCase()}||${rawM.toLowerCase()}`);
        const metrics: Record<string, number> = {};
        if (parts?.code !== undefined) metrics.code = parts.code;
        if (parts?.doc !== undefined) metrics.doc = parts.doc;

        out.push({
          model,
          harness,
          score: parsed.score,
          ...(parsed.low !== undefined ? { low: parsed.low } : {}),
          ...(parsed.high !== undefined ? { high: parsed.high } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    return out;
  },
};

export default board;
