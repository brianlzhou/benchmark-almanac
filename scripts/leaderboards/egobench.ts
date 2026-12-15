import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.27820';

const board: Leaderboard = {
  benchmark: 'egobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 overall joint success rate (%) averaged across Easy, Hard, and Static interaction modes with the Qwen3.5-397B-A17B user simulator, paired with Table 2 difficulty breakdowns and Table 11 tool efficiency metrics.',
  parts: {
    easyJoint: { name: 'Easy Joint Success', unit: '%', better: 'higher' },
    hardJoint: { name: 'Hard Joint Success', unit: '%', better: 'higher' },
    staticJoint: { name: 'Static Joint Success', unit: '%', better: 'higher' },
  },
  stats: {
    gpt56LunaUserJoint: { name: 'Joint Success (GPT-5.6-luna User)', unit: '%', better: 'higher' },
    toolPrecision: { name: 'Tool Precision', unit: '%', better: 'higher' },
    toolF1: { name: 'Tool F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('egobench: Table 3 not found');
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    const t11 = tables.find((t) => /^Table\s*11\b/i.test(t.caption.trim()));

    const partsByModel = new Map<string, Record<string, number>>();
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const name = (r[1] ?? '').trim();
        const easyJoint = firstNum(r[5]);
        const hardJoint = firstNum(r[9]);
        const staticJoint = firstNum(r[13]);
        if (name && easyJoint !== undefined && hardJoint !== undefined && staticJoint !== undefined) {
          partsByModel.set(name.toLowerCase(), { easyJoint, hardJoint, staticJoint });
        }
      }
    }

    const effByModel = new Map<string, { toolPrecision?: number; toolF1?: number }>();
    if (t11) {
      for (const r of t11.rows.slice(1)) {
        const name = (r[0] ?? '').trim();
        const toolPrecision = firstNum(r[1]);
        const toolF1 = firstNum(r[2]);
        if (name && (toolPrecision !== undefined || toolF1 !== undefined)) {
          effByModel.set(name.toLowerCase(), { toolPrecision, toolF1 });
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const key = raw.toLowerCase();
      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = { ...(partsByModel.get(key) ?? {}) };
      const eff = effByModel.get(key);
      const luna = firstNum(r[2]);
      if (luna !== undefined) metrics.gpt56LunaUserJoint = luna;
      if (eff?.toolPrecision !== undefined) metrics.toolPrecision = eff.toolPrecision;
      if (eff?.toolF1 !== undefined) metrics.toolF1 = eff.toolF1;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
