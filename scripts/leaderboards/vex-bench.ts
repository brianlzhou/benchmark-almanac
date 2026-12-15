// VEX-Bench evaluates coding agents on determining whether known dependency vulnerabilities affect a project.
// Table 2 reports mean and standard deviation over three runs for nine model and harness pairs
// across binary Status classification, fine-grained Justification classification, per-case tokens, and cost.
// Status Accuracy is the first column in Table 2 and serves as the headline score, with remaining metrics in stats.
// Table 9 documents harness effort settings (Claude Code high effort, Codex xhigh effort, OpenCode default).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.2615.pdf';

const board: Leaderboard = {
  benchmark: 'vex-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2615/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.emnlp-main.2615/.',
  harnesses: 'system',
  costPer: 'task',
  headline: 'The paper reports no single composite score, so this is the Status Accuracy column, the first metric in Table 2.',
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.5': 'gpt-5-5',
    'GPT-5.4 mini': 'gpt-5-4-mini',
    'Kimi K2.6': 'kimi-k2-6',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'DeepSeek-V4-Flash': 'deepseek-v4-flash',
    'MiniMax-M2.7': 'minimax-m2-7',
    'GLM-5.1': 'glm-5-1',
  },
  stats: {
    status_precision: { name: 'Status Precision', unit: '%', better: 'higher' },
    status_recall: { name: 'Status Recall', unit: '%', better: 'higher' },
    status_f1: { name: 'Status F1', unit: '%', better: 'higher' },
    justification_acc: { name: 'Justification Accuracy', unit: '%', better: 'higher' },
    justification_macro_f1: { name: 'Justification Macro-F1', unit: '%', better: 'higher' },
    justification_weighted_f1: { name: 'Justification Weighted-F1', unit: '%', better: 'higher' },
    totalTokens: { name: 'Mean tokens per case', unit: 'tokens', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2: Performance of agents on VEX-B ENCH')[1]?.split('4.2    Main Results')[0];
    if (!section || !section.includes('w/ Claude Code') || !section.includes('w/ OpenCode')) {
      throw new Error('Missing Table 2 in VEX-Bench paper');
    }

    const rows: LeaderboardRow[] = [];
    let harness: string | undefined;
    let setting: string | undefined;

    for (const line of section.split('\n')) {
      const trimmed = line.trim();
      if (trimmed === 'w/ Claude Code') { harness = 'Claude Code'; setting = 'High effort'; continue; }
      if (trimmed === 'w/ Codex') { harness = 'Codex'; setting = 'Extra-high effort'; continue; }
      if (trimmed === 'w/ OpenCode') { harness = 'OpenCode'; setting = undefined; continue; }
      const m = trimmed.match(/^([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)±(\d+\.\d+)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)K\s+\$(\d+\.\d+)$/);
      if (!m || !harness) continue;
      rows.push({
        model: m[1].trim(),
        harness,
        ...(setting ? { setting } : {}),
        trials: 3,
        score: Number(m[2]),
        cost: Number(m[11]),
        metrics: {
          std: Number(m[3]),
          status_precision: Number(m[4]),
          status_recall: Number(m[5]),
          status_f1: Number(m[6]),
          justification_acc: Number(m[7]),
          justification_macro_f1: Number(m[8]),
          justification_weighted_f1: Number(m[9]),
          totalTokens: Math.round(Number(m[10]) * 1000),
        },
      });
    }
    return checked(rows, 9);
  },
};

export default board;
