// Seal-Tools evaluates single-tool and nested multi-tool calling across 1,024 self-instructed API tools.
// Table 4 of arXiv:2405.08355 reports Format Accuracy, Tool P/R/F1, and Parameter P/R/F1 on the full Seal-Tools test set.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2405.08355';

const board: Leaderboard = {
  benchmark: 'seal-tools',
  static: 'paper',
  url: 'https://arxiv.org/abs/2405.08355',
  feed,
  terms: 'The authors publish Table 4 on arXiv. https://arxiv.org/abs/2405.08355',
  aliases: {
    'ChatGPT (gpt-3.5-turbo-0613)': 'gpt-3-5-turbo-jun-2023',
    'ChatGPT (gpt-3.5-turbo-0125)': 'gpt-3-5-turbo-jan-2024',
    'GPT4 (gpt-4-0613)': 'gpt-4-jun-2023',
    'LLaMA2 7B': 'llama-2-7b',
    'LLaMA2-Chat 7B': 'llama-2-7b',
    'Mistral 7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  stats: {
    formatAcc: { name: 'Format accuracy', unit: '%', better: 'higher', note: 'Share of responses following the required JSON tool-call format.' },
    toolF1: { name: 'Tool F1', unit: '%', better: 'higher', note: 'F1 score for selecting the correct tool names.' },
    paramPrecision: { name: 'Parameter precision', unit: '%', better: 'higher' },
    paramRecall: { name: 'Parameter recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t4 = tables.find((t) =>
      t[0]?.some((c) => /Format ACC/i.test(c)) &&
      t[0]?.some((c) => /Parameter/i.test(c)) &&
      t.some((r) => /GPT4/i.test(r[0] ?? '')) &&
      t.some((r) => /ToolLLaMA2/i.test(r[0] ?? '')),
    );
    if (!t4) throw new Error('Missing Seal-Tools Table 4');

    const rows: LeaderboardRow[] = [];
    for (const cells of t4.slice(2)) {
      let model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /^Ours/i.test(model)) continue;
      if (/^w\/\s*BM25$/i.test(model)) model = 'Seal-Tools LLaMA2-7B (BM25)';
      if (/^w\/\s*DPR$/i.test(model)) model = 'Seal-Tools LLaMA2-7B (DPR)';
      const formatAcc = numberCell(cells[1] ?? '');
      const toolF1 = numberCell(cells[4] ?? '');
      const paramPrecision = numberCell(cells[5] ?? '');
      const paramRecall = numberCell(cells[6] ?? '');
      const paramF1 = numberCell(cells[7] ?? '');
      if (!Number.isFinite(paramF1)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(formatAcc)) metrics.formatAcc = formatAcc;
      if (Number.isFinite(toolF1)) metrics.toolF1 = toolF1;
      if (Number.isFinite(paramPrecision)) metrics.paramPrecision = paramPrecision;
      if (Number.isFinite(paramRecall)) metrics.paramRecall = paramRecall;
      rows.push({ model, score: paramF1, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
