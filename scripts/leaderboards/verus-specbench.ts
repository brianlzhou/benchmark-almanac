import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.26457';

const MODEL_MAP: Record<string, string> = {
  'gemini-3.1pro': 'Gemini 3.1 Pro',
  'gpt5.3-codex': 'GPT-5.3-Codex',
  'opus4.6': 'Claude Opus 4.6',
  'deepseek-v4pro': 'DeepSeek-V4-Pro',
  'glm-5.1': 'GLM-5.1',
  'kimi-k2.6': 'Kimi-K2.6',
};

const board: Leaderboard = {
  benchmark: 'verus-specbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 Pass@1 formal Rust specification verification rate (%, scaled from [0, 1]) across 581 Verus-SpecBench problems under a $2.50 cost cap, paired with compile-clean Pass@1 and pre/post soundness and completeness fractions.',
  stats: {
    costCap: { name: 'Cost cap', unit: 'usd', note: 'Maximum permitted spend per problem.' },
    maxSteps: { name: 'Maximum steps', unit: 'count', note: 'Step limit for the open-source group.' },
    pass1Comp: { name: 'Pass@1 (Compile-Clean)', unit: '%', better: 'higher' },
    preSound: { name: 'Pre-Soundness', unit: '%', better: 'higher' },
    preComplete: { name: 'Pre-Completeness', unit: '%', better: 'higher' },
    postComplete: { name: 'Post-Completeness', unit: '%', better: 'higher' },
    postSound: { name: 'Post-Soundness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('verus-specbench: Table 1 not found');

    let limits: { open: boolean; costCap: number; maxSteps?: number } | undefined;
    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (raw && r.slice(1).every((cell) => !cell)) {
        const group = raw.match(/^(Closed|Open)-source models; (?:max (\d+) steps, )?\$(\d+(?:\.\d+)?) cost cap$/i);
        limits = group ? {
          open: group[1].toLowerCase() === 'open',
          costCap: Number(group[3]),
          ...(group[2] ? { maxSteps: Number(group[2]) } : {}),
        } : undefined;
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const p1 = firstNum(r[1]);
      if (p1 === undefined) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['pass1Comp', 2], ['preSound', 3], ['preComplete', 4],
        ['postComplete', 5], ['postSound', 6],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = round(v * 100, 2);
      }

      if (limits) metrics.costCap = limits.costCap;
      if (limits?.maxSteps !== undefined) metrics.maxSteps = limits.maxSteps;
      out.push({
        ...(limits ? { open: limits.open } : {}),
        model,
        score: round(p1 * 100, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
