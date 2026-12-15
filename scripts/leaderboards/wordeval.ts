import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.10475';

export default {
  benchmark: 'wordeval',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WordEval (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'WordEval overall case-level pass rate (%) across 546 atomic and 96 compositional Word editing tasks from Table 3.',
  parts: {
    atomic: 'Atomic case pass rate',
    compositional: 'Compositional case pass rate',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Atomic/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('wordeval: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;
      let harness: string | undefined;
      let model = raw;
      let setting: string | undefined;
      const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (m) {
        harness = m[1].trim();
        const inner = m[2].split(',').map((x) => x.trim());
        model = inner[0] ?? raw;
        if (inner[1]) setting = inner[1];
      }
      if (/^Opus\s+[\d.]+$/i.test(model)) model = `Claude ${model}`;
      else if (/^Sonnet\s+[\d.]+$/i.test(model)) model = `Claude ${model}`;
      else if (/^K3$/i.test(model)) model = 'Kimi K3';
      else if (/^GPT-5\.6$/i.test(model)) model = 'gpt-5.6-sol';
      const metrics: Record<string, number> = {};
      const at = firstNum(r[1]); if (at !== undefined) metrics.atomic = round(at, 1);
      const co = firstNum(r[3]); if (co !== undefined) metrics.compositional = round(co, 1);
      rows.push({
        model: guardSnapshot(model),
        score: round(overall, 1),
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`wordeval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
