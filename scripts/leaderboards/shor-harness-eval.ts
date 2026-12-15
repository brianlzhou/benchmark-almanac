import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.22505';

// arXiv v3 is dated 2026-10-06 (post 2026-08-13 DeepSeek-V4-Pro snapshot) with no pinned snapshot,
// so DeepSeek-V4-Pro is guarded via postAug2026: true.
const MODEL_MAP: Record<string, string> = {
  'Haiku 4.5': 'Claude Haiku 4.5',
  'Sonnet 4.6': 'Claude Sonnet 4.6',
};

const HARNESS_MAP: Record<string, string> = {
  'Gemini-CLI': 'Gemini CLI',
  'mini-swe-agent': 'mini-SWE-agent',
  'OpenHands-CLI': 'OpenHands',
};

export default {
  benchmark: 'shor-harness-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SHOR (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY-NC-ND 4.0.`,
  headline:
    'Average Acc@1 priority-ranking accuracy (%, scaled from 0 to 1) across GAIA, Spider 2.0-lite, SWE-bench Verified, and tau2-Bench from Table 2, with per-domain Acc@1 in parts and NDCG scores in stats.',
  harnesses: 'system',
  parts: {
    gaia: { name: 'GAIA Acc@1', group: 'Domain' },
    spider2Lite: { name: 'Spider 2.0-lite Acc@1', group: 'Domain' },
    sweVerified: { name: 'SWE-bench Verified Acc@1', group: 'Domain' },
    tau2Bench: { name: 'tau2-Bench Acc@1', group: 'Domain' },
  },
  stats: {
    avgNdcg: { name: 'Average NDCG', unit: 'score', better: 'higher' },
    gaiaNdcg: { name: 'GAIA NDCG', unit: 'score', better: 'higher' },
    spider2Ndcg: { name: 'Spider 2.0-lite NDCG', unit: 'score', better: 'higher' },
    sweNdcg: { name: 'SWE-bench Verified NDCG', unit: 'score', better: 'higher' },
    tau2Ndcg: { name: 'tau2-Bench NDCG', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /priority ranking/i.test(x.caption),
    );
    if (!t2) throw new Error('shor-harness-eval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const hRaw = (r[0] ?? '').trim();
      const mRaw = (r[1] ?? '').trim();
      if (!hRaw || !mRaw || isRefRow(hRaw) || isRefRow(mRaw)) continue;

      const gaiaAcc = firstNum(r[2]);
      const gaiaNdcg = firstNum(r[3]);
      const spAcc = firstNum(r[4]);
      const spNdcg = firstNum(r[5]);
      const sweAcc = firstNum(r[6]);
      const sweNdcg = firstNum(r[7]);
      const tauAcc = firstNum(r[8]);
      const tauNdcg = firstNum(r[9]);
      const avgAcc = firstNum(r[10]);
      const avgNdcg = firstNum(r[11]);
      if (avgAcc === undefined) continue;

      const harness = HARNESS_MAP[hRaw] ?? hRaw;
      const model = guardSnapshot(MODEL_MAP[mRaw] ?? mRaw, { postAug2026: true });

      const metrics: Record<string, number> = {};
      if (gaiaAcc !== undefined) metrics.gaia = round(gaiaAcc * 100, 2);
      if (spAcc !== undefined) metrics.spider2Lite = round(spAcc * 100, 2);
      if (sweAcc !== undefined) metrics.sweVerified = round(sweAcc * 100, 2);
      if (tauAcc !== undefined) metrics.tau2Bench = round(tauAcc * 100, 2);
      if (avgNdcg !== undefined) metrics.avgNdcg = round(avgNdcg, 3);
      if (gaiaNdcg !== undefined) metrics.gaiaNdcg = round(gaiaNdcg, 3);
      if (spNdcg !== undefined) metrics.spider2Ndcg = round(spNdcg, 3);
      if (sweNdcg !== undefined) metrics.sweNdcg = round(sweNdcg, 3);
      if (tauNdcg !== undefined) metrics.tau2Ndcg = round(tauNdcg, 3);

      rows.push({
        model,
        harness,
        score: round(avgAcc * 100, 2),
        metrics,
      });
    }

    if (rows.length < 12) throw new Error(`shor-harness-eval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
