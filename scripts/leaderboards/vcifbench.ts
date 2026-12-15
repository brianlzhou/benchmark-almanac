import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.04588';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Gemini-3-Pro': 'gemini-3-pro',
  'GPT-5.4': 'gpt-5-4',
  'Gemini-3-Flash': 'gemini-3-flash',
  'MiniCPM-o-4.5': 'minicpm-o-4-5',
  'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
  'InternVL3.5-14B': 'internvl3-5-14b',
  'MiMo-VL-7B-RL': 'mimo-vl-7b-rl',
  'InternVL3.5-8B': 'internvl3-5-8b',
};

export default {
  benchmark: 'vcifbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from VCIFBench (arXiv:2606.04588, Table 1), licensed under CC BY 4.0.',
  parts: {
    cpr: { name: 'Constraint-Level Pass Rate (CPR)', group: 'Overall', unit: '%', better: 'higher' },
    fmt: { name: 'Format CPR', group: 'Constraint Types', unit: '%', better: 'higher' },
    cont: { name: 'Content CPR', group: 'Constraint Types', unit: '%', better: 'higher' },
    sty: { name: 'Style CPR', group: 'Constraint Types', unit: '%', better: 'higher' },
    str: { name: 'Structure CPR', group: 'Constraint Types', unit: '%', better: 'higher' },
  },
  stats: {
    visualInputTokens: { name: 'Visual input tokens', unit: 'tokens', note: 'Table 4 at the main 1080p cap and 0.5 fps.' },
    words: { name: 'Words', unit: 'count', note: 'Table 4 at the main 1080p cap and 0.5 fps.' },
    near: { name: 'Near-Pass Rate (1 Violation)', unit: '%', better: 'higher' },
    viol: { name: 'Average Violations per Instruction', unit: 'count', better: 'lower' },
  },
  headline:
    'Instruction-level Pass Rate (IPR, %) on VCIFBench Base-306 from Table 1 of arXiv:2606.04588, with Constraint-Level Pass Rate (CPR) and per-category CPR in parts. Higher is better. Bare Qwen3-VL-30B-A3B and Qwen3-VL-8B rows lack Instruct/Thinking tags and remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:\s*Base-306 main results/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Gemini-3-Pro'),
    );
    if (!tbl) throw new Error('vcifbench: Table 1 not found');

    const budget = tables.find((t) => /^Table 4:\s*Qwen3-VL-8B visual-budget ablation on Base-306/i.test(t.caption));
    if (budget?.rows[0]?.join('|') !== 'Setting|IPR|CPR|Content|Tokens|Words') throw new Error('VCIFBench Table 4 changed');
    const matches = budget.rows.filter((r) => r[0] === '1080p, 0.5 fps');
    if (matches.length !== 1) throw new Error('VCIFBench missing main budget');
    const main = matches[0];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === 'Model' || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [ipr, cpr, fmt, cont, sty, str, near, viol] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      const budgetMetrics: Record<string, number> = {};
      if (raw === 'Qwen3-VL-8B') {
        if (Number(main[1]) !== ipr || Number(main[2]) !== cpr || Number(main[3]) !== cont ||
            !/^\d+$/.test(main[4]) || !/^\d+(\.\d+)?$/.test(main[5])) throw new Error('VCIFBench main setting mismatch');
        budgetMetrics.visualInputTokens = Number(main[4]);
        budgetMetrics.words = Number(main[5]);
      }
      rows.push({
        model,
        score: ipr,
        metrics: { cpr, fmt, cont, sty, str, near, viol, ...budgetMetrics },
      });
    }
    if (rows.length !== 10) throw new Error(`vcifbench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
