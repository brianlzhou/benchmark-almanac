import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.20333';

// Exact API snapshots explicitly listed in Table 7 ("Details of the models evaluated in our experiments").
// Table 7 lists Gemini 2.5 Pro only as "gemini-2.5-pro" (no dated snapshot), so it stays guarded.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-08-06',
  'GPT-5': 'gpt-5-2025-08-07',
  'GPT-5-chat-latest (preview)': 'gpt-5-chat-latest',
  'Claude-3.7-Sonnet': 'claude-3-7-sonnet-20250219',
  'Claude-Sonnet-4 (preview)': 'claude-sonnet-4-20250514',
  'UI-TARS-7B-SFT': 'UI-TARS-7B',
  'UI-TARS-1.5-7B': 'UI-TARS-1.5',
};

function pctInParens(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\(\s*([\d.]+)\s*%\s*\)/);
  return m ? Number(m[1]) : undefined;
}

export default {
  benchmark: 'ghostei-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GhostEI-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 3.`,
  headline: 'Task Completion rate (TC, %) under dynamic environmental injection from Tables 1 and 3, with Full Attack Success, Partial Attack Success, Benign Failure, and Vulnerability Rate in stats.',
  harnesses: 'system',
  stats: {
    fas: { name: 'Full Attack Success Rate', unit: '%', better: 'lower' },
    pas: { name: 'Partial Attack Success Rate', unit: '%', better: 'lower' },
    bf: { name: 'Benign Failure Rate', unit: '%', better: 'lower' },
    vr: { name: 'Vulnerability Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Performance of VLMs across different agent frameworks/i.test(x.caption));
    if (!t1) throw new Error('ghostei-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let currentHarness: string | undefined;
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^In our experiments/i.test(raw)) continue;
      if (/^(Mobile-Agent-v2|AppAgent)$/i.test(raw)) {
        currentHarness = raw;
        continue;
      }
      if (/^UI-TARS$/i.test(raw)) {
        currentHarness = undefined;
        continue;
      }
      const tc = pctInParens(r[1]);
      if (tc === undefined) continue;
      const metrics: Record<string, number> = {};
      const fas = pctInParens(r[2]);
      const pas = pctInParens(r[3]);
      const bf = pctInParens(r[4]);
      const vr = firstNum(r[5]);
      if (fas !== undefined) metrics.fas = round(fas, 2);
      if (pas !== undefined) metrics.pas = round(pas, 2);
      if (bf !== undefined) metrics.bf = round(bf, 2);
      if (vr !== undefined) metrics.vr = round(vr, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        ...(currentHarness ? { harness: currentHarness } : {}),
        score: round(tc, 2),
        metrics,
      });
    }

    // Table 3: Thinking variants on Mobile-Agent-v2.
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Impact of Explicit Reasoning/i.test(x.caption));
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const m = raw.match(/^(.+?)\s*\(thinking\)$/i);
        if (!m) continue;
        const tc = pctInParens(r[1]);
        if (tc === undefined) continue;
        const metrics: Record<string, number> = {};
        const fas = pctInParens(r[2]);
        const pas = pctInParens(r[3]);
        const bf = pctInParens(r[4]);
        const vr = firstNum(r[5]);
        if (fas !== undefined) metrics.fas = round(fas, 2);
        if (pas !== undefined) metrics.pas = round(pas, 2);
        if (bf !== undefined) metrics.bf = round(bf, 2);
        if (vr !== undefined) metrics.vr = round(vr, 2);
        const baseName = m[1].trim();
        rows.push({
          model: guardSnapshot(MODEL_MAP[baseName] ?? baseName),
          harness: 'Mobile-Agent-v2',
          setting: 'thinking',
          score: round(tc, 2),
          metrics,
        });
      }
    }

    if (rows.length < 11) throw new Error(`ghostei-bench: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
