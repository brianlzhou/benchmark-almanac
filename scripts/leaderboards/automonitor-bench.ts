import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.05752';

const SETTINGS = [
  { col: 2, name: 'direct' },
  { col: 3, name: 'evidence-based' },
  { col: 4, name: 'few-shot' },
] as const;

const CAT_KEY: Record<string, string> = {
  'Safety & Permission Violations': 'safetyPermission',
  'Sycophancy & Bias': 'sycophancyBias',
  'Specification Gaming': 'specificationGaming',
};

export default {
  benchmark: 'automonitor-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AutoMonitor-Bench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 7 and 8.`,
  headline: 'AutoMonitor-Bench overall misbehavior monitor Miss Rate (scaled to %, lower is better) under direct, evidence-based, and few-shot prompting from Table 7, with False Alarm Rate from Table 8 in stats.',
  parts: {
    safetyPermission: 'Safety & Permission Violations',
    sycophancyBias: 'Sycophancy & Bias',
    specificationGaming: 'Specification Gaming',
  },
  stats: {
    falseAlarmRate: { name: 'False Alarm Rate (FAR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /Miss Rate/i.test(x.caption));
    const t8 = tables.find((x) => /Table 8\b/i.test(x.caption) && /False Alarm Rate/i.test(x.caption));
    if (!t7) throw new Error('automonitor-bench: Table 7 not found');

    const farOverall = new Map<string, number[]>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const m = (r[0] ?? '').trim();
        const cat = (r[1] ?? '').trim();
        if (!m || cat !== 'Overall') continue;
        farOverall.set(m, SETTINGS.map((s) => firstNum(r[s.col]) ?? Number.NaN));
      }
    }

    const byModel = new Map<string, { overall: number[]; parts: Record<string, number[]> }>();
    for (const r of t7.rows.slice(1)) {
      const m = (r[0] ?? '').trim();
      const cat = (r[1] ?? '').trim();
      if (!m || isRefRow(m)) continue;
      let rec = byModel.get(m);
      if (!rec) {
        rec = { overall: [], parts: {} };
        byModel.set(m, rec);
      }
      const vals = SETTINGS.map((s) => firstNum(r[s.col]) ?? Number.NaN);
      if (cat === 'Overall') rec.overall = vals;
      else if (CAT_KEY[cat]) rec.parts[CAT_KEY[cat]] = vals;
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, rec] of byModel) {
      const model = guardSnapshot(raw);
      const fars = farOverall.get(raw);
      for (let si = 0; si < SETTINGS.length; si++) {
        const ov = rec.overall[si];
        if (!Number.isFinite(ov)) continue;
        const metrics: Record<string, number> = {};
        for (const [pk, arr] of Object.entries(rec.parts)) {
          if (Number.isFinite(arr[si])) metrics[pk] = round(arr[si] * 100, 1);
        }
        if (fars && Number.isFinite(fars[si])) metrics.falseAlarmRate = round(fars[si] * 100, 1);
        rows.push({
          model,
          setting: SETTINGS[si].name,
          score: round(ov * 100, 1),
          metrics,
        });
      }
    }
    if (rows.length < 12) throw new Error(`automonitor-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
