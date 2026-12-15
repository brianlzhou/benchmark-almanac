import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.14539';

export default {
  benchmark: 'fde-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FDE-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'FDE-Bench end-to-end Interact-Req case-macro delivery quality (%) across 49 customer engineering cases from Table 1 (reported 0 to 1 quality scaled to percent).',
  stats: {
    passAt3: { name: 'pass@3', unit: '%', better: 'higher' },
    passPow3: { name: 'pass^3', unit: '%', better: 'higher' },
    askF1: { name: 'Clarification Ask-F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Ask-F1/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('fde-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let curHarness = '';
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const sm = raw.match(/scaffold:\s*(.+)$/i);
      if (sm) { curHarness = sm[1].trim(); continue; }
      if (!raw || isRefRow(raw) || /native|vendor|specialist/i.test(raw) && firstNum(r[1]) === undefined) {
        if (firstNum(r[1]) === undefined) curHarness = '';
        continue;
      }
      const q = firstNum(r[1]);
      if (q === undefined) continue;
      let harness = curHarness;
      let model = raw;
      const pm = raw.match(/^([a-z0-9_-]+)\s*\+\s*(.+)$/i);
      if (pm) {
        harness = pm[1].trim();
        model = pm[2].trim();
      }
      const HARNESS_MAP: Record<string, string> = {
        kimi: 'Kimi Code',
        gemini: 'Gemini CLI',
        openhands: 'OpenHands',
        opencode: 'OpenCode',
        codex: 'Codex',
        'deepseek-harness': 'DeepSeek Harness',
      };
      if (harness) harness = HARNESS_MAP[harness.toLowerCase()] ?? harness;
      const metrics: Record<string, number> = {};
      const p3 = firstNum(r[3]); if (p3 !== undefined) metrics.passAt3 = round(p3, 2);
      const pp3 = firstNum(r[4]); if (pp3 !== undefined) metrics.passPow3 = round(pp3, 2);
      const af1 = firstNum(r[7]); if (af1 !== undefined) metrics.askF1 = round(af1, 2);
      rows.push({
        model: guardSnapshot(model),
        score: round(q <= 1 ? q * 100 : q, 2),
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`fde-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
