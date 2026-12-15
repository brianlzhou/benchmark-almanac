// WhatIfBench evaluates open-domain counterfactual causal reasoning across STEM, Humanities and Social Sciences (HSS), and Hybrid questions.
// Table 2 reports Process Metric (PM), Rubric Metric (RM), and Final score ((Overall PM + Overall RM) / 2) for six frontier LLMs.
// Table 8 reports the same metrics for four smaller open-weight models.
// Final score is the headline score, with Overall PM and RM in stats and domain-level PM and RM scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-emnlp.807.pdf';

const board: Leaderboard = {
  benchmark: 'whatifbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.807/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.findings-emnlp.807/.',
  aliases: {
    'GLM-5.1': 'glm-5-1',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Qwen3-Max': 'qwen3-max',
    'Gemini-3.1-Pro-Preview': 'gemini-3-1-pro',
    'Claude-Opus-4.7': 'claude-opus-4-7',
    'GPT-5.5': 'gpt-5-5',
    'Qwen3-4B': 'qwen3-4b',
    'Qwen3-8B': 'qwen3-8b',
    'Gemma-3-12B-it': 'gemma-3-12b',
    'GPT-oss-20B': 'gpt-oss-20b',
  },
  parts: {
    stem_pm: { name: 'STEM PM', group: 'Process Metric', unit: '%', better: 'higher' },
    hss_pm: { name: 'HSS PM', group: 'Process Metric', unit: '%', better: 'higher' },
    hybrid_pm: { name: 'Hybrid PM', group: 'Process Metric', unit: '%', better: 'higher' },
    stem_rm: { name: 'STEM RM', group: 'Rubric Metric', unit: '%', better: 'higher' },
    hss_rm: { name: 'HSS RM', group: 'Rubric Metric', unit: '%', better: 'higher' },
    hybrid_rm: { name: 'Hybrid RM', group: 'Rubric Metric', unit: '%', better: 'higher' },
  },
  stats: {
    overall_pm: { name: 'Overall Process Metric', unit: '%', better: 'higher' },
    overall_rm: { name: 'Overall Rubric Metric', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t2 = pdf.split('Table 2: Main results on WhatIfBench')[0]?.split('\f').at(-1);
    const t8 = pdf.split('Table 8: Performance of smaller models on WhatIfBench')[0]?.split('\f').at(-1);
    if (!t2?.includes('GLM-5.1') || !t8?.includes('Gemma-3-12B-it')) {
      throw new Error('Missing Table 2 or Table 8 in WhatIfBench paper');
    }

    const rows: LeaderboardRow[] = [];
    const push = (model: string, n: number[]) => {
      rows.push({
        model,
        score: n[8],
        metrics: {
          stem_pm: n[0],
          stem_rm: n[1],
          hss_pm: n[2],
          hss_rm: n[3],
          hybrid_pm: n[4],
          hybrid_rm: n[5],
          overall_pm: n[6],
          overall_rm: n[7],
        },
      });
    };

    for (const line of t2.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      push(m[1], m[2].trim().split(/\s+/).map(Number));
    }
    for (const line of t8.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(?:Dense|MoE)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      push(m[1], m[2].trim().split(/\s+/).map(Number));
    }

    return checked(rows, 10);
  },
};

export default board;
