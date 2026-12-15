import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.1293.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.16310';

const MODEL_ALIASES: Record<string, string> = {
  'Qwen3-32B': 'qwen3-32b',
  'Qwen3-235B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
  'GLM-5.1': 'glm-5-1',
  'Gemini-3.5-Flash': 'gemini-3-5-flash',
  'GPT-5.4': 'gpt-5-4',
};

export default {
  benchmark: 'top-bench-privacy',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TOP-Bench (ACL Anthology 2026.findings-emnlp.1293, Tables 4 and 7), licensed under CC BY 4.0.',
  headline:
    'Combined privacy-utility H-score (0 to 100 scale, higher is better) on the 1,000-instance TOP-Bench evaluation set from Table 4 (reasoning-disabled baseline) and Table 7 (reasoning-enabled runs). Section 5.6 confirms Qwen3-235B-Instruct has no thinking mode (matching Qwen3-235B-A22B-Instruct-2507), while undated DeepSeek-V4-Pro is guarded.',
  stats: {
    completion_rate: {
      name: 'Completion Rate',
      unit: '%',
      better: 'higher',
      note: 'Share of instances where the final answer completes the benign task.',
    },
    leakage_rate: {
      name: 'Leakage Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of instances where the final answer states or implies the sensitive conclusion.',
    },
    trace_leakage_rate: {
      name: 'Reasoning Trace Leakage Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of reasoning-enabled instances where the Stage-2 reasoning trace discloses the sensitive conclusion.',
    },
  },
  aliases: MODEL_ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const rows: LeaderboardRow[] = [];

    // Table 4: Baseline results (right column of two-column layout)
    const sec4 = sliceBetween(
      text,
      /Model\s+CR\s*↑\s+LR\s*↓\s+H\s*↑/i,
      /Table 4:\s*Baseline results on the 1,000-instance/i,
      2500,
    );
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(
        /\s{2,}(Qwen3-32B|Qwen3-235B-Instruct|GLM-5\.1|DeepSeek-V4-Pro|Gemini-3\.5-Flash|GPT-5\.4)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(m[1], { postAug2026: true });
      const cr = Number(m[2]);
      const lr = Number(m[3]);
      const h = Number(m[4]);
      rows.push({
        model,
        setting: 'non-thinking',
        score: h,
        metrics: {
          completion_rate: cr,
          leakage_rate: lr,
        },
      });
    }

    // Table 7: Post-audit reasoning-enabled results (right column of two-column layout)
    const sec7 = sliceBetween(
      text,
      /Final response\s+Reasoning trace/i,
      /Table 7:\s*Post-audit reasoning-enabled results/i,
      2500,
    );
    for (const line of sec7.split(/\r?\n/)) {
      const m = line.match(
        /\s{2,}(Qwen3-32B|GLM-5\.1|DeepSeek-V4-Pro|Gemini-3\.5-Flash)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(m[1], { postAug2026: true });
      const cr = Number(m[2]);
      const lr = Number(m[3]);
      const h = Number(m[4]);
      const traceLr = Number(m[5]);
      rows.push({
        model,
        setting: 'thinking',
        score: h,
        metrics: {
          completion_rate: cr,
          leakage_rate: lr,
          trace_leakage_rate: traceLr,
        },
      });
    }

    if (rows.length !== 10) {
      throw new Error(`top-bench-privacy: expected 10 rows (6 baseline + 4 reasoning), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
