import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.15949';

function signedNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/([+-])\s+(\d)/g, '$1$2').trim();
  const m = cleaned.match(/[+-]?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

// Table 8 confirms exact returned API IDs: google/gemini-3-flash-preview-20251217,
// openai/gpt-5-2025-08-07, anthropic/claude-4.5-haiku-20251001, x-ai/grok-4.3-20260430,
// and qwen/qwen3-235b-a22b-07-25 (no reasoning). DeepSeek Chat returned undated "deepseek-chat".
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^DeepSeek Chat$/i.test(s)) return 'DeepSeek Chat (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'finbalance',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FinBalance (arXiv:${ARXIV}) HTML Table 5, licensed under CC BY 4.0.`,
  headline: 'Exact balance-sheet accuracy (BS exact, %) across 480 standard records in the core split from Table 5, with reconciled accuracy, aggregation gap, and submitted entry ratio in stats.',
  aliases: {
    'Gemini 3 Flash': 'gemini-3-flash',
    'GPT-5': 'gpt-5',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'Grok-4.3': 'grok-4-3',
    'Qwen 3 235B': 'qwen3-235b-a22b-instruct-jul-2025',
  },
  stats: {
    bsRecon: { name: 'Reconciled Balance-Sheet Accuracy', unit: '%', better: 'higher' },
    aggGap: { name: 'Aggregation Gap', unit: '%', better: 'lower' },
    entryRatio: { name: 'Submitted Entry Ratio', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 5\b/i.test(x.caption) && /480 standard records/i.test(x.caption),
    );
    if (!t) throw new Error('finbalance: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const exact = signedNum(r[1]);
      if (exact === undefined) continue;

      const metrics: Record<string, number> = {};
      const recon = signedNum(r[2]);
      const gap = signedNum(r[3]);
      const ratio = signedNum(r[4]);
      if (recon !== undefined) metrics.bsRecon = round(recon * 100, 1);
      if (gap !== undefined) metrics.aggGap = round(gap * 100, 1);
      if (ratio !== undefined) metrics.entryRatio = round(ratio, 2);

      rows.push({
        model: normalizeModel(raw),
        score: round(exact * 100, 1),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`finbalance: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
