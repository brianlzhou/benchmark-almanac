import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.16381';

const HARNESS_MAP: Record<string, string> = {
  CC: 'Claude Code',
  Codex: 'Codex',
  DSH: 'DeepSeek Harness',
  'Ent. V': 'VENETA',
  ReAct: 'LangGraph ReAct',
};

function parseValCi(raw: string | undefined): { val: number; ci?: number } | undefined {
  if (!raw) return undefined;
  const m = raw.replace(/,/g, '').match(/(-?\d+(?:\.\d+)?)\s*(?:±\s*(\d+(?:\.\d+)?))?/);
  if (!m) return undefined;
  const val = Number(m[1]);
  if (!Number.isFinite(val)) return undefined;
  const ci = m[2] !== undefined ? Number(m[2]) : undefined;
  return { val, ci: ci !== undefined && Number.isFinite(ci) ? ci : undefined };
}

export default {
  benchmark: 'nika',
  static: 'paper',
  harnesses: 'system',
  reference: ['LangGraph ReAct'],
  aliases: { 'Qwen3-Coder-Next-FP8': 'qwen3-coder-next' },
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from NIKA (arXiv:${ARXIV}) HTML Tables 2 and 6, licensed under CC BY 4.0.`,
  headline: 'NIKA root-cause analysis (RCA) F1 score (%) across 85 emulated network troubleshooting tasks (3 trials each) from Table 6, with 95% bootstrap confidence intervals, per-trial cost and output tokens, and Pass, False Alarm, Detection, Localization, and efficiency stats from Tables 2 and 6.',
  stats: {
    passRate: { name: 'All-3-Trials Pass Rate', unit: '%', better: 'higher' },
    falseAlarm: { name: 'Healthy False Alarm Rate', unit: '%', better: 'lower' },
    detection: { name: 'Detection Accuracy', unit: '%', better: 'higher' },
    localization: { name: 'Localization F1', unit: '%', better: 'higher' },
    steps: { name: 'Steps per Trial', unit: 'count', better: 'lower' },
    toolCalls: { name: 'Tool Calls per Trial', unit: 'count', better: 'lower' },
    toolErrors: { name: 'Tool Errors per Trial', unit: 'count', better: 'lower' },
    inputTokens: { name: 'Input Tokens per Trial', unit: 'thousands', better: 'lower' },
    duration: { name: 'Time per Trial', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /best harness/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /Performance of all agents/i.test(x.caption));
    if (!t6) throw new Error('nika: Table 6 not found');

    const detLoc = new Map<string, { det?: number; loc?: number }>();
    for (const r of (t2?.rows ?? []).slice(1)) {
      const m = (r[0] ?? '').trim();
      const h = HARNESS_MAP[(r[1] ?? '').trim()] ?? (r[1] ?? '').trim();
      if (!m || !h) continue;
      const d = parseValCi(r[2])?.val;
      const l = parseValCi(r[3])?.val;
      if (d !== undefined || l !== undefined) detLoc.set(`${m.toLowerCase()}|${h}`, { det: d, loc: l });
    }

    const rows: LeaderboardRow[] = [];
    let curModel = '';
    for (const r of t6.rows.slice(2)) {
      const mCell = (r[0] ?? '').trim();
      const hCell = (r[1] ?? '').trim();
      if (mCell && !hCell) continue;
      if (mCell) curModel = mCell;
      if (!curModel || !hCell || isRefRow(curModel)) continue;
      const rca = parseValCi(r[2]);
      if (!rca) continue;
      const harness = HARNESS_MAP[hCell] ?? hCell;
      const metrics: Record<string, number> = {};
      const pass = parseValCi(r[3])?.val; if (pass !== undefined) metrics.passRate = round(pass, 1);
      const fa = firstNum(r[4]); if (fa !== undefined) metrics.falseAlarm = round(fa, 1);
      const steps = firstNum(r[5]); if (steps !== undefined) metrics.steps = round(steps, 1);
      const calls = firstNum(r[6]); if (calls !== undefined) metrics.toolCalls = round(calls, 1);
      const errs = firstNum(r[7]); if (errs !== undefined) metrics.toolErrors = round(errs, 2);
      const inK = firstNum(r[8]); if (inK !== undefined) metrics.inputTokens = round(inK, 1);
      const outK = firstNum(r[9]);
      const mins = firstNum(r[10]); if (mins !== undefined) metrics.duration = round(mins, 1);
      const usd = firstNum(r[11]);
      const dl = detLoc.get(`${curModel.toLowerCase()}|${harness}`);
      if (dl?.det !== undefined) metrics.detection = round(dl.det, 1);
      if (dl?.loc !== undefined) metrics.localization = round(dl.loc, 1);
      const low = rca.ci !== undefined && rca.ci > 0 ? round(Math.max(0, rca.val - rca.ci), 1) : undefined;
      const high = rca.ci !== undefined && rca.ci > 0 ? round(Math.min(100, rca.val + rca.ci), 1) : undefined;
      const modelName = /^DeepSeek-V4-Pro$/i.test(curModel)
        ? 'DeepSeek-V4-Pro (snapshot unspecified)'
        : guardSnapshot(curModel);
      rows.push({
        model: modelName,
        harness,
        score: round(rca.val, 1),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(usd !== undefined ? { cost: round(usd, 3) } : {}),
        ...(outK !== undefined ? { tokens: round(outK * 1000, 0) } : {}),
        trials: 3,
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`nika: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
