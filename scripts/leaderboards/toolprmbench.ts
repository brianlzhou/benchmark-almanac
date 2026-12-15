import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.12294';

const MODEL_MAP: Record<string, string> = {
  'Claude-4.5-haiku': 'Claude Haiku 4.5',
  'LLaMA-3-8B-Instruct': 'Llama-3-8B-Instruct',
  'LLaMA-3-70B-Instruct': 'Llama-3-70B-Instruct',
};

export default {
  benchmark: 'toolprmbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ToolPRMBench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 2.`,
  headline: 'ToolPRMBench average step-level tool-action judgment accuracy (%) across GTA, ToolTalk, BFCL, and ToolSandbox subsets from Table 2.',
  parts: {
    gta: 'GTA',
    toolTalk: 'ToolTalk',
    bfcl: 'BFCL',
    toolSandbox: 'ToolSandbox',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /ToolPRMBench/i.test(x.caption));
    if (!t) throw new Error('toolprmbench: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let openGroup = false;
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/(?:LLMs|PRMs)$/i.test(raw)) {
        openGroup = raw === 'Open-Source LLMs';
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const gta = firstNum(r[1]); if (gta !== undefined) metrics.gta = round(gta, 1);
      const tt = firstNum(r[2]); if (tt !== undefined) metrics.toolTalk = round(tt, 1);
      const bf = firstNum(r[3]); if (bf !== undefined) metrics.bfcl = round(bf, 1);
      const ts = firstNum(r[4]); if (ts !== undefined) metrics.toolSandbox = round(ts, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 1),
        ...(openGroup ? { open: true } : {}),
        metrics,
      });
    }
    if (rows.length < 16) throw new Error(`toolprmbench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
