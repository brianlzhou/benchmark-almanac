import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.20235';

// Paper v2 is dated Oct 13, 2026 (post-Aug 2026), so undated DeepSeek-v4-Pro is guarded via
// { postAug2026: true } and undated Qwen3.8-Max is guarded because catalog has qwen3-8-max-0902.
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3\.8-Max$/i.test(s)) return 'Qwen3.8-Max (snapshot unspecified)';
  return guardSnapshot(s, { postAug2026: true });
}

export default {
  benchmark: 'scholarquest',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ScholarQuest (arXiv:${ARXIV}) HTML Table 10 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall Recall@All (%) on ScholarQuest-100 under the shared 15-round academic search harness from Table 10, with Recall@50, average tool calls, citation-expansion share, and unique candidate pool size in stats.',
  aliases: {
    'GLM-5.3': 'glm-5-3',
    'Kimi-K2.5': 'kimi-k2-5',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'GPT-5.6-Sol': 'gpt-5-6-sol',
  },
  stats: {
    recall50: { name: 'Recall@50', unit: '%', better: 'higher' },
    calls: { name: 'Average Tool Calls', unit: 'count', better: 'lower' },
    expandPct: { name: 'Citation Expansion Call Share', unit: '%' },
    candidates: { name: 'Unique Candidate Pool Size', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 10\b/i.test(x.caption) && /ScholarQuest-100/i.test(x.caption),
    );
    if (!t) throw new Error('scholarquest: Table 10 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const rAll = firstNum(r[4]);
      if (rAll === undefined) continue;

      const metrics: Record<string, number> = {};
      const calls = firstNum(r[1]);
      const expand = firstNum(r[2]);
      const cand = firstNum(r[3]);
      const r50 = firstNum(r[5]);
      if (r50 !== undefined) metrics.recall50 = round(r50 * 100, 1);
      if (calls !== undefined) metrics.calls = round(calls, 1);
      if (expand !== undefined) metrics.expandPct = round(expand, 1);
      if (cand !== undefined) metrics.candidates = round(cand, 0);

      rows.push({
        model: normalizeModel(raw),
        setting: 'ScholarQuest-100',
        score: round(rAll * 100, 1),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`scholarquest: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
