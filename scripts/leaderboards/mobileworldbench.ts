import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.14014';

const MODEL_MAP: Record<string, string> = {
  'Intern-VL3-78B': 'InternVL3-78B',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro (GA)',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5-20250929',
  'Claude-Sonnet-4': 'claude-sonnet-4-20250514',
  'GPT-4o': 'gpt-4o-2024-08-06',
};

export default {
  benchmark: 'mobileworldbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MobileWorldBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 1, 2, and 7.`,
  headline: 'MobileWorldBench Next-State-QA accuracy on the full test set (Acc-Full, %, without ground-truth next-state image) from Table 2, with TestMini subset accuracy in parts, Next-State-Generation overall score (0 to 15) from Table 1 in stats, and closed-source checkpoints from Table 7.',
  parts: {
    testMini: 'Next-State-QA TestMini (500 samples)',
  },
  stats: {
    nextStateGen: { name: 'Next-State Generation Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Next-State-Generation/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Next-State-QA/i.test(x.caption));
    if (!t2) throw new Error('mobileworldbench: Table 2 not found');

    const versions = tables.find((x) => /^Table 7\b/.test(x.caption) && x.rows[0]?.[2] === 'License');
    const licenses = new Map(versions?.rows.slice(1).map((r) => [r[0], r[2]]));

    const genMap = new Map<string, number>();
    if (t1) {
      let inWithoutGt = false;
      for (const r of t1.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (/^Without GT Next State Image$/i.test(raw)) { inWithoutGt = true; continue; }
        if (/^With GT Next State Image$/i.test(raw)) { inWithoutGt = false; continue; }
        if (!inWithoutGt || !raw || /^Δ/i.test(raw)) continue;
        const ov = firstNum(r[8]);
        if (ov !== undefined) genMap.set(raw, round(ov, 2));
      }
    }

    const rows: LeaderboardRow[] = [];
    let inWithoutGt = false;
    let lastBase = '';
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/^Without GT Next State Image$/i.test(raw)) { inWithoutGt = true; continue; }
      if (/^With GT Next State Image$/i.test(raw)) { inWithoutGt = false; continue; }
      if (!inWithoutGt || !raw || isRefRow(raw) || /^Δ/i.test(raw)) continue;
      const accFull = firstNum(r[1]), accMini = firstNum(r[2]);
      if (accFull === undefined) continue;
      let model: string;
      if (/^\+SFT/i.test(raw)) {
        model = `${lastBase} + MobileWorld SFT`;
      } else {
        lastBase = raw;
        model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      }
      const metrics: Record<string, number> = {};
      if (accMini !== undefined) metrics.testMini = round(accMini, 1);
      const gen = genMap.get(raw);
      if (gen !== undefined) metrics.nextStateGen = gen;
      const license = licenses.get(raw);
      rows.push({
        model,
        ...(license ? { license } : {}),
        score: round(accFull, 1),
        metrics,
      });
    }
    if (rows.length !== 9) throw new Error(`mobileworldbench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
