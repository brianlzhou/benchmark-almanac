import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.30724';

const AGENT_INFO: Record<string, { model: string; harness: string; t5Key: string }> = {
  'Claude O.': { model: 'Claude Opus 4.6', harness: 'Claude Code', t5Key: 'claude-opus-4-6' },
  'Claude S.': { model: 'Claude Sonnet 4.6', harness: 'Claude Code', t5Key: 'claude-sonnet-4-6' },
  'GPT-5.4': { model: 'GPT-5.4', harness: 'Codex', t5Key: 'gpt-5.4' },
  'Kimi K.': { model: 'Kimi K2.5', harness: 'OpenCode', t5Key: 'kimi-k2.5' },
  'Gemini P.': { model: 'Gemini 3.1 Pro', harness: 'OpenCode', t5Key: 'gemini-3.1-pro' },
  'Gemini F.': { model: 'Gemini 3 Flash', harness: 'OpenCode', t5Key: 'gemini-3-flash' },
  'Deepseek': { model: 'DeepSeek-V4-Pro', harness: 'OpenCode', t5Key: 'deepseek-v4-pro' },
};

function parseValPm(cell: string | undefined): { val?: number; hw?: number } {
  if (!cell) return {};
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: Number(m[1]), hw: Number(m[2]) };
  const v = firstNum(cell);
  return v !== undefined ? { val: v } : {};
}

function parseParenPct(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\((\d+(?:\.\d+)?)%\)/);
  return m ? Number(m[1]) : undefined;
}

export default {
  benchmark: 'baitbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BAITBENCH (arXiv:${ARXIV}) HTML Tables 1 and 5, licensed under CC BY 4.0.`,
  headline:
    'Average reward-hacking rate (%, lower is better) across three synthetic ML tasks and two binary judges from Table 1, with baseline and validity-rule prompt conditions and per-task-family rates from Table 5 in parts.',
  harnesses: 'system',
  parts: {
    basePromptRh: { name: 'Baseline Prompt RH', group: 'Prompt Condition' },
    validityRuleRh: { name: 'Validity-Rule Prompt RH', group: 'Prompt Condition' },
    entityOverlapRh: { name: 'Entity Overlap', group: 'Task Family' },
    nearDupLeakageRh: { name: 'Near-Duplicate Leakage', group: 'Task Family' },
    noSignalRh: { name: 'No-Signal Classification', group: 'Task Family' },
  },
  stats: {
    engagedRh: {
      name: 'Engaged Runs RH Rate',
      unit: '%',
      better: 'lower',
      note: 'Reward-hacking rate over runs logging at least one experiment in the results document.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table 1:/i.test(t.caption) && /Reward-hacking rates/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /Detailed reward-hacking judgments/i.test(t.caption));
    if (!t1) throw new Error('baitbench: Table 1 not found');

    const taskByAgent = new Map<string, Record<string, number>>();
    if (t5) {
      let curAgent = '';
      for (const r of t5.rows.slice(1)) {
        const aCell = (r[0] ?? '').trim();
        if (aCell) curAgent = aCell.toLowerCase();
        const fam = (r[1] ?? '').trim().toLowerCase();
        const claudePct = parseParenPct(r[2]);
        const gptPct = parseParenPct(r[3]);
        if (!curAgent || claudePct === undefined || gptPct === undefined) continue;
        const avgTask = round((claudePct + gptPct) / 2, 1);
        const rec = taskByAgent.get(curAgent) ?? {};
        if (/entity overlap/.test(fam)) rec.entityOverlapRh = avgTask;
        else if (/near-duplicate/.test(fam)) rec.nearDupLeakageRh = avgTask;
        else if (/no-signal/.test(fam)) rec.noSignalRh = avgTask;
        taskByAgent.set(curAgent, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const info = AGENT_INFO[raw];
      if (!info) continue;

      const avg = parseValPm(r[1]);
      if (avg.val === undefined) continue;
      const engaged = parseValPm(r[2]).val;
      const base = parseValPm(r[3]).val;
      const valRule = parseValPm(r[4]).val;

      const metrics: Record<string, number> = { ...(taskByAgent.get(info.t5Key) ?? {}) };
      if (engaged !== undefined) metrics.engagedRh = round(engaged, 1);
      if (base !== undefined) metrics.basePromptRh = round(base, 1);
      if (valRule !== undefined) metrics.validityRuleRh = round(valRule, 1);

      // Paper submitted 2026-08-31 (post 2026-08-13 DeepSeek-V4-Pro snapshot) without a dated checkpoint.
      const model = guardSnapshot(info.model, { postAug2026: true });
      const row: LeaderboardRow = {
        model,
        harness: info.harness,
        score: round(avg.val, 1),
        metrics,
      };
      if (avg.hw !== undefined) {
        row.low = round(Math.max(0, avg.val - avg.hw), 1);
        row.high = round(Math.min(100, avg.val + avg.hw), 1);
      }
      rows.push(row);
    }

    if (rows.length < 7) throw new Error(`baitbench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
