import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.21482';

const MODEL_MAP: Record<string, string> = {
  'Codex CLI + GPT-5.5': 'GPT-5.5',
  'Claude Opus 4.7': 'Claude Opus 4.7',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'GLM 5.1': 'GLM-5.1',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'DeepSeek V4 Flash': 'DeepSeek-V4-Flash',
  'Qwen 3.6 Plus': 'Qwen 3.6 Plus',
  'MiniMax M2.7': 'MiniMax-M2.7',
  'Kimi K2.6': 'Kimi K2.6',
};

const HARNESS_MAP: Record<string, string> = {
  'codex-cli': 'Codex',
  'claude-code': 'Claude Code',
};

export default {
  benchmark: 'deepweb-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DeepWeb-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1, 3, and 4.`,
  headline:
    'Overall mean task score (%) across scored open-web research tasks from Table 1, with four capability-family scores in parts, task min/max and Table 4 budget metrics in stats, and agent harness from Table 3.',
  parts: {
    retrieval: { name: 'Retrieval', group: 'Capability Family' },
    derivation: { name: 'Derivation', group: 'Capability Family' },
    calibration: { name: 'Calibration', group: 'Capability Family' },
    reasoning: { name: 'Reasoning', group: 'Capability Family' },
  },
  stats: {
    minTask: { name: 'Minimum Task Score', unit: '%', better: 'higher' },
    maxTask: { name: 'Maximum Task Score', unit: '%', better: 'higher' },
    avgToolCalls: { name: 'Average Tool Calls', unit: 'count', better: 'lower' },
    avgChars: { name: 'Average Output Characters', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table 1\b/i.test(t.caption) && /DeepWeb-Bench/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /Per-model configuration/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\b/i.test(t.caption) && /Budget consumption/i.test(t.caption));
    if (!t1 || !t3 || !t4) throw new Error('deepweb-bench: required tables not found');

    const harnessByModel = new Map<string, string>();
    for (const r of t3.rows.slice(1)) {
      const m = (r[0] ?? '').trim();
      const mode = (r[2] ?? '').trim().toLowerCase();
      if (m && mode) harnessByModel.set(m, HARNESS_MAP[mode] ?? mode);
    }

    const budgetByModel = new Map<string, { calls?: number; chars?: number }>();
    for (const r of t4.rows.slice(1)) {
      const m = (r[0] ?? '').trim();
      if (!m) continue;
      budgetByModel.set(m, { calls: firstNum(r[1]), chars: firstNum(r[2]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^mean$/i.test(raw)) continue;

      const overall = firstNum(r[1]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const retrieval = firstNum(r[2]);
      const derivation = firstNum(r[3]);
      const calibration = firstNum(r[4]);
      const reasoning = firstNum(r[5]);
      const minTask = firstNum(r[6]);
      const maxTask = firstNum(r[7]);

      if (retrieval !== undefined) metrics.retrieval = round(retrieval, 2);
      if (derivation !== undefined) metrics.derivation = round(derivation, 2);
      if (calibration !== undefined) metrics.calibration = round(calibration, 2);
      if (reasoning !== undefined) metrics.reasoning = round(reasoning, 2);
      if (minTask !== undefined) metrics.minTask = round(minTask, 2);
      if (maxTask !== undefined) metrics.maxTask = round(maxTask, 2);

      const budget = budgetByModel.get(raw);
      if (budget?.calls !== undefined) metrics.avgToolCalls = round(budget.calls, 2);
      if (budget?.chars !== undefined) metrics.avgChars = Math.round(budget.chars);

      rows.push({
        model: MODEL_MAP[raw] ?? raw,
        harness: harnessByModel.get(raw),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`deepweb-bench: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
