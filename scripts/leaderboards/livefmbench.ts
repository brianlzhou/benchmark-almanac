import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.01394';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Kimi-K2-0905': 'kimi-k2-sep-2025',
  'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
  'DeepSeek-V3.1-Terminus': 'deepseek-v3-1-terminus',
  'DeepSeek-V3.2': 'deepseek-v3-2',
  'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
  'GLM-4.6-355B-A32B': 'glm-4-6',
  'Qwen3-235B-A22B-Instruct-2507': 'qwen3-235b-a22b-instruct-jul-2025',
  'Llama3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  'Qwen3-32B': 'qwen3-32b',
  'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
  'Qwen3-235B-A22B-Thinking-2507': 'qwen3-235b-a22b-thinking-jul-2025',
};

function normName(raw: string): string {
  return raw.replace(/^DeepSeeek-/i, 'DeepSeek-').trim();
}

export default {
  benchmark: 'livefmbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from LiveFMBench (arXiv:2605.01394, Tables 1 and 2), licensed under CC BY 4.0.',
  parts: {
    pre2025_p1: { name: 'Pre-2025 Pass@1', group: 'Pre-2025 (After Faithfulness)', unit: '%', better: 'higher' },
    pre2025_p5: { name: 'Pre-2025 Pass@5', group: 'Pre-2025 (After Faithfulness)', unit: '%', better: 'higher' },
    pre2025_p32: { name: 'Pre-2025 Pass@32', group: 'Pre-2025 (After Faithfulness)', unit: '%', better: 'higher' },
    y2025_p1: { name: '2025 Pass@1', group: '2025 (After Faithfulness)', unit: '%', better: 'higher' },
    y2025_p5: { name: '2025 Pass@5', group: '2025 (After Faithfulness)', unit: '%', better: 'higher' },
    y2025_p32: { name: '2025 Pass@32', group: '2025 (After Faithfulness)', unit: '%', better: 'higher' },
  },
  stats: {
    unfaithful_pre2025: { name: 'Unfaithful Rate (Pre-2025)', unit: '%', better: 'lower' },
    unfaithful_2025: { name: 'Unfaithful Rate (2025)', unit: '%', better: 'lower' },
  },
  headline:
    'Plain mean of verified Pass@1 (%) after faithfulness checks across LiveFMBench-Pre2025 and LiveFMBench-2025 under direct prompting from Table 1 of arXiv:2605.01394, paired with unfaithful rates from Table 2. Higher is better.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (t) =>
        /Table 1\s*\.\s*RQ1\./i.test(t.caption) &&
        t.rows.some((r) => /Kimi-K2-0905/i.test(r[0] ?? '')),
    );
    const t2 = tables.find(
      (t) =>
        /Table 2\s*\.\s*RQ1\.\s*Unfaithful Rate/i.test(t.caption) &&
        t.rows.some((r) => /Kimi-K2-0905/i.test(r[0] ?? '')),
    );
    if (!t1 || !t2) throw new Error('livefmbench: Tables 1 or 2 not found');

    const unfaithful = new Map<string, { pre: number; y25: number }>();
    for (const r of t2.rows) {
      const name = normName(r[0] ?? '');
      const mode = (r[1] ?? '').trim();
      if (!name || !/^(Non-thinking|Thinking)$/i.test(mode)) continue;
      const pre = firstNum(r[3]);
      const y25 = firstNum(r[4]);
      if (pre !== undefined && y25 !== undefined) {
        unfaithful.set(`${name}\u0000${mode}`, { pre, y25 });
      }
    }

    const rows: LeaderboardRow[] = [];
    let avgSeen = 0;
    for (const r of t1.rows) {
      const raw = normName(r[0] ?? '');
      if (!raw || /^(LLM|LiveFMBench|Pass@)/i.test(raw)) continue;
      if (/^Average$/i.test(raw)) {
        avgSeen++;
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 18) continue;
      const setting = avgSeen === 0 ? 'Non-thinking' : 'Thinking';
      const preP1After = nums[1];
      const preP5After = nums[4];
      const preP32After = nums[7];
      const y25P1After = nums[10];
      const y25P5After = nums[13];
      const y25P32After = nums[16];

      const metrics: Record<string, number> = {
        pre2025_p1: preP1After,
        pre2025_p5: preP5After,
        pre2025_p32: preP32After,
        y2025_p1: y25P1After,
        y2025_p5: y25P5After,
        y2025_p32: y25P32After,
      };
      const uf = unfaithful.get(`${raw}\u0000${setting}`);
      if (uf) {
        metrics.unfaithful_pre2025 = uf.pre;
        metrics.unfaithful_2025 = uf.y25;
      }

      rows.push({
        model: raw,
        setting,
        score: round((preP1After + y25P1After) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 15) {
      throw new Error(`livefmbench: expected 15 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
